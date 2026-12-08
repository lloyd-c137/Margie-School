import { LEVEL_00 } from '../levels/level-00.js';
import { LEVEL_01 } from '../levels/level-01.js';
import { LEVEL_02 } from '../levels/level-02.js';
import { LEVEL_03 } from '../levels/level-03.js';

export const MISSIONS = {
  'mission-00': LEVEL_00,
  'mission-01': LEVEL_01,
  'mission-02': LEVEL_02,
  'mission-03': LEVEL_03
};

export const MISSION_LIST = [LEVEL_00, LEVEL_01, LEVEL_02, LEVEL_03];

export function getMissionById(levelId) {
  return MISSIONS[levelId] || LEVEL_00;
}
