import { describe, it, expect } from 'vitest';
import { createGame } from '../../src/engine/game.js';

/**
 * Helper: plays the unified track using legal inputs (jump, duck, attack).
 */
function playUnifiedRun(game, maxSeconds = 40) {
  const events = [];
  const unsub = game.subscribe((e) => events.push(e));
  game.start();

  game.stepSeconds(maxSeconds, (s) => {
    const dino = s.dino;
    let jump = false;
    let duck = false;
    let attack = false;

    for (const enemy of s.entities.enemies) {
      if (!enemy.alive) continue;
      const dist = enemy.x - (dino.x + dino.width);
      if (dist > 0 && dist < 380 && s.combat.cooldownTimer <= 0) {
        attack = true;
      }
    }

    for (const obs of s.entities.obstacles) {
      const dist = obs.x - (dino.x + dino.width);
      if (obs.type === 'pterodactyl' && obs.y >= 28 && obs.y <= 45) {
        if (dist > -(obs.width + dino.width + 12) && dist < 110) {
          duck = true;
        }
      } else if (obs.y < 30 && dino.grounded) {
        let triggerDist = Math.max(52, dino.speed * 0.14);
        if (obs.type === 'wall') triggerDist = Math.max(95, dino.speed * 0.34);
        else if (obs.type === 'pterodactyl') triggerDist = Math.max(85, dino.speed * 0.2);
        else if (obs.width > 120) triggerDist = 55;
        if (dist > 0 && dist < triggerDist) {
          jump = true;
        }
      }
    }

    return { jump, duck, attack };
  });

  unsub();
  return { finalState: game.getState(), events };
}

describe('Free Play Unified Track Progression & Rule-Breaking Verification', () => {
  it('clears Zone 01 (The Beginning) under default rules and is blocked by Zone 02 115 px wall', () => {
    const game = createGame({ mode: 'free_play', explicitOverrides: { maxHealth: 1 } });
    const { finalState, events } = playUnifiedRun(game, 25);

    // Cleared Zone 01 -> entered Zone 02 -> blocked by 115 px wall
    expect(events.some((e) => e.type === 'zone_change' && e.zone.id === 'zone-02')).toBe(true);
    expect(finalState.status).toBe('game_over');
    expect(finalState.failureObstacleId).toBe('z2-wall');
    expect(finalState.ruleBreakHint).toContain('Impossible Jump');
  });

  it('clears Zone 02 wall with jumpPower=800 and is stopped at Zone 03 fatal barrier unless invincible=true', () => {
    const jumpModGame = createGame({
      mode: 'free_play',
      explicitOverrides: { maxHealth: 1, jumpPower: 800 }
    });
    const jumpRun = playUnifiedRun(jumpModGame, 30);

    expect(jumpRun.events.some((e) => e.type === 'zone_change' && e.zone.id === 'zone-03')).toBe(true);
    expect(jumpRun.finalState.status).toBe('game_over');
    expect(jumpRun.finalState.failureObstacleId).toBe('z3-barrier');

    const invGame = createGame({
      mode: 'free_play',
      explicitOverrides: { maxHealth: 1, jumpPower: 800, invincible: true }
    });
    const invRun = playUnifiedRun(invGame, 35);
    expect(invRun.events.some((e) => e.type === 'zone_change' && e.zone.id === 'zone-04')).toBe(true);
  });

  it('clears Zone 04 wide spike chasm and enters Endless Overdrive when movement & invincibility rules are broken', () => {
    const fullBreakGame = createGame({
      mode: 'free_play',
      explicitOverrides: { jumpPower: 800, invincible: true, runSpeed: 900 }
    });
    const run = playUnifiedRun(fullBreakGame, 16);

    expect(run.events.some((e) => e.type === 'zone_change' && e.zone.id === 'zone-endless')).toBe(true);
    expect(run.finalState.zone.id).toBe('zone-endless');
    expect(run.finalState.status).toBe('running');
  });
});
