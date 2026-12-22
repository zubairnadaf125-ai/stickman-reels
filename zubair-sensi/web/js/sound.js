// Short sounds made on the spot, no files: a letter landing, a shot, a ring when the head is hit.
import { store } from './store.js';
let ctx, noise;
const ready = () => {
  if (!sound.on) return null;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    return ctx.state === 'running' ? ctx : null;
  } catch { return null; }
};
const gain = (v, len, at = 0) => { const g = ctx.createGain(), t = ctx.currentTime + at; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); g.connect(ctx.destination); return g; };
const tone = (type, f0, f1, v, len, at = 0) => { const o = ctx.createOscillator(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); o.connect(gain(v, len, at)); o.start(t); o.stop(t + len); };
const hiss = (cut, v, len, kind = 'lowpass') => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = noise; f.type = kind; f.frequency.value = cut; s.connect(f); f.connect(gain(v, len)); s.start(0, Math.random() * 0.2, len); };

export const sound = {
  on: store.get('sound', true),
  toggle() { this.on = store.set('sound', !this.on); if (this.on) this.tick(); return this.on; },
  wake() { ready(); },
  thud(i = 0) { if (ready()) { tone('sine', 128 + i * 5, 42, 0.32, 0.2); hiss(700, 0.13, 0.09); } },
  shot() { if (ready()) { hiss(2600, 0.34, 0.2); tone('triangle', 170, 40, 0.3, 0.18); } },
  ring() { if (ready()) { tone('sine', 1720, 1690, 0.11, 0.5, 0.03); tone('sine', 2840, 2790, 0.05, 0.38, 0.03); } },
  tick() { if (ready()) tone('square', 660, 520, 0.035, 0.05); },
};
