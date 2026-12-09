/**
 * Health, shield, invincibility, and post-hit immunity system.
 */

export function createHealthState(rules) {
  return {
    hp: rules.maxHealth,
    maxHp: rules.maxHealth,
    shieldHits: rules.startingShieldHits || 0,
    immunityTimer: 0,
    dead: false
  };
}

export function stepHealth(health, dt) {
  if (health.immunityTimer > 0) {
    health.immunityTimer = Math.max(0, health.immunityTimer - dt);
  }
}

export function applyDamage(health, amount, rules) {
  if (health.dead) {
    return { damaged: false, reason: 'already_dead' };
  }
  if (rules.invincible) {
    return { damaged: false, reason: 'invincible' };
  }
  const mult = rules.damageMultiplier !== undefined ? rules.damageMultiplier : 1;
  const effectiveAmount = amount * mult;
  if (effectiveAmount <= 0) {
    return { damaged: false, reason: 'zero_damage_multiplier' };
  }
  if (health.immunityTimer > 0) {
    return { damaged: false, reason: 'immune' };
  }
  if (health.shieldHits > 0) {
    health.shieldHits -= 1;
    health.immunityTimer = 0.5;
    return { damaged: false, shieldBroken: true, reason: 'shield' };
  }

  health.hp = Math.max(0, health.hp - effectiveAmount);
  if (health.hp === 0) {
    health.dead = true;
    return { damaged: true, died: true, hp: 0, amount: effectiveAmount };
  }

  health.immunityTimer = rules.damageImmunityDuration;
  return { damaged: true, died: false, hp: health.hp, amount: effectiveAmount };
}

export function healHealth(health, amount) {
  if (health.dead) return 0;
  const before = health.hp;
  health.hp = Math.min(health.maxHp, health.hp + amount);
  return health.hp - before;
}

export function grantShield(health, hits) {
  if (health.dead) return;
  health.shieldHits = Math.max(health.shieldHits, hits);
}
