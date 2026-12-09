import { RULE_REGISTRY } from '../rules/registry.js';

/**
 * Client-side dispatcher for Margie's native tool calls.
 * Validates revision, sessionEpoch, stage permissions, and executes atomically.
 */
export function executeToolCall(game, toolCall, expectedContext) {
  const state = game.getState();

  // Reject stale/late responses if stage or epoch changed
  if (expectedContext.sessionEpoch !== state.sessionEpoch) {
    return { ok: false, code: 'STALE_REVISION', message: 'Ignored late response from an earlier stage/mode.' };
  }
  if (expectedContext.stageId && state.stage && expectedContext.stageId !== state.stage.id) {
    return { ok: false, code: 'STALE_REVISION', message: 'Ignored late response after stage transition.' };
  }

  const { id, name, arguments: args = {} } = toolCall;

  if (name === 'apply_game_changes') {
    return game.applyChanges(args.changes, {
      restart: Boolean(args.restart),
      expectedRevision: expectedContext.revision,
      expectedEpoch: expectedContext.sessionEpoch,
      expectedStageId: expectedContext.stageId,
      executionId: id
    });
  }

  if (name === 'control_game') {
    const action = args.action;
    if (action === 'start') {
      game.start();
      return { ok: true, action: 'start' };
    }
    if (action === 'pause') {
      game.pause('margie');
      return { ok: true, action: 'pause' };
    }
    if (action === 'resume') {
      game.resume();
      return { ok: true, action: 'resume' };
    }
    if (action === 'restart') {
      game.reset();
      return { ok: true, action: 'restart' };
    }
    return { ok: false, code: 'INVALID_VALUE', message: `Unsupported control action: ${action}` };
  }

  if (name === 'undo_game_changes') {
    return game.undoChanges();
  }

  if (name === 'reset_game_rules') {
    return game.resetStageRules();
  }

  return { ok: false, code: 'UNKNOWN_TOOL', message: `Unknown tool: ${name}` };
}

/**
 * Sends a user message to /api/margie/chat and executes any returned native tool call.
 */
export async function sendMargieMessage({
  game,
  history,
  userText,
  signal,
  fetchImpl = fetch
}) {
  const state = game.getState();
  const capturedContext = {
    mode: state.config.mode,
    stageId: state.stage ? state.stage.id : null,
    stageTitle: state.stage ? state.stage.title : state.config.mode,
    scoringRule: state.stage ? state.stage.scoringRule : 'Distance + Coins + Kills',
    score: state.ledger ? state.ledger.visibleTotal : state.score.total,
    target: state.ledger ? state.ledger.target : null,
    status: state.status,
    failureReason: state.failureReason,
    failureObstacleId: state.failureObstacleId,
    allowedRules: state.allowedRules,
    currentRules: pickVisibleRules(state.rules, state.allowedRules),
    revision: state.revision,
    sessionEpoch: state.sessionEpoch
  };

  const messages = [
    ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: userText }
  ];

  const resp = await fetchImpl('/api/margie/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, context: capturedContext }),
    signal
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    return {
      ok: false,
      error: data.error || 'REQUEST_FAILED',
      message: data.message || `HTTP ${resp.status}`
    };
  }

  let toolResult = null;
  if (data.toolCall) {
    toolResult = executeToolCall(game, data.toolCall, capturedContext);
  }

  return {
    ok: true,
    reply: data.reply || '',
    toolCall: data.toolCall || null,
    toolResult,
    latencyMs: data.latencyMs || 0
  };
}

function pickVisibleRules(rules, allowedRules) {
  const out = {};
  const keys = allowedRules && allowedRules.length > 0 ? allowedRules : Object.keys(RULE_REGISTRY);
  for (const k of keys) {
    if (k in rules) out[k] = rules[k];
  }
  return out;
}
