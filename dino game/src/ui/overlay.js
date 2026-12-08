/**
 * State overlays inside the game viewport:
 * Ready, Paused, Game Over.
 */
export function renderOverlay(container, state, callbacks) {
  const { status, score, highScore, isNewBest, zone, ruleBreakHint } = state;

  if (status === 'running') {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }

  container.hidden = false;

  if (status === 'ready') {
    container.innerHTML = `
      <div class="ov-box" data-testid="overlay-ready">
        <div class="ov-kicker">BREAK THE RULES · ${state.rules.worldName}</div>
        <div class="ov-title">PRESS SPACE OR CLICK START</div>
        <p class="ov-sub">
          3 HP · Coins, Shield, Health &amp; Time Warp · Attack [X] · Break source rules in <code>src/rules/player.js</code> to pass impossible barriers and reach Endless Overdrive.
        </p>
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
        </div>
      </div>
    `;
    container.querySelector('#ov-resume').addEventListener('click', callbacks.onResume);
    container.querySelector('#ov-restart').addEventListener('click', callbacks.onRestart);
    return;
  }

  if (status === 'game_over') {
    const hintHtml = ruleBreakHint
      ? `<p class="ov-hint" data-testid="rule-break-hint">${ruleBreakHint}</p>`
      : '';

    container.innerHTML = `
      <div class="ov-box" data-testid="overlay-gameover">
        <div class="ov-kicker ov-danger">COLLISION IN ZONE ${zone.code}: ${zone.name}</div>
        <div class="ov-title">GAME OVER</div>
        <p class="ov-sub">
          SCORE: <strong>${score.total}</strong>
          ${highScore > 0 ? ` · BEST: <strong>${highScore}</strong>` : ''}
          ${isNewBest ? ' · <span class="ov-reward">NEW RECORD</span>' : ''}
        </p>
        ${hintHtml}
        <div class="ov-actions">
          <button type="button" class="ov-btn primary" id="ov-retry">RETRY [SPACE / R]</button>
        </div>
      </div>
    `;
    container.querySelector('#ov-retry').addEventListener('click', callbacks.onRestart);
  }
}
