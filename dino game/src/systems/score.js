/**
 * Score calculation and graceful LocalStorage persistence.
 * Explicit formula:
 *   score = floor(distancePx * 0.1) + coins * coinScore + kills * killReward
 */

const HIGH_SCORE_STORAGE_KEY = 'btr_dino_high_scores_v1';
const PREFS_STORAGE_KEY = 'btr_dino_prefs_v1';

export function createScoreState() {
  return {
    distancePx: 0,
    coins: 0,
    kills: 0,
    total: 0
  };
}

export function updateScore(score, dinoX, rules) {
  score.distancePx = Math.max(score.distancePx, dinoX);
  const distancePoints = Math.floor(score.distancePx * 0.1);
  const coinPoints = score.coins * rules.coinScore;
  const killPoints = score.kills * rules.killReward;
  score.total = distancePoints + coinPoints + killPoints;
  return score.total;
}

export function getScoreKey(mode, profile, worldId) {
  if (mode === 'endless') {
    return `endless:${profile}:${worldId}`;
  }
  return null; // Sandbox and Missions do not mix into Endless high scores
}

export function loadHighScores(storage = globalThis.localStorage) {
  try {
    if (!storage) return {};
    const raw = storage.getItem(HIGH_SCORE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveHighScore(key, value, storage = globalThis.localStorage) {
  if (!key) return { saved: false, highScore: value };
  try {
    if (!storage) return { saved: false, highScore: value };
    const all = loadHighScores(storage);
    const prev = Number(all[key]) || 0;
    const next = Math.max(prev, value);
    all[key] = next;
    storage.setItem(HIGH_SCORE_STORAGE_KEY, JSON.stringify(all));
    return { saved: true, highScore: next, isNewBest: value > prev };
  } catch {
    return { saved: false, highScore: value };
  }
}

export function loadPreferences(storage = globalThis.localStorage) {
  const defaults = { muted: false, volume: 0.6, reducedMotion: false };
  try {
    if (!storage) return defaults;
    const raw = storage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      muted: Boolean(parsed.muted),
      volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(1, parsed.volume)) : defaults.volume,
      reducedMotion: Boolean(parsed.reducedMotion)
    };
  } catch {
    return defaults;
  }
}

export function savePreferences(prefs, storage = globalThis.localStorage) {
  try {
    if (!storage) return false;
    storage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}
