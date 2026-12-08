/**
 * World definitions.
 * Each world has distinct physics multipliers and visual palettes.
 */
export const WORLDS = {
  desert: {
    id: 'desert',
    name: 'DESERT',
    gravityMultiplier: 1.0,
    dayNightCycle: true,
    dayNightPeriod: 28, // seconds per full day/night cycle
    groundColor: '#8A9BAE',
    accentColor: '#A3E635',
    skyTint: '#080D14',
    duskTint: '#111A2B'
  },
  moon: {
    id: 'moon',
    name: 'MOON',
    gravityMultiplier: 1 / 6, // lunar gravity (~0.1667x)
    dayNightCycle: false,
    dayNightPeriod: 0,
    groundColor: '#9FB1C4',
    accentColor: '#75B9F2',
    skyTint: '#05080F',
    duskTint: '#05080F'
  }
};
