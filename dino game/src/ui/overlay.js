/**
 * State overlays inside the game viewport:
 * Ready, Paused, Game Over (with Margie Wall Reveal on L01), Stage Complete.
 */
export function renderOverlay(container, state, {
  lang = 'zh',
  margieDiscovered = false,
  earlyFailures = 0,
  isLastStage = false
}, callbacks) {
  const { status, score, highScore, isNewBest, stage, ledger, failureReason } = state;
  const isZh = lang === 'zh';

  if (status === 'running') {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }

  container.hidden = false;

  if (status === 'ready') {
    const title = stage
      ? `${stage.id} · ${isZh ? stage.titleZh : stage.title}`
      : state.config.mode === 'free_lab'
      ? 'FREE LAB · ALL RULES UNLOCKED'
      : 'FREE PLAY · CONTINUOUS RUNNER';

    const sub = stage
      ? (isZh ? stage.scoringRuleZh : stage.scoringRule)
      : 'Jump, duck, collect items & fire [X] to set a high score.';

    container.innerHTML = `
      <div class="ov-box" data-testid="overlay-ready">
        <div class="ov-kicker">${title}</div>
        <div class="ov-title">${isZh ? '按 SPACE 或点击开始' : 'PRESS SPACE OR CLICK START'}</div>
        <p class="ov-sub">${sub}</p>
        <div class="ov-actions">
          <button type="button" class="ov-btn primary" id="ov-start">${isZh ? '开始挑战 [SPACE]' : 'START RUN [SPACE]'}</button>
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
        <div class="ov-title">${isZh ? '已暂停' : 'PAUSED'}</div>
        <div class="ov-actions">
          <button type="button" class="ov-btn primary" id="ov-resume">${isZh ? '继续 [ESC]' : 'RESUME [ESC]'}</button>
          <button type="button" class="ov-btn" id="ov-restart">${isZh ? '重来 [R]' : 'RESTART [R]'}</button>
        </div>
      </div>
    `;
    container.querySelector('#ov-resume').addEventListener('click', callbacks.onResume);
    container.querySelector('#ov-restart').addEventListener('click', callbacks.onRestart);
    return;
  }

  if (status === 'stage_complete') {
    container.innerHTML = `
      <div class="ov-box" data-testid="overlay-stage-complete">
        <div class="ov-kicker ov-accent">${stage.id} · TARGET 99,999,999 REACHED</div>
        <div class="ov-title">${isLastStage ? (isZh ? '全部 6 关通关！你改写了规则' : 'YOU CHANGED THE RULES!') : (isZh ? '关卡突破！' : 'STAGE CLEARED!')}</div>
        <p class="ov-sub">
          ${isZh ? '最终得分' : 'FINAL SCORE'}: <strong>${Number(ledger.visibleTotal).toLocaleString('en-US')}</strong>
          ${isLastStage ? `<br/>${isZh ? '已解锁全部能力库与 Free Lab 自由实验模式。' : 'All rule families & Free Lab are now unlocked.'}` : ''}
        </p>
        <div class="ov-actions">
          ${!isLastStage
            ? `<button type="button" class="ov-btn primary" id="ov-next-stage">${isZh ? '下一关 →' : 'NEXT LEVEL →'}</button>`
            : `<button type="button" class="ov-btn primary" id="ov-free-lab">${isZh ? '进入 Free Lab →' : 'OPEN FREE LAB →'}</button>`}
          <button type="button" class="ov-btn" id="ov-retry">${isZh ? '再玩一次 [R]' : 'REPLAY [R]'}</button>
        </div>
      </div>
    `;
    const nextBtn = container.querySelector('#ov-next-stage');
    if (nextBtn) nextBtn.addEventListener('click', callbacks.onNextStage);
    const labBtn = container.querySelector('#ov-free-lab');
    if (labBtn) labBtn.addEventListener('click', callbacks.onOpenFreeLab);
    container.querySelector('#ov-retry').addEventListener('click', callbacks.onRestart);
    return;
  }

  if (status === 'game_over') {
    const isWallReveal = stage && stage.id === 'L01' && failureReason === 'physical_gate';
    const currentScore = stage && ledger ? ledger.visibleTotal : score.total;

    // In-world Margie reveal at L01 wall contact
    const revealHtml = isWallReveal
      ? `<div class="margie-reveal-box" data-testid="margie-wall-reveal">
           <div class="reveal-speaker">MARGIE</div>
           <p class="reveal-quote">
             ${isZh
               ? '「这堵墙在当前规则下是不可能跳过去的。……你想修改什么规则？」'
               : '"That jump is impossible. At least, with the current rules. What would you change?"'}
           </p>
           ${!margieDiscovered
             ? `<button type="button" class="ov-btn primary" id="ov-open-margie">${isZh ? '和 Margie 对话改规则' : 'Ask Margie to Change Rules'}</button>`
             : `<p class="ov-sub" style="margin:6px 0 0;">${isZh ? '请在右侧 Margie 对话框告诉她你想调整的物理参数（如跳跃高度或重力）。' : 'Tell Margie in the side panel how to adjust physics rules.'}</p>`}
         </div>`
      : '';

    const earlyHelpHtml = !isWallReveal && !margieDiscovered && earlyFailures >= 2
      ? `<p class="ov-hint">
           ${isZh ? '遇到操作困难？你可以先跳过热身障碍，直接体验自由规则实验：' : 'Having trouble with the warm-up? You can '}
           <button type="button" class="tb-btn" id="ov-skip-help">${isZh ? '直接进入 Free Lab' : 'Jump to Free Lab'}</button>
         </p>`
      : '';

    container.innerHTML = `
      <div class="ov-box" data-testid="overlay-gameover">
        <div class="ov-kicker ov-danger">${isWallReveal ? 'PHYSICAL GATE BLOCKED' : 'ATTEMPT ENDED'}</div>
        <div class="ov-title">${isWallReveal ? (isZh ? '前方高墙无法逾越' : 'IMPOSSIBLE WALL') : 'GAME OVER'}</div>
        <p class="ov-sub">
          SCORE: <strong>${Number(currentScore).toLocaleString('en-US')}</strong>
          ${!stage && highScore > 0 ? ` · BEST: <strong>${Number(highScore).toLocaleString('en-US')}</strong>` : ''}
          ${!stage && isNewBest ? ' · <span class="ov-reward">NEW RECORD</span>' : ''}
        </p>
        ${revealHtml}
        ${earlyHelpHtml}
        <div class="ov-actions">
          <button type="button" class="ov-btn ${isWallReveal ? '' : 'primary'}" id="ov-retry">${isZh ? '重试本关 [SPACE / R]' : 'RETRY [SPACE / R]'}</button>
        </div>
      </div>
    `;

    const openMargieBtn = container.querySelector('#ov-open-margie');
    if (openMargieBtn) openMargieBtn.addEventListener('click', callbacks.onRevealMargie);
    const skipBtn = container.querySelector('#ov-skip-help');
    if (skipBtn) skipBtn.addEventListener('click', callbacks.onOpenFreeLab);
    container.querySelector('#ov-retry').addEventListener('click', callbacks.onRestart);
  }
}
