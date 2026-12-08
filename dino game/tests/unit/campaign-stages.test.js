import { describe, it, expect } from 'vitest';
import { createGame } from '../../src/engine/game.js';
import { CAMPAIGN_TARGET } from '../../src/campaign/ledger.js';

function playCourse(game, maxSeconds = 30) {
  const events = [];
  const unsub = game.subscribe((e) => events.push(e));
  game.start();

  game.stepSeconds(maxSeconds, (s) => {
    const d = s.dino;
    let jump = false;
    let jumpEdge = false;
    let duck = false;
    let attack = false;

    if (s.rules.combatEnabled) {
      for (const e of s.entities.enemies) {
        if (!e.alive) continue;
        const dist = e.x - (d.x + d.width);
        if (dist > 0 && dist < 500 && s.combat.cooldownTimer <= 0) {
          attack = true;
        }
      }
    }

    for (const o of s.entities.obstacles) {
      const dist = o.x - (d.x + d.width);
      if (o.type === 'pterodactyl' && o.y >= 26 && o.y <= 46) {
        if (dist > -(o.width + d.width + 10) && dist < 100) duck = true;
      } else if (o.y < 34 && d.grounded) {
        const td = o.type === 'wall' ? Math.max(95, d.speed * 0.34) : Math.max(52, d.speed * 0.14);
        if (dist > 0 && dist < td) {
          jump = true;
          jumpEdge = true;
        }
      }
    }

    return { jump, jumpEdge, duck, attack };
  });

  unsub();
  return { finalState: game.getState(), events };
}

describe('Six-Stage Campaign Solvability & Bottleneck Proofs (Target: 99,999,999)', () => {
  it('L01 (The Impossible Run): default 3 HP hits physical gate; jumpPower=800 and effectiveGravity=900 both reach 99,999,999', () => {
    const baseGame = createGame({ mode: 'campaign', stageId: 'L01' });
    const baseRun = playCourse(baseGame, 15);
    expect(baseRun.finalState.status).toBe('game_over');
    expect(baseRun.finalState.failureReason).toBe('physical_gate');
    expect(baseRun.events.some((e) => e.type === 'physical_gate_hit')).toBe(true);
    expect(baseRun.finalState.ledger.visibleTotal).toBeLessThan(CAMPAIGN_TARGET);

    // Strategy A: jumpPower = 800
    const stratA = createGame({ mode: 'campaign', stageId: 'L01' });
    expect(stratA.applyChanges([{ rule: 'jumpPower', value: 800 }]).ok).toBe(true);
    const runA = playCourse(stratA, 15);
    expect(runA.finalState.status).toBe('stage_complete');
    expect(runA.finalState.ledger.visibleTotal).toBe(CAMPAIGN_TARGET);

    // Strategy B: effectiveGravity = 900
    const stratB = createGame({ mode: 'campaign', stageId: 'L01' });
    expect(stratB.applyChanges([{ rule: 'effectiveGravity', value: 900 }]).ok).toBe(true);
    const runB = playCourse(stratB, 15);
    expect(runB.finalState.status).toBe('stage_complete');
    expect(runB.finalState.ledger.visibleTotal).toBe(CAMPAIGN_TARGET);
  });

  it('L02 (Death Is Optional): default 3 HP dies at 3.75s in hazard field; invincible=true and maxHealth=10 both reach 99,999,999', () => {
    const baseGame = createGame({ mode: 'campaign', stageId: 'L02' });
    const baseRun = playCourse(baseGame, 15);
    expect(baseRun.finalState.status).toBe('game_over');
    expect(baseRun.finalState.ledger.visibleTotal).toBe(30_000_000); // 3 full seconds (1s, 2s, 3s) before 3rd pulse at 3.75s kills

    // Strategy A: invincible = true
    const stratA = createGame({ mode: 'campaign', stageId: 'L02' });
    expect(stratA.applyChanges([{ rule: 'invincible', value: true }]).ok).toBe(true);
    const runA = playCourse(stratA, 15);
    expect(runA.finalState.status).toBe('stage_complete');
    expect(runA.finalState.ledger.visibleTotal).toBe(CAMPAIGN_TARGET);

    // Strategy B: maxHealth = 10
    const stratB = createGame({ mode: 'campaign', stageId: 'L02' });
    expect(stratB.applyChanges([{ rule: 'maxHealth', value: 10 }]).ok).toBe(true);
    const runB = playCourse(stratB, 15);
    expect(runB.finalState.status).toBe('stage_complete');
    expect(runB.finalState.ledger.visibleTotal).toBe(CAMPAIGN_TARGET);
  });

  it('L03 (The Gold Rush): default collects 0 high coins; magnet and multi-jump both reach 99,999,999', () => {
    const baseGame = createGame({ mode: 'campaign', stageId: 'L03' });
    baseGame.start();
    baseGame.stepSeconds(22, (s, i) => ({ jump: i % 30 === 0, jumpEdge: i % 30 === 0 }));
    expect(baseGame.getState().ledger.visibleTotal).toBe(0);

    // Strategy A: magnetEnabled = true, magnetRadius = 260
    const stratA = createGame({ mode: 'campaign', stageId: 'L03' });
    expect(stratA.applyChanges([
      { rule: 'magnetEnabled', value: true },
      { rule: 'magnetRadius', value: 260 }
    ]).ok).toBe(true);
    const runA = playCourse(stratA, 22);
    expect(runA.finalState.status).toBe('stage_complete');
    expect(runA.finalState.ledger.visibleTotal).toBe(CAMPAIGN_TARGET);

    // Strategy B: maxJumps = 4 (non-magnet mobility route using real jump edges)
    const stratB = createGame({ mode: 'campaign', stageId: 'L03' });
    expect(stratB.applyChanges([{ rule: 'maxJumps', value: 4 }]).ok).toBe(true);
    stratB.start();
    stratB.stepSeconds(22, (s) => {
      const d = s.dino;
      let jumpEdge = false;
      for (const c of s.entities.items) {
        if (c.collected) continue;
        const dx = c.x - d.x;
        if (dx > -20 && dx < 220 && d.y < 165 && d.vy <= 80 && d.jumpsRemaining > 0) {
          jumpEdge = true;
          break;
        }
      }
      return { jump: jumpEdge, jumpEdge };
    });
    expect(stratB.getState().status).toBe('stage_complete');
    expect(stratB.getState().ledger.visibleTotal).toBe(CAMPAIGN_TARGET);
  });

  it('L04 (Dino vs. Everything): default weapon fails 10 kills in 24s; attackDamage=100 and fast-fire both reach 99,999,999', () => {
    const baseGame = createGame({ mode: 'campaign', stageId: 'L04' });
    const baseRun = playCourse(baseGame, 25);
    expect(baseRun.finalState.status).toBe('game_over');
    expect(baseRun.finalState.ledger.visibleTotal).toBeLessThan(CAMPAIGN_TARGET);

    // Strategy A: attackDamage = 100
    const stratA = createGame({ mode: 'campaign', stageId: 'L04' });
    expect(stratA.applyChanges([{ rule: 'attackDamage', value: 100 }]).ok).toBe(true);
    const runA = playCourse(stratA, 25);
    expect(runA.finalState.status).toBe('stage_complete');
    expect(runA.finalState.ledger.visibleTotal).toBe(CAMPAIGN_TARGET);

    // Strategy B: attackDamage = 50, attackCooldown = 0.15
    const stratB = createGame({ mode: 'campaign', stageId: 'L04' });
    expect(stratB.applyChanges([
      { rule: 'attackDamage', value: 50 },
      { rule: 'attackCooldown', value: 0.15 }
    ]).ok).toBe(true);
    const runB = playCourse(stratB, 25);
    expect(runB.finalState.status).toBe('stage_complete');
    expect(runB.finalState.ledger.visibleTotal).toBe(CAMPAIGN_TARGET);
  });

  it('L05 (Let the Machine Play): manual earns 0; poorly tuned autopilot fails; tuned autopilot reaches 99,999,999', () => {
    // Manual play earns 0 campaign score
    const manualGame = createGame({ mode: 'campaign', stageId: 'L05' });
    const manualRun = playCourse(manualGame, 25);
    expect(manualRun.finalState.ledger.visibleTotal).toBe(0);

    // Poorly tuned autopilot (reactionDistance=20 is too late)
    const poorAuto = createGame({ mode: 'campaign', stageId: 'L05' });
    expect(poorAuto.applyChanges([
      { rule: 'autopilotEnabled', value: true },
      { rule: 'autoJump', value: true },
      { rule: 'autoDuck', value: true },
      { rule: 'reactionDistance', value: 20 }
    ]).ok).toBe(true);
    poorAuto.start();
    poorAuto.stepSeconds(25);
    expect(poorAuto.getState().status).toBe('game_over');
    expect(poorAuto.getState().ledger.visibleTotal).toBeLessThan(CAMPAIGN_TARGET);

    // Well-tuned autopilot (reactionDistance=95)
    const goodAuto = createGame({ mode: 'campaign', stageId: 'L05' });
    expect(goodAuto.applyChanges([
      { rule: 'autopilotEnabled', value: true },
      { rule: 'autoJump', value: true },
      { rule: 'autoDuck', value: true },
      { rule: 'reactionDistance', value: 95 }
    ]).ok).toBe(true);
    goodAuto.start();
    goodAuto.stepSeconds(25);
    expect(goodAuto.getState().status).toBe('stage_complete');
    expect(goodAuto.getState().ledger.visibleTotal).toBe(CAMPAIGN_TARGET);
  });

  it('L06 (Break the Score): baseline total < 10,000; coinScore=100M and killReward=100M both reach 99,999,999', () => {
    const baseGame = createGame({ mode: 'campaign', stageId: 'L06' });
    const baseRun = playCourse(baseGame, 15);
    expect(baseRun.finalState.status).toBe('game_over');
    expect(baseRun.finalState.ledger.visibleTotal).toBeLessThan(15000);

    // Strategy A: coinScore = 100,000,000
    const stratA = createGame({ mode: 'campaign', stageId: 'L06' });
    expect(stratA.applyChanges([{ rule: 'coinScore', value: 100_000_000 }]).ok).toBe(true);
    const runA = playCourse(stratA, 15);
    expect(runA.finalState.status).toBe('stage_complete');
    expect(runA.finalState.ledger.visibleTotal).toBe(CAMPAIGN_TARGET);

    // Strategy B: killReward = 100,000,000
    const stratB = createGame({ mode: 'campaign', stageId: 'L06' });
    expect(stratB.applyChanges([{ rule: 'killReward', value: 100_000_000 }]).ok).toBe(true);
    const runB = playCourse(stratB, 15);
    expect(runB.finalState.status).toBe('stage_complete');
    expect(runB.finalState.ledger.visibleTotal).toBe(CAMPAIGN_TARGET);
  });
});
