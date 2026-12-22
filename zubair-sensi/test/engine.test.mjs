import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyse, build, landing, verdict, dragWindow, fireButton, toHundred, TUNINGS, SLIDERS, HEAD, LIGHT_DRAG } from '../web/js/engine.js';

const phones = JSON.parse(readFileSync(new URL('../web/data/phones.json', import.meta.url)));
const get = n => { const p = phones.find(p => p.n === n); assert.ok(p, n); return p; };
const set = (n, t = 'head') => build(analyse(get(n)), t);

test('every phone, every tuning: whole numbers from 1 to 200, scopes go down', () => {
  for (const p of phones) {
    const a = analyse(p);
    assert.ok(a.response >= 0 && a.response <= 100 && a.factors.length === 6, p.n);
    for (const x of a.factors) assert.ok(Number.isFinite(x.points) && !/undefined|NaN|null/.test(x.value + x.why), p.n + JSON.stringify(x));
    for (const t of TUNINGS) {
      const s = build(a, t.id);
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
test('a published touch rate is used as it is, a missing one is marked as an estimate', () => {
  const touch = (p, o) => analyse(p, o).factors.find(f => f.id === 'touch'), a = get('POCO X8 Pro 5G'), b = get('Galaxy S26');
  assert.ok(a.tr > 0 && !b.tr); assert.equal(touch(a).value, a.tr + ' Hz'); assert.equal(touch(a).guess, false); assert.equal(touch(b).guess, true);
  for (const p of phones) assert.ok(!p.tr || (p.tr >= 60 && p.tr <= 1000), p.n + ' ' + p.tr);
});
test('same phone, same numbers: live readings and refreshing change nothing', () => {
  for (const p of phones) for (const t of TUNINGS) {
    const first = build(analyse(p), t.id);
    for (let i = 0; i < 3; i++) assert.deepEqual(build(analyse(p, { live: { hz: 60 + i * 30, touch: 300, saver: true, hot: 45 } }), t.id), first, p.n);
  }
});
test('two kinds of set: long range is higher on the scopes', () => {
  assert.deepEqual(TUNINGS.map(t => t.name), ['Only Headshot', 'Long Range Headshot']);
  for (const p of phones) { const a = analyse(p), n = build(a, 'head'), l = build(a, 'long'); assert.ok(l.x4 > n.x4 && l.sniper > n.sniper, p.n); }
});
test('drag window sits around 10 mm', () => { const a = analyse(get('realme C55')), w = dragWindow(a, build(a, 'head')); assert.ok(w.from < LIGHT_DRAG && w.to > LIGHT_DRAG && Math.abs(w.best - LIGHT_DRAG) < 0.4, JSON.stringify(w)); });
test('small things', () => { assert.equal(toHundred(184), 92); assert.ok(HEAD.low < 1 && HEAD.high > 1); for (const p of phones) { const b = fireButton(analyse(p)); assert.ok(b >= 42 && b <= 58); } });
