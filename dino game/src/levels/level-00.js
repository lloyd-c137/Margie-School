import { createCactus, createPterodactyl } from '../entities/obstacle.js';

export const LEVEL_00 = {
  id: 'mission-00',
  code: '00',
  name: 'The Beginning',
  subtitle: 'Standard rules. Master jump & duck.',
  worldId: 'desert',
  finishX: 3200,
  intentionallyImpossible: false,
  hint: 'Use Space/Up to jump over cacti and Down/S to duck under mid-altitude pterodactyls.',
  levelOverrides: {
    maxHealth: 1,
    combatEnabled: false,
    itemsEnabled: false,
    acceleration: 0
  },
  buildEntities() {
    return {
      obstacles: [
        createCactus('m0-c1', 650, 'small'),
        createCactus('m0-c2', 1150, 'tall'),
        createPterodactyl('m0-p1', 1680, 'mid'),
        createCactus('m0-c3', 2150, 'cluster'),
        createPterodactyl('m0-p2', 2880, 'low')
      ],
      enemies: [],
      items: []
    };
  }
};
