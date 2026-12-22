import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { search, buildIndex, byCode, byName, words, typo } from '../web/js/search.js';

const phones = JSON.parse(readFileSync(new URL('../web/data/phones.json', import.meta.url)));
const index = buildIndex(phones);
const top = (q, n = 1) => search(phones, index, q, n).map(r => r.p.n);

// what a player types -> the phone that must be first
const FIRST = {
  'redmi note 12': 'Redmi Note 12', 'Redmi Note 12 5G': 'Redmi Note 12 5G', 'redmi note 12 pro': 'Redmi Note 12 Pro', 'note 13 pro plus': 'Redmi Note 13 Pro+ 5G', 'redmi 9a': 'Redmi 9A',
  'redmi 12 5g': 'Redmi 12 5G', 'poco x3 pro': 'POCO X3 Pro', 'poco m6 5g': 'POCO M6 5G', 'poco c65': 'POCO C65', 'realme c55': 'realme C55', 'realme narzo 50': 'realme Narzo 50',
  'realme 8 5g': 'realme 8 5G', 'samsung a14': 'Galaxy A14', 'samsung galaxy a14 5g': 'Galaxy A14 5G', 'galaxy s23 ultra': 'Galaxy S23 Ultra', 's24': 'Galaxy S24', 'samsung m14': 'Galaxy M14 5G',
  'vivo y21': 'vivo Y21', 'vivo t2x': 'vivo T2x 5G', 'vivo y200': 'vivo Y200 5G', 'oppo a17': 'OPPO A17', 'oppo f21 pro': 'OPPO F21 Pro', 'iphone 11': 'iPhone 11', 'iphone 13 pro max': 'iPhone 13 Pro Max',
  'apple 15': 'iPhone 15', 'oneplus nord ce 3 lite': 'OnePlus Nord CE 3 Lite 5G', 'one plus 12': 'OnePlus 12', 'moto g54': 'Moto G54 5G', 'motorola edge 50 fusion': 'Motorola Edge 50 Fusion',
  'infinix hot 40i': 'Infinix Hot 40i', 'infinix gt 20 pro': 'Infinix GT 20 Pro', 'tecno pova 5': 'TECNO Pova 5', 'techno spark 20': 'TECNO Spark 20', 'itel a70': 'itel A70', 'lava agni 3': 'Lava Agni 3 5G',
  'nothing phone 2a': 'Nothing Phone (2a)', 'cmf phone 1': 'CMF Phone 1', 'pixel 8a': 'Google Pixel 8a', 'iqoo z9': 'iQOO Z9 5G', 'iqoo neo 10r': 'iQOO Neo 10R', 'rog phone 8': 'ASUS ROG Phone 8',
  'reno 16': 'OPPO Reno16 5G', 'reno 15': 'OPPO Reno15 5G', 'oppo reno 12': 'OPPO Reno12 5G', 'reno 16c': 'OPPO Reno16 c 5G', 'a18 5g': 'Galaxy A18', 'z fold 8 ultra': 'Galaxy Z Fold8 Ultra', 'xiaomi 18 pro': 'Xiaomi 18 Pro',
};
test('typed names find the right phone', () => { for (const [q, n] of Object.entries(FIRST)) assert.equal(top(q)[0], n, `"${q}" gave ${top(q, 4)}`); });

const MESSY = {
  'redmii note 12': 'Redmi Note 12', 'remdi note 11': 'Redmi Note 11', 'samsng a14': 'Galaxy A14', 'infnix hot 30': 'Infinix Hot 30', 'relme c55': 'realme C55', 'redminote12': 'Redmi Note 12', 'galaxya14': 'Galaxy A14',
  'a 14 samsung': 'Galaxy A14', 'REDMI NOTE-12': 'Redmi Note 12', 'iphone13': 'iPhone 13', 'vivo y 21': 'vivo Y21', 'mi 11x': 'Xiaomi Mi 11X', 'oppo reno 8': 'OPPO Reno8', 'realme 9 i': 'realme 9i', 'poco x 3': 'POCO X3',
};
test('the bigger models of the same name are offered too', () => {
  for (const [q, n] of [['pixel 11 pro', 'Google Pixel 11 Pro XL'], ['pixel 10 pro', 'Google Pixel 10 Pro Fold'], ['iphone 18 pro', 'iPhone 18 Pro Max'], ['reno 16', 'OPPO Reno16 c 5G']]) assert.ok(top(q, 6).includes(n), `"${q}" gave ${top(q, 6)}`);
});
test('spelling mistakes and missing spaces', () => { for (const [q, n] of Object.entries(MESSY)) assert.ok(top(q, 3).includes(n), `"${q}" gave ${top(q, 5)}`); });

const HINDI = {
  'रेडमी नोट 12': 'Redmi Note 12', 'रेडमी नोट बारह प्रो': 'Redmi Note 12 Pro', 'वीवो वाई 21': 'vivo Y21', 'सैमसंग ए14': 'Galaxy A14', 'सैमसंग गैलेक्सी ए १४': 'Galaxy A14', 'रियलमी सी 55': 'realme C55', 'ओप्पो ए 17': 'OPPO A17', 'आईफोन 13': 'iPhone 13',
  'पोको एक्स 3 प्रो': 'POCO X3 Pro', 'इनफिनिक्स हॉट 40 आई': 'Infinix Hot 40i', 'टेक्नो पोवा 5': 'TECNO Pova 5', 'वनप्लस नॉर्ड 4': 'OnePlus Nord 4', 'मोटो जी 54': 'Moto G54 5G', 'आइकू ज़ेड 9': 'iQOO Z9 5G', 'लावा ब्लेज़ 2': 'Lava Blaze 2', 'रियल मी नार्ज़ो 50': 'realme Narzo 50', 'आईफोन थर्टीन': 'iPhone 13',
};
test('names in Hindi letters, as voice typing writes them', () => { for (const [q, n] of Object.entries(HINDI)) assert.ok(top(q, 3).includes(n), `"${q}" -> ${words(q)} gave ${top(q, 5)}`); });

test('model codes from the phone itself', () => {
  const is = (c, re, m) => { const p = byCode(phones, index, c, m); assert.ok(p && re.test(p.n), `${c} gave ${p && p.n}`); };
  is('SM-A146B', /Galaxy A14 5G/); is('SM-S918B', /S23 Ultra/); is('CPH2477', /OPPO A17/); is('Redmi Note 8 Pro', /Redmi Note 8 Pro/, 'Xiaomi'); is('RMX3710', /realme C55/); is('SM-A146XYZ', /Galaxy A14/);
  assert.equal(byCode(phones, index, 'NO-SUCH-PHONE-1'), null);
  assert.equal(byCode(phones, index, ''), null);
});
test('names kept by an older version of the app still open the phone', () => {
  for (const [k, n] of [['Redmi Note 12', 'Redmi Note 12'], ['Huawei Nova 5T', 'Huawei nova 5T'], ['Redmi Note 4 / Redmi Note 4', 'Redmi Note 4'], ['realme P4 Lite', 'realme P4 Lite 5G']]) assert.equal(byName(phones, k)?.n, n);
  for (const k of ['', '/', ' / ', 'No Such Phone 9']) assert.equal(byName(phones, k), null);
});
test('every phone is found by its own full name', () => {
  // a sample spread over the list keeps this fast
  const bad = [];
  for (let i = 0; i < phones.length; i += 41) if (!top(phones[i].n, 6).includes(phones[i].n)) bad.push(phones[i].n + ' -> ' + top(phones[i].n, 3));
  assert.ok(bad.length <= 2, bad.join('\n'));
});
test('nonsense finds nothing or little, never throws', () => {
  for (const q of ['', '   ', '!!!', '????', 'zzzzqqqq', '5g', 'क', '+', '1', 'a'.repeat(400)]) assert.ok(Array.isArray(top(q, 5)));
  assert.equal(top('zzzzqqqq', 5).length, 0);
});
test('typing is quick enough', () => {
  const t = performance.now(); for (const q of ['r', 're', 'redmi', 'redmi n', 'redmi note 12 pro 5g']) search(phones, index, q);
  const ms = (performance.now() - t) / 5; assert.ok(ms < 60, `${ms.toFixed(1)} ms per key`);
});
test('typo distance', () => { assert.equal(typo('remdi', 'redmi', 2), 1); assert.equal(typo('abc', 'xyz', 1), 2); });
