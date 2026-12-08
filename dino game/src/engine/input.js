/**
 * Keyboard input controller with blur-safe key clearing and focus-aware scroll prevention.
 * Bindings:
 * - Space / ArrowUp: Jump (or start/retry when on ready/game_over)
 * - ArrowDown / KeyS: Duck on ground / Fast-fall in air
 * - KeyX: Attack (when weapon enabled)
 * - Escape: Pause / Resume
 * - KeyR: Restart
 */

export function createInputController({
  target = window,
  focusElement = null,
  onStartOrJump = () => {},
  onPauseToggle = () => {},
  onRestart = () => {},
  onBlurPause = () => {}
} = {}) {
  const held = new Set();
  let attackQueued = false;

  function isGameFocused() {
    if (!focusElement) return true;
    const active = document.activeElement;
    if (!active || active === document.body) return true;
    if (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT') {
      return false;
    }
    return true;
  }

  function handleKeyDown(e) {
    if (!isGameFocused()) return;

    const code = e.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown') {
      e.preventDefault();
    }

    if (e.repeat) {
      held.add(code);
      return;
    }

    held.add(code);

    if (code === 'Space' || code === 'ArrowUp') {
      onStartOrJump();
    } else if (code === 'KeyX') {
      attackQueued = true;
    } else if (code === 'Escape') {
      onPauseToggle();
    } else if (code === 'KeyR') {
      onRestart();
    }
  }

  function handleKeyUp(e) {
    held.delete(e.code);
  }

  function clearHeld() {
    held.clear();
    attackQueued = false;
  }

  function handleBlur() {
    clearHeld();
    onBlurPause();
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      clearHeld();
      onBlurPause();
    }
  }

  target.addEventListener('keydown', handleKeyDown);
  target.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);
  document.addEventListener('visibilitychange', handleVisibilityChange);

  return {
    sample() {
      const jump = held.has('Space') || held.has('ArrowUp');
      const duck = held.has('ArrowDown') || held.has('KeyS');
      const attack = attackQueued;
      attackQueued = false;
      return { jump, duck, attack };
    },
    clearHeld,
    destroy() {
      target.removeEventListener('keydown', handleKeyDown);
      target.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
  };
}
