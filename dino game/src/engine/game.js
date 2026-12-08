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
import { getMissionById } from '../modes/mission.js';

export const SNAPSHOT_VERSION = 1;
export const FIXED_DT = 1 / 60;

/**
 * Creates a deterministic, headless-capable Break the Rules game simulation.
 */
export function createGame({
  mode = 'endless', // 'endless' | 'mission' | 'sandbox'
  profile = 'classic', // 'classic' | 'enhanced'
  worldId = 'desert', // 'desert' | 'moon'
  missionId = 'mission-00',
  seed = 20261208,
  explicitOverrides = {},
  storage = globalThis.localStorage
} = {}) {
  const listeners = new Set();

  let config = {
    mode,
    profile,
    worldId,
    missionId,
    seed,
    explicitOverrides
  };

  let rules = null;
  let rng = null;
  let status = 'ready'; // 'ready' | 'running' | 'paused' | 'game_over' | 'mission_complete'
  let simTime = 0;
  let worldTime = 0;
  let tickCount = 0;
  let highScore = 0;
  let isNewBest = false;
  let currentMission = null;
  let spawner = null;
  let dino = null;
  let health = null;
  let powerups = null;
  let combat = null;
  let score = null;
  let entities = null;
  let particles = [];
  let failureReason = null;

  function emit(type, payload = {}) {
    const event = { type, tick: tickCount, simTime, ...payload };
    for (const fn of listeners) {
      fn(event);
    }
  }

  function refreshHighScore() {
    const key = getScoreKey(config.mode, config.profile, config.worldId);
    if (!key) {
      highScore = 0;
      return;
    }
    const all = loadHighScores(storage);
    highScore = Number(all[key]) || 0;
  }

  function initRun(nextConfig = {}) {
    config = { ...config, ...nextConfig };
    currentMission =
      config.mode === 'mission'
        ? getMissionById(config.missionId)
        : config.mode === 'sandbox' && config.missionId
        ? getMissionById(config.missionId)
        : null;

    const effectiveWorld =
      config.mode === 'mission' && currentMission
        ? currentMission.worldId
        : config.worldId;

    const effectiveProfile =
      config.mode === 'mission'
        ? 'classic'
        : config.profile;

    const levelOverrides = currentMission ? currentMission.levelOverrides : {};

    rules = resolveRules({
      worldId: effectiveWorld,
      profile: effectiveProfile,
      levelOverrides,
      explicitOverrides: config.explicitOverrides
    });

    rng = createRng(config.seed);
    status = 'ready';
    simTime = 0;
    worldTime = 0;
    tickCount = 0;
    isNewBest = false;
    failureReason = null;
    particles = [];

    dino = createDino(rules);
    health = createHealthState(rules);
    powerups = createPowerupsState();
    combat = createCombatState();
    score = createScoreState();

    if (currentMission) {
      entities = currentMission.buildEntities();
      spawner = null;
    } else {
      entities = { obstacles: [], enemies: [], items: [] };
      spawner = createSpawnerState(740);
      stepEndlessSpawner(spawner, entities, dino.x, dino.speed, rules, rng);
    }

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

  function stepParticles(dt) {
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 420 * dt;
      p.life -= dt;
    }
    particles = particles.filter((p) => p.life > 0);
  }

  function handleDamage(amount, sourceType, sourceId) {
    const res = applyDamage(health, amount, rules);
    if (res.shieldBroken) {
      spawnBurst(dino.x + dino.width * 0.5, dino.y + dino.height * 0.5, '#75B9F2', 10);
      emit('shield_break', { sourceType, sourceId });
    } else if (res.damaged) {
      dino.hurtFlashTimer = 0.28;
      spawnBurst(dino.x + dino.width * 0.5, dino.y + dino.height * 0.5, '#E85D68', 10);
      emit('hit', { hp: health.hp, sourceType, sourceId });

      if (res.died) {
        status = 'game_over';
        failureReason = sourceType;
        const key = getScoreKey(config.mode, config.profile, config.worldId);
        if (key) {
          const saved = saveHighScore(key, score.total, storage);
          highScore = Math.max(highScore, saved.highScore);
          isNewBest = Boolean(saved.isNewBest);
        }
        emit('game_over', { score: score.total, highScore, isNewBest, reason: sourceType });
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

    // 2. Speed progression in Endless/Sandbox
    if (!currentMission && rules.acceleration > 0) {
      dino.speed = Math.min(rules.maxSpeed, rules.baseSpeed + worldTime * rules.acceleration);
    } else {
      dino.speed = rules.runSpeed;
    }

    // 3. Weapon input
    if (input.attack) {
      const fired = tryFireProjectile(combat, dino, rules);
      if (fired) {
        emit('shoot', { projectileId: fired.id });
      }
    }

    // 4. Dino physics
    const prevBox = getDinoHitbox(dino);
    stepDinoPhysics(dino, input, rules, worldDt);
    const nextBox = getDinoHitbox(dino);

    if (dino.justJumped) emit('jump');
    if (dino.justLanded) emit('land');

    // 5. Move obstacles (pterodactyls) & enemies
    for (const obs of entities.obstacles) {
      obs.animTime += worldDt;
      if (obs.vx !== 0) {
        obs.x += obs.vx * worldDt;
      }
    }
    for (const enemy of entities.enemies) {
      if (!enemy.alive) continue;
      enemy.animTime += worldDt;
      if (enemy.hitFlashTimer > 0) {
        enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - FIXED_DT);
      }
      enemy.x += enemy.vx * worldDt;
    }

    // 6. Combat step
    const combatRes = stepCombat(combat, entities.enemies, dino.x, worldDt);
    for (const killed of combatRes.kills) {
      score.kills += 1;
      spawnBurst(killed.x + killed.width * 0.5, killed.y + killed.height * 0.5, '#F5CC62', 12);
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
        } else if (item.type === 'health') {
          healHealth(health, rules.healthRestore);
          spawnBurst(item.x + 10, item.y + 10, '#A3E635', 8);
        } else if (item.type === 'shield') {
          grantShield(health, rules.shieldHits);
          spawnBurst(item.x + 10, item.y + 10, '#75B9F2', 8);
        } else if (item.type === 'time_warp') {
          activateTimeWarp(powerups, rules);
          spawnBurst(item.x + 10, item.y + 10, '#75B9F2', 10);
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

    // 9. Score & Mission finish check
    updateScore(score, dino.x, rules);

    if (status === 'running' && currentMission && dino.x >= currentMission.finishX) {
      status = 'mission_complete';
      spawnBurst(dino.x + 20, dino.y + 30, '#A3E635', 16);
      emit('mission_complete', {
        missionId: currentMission.id,
        score: score.total,
        distance: dino.x
      });
    }

    // 10. Endless/Sandbox spawning
    if (status === 'running' && !currentMission && spawner) {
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
      mission: currentMission
        ? {
            id: currentMission.id,
            code: currentMission.code,
            name: currentMission.name,
            subtitle: currentMission.subtitle,
            finishX: currentMission.finishX,
            intentionallyImpossible: currentMission.intentionallyImpossible,
            hint: currentMission.hint
          }
        : null,
      dino,
      health,
      powerups,
      combat,
      score,
      highScore,
      isNewBest,
      failureReason,
      entities,
      particles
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
      spawner,
      dino,
      health,
      powerups,
      combat,
      score,
      highScore,
      isNewBest,
      failureReason,
      entities,
      particles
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
    spawner = snapshot.spawner ? structuredClone(snapshot.spawner) : null;
    dino = structuredClone(snapshot.dino);
    health = structuredClone(snapshot.health);
    powerups = structuredClone(snapshot.powerups);
    combat = structuredClone(snapshot.combat);
    score = structuredClone(snapshot.score);
    highScore = snapshot.highScore;
    isNewBest = Boolean(snapshot.isNewBest);
    failureReason = snapshot.failureReason || null;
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
