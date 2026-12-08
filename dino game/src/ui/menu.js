import { CAMPAIGN_STAGES } from '../campaign/stages.js';

/**
 * Top toolbar: hidden/minimal during initial pre-discovery opening so the player
 * starts in a pure Dino runner, and reveals Campaign stage switcher, Free Play,
 * Free Lab, and audio/accessibility settings after discovery.
 */
export function renderMenu(container, {
  margieDiscovered,
  mode,
  stageId,
  worldId,
  completedStages,
  lang
}, prefs, callbacks) {
  const isZh = lang === 'zh';

  if (!margieDiscovered && mode === 'campaign' && stageId === 'L01') {
    container.innerHTML = `
      <div class="toolbar toolbar-minimal">
        <span class="muted-small">${isZh ? '按 SPACE 开始奔跑 · 探索前方的世界' : 'Press SPACE to run · Explore the track ahead'}</span>
        <div class="toolbar-group toolbar-prefs">
          <button type="button" class="tb-btn" id="pref-mute">${prefs.muted ? 'MUTED' : 'SFX ON'}</button>
          <button type="button" class="tb-btn" id="skip-to-lab">${isZh ? '跳过引导 → Free Lab' : 'Skip Intro → Free Lab'}</button>
        </div>
      </div>
    `;
    container.querySelector('#pref-mute').addEventListener('click', callbacks.onToggleMute);
    container.querySelector('#skip-to-lab').addEventListener('click', callbacks.onOpenFreeLab);
    return;
  }

  const stageButtons = CAMPAIGN_STAGES.map((s) => {
    const done = completedStages.includes(s.id);
    const active = mode === 'campaign' && stageId === s.id;
    return `<button type="button" class="tb-btn ${active ? 'active' : ''} ${done ? 'tb-done' : ''}" data-stage="${s.id}" title="${s.title}">
      ${s.id}${done ? ' ✓' : ''}
    </button>`;
  }).join('');

  container.innerHTML = `
    <div class="toolbar">
      <div class="toolbar-group" role="group" aria-label="Campaign Stages">
        ${stageButtons}
      </div>

      <div class="toolbar-group" role="group" aria-label="Extra Modes">
        <button type="button" class="tb-btn ${mode === 'free_play' ? 'active' : ''}" id="mode-free-play">FREE PLAY</button>
        <button type="button" class="tb-btn ${mode === 'free_lab' ? 'active' : ''}" id="mode-free-lab">FREE LAB</button>
        ${mode !== 'campaign' ? `
          <button type="button" class="tb-btn ${worldId === 'desert' ? 'active' : ''}" data-world="desert">DESERT</button>
          <button type="button" class="tb-btn ${worldId === 'moon' ? 'active' : ''}" data-world="moon">MOON</button>
        ` : ''}
      </div>

      <div class="toolbar-group toolbar-prefs">
        <button type="button" class="tb-btn ${prefs.muted ? 'active' : ''}" id="pref-mute">${prefs.muted ? 'MUTED' : 'SFX ON'}</button>
        <input type="range" class="tb-range" id="pref-vol" min="0" max="1" step="0.1" value="${prefs.volume}" aria-label="Volume" />
        <button type="button" class="tb-btn ${prefs.reducedMotion ? 'active' : ''}" id="pref-motion">REDUCED MOTION</button>
        <button type="button" class="tb-btn" id="reset-progress" title="Reset all local campaign progress">${isZh ? '重置进度' : 'RESET ALL'}</button>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-stage]').forEach((btn) => {
    btn.addEventListener('click', () => callbacks.onSelectStage(btn.getAttribute('data-stage')));
  });

  container.querySelector('#mode-free-play').addEventListener('click', callbacks.onOpenFreePlay);
  container.querySelector('#mode-free-lab').addEventListener('click', callbacks.onOpenFreeLab);

  container.querySelectorAll('[data-world]').forEach((btn) => {
    btn.addEventListener('click', () => callbacks.onSelectWorld(btn.getAttribute('data-world')));
  });

  container.querySelector('#pref-mute').addEventListener('click', callbacks.onToggleMute);
  container.querySelector('#pref-vol').addEventListener('input', (e) => callbacks.onVolumeChange(Number(e.target.value)));
  container.querySelector('#pref-motion').addEventListener('click', callbacks.onToggleReducedMotion);
  container.querySelector('#reset-progress').addEventListener('click', callbacks.onResetAllProgress);
}
