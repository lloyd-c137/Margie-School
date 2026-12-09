import { sweptBoxOverlap } from '../engine/collision.js';

/**
 * Ranged combat system: attack cooldown, projectile movement, enemy damage & kill rewards.
 */

export function createCombatState() {
  return {
    cooldownTimer: 0,
    nextProjectileId: 1,
    projectiles: []
  };
}

export function tryFireProjectile(combat, dino, rules) {
  if (!rules.combatEnabled || combat.cooldownTimer > 0) {
    return null;
  }

  const sizeMult = rules.projectileSize || 1;
  const proj = {
    id: combat.nextProjectileId++,
    x: dino.x + dino.width,
    y: dino.y + Math.max(10, dino.height * 0.65),
    width: rules.projectileWidth * sizeMult,
    height: rules.projectileHeight * sizeMult,
    vx: dino.speed + rules.projectileSpeed,
    lifetime: rules.projectileLifetime,
    damage: rules.attackDamage,
    active: true
  };

  combat.projectiles.push(proj);
  combat.cooldownTimer = rules.attackCooldown;
  return proj;
}

export function stepCombat(combat, enemies, dinoX, dt) {
  if (combat.cooldownTimer > 0) {
    combat.cooldownTimer = Math.max(0, combat.cooldownTimer - dt);
  }

  const hits = [];
  const kills = [];

  for (const proj of combat.projectiles) {
    if (!proj.active) continue;

    const prevBox = {
      x: proj.x,
      y: proj.y,
      width: proj.width,
      height: proj.height
    };

    proj.x += proj.vx * dt;
    proj.lifetime -= dt;

    if (proj.lifetime <= 0 || proj.x > dinoX + 1200) {
      proj.active = false;
      continue;
    }

    const nextBox = {
      x: proj.x,
      y: proj.y,
      width: proj.width,
      height: proj.height
    };

    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      if (sweptBoxOverlap(prevBox, nextBox, enemy)) {
        proj.active = false;
        enemy.hp = Math.max(0, enemy.hp - proj.damage);
        enemy.hitFlashTimer = 0.14;
        hits.push({ projectileId: proj.id, enemyId: enemy.id, remainingHp: enemy.hp });
        if (enemy.hp === 0) {
          enemy.alive = false;
          kills.push(enemy);
        }
        break;
      }
    }
  }

  // Clean up expired/hit projectiles
  combat.projectiles = combat.projectiles.filter((p) => p.active);

  return { hits, kills };
}
