/**
 * Fixed-timestep 2D runner physics.
 * Coordinate convention:
 * - x: horizontal world position in px (increases forward)
 * - y: height above ground in px (y = 0 is grounded, y > 0 is airborne)
 */

export function stepDinoPhysics(dino, input, rules, dt) {
  const prevX = dino.x;
  const prevY = dino.y;

  // Ducking on ground vs fast-falling in air
  const wantsDuck = Boolean(input.duck);
  const wantsJump = Boolean(input.jump);

  if (dino.grounded) {
    dino.ducking = wantsDuck;
    if (wantsJump && !wantsDuck) {
      dino.vy = rules.jumpPower;
      dino.grounded = false;
      dino.ducking = false;
      dino.justJumped = true;
    } else {
      dino.justJumped = false;
    }
  } else {
    dino.justJumped = false;
    dino.ducking = wantsDuck;
  }

  // Horizontal advance using world speed
  dino.x += dino.speed * dt;

  // Vertical integration using exact constant-acceleration kinematics
  if (!dino.grounded) {
    const accelMultiplier = dino.ducking ? rules.fastFallGravityMultiplier : 1;
    const ay = -rules.effectiveGravity * accelMultiplier;
    dino.y = dino.y + dino.vy * dt + 0.5 * ay * dt * dt;
    dino.vy = dino.vy + ay * dt;

    if (dino.y <= 0) {
      dino.y = 0;
      dino.vy = 0;
      dino.grounded = true;
      dino.justLanded = true;
    } else {
      dino.justLanded = false;
    }
  } else {
    dino.justLanded = false;
  }

  // Update active hitbox dimensions (standing vs crouching)
  if (dino.ducking && dino.grounded) {
    dino.width = rules.duckWidth;
    dino.height = rules.duckHeight;
  } else {
    dino.width = rules.standWidth;
    dino.height = rules.standHeight;
  }

  // Advance run/hurt animation clock
  dino.animTime += dt;
  if (dino.hurtFlashTimer > 0) {
    dino.hurtFlashTimer = Math.max(0, dino.hurtFlashTimer - dt);
  }

  return { prevX, prevY };
}

/**
 * Analytical maximum jump height under given jumpPower and effectiveGravity.
 */
export function computeMaxJumpHeight(jumpPower, effectiveGravity) {
  return (jumpPower * jumpPower) / (2 * effectiveGravity);
}
