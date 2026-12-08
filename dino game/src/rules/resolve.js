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
 * Resolves effective game rules for the unified Break the Rules mode:
 * 1. Base source rules (rules/*.js)
 * 2. World config (desert / moon)
 * 3. Explicit developer/test overrides (highest priority)
 */
export function resolveRules({
  worldId = 'desert',
  explicitOverrides = {}
} = {}) {
  const world = WORLDS[worldId] || WORLDS.desert;

  const base = {
    ...PLAYER,
    ...DIFFICULTY,
    ...COMBAT,
    ...ITEMS,
    combatEnabled: true,
    itemsEnabled: true,
    richObstacles: true,
    worldId: world.id,
    worldName: world.name,
    gravityMultiplier: world.gravityMultiplier,
    dayNightCycle: world.dayNightCycle,
    dayNightPeriod: world.dayNightPeriod
  };

  const merged = {
    ...base,
    ...explicitOverrides
  };

  merged.effectiveGravity = merged.gravity * merged.gravityMultiplier;

  return validateRules(merged);
}
