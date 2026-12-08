/**
 * Difficulty progression rules for Endless and Sandbox modes.
 */
export const DIFFICULTY = {
  baseSpeed: 320, // px/s
  maxSpeed: 680, // px/s cap
  acceleration: 6.5, // px/s added per second of survival
  minReactionTime: 0.48, // minimum seconds between reachable obstacle clusters
  maxReactionTime: 1.35 // maximum seconds between obstacle clusters
};
