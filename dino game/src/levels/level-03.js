import { createCactus, createSpikes } from '../entities/obstacle.js';

/**
 * Mission 03: One More Jump
 * - Wide 420 px spike field at x = 2800..3220
 * - Default single-jump horizontal span is ~220 px (320 px/s * 0.6s + dino width),
 *   so default movement rules cannot cross the 420 px hazard.
 * - Future lessons will create new movement abilities; for now, modifying movement
 *   parameters in src/rules/player.js (e.g. runSpeed: 760, or jumpPower + gravity)
 *   demonstrates rule-driven solvability.
 */
export const LEVEL_03 = {
  id: 'mission-03',
  code: '03',
  name: 'One More Jump',
  subtitle: 'A 420 px wide spike chasm beyond default jump range.',
  worldId: 'desert',
  finishX: 4600,
  intentionallyImpossible: true,
  hint: 'Default single-jump range (~220 px) cannot clear the 420 px spike field at x=2800. Modify movement rules in src/rules/player.js (e.g. runSpeed: 760) to cross it.',
  levelOverrides: {
    maxHealth: 1,
    combatEnabled: false,
    itemsEnabled: false,
    acceleration: 0
  },
  buildEntities() {
    return {
      obstacles: [
        createCactus('m3-c1', 750, 'small'),
        createSpikes('m3-s1', 1450, 72, 20),
        createSpikes('m3-chasm', 2800, 380, 24),
        createCactus('m3-c2', 3900, 'small')
      ],
      enemies: [],
      items: []
    };
  }
};
