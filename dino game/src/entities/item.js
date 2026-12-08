/**
 * Collectible item entity factory.
 * Types: coin, health, shield, time_warp
 */
export function createItem({ id, type, x, y = 26, width = 22, height = 22 }) {
  return {
    id,
    type,
    x,
    y,
    width,
    height,
    collected: false,
    bobPhase: (x * 0.05) % (Math.PI * 2)
  };
}
