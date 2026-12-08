/**
 * Player baseline rules.
 *
 * Developers and learners can edit these values directly to change
 * how the dinosaur moves, jumps, and survives in the world.
 * Units: pixels (px) and seconds (s).
 */
export const PLAYER = {
  maxHealth: 3,
  runSpeed: 320, // px/s
  jumpPower: 540, // px/s (initial upward speed; default peak = 540^2 / (2 * 1800) = 81 px)
  gravity: 1800, // px/s^2
  fastFallGravityMultiplier: 2.8, // applied when holding Down/S in mid-air
  standWidth: 32, // logical px
  standHeight: 40, // logical px
  duckWidth: 42, // logical px
  duckHeight: 22, // logical px
  invincible: false, // when true, obstacles and enemies deal no HP damage
  damageImmunityDuration: 1.0 // seconds of post-hit immunity in multi-HP modes
};
