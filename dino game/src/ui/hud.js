/**
 * HUD updater: displays Score, Distance, Best, Health, Zone, World, and Active Power-ups.
 */
export function renderHud(container, state) {
  const { score, highScore, health, powerups, combat, rules, zone, dino } = state;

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
      <div class="hud-block">
        <span class="hud-label">BEST</span>
        <span class="hud-value" data-testid="hud-best">${String(highScore).padStart(5, '0')}</span>
      </div>
      <div class="hud-block">
        <span class="hud-label">HP (${health.hp}/${health.maxHp})</span>
        <div class="hp-bar" data-testid="hud-hp">${hpBlocks.join('')}</div>
      </div>
      <div class="hud-block">
        <span class="hud-label">ZONE</span>
        <span class="hud-value" data-testid="hud-zone">${zone.code} ${zone.name}</span>
      </div>
      <div class="hud-block">
        <span class="hud-label">WORLD</span>
        <span class="hud-value">${rules.worldName}</span>
      </div>
      <div class="hud-tags">${badges.join('')}</div>
    </div>
  `;
}
