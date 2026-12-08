import { resolveRules } from '../rules/resolve.js';
import { ALL_RULE_IDS, validateAtomicChanges } from '../rules/registry.js';
import { createRng } from './rng.js';
import { stepDinoPhysics } from './physics.js';
import { sweptBoxOverlap } from './collision.js';
import { createDino, getDinoHitbox } from '../entities/dino.js';
import { createHealthState, stepHealth, applyDamage, healHealth, grantShield } from '../systems/health.js';
import { createPowerupsState, activateTimeWarp, stepPowerups } from '../systems/powerups.js';
import { createCombatState, tryFireProjectile, stepCombat } from '../systems/combat.js';
import { createScoreState, updateScore, getScoreKey, loadHighScores, saveHighScore } from '../systems/score.js';
import { computeAutopilotInput } from '../systems/autopilot.js';
import { createSpawnerState, stepEndlessSpawner } from '../modes/endless.js';
import { buildUnifiedEntities, ENDLESS_START_X, getZoneForX, getRuleBreakHint } from '../levels/unified-track.js';
import { CAMPAIGN_STAGES, getStageById } from '../campaign/stages.js';
import { CAMPAIGN_TARGET, createScoreLedger, creditScoreEvent, exportLedger, importLedger } from '../campaign/ledger.js';

export const SNAPSHOT_VERSION = 3;
export const FIXED_DT = 1 / 60;

/**
 * Creates the deterministic, headless-capable Break the Rules simulation engine.
 * Supports:
 * - 'campaign': 6-stage educational campaign (L01..L06) targeting 99,999,999 pts
 * - 'free_play': original continuous runner without AI requirement
 * - 'free_lab': open-ended experimentation with all rules unlocked
 */
export function createGame({
  mode = 'campaign', // 'campaign' | 'free_play' | 'free_lab'
  stageId = 'L01',
  worldId = 'desert',
  seed = 20261208,
  runtimeOverrides = {},
  explicitOverrides = {},
  storage = globalThis.localStorage
} = {}) {
  const listeners = new Set();

  let config = {
    mode,
    stageId,
    worldId,
    seed,
    runtimeOverrides: { ...runtimeOverrides },
    explicitOverrides: { ...explicitOverrides }
  };

  let rules = null;
  let rng = null;
  let status = 'ready'; // 'ready' | 'running' | 'paused' | 'game_over' | 'stage_complete'
  let simTime = 0;
  let worldTime = 0;
  let tickCount = 0;
  let highScore = 0;
  let isNewBest = false;

  // Campaign & Rule Runtime state
  let currentStage = null;
  let currentZone = null;
  let ledger = null;
  let revision = 1;
  let sessionEpoch = 1;
  let undoStack = [];
  let executedToolIds = new Set();
  let lastRuleDiff = [];

  // Stage-specific timers/counters
  let hazardFieldTime = 0;
  let hazardPulseCount = 0;
  let hazardScoredSeconds = 0;
  let lastDistanceSegment = 0;
  let lastSurvivalSecond = 0;

  let spawner = null;
  let dino = null;
  let health = null;
  let powerups = null;
  let combat = null;
  let score = null;
  let entities = null;
  let particles = [];
  let floatingTexts = [];
  let shakeTimer = 0;
  let shakeIntensity = 0;
  let landSquashTimer = 0;
  let failureReason = null;
  let failureObstacleId = null;
  let ruleBreakHint = null;

  function emit(type, payload = {}) {
    const event = { type, tick: tickCount, simTime, ...payload };
    for (const fn of listeners) {
      fn(event);
    }
  }

  function getAllowedRules() {
    if (config.mode === 'campaign' && currentStage) {
      return currentStage.allowedRules;
    }
    if (config.mode === 'free_lab') {
      return ALL_RULE_IDS;
    }
    return [];
  }

  function refreshHighScore() {
    if (config.mode === 'campaign') {
      highScore = CAMPAIGN_TARGET;
      return;
    }
    const key = getScoreKey(`${config.mode}:${config.worldId}`);
    const all = loadHighScores(storage);
    highScore = Number(all[key]) || 0;
  }

  function applyEnemyScaling() {
    if (!entities || !entities.enemies) return;
    for (const e of entities.enemies) {
      if (e.baseHp === undefined) e.baseHp = e.hp;
      if (e.baseVx === undefined) e.baseVx = e.vx;
      const newMaxHp = Math.max(1, Math.round(e.baseHp * (rules.enemyHealthMultiplier || 1)));
      const ratio = e.maxHp > 0 ? e.hp / e.maxHp : 1;
      e.maxHp = newMaxHp;
      e.hp = Math.max(1, Math.round(newMaxHp * ratio));
      e.vx = e.baseVx * (rules.enemySpeedMultiplier || 1);
    }
  }

  function initRun(nextConfig = {}, { keepUndo = false } = {}) {
    config = {
      ...config,
      ...nextConfig,
      runtimeOverrides: { ...(nextConfig.runtimeOverrides ?? config.runtimeOverrides) },
      explicitOverrides: { ...(nextConfig.explicitOverrides ?? config.explicitOverrides) }
    };

    currentStage = config.mode === 'campaign' ? getStageById(config.stageId) : null;
    const effectiveWorld = currentStage ? currentStage.worldId : config.worldId;
    const stagePreset = currentStage
      ? currentStage.preset
      : { combatEnabled: true, itemsEnabled: true, richObstacles: true };

    rules = resolveRules({
      worldId: effectiveWorld,
      stagePreset,
      runtimeOverrides: config.runtimeOverrides,
      explicitOverrides: config.explicitOverrides
    });

    rng = createRng(config.seed);
    status = 'ready';
    simTime = 0;
    worldTime = 0;
    tickCount = 0;
    isNewBest = false;
    failureReason = null;
    failureObstacleId = null;
    ruleBreakHint = null;
    particles = [];
    floatingTexts = [];
    shakeTimer = 0;
    shakeIntensity = 0;
    landSquashTimer = 0;

    hazardFieldTime = 0;
    hazardPulseCount = 0;
    hazardScoredSeconds = 0;
    lastDistanceSegment = 0;
    lastSurvivalSecond = 0;

    if (!keepUndo) {
      undoStack = [];
      lastRuleDiff = [];
      executedToolIds = new Set();
    }

    ledger = createScoreLedger(CAMPAIGN_TARGET);
    dino = createDino(rules);
    health = createHealthState(rules);
    powerups = createPowerupsState();
    combat = createCombatState();
    score = createScoreState();
    currentZone = config.mode === 'campaign' ? null : getZoneForX(0);

    if (currentStage) {
      entities = currentStage.buildEntities();
      spawner = null;
    } else if (config.mode === 'free_lab') {
      entities = { obstacles: [], enemies: [], items: [] };
      spawner = createSpawnerState(740);
      stepEndlessSpawner(spawner, entities, dino.x, dino.speed, rules, rng);
    } else {
      entities = buildUnifiedEntities();
      spawner = createSpawnerState(ENDLESS_START_X);
    }

    applyEnemyScaling();
    refreshHighScore();
  }

  function reconcileLiveRules(prevRules, nextRules) {
    const scale = nextRules.scale || 1;
    dino.width = (dino.ducking && dino.grounded ? nextRules.duckWidth : nextRules.standWidth) * scale;
    dino.height = (dino.ducking && dino.grounded ? nextRules.duckHeight : nextRules.standHeight) * scale;
    dino.speed = nextRules.runSpeed;

    // Preserve HP deficit when maxHealth changes while alive
    if (!health.dead && nextRules.maxHealth !== prevRules.maxHealth) {
      const deficit = Math.max(0, health.maxHp - health.hp);
      health.maxHp = nextRules.maxHealth;
      health.hp = Math.max(1, nextRules.maxHealth - deficit);
    }

    if (nextRules.startingShieldHits > prevRules.startingShieldHits) {
      grantShield(health, nextRules.startingShieldHits);
    }

    if (nextRules.maxJumps > prevRules.maxJumps && !dino.grounded) {
      dino.jumpsRemaining += nextRules.maxJumps - prevRules.maxJumps;
    }

    applyEnemyScaling();
  }

  function applyChanges(changes, {
    restart = false,
    expectedRevision,
    expectedEpoch,
    expectedStageId,
    executionId
  } = {}) {
    if (expectedEpoch !== undefined && expectedEpoch !== sessionEpoch) {
      return { ok: false, code: 'STALE_REVISION', message: 'Session epoch changed (stage switched).' };
    }
    if (expectedStageId !== undefined && config.mode === 'campaign' && expectedStageId !== config.stageId) {
      return { ok: false, code: 'STALE_REVISION', message: 'Stage changed before tool result arrived.' };
    }
    if (expectedRevision !== undefined && expectedRevision !== revision) {
      return { ok: false, code: 'STALE_REVISION', message: 'Rules changed before this request completed.' };
    }
    if (executionId && executedToolIds.has(executionId)) {
      return { ok: false, code: 'DUPLICATE_EXECUTION', message: 'Duplicate tool execution ignored.' };
    }

    const allowed = getAllowedRules();
    const validation = validateAtomicChanges(changes, rules, allowed);
    if (!validation.ok) {
      return validation;
    }

    if (executionId) {
      executedToolIds.add(executionId);
    }

    // Save undo snapshot (rules only, bounded to 30)
    undoStack.push({ ...config.runtimeOverrides });
    if (undoStack.length > 30) undoStack.shift();

    const prevRules = rules;
    const diff = [];
    for (const { rule, value } of validation.validated) {
      const oldVal = rules[rule];
      config.runtimeOverrides[rule] = value;
      diff.push({ rule, oldValue: oldVal, newValue: value });
    }

    revision += 1;
    lastRuleDiff = diff;

    if (restart) {
      initRun({}, { keepUndo: true });
    } else {
      const effectiveWorld = currentStage ? currentStage.worldId : config.worldId;
      const stagePreset = currentStage ? currentStage.preset : {};
      rules = resolveRules({
        worldId: effectiveWorld,
        stagePreset,
        runtimeOverrides: config.runtimeOverrides,
        explicitOverrides: config.explicitOverrides
      });
      reconcileLiveRules(prevRules, rules);
    }

    emit('rules_changed', { diff, revision, restarted: Boolean(restart) });
    return { ok: true, diff, revision, restarted: Boolean(restart), rules: { ...rules } };
  }

  function undoChanges() {
    if (undoStack.length === 0) {
      return { ok: false, code: 'NO_HISTORY', message: 'No previous rule changes to undo in this stage.' };
    }
    const prevOverrides = undoStack.pop();
    const prevRules = rules;
    config.runtimeOverrides = { ...prevOverrides };
    revision += 1;

    const effectiveWorld = currentStage ? currentStage.worldId : config.worldId;
    const stagePreset = currentStage ? currentStage.preset : {};
    rules = resolveRules({
      worldId: effectiveWorld,
      stagePreset,
      runtimeOverrides: config.runtimeOverrides,
      explicitOverrides: config.explicitOverrides
    });
    reconcileLiveRules(prevRules, rules);

    const diff = [];
    for (const id of ALL_RULE_IDS) {
      if (prevRules[id] !== rules[id]) {
        diff.push({ rule: id, oldValue: prevRules[id], newValue: rules[id] });
      }
    }
    lastRuleDiff = diff;
    emit('rules_undone', { diff, revision });
    return { ok: true, diff, revision };
  }

  function resetStageRules() {
    config.runtimeOverrides = {};
    undoStack = [];
    lastRuleDiff = [];
    revision += 1;
    initRun({}, { keepUndo: true });
    emit('rules_reset', { revision });
    return { ok: true, revision };
  }

  function setStage(nextStageId) {
    sessionEpoch += 1;
    revision += 1;
    initRun({ mode: 'campaign', stageId: nextStageId }, { keepUndo: false });
    config.runtimeOverrides = {};
    initRun({ mode: 'campaign', stageId: nextStageId }, { keepUndo: false });
    emit('stage_loaded', { stageId: nextStageId, sessionEpoch, revision });
    return getState();
  }

  function setMode(nextMode, opts = {}) {
    sessionEpoch += 1;
    revision += 1;
    config.runtimeOverrides = {};
    initRun({ mode: nextMode, ...opts }, { keepUndo: false });
    emit('mode_changed', { mode: nextMode, sessionEpoch, revision });
    return getState();
  }

  function spawnBurst(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const spd = 70 + (i % 3) * 45;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd + 40,
        life: 0.35,
        maxLife: 0.35,
        color
      });
    }
  }

  function spawnFloatingText(x, y, text, color = '#E6EDF5') {
    floatingTexts.push({ x, y, text, color, life: 0.75, maxLife: 0.75 });
  }

  function triggerShake(duration, intensity) {
    shakeTimer = Math.max(shakeTimer, duration);
    shakeIntensity = Math.max(shakeIntensity, intensity);
  }

  function stepParticles(dt) {
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 420 * dt;
      p.life -= dt;
    }
    particles = particles.filter((p) => p.life > 0);

    for (const ft of floatingTexts) {
      ft.y += 28 * dt;
      ft.life -= dt;
    }
    floatingTexts = floatingTexts.filter((ft) => ft.life > 0);

    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - dt);
      if (shakeTimer === 0) shakeIntensity = 0;
    }
    if (landSquashTimer > 0) {
      landSquashTimer = Math.max(0, landSquashTimer - dt);
    }
  }

  function endGameOver(reason, obstacleId = null) {
    status = 'game_over';
    failureReason = reason;
    failureObstacleId = obstacleId;
    if (config.mode !== 'campaign') {
      ruleBreakHint = getRuleBreakHint(obstacleId);
      const key = getScoreKey(`${config.mode}:${config.worldId}`);
      const saved = saveHighScore(key, score.total, storage);
      highScore = Math.max(highScore, saved.highScore);
      isNewBest = Boolean(saved.isNewBest);
    }
    emit('game_over', {
      score: config.mode === 'campaign' ? ledger.visibleTotal : score.total,
      highScore,
      isNewBest,
      reason,
      obstacleId
    });
  }

  function handleDamage(amount, sourceType, sourceId) {
    const res = applyDamage(health, amount, rules);
    if (res.shieldBroken) {
      spawnBurst(dino.x + dino.width * 0.5, dino.y + dino.height * 0.5, '#75B9F2', 12);
      spawnFloatingText(dino.x + 12, dino.y + dino.height + 12, 'SHIELD BLOCK!', '#75B9F2');
      triggerShake(0.14, 4);
      emit('shield_break', { sourceType, sourceId });
    } else if (res.damaged) {
      dino.hurtFlashTimer = 0.28;
      spawnBurst(dino.x + dino.width * 0.5, dino.y + dino.height * 0.5, '#E85D68', 12);
      spawnFloatingText(dino.x + 12, dino.y + dino.height + 12, `-${res.amount} HP`, '#E85D68');
      triggerShake(0.22, 6);
      emit('hit', { hp: health.hp, sourceType, sourceId });

      if (res.died) {
        triggerShake(0.32, 8);
        endGameOver(sourceType, sourceId);
      }
    }
  }

  function creditCampaign(eventId, source, rawPoints) {
    if (config.mode !== 'campaign') return;
    const res = creditScoreEvent(ledger, { eventId, source, rawPoints, tick: tickCount });
    if (res.crossedTarget && status === 'running') {
      status = 'stage_complete';
      spawnBurst(dino.x + 20, dino.y + 30, '#A3E635', 18);
      emit('stage_complete', {
        stageId: currentStage.id,
        score: ledger.visibleTotal,
        rawTotal: ledger.rawTotal
      });
    }
  }

  function step(manualInput = {}) {
    if (status !== 'running') {
      return getState();
    }

    tickCount += 1;
    simTime += FIXED_DT;

    // 1. Power-ups & immunity tick in real simulation seconds
    stepPowerups(powerups, FIXED_DT, rules);
    stepHealth(health, FIXED_DT);
    stepParticles(FIXED_DT);

    const timeScale = rules.timeScale !== undefined ? rules.timeScale : 1;
    const worldDt = FIXED_DT * powerups.timeScale * timeScale;
    worldTime += worldDt;

    // 2. Speed progression (Free Play / Free Lab accelerate; Campaign uses stage runSpeed)
    if (config.mode === 'free_lab' || (config.mode === 'free_play' && dino.x >= ENDLESS_START_X)) {
      if (rules.acceleration > 0) {
        const refX = config.mode === 'free_play' ? dino.x - ENDLESS_START_X : dino.x;
        const endlessTime = refX / Math.max(1, rules.runSpeed);
        dino.speed = Math.min(rules.maxSpeed, Math.max(rules.runSpeed, rules.baseSpeed) + endlessTime * rules.acceleration);
      } else {
        dino.speed = rules.runSpeed;
      }
    } else {
      dino.speed = rules.runSpeed;
    }

    // 3. Input resolution (Autopilot vs Manual)
    let activeInput = manualInput;
    if (rules.autopilotEnabled) {
      const auto = computeAutopilotInput(getState());
      activeInput = auto.input;
      for (const obsId of auto.respondedObstacleIds) {
        const obs = entities.obstacles.find((o) => o.id === obsId);
        if (obs) obs.autoResponded = true;
      }
    }

    // 4. Weapon input
    if (activeInput.attack) {
      const fired = tryFireProjectile(combat, dino, rules);
      if (fired) {
        spawnBurst(fired.x, fired.y, '#75B9F2', 4);
        emit('shoot', { projectileId: fired.id });
      }
    }

    // 5. Dino physics
    const prevBox = getDinoHitbox(dino);
    stepDinoPhysics(dino, activeInput, rules, worldDt);
    const nextBox = getDinoHitbox(dino);

    if (dino.justJumped) {
      spawnBurst(dino.x + 12, 2, '#8A9BAE', 5);
      emit('jump');
    }
    if (dino.justLanded) {
      landSquashTimer = 0.12;
      spawnBurst(dino.x + 16, 2, '#8A9BAE', 6);
      emit('land');
    }

    if (config.mode !== 'campaign') {
      const nextZone = getZoneForX(dino.x);
      if (currentZone && nextZone.id !== currentZone.id) {
        currentZone = nextZone;
        spawnBurst(dino.x + 20, dino.y + 40, '#A3E635', 10);
        spawnFloatingText(dino.x + 16, dino.y + 56, `ZONE ${currentZone.code}`, '#A3E635');
        emit('zone_change', { zone: currentZone });
      }
    }

    // 6. Move active obstacles & enemies
    const activeHorizon = dino.x + 1100;
    for (const obs of entities.obstacles) {
      obs.animTime += worldDt;
      if (obs.vx !== 0 && obs.x < activeHorizon) {
        obs.x += obs.vx * worldDt;
      }
    }
    for (const enemy of entities.enemies) {
      if (!enemy.alive) continue;
      enemy.animTime += worldDt;
      if (enemy.hitFlashTimer > 0) {
        enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - FIXED_DT);
      }
      if (enemy.x < activeHorizon) {
        enemy.x += enemy.vx * worldDt;
      }
    }

    // 7. Magnet coin attraction (pulls real coin entities into pickup collision)
    if (rules.magnetEnabled) {
      const dinoCx = dino.x + dino.width * 0.5;
      const dinoCy = dino.y + dino.height * 0.5;
      for (const item of entities.items) {
        if (item.collected || item.type !== 'coin') continue;
        const ix = item.x + item.width * 0.5;
        const iy = item.y + item.height * 0.5;
        const dx = dinoCx - ix;
        const dy = dinoCy - iy;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist <= rules.magnetRadius) {
          const stepPull = Math.min(dist, rules.magnetAttractionSpeed * worldDt);
          item.x += (dx / dist) * stepPull;
          item.y += (dy / dist) * stepPull;
        }
      }
    }

    // 8. Combat step
    const combatRes = stepCombat(combat, entities.enemies, dino.x, worldDt);
    for (const killed of combatRes.kills) {
      score.kills += 1;
      let killPts = rules.killReward;
      if (currentStage && currentStage.id === 'L04') {
        killPts = currentStage.killValueOverride;
      } else if (currentStage && currentStage.id === 'L06') {
        killPts = Math.floor(rules.killReward * rules.scoreMultiplier);
      }
      spawnBurst(killed.x + killed.width * 0.5, killed.y + killed.height * 0.5, '#F5CC62', 14);
      spawnFloatingText(killed.x, killed.y + killed.height + 10, `+${killPts}`, '#F5CC62');
      triggerShake(0.1, 3);
      emit('enemy_kill', { enemyId: killed.id, reward: killPts });

      if (currentStage && (currentStage.id === 'L04' || currentStage.id === 'L06')) {
        creditCampaign(`kill:${killed.id}`, 'kill', killPts);
      }
    }

    // 9. Item pickups
    for (const item of entities.items) {
      if (item.collected) continue;
      if (sweptBoxOverlap(prevBox, nextBox, item)) {
        item.collected = true;
        if (item.type === 'coin') {
          score.coins += 1;
          let coinPts = rules.coinScore;
          if (currentStage && currentStage.id === 'L03') {
            coinPts = currentStage.coinValueOverride;
          } else if (currentStage && currentStage.id === 'L06') {
            coinPts = Math.floor(rules.coinScore * rules.scoreMultiplier);
          }
          spawnBurst(item.x + 10, item.y + 10, '#F5CC62', 6);
          spawnFloatingText(item.x, item.y + 24, `+${coinPts}`, '#F5CC62');
          if (currentStage && (currentStage.id === 'L03' || currentStage.id === 'L06')) {
            creditCampaign(`coin:${item.id}`, 'coin', coinPts);
          }
        } else if (item.type === 'health') {
          healHealth(health, rules.healthRestore);
          spawnBurst(item.x + 10, item.y + 10, '#A3E635', 8);
          spawnFloatingText(item.x, item.y + 24, `+${rules.healthRestore} HP`, '#A3E635');
        } else if (item.type === 'shield') {
          grantShield(health, rules.shieldHits);
          spawnBurst(item.x + 10, item.y + 10, '#75B9F2', 8);
          spawnFloatingText(item.x, item.y + 24, 'SHIELD', '#75B9F2');
        } else if (item.type === 'time_warp') {
          activateTimeWarp(powerups, rules);
          spawnBurst(item.x + 10, item.y + 10, '#75B9F2', 10);
          spawnFloatingText(item.x, item.y + 24, 'TIME WARP', '#75B9F2');
        }
        emit('pickup', { itemType: item.type, itemId: item.id });
      }
    }

    // 10. Obstacle & Enemy collisions (Physical Gate stops immediately regardless of HP!)
    for (const obs of entities.obstacles) {
      if (obs.hitByPlayer) continue;
      if (sweptBoxOverlap(prevBox, nextBox, obs)) {
        obs.hitByPlayer = true;
        if (obs.physicalGate) {
          triggerShake(0.28, 7);
          emit('physical_gate_hit', { obstacleId: obs.id });
          endGameOver('physical_gate', obs.id);
          break;
        }
        handleDamage(obs.damage, obs.type, obs.id);
        if (status === 'game_over') break;
      }
    }

    if (status === 'running') {
      for (const enemy of entities.enemies) {
        if (!enemy.alive) continue;
        if (sweptBoxOverlap(prevBox, nextBox, enemy)) {
          enemy.alive = false;
          // Body contact deals damage and does NOT count as a kill!
          handleDamage(1, 'enemy', enemy.id);
          if (status === 'game_over') break;
        }
      }
    }

    // 11. Stage-specific scoring & hazard rules (Damage BEFORE score at shared boundaries!)
    if (status === 'running' && currentStage) {
      // L01: distance scoring (1 per 10px before bonusZone, 1,000,000 per 10px inside bonusZone)
      if (currentStage.id === 'L01') {
        const curSeg = Math.floor(dino.x / 10);
        while (lastDistanceSegment < curSeg) {
          lastDistanceSegment += 1;
          const segX = lastDistanceSegment * 10;
          const bz = currentStage.bonusZone;
          const pts = segX >= bz.startX && segX <= bz.endX ? bz.pointsPer10Px : 1;
          creditCampaign(`l01:seg:${lastDistanceSegment}`, 'distance', pts);
          if (status !== 'running') break;
        }
      }

      // L02: Hazard Field pulse damage BEFORE survival score
      if (currentStage.id === 'L02' && dino.x >= currentStage.hazardField.startX) {
        const hf = currentStage.hazardField;
        hazardFieldTime += worldDt;
        const pulsesDue = Math.floor(hazardFieldTime / hf.pulseInterval);
        while (hazardPulseCount < pulsesDue) {
          hazardPulseCount += 1;
          handleDamage(hf.pulseDamage, 'hazard_pulse', `pulse-${hazardPulseCount}`);
          emit('hazard_pulse', { pulse: hazardPulseCount });
          if (status !== 'running') break;
        }
        if (status === 'running') {
          const secsDue = Math.min(hf.maxSeconds, Math.floor(hazardFieldTime));
          while (hazardScoredSeconds < secsDue) {
            hazardScoredSeconds += 1;
            creditCampaign(`l02:sec:${hazardScoredSeconds}`, 'survival', hf.pointsPerSecond);
            if (status !== 'running') break;
          }
        }
      }

      // L05: Clean automatic obstacle passes
      if (currentStage.id === 'L05') {
        for (const obs of entities.obstacles) {
          if (
            obs.scoredAutoTarget &&
            !obs.autoCredited &&
            !obs.hitByPlayer &&
            obs.x + obs.width < dino.x
          ) {
            obs.autoCredited = true;
            if (rules.autopilotEnabled && obs.autoResponded) {
              spawnFloatingText(dino.x + 20, dino.y + 44, 'AUTO +10M', '#A3E635');
              creditCampaign(`l05:pass:${obs.id}`, 'autopass', currentStage.autoPassValue);
              if (status !== 'running') break;
            }
          }
        }
      }

      // L06: Distance & Survival configurable scoring
      if (currentStage.id === 'L06') {
        const curSeg = Math.floor(dino.x / 10);
        while (lastDistanceSegment < curSeg) {
          lastDistanceSegment += 1;
          const pts = Math.floor(rules.distanceScore * rules.scoreMultiplier);
          creditCampaign(`l06:dist:${lastDistanceSegment}`, 'distance', pts);
          if (status !== 'running') break;
        }
        const curSec = Math.floor(simTime);
        while (status === 'running' && lastSurvivalSecond < curSec) {
          lastSurvivalSecond += 1;
          const pts = Math.floor(rules.survivalScore * rules.scoreMultiplier);
          if (pts > 0) {
            creditCampaign(`l06:surv:${lastSurvivalSecond}`, 'survival', pts);
          }
        }
      }

      // Finite stage boundaries (finishX or timeLimit)
      if (status === 'running' && currentStage.finishX && dino.x >= currentStage.finishX) {
        endGameOver('route_ended_insufficient_score', 'finish-line');
      }
      if (status === 'running' && currentStage.timeLimit && simTime >= currentStage.timeLimit) {
        endGameOver('time_limit_reached', 'timer');
      }
    }

    // 12. Non-campaign score & Endless spawning
    if (config.mode !== 'campaign') {
      updateScore(score, dino.x, rules);
      const shouldSpawn =
        config.mode === 'free_lab' || (config.mode === 'free_play' && dino.x + 1250 >= ENDLESS_START_X);
      if (status === 'running' && shouldSpawn && spawner) {
        stepEndlessSpawner(spawner, entities, dino.x, dino.speed, rules, rng);
      }
    }

    return getState();
  }

  function stepSeconds(seconds, inputOrFn = {}) {
    const steps = Math.round(seconds / FIXED_DT);
    for (let i = 0; i < steps; i++) {
      if (status !== 'running') break;
      const inp = typeof inputOrFn === 'function' ? inputOrFn(getState(), i) : inputOrFn;
      step(inp);
    }
    return getState();
  }

  function start() {
    if (status === 'ready') {
      status = 'running';
      emit('start');
    } else if (status === 'paused') {
      resume();
    }
    return getState();
  }

  function pause(reason = 'user') {
    if (status === 'running') {
      status = 'paused';
      emit('pause', { reason });
    }
    return getState();
  }

  function resume() {
    if (status === 'paused') {
      status = 'running';
      emit('resume');
    }
    return getState();
  }

  function reset(nextConfig = {}) {
    initRun(nextConfig, { keepUndo: true });
    emit('reset', { config: { ...config } });
    return getState();
  }

  function loadLevel(nextConfig = {}) {
    return reset(nextConfig);
  }

  function getState() {
    return structuredClone({
      status,
      tickCount,
      simTime,
      worldTime,
      config,
      rules,
      revision,
      sessionEpoch,
      allowedRules: getAllowedRules(),
      undoAvailable: undoStack.length > 0,
      lastRuleDiff,
      stage: currentStage
        ? {
            id: currentStage.id,
            number: currentStage.number,
            title: currentStage.title,
            titleZh: currentStage.titleZh,
            conceptFamily: currentStage.conceptFamily,
            conceptLabel: currentStage.conceptLabel,
            conceptLabelZh: currentStage.conceptLabelZh,
            scoringRule: currentStage.scoringRule,
            scoringRuleZh: currentStage.scoringRuleZh,
            finishX: currentStage.finishX,
            timeLimit: currentStage.timeLimit,
            hazardField: currentStage.hazardField || null,
            bonusZone: currentStage.bonusZone || null
          }
        : null,
      ledger: ledger ? exportLedger(ledger) : null,
      zone: currentZone,
      dino,
      health,
      powerups,
      combat,
      score,
      highScore,
      isNewBest,
      failureReason,
      failureObstacleId,
      ruleBreakHint,
      hazardFieldTime,
      entities,
      particles,
      floatingTexts,
      shakeTimer,
      shakeIntensity,
      landSquashTimer
    });
  }

  function exportSnapshot() {
    return structuredClone({
      version: SNAPSHOT_VERSION,
      rngState: rng.getState(),
      status,
      tickCount,
      simTime,
      worldTime,
      config,
      rules,
      revision,
      sessionEpoch,
      undoStack,
      lastRuleDiff,
      ledger: ledger ? exportLedger(ledger) : null,
      zone: currentZone,
      hazardFieldTime,
      hazardPulseCount,
      hazardScoredSeconds,
      lastDistanceSegment,
      lastSurvivalSecond,
      spawner,
      dino,
      health,
      powerups,
      combat,
      score,
      highScore,
      isNewBest,
      failureReason,
      failureObstacleId,
      ruleBreakHint,
      entities,
      particles,
      floatingTexts,
      shakeTimer,
      shakeIntensity,
      landSquashTimer
    });
  }

  function importSnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') {
      throw new Error('Invalid snapshot: expected object');
    }
    if (snapshot.version !== SNAPSHOT_VERSION) {
      throw new Error(`Unsupported snapshot version: ${snapshot.version}`);
    }
    if (
      typeof snapshot.rngState !== 'number' ||
      !snapshot.dino ||
      !snapshot.health ||
      !snapshot.score ||
      !snapshot.entities
    ) {
      throw new Error('Malformed snapshot: missing required simulation fields');
    }

    initRun(snapshot.config, { keepUndo: true });
    rng.setState(snapshot.rngState);
    status = snapshot.status;
    tickCount = snapshot.tickCount;
    simTime = snapshot.simTime;
    worldTime = snapshot.worldTime;
    rules = structuredClone(snapshot.rules);
    revision = snapshot.revision || 1;
    sessionEpoch = snapshot.sessionEpoch || 1;
    undoStack = structuredClone(snapshot.undoStack || []);
    lastRuleDiff = structuredClone(snapshot.lastRuleDiff || []);
    ledger = snapshot.ledger ? importLedger(snapshot.ledger) : createScoreLedger(CAMPAIGN_TARGET);
    currentZone = snapshot.zone ? structuredClone(snapshot.zone) : null;
    hazardFieldTime = snapshot.hazardFieldTime || 0;
    hazardPulseCount = snapshot.hazardPulseCount || 0;
    hazardScoredSeconds = snapshot.hazardScoredSeconds || 0;
    lastDistanceSegment = snapshot.lastDistanceSegment || 0;
    lastSurvivalSecond = snapshot.lastSurvivalSecond || 0;
    spawner = snapshot.spawner ? structuredClone(snapshot.spawner) : null;
    dino = structuredClone(snapshot.dino);
    health = structuredClone(snapshot.health);
    powerups = structuredClone(snapshot.powerups);
    combat = structuredClone(snapshot.combat);
    score = structuredClone(snapshot.score);
    highScore = snapshot.highScore;
    isNewBest = Boolean(snapshot.isNewBest);
    failureReason = snapshot.failureReason || null;
    failureObstacleId = snapshot.failureObstacleId || null;
    ruleBreakHint = snapshot.ruleBreakHint || null;
    entities = structuredClone(snapshot.entities);
    particles = structuredClone(snapshot.particles || []);
    floatingTexts = structuredClone(snapshot.floatingTexts || []);
    shakeTimer = snapshot.shakeTimer || 0;
    shakeIntensity = snapshot.shakeIntensity || 0;
    landSquashTimer = snapshot.landSquashTimer || 0;
    return getState();
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  initRun();

  return {
    loadLevel,
    setStage,
    setMode,
    applyChanges,
    undoChanges,
    resetStageRules,
    start,
    pause,
    resume,
    reset,
    step,
    stepSeconds,
    getState,
    subscribe,
    exportSnapshot,
    importSnapshot
  };
}
