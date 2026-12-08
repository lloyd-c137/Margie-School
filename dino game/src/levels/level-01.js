import { createCactus, createWall } from '../entities/obstacle.js';

/**
 * Mission 01: Impossible Jump
 * - Ordinary obstacles up to x = 3500
 * - 115 px tall, 48 px wide wall at x = 4200
 * - Finish line at x = 6000
 * - 1 HP
 *
 * Under default rules (jumpPower = 540, gravity = 1800), peak jump height is 81 px,
 * making the 115 px wall physically impossible to clear.
 * Editing jumpPower = 800 in src/rules/player.js yields ~177.8 px peak height and clears it.
 */
export const LEVEL_01 = {
  id: 'mission-01',
  code: '01',
  name: 'Impossible Jump',
  subtitle: 'Default jump height: 81 px. Wall height: 115 px.',
  worldId: 'desert',
  finishX: 6000,
  intentionallyImpossible: true,
  hint: 'This 115 px wall at x=4200 cannot be cleared under default jumpPower (540 -> 81 px). Edit src/rules/player.js (e.g. jumpPower: 800) to break the rule, or switch modes anytime.',
  levelOverrides: {
    maxHealth: 1,
    combatEnabled: false,
    itemsEnabled: false,
    acceleration: 0
  },
  buildEntities() {
    return {
      obstacles: [
        createCactus('m1-c1', 700, 'small'),
        createCactus('m1-c2', 1300, 'tall'),
        createCactus('m1-c3', 1950, 'cluster'),
        createCactus('m1-c4', 2650, 'small'),
        createCactus('m1-c5', 3350, 'tall'),
        createWall('m1-wall', 4200, 48, 115),
        createCactus('m1-c6', 5100, 'small')
      ],
      enemies: [],
      items: []
    };
  }
};
