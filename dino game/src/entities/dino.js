/**
 * Dino entity factory and hitbox accessor.
 */
export function createDino(rules) {
  return {
    x: 0,
    y: 0,
    vy: 0,
    speed: rules.runSpeed,
    width: rules.standWidth,
    height: rules.standHeight,
    grounded: true,
    ducking: false,
    justJumped: false,
    justLanded: false,
    animTime: 0,
    hurtFlashTimer: 0
  };
}

export function getDinoHitbox(dino) {
  // Slight 2px inner forgiveness on edges so near-misses feel fair while matching visual shape
  return {
    x: dino.x + 2,
    y: dino.y,
    width: Math.max(8, dino.width - 4),
    height: Math.max(8, dino.height - 2)
  };
}
