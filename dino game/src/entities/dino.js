/**
 * Dino entity factory and hitbox accessor.
 */
export function createDino(rules) {
  const scale = rules.scale || 1;
  return {
    x: 0,
    y: 0,
    vy: 0,
    speed: rules.runSpeed,
    width: rules.standWidth * scale,
    height: rules.standHeight * scale,
    grounded: true,
    ducking: false,
    justJumped: false,
    justLanded: false,
    jumpsRemaining: rules.maxJumps || 1,
    jetpackFuel: rules.jetpackEnabled ? rules.jetpackFuelDuration : 0,
    jetpackActive: false,
    dashTimer: 0,
    dashCooldownTimer: 0,
    animTime: 0,
    hurtFlashTimer: 0
  };
}

export function getDinoHitbox(dino) {
  return {
    x: dino.x + 2,
    y: dino.y,
    width: Math.max(6, dino.width - 4),
    height: Math.max(6, dino.height - 2)
  };
}
