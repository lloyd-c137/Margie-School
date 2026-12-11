/**
 * Combat-capable enemy entity.
 * Basic flying drone/pterodactyl hazard with HP that can be defeated by projectiles.
 */
export function createEnemy({
  id,
  x,
  y = 30,
  width = 34,
  height = 26,
  hp = 10,
  vx = -45
}) {
  return {
    id,
    type: 'drone',
    x,
    y,
    width,
    height,
    hp,
    maxHp: hp,
    vx,
    alive: true,
    hitFlashTimer: 0,
    animTime: 0
  };
}
