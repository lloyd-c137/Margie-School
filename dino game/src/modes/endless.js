import { createCactus, createPterodactyl, createSpikes, createWall } from '../entities/obstacle.js';
import { createEnemy } from '../entities/enemy.js';
import { createItem } from '../entities/item.js';

/**
 * Seeded procedural spawner for Endless (Classic & Enhanced) and Sandbox modes.
 * Guarantees reachable spacing based on current run speed and world gravity.
 */
export function createSpawnerState(startX = 760) {
  return {
    nextSpawnX: startX,
    nextEntityId: 1
  };
}

export function stepEndlessSpawner(spawner, entities, dinoX, speed, rules, rng) {
  const spawnHorizon = dinoX + 1250;

  while (spawner.nextSpawnX < spawnHorizon) {
    const x = spawner.nextSpawnX;
    const idPrefix = `sp-${spawner.nextEntityId++}`;

    // Compute reachable minimum gap based on flight time + reaction buffer
    const flightTime = (2 * rules.jumpPower) / rules.effectiveGravity;
    const jumpDistance = speed * flightTime;
    const safeMinGap = Math.max(240, jumpDistance * 1.15 + speed * rules.minReactionTime);
    const safeMaxGap = safeMinGap + speed * (rules.maxReactionTime - rules.minReactionTime);

    const roll = rng.next();

    if (!rules.richObstacles) {
      // Classic Endless: cacti and variable-altitude pterodactyls
      if (roll < 0.72) {
        const variant = rng.pick(['small', 'tall', 'cluster']);
        entities.obstacles.push(createCactus(`${idPrefix}-c`, x, variant));
      } else {
        const alt = rng.pick(['low', 'mid', 'high']);
        entities.obstacles.push(createPterodactyl(`${idPrefix}-p`, x, alt));
      }
    } else {
      // Enhanced Endless: cacti, pterodactyls, spikes, jumpable walls (in moon or low height), enemies, and items
      if (roll < 0.36) {
        const variant = rng.pick(['small', 'tall', 'cluster']);
        entities.obstacles.push(createCactus(`${idPrefix}-c`, x, variant));
      } else if (roll < 0.56) {
        const alt = rng.pick(['low', 'mid', 'high']);
        entities.obstacles.push(createPterodactyl(`${idPrefix}-p`, x, alt));
      } else if (roll < 0.74) {
        const spikeWidth = rng.int(44, 84);
        entities.obstacles.push(createSpikes(`${idPrefix}-s`, x, spikeWidth, 20));
      } else if (roll < 0.84) {
        // Jumpable wall (<= 66 px in desert, up to 110 px in low-gravity moon)
        const maxJump = (rules.jumpPower * rules.jumpPower) / (2 * rules.effectiveGravity);
        const wallHeight = Math.min(Math.floor(maxJump * 0.72), rules.worldId === 'moon' ? 110 : 62);
        entities.obstacles.push(createWall(`${idPrefix}-w`, x, 36, Math.max(40, wallHeight)));
      } else {
        // Combat enemy drone
        const enemyY = rng.pick([18, 34, 48]);
        entities.enemies.push(createEnemy({ id: `${idPrefix}-e`, x, y: enemyY, hp: 10 }));
      }

      // Spawn collectible items safely between obstacles
      if (rules.itemsEnabled && rng.next() < 0.65) {
        const itemRoll = rng.next();
        let itemType = 'coin';
        if (itemRoll > 0.88) itemType = 'time_warp';
        else if (itemRoll > 0.74) itemType = 'shield';
        else if (itemRoll > 0.60) itemType = 'health';

        const itemX = x + safeMinGap * 0.52;
        const itemY = rng.pick([22, 46, 68]);
        entities.items.push(createItem({ id: `${idPrefix}-i`, type: itemType, x: itemX, y: itemY }));
      }
    }

    spawner.nextSpawnX += rng.range(safeMinGap, safeMaxGap);
  }

  // Prune entities far behind the camera to prevent memory/entity leaks during long runs
  const cullX = dinoX - 350;
  entities.obstacles = entities.obstacles.filter((o) => o.x + o.width > cullX);
  entities.enemies = entities.enemies.filter((e) => e.alive && e.x + e.width > cullX);
  entities.items = entities.items.filter((i) => !i.collected && i.x + i.width > cullX);
}
