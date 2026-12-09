import { CAMPAIGN_TARGET } from '../campaign/ledger.js';

function formatNum(n) {
  return Number(n || 0).toLocaleString('en-US');
}

/**
 * HUD updater: displays Target (99,999,999), Current Score, Stage/Mode,
 * Scoring Source, Health, and Active Abilities.
 */
export function renderHud(container, state, lang = 'zh') {
  const { score, highScore, health, powerups, combat, rules, stage, ledger, dino, config } = state;
  const isZh = lang === 'zh';

  const currentScore = config.mode === 'campaign' && ledger ? ledger.visibleTotal : score.total;
  const targetVal = config.mode === 'campaign' ? CAMPAIGN_TARGET : highScore;
  const targetLabel = config.mode === 'campaign' ? 'TARGET' : 'BEST';

  const hpBlocks = [];
  const maxPips = Math.min(10, health.maxHp);
  for (let i = 0; i < maxPips; i++) {
    const filled = i < Math.ceil((health.hp / health.maxHp) * maxPips);
    hpBlocks.push(`<span class="hp-pip ${filled ? 'filled' : ''}" aria-hidden="true"></span>`);
  }

  const badges = [];
  if (rules.invincible) badges.push('<span class="hud-tag tag-special">INVINCIBLE</span>');
  if (rules.damageMultiplier === 0) badges.push('<span class="hud-tag tag-special">0x DMG</span>');
  if (health.shieldHits > 0) badges.push(`<span class="hud-tag tag-special">SHIELD x${health.shieldHits}</span>`);
  if (rules.maxJumps > 1) badges.push(`<span class="hud-tag tag-special">${rules.maxJumps}x JUMP</span>`);
  if (rules.jetpackEnabled) badges.push(`<span class="hud-tag tag-special">JETPACK ${dino.jetpackFuel.toFixed(1)}s</span>`);
  if (rules.dashEnabled) badges.push('<span class="hud-tag tag-special">DASH [SHIFT]</span>');
  if (rules.magnetEnabled) badges.push(`<span class="hud-tag tag-special">MAGNET ${rules.magnetRadius}px</span>`);
  if (rules.autopilotEnabled) badges.push('<span class="hud-tag tag-accent">AUTOPILOT ON</span>');
  if (powerups.timeWarpTimer > 0) badges.push(`<span class="hud-tag tag-special">WARP ${powerups.timeWarpTimer.toFixed(1)}s</span>`);
  if (rules.combatEnabled) {
    const ready = combat.cooldownTimer <= 0;
    badges.push(
      `<span class="hud-tag ${ready ? 'tag-accent' : 'tag-muted'}">WEAPON ${ready ? 'READY [X]' : `${combat.cooldownTimer.toFixed(1)}s`}</span>`
    );
  }

  const stageTitle = stage
    ? `${stage.number}/6 · ${isZh ? stage.titleZh : stage.title}`
    : config.mode === 'free_lab'
    ? 'FREE LAB'
    : 'FREE PLAY';

  const scoringSource = stage
    ? (isZh ? stage.scoringRuleZh : stage.scoringRule)
    : (isZh ? '距离 + 金币 + 击杀' : 'Distance + Coins + Kills');

  const pct = config.mode === 'campaign'
    ? Math.min(100, Math.floor((currentScore / CAMPAIGN_TARGET) * 100))
    : null;

  const timerHtml = stage && stage.timeLimit
    ? `<div class="hud-block">
         <span class="hud-label">TIME</span>
         <span class="hud-value">${Math.max(0, stage.timeLimit - state.simTime).toFixed(1)}s</span>
       </div>`
    : '';

  container.innerHTML = `
    <div class="hud-row">
      <div class="hud-block">
        <span class="hud-label">SCORE</span>
        <span class="hud-value hud-score-num" data-testid="hud-score">${formatNum(currentScore)}</span>
      </div>
      <div class="hud-block">
        <span class="hud-label">${targetLabel}</span>
        <span class="hud-value hud-target-num" data-testid="hud-target">${formatNum(targetVal)}</span>
      </div>
      ${pct !== null ? `<div class="hud-progress-wrap" aria-label="Target Progress"><div class="hud-progress-fill" style="width:${pct}%"></div></div>` : ''}
      ${timerHtml}
      <div class="hud-block">
        <span class="hud-label">HP (${health.hp}/${health.maxHp})</span>
        <div class="hp-bar" data-testid="hud-hp">${hpBlocks.join('')}</div>
      </div>
      <div class="hud-block">
        <span class="hud-label">STAGE</span>
        <span class="hud-value" data-testid="hud-stage">${stageTitle}</span>
      </div>
      <div class="hud-tags">${badges.join('')}</div>
    </div>
    <div class="hud-subrow">
      <span class="hud-source">${isZh ? '得分来源：' : 'SCORE SOURCE: '}${scoringSource}</span>
      <span>DIST: ${Math.floor(dino.x / 10)}m</span>
    </div>
  `;
}
