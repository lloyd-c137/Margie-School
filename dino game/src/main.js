import { createGame, FIXED_DT } from './engine/game.js';
import { createInputController } from './engine/input.js';
import { createAudioEngine } from './engine/audio.js';
import { createRenderer } from './engine/renderer.js';
import { loadPreferences, savePreferences } from './systems/score.js';
import { CAMPAIGN_STAGES } from './campaign/stages.js';
import { loadCampaignProgress, saveCampaignProgress, resetCampaignProgress } from './campaign/storage.js';
import { sendMargieMessage } from './ai/margie-client.js';
import { renderHud } from './ui/hud.js';
import { renderMenu } from './ui/menu.js';
import { renderOverlay } from './ui/overlay.js';
import { renderMargiePanel } from './ui/margie-panel.js';

const canvas = document.getElementById('game-canvas');
const hudEl = document.getElementById('hud');
const menuEl = document.getElementById('menu');
const overlayEl = document.getElementById('overlay');
const workspaceEl = document.getElementById('workspace');
const margiePanelEl = document.getElementById('margie-panel');

let prefs = loadPreferences();
let progress = loadCampaignProgress();
let margieCollapsed = false;
let aiAvailable = true;
let aiBusy = false;
let aiAbortController = null;
let showConceptCard = false;
let earlyFailures = 0;

const audio = createAudioEngine({ muted: prefs.muted, volume: prefs.volume });
const renderer = createRenderer(canvas);

const game = createGame({
  mode: 'campaign',
  stageId: progress.currentStageId || 'L01',
  runtimeOverrides: progress.runtimeOverrides || {}
});

// Expose a read-only diagnostic hook for automated E2E inspection (not a mutation cheat)
if (typeof window !== 'undefined') {
  window.__MARGIE_DEBUG__ = {
    getState: () => game.getState()
  };
}

let prevStatus = null;

function persistProgress() {
  const s = game.getState();
  progress.currentStageId = s.stage ? s.stage.id : progress.currentStageId;
  progress.runtimeOverrides = s.config.runtimeOverrides || {};
  saveCampaignProgress(progress);
}

function syncWorkspaceLayout() {
  const s = game.getState();
  const showPanel = progress.margieDiscovered && s.config.mode !== 'free_play';
  workspaceEl.classList.toggle('with-margie', showPanel);
  workspaceEl.classList.toggle('margie-collapsed', showPanel && margieCollapsed);

  renderMargiePanel(
    margiePanelEl,
    {
      visible: showPanel,
      collapsed: margieCollapsed,
      lang: progress.lang,
      aiAvailable,
      busy: aiBusy,
      state: s,
      chatHistory: progress.chatHistory,
      showConceptCard
    },
    {
      onToggleCollapse: () => {
        margieCollapsed = !margieCollapsed;
        syncWorkspaceLayout();
      },
      onToggleLang: () => {
        progress.lang = progress.lang === 'zh' ? 'en' : 'zh';
        persistProgress();
        renderAll();
      },
      onUndo: () => {
        const res = game.undoChanges();
        if (res.ok) {
          progress.chatHistory.push({
            type: 'tool_result',
            ok: true,
            content: progress.lang === 'zh' ? '已撤销上一条规则修改。' : 'Undid last rule change.'
          });
          persistProgress();
          renderAll();
        }
      },
      onResetRules: () => {
        game.resetStageRules();
        showConceptCard = false;
        progress.chatHistory.push({
          type: 'tool_result',
          ok: true,
          content: progress.lang === 'zh' ? '已重置本关规则为默认值。' : 'Reset stage rules to baseline.'
        });
        persistProgress();
        renderAll();
      },
      onInputFocus: () => {
        if (game.getState().status === 'running') {
          game.pause('chat_focus');
          syncUI();
        }
      },
      onCancel: () => {
        if (aiAbortController) {
          aiAbortController.abort();
          aiAbortController = null;
          aiBusy = false;
          syncWorkspaceLayout();
        }
      },
      onSendMessage: handleUserChat
    }
  );
}

async function handleUserChat(userText) {
  progress.chatHistory.push({ role: 'user', content: userText });
  aiBusy = true;
  aiAbortController = new AbortController();
  syncWorkspaceLayout();

  const res = await sendMargieMessage({
    game,
    history: progress.chatHistory.filter((m) => m.role === 'user' || m.role === 'assistant'),
    userText,
    signal: aiAbortController.signal
  }).catch((err) => ({
    ok: false,
    error: err?.name === 'AbortError' ? 'CANCELLED' : 'NETWORK_ERROR',
    message: err?.name === 'AbortError' ? 'Request cancelled.' : 'Network error.'
  }));

  aiBusy = false;
  aiAbortController = null;

  if (!res.ok) {
    if (res.error === 'AI_UNAVAILABLE') {
      aiAvailable = false;
    }
    progress.chatHistory.push({
      type: 'tool_result',
      ok: false,
      content: res.message || res.error
    });
  } else {
    if (res.toolResult) {
      if (res.toolResult.ok) {
        showConceptCard = true;
        const diffSummary = (res.toolResult.diff || [])
          .map((d) => `${d.rule}: ${d.oldValue} -> ${d.newValue}`)
          .join(', ');
        progress.chatHistory.push({
          type: 'tool_result',
          ok: true,
          content: diffSummary ? `Applied: ${diffSummary}` : `Executed ${res.toolCall?.name}`
        });
      } else {
        progress.chatHistory.push({
          type: 'tool_result',
          ok: false,
          content: `${res.toolResult.code}: ${res.toolResult.message}`
        });
      }
    }
    if (res.reply) {
      progress.chatHistory.push({ role: 'assistant', content: res.reply });
    }
  }

  persistProgress();
  renderAll();
}

function renderMenuBar() {
  const s = game.getState();
  renderMenu(
    menuEl,
    {
      margieDiscovered: progress.margieDiscovered,
      mode: s.config.mode,
      stageId: s.stage ? s.stage.id : progress.currentStageId,
      worldId: s.config.worldId,
      completedStages: progress.completedStages,
      lang: progress.lang
    },
    prefs,
    {
      onSelectStage: (stageId) => {
        input.clearHeld();
        prevStatus = null;
        showConceptCard = false;
        earlyFailures = 0;
        game.setStage(stageId);
        progress.chatHistory.push({
          type: 'stage_boundary',
          content: `— ${stageId} —`
        });
        persistProgress();
        renderAll();
      },
      onOpenFreePlay: () => {
        input.clearHeld();
        prevStatus = null;
        game.setMode('free_play', { worldId: game.getState().config.worldId });
        renderAll();
      },
      onOpenFreeLab: () => {
        input.clearHeld();
        prevStatus = null;
        progress.margieDiscovered = true;
        game.setMode('free_lab', { worldId: game.getState().config.worldId });
        persistProgress();
        renderAll();
      },
      onSelectWorld: (worldId) => {
        input.clearHeld();
        prevStatus = null;
        game.reset({ worldId });
        renderAll();
      },
      onToggleMute: () => {
        prefs.muted = !prefs.muted;
        audio.setMuted(prefs.muted);
        savePreferences(prefs);
        renderMenuBar();
      },
      onVolumeChange: (v) => {
        prefs.volume = v;
        audio.setVolume(v);
        savePreferences(prefs);
      },
      onToggleReducedMotion: () => {
        prefs.reducedMotion = !prefs.reducedMotion;
        savePreferences(prefs);
        renderMenuBar();
      },
      onResetAllProgress: () => {
        progress = resetCampaignProgress();
        earlyFailures = 0;
        showConceptCard = false;
        prevStatus = null;
        game.setStage('L01');
        renderAll();
      }
    }
  );
}

function syncUI() {
  const s = game.getState();
  renderHud(hudEl, s, progress.lang);
  if (s.status !== prevStatus) {
    prevStatus = s.status;
    const stageIdx = s.stage ? CAMPAIGN_STAGES.findIndex((st) => st.id === s.stage.id) : -1;
    const isLastStage = stageIdx === CAMPAIGN_STAGES.length - 1;

    renderOverlay(
      overlayEl,
      s,
      {
        lang: progress.lang,
        margieDiscovered: progress.margieDiscovered,
        earlyFailures,
        isLastStage
      },
      {
        onStart: () => {
          game.start();
          syncUI();
        },
        onResume: () => {
          game.resume();
          syncUI();
        },
        onRestart: () => {
          input.clearHeld();
          prevStatus = null;
          game.reset();
          game.start();
          syncUI();
        },
        onRevealMargie: () => {
          progress.margieDiscovered = true;
          margieCollapsed = false;
          persistProgress();
          renderAll();
        },
        onNextStage: () => {
          const next = CAMPAIGN_STAGES[stageIdx + 1];
          if (next) {
            input.clearHeld();
            prevStatus = null;
            showConceptCard = false;
            game.setStage(next.id);
            progress.chatHistory.push({ type: 'stage_boundary', content: `— ${next.id}: ${next.title} —` });
            persistProgress();
            renderAll();
          }
        },
        onOpenFreeLab: () => {
          input.clearHeld();
          prevStatus = null;
          progress.margieDiscovered = true;
          game.setMode('free_lab', { worldId: 'desert' });
          persistProgress();
          renderAll();
        }
      }
    );
  }
}

function renderAll() {
  renderMenuBar();
  syncUI();
  syncWorkspaceLayout();
}

game.subscribe((ev) => {
  if (ev.type === 'jump') audio.playJump();
  else if (ev.type === 'shoot') audio.playShoot();
  else if (ev.type === 'pickup') audio.playPickup(ev.itemType);
  else if (ev.type === 'hit' || ev.type === 'shield_break') audio.playHit();
  else if (ev.type === 'enemy_kill') audio.playKill();
  else if (ev.type === 'stage_complete') {
    audio.playComplete();
    const s = game.getState();
    if (s.stage && !progress.completedStages.includes(s.stage.id)) {
      progress.completedStages.push(s.stage.id);
      persistProgress();
      renderMenuBar();
    }
  } else if (ev.type === 'physical_gate_hit') {
    audio.playHit();
    if (!progress.margieDiscovered) {
      progress.margieDiscovered = true;
      margieCollapsed = false;
      persistProgress();
      renderMenuBar();
      syncWorkspaceLayout();
    }
  } else if (ev.type === 'game_over') {
    audio.playGameOver();
    if (ev.reason !== 'physical_gate') {
      earlyFailures += 1;
    }
  }
});

const input = createInputController({
  onStartOrJump: () => {
    const s = game.getState();
    if (s.status === 'ready') {
      game.start();
      syncUI();
    } else if (s.status === 'game_over' || s.status === 'stage_complete') {
      input.clearHeld();
      prevStatus = null;
      game.reset();
      game.start();
      syncUI();
    }
  },
  onPauseToggle: () => {
    const s = game.getState();
    if (s.status === 'running') {
      game.pause('escape');
      syncUI();
    } else if (s.status === 'paused') {
      game.resume();
      syncUI();
    }
  },
  onRestart: () => {
    input.clearHeld();
    prevStatus = null;
    game.reset();
    game.start();
    syncUI();
  },
  onBlurPause: () => {
    const s = game.getState();
    if (s.status === 'running') {
      game.pause('blur');
      syncUI();
    }
  }
});

// Check server AI availability on startup without sending any model prompt
fetch('/api/health')
  .then((r) => r.json())
  .then((data) => {
    aiAvailable = Boolean(data.aiConfigured);
    syncWorkspaceLayout();
  })
  .catch(() => {
    aiAvailable = false;
    syncWorkspaceLayout();
  });

let lastTime = performance.now();
let accumulator = 0;

function frame(now) {
  const rawDt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  const current = game.getState();
  if (current.status === 'running') {
    accumulator += rawDt;
    let steps = 0;
    while (accumulator >= FIXED_DT && steps < 6) {
      const inp = input.sample();
      game.step(inp);
      accumulator -= FIXED_DT;
      steps += 1;
      if (game.getState().status !== 'running') {
        accumulator = 0;
        break;
      }
    }
    syncUI();
  } else {
    accumulator = 0;
  }

  renderer.render(game.getState(), prefs);
  requestAnimationFrame(frame);
}

renderAll();
requestAnimationFrame(frame);
