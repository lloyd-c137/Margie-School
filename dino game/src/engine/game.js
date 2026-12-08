import { resolveRules } from '../rules/resolve.js';
import { createRng } from './rng.js';
import { stepDinoPhysics } from './physics.js';
import { sweptBoxOverlap } from './collision.js';
import { createDino, getDinoHitbox } from '../entities/dino.js';
import { createHealthState, stepHealth, applyDamage, healHealth, grantShield } from '../systems/health.js';
import { createPowerupsState, activateTimeWarp, stepPowerups } from '../systems/powerups.js';
import { createCombatState, tryFireProjectile, stepCombat } from '../systems/combat.js';
import { createScoreState, updateScore, getScoreKey, loadHighScores, saveHighScore } from '../systems/score.js';
import { createSpawnerState, stepEndlessSpawner } from '../modes/endless.js';
import { buildUnifiedEntities, ENDLESS_START_X, getZoneForX, getRuleBreakHint } from '../levels/unified-track.js';

export const SNAPSHOT_VERSION = 2;
export const FIXED_DT = 1 / 60;

/**
 * Creates the deterministic, headless-capable Break the Rules game simulation.
 * Single unified mode: authored Break the Rules zones (01-04) flowing seamlessly
 * into infinite seeded Endless Overdrive.
 */
export function createGame({
  worldId = 'desert',
  seed = 20261208,
  explicitOverrides = {},
  storage = globalThis.localStorage
} = {}) {
  const listeners = new Set();

  let config = {
    worldId,
    seed,
    explicitOverrides
  };

  let rules = null;
  let rng = null;
  let status = 'ready'; // 'ready' | 'running' | 'paused' | 'game_over'
  let simTime = 0;
  let worldTime = 0;
  let tickCount = 0;
  let highScore = 0;
  let isNewBest = false;
  let currentZone = null;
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

  function refreshHighScore() {
    const key = getScoreKey(config.worldId);
    const all = loadHighScores(storage);
    highScore = Number(all[key]) || 0;
  }

  function initRun(nextConfig = {}) {
    config = { ...config, ...nextConfig };

    rules = resolveRules({
      worldId: config.worldId,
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

    dino = createDino(rules);
    health = createHealthState(rules);
    powerups = createPowerupsState();
    combat = createCombatState();
    score = createScoreState();
    currentZone = getZoneForX(0);

    entities = buildUnifiedEntities();
    spawner = createSpawnerState(ENDLESS_START_X);

    refreshHighScore();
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
      spawnFloatingText(dino.x + 12, dino.y + dino.height + 12, `-${amount} HP`, '#E85D68');
      triggerShake(0.22, 6);
      emit('hit', { hp: health.hp, sourceType, sourceId });

      if (res.died) {
        triggerShake(0.32, 8);
        status = 'game_over';
        failureReason = sourceType;
        failureObstacleId = sourceId;
        ruleBreakHint = getRuleBreakHint(sourceId);
        const key = getScoreKey(config.worldId);
        const saved = saveHighScore(key, score.total, storage);
        highScore = Math.max(highScore, saved.highScore);
        isNewBest = Boolean(saved.isNewBest);
        emit('game_over', {
          score: score.total,
          highScore,
          isNewBest,
          reason: sourceType,
          obstacleId: sourceId
        });
      }
    }
  }

  function step(input = {}) {
    if (status !== 'running') {
      return getState();
    }

    tickCount += 1;
    simTime += FIXED_DT;

    // 1. Power-ups & immunity tick in real simulation seconds
    stepPowerups(powerups, FIXED_DT, rules);
    stepHealth(health, FIXED_DT);
    stepParticles(FIXED_DT);

    const worldDt = FIXED_DT * powerups.timeScale;
    worldTime += worldDt;

    // 2. Speed progression: authored zones use runSpeed; Endless Overdrive accelerates smoothly
    if (dino.x >= ENDLESS_START_X && rules.acceleration > 0) {
      const endlessTime = (dino.x - ENDLESS_START_X) / Math.max(1, rules.runSpeed);
      dino.speed = Math.min(rules.maxSpeed, Math.max(rules.runSpeed, rules.baseSpeed) + endlessTime * rules.acceleration);
    } else {
      dino.speed = rules.runSpeed;
    }

    // 3. Weapon input
    if (input.attack) {
      const fired = tryFireProjectile(combat, dino, rules);
      if (fired) {
        spawnBurst(fired.x, fired.y, '#75B9F2', 4);
        emit('shoot', { projectileId: fired.id });
      }
    }

    // 4. Dino physics
    const prevBox = getDinoHitbox(dino);
    stepDinoPhysics(dino, input, rules, worldDt);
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

    // Zone progression check
    const nextZone = getZoneForX(dino.x);
    if (nextZone.id !== currentZone.id) {
      currentZone = nextZone;
      spawnBurst(dino.x + 20, dino.y + 40, '#A3E635', 10);
      spawnFloatingText(dino.x + 16, dino.y + 56, `ZONE ${currentZone.code}`, '#A3E635');
      emit('zone_change', { zone: currentZone });
    }

    // 5. Move active obstacles & enemies (only when within active horizon so authored timing stays consistent)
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

    // 6. Combat step
    const combatRes = stepCombat(combat, entities.enemies, dino.x, worldDt);
    for (const killed of combatRes.kills) {
      score.kills += 1;
      spawnBurst(killed.x + killed.width * 0.5, killed.y + killed.height * 0.5, '#F5CC62', 14);
      spawnFloatingText(killed.x, killed.y + killed.height + 10, `+${rules.killReward}`, '#F5CC62');
      triggerShake(0.1, 3);
      emit('enemy_kill', { enemyId: killed.id, reward: rules.killReward });
    }

    // 7. Item pickups
    for (const item of entities.items) {
      if (item.collected) continue;
      if (sweptBoxOverlap(prevBox, nextBox, item)) {
        item.collected = true;
        if (item.type === 'coin') {
          score.coins += 1;
          spawnBurst(item.x + 10, item.y + 10, '#F5CC62', 6);
          spawnFloatingText(item.x, item.y + 24, `+${rules.coinScore}`, '#F5CC62');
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

    // 8. Obstacle & Enemy collisions
    for (const obs of entities.obstacles) {
      if (obs.hitByPlayer) continue;
      if (sweptBoxOverlap(prevBox, nextBox, obs)) {
        obs.hitByPlayer = true;
        handleDamage(obs.damage, obs.type, obs.id);
        if (status === 'game_over') break;
      }
    }

    if (status === 'running') {
      for (const enemy of entities.enemies) {
        if (!enemy.alive) continue;
        if (sweptBoxOverlap(prevBox, nextBox, enemy)) {
          enemy.alive = false;
          handleDamage(1, 'enemy', enemy.id);
          if (status === 'game_over') break;
        }
      }
    }

    // 9. Score update
    updateScore(score, dino.x, rules);

    // 10. Endless Overdrive spawner kicks in as dino approaches ENDLESS_START_X
    if (status === 'running' && dino.x + 1250 >= ENDLESS_START_X && spawner) {
      stepEndlessSpawner(spawner, entities, dino.x, dino.speed, rules, rng);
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
    initRun(nextConfig);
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
      zone: currentZone,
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

    initRun(snapshot.config);
    rng.setState(snapshot.rngState);
    status = snapshot.status;
    tickCount = snapshot.tickCount;
    simTime = snapshot.simTime;
    worldTime = snapshot.worldTime;
    rules = structuredClone(snapshot.rules);
    currentZone = snapshot.zone ? structuredClone(snapshot.zone) : getZoneForX(snapshot.dino.x);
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
    return getState();
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  initRun();

  return {
    loadLevel,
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
