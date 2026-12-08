/**
 * Power-up timers (Time Warp).
 * Time Warp duration ticks in real simulation seconds and never stacks permanently.
 */

export function createPowerupsState() {
  return {
    timeWarpTimer: 0,
    timeScale: 1
  };
}

export function activateTimeWarp(powerups, rules) {
  powerups.timeWarpTimer = rules.timeWarpDuration;
  powerups.timeScale = rules.timeWarpScale;
}

export function stepPowerups(powerups, realDt, rules) {
  if (powerups.timeWarpTimer > 0) {
    powerups.timeWarpTimer = Math.max(0, powerups.timeWarpTimer - realDt);
    powerups.timeScale = powerups.timeWarpTimer > 0 ? rules.timeWarpScale : 1;
  } else {
    powerups.timeScale = 1;
  }
}
