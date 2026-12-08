/**
 * State overlays inside the game viewport:
 * Ready, Paused, Game Over, Mission Complete.
 */
export function renderOverlay(container, state, callbacks) {
  const { status, mission, score, highScore, isNewBest, rules } = state;

  if (status === 'running') {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }

  container.hidden = false;

  if (status === 'ready') {
    const title = mission
      ? `MISSION ${mission.code}: ${mission.name.toUpperCase()}`
      : `${state.config.mode.toUpperCase()} · ${state.config.profile.toUpperCase()}`;

    const desc = mission
      ? mission.subtitle
      : rules.combatEnabled
      ? 'Multi-HP, pickups & ranged attack [X] enabled.'
      : 'Classic single-HP runner. Dodge obstacles and set a high score.';

    const hintHtml = mission && mission.intentionallyImpossible
      ? `<p class="ov-hint" data-testid="mission-hint">${mission.hint}</p>`
      : mission
      ? `<p class="ov-sub">${mission.hint}</p>`
      : '';

    container.innerHTML = `
      <div class="ov-box" data-testid="overlay-ready">
        <div class="ov-kicker">${title}</div>
        <div class="ov-title">PRESS SPACE OR CLICK START</div>
        <p class="ov-sub">${desc}</p>
        ${hintHtml}
        <div class="ov-actions">
          <button type="button" class="ov-btn primary" id="ov-start">START RUN [SPACE]</button>
        </div>
      </div>
    `;
    container.querySelector('#ov-start').addEventListener('click', callbacks.onStart);
    return;
  }

  if (status === 'paused') {
    container.innerHTML = `
      <div class="ov-box" data-testid="overlay-paused">
        <div class="ov-kicker">SIMULATION PAUSED</div>
        <div class="ov-title">PAUSED</div>
        <div class="ov-actions">
          <button type="button" class="ov-btn primary" id="ov-resume">RESUME [ESC]</button>
          <button type="button" class="ov-btn" id="ov-restart">RESTART [R]</button>
          <button type="button" class="ov-btn" id="ov-exit">SWITCH TO CLASSIC</button>
        </div>
      </div>
    `;
    container.querySelector('#ov-resume').addEventListener('click', callbacks.onResume);
    container.querySelector('#ov-restart').addEventListener('click', callbacks.onRestart);
    container.querySelector('#ov-exit').addEventListener('click', callbacks.onExitToClassic);
    return;
  }

  if (status === 'game_over') {
    const impossibleNote = mission && mission.intentionallyImpossible
      ? `<p class="ov-hint" data-testid="impossible-note">${mission.hint}</p>`
      : '';

    container.innerHTML = `
      <div class="ov-box" data-testid="overlay-gameover">
        <div class="ov-kicker ov-danger">COLLISION DETECTED</div>
        <div class="ov-title">GAME OVER</div>
        <p class="ov-sub">
          SCORE: <strong>${score.total}</strong>
          ${highScore > 0 ? ` · BEST: <strong>${highScore}</strong>` : ''}
          ${isNewBest ? ' · <span class="ov-reward">NEW RECORD</span>' : ''}
        </p>
        ${impossibleNote}
        <div class="ov-actions">
          <button type="button" class="ov-btn primary" id="ov-retry">RETRY [SPACE / R]</button>
          ${mission ? '<button type="button" class="ov-btn" id="ov-exit">EXIT TO CLASSIC</button>' : ''}
        </div>
      </div>
    `;
    container.querySelector('#ov-retry').addEventListener('click', callbacks.onRestart);
    const exitBtn = container.querySelector('#ov-exit');
    if (exitBtn) exitBtn.addEventListener('click', callbacks.onExitToClassic);
    return;
  }

  if (status === 'mission_complete') {
    container.innerHTML = `
      <div class="ov-box" data-testid="overlay-complete">
        <div class="ov-kicker ov-accent">OBJECTIVE CLEARED</div>
        <div class="ov-title">MISSION ${mission.code} COMPLETE</div>
        <p class="ov-sub">FINAL SCORE: <strong>${score.total}</strong> · DISTANCE: <strong>${Math.floor(state.dino.x / 10)}m</strong></p>
        <div class="ov-actions">
          <button type="button" class="ov-btn primary" id="ov-retry">REPLAY [R]</button>
          <button type="button" class="ov-btn" id="ov-exit">BACK TO ENDLESS</button>
        </div>
      </div>
    `;
    container.querySelector('#ov-retry').addEventListener('click', callbacks.onRestart);
    container.querySelector('#ov-exit').addEventListener('click', callbacks.onExitToClassic);
  }
}
