import { describe, it, expect } from 'vitest';
import { createGame } from '../../src/engine/game.js';
import { resolveRules } from '../../src/rules/resolve.js';

describe('Rule Precedence, Determinism, Snapshot & Baseline Boundaries', () => {
  it('enforces rule precedence and validates invalid values', () => {
    const rules = resolveRules({
      worldId: 'moon',
      profile: 'classic',
      levelOverrides: { maxHealth: 2 },
      explicitOverrides: { maxHealth: 5, jumpPower: 800 }
    });
    expect(rules.maxHealth).toBe(5);
    expect(rules.jumpPower).toBe(800);
    expect(rules.gravityMultiplier).toBeCloseTo(1 / 6, 5);

    expect(() => resolveRules({ explicitOverrides: { gravity: -100 } })).toThrow();
  });

  it('reproduces identical simulation after snapshot export/import and rejects invalid snapshots', () => {
    const gameA = createGame({ mode: 'endless', profile: 'enhanced', seed: 42 });
    gameA.start();
    gameA.stepSeconds(1.2, (s, i) => ({ jump: i === 5, attack: i === 20 }));

    const snap = gameA.exportSnapshot();
    gameA.stepSeconds(1.0, { jump: false });
    const stateAEnd = gameA.getState();

    const gameB = createGame({ mode: 'endless', profile: 'classic', seed: 999 });
    gameB.importSnapshot(snap);
    gameB.stepSeconds(1.0, { jump: false });
    const stateBEnd = gameB.getState();

    expect(stateBEnd.dino.x).toBeCloseTo(stateAEnd.dino.x, 6);
    expect(stateBEnd.score.total).toBe(stateAEnd.score.total);
    expect(stateBEnd.entities.obstacles.length).toBe(stateAEnd.entities.obstacles.length);

    expect(() => gameB.importSnapshot({ version: 999 })).toThrow();
    expect(() => gameB.importSnapshot(null)).toThrow();
  });

  it('does not allow double-jump in baseline rules', () => {
    const game = createGame({ mode: 'endless', profile: 'enhanced', seed: 101 });
    game.start();
    game.step({ jump: true });
    const afterFirstJump = game.getState();
    expect(afterFirstJump.dino.grounded).toBe(false);
    const vyAfterFirst = afterFirstJump.dino.vy;

    // Pressing jump again mid-air must NOT re-trigger jump velocity
    game.step({ jump: true });
    const afterAirPress = game.getState();
    expect(afterAirPress.dino.vy).toBeLessThan(vyAfterFirst);
  });

  it('pauses, resumes, and resets cleanly without leaking state', () => {
    const game = createGame({ mode: 'endless', profile: 'classic', seed: 77 });
    game.start();
    game.stepSeconds(0.5);
    const xBeforePause = game.getState().dino.x;

    game.pause('blur');
    game.stepSeconds(0.5);
    expect(game.getState().dino.x).toBe(xBeforePause);

    game.resume();
    game.stepSeconds(0.5);
    expect(game.getState().dino.x).toBeGreaterThan(xBeforePause);

    game.reset();
    expect(game.getState().status).toBe('ready');
    expect(game.getState().dino.x).toBe(0);
  });
});
