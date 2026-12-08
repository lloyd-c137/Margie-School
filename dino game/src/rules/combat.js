/**
 * Combat rules for Enhanced Endless and optional Sandbox setups.
 * Disabled by default in Classic Endless and introductory Mission levels.
 */
export const COMBAT = {
  enabled: false,
  attackDamage: 10,
  attackCooldown: 0.5, // seconds
  projectileSpeed: 760, // px/s relative to world
  projectileWidth: 14,
  projectileHeight: 6,
  projectileLifetime: 1.2, // seconds
  killReward: 50 // score bonus per defeated enemy
};
