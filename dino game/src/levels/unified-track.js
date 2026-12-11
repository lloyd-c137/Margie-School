import { createCactus, createPterodactyl, createSpikes, createWall, createObstacle } from '../entities/obstacle.js';
import { createEnemy } from '../entities/enemy.js';
import { createItem } from '../entities/item.js';

/**
 * Unified Break the Rules Track:
 * Combines introductory action, all rich items/combat, and authored rule-breaking
 * barriers into a single continuous run before transitioning into infinite Endless.
 */
export const UNIFIED_ZONES = [
  { id: 'zone-01', code: '01', name: 'THE BEGINNING', startX: 0, endX: 3600 },
  { id: 'zone-02', code: '02', name: 'IMPOSSIBLE JUMP', startX: 3600, endX: 5800 },
  { id: 'zone-03', code: '03', name: 'NO WAY OUT', startX: 5800, endX: 8000 },
  { id: 'zone-04', code: '04', name: 'ONE MORE JUMP', startX: 8000, endX: 10800 },
  { id: 'zone-endless', code: '∞', name: 'ENDLESS OVERDRIVE', startX: 10800, endX: Infinity }
];

export const ENDLESS_START_X = 11200;

export function getZoneForX(x) {
  for (let i = UNIFIED_ZONES.length - 1; i >= 0; i--) {
    if (x >= UNIFIED_ZONES[i].startX) {
      return UNIFIED_ZONES[i];
    }
  }
  return UNIFIED_ZONES[0];
}

export function getRuleBreakHint(obstacleId) {
  if (obstacleId === 'z2-wall') {
    return 'Impossible Jump: Default jumpPower (540 -> 81 px) cannot clear the 115 px wall at x=4200. Edit src/rules/player.js (e.g. jumpPower: 800) to break the rule!';
  }
  if (obstacleId === 'z3-barrier') {
    return 'No Way Out: The 150 px barrier at x=6400 deals lethal damage. Edit src/rules/player.js and set invincible: true to pass through!';
  }
  if (obstacleId === 'z4-chasm') {
    return 'One More Jump: Default single-jump span (~220 px) cannot clear the 380 px spike field at x=8800. Increase runSpeed (e.g. 900) in src/rules/player.js!';
  }
  return null;
}

export function buildUnifiedEntities() {
  return {
    obstacles: [
      // Zone 01: The Beginning (solvable warm-up with cacti, pterodactyls, spikes)
      createCactus('z1-c1', 680, 'small'),
      createCactus('z1-c2', 1200, 'tall'),
      createPterodactyl('z1-p1', 1780, 'mid'),
      createSpikes('z1-s1', 2280, 56, 20),
      createCactus('z1-c3', 2820, 'cluster'),
      createPterodactyl('z1-p2', 3380, 'low'),

      // Zone 02: Impossible Jump (115 px tall, 48 px wide wall at x = 4200)
      createCactus('z2-c1', 3780, 'small'),
      createWall('z2-wall', 4200, 48, 115),
      createCactus('z2-c2', 5050, 'tall'),

      // Zone 03: No Way Out (forced-damage lethal barrier at x = 6400)
      createSpikes('z3-s1', 5980, 64, 20),
      createObstacle({ id: 'z3-barrier', type: 'wall', x: 6400, y: 0, width: 220, height: 150, damage: 99 }),
      createCactus('z3-c1', 7350, 'small'),

      // Zone 04: One More Jump (380 px wide spike chasm at x = 8800)
      createCactus('z4-c1', 8220, 'small'),
      createSpikes('z4-chasm', 8800, 380, 24),
      createPterodactyl('z4-p1', 9900, 'mid'),
      createCactus('z4-c2', 10450, 'cluster')
    ],
    enemies: [
      createEnemy({ id: 'z1-e1', x: 1520, y: 28, hp: 10 }),
      createEnemy({ id: 'z2-e1', x: 4720, y: 28, hp: 10 }),
      createEnemy({ id: 'z3-e1', x: 7020, y: 28, hp: 10 }),
      createEnemy({ id: 'z4-e1', x: 9600, y: 28, hp: 10 })
    ],
    items: [
      createItem({ id: 'z1-i1', type: 'coin', x: 940, y: 32 }),
      createItem({ id: 'z1-i2', type: 'shield', x: 2050, y: 42 }),
      createItem({ id: 'z1-i3', type: 'coin', x: 2560, y: 32 }),
      createItem({ id: 'z1-i4', type: 'time_warp', x: 3060, y: 46 }),
      createItem({ id: 'z2-i1', type: 'health', x: 3960, y: 34 }),
      createItem({ id: 'z2-i2', type: 'coin', x: 5450, y: 32 }),
      createItem({ id: 'z3-i1', type: 'coin', x: 6180, y: 36 }),
      createItem({ id: 'z4-i1', type: 'shield', x: 8480, y: 42 }),
      createItem({ id: 'z4-i2', type: 'health', x: 10180, y: 34 })
    ]
  };
}
