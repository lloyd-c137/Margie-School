/**
 * Fixed-timestep 2D runner physics with multi-jump, jetpack, dash, and scale support.
 * Coordinate convention:
 * - x: horizontal world position in px (increases forward)
 * - y: height above ground in px (y = 0 is grounded, y > 0 is airborne)
 */

export function stepDinoPhysics(dino, input, rules, dt) {
  const prevX = dino.x;
  const prevY = dino.y;
  const scale = rules.scale || 1;

  const wantsDuck = Boolean(input.duck);
  const wantsJumpHold = Boolean(input.jump);
  const wantsJumpEdge = input.jumpEdge !== undefined ? Boolean(input.jumpEdge) : wantsJumpHold;
  const wantsDash = Boolean(input.dash);

  dino.justJumped = false;
  dino.justLanded = false;
  dino.jetpackActive = false;

  // Dash cooldown & activation
  if (dino.dashCooldownTimer > 0) {
    dino.dashCooldownTimer = Math.max(0, dino.dashCooldownTimer - dt);
  }
  if (dino.dashTimer > 0) {
    dino.dashTimer = Math.max(0, dino.dashTimer - dt);
  }
  if (rules.dashEnabled && wantsDash && dino.dashCooldownTimer <= 0) {
    dino.dashTimer = rules.dashDuration;
    dino.dashCooldownTimer = rules.dashCooldown;
  }

  // Grounded vs Airborne jump & duck
  if (dino.grounded) {
    dino.jumpsRemaining = rules.maxJumps || 1;
    dino.jetpackFuel = rules.jetpackFuelDuration || 2.0;
    dino.ducking = wantsDuck;

    if (wantsJumpEdge && !wantsDuck && dino.jumpsRemaining > 0) {
      dino.vy = rules.jumpPower;
      dino.grounded = false;
      dino.ducking = false;
      dino.jumpsRemaining -= 1;
      dino.justJumped = true;
    }
  } else {
    dino.ducking = wantsDuck;

    // Air jump (edge-triggered only, when maxJumps > 1)
    if (wantsJumpEdge && !wantsDuck && dino.jumpsRemaining > 0) {
      dino.vy = rules.jumpPower;
      dino.jumpsRemaining -= 1;
      dino.justJumped = true;
    } else if (rules.jetpackEnabled && wantsJumpHold && !wantsDuck && dino.jetpackFuel > 0) {
      // Jetpack thrust while holding Space in air
      dino.jetpackActive = true;
      dino.jetpackFuel = Math.max(0, dino.jetpackFuel - dt);
    }
  }

  // Horizontal advance (dash multiplies speed while active)
  const effectiveSpeed = dino.dashTimer > 0 ? dino.speed * rules.dashMultiplier : dino.speed;
  dino.x += effectiveSpeed * dt;

  // Vertical integration
  if (!dino.grounded) {
    let ay = -rules.effectiveGravity * (dino.ducking ? rules.fastFallGravityMultiplier : 1);
    if (dino.jetpackActive) {
      ay += rules.jetpackThrust;
    }

    dino.y = dino.y + dino.vy * dt + 0.5 * ay * dt * dt;
    dino.vy = dino.vy + ay * dt;

    if (dino.jetpackActive && dino.vy > rules.jetpackMaxUpSpeed) {
      dino.vy = rules.jetpackMaxUpSpeed;
    }

    if (dino.y <= 0) {
      dino.y = 0;
      dino.vy = 0;
      dino.grounded = true;
      dino.justLanded = true;
      dino.jumpsRemaining = rules.maxJumps || 1;
      dino.jetpackFuel = rules.jetpackFuelDuration || 2.0;
    }
  }

  // Update active hitbox dimensions (standing vs crouching, scaled)
  if (dino.ducking && dino.grounded) {
    dino.width = rules.duckWidth * scale;
    dino.height = rules.duckHeight * scale;
  } else {
    dino.width = rules.standWidth * scale;
    dino.height = rules.standHeight * scale;
  }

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
