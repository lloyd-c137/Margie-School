import { RULE_REGISTRY } from '../rules/registry.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Renders the collapsible Margie side panel (~35% width on desktop).
 * Uses safe escaping for all user/model strings.
 */
export function renderMargiePanel(container, {
  visible,
  collapsed,
  lang,
  aiAvailable,
  busy,
  state,
  chatHistory,
  showConceptCard
}, callbacks) {
  if (!visible) {
    container.hidden = true;
    return;
  }

  container.hidden = false;
  container.classList.toggle('collapsed', collapsed);

  if (collapsed) {
    container.innerHTML = `
      <button type="button" class="margie-expand-tab" id="margie-toggle" aria-label="Open Margie Panel">
        <span>MARGIE AI</span>
      </button>
    `;
    container.querySelector('#margie-toggle').addEventListener('click', callbacks.onToggleCollapse);
    return;
  }

  const isZh = lang === 'zh';
  const allowed = state.allowedRules || [];
  const activeDiffs = state.lastRuleDiff || [];

  const diffChipsHtml = activeDiffs.length > 0
    ? activeDiffs.map((d) => `<span class="diff-chip">${esc(d.rule)}: ${esc(d.oldValue)} → <strong>${esc(d.newValue)}</strong></span>`).join('')
    : `<span class="muted-small">${isZh ? '当前为关卡默认规则' : 'Stage baseline rules active'}</span>`;

  const allowedListHtml = allowed.map((id) => {
    const def = RULE_REGISTRY[id];
    const val = state.rules[id];
    const label = def ? (isZh ? def.labelZh : def.label) : id;
    return `<div class="perm-row"><span>${esc(id)} <small>(${esc(label)})</small></span><code>${esc(val)}</code></div>`;
  }).join('');

  const conceptHtml = showConceptCard && state.stage
    ? `<details class="concept-card">
         <summary>${isZh ? '概念卡片：' + esc(state.stage.conceptFamily) : 'Concept: ' + esc(state.stage.conceptFamily)}</summary>
         <p>${isZh ? esc(state.stage.conceptLabelZh) : esc(state.stage.conceptLabel)}</p>
       </details>`
    : '';

  const messagesHtml = chatHistory.length === 0
    ? `<div class="chat-msg system">
         ${isZh
           ? '我是 Margie。用自然语言告诉我你想怎么改当前允许的游戏规则，比如“跳得更高一点”或“开启无敌”。'
           : 'I am Margie. Tell me in natural language how you want to change the permitted rules for this stage.'}
       </div>`
    : chatHistory.map((m) => {
        if (m.type === 'stage_boundary') {
          return `<div class="chat-divider">${esc(m.content)}</div>`;
        }
        if (m.type === 'tool_result') {
          const cls = m.ok ? 'tool-ok' : 'tool-err';
          return `<div class="chat-msg ${cls}">${esc(m.content)}</div>`;
        }
        return `<div class="chat-msg ${m.role === 'user' ? 'user' : 'assistant'}">${esc(m.content)}</div>`;
      }).join('');

  container.innerHTML = `
    <div class="margie-header">
      <div class="margie-title">
        <span class="margie-dot"></span>
        <span>MARGIE · RULE ENGINE</span>
      </div>
      <div class="margie-header-actions">
        <button type="button" class="tb-btn" id="margie-lang">${isZh ? 'EN' : '中'}</button>
        <button type="button" class="tb-btn" id="margie-toggle" aria-label="Collapse Margie">${isZh ? '收起' : 'HIDE'}</button>
      </div>
    </div>

    ${!aiAvailable ? `
      <div class="ai-offline-banner" data-testid="ai-unavailable-banner">
        ${isZh
          ? '未检测到服务端模型密钥 (AI_API_KEY)。你仍可使用 Free Play 与本地演示，配置后即可启用自然语言改规则。'
          : 'AI_API_KEY is not configured on the server. Free Play works normally; configure AI_API_KEY to enable live Margie tool calls.'}
      </div>
    ` : ''}

    <div class="margie-section">
      <div class="sec-label">${isZh ? '最近生效的规则变更' : 'ACTIVE RULE DIFF'}</div>
      <div class="diff-list">${diffChipsHtml}</div>
      <div class="margie-rule-actions">
        <button type="button" class="tb-btn" id="margie-undo" ${!state.undoAvailable ? 'disabled' : ''}>${isZh ? '撤销规则' : 'UNDO'}</button>
        <button type="button" class="tb-btn" id="margie-reset-rules">${isZh ? '重置本关规则' : 'RESET RULES'}</button>
      </div>
    </div>

    <details class="margie-perms">
      <summary>${isZh ? `本关可修改规则 (${allowed.length})` : `Permitted Rules (${allowed.length})`}</summary>
      <div class="perm-list">${allowedListHtml}</div>
    </details>

    ${conceptHtml}

    <div class="chat-log" id="margie-chat-log">${messagesHtml}</div>

    <form class="chat-form" id="margie-form">
      <textarea
        id="margie-input"
        class="chat-input"
        rows="2"
        placeholder="${isZh ? '用自然语言告诉 Margie 你想改什么规则...' : 'Tell Margie what rule to change...'}"
        ${busy ? 'disabled' : ''}
      ></textarea>
      <div class="chat-submit-row">
        <span class="muted-small">${busy ? (isZh ? 'Margie 思考中...' : 'Thinking...') : (isZh ? 'Enter 发送 · Shift+Enter 换行' : 'Enter to send')}</span>
        <div style="display:flex;gap:6px;">
          ${busy ? `<button type="button" class="tb-btn" id="margie-cancel">${isZh ? '取消' : 'CANCEL'}</button>` : ''}
          <button type="submit" class="tb-btn active" id="margie-send" ${busy ? 'disabled' : ''}>${isZh ? '发送' : 'SEND'}</button>
        </div>
      </div>
    </form>
  `;

  const logEl = container.querySelector('#margie-chat-log');
  logEl.scrollTop = logEl.scrollHeight;

  container.querySelector('#margie-toggle').addEventListener('click', callbacks.onToggleCollapse);
  container.querySelector('#margie-lang').addEventListener('click', callbacks.onToggleLang);
  container.querySelector('#margie-undo').addEventListener('click', callbacks.onUndo);
  container.querySelector('#margie-reset-rules').addEventListener('click', callbacks.onResetRules);

  const cancelBtn = container.querySelector('#margie-cancel');
  if (cancelBtn) cancelBtn.addEventListener('click', callbacks.onCancel);

  const inputEl = container.querySelector('#margie-input');
  inputEl.addEventListener('focus', callbacks.onInputFocus);
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const text = inputEl.value.trim();
      if (text && !busy) {
        inputEl.value = '';
        callbacks.onSendMessage(text);
      }
    }
  });

  container.querySelector('#margie-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = inputEl.value.trim();
    if (text && !busy) {
      inputEl.value = '';
      callbacks.onSendMessage(text);
    }
  });
}
