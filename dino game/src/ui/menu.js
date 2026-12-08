import { MISSION_LIST } from '../modes/mission.js';

/**
 * Compact Terminal Arcade mode selector and audio/accessibility bar.
 */
export function renderMenu(container, uiState, prefs, callbacks) {
  const isEndless = uiState.mode === 'endless';
  const isMission = uiState.mode === 'mission';
  const isSandbox = uiState.mode === 'sandbox';

  container.innerHTML = `
    <div class="toolbar">
      <div class="toolbar-group" role="group" aria-label="Game Mode">
        <button type="button" class="tb-btn ${isEndless && uiState.profile === 'classic' ? 'active' : ''}" data-mode="endless:classic">CLASSIC</button>
        <button type="button" class="tb-btn ${isEndless && uiState.profile === 'enhanced' ? 'active' : ''}" data-mode="endless:enhanced">ENHANCED</button>
        <button type="button" class="tb-btn ${isMission ? 'active' : ''}" data-mode="mission">MISSION</button>
        <button type="button" class="tb-btn ${isSandbox ? 'active' : ''}" data-mode="sandbox">SANDBOX</button>
      </div>

      ${
        !isMission
          ? `<div class="toolbar-group" role="group" aria-label="World">
               <button type="button" class="tb-btn ${uiState.worldId === 'desert' ? 'active' : ''}" data-world="desert">DESERT</button>
               <button type="button" class="tb-btn ${uiState.worldId === 'moon' ? 'active' : ''}" data-world="moon">MOON</button>
             </div>`
          : `<div class="toolbar-group" role="group" aria-label="Mission Select">
               ${MISSION_LIST.map(
                 (m) =>
                   `<button type="button" class="tb-btn ${uiState.missionId === m.id ? 'active' : ''}" data-mission="${m.id}">M${m.code}</button>`
               ).join('')}
             </div>`
      }

      ${
        isSandbox
          ? `<div class="toolbar-group sandbox-controls">
               <select class="tb-select" id="sb-profile" aria-label="Sandbox Profile">
                 <option value="classic" ${uiState.profile === 'classic' ? 'selected' : ''}>Classic Rules</option>
                 <option value="enhanced" ${uiState.profile === 'enhanced' ? 'selected' : ''}>Enhanced Rules</option>
               </select>
               <input type="text" class="tb-input" id="sb-seed" value="${uiState.seed}" aria-label="Random Seed" placeholder="Seed" />
               <button type="button" class="tb-btn" id="sb-apply">APPLY</button>
             </div>`
          : ''
      }

      <div class="toolbar-group toolbar-prefs">
        <button type="button" class="tb-btn ${prefs.muted ? 'active' : ''}" id="pref-mute" aria-pressed="${prefs.muted}">
          ${prefs.muted ? 'MUTED' : 'SFX ON'}
        </button>
        <input type="range" class="tb-range" id="pref-vol" min="0" max="1" step="0.1" value="${prefs.volume}" aria-label="Volume" />
        <button type="button" class="tb-btn ${prefs.reducedMotion ? 'active' : ''}" id="pref-motion" aria-pressed="${prefs.reducedMotion}">
          REDUCED MOTION
        </button>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-mode');
      if (val === 'endless:classic') callbacks.onSelectMode({ mode: 'endless', profile: 'classic' });
      else if (val === 'endless:enhanced') callbacks.onSelectMode({ mode: 'endless', profile: 'enhanced' });
      else if (val === 'mission') callbacks.onSelectMode({ mode: 'mission' });
      else if (val === 'sandbox') callbacks.onSelectMode({ mode: 'sandbox' });
    });
  });

  container.querySelectorAll('[data-world]').forEach((btn) => {
    btn.addEventListener('click', () => {
      callbacks.onSelectWorld(btn.getAttribute('data-world'));
    });
  });

  container.querySelectorAll('[data-mission]').forEach((btn) => {
    btn.addEventListener('click', () => {
      callbacks.onSelectMission(btn.getAttribute('data-mission'));
    });
  });

  if (isSandbox) {
    const applyBtn = container.querySelector('#sb-apply');
    const profEl = container.querySelector('#sb-profile');
    const seedEl = container.querySelector('#sb-seed');
    const apply = () => callbacks.onSandboxUpdate({ profile: profEl.value, seed: seedEl.value.trim() || 'sandbox-01' });
    applyBtn.addEventListener('click', apply);
    profEl.addEventListener('change', apply);
  }

  container.querySelector('#pref-mute').addEventListener('click', () => callbacks.onToggleMute());
  container.querySelector('#pref-vol').addEventListener('input', (e) => callbacks.onVolumeChange(Number(e.target.value)));
  container.querySelector('#pref-motion').addEventListener('click', () => callbacks.onToggleReducedMotion());
}
