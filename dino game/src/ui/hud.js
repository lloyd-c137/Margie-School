/**
 * HUD updater: displays Score, Best, Health, Active Power-ups, Weapon Cooldown, and Mission Progress.
 */
export function renderHud(container, state) {
  const { score, highScore, health, powerups, combat, rules, mission, dino } = state;

  const hpBlocks = [];
  for (let i = 0; i < health.maxHp; i++) {
    const filled = i < health.hp;
    hpBlocks.push(`<span class="hp-pip ${filled ? 'filled' : ''}" aria-hidden="true"></span>`);
  }

  const badges = [];
  if (rules.invincible) {
    badges.push('<span class="hud-tag tag-special">INVINCIBLE</span>');
  }
  if (health.shieldHits > 0) {
    badges.push('<span class="hud-tag tag-special">SHIELD x1</span>');
  }
  if (powerups.timeWarpTimer > 0) {
    badges.push(`<span class="hud-tag tag-special">WARP ${powerups.timeWarpTimer.toFixed(1)}s</span>`);
  }
  if (rules.combatEnabled) {
    const ready = combat.cooldownTimer <= 0;
    badges.push(
      `<span class="hud-tag ${ready ? 'tag-accent' : 'tag-muted'}">WEAPON ${ready ? 'READY [X]' : `${combat.cooldownTimer.toFixed(1)}s`}</span>`
    );
  }

  const missionProgressHtml = mission
    ? `<div class="hud-block">
         <span class="hud-label">MISSION ${mission.code}</span>
         <span class="hud-value" data-testid="hud-mission-progress">${Math.min(100, Math.floor((dino.x / mission.finishX) * 100))}%</span>
       </div>`
    : `<div class="hud-block">
         <span class="hud-label">BEST</span>
         <span class="hud-value" data-testid="hud-best">${String(highScore).padStart(5, '0')}</span>
       </div>`;

  container.innerHTML = `
    <div class="hud-row">
      <div class="hud-block">
        <span class="hud-label">SCORE</span>
        <span class="hud-value" data-testid="hud-score">${String(score.total).padStart(5, '0')}</span>
      </div>
      <div class="hud-block">
        <span class="hud-label">DIST</span>
        <span class="hud-value">${Math.floor(dino.x / 10)}m</span>
      </div>
      ${missionProgressHtml}
      <div class="hud-block">
        <span class="hud-label">HP (${health.hp}/${health.maxHp})</span>
        <div class="hp-bar" data-testid="hud-hp">${hpBlocks.join('')}</div>
      </div>
      <div class="hud-block">
        <span class="hud-label">WORLD</span>
        <span class="hud-value">${rules.worldName}</span>
      </div>
      <div class="hud-tags">${badges.join('')}</div>
    </div>
  `;
}
