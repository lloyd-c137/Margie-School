import { describe, it, expect } from 'vitest';
import { createGame } from '../../src/engine/game.js';

/**
 * Helper: plays a run using legal inputs only (jump over low obstacles, duck under mid pterodactyls).
 */
function playLegalRun(game, maxSeconds = 25) {
  const events = [];
  const unsub = game.subscribe((e) => events.push(e));
  game.start();

  game.stepSeconds(maxSeconds, (s) => {
    const dino = s.dino;
    let jump = false;
    let duck = false;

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
    return { jump, duck };
  });

  unsub();
  return { finalState: game.getState(), events };
}

describe('Deterministic Missions & Rule-Breaking Verification', () => {
  it('Mission 00 (The Beginning): completes cleanly under default rules with legal inputs', () => {
    const game = createGame({ mode: 'mission', missionId: 'mission-00' });
    const { finalState, events } = playLegalRun(game, 15);

    expect(finalState.status).toBe('mission_complete');
    expect(events.some((e) => e.type === 'mission_complete')).toBe(true);
  });

  it('Mission 01 (Impossible Jump): fails under default rules (jumpPower=540) and succeeds with jumpPower=800', () => {
    // 1. Default rules: cannot cross 115 px wall at x=4200
    const defaultGame = createGame({ mode: 'mission', missionId: 'mission-01' });
    const defaultRun = playLegalRun(defaultGame, 25);

    expect(defaultRun.finalState.status).toBe('game_over');
    expect(defaultRun.finalState.failureReason).toBe('wall');
    expect(defaultRun.finalState.dino.x).toBeLessThan(4250);

    // 2. Modified source rule: jumpPower = 800 (~177.8 px jump height) clears wall and finishes at x=6000
    const moddedGame = createGame({
      mode: 'mission',
      missionId: 'mission-01',
      explicitOverrides: { jumpPower: 800 }
    });
    const moddedRun = playLegalRun(moddedGame, 25);

    expect(moddedRun.finalState.status).toBe('mission_complete');
    expect(moddedRun.events.some((e) => e.type === 'mission_complete')).toBe(true);
    expect(moddedRun.finalState.dino.x).toBeGreaterThanOrEqual(6000);
  });

  it('Mission 02 (No Way Out): dies at forced barrier under default rules and completes with invincible=true', () => {
    const defaultGame = createGame({ mode: 'mission', missionId: 'mission-02' });
    const defaultRun = playLegalRun(defaultGame, 20);

    expect(defaultRun.finalState.status).toBe('game_over');
    expect(defaultRun.finalState.failureReason).toBe('wall');

    const moddedGame = createGame({
      mode: 'mission',
      missionId: 'mission-02',
      explicitOverrides: { invincible: true }
    });
    const moddedRun = playLegalRun(moddedGame, 20);

    expect(moddedRun.finalState.status).toBe('mission_complete');
    expect(moddedRun.events.some((e) => e.type === 'mission_complete')).toBe(true);
  });

  it('Mission 03 (One More Jump): fails wide 380 px spike field by default and succeeds with runSpeed=900', () => {
    const defaultGame = createGame({ mode: 'mission', missionId: 'mission-03' });
    const defaultRun = playLegalRun(defaultGame, 20);

    expect(defaultRun.finalState.status).toBe('game_over');
    expect(defaultRun.finalState.failureReason).toBe('spikes');

    const moddedGame = createGame({
      mode: 'mission',
      missionId: 'mission-03',
      explicitOverrides: { runSpeed: 900 }
    });
    const moddedRun = playLegalRun(moddedGame, 15);

    expect(moddedRun.finalState.status).toBe('mission_complete');
    expect(moddedRun.events.some((e) => e.type === 'mission_complete')).toBe(true);
  });
});
