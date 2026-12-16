// TWIN TIDES — tiny WebAudio blips. No assets, no URLs.
// The AudioContext is created lazily on the first call (which the game
// only makes from a user gesture), and every path is try/catch-wrapped
// so audio can never break gameplay.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
      return true;
    } catch (e) {
      ctx = null;
      return false;
    }
  }

  // One oscillator note with a soft attack/decay envelope.
  function tone(freq, startIn, dur, type, vol, slideTo) {
    const t0 = ctx.currentTime + startIn;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.6, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function play(fn) {
    if (muted) return;
    try {
      if (!ensure()) return;
      fn();
    } catch (e) {
      // Sound is decoration; swallow everything.
    }
  }

  return {
    // Found a lie: bright rising two-note chime.
    find() {
      play(() => {
        tone(880, 0, 0.14, 'sine', 0.55);
        tone(1318.5, 0.09, 0.22, 'sine', 0.6);
      });
    },
    // Wrong click: short low buzz.
    wrong() {
      play(() => {
        tone(150, 0, 0.2, 'sawtooth', 0.32, 105);
        tone(75, 0, 0.2, 'square', 0.18, 55);
      });
    },
    // Hint used: gentle sparkle.
    hint() {
      play(() => {
        tone(1568, 0, 0.16, 'triangle', 0.45);
        tone(2093, 0.08, 0.2, 'triangle', 0.4);
      });
    },
    // Harbour cleared: little harbour-bell arpeggio.
    win() {
      play(() => {
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        notes.forEach((f, i) => tone(f, i * 0.11, 0.34, 'triangle', 0.55));
        tone(261.63, 0, 0.7, 'sine', 0.3);
      });
    },
    // UI click: soft tick.
    click() {
      play(() => tone(660, 0, 0.07, 'triangle', 0.35));
    },
    setMuted(value) {
      muted = !!value;
      try {
        if (master) master.gain.value = muted ? 0 : 0.22;
      } catch (e) {
        // ignore
      }
    },
  };
}
