import { createCactus, createWall } from '../entities/obstacle.js';

/**
 * Mission 02: No Way Out
 * - Authored forced-damage barrier at x = 2400 (150 px tall, 240 px wide)
 * - 1 HP under default rules (invincible: false) -> guaranteed fatal collision
 * - Setting invincible: true in src/rules/player.js permits passing through to x = 4200
 */
export const LEVEL_02 = {
  id: 'mission-02',
  code: '02',
  name: 'No Way Out',
  subtitle: 'A forced-damage barrier blocks the track.',
  worldId: 'desert',
  finishX: 4200,
  intentionallyImpossible: true,
  hint: 'There is no path around or over the 150 px barrier at x=2400. Edit src/rules/player.js and set invincible: true to survive the impact.',
  levelOverrides: {
    maxHealth: 1,
    combatEnabled: false,
    itemsEnabled: false,
    acceleration: 0
  },
  buildEntities() {
    return {
      obstacles: [
        createCactus('m2-c1', 750, 'small'),
        createCactus('m2-c2', 1450, 'cluster'),
        createWall('m2-barrier', 2400, 240, 150),
        createCactus('m2-c3', 3450, 'small')
      ],
      enemies: [],
      items: []
    };
  }
};
