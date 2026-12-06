// audio.js — every sound is synthesized with WebAudio; no audio files.
// One job: thrust rumble, scan ping, discovery chime, warning and docking clunk.

export function createAudio() {
  let ctx = null;
  let thrustNodes = null;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    const c = ensure(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.08, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur + 0.02);
  }
  function setThrust(on) {
    const c = ensure(); if (!c) return;
    if (on && !thrustNodes) {
      const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = "sawtooth"; o.frequency.value = 52;
      f.type = "lowpass"; f.frequency.value = 220;
      g.gain.value = 0.045;
      o.connect(f); f.connect(g); g.connect(c.destination);
      o.start();
      thrustNodes = { o, g };
    } else if (!on && thrustNodes) {
      thrustNodes.g.gain.setValueAtTime(0.0001, c.currentTime);
      thrustNodes.o.stop(c.currentTime + 0.08);
      thrustNodes = null;
    }
  }
  return {
    unlock() { ensure(); },
    setThrust,
    scan() { tone(880, 0.5, "sine", 0.07, 1320); },
    discovery() { tone(660, 0.22, "triangle", 0.09); setTimeout(() => tone(990, 0.34, "triangle", 0.09), 120); },
    fuel() { tone(220, 0.3, "square", 0.05, 330); },
    warning() { tone(196, 0.35, "square", 0.07, 147); },
    dock() { tone(140, 0.18, "square", 0.08, 90); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, "triangle", 0.09), i * 140)); },
    lose() { tone(330, 0.8, "sawtooth", 0.06, 110); },
  };
}
