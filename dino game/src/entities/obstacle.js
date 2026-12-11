/**
 * Obstacle entity factories.
 * Types: cactus, pterodactyl (low/mid/high), spikes, wall.
 */

export function createObstacle({
  id,
  type,
  x,
  y = 0,
  width,
  height,
  vx = 0,
  damage = 1
}) {
  return {
    id,
    type,
    x,
    y,
    width,
    height,
    vx,
    damage,
    animTime: 0,
    hitByPlayer: false
  };
}

export function createCactus(id, x, variant = 'small') {
  if (variant === 'cluster') {
    return createObstacle({ id, type: 'cactus', x, y: 0, width: 44, height: 42 });
  }
  if (variant === 'tall') {
    return createObstacle({ id, type: 'cactus', x, y: 0, width: 24, height: 50 });
  }
  return createObstacle({ id, type: 'cactus', x, y: 0, width: 22, height: 38 });
}

export function createPterodactyl(id, x, altitude = 'mid') {
  const yMap = {
    low: 16,  // jump over
    mid: 32,  // duck under OR high jump
    high: 56  // safe when standing/ducking, punishes careless jump
  };
  return createObstacle({
    id,
    type: 'pterodactyl',
    x,
    y: yMap[altitude] ?? 32,
    width: 38,
    height: 24,
    vx: -55
  });
}

export function createSpikes(id, x, width = 48, height = 20) {
  return createObstacle({
    id,
    type: 'spikes',
    x,
    y: 0,
    width,
    height
  });
}

export function createWall(id, x, width = 48, height = 115) {
  return createObstacle({
    id,
    type: 'wall',
    x,
    y: 0,
    width,
    height
  });
}
