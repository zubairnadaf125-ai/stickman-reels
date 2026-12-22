import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyse, build, resume, landing, verdict, nudge, fromDrag, dragWindow, fireButton, toHundred, TUNINGS, SLIDERS, HEAD, LIGHT_DRAG, FRESH } from '../web/js/engine.js';

const phones = JSON.parse(readFileSync(new URL('../web/data/phones.json', import.meta.url)));
const get = n => { const p = phones.find(p => p.n === n); assert.ok(p, n); return p; };
const set = (n, t = 'light', off = 0) => build(analyse(get(n)), t, off);

test('every phone, every tuning: whole numbers from 1 to 200, scopes go down', () => {
  for (const p of phones) {
    const a = analyse(p);
    assert.ok(a.response >= 0 && a.response <= 100 && a.factors.length === 6, p.n);
    for (const x of a.factors) assert.ok(Number.isFinite(x.points) && !/undefined|NaN|null/.test(x.value + x.why), p.n + JSON.stringify(x));
    for (const t of TUNINGS) for (const off of [-40, 0, 30]) {
      const s = build(a, t.id, off);
      for (const { id } of SLIDERS) assert.ok(Number.isInteger(s[id]) && s[id] >= 1 && s[id] <= 200, `${p.n} ${t.id} ${id} ${s[id]}`);
      assert.ok(s.general > s.red && s.red > s.x2 && s.x2 > s.x4 && s.x4 > s.sniper, `${p.n} ${t.id} ${JSON.stringify(s)}`);
    }
  }
});
test('a light drag ends on the head, never above it, for every phone and tuning', () => {
  for (const p of phones) { const a = analyse(p); for (const t of TUNINGS) { const y = landing(a, build(a, t.id)); assert.equal(verdict(y), 'head', `${p.n} ${t.id} ${y}`); assert.ok(y < 1.12, `${p.n} ${t.id} ${y}`); } }
});
test('slow phones get more, fast phones get less', () => {
  const slow = set('Redmi 9A').general, mid = set('Redmi Note 13 5G').general, fast = set('Galaxy S24 Ultra').general;
  assert.ok(slow > mid && mid > fast, `${slow} ${mid} ${fast}`);
  assert.ok(slow >= 194, slow); assert.ok(mid >= 178 && mid <= 188, mid); assert.ok(fast >= 168 && fast <= 178, fast);
});
test('each fact pushes the right way', () => {
  const p = { n: 'x', b: 'x', s: 6.6, r: '1080x2400', p: 399, h: 90, v: 380, m: [6] };
  const g = q => analyse({ ...p, ...q }).base.general;
  assert.ok(Math.abs(g({}) - 184) < 1, g({}));
  assert.ok(g({ s: 6.9 }) > g({})); assert.ok(g({ s: 6.1 }) < g({})); assert.ok(g({ p: 269 }) > g({})); assert.ok(g({ h: 60 }) > g({})); assert.ok(g({ h: 144 }) < g({})); assert.ok(g({ v: 90 }) > g({})); assert.ok(g({ v: 2500 }) < g({})); assert.ok(g({ m: [2] }) > g({}));
});
test('what is measured on the phone beats the list', () => {
  const p = get('Redmi Note 13 5G');
  assert.ok(analyse(p, { live: { hz: 60 } }).base.general > analyse(p).base.general);
  assert.ok(analyse(p, { live: { saver: true } }).factors.some(f => f.id === 'saver'));
  assert.equal(analyse(p, { live: { touch: 360 } }).touch, 360);
});
test('a published touch rate is used as it is, a missing one is marked as an estimate', () => {
  const touch = (p, o) => analyse(p, o).factors.find(f => f.id === 'touch'), a = get('POCO X8 Pro 5G'), b = get('Galaxy S26');
  assert.ok(a.tr > 0 && !b.tr); assert.equal(touch(a).value, a.tr + ' Hz'); assert.equal(touch(a).guess, false); assert.equal(touch(b).guess, true);
  assert.equal(touch(a, { live: { touch: 180 } }).value, '180 Hz');
  for (const p of phones) assert.ok(!p.tr || (p.tr >= 60 && p.tr <= 1000), p.n + ' ' + p.tr);
});
test('each refresh gives a different set', () => {
  for (const n of ['Redmi 9A', 'Galaxy S24 Ultra', 'vivo Y21', 'iPhone 13']) { const s = TUNINGS.map(t => JSON.stringify(set(n, t.id))); assert.equal(new Set(s).size, TUNINGS.length, n); }
});
test('Head Lock is safer than Light Drag', () => { const a = analyse(get('POCO X3 Pro')); assert.ok(landing(a, build(a, 'lock')) < landing(a, build(a, 'light'))); });
test('fine tuning', () => {
  let s = nudge(FRESH, 'over'); assert.equal(s.off, -6); s = nudge(s, 'over'); assert.equal(s.off, -12); s = nudge(s, 'under'); assert.equal(s.off, -9); s = nudge(s, 'over'); assert.equal(s.off, -11); s = nudge(s, 'under'); assert.equal(s.off, -9);
  assert.ok(nudge(s, 'ok').ok);
  for (let i = 0; i < 50; i++) s = nudge(s, 'over'); assert.equal(s.off, -40);
  const a = analyse(get('vivo Y21')); assert.ok(build(a, 'light', -6).red < build(a, 'light').red);
});
test('drag test: long drags lower the numbers, short drags raise them', () => {
  assert.ok(fromDrag(FRESH, [15, 16, 17]).off < 0); assert.ok(fromDrag(FRESH, [6, 7, 6]).off > 0); assert.equal(fromDrag(FRESH, [10, 10, 10]).off, 0);
  assert.ok(fromDrag(FRESH, [400, 500, 600]).off >= -14); assert.ok(fromDrag(FRESH, [0.1, 0.1, 0.1]).off <= 12);
});
test('a saved set keeps its own numbers and is tuned on from them', () => {
  const a = analyse(get('Redmi Note 12')), now = build(a, 'light', 0), old = { off: 0, set: Object.fromEntries(Object.entries(now).map(([k, v]) => [k, v - 3])) };
  assert.deepEqual(resume(a, 'light', 0, old), old.set);
  const s = resume(a, 'light', -6, old), t = build(a, 'light', -6); for (const { id } of SLIDERS) assert.equal(s[id], t[id] - 3);
  for (const off of [-40, 30]) for (const v of Object.values(resume(a, 'light', off, old))) assert.ok(Number.isInteger(v) && v >= 1 && v <= 200);
});
test('drag window sits around 10 mm', () => { const a = analyse(get('realme C55')), w = dragWindow(a, build(a, 'light')); assert.ok(w.from < LIGHT_DRAG && w.to > LIGHT_DRAG && Math.abs(w.best - LIGHT_DRAG) < 0.4, JSON.stringify(w)); });
test('small things', () => { assert.equal(toHundred(184), 92); assert.ok(HEAD.low < 1 && HEAD.high > 1); for (const p of phones) { const b = fireButton(analyse(p)); assert.ok(b >= 42 && b <= 58); } });
