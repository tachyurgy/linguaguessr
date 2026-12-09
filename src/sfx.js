// sfx.js — WebAudio-synthesised sound effects. No files, no network: every
// sound is built from oscillators and a noise buffer at the moment it plays.
// The mute switch is remembered in localStorage (hb.muted) and only silences
// these effects, never the voice clips.
const KEY = "hb.muted";
let ctx = null;
let muted = (() => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } })();
const subs = new Set();

export const isMuted = () => muted;
export function setMuted(v) {
  muted = !!v;
  try { localStorage.setItem(KEY, muted ? "1" : "0"); } catch {}
  subs.forEach((f) => f(muted));
}
export function onMute(f) { subs.add(f); return () => subs.delete(f); }

// Call inside a user gesture (a tap) so iOS lets the context start.
export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
  } catch {}
  return ctx;
}

function out(gain = 0.18) {
  const g = ctx.createGain();
  g.gain.value = gain;
  g.connect(ctx.destination);
  return g;
}
function tone(freq, t0, dur, { type = "sine", gain = 0.16, to = null, attack = 0.008 } = {}) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(out(1));
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}
function noise(t0, dur, { from = 400, to = 4000, gain = 0.12, q = 1.2 } = {}) {
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t0);
  f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(out(1));
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

function play(fn) {
  if (muted) return;
  const c = unlock();
  if (!c) return;
  try { fn(c.currentTime + 0.01); } catch {}
}

export const sfx = {
  // Bright rising major arpeggio with a sparkle on top.
  correct: () => play((t) => {
    [523.25, 659.25, 783.99].forEach((f, i) => tone(f, t + i * 0.07, 0.32, { type: "triangle", gain: 0.17 }));
    tone(1567.98, t + 0.21, 0.4, { type: "sine", gain: 0.07 });
  }),
  // Two soft descending buzzes: "nope", not a punishment.
  wrong: () => play((t) => {
    tone(220, t, 0.18, { type: "sawtooth", gain: 0.06, to: 180 });
    tone(165, t + 0.16, 0.3, { type: "sawtooth", gain: 0.06, to: 120 });
  }),
  // Filtered-noise sweep for the reveal card sliding in.
  swoosh: () => play((t) => noise(t, 0.38, { from: 300, to: 3600, gain: 0.09 })),
  // Streak fanfare: a quick brass-ish run ending on a held chord.
  fanfare: () => play((t) => {
    [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, t + i * 0.09, 0.22, { type: "square", gain: 0.05 }));
    [523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(f, t + 0.38, 0.75, { type: "triangle", gain: 0.08 }));
  }),
  // Tiny tick for the first tap so the page answers instantly.
  tap: () => play((t) => tone(880, t, 0.08, { type: "sine", gain: 0.08, to: 1320 })),
};
