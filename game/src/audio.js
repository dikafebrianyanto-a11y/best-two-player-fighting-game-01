// Synthesized sound effects with the Web Audio API — no audio files, nothing to load. The
// context is created lazily on the first user gesture (browsers block audio before that), and
// every call is guarded so a missing AudioContext can never break the game.
export function createAudio() {
  let ctx = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      g.gain.setValueAtTime(gain, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Audio is decoration; never let it throw.
    }
  }

  function noise(dur, gain, lowpass) {
    const ac = ensure();
    if (!ac) return;
    try {
      const len = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const g = ac.createGain();
      g.gain.value = gain;
      src.connect(filter);
      filter.connect(g);
      g.connect(ac.destination);
      src.start();
    } catch {
      // Audio is decoration; never let it throw.
    }
  }

  const sounds = {
    hit() { noise(0.09, 0.5, 900); tone(160, 0.1, 'sine', 0.5, 60); },
    heavy() { noise(0.16, 0.7, 700); tone(110, 0.18, 'sine', 0.7, 45); },
    block() { tone(1200, 0.06, 'square', 0.16, 900); noise(0.05, 0.25, 4000); },
    jump() { tone(280, 0.12, 'sine', 0.18, 520); },
    special() { tone(300, 0.35, 'sawtooth', 0.22, 1400); noise(0.25, 0.2, 2400); },
    ko() { noise(0.5, 0.8, 500); tone(90, 0.5, 'sine', 0.8, 30); },
    win() { tone(523, 0.14, 'triangle', 0.3); setTimeout(() => tone(659, 0.14, 'triangle', 0.3), 130); setTimeout(() => tone(784, 0.3, 'triangle', 0.32), 260); },
  };

  return {
    unlock() { ensure(); },
    play(name) {
      if (sounds[name]) sounds[name]();
    },
  };
}
