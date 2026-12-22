// Headshot sensitivity engine.
// Pure functions without DOM, so the app and the node tests run the same file.
//
// Idea: a light drag of about 10 mm should carry the aim from chest to head and no further.
// How far the aim moves for those 10 mm depends on the phone, so every fact about the phone adds or removes
// points from the numbers that work on an average phone (6.6 inch, 1080x2400, 90 Hz, mid-range chip).
// Screen DPI is never part of the result: the phone stays on its default.

export const MAX = 200;                       // Free Fire sliders go from 0 to 200
export const LIGHT_DRAG = 10;                 // mm
export const BASE = { general: 184, red: 176, x2: 162, x4: 144, sniper: 90, free: 124 };

export const SLIDERS = [
  { id: 'general', name: 'General', use: 'Bina scope' },
  { id: 'red', name: 'Red Dot', use: 'Drag shot' },
  { id: 'x2', name: '2x Scope', use: 'Medium' },
  { id: 'x4', name: '4x Scope', use: 'Long range' },
  { id: 'sniper', name: 'Sniper Scope', use: 'AWM, M82B' },
  { id: 'free', name: 'Free Look', use: 'Sirf dekhna' },
];

// Every refresh moves to the next one. Numbers are percent of the phone's own base.
export const TUNINGS = [
  { id: 'light', name: 'Light Drag', what: 'Halka sa drag, seedha head.', best: 'MP40, UMP, SCAR, AK', d: {} },
  { id: 'lock', name: 'Head Lock', what: 'Aim head par ruk jaati hai, upar nahi jaati.', best: 'M4A1, Groza, XM8', d: { general: -2.2, red: -4.2, x2: -3, x4: -2.4, sniper: -2 } },
  { id: 'tap', name: 'One Tap', what: 'Ek goli, ek headshot.', best: 'Desert Eagle, M1887, Woodpecker', d: { general: 1.6, red: 1.4, x2: -1, x4: -1, sniper: 4 } },
  { id: 'spray', name: 'Spray Head', what: 'Lagataar firing me bhi aim head par.', best: 'MP40, Thompson, AK', d: { general: -1.4, red: 1.9, x2: 1.8, x4: 1, sniper: 0 } },
  { id: 'long', name: 'Long Range', what: 'Door ke dushman, chhota head.', best: 'SVD, AC80, Woodpecker', d: { general: -1, red: -1.6, x2: 2.6, x4: 4.2, sniper: 6 } },
];

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const log2 = x => Math.log(x) / Math.LN2;
const signed = n => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n);
export { signed };

/** 0 to 100 on a log scale: a very slow phone (25) is 0, the fastest of 2026 (4000) is 100. */
export function chipScore(v) {
  return Math.round(clamp(100 * Math.log((v || 180) / 25) / Math.log(4000 / 25), 4, 100));
}

const GAMING = /ROG|REDMAGIC|Red Magic|Black Shark|Legion/i;

/** Makers rarely publish the touch sampling rate, so it is estimated from the screen unless it is known (tr) or was measured. */
export function touchRate(p) {
  if (p.tr) return p.tr;
  const h = p.h || 60;
  if (GAMING.test(p.n || '')) return h >= 120 ? 720 : 240;
  if (p.b === 'Apple') return h >= 120 ? 240 : 120;
  if (h >= 165) return 480;
  if (h >= 144) return 300;
  if (h >= 120) return 240;
  if (h >= 90) return 180;
  return 120;
}

/** Millimetres of the lit screen, long side first. */
export function screenSize(p) {
  const [a, b] = (p.r || '1080x2400').split('x').map(Number);
  const mm = (p.s || 6.6) * 25.4 / Math.hypot(a, b);
  return { long: Math.max(a, b) * mm, short: Math.min(a, b) * mm, px: Math.max(a, b), py: Math.min(a, b) };
}

export const pickRam = p => p.m && p.m.length ? p.m[Math.floor((p.m.length - 1) / 2)] : null;

/**
 * Looks at everything about the phone that changes how the aim moves.
 * live = what was measured on the phone in hand: { hz, touch, ram, saver, hot }
 */
export function analyse(p, { ram = null, live = null } = {}) {
  const L = live || {};
  const size = clamp(p.s || 6.6, 4, 12);
  const scr = screenSize(p);
  const ppi = p.p || Math.round(Math.hypot(scr.px, scr.py) / size);
  const hz = clamp(L.hz || p.h || 60, 30, 240);
  const touch = clamp(L.touch || touchRate({ ...p, h: L.hz || p.h }), 60, 1000);
  const chip = chipScore(p.v);
  const gb = L.ram || ram || pickRam(p) || 4;

  const f = [];
  const add = (id, label, value, points, why, guess) =>
    f.push({ id, label, value, points: Math.round(points * 10) / 10, why, guess: !!guess });

  const pxmm = ppi / 25.4;
  add('size', 'Screen size', `${size.toFixed(size % 1 && (size * 10) % 1 ? 2 : 1)} inch`,
    clamp((size - 6.6) * 23, -8, 9),
    size > 6.66 ? 'Badi screen par halka drag kam ghoomta hai' : size < 6.5 ? 'Chhoti screen par aim jaldi ghoomti hai' : 'Normal size');
  add('ppi', 'Pixel density', `${ppi} ppi`,
    clamp(-6 * Math.log(ppi / 399) / Math.log(399 / 269), -4, 8),
    `Ungli 1 mm chale to ${pxmm.toFixed(1)} pixel`, p.rq);
  add('hz', 'Refresh rate', `${Math.round(hz)} Hz`,
    clamp(-5.2 * log2(hz / 90), -5, 6),
    `Har ${(1000 / hz).toFixed(1)} ms me nayi tasveer`, !L.hz && p.hq);
  add('touch', 'Touch response', `${Math.round(touch)} Hz`,
    clamp(-3.2 * log2(touch / 180), -5, 5),
    `Ungli har ${(1000 / touch).toFixed(1)} ms me padhi jaati hai`, !L.touch && !p.tr);
  add('chip', 'Chip speed', `${chip}/100`,
    -0.16 * (chip - 55),
    chip < 38 ? 'Fight me frame girte hain, aim bhaari lagti hai' : chip > 78 ? 'Frame nahi girte, aim tez chalti hai' : 'Game theek chalta hai');
  add('ram', 'RAM', `${gb} GB`,
    gb <= 2 ? 2.5 : gb <= 3 ? 1.5 : gb <= 4 ? 0.6 : gb >= 12 ? -1 : gb >= 8 ? -0.5 : 0,
    gb <= 3 ? 'Baaki apps band karke khelo' : gb >= 8 ? 'Game ke liye bahut hai' : 'Game ke liye theek hai');
  if (L.saver) add('saver', 'Battery saver', 'On hai', 3, 'Isse phone dheema chalta hai, band kar do');
  if (L.hot) add('heat', 'Garmi', `${Math.round(L.hot)} \u00b0C`, 2, 'Phone garam hai, frame gir sakte hain');

  const total = f.reduce((s, x) => s + x.points, 0);
  // fast screen + fast touch + fast chip = the aim flies past the head sooner
  const quick = clamp(-(f[2].points + f[3].points + f[4].points) / 11, -1, 1);
  const response = Math.round(clamp(62 + quick * 34 - Math.max(0, total) * 0.4, 12, 98));
  const base = shape(BASE.general + total, quick);
  return { factors: f, total: Math.round(total * 10) / 10, quick, response, level: level(response), base, hz, touch, ppi, size, ram: gb, chip };
}

const level = r => r >= 84 ? 'Bahut tez' : r >= 66 ? 'Tez' : r >= 46 ? 'Normal' : 'Dheema';

/** The six sliders for a given General value. The quicker the phone, the lower Red Dot sits under General. */
function shape(general, quick) {
  const g = clamp(general, 150, MAX);
  return {
    general: g,
    red: g * (0.957 - 0.018 * quick),
    x2: g * (0.88 - 0.012 * quick),
    x4: g * (0.782 - 0.012 * quick),
    sniper: g * (0.49 - 0.01 * quick),
    free: 124 + (g - BASE.general) * 0.35,
  };
}

// How strongly the player's own correction moves each slider.
const SHARE = { general: 0.6, red: 1, x2: 0.85, x4: 0.7, sniper: 0.35, free: 0 };

/** Final whole numbers. off = the player's correction in points (from the buttons and from the drag test). */
export function build(an, tuning, off = 0) {
  const t = TUNINGS.find(x => x.id === tuning) || TUNINGS[0];
  const out = {};
  for (const { id } of SLIDERS)
    out[id] = Math.round(clamp(an.base[id] * (1 + (t.d[id] || 0) / 100) + off * SHARE[id], 1, MAX));
  // a stronger scope never gets a higher number than a weaker one
  out.red = Math.min(out.red, out.general - (out.general > 20 ? 2 : 0));
  out.x2 = Math.min(out.x2, out.red - 4);
  out.x4 = Math.min(out.x4, out.x2 - 4);
  for (const { id } of SLIDERS) out[id] = clamp(out[id], 1, MAX);
  return out;
}

/** A saved set opens with the numbers it was saved with and is tuned on from there, even if a newer app would start elsewhere. */
export function resume(an, tuning, off, old) {
  const now = build(an, tuning, off), then = build(an, tuning, old.off), out = {};
  for (const { id } of SLIDERS) out[id] = clamp(old.set[id] + now[id] - then[id], 1, MAX);
  return out;
}

/** Same numbers on the old 0 to 100 sliders. */
export const toHundred = v => Math.round(v / 2);

/** Smaller screens need a slightly bigger button to be the same size under the thumb. */
export const fireButton = an => Math.round(clamp(50 - (an.size - 6.6) * 9, 42, 58));

// ------------------------------------------------------------------ where the aim ends up

/** Heights on the target in the unit "chest to head centre = 1". */
export const HEAD = { low: 0.71, high: 1.29 };

/** Where the aim stops after a drag of so many mm with these numbers (0 = chest, 1 = middle of the head). */
export function landing(an, set, mm = LIGHT_DRAG, scope = 'red') {
  return mm / LIGHT_DRAG * (set[scope] / an.base[scope]) ** 1.15;
}

export const verdict = y => y > HEAD.high ? 'over' : y < HEAD.low ? 'under' : 'head';

/** Shortest and longest drag that still hits the head. */
export function dragWindow(an, set, scope = 'red') {
  const k = landing(an, set, 1, scope);
  return { from: HEAD.low / k, to: HEAD.high / k, best: 1 / k };
}

// ------------------------------------------------------------------ learning from the player

export const FRESH = { off: 0, step: 6, last: 0, taps: 0, ok: false, drag: null };

/** "Head ke upar gaya" / "Chest pe ruk gaya". Steps get smaller each time the direction flips. */
export function nudge(st, what) {
  const s = { ...FRESH, ...st };
  if (what === 'ok') return { ...s, ok: true };
  const dir = what === 'over' ? -1 : 1;
  if (s.last && s.last !== dir) s.step = Math.max(2, Math.round(s.step / 2));
  return { ...s, off: clamp(s.off + dir * s.step, -40, 30), last: dir, taps: s.taps + 1, ok: false };
}

/** The player's own light drag in mm gives the correction: long drags need lower numbers, short ones higher. */
export function fromDrag(st, drags) {
  const d = [...drags].sort((a, b) => a - b), mid = d[d.length >> 1];
  const k = Math.sqrt(LIGHT_DRAG / clamp(mid, 3, 40));
  return { ...FRESH, ...st, off: Math.round(clamp(BASE.red * (k - 1), -14, 12)), step: 4, last: 0, drag: Math.round(mid * 10) / 10, ok: false };
}
