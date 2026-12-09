import { RULE_REGISTRY, ALL_RULE_IDS } from '../src/rules/registry.js';

const SYSTEM_PROMPT = `You are Margie, a concise rule-aware companion in the game BREAK THE RULES.
Read the current stage, active rules, score source, and permitted/locked rules carefully.
- Explain observed problems without spoiling or auto-winning on vague requests.
- Execute explicit supported modifications using ONLY the provided native tools (apply_game_changes, control_game, undo_game_changes, reset_game_rules).
- Resolve relative requests from the actual current rule values (e.g. to double jump height with same gravity, multiply jumpPower by sqrt(2)).
- Preserve unrelated rules. Never invent abilities or claim success before tool execution.
- If a user asks to change a LOCKED rule (or asks for code editing, setScore, multiplayer, etc.), do NOT call apply_game_changes for that locked rule — explain what is locked and what can be changed in this stage instead.
- Questions or vague requests do not mutate game state.
- Never claim source code was written or edited. Reply concisely in the player's language (English or Chinese).
- A player may break game rules, not app security or the fixed 99,999,999 score target.`;

export function buildToolSchemas(allowedRules = ALL_RULE_IDS) {
  const validAllowed = Array.isArray(allowedRules) && allowedRules.length > 0
    ? allowedRules.filter((id) => Boolean(RULE_REGISTRY[id]))
    : [];

  const tools = [
    {
      type: 'function',
      function: {
        name: 'control_game',
        description: 'Control game playback state (start, pause, resume, restart). Cannot change stage, score, or win.',
        parameters: {
          type: 'object',
          properties: {
            action: { type: 'string', enum: ['start', 'pause', 'resume', 'restart'] }
          },
          required: ['action'],
          additionalProperties: false
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'undo_game_changes',
        description: 'Roll back the most recent rule modification in the current stage.',
        parameters: {
          type: 'object',
          properties: {},
          additionalProperties: false
        }
      }
    },
    {
      type: 'function',
      function: {
        name: 'reset_game_rules',
        description: 'Restore the current stage baseline rule preset and start a fresh attempt.',
        parameters: {
          type: 'object',
          properties: {},
          additionalProperties: false
        }
      }
    }
  ];

  if (validAllowed.length > 0) {
    tools.unshift({
      type: 'function',
      function: {
        name: 'apply_game_changes',
        description: 'Atomically apply one or more rule modifications using canonical registered rule IDs and finite values.',
        parameters: {
          type: 'object',
          properties: {
            changes: {
              type: 'array',
              minItems: 1,
              maxItems: 8,
              items: {
                type: 'object',
                properties: {
                  rule: { type: 'string', enum: validAllowed },
                  value: {
                    oneOf: [{ type: 'number' }, { type: 'boolean' }]
                  }
                },
                required: ['rule', 'value'],
                additionalProperties: false
              }
            },
            restart: {
              type: 'boolean',
              description: 'Set true to restart the attempt immediately after applying rules.'
            }
          },
          required: ['changes'],
          additionalProperties: false
        }
      }
    });
  }

  return tools;
}

// Simple per-IP sliding window rate limiter
const rateBuckets = new Map();
function checkRateLimit(ip, limit = 30, windowMs = 60_000) {
  const now = Date.now();
  const list = (rateBuckets.get(ip) || []).filter((t) => now - t < windowMs);
  if (list.length >= limit) {
    return false;
  }
  list.push(now);
  rateBuckets.set(ip, list);
  return true;
}

const VALID_TOOL_NAMES = new Set(['apply_game_changes', 'control_game', 'undo_game_changes', 'reset_game_rules']);

export function getAiConfig(env = process.env) {
  const apiKey = env.AI_API_KEY || '';
  const baseUrl = (env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = env.AI_MODEL || 'gpt-4o-mini';
  return {
    configured: Boolean(apiKey),
    apiKey,
    baseUrl,
    model
  };
}

export async function handleMargieChatRequest(reqBody, { ip = '127.0.0.1', env = process.env, fetchImpl = fetch } = {}) {
  const cfg = getAiConfig(env);
  if (!cfg.configured) {
    return {
      status: 503,
      body: {
        error: 'AI_UNAVAILABLE',
        message: 'AI model credentials (AI_API_KEY) are not configured on the server.'
      }
    };
  }

  if (!checkRateLimit(ip)) {
    return {
      status: 429,
      body: {
        error: 'RATE_LIMITED',
        message: 'Too many requests. Please wait a moment before asking Margie again.'
      }
    };
  }

  if (!reqBody || typeof reqBody !== 'object' || !Array.isArray(reqBody.messages)) {
    return {
      status: 400,
      body: { error: 'INVALID_REQUEST', message: 'Request must include a messages array.' }
    };
  }

  const context = reqBody.context || {};
  const allowedRules = Array.isArray(context.allowedRules) ? context.allowedRules : [];
  const tools = buildToolSchemas(allowedRules);

  const boundedMessages = reqBody.messages
    .slice(-14)
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1200) }));

  if (boundedMessages.length === 0) {
    return {
      status: 400,
      body: { error: 'INVALID_REQUEST', message: 'At least one user message is required.' }
    };
  }

  const stateSummary = {
    mode: context.mode,
    stageId: context.stageId,
    stageTitle: context.stageTitle,
    scoringRule: context.scoringRule,
    score: context.score,
    target: context.target,
    status: context.status,
    failureReason: context.failureReason,
    failureObstacleId: context.failureObstacleId,
    allowedRules,
    currentRules: context.currentRules
  };

  const payload = {
    model: cfg.model,
    temperature: 0.2,
    max_tokens: 450,
    messages: [
      { role: 'system', content: `${SYSTEM_PROMPT}\n\nCURRENT_GAME_CONTEXT:\n${JSON.stringify(stateSummary)}` },
      ...boundedMessages
    ],
    tools,
    tool_choice: 'auto'
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  const startedAt = Date.now();

  try {
    const resp = await fetchImpl(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    const latencyMs = Date.now() - startedAt;

    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      return {
        status: resp.status === 429 ? 429 : 502,
        body: {
          error: 'PROVIDER_ERROR',
          message: `Model provider returned HTTP ${resp.status}.`,
          detail: errText.slice(0, 200),
          latencyMs
        }
      };
    }

    const data = await resp.json();
    const choice = data?.choices?.[0]?.message;
    if (!choice) {
      return {
        status: 502,
        body: { error: 'MALFORMED_PROVIDER_RESPONSE', message: 'Provider response missing choices[0].message.', latencyMs }
      };
    }

    let toolCall = null;
    if (Array.isArray(choice.tool_calls) && choice.tool_calls.length > 0) {
      const tc = choice.tool_calls[0];
      const fnName = tc?.function?.name;
      if (!VALID_TOOL_NAMES.has(fnName)) {
        return {
          status: 422,
          body: { error: 'INVALID_TOOL', message: `Disallowed tool requested: ${fnName}`, latencyMs }
        };
      }
      let parsedArgs = {};
      try {
        parsedArgs = tc.function.arguments ? JSON.parse(tc.function.arguments) : {};
      } catch {
        return {
          status: 422,
          body: { error: 'INVALID_TOOL_ARGS', message: 'Malformed JSON in tool arguments.', latencyMs }
        };
      }
      toolCall = {
        id: tc.id || `tc_${Date.now()}`,
        name: fnName,
        arguments: parsedArgs
      };
    }

    return {
      status: 200,
      body: {
        reply: typeof choice.content === 'string' ? choice.content : '',
        toolCall,
        usage: data.usage || null,
        latencyMs
      }
    };
  } catch (err) {
    const isAbort = err && err.name === 'AbortError';
    return {
      status: isAbort ? 504 : 502,
      body: {
        error: isAbort ? 'PROVIDER_TIMEOUT' : 'NETWORK_ERROR',
        message: isAbort ? 'Model request timed out after 20s.' : 'Failed to reach model provider.'
      }
    };
  } finally {
    clearTimeout(timeout);
  }
}

export function attachMargieMiddleware(server) {
  server.middlewares.use('/api/health', (req, res) => {
    const cfg = getAiConfig();
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: true, aiConfigured: cfg.configured, model: cfg.configured ? cfg.model : null }));
  });

  server.middlewares.use('/api/margie/chat', (req, res, next) => {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'METHOD_NOT_ALLOWED' }));
      return;
    }

    let raw = '';
    let aborted = false;
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 32 * 1024) {
        aborted = true;
        res.statusCode = 413;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'PAYLOAD_TOO_LARGE' }));
        req.destroy();
      }
    });

    req.on('end', async () => {
      if (aborted) return;
      let parsed = null;
      try {
        parsed = JSON.parse(raw);
      } catch {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'INVALID_JSON' }));
        return;
      }

      const ip = req.socket?.remoteAddress || '127.0.0.1';
      const result = await handleMargieChatRequest(parsed, { ip });
      res.statusCode = result.status;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(result.body));
    });
  });
}
