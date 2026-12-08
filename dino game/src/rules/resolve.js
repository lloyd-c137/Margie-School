import { PLAYER } from './player.js';
import { WORLDS } from './world.js';
import { DIFFICULTY } from './difficulty.js';
import { COMBAT } from './combat.js';
import { ITEMS } from './items.js';

const POSITIVE_NUMBERS = [
  'maxHealth',
  'runSpeed',
  'jumpPower',
  'gravity',
  'fastFallGravityMultiplier',
  'standWidth',
  'standHeight',
  'duckWidth',
  'duckHeight',
  'damageImmunityDuration',
  'gravityMultiplier',
  'baseSpeed',
  'maxSpeed',
  'attackDamage',
  'attackCooldown',
  'projectileSpeed'
];

function validateRules(rules) {
  for (const key of POSITIVE_NUMBERS) {
    if (key in rules && (!Number.isFinite(rules[key]) || rules[key] <= 0)) {
      throw new Error(`Invalid rule "${key}": expected positive finite number, got ${rules[key]}`);
    }
  }
  if (typeof rules.invincible !== 'boolean') {
    throw new Error(`Invalid rule "invincible": expected boolean, got ${rules.invincible}`);
  }
  if (typeof rules.combatEnabled !== 'boolean') {
    throw new Error(`Invalid rule "combatEnabled": expected boolean, got ${rules.combatEnabled}`);
  }
  return rules;
}

/**
 * Resolves effective game rules using explicit precedence:
 * 1. Base source rules (rules/*.js)
 * 2. World & mode profile defaults (Classic vs Enhanced, Desert vs Moon)
 * 3. Level overrides (e.g. Mission 01 forces 1 HP)
 * 4. Explicit developer/test overrides (highest priority)
 */
export function resolveRules({
  worldId = 'desert',
  profile = 'classic',
  levelOverrides = {},
  explicitOverrides = {}
} = {}) {
  const world = WORLDS[worldId] || WORLDS.desert;

  const profileOverrides =
    profile === 'enhanced'
      ? {
          maxHealth: PLAYER.maxHealth,
          combatEnabled: true,
          itemsEnabled: true,
          richObstacles: true
        }
      : {
          maxHealth: 1,
          combatEnabled: false,
          itemsEnabled: false,
          richObstacles: false
        };

  const base = {
    ...PLAYER,
    ...DIFFICULTY,
    ...COMBAT,
    ...ITEMS,
    combatEnabled: COMBAT.enabled,
    worldId: world.id,
    worldName: world.name,
    gravityMultiplier: world.gravityMultiplier,
    dayNightCycle: world.dayNightCycle,
    dayNightPeriod: world.dayNightPeriod
  };

  // Merge in strict precedence order
  const merged = {
    ...base,
    ...profileOverrides,
    ...levelOverrides,
    ...explicitOverrides
  };

  // Compute effective gravity after world multiplier unless explicitOverrides set effectiveGravity directly
  merged.effectiveGravity = merged.gravity * merged.gravityMultiplier;

  return validateRules(merged);
}
