import { describe, it, expect } from 'vitest';
import { createGame } from '../../src/engine/game.js';
import { executeToolCall } from '../../src/ai/margie-client.js';
import { handleMargieChatRequest, buildToolSchemas } from '../../server/ai-adapter.js';

describe('Rule Permissions, Atomic Transactions, Undo, Isolation & AI Tool Validation', () => {
  it('rejects locked rules and mixed transactions atomically without mutating state', () => {
    const game = createGame({ mode: 'campaign', stageId: 'L01' });

    // Locked rule in L01
    const lockedRes = game.applyChanges([{ rule: 'invincible', value: true }]);
    expect(lockedRes.ok).toBe(false);
    expect(lockedRes.code).toBe('LOCKED_RULE');
    expect(game.getState().rules.invincible).toBe(false);

    // Mixed valid + locked transaction must fail atomically
    const mixedRes = game.applyChanges([
      { rule: 'jumpPower', value: 800 },
      { rule: 'coinScore', value: 100_000_000 }
    ]);
    expect(mixedRes.ok).toBe(false);
    expect(mixedRes.code).toBe('LOCKED_RULE');
    expect(game.getState().rules.jumpPower).toBe(540);
  });

  it('rejects unknown rules, out-of-bounds values, stale revisions, and duplicate execution IDs', () => {
    const game = createGame({ mode: 'campaign', stageId: 'L01' });

    expect(game.applyChanges([{ rule: 'teleport', value: 9999 }]).code).toBe('UNKNOWN_RULE');
    expect(game.applyChanges([{ rule: 'effectiveGravity', value: -100 }]).code).toBe('INVALID_VALUE');
    expect(game.applyChanges([{ rule: 'jumpPower', value: Infinity }]).code).toBe('INVALID_VALUE');

    const okRes = game.applyChanges([{ rule: 'jumpPower', value: 800 }], {
      expectedRevision: 1,
      executionId: 'tc-1'
    });
    expect(okRes.ok).toBe(true);

    // Duplicate execution ID rejected
    expect(
      game.applyChanges([{ rule: 'jumpPower', value: 900 }], { executionId: 'tc-1' }).code
    ).toBe('DUPLICATE_EXECUTION');

    // Stale revision rejected
    expect(
      game.applyChanges([{ rule: 'jumpPower', value: 900 }], { expectedRevision: 1 }).code
    ).toBe('STALE_REVISION');
  });

  it('supports undo, resetStageRules, and prevents prior stage mods from leaking into next stage', () => {
    const game = createGame({ mode: 'campaign', stageId: 'L01' });
    game.applyChanges([{ rule: 'jumpPower', value: 800 }]);
    expect(game.getState().rules.jumpPower).toBe(800);

    const undoRes = game.undoChanges();
    expect(undoRes.ok).toBe(true);
    expect(game.getState().rules.jumpPower).toBe(540);

    game.applyChanges([{ rule: 'jumpPower', value: 850 }]);
    game.setStage('L02');
    expect(game.getState().stage.id).toBe('L02');
    expect(game.getState().rules.jumpPower).toBe(540);
  });

  it('server AI adapter returns 503 AI_UNAVAILABLE without credentials and validates mocked provider tool calls', async () => {
    const noKeyRes = await handleMargieChatRequest(
      { messages: [{ role: 'user', content: 'jump higher' }], context: { allowedRules: ['jumpPower'] } },
      { env: {} }
    );
    expect(noKeyRes.status).toBe(503);
    expect(noKeyRes.body.error).toBe('AI_UNAVAILABLE');

    // Mocked provider returning a valid native tool call
    const mockFetch = async () => ({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: 'Increased jumpPower to 800 px/s.',
              tool_calls: [
                {
                  id: 'call_mock_1',
                  function: {
                    name: 'apply_game_changes',
                    arguments: JSON.stringify({ changes: [{ rule: 'jumpPower', value: 800 }], restart: true })
                  }
                }
              ]
            }
          }
        ],
        usage: { total_tokens: 120 }
      })
    });

    const okResp = await handleMargieChatRequest(
      { messages: [{ role: 'user', content: 'jump higher' }], context: { allowedRules: ['jumpPower'] } },
      { env: { AI_API_KEY: 'test-key' }, fetchImpl: mockFetch }
    );
    expect(okResp.status).toBe(200);
    expect(okResp.body.toolCall.name).toBe('apply_game_changes');

    const game = createGame({ mode: 'campaign', stageId: 'L01' });
    const execRes = executeToolCall(game, okResp.body.toolCall, {
      revision: 1,
      sessionEpoch: 1,
      stageId: 'L01'
    });
    expect(execRes.ok).toBe(true);
    expect(game.getState().rules.jumpPower).toBe(800);

    // Tool schema includes only stage-allowed rules
    const schemas = buildToolSchemas(['jumpPower']);
    expect(schemas[0].function.parameters.properties.changes.items.properties.rule.enum).toEqual(['jumpPower']);
  });
});
