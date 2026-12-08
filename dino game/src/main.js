import { createGame, FIXED_DT } from './engine/game.js';
import { createInputController } from './engine/input.js';
import { createAudioEngine } from './engine/audio.js';
import { createRenderer } from './engine/renderer.js';
import { loadPreferences, savePreferences } from './systems/score.js';
import { renderHud } from './ui/hud.js';
import { renderMenu } from './ui/menu.js';
import { renderOverlay } from './ui/overlay.js';

const canvas = document.getElementById('game-canvas');
const hudEl = document.getElementById('hud');
const menuEl = document.getElementById('menu');
const overlayEl = document.getElementById('overlay');

let prefs = loadPreferences();
const audio = createAudioEngine({ muted: prefs.muted, volume: prefs.volume });
const renderer = createRenderer(canvas);

const uiState = {
  mode: 'endless',
  profile: 'classic',
  worldId: 'desert',
  missionId: 'mission-00',
  seed: 'margie-01'
};

const game = createGame({
  mode: uiState.mode,
  profile: uiState.profile,
  worldId: uiState.worldId,
  seed: uiState.seed
});

let prevStatus = null;

function syncUI() {
  const s = game.getState();
  renderHud(hudEl, s);
  if (s.status !== prevStatus) {
    prevStatus = s.status;
    renderOverlay(overlayEl, s, {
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
        game.reset();
        game.start();
        syncUI();
      },
      onExitToClassic: () => {
        uiState.mode = 'endless';
        uiState.profile = 'classic';
        applyConfig();
      }
    });
  }
}

function applyConfig() {
  input.clearHeld();
  prevStatus = null;
  game.reset({
    mode: uiState.mode,
    profile: uiState.profile,
    worldId: uiState.worldId,
    missionId: uiState.missionId,
    seed: uiState.seed
  });
  renderMenuBar();
  syncUI();
}

function renderMenuBar() {
  renderMenu(menuEl, uiState, prefs, {
    onSelectMode: ({ mode, profile }) => {
      uiState.mode = mode;
      if (profile) uiState.profile = profile;
      applyConfig();
    },
    onSelectWorld: (worldId) => {
      uiState.worldId = worldId;
      applyConfig();
    },
    onSelectMission: (missionId) => {
      uiState.mode = 'mission';
      uiState.missionId = missionId;
      applyConfig();
    },
    onSandboxUpdate: ({ profile, seed }) => {
      uiState.profile = profile;
      uiState.seed = seed;
      applyConfig();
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
    }
  });
}

// Subscribe to simulation events for synthesized sound feedback
game.subscribe((ev) => {
  if (ev.type === 'jump') audio.playJump();
  else if (ev.type === 'shoot') audio.playShoot();
  else if (ev.type === 'pickup') audio.playPickup(ev.itemType);
  else if (ev.type === 'hit' || ev.type === 'shield_break') audio.playHit();
  else if (ev.type === 'enemy_kill') audio.playKill();
  else if (ev.type === 'mission_complete') audio.playComplete();
  else if (ev.type === 'game_over') audio.playGameOver();
});

const input = createInputController({
  focusElement: canvas,
  onStartOrJump: () => {
    const s = game.getState();
    if (s.status === 'ready') {
      game.start();
      syncUI();
    } else if (s.status === 'game_over' || s.status === 'mission_complete') {
      input.clearHeld();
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

// Single fixed-timestep requestAnimationFrame loop (bounded catch-up on long frames)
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

renderMenuBar();
syncUI();
requestAnimationFrame(frame);
