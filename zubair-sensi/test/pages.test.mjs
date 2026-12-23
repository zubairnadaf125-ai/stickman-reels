import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { sheet, brief, inch, when, lakh } from '../web/js/fmt.js';
import { sameName } from '../web/js/photo.js';
import { shareText } from '../web/js/share.js';
import { analyse, build, fireButton, TUNINGS } from '../web/js/engine.js';

const web = new URL('../web/', import.meta.url), read = f => readFileSync(new URL(f, web), 'utf8');
const phones = JSON.parse(read('data/phones.json'));
const get = n => { const p = phones.find(p => p.n === n); assert.ok(p, n); return p; };
const BAD = /undefined|\bNaN\b|\bnull\b|\[object/;   // "Infinity" is part of real phone names

test('the detail sheet of every phone is readable, nothing unknown is printed', () => {
  for (const p of phones) {
    const s = sheet(p); assert.ok(s.length >= 2, p.n);
    for (const t of s) for (const [a, b] of t.rows) { assert.ok(!BAD.test(`${a} ${b}`), `${p.n}: ${a} = ${b}`); assert.ok(String(b).trim() && !/^\s*,|,\s*$/.test(String(b)), `${p.n}: ${a} = "${b}"`); }
    assert.ok(!BAD.test(brief(p)), p.n + brief(p));
  }
});
test('a phone we know well', () => {
  const p = get('Redmi Note 12 5G'), all = Object.fromEntries(sheet(p).flatMap(t => t.rows.map(([a, b]) => [a, String(b)])));
  assert.equal(all.Size, '6.67 inch'); assert.equal(all.Resolution, '1080 × 2400 (Full HD+)'); assert.equal(all['Refresh rate'], '120 Hz'); assert.equal(all.Chip, 'Snapdragon 4 Gen 1'); assert.equal(all.Capacity, '5000 mAh'); assert.equal(all['Back camera'], '48 + 8 + 2 MP');
  assert.equal(inch(get('iPhone 13')), '6.1'); assert.equal(when({ y: '2023-01' }), 'January 2023'); assert.equal(lakh(380), '3.8 lakh'); assert.equal(lakh(60), '60 hazaar');
});
test('a phone typed in by hand has a sheet and numbers too', () => {
  const p = { n: 'Mera phone', b: '', y: '2024', s: 6.6, r: '720x1600', p: 266, h: 90, v: 330, m: [4], own: 1 };
  for (const t of sheet(p)) for (const r of t.rows) assert.ok(!BAD.test(r.join(' ')), r.join(' '));
  const a = analyse(p), s = build(a, 'light'); assert.ok(s.red > 150);
  const text = shareText(p, TUNINGS[0], s, fireButton(a)); assert.ok(/SENSI X/.test(text) && /ZUBAIR/.test(text) && !/free fire/i.test(text) && /General: \d+/.test(text) && /DPI: default/.test(text) && !BAD.test(text));
});
test('a photo is only used when the page is about exactly this phone', () => {
  assert.ok(sameName('Redmi Note 12', 'Redmi Note 12')); assert.ok(sameName('File:Samsung Galaxy S24 Ultra back.jpg', 'Galaxy S24 Ultra')); assert.ok(sameName('Redmi_Note_12_5G.jpg', 'Redmi Note 12 5G'));
  assert.ok(!sameName('Redmi Note 12 Pro', 'Redmi Note 12')); assert.ok(!sameName('Redmi Note 12', 'Redmi Note 12 Pro')); assert.ok(!sameName('Samsung Galaxy S24', 'Galaxy S24 Ultra')); assert.ok(!sameName('List of Redmi products', 'Redmi Note 12'));
});
test('every file the pages ask for is there, nothing comes from another site', () => {
  const html = read('index.html');
  for (const [, u] of html.matchAll(/(?:src|href)="([^"#][^"]*)"/g)) assert.ok(existsSync(new URL(u, web)), u);
  for (const [, u] of read('css/app.css').matchAll(/url\(([^)]+)\)/g)) assert.ok(existsSync(new URL(u, new URL('css/', web))), u);
  for (const f of readdirSync(new URL('js/', web))) {
    const js = read('js/' + f);
    for (const [, u] of js.matchAll(/(?:from|import\()\s*'([^']+)'/g)) assert.ok(existsSync(new URL(u, new URL('js/', web))), f + ' ' + u);
  }
  // every id used by the code exists on the page
  const app = read('js/app.js'); for (const [, id] of app.matchAll(/\$\('#([a-z-]+)'\)/g)) assert.ok(html.includes(`id="${id}"`), id);
});
test('nothing on the page suggests changing the DPI', () => {
  const all = readdirSync(new URL('js/', web)).map(f => read('js/' + f)).join('\n') + read('index.html');
  for (const [m] of all.matchAll(/[^\n]{0,40}DPI[^\n]{0,60}/g)) assert.ok(/default|Default|never part|DPI is/i.test(m), m);
});
test('the version on the pages is the version of the app', () => {
  const v = readFileSync(new URL('../android/AndroidManifest.xml', import.meta.url), 'utf8').match(/versionName="([\d.]+)"/)[1], html = read('index.html');
  assert.equal(html.match(/id="version">Version ([\d.]+)</)[1], v); assert.ok(html.includes(`App creator, version ${v}<`));
});
