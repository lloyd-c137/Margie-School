import { describe, it, expect } from 'vitest';
import { resolveRules } from '../../src/rules/resolve.js';
import { createHealthState, applyDamage, healHealth, grantShield, stepHealth } from '../../src/systems/health.js';
import { createPowerupsState, activateTimeWarp, stepPowerups } from '../../src/systems/powerups.js';
import { createCombatState, tryFireProjectile, stepCombat } from '../../src/systems/combat.js';
import { createEnemy } from '../../src/entities/enemy.js';
import { createDino } from '../../src/entities/dino.js';
import { createScoreState, updateScore, loadHighScores, saveHighScore } from '../../src/systems/score.js';

describe('Game Systems: Health, Power-ups, Combat & Score', () => {
  it('handles damage, shield absorption, post-hit immunity, healing cap, and death', () => {
    const rules = resolveRules({ profile: 'enhanced' });
    const h = createHealthState(rules);
    expect(h.hp).toBe(3);

    // Shield absorbs first hit
    grantShield(h, 1);
    const sRes = applyDamage(h, 1, rules);
    expect(sRes.shieldBroken).toBe(true);
    expect(h.hp).toBe(3);
    expect(h.shieldHits).toBe(0);

    // Immunity prevents immediate follow-up hit
    const immRes = applyDamage(h, 1, rules);
    expect(immRes.damaged).toBe(false);
    expect(immRes.reason).toBe('immune');

    // Expire immunity and take real damage
    stepHealth(h, 1.0);
    const d1 = applyDamage(h, 1, rules);
    expect(d1.damaged).toBe(true);
    expect(h.hp).toBe(2);

    // Heal caps at maxHp
    healHealth(h, 5);
    expect(h.hp).toBe(3);

    // Take lethal damage
    stepHealth(h, 2.0);
    applyDamage(h, 3, rules);
    expect(h.hp).toBe(0);
    expect(h.dead).toBe(true);
  });

  it('respects invincible=true rule', () => {
    const rules = resolveRules({ explicitOverrides: { invincible: true } });
    const h = createHealthState(rules);
    const res = applyDamage(h, 10, rules);
    expect(res.damaged).toBe(false);
    expect(res.reason).toBe('invincible');
    expect(h.hp).toBe(3);
  });

  it('activates Time Warp for exact real duration and expires without permanent stacking', () => {
    const rules = resolveRules({ profile: 'enhanced' });
    const p = createPowerupsState();

    activateTimeWarp(p, rules);
    expect(p.timeScale).toBe(rules.timeWarpScale);

    stepPowerups(p, 2.0, rules);
    expect(p.timeScale).toBe(rules.timeWarpScale);

    // Re-activating refreshes timer instead of stacking permanently
    activateTimeWarp(p, rules);
    expect(p.timeWarpTimer).toBe(rules.timeWarpDuration);

    stepPowerups(p, rules.timeWarpDuration + 0.1, rules);
    expect(p.timeWarpTimer).toBe(0);
    expect(p.timeScale).toBe(1);
  });

  it('enforces combat cooldown, projectile damage, enemy death, and single kill reward', () => {
    const rules = resolveRules({ stagePreset: { combatEnabled: true } });
    const dino = createDino(rules);
    const combat = createCombatState();
    const enemy = createEnemy({ id: 'e1', x: 120, y: 20, hp: 10 });

    const p1 = tryFireProjectile(combat, dino, rules);
    expect(p1).not.toBeNull();
    // Immediate second shot blocked by cooldown
    expect(tryFireProjectile(combat, dino, rules)).toBeNull();

    // Advance until projectile hits enemy
    let totalKills = 0;
    for (let i = 0; i < 30; i++) {
      const res = stepCombat(combat, [enemy], dino.x, 1 / 60);
      totalKills += res.kills.length;
    }

    expect(enemy.alive).toBe(false);
    expect(totalKills).toBe(1);
  });

  it('respects combatEnabled=false override when explicitly disabled', () => {
    const rules = resolveRules({ explicitOverrides: { combatEnabled: false } });
    const dino = createDino(rules);
    const combat = createCombatState();
    expect(tryFireProjectile(combat, dino, rules)).toBeNull();
  });

  it('computes score accurately and handles broken localStorage gracefully', () => {
    const rules = resolveRules({ profile: 'enhanced' });
    const score = createScoreState();
    score.coins = 2;
    score.kills = 1;
    updateScore(score, 500, rules); // 500 * 0.1 + 2 * 25 + 1 * 50 = 150
    expect(score.total).toBe(150);

    const brokenStorage = {
      getItem() { throw new Error('SecurityError'); },
      setItem() { throw new Error('QuotaExceededError'); }
    };
    expect(loadHighScores(brokenStorage)).toEqual({});
    expect(saveHighScore('endless:classic:desert', 150, brokenStorage).saved).toBe(false);
  });
});
