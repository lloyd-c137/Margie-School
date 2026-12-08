/**
 * Versioned LocalStorage persistence for Campaign progress, unlocks, and chat history.
 * Gracefully falls back when storage is unavailable or corrupted.
 */

const CAMPAIGN_STORAGE_KEY = 'btr_campaign_progress_v1';
const CAMPAIGN_STORAGE_VERSION = 1;

export function getDefaultCampaignProgress() {
  return {
    version: CAMPAIGN_STORAGE_VERSION,
    margieDiscovered: false,
    lang: 'zh', // 'zh' | 'en'
    currentStageId: 'L01',
    completedStages: [],
    runtimeOverrides: {},
    chatHistory: []
  };
}

export function loadCampaignProgress(storage = globalThis.localStorage) {
  const defaults = getDefaultCampaignProgress();
  try {
    if (!storage) return defaults;
    const raw = storage.getItem(CAMPAIGN_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== CAMPAIGN_STORAGE_VERSION) {
      return defaults;
    }
    return {
      version: CAMPAIGN_STORAGE_VERSION,
      margieDiscovered: Boolean(parsed.margieDiscovered),
      lang: parsed.lang === 'en' ? 'en' : 'zh',
      currentStageId: typeof parsed.currentStageId === 'string' ? parsed.currentStageId : 'L01',
      completedStages: Array.isArray(parsed.completedStages) ? parsed.completedStages : [],
      runtimeOverrides:
        parsed.runtimeOverrides && typeof parsed.runtimeOverrides === 'object' ? parsed.runtimeOverrides : {},
      chatHistory: Array.isArray(parsed.chatHistory) ? parsed.chatHistory.slice(-30) : []
    };
  } catch {
    return defaults;
  }
}

export function saveCampaignProgress(progress, storage = globalThis.localStorage) {
  try {
    if (!storage) return false;
    const bounded = {
      ...progress,
      version: CAMPAIGN_STORAGE_VERSION,
      chatHistory: (progress.chatHistory || []).slice(-30)
    };
    storage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(bounded));
    return true;
  } catch {
    return false;
  }
}

export function resetCampaignProgress(storage = globalThis.localStorage) {
  const defaults = getDefaultCampaignProgress();
  try {
    if (storage) storage.removeItem(CAMPAIGN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return defaults;
}
