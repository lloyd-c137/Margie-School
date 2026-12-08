/**
 * Compact Terminal Arcade toolbar: World (DESERT/MOON), Seed, and Audio/Accessibility.
 * Single unified game mode — no mode-switching clutter.
 */
export function renderMenu(container, uiState, prefs, callbacks) {
  container.innerHTML = `
    <div class="toolbar">
      <div class="toolbar-group" role="group" aria-label="World">
        <button type="button" class="tb-btn ${uiState.worldId === 'desert' ? 'active' : ''}" data-world="desert">DESERT</button>
        <button type="button" class="tb-btn ${uiState.worldId === 'moon' ? 'active' : ''}" data-world="moon">MOON</button>
      </div>

      <div class="toolbar-group">
        <input type="text" class="tb-input" id="sb-seed" value="${uiState.seed}" aria-label="Random Seed" placeholder="Seed" />
        <button type="button" class="tb-btn" id="sb-apply">APPLY SEED</button>
      </div>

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

  container.querySelectorAll('[data-world]').forEach((btn) => {
    btn.addEventListener('click', () => {
      callbacks.onSelectWorld(btn.getAttribute('data-world'));
    });
  });

  const seedEl = container.querySelector('#sb-seed');
  container.querySelector('#sb-apply').addEventListener('click', () => {
    callbacks.onSeedUpdate(seedEl.value.trim() || 'margie-01');
  });

  container.querySelector('#pref-mute').addEventListener('click', () => callbacks.onToggleMute());
  container.querySelector('#pref-vol').addEventListener('input', (e) => callbacks.onVolumeChange(Number(e.target.value)));
  container.querySelector('#pref-motion').addEventListener('click', () => callbacks.onToggleReducedMotion());
}
