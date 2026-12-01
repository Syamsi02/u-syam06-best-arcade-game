// Tiny WebAudio synth — no audio files, no network. Every effect is one
// oscillator envelope. Sound starts only after a user gesture, and M mutes.

export function makeAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c || c.state === 'suspended') return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
    collect(combo) {
      const base = 520 + Math.min(combo, 8) * 55;
      tone(base, 0.09, 'sine', 0.9, base * 1.6);
    },
    comet() {
      tone(880, 0.16, 'triangle', 0.9, 1760);
      tone(1320, 0.12, 'sine', 0.5, 1980);
    },
    powerup() {
      tone(392, 0.1, 'square', 0.4, 523);
      tone(523, 0.12, 'square', 0.4, 784);
    },
    hit() {
      tone(160, 0.28, 'sawtooth', 0.9, 55);
      tone(90, 0.22, 'square', 0.5, 40);
    },
    wave() {
      tone(523, 0.1, 'triangle', 0.7);
      tone(659, 0.1, 'triangle', 0.7);
      tone(784, 0.18, 'triangle', 0.7);
    },
    over() {
      tone(392, 0.22, 'triangle', 0.7, 370);
      tone(311, 0.22, 'triangle', 0.7, 294);
      tone(233, 0.5, 'triangle', 0.7, 196);
    },
    click() { tone(700, 0.05, 'sine', 0.5); },
  };
}
