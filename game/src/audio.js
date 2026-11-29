// Soft sound for Lullock, synthesized live with WebAudio: a low
// pad that hums while the player turns the wheel, and a single
// bell-like chime each time a star settles. Everything is quiet
// by design, and it all fades as the scene dims. No audio files.

const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function makeAudio() {
  return {
    ctx: null,
    master: null,
    padGain: null,
    started: false,
    quiet: 0,
  };
}

// Must be called from a user gesture (the Begin button).
export function ensureAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === "suspended") audio.ctx.resume();
    return true;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    audio.ctx = ctx;
    audio.master = master;
    startPad(audio);
    audio.started = true;
    return true;
  } catch {
    return false;
  }
}

function startPad(audio) {
  const { ctx } = audio;
  const padGain = ctx.createGain();
  padGain.gain.value = 0.05;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 520;
  filter.connect(padGain);
  padGain.connect(audio.master);
  audio.padGain = padGain;
  // Two low sines a fifth apart, barely moving.
  for (const [freq, detune] of [[110, -4], [164.81, 3], [220, 0]]) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.detune.value = detune;
    osc.connect(filter);
    osc.start();
  }
  // A slow swell on the filter, one breath every ~24 seconds.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 1 / 24;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 140;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();
}

// quiet 0 (full) -> 1 (almost silent): the pad fades with the dim.
export function setQuiet(audio, quiet) {
  if (!audio.ctx || !audio.padGain) return;
  audio.quiet = quiet;
  audio.padGain.gain.setTargetAtTime(
    0.05 * (1 - quiet * 0.85),
    audio.ctx.currentTime,
    1.5,
  );
}

export function chime(audio, step) {
  if (!audio.ctx || !audio.master) return;
  const freq = CHIME_NOTES[step % CHIME_NOTES.length];
  const t = audio.ctx.currentTime;
  const gain = audio.ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.09, t + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
  gain.connect(audio.master);
  const osc = audio.ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.value = freq;
  osc.connect(gain);
  osc.start(t);
  osc.stop(t + 3.4);
  const osc2 = audio.ctx.createOscillator();
  osc2.type = "triangle";
  osc2.frequency.value = freq * 2;
  const gain2 = audio.ctx.createGain();
  gain2.gain.setValueAtTime(0.0001, t);
  gain2.gain.exponentialRampToValueAtTime(0.02, t + 0.02);
  gain2.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
  gain2.connect(audio.master);
  osc2.connect(gain2);
  osc2.start(t);
  osc2.stop(t + 1.6);
}
