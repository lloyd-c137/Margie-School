import { PLAYER } from './player.js';
import { WORLDS } from './world.js';
import { DIFFICULTY } from './difficulty.js';
import { COMBAT } from './combat.js';
import { ITEMS } from './items.js';
import { RULE_REGISTRY } from './registry.js';

/**
 * Resolves effective game rules using strict precedence:
 * 1. Base registry defaults & source files (rules/*.js)
 * 2. World defaults (desert / moon)
 * 3. Stage preset overrides (Campaign stages L01..L06 or Free Play / Free Lab)
 * 4. Runtime rule overrides (validated via Rule Registry)
 * 5. Explicit developer/test overrides (never exposed to AI tools)
 */
export function resolveRules({
  worldId = 'desert',
  stagePreset = {},
  runtimeOverrides = {},
  explicitOverrides = {}
} = {}) {
  const world = WORLDS[worldId] || WORLDS.desert;

  const registryDefaults = {};
  for (const [id, def] of Object.entries(RULE_REGISTRY)) {
    registryDefaults[id] = def.defaultValue;
  }

  const base = {
    ...registryDefaults,
    ...PLAYER,
    ...DIFFICULTY,
    ...COMBAT,
    ...ITEMS,
    worldId: world.id,
    worldName: world.name,
    gravityMultiplier: world.gravityMultiplier,
    dayNightCycle: world.dayNightCycle,
    dayNightPeriod: world.dayNightPeriod
  };

  // World effective gravity default (only if not explicitly overridden by stage/runtime)
  base.effectiveGravity = base.gravity * world.gravityMultiplier;

  const merged = {
    ...base,
    ...stagePreset,
    ...runtimeOverrides,
    ...explicitOverrides
  };

  // Reconcile maxSpeed with runSpeed so speed edits always take effect
  if (merged.runSpeed > merged.maxSpeed) {
    merged.maxSpeed = merged.runSpeed;
  }

  if (!Number.isFinite(merged.gravity) || merged.gravity <= 0 || !Number.isFinite(merged.effectiveGravity) || merged.effectiveGravity <= 0) {
    throw new Error(`Invalid gravity rule: ${merged.gravity}`);
  }

  return merged;
}
