/**
 * Keyboard input controller with blur-safe key clearing, textarea isolation,
 * and focus-aware scroll prevention.
 *
 * Bindings:
 * - Space / ArrowUp: Jump (edge + hold for jetpack)
 * - ArrowDown / KeyS: Duck on ground / Fast-fall in air
 * - ShiftLeft / ShiftRight: Dash (when dashEnabled)
 * - KeyX: Attack (when combatEnabled)
 * - Escape: Pause / Resume (when not typing in chat input)
 * - KeyR: Restart
 */

export function createInputController({
  target = window,
  onStartOrJump = () => {},
  onPauseToggle = () => {},
  onRestart = () => {},
  onBlurPause = () => {}
} = {}) {
  const held = new Set();
  let jumpEdge = false;
  let dashEdge = false;
  let attackQueued = false;

  function isTypingInFormField() {
    const active = document.activeElement;
    if (!active) return false;
    const tag = active.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active.isContentEditable;
  }

  function handleKeyDown(e) {
    if (isTypingInFormField()) {
      // Never hijack typing inside Margie chat or seed inputs
      return;
    }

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
      jumpEdge = true;
      onStartOrJump();
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      dashEdge = true;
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
    jumpEdge = false;
    dashEdge = false;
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
      const dash = dashEdge;
      const jEdge = jumpEdge;
      const attack = attackQueued;
      jumpEdge = false;
      dashEdge = false;
      attackQueued = false;
      return { jump, jumpEdge: jEdge, duck, dash, attack };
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
