import { describe, it, expect } from 'vitest';
import { resolveRules } from '../../src/rules/resolve.js';
import { createDino } from '../../src/entities/dino.js';
import { stepDinoPhysics, computeMaxJumpHeight } from '../../src/engine/physics.js';
import { FIXED_DT } from '../../src/engine/game.js';

describe('Physics & Dino Movement', () => {
  it('reaches exact 81 px peak height under default rules (jumpPower=540, gravity=1800)', () => {
    const rules = resolveRules({ worldId: 'desert', profile: 'classic' });
    expect(computeMaxJumpHeight(rules.jumpPower, rules.effectiveGravity)).toBeCloseTo(81, 4);

    const dino = createDino(rules);
    let maxY = 0;

    // Frame 1: press jump
    stepDinoPhysics(dino, { jump: true, duck: false }, rules, FIXED_DT);
    expect(dino.grounded).toBe(false);

    for (let i = 0; i < 60; i++) {
      stepDinoPhysics(dino, { jump: false, duck: false }, rules, FIXED_DT);
      if (dino.y > maxY) maxY = dino.y;
      if (dino.grounded) break;
    }

    expect(maxY).toBeCloseTo(81, 1);
    expect(dino.grounded).toBe(true);
    expect(dino.y).toBe(0);
  });

  it('scales gravity in Moon world (1/6x) for ~486 px jump height', () => {
    const moonRules = resolveRules({ worldId: 'moon', profile: 'classic' });
    expect(moonRules.effectiveGravity).toBeCloseTo(300, 4);
    expect(computeMaxJumpHeight(moonRules.jumpPower, moonRules.effectiveGravity)).toBeCloseTo(486, 1);
  });

  it('switches to crouch hitbox on ground and restores standing hitbox on release', () => {
    const rules = resolveRules();
    const dino = createDino(rules);

    stepDinoPhysics(dino, { duck: true }, rules, FIXED_DT);
    expect(dino.ducking).toBe(true);
    expect(dino.width).toBe(rules.duckWidth);
    expect(dino.height).toBe(rules.duckHeight);

    stepDinoPhysics(dino, { duck: false }, rules, FIXED_DT);
    expect(dino.ducking).toBe(false);
    expect(dino.width).toBe(rules.standWidth);
    expect(dino.height).toBe(rules.standHeight);
  });

  it('fast-falls significantly faster when holding duck in mid-air', () => {
    const rules = resolveRules();
    const normalDino = createDino(rules);
    const fastDino = createDino(rules);

    stepDinoPhysics(normalDino, { jump: true }, rules, FIXED_DT);
    stepDinoPhysics(fastDino, { jump: true }, rules, FIXED_DT);

    let normalTicks = 1;
    while (!normalDino.grounded && normalTicks < 120) {
      stepDinoPhysics(normalDino, { duck: false }, rules, FIXED_DT);
      normalTicks++;
    }

    let fastTicks = 1;
    while (!fastDino.grounded && fastTicks < 120) {
      stepDinoPhysics(fastDino, { duck: true }, rules, FIXED_DT);
      fastTicks++;
    }

    expect(fastTicks).toBeLessThan(normalTicks);
  });
});
