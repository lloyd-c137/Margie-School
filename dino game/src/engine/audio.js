/**
 * Original 8-bit Web Audio API sound synthesizer.
 * Zero external audio assets required; handles headless/blocked AudioContext gracefully.
 */
export function createAudioEngine({ muted = false, volume = 0.6 } = {}) {
  let ctx = null;
  let isMuted = Boolean(muted);
  let gainLevel = Math.max(0, Math.min(1, Number(volume) || 0.6));

  function ensureContext() {
    if (isMuted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone({ freq = 440, endFreq = null, duration = 0.08, type = 'square', gain = 0.16, delay = 0 }) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    const peak = Math.max(0.001, gain * gainLevel);
    g.gain.setValueAtTime(peak, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  return {
    setMuted(m) {
      isMuted = Boolean(m);
    },
    setVolume(v) {
      gainLevel = Math.max(0, Math.min(1, Number(v) || 0));
    },
    getSettings() {
      return { muted: isMuted, volume: gainLevel };
    },
    playJump() {
      playTone({ freq: 280, endFreq: 560, duration: 0.09, type: 'square', gain: 0.12 });
    },
    playShoot() {
      playTone({ freq: 720, endFreq: 240, duration: 0.08, type: 'sawtooth', gain: 0.1 });
    },
    playPickup(type) {
      if (type === 'coin') {
        playTone({ freq: 880, endFreq: 1320, duration: 0.09, type: 'square', gain: 0.12 });
      } else {
        playTone({ freq: 520, endFreq: 780, duration: 0.1, type: 'triangle', gain: 0.16 });
        playTone({ freq: 780, endFreq: 1040, duration: 0.12, type: 'triangle', gain: 0.16, delay: 0.07 });
      }
    },
    playHit() {
      playTone({ freq: 190, endFreq: 65, duration: 0.16, type: 'sawtooth', gain: 0.2 });
    },
    playKill() {
      playTone({ freq: 420, endFreq: 860, duration: 0.11, type: 'square', gain: 0.14 });
    },
    playComplete() {
      playTone({ freq: 523, duration: 0.09, type: 'square', gain: 0.14, delay: 0 });
      playTone({ freq: 659, duration: 0.09, type: 'square', gain: 0.14, delay: 0.09 });
      playTone({ freq: 784, duration: 0.18, type: 'square', gain: 0.16, delay: 0.18 });
    },
    playGameOver() {
      playTone({ freq: 300, endFreq: 110, duration: 0.25, type: 'sawtooth', gain: 0.18 });
    }
  };
}
