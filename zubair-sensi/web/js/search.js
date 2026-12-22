// Finds a phone from whatever is typed: short names, spelling mistakes, Hindi letters, model codes.
// Pure functions, tested in node.

// Hindi spelling -> the word on the box. Voice typing writes names like this.
const HINDI = {
  'रेडमी': 'redmi', 'रेडमि': 'redmi', 'शाओमी': 'xiaomi', 'श्याओमी': 'xiaomi', 'शियोमी': 'xiaomi', 'जियाओमी': 'xiaomi', 'एमआई': 'mi', 'पोको': 'poco', 'पोकों': 'poco',
  'रियलमी': 'realme', 'रीयलमी': 'realme', 'रियल': 'realme', 'रीयल': 'realme', 'ओप्पो': 'oppo', 'ओपो': 'oppo', 'वीवो': 'vivo', 'विवो': 'vivo', 'आईकू': 'iqoo', 'आइकू': 'iqoo', 'आईक्यू': 'iqoo', 'आइक्यू': 'iqoo', 'आईक्यूओओ': 'iqoo',
  'वनप्लस': 'oneplus', 'वन': 'one', 'सैमसंग': 'samsung', 'सेमसंग': 'samsung', 'गैलेक्सी': 'galaxy', 'गैलक्सी': 'galaxy', 'मोटोरोला': 'motorola', 'मोटरोला': 'motorola', 'मोटो': 'moto',
  'इनफिनिक्स': 'infinix', 'इंफिनिक्स': 'infinix', 'इन्फिनिक्स': 'infinix', 'इनफिनिक्': 'infinix', 'टेक्नो': 'tecno', 'टेकनो': 'tecno', 'आईटेल': 'itel', 'आइटेल': 'itel', 'लावा': 'lava', 'नोकिया': 'nokia',
  'आईफोन': 'iphone', 'आइफोन': 'iphone', 'एप्पल': 'iphone', 'ऐपल': 'iphone', 'एपल': 'iphone', 'गूगल': 'google', 'पिक्सल': 'pixel', 'पिक्सेल': 'pixel', 'नथिंग': 'nothing', 'नथिन्ग': 'nothing', 'सीएमएफ': 'cmf',
  'ऑनर': 'honor', 'ओनर': 'honor', 'हुआवेई': 'huawei', 'हुवावे': 'huawei', 'आसुस': 'asus', 'असुस': 'asus', 'आरओजी': 'rog', 'सोनी': 'sony', 'माइक्रोमैक्स': 'micromax', 'जियो': 'jio', 'जिओ': 'jio', 'एचएमडी': 'hmd', 'लेनोवो': 'lenovo', 'एलजी': 'lg',
  'फोन': 'phone', 'मोबाइल': '', 'मोबाईल': '', 'का': '', 'की': '', 'मेरा': '', 'नोट': 'note', 'प्रो': 'pro', 'प्लस': 'plus', 'मैक्स': 'max', 'अल्ट्रा': 'ultra', 'लाइट': 'lite', 'लाईट': 'lite', 'मिनी': 'mini', 'एयर': 'air', 'एस': 's', 'एसई': 'se', 'एफई': 'fe',
  'प्राइम': 'prime', 'पावर': 'power', 'पॉवर': 'power', 'टर्बो': 'turbo', 'स्पीड': 'speed', 'फोल्ड': 'fold', 'फ्लिप': 'flip', 'एज': 'edge', 'फ्यूजन': 'fusion', 'नियो': 'neo', 'अल्टिमेट': 'ultimate', 'एडिशन': 'edition', 'स्टाइलस': 'stylus', 'रेजर': 'razr',
  'हॉट': 'hot', 'होट': 'hot', 'स्मार्ट': 'smart', 'जीरो': 'zero', 'स्पार्क': 'spark', 'पोवा': 'pova', 'कैमन': 'camon', 'केमोन': 'camon', 'पॉप': 'pop', 'फैंटम': 'phantom', 'गो': 'go',
  'रेनो': 'reno', 'फाइंड': 'find', 'नारजो': 'narzo', 'नार्जो': 'narzo', 'नॉर्ड': 'nord', 'नोर्ड': 'nord', 'सीई': 'ce', 'ओपन': 'open', 'ब्लेज': 'blaze', 'अग्नि': 'agni', 'युवा': 'yuva', 'स्टॉर्म': 'storm', 'स्टोर्म': 'storm', 'बोल्ड': 'bold', 'शार्क': 'shark', 'जीटी': 'gt', 'जेनो': 'zeno', 'विजन': 'vision', 'कर्व': 'curve',
  'ए': 'a', 'बी': 'b', 'सी': 'c', 'डी': 'd', 'ई': 'e', 'एफ': 'f', 'जी': 'g', 'एच': 'h', 'आई': 'i', 'आइ': 'i', 'जे': 'j', 'के': 'k', 'एल': 'l', 'एम': 'm', 'एन': 'n', 'पी': 'p', 'क्यू': 'q', 'आर': 'r', 'टी': 't', 'यू': 'u', 'वी': 'v', 'एक्स': 'x', 'वाई': 'y', 'वाय': 'y', 'जेड': 'z', 'जैड': 'z',
  'एक': '1', 'दो': '2', 'तीन': '3', 'चार': '4', 'पांच': '5', 'पाँच': '5', 'छह': '6', 'छः': '6', 'सात': '7', 'आठ': '8', 'नौ': '9', 'दस': '10', 'ग्यारह': '11', 'बारह': '12', 'तेरह': '13', 'चौदह': '14', 'पंद्रह': '15', 'पन्द्रह': '15', 'सोलह': '16', 'सत्रह': '17', 'अठारह': '18', 'उन्नीस': '19', 'बीस': '20',
  'टू': '2', 'थ्री': '3', 'फोर': '4', 'फाइव': '5', 'सिक्स': '6', 'सेवन': '7', 'एट': '8', 'नाइन': '9', 'टेन': '10', 'इलेवन': '11', 'ट्वेल्व': '12', 'थर्टीन': '13', 'फोर्टीन': '14', 'फिफ्टीन': '15', 'सिक्सटीन': '16', 'सेवनटीन': '17', 'ट्वेंटी': '20', 'थर्टी': '30', 'फोर्टी': '40', 'फिफ्टी': '50',
};
// letters for Hindi words that are not in the list above
const LETTER = {
  'अ': 'a', 'आ': 'a', 'इ': 'i', 'ई': 'i', 'उ': 'u', 'ऊ': 'u', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', '्': '', 'ं': 'n', 'ँ': 'n', 'ः': '',
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n', 'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h', '\u093c': '',
};
// spoken or common spellings of the brands
const ALIAS = {
  mi: ['mi', 'xiaomi'], apple: ['iphone'], i: ['i'], moto: ['moto', 'motorola'], motorola: ['motorola', 'moto'], samsung: ['samsung', 'galaxy'], realmi: ['realme'], relme: ['realme'], reelme: ['realme'], techno: ['tecno'], tekno: ['tecno'],
  oneplus: ['oneplus'], opo: ['oppo'], vevo: ['vivo'], infinx: ['infinix'], infnix: ['infinix'], iqo: ['iqoo'], iqu: ['iqoo'], pixel: ['pixel'], rog: ['rog'], nothing: ['nothing'], plus: ['+', 'plus'], redmagic: ['redmagic'],
};
const FILLER = new Set(['mobile', 'mobiles', 'smartphone', 'ka', 'ki', 'ke', 'mera', 'the', 'gb', 'ram', 'sensitivity', 'phone']);

const NUKTA = /\u093c/g;
const HIN = {};
for (const k in HINDI) HIN[k.normalize('NFD').replace(NUKTA, '')] = HINDI[k];

export function fromHindi(word) {
  const w = word.normalize('NFD').replace(NUKTA, '');
  if (w in HIN) return HIN[w];
  let out = '';
  for (let i = 0; i < w.length; i++) {
    const c = w[i], n = w[i + 1];
    if (!(c in LETTER)) { out += c; continue; }
    out += LETTER[c];
    // a bare consonant inside a word carries an "a"
    if (c >= 'क' && c <= 'ह' && n && n >= 'क' && n <= 'ह' && i + 2 < w.length) out += 'a';
  }
  return out;
}

/** "Rédmi नोट-12  Pro+ 5G" -> ["redmi","note","12","pro","+","5g"] */
export function words(text) {
  let s = String(text).toLowerCase().normalize('NFKC').replace(/[०-९]/g, d => String.fromCharCode(48 + d.charCodeAt(0) - 0x966));
  s = s.replace(/[\u0900-\u097f]+/g, w => ' ' + fromHindi(w) + ' ');
  s = s.replace(/one\s+plus/g, 'oneplus').replace(/i\s+phone/g, 'iphone').replace(/red\s*magic/g, 'redmagic').replace(/real\s+me\b/g, 'realme').replace(/red\s+mi\b/g, 'redmi')
    .replace(/realme\s+me\b/g, 'realme').replace(/\b(\d)\s+g\b/g, '$1g').replace(/\+/g, ' + ').replace(/[^a-z0-9+]+/g, ' ').trim();
  const t = s ? s.split(' ') : [];
  // "a 14" -> "a14", "y 21 s" -> "y21s"
  const out = [];
  for (let i = 0; i < t.length; i++) {
    if (/^[a-z]$/.test(t[i]) && /^\d+[a-z]{0,2}$/.test(t[i + 1] || '') && !/^[45]g$/.test(t[i + 1])) {
      let w = t[i] + t[++i];
      if (/^[a-z]$/.test(t[i + 1] || '') && /\d$/.test(w)) w += t[++i];
      out.push(w);
    } else if (/^\d+$/.test(t[i]) && /^[a-z]$/.test(t[i + 1] || '') && !/^\d/.test(t[i + 2] || '')) out.push(t[i] + t[++i]);
    else out.push(t[i]);
  }
  return out;
}

/** Damerau-Levenshtein, stops as soon as the distance is above max. */
export function typo(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c.push(v);
      if (v < low) low = v;
    }
    if (low > max) return max + 1;
    p2 = p; p = c;
  }
  return p[b.length];
}

// brands people in India actually play on come first when names tie
const HOME = { Redmi: 5, realme: 5, vivo: 5, OPPO: 5, POCO: 5, Samsung: 5, Infinix: 5, TECNO: 4.5, iQOO: 5, OnePlus: 4.5, Motorola: 4.5, Apple: 5, itel: 3, Lava: 3.5, Xiaomi: 4, Nothing: 4, CMF: 4, Google: 3.5, Nokia: 3, HONOR: 3, ASUS: 3, Micromax: 3, HMD: 3, Jio: 3 };

export function buildIndex(phones) {
  const vocab = [], ids = new Map();
  const id = w => { let n = ids.get(w); if (n === undefined) { ids.set(w, n = vocab.length); vocab.push(w); } return n; };
  const index = phones.map((p, i) => {
    const w = words((p.n.toLowerCase().includes(p.b.toLowerCase()) || p.b === 'Apple' ? '' : p.b + ' ') + p.n);
    const year = +(p.y || '2015').slice(0, 4);
    return { i, w, id: w.map(id), tight: w.join(''), codes: (p.k || []).map(c => c.toLowerCase().replace(/[^a-z0-9]/g, '')), pop: (HOME[p.b] || 1) * 1.6 + (year - 2014) * 0.55 + (p.x ? 1.5 : 0) };
  });
  index.vocab = vocab;
  return index;
}

const isNet = w => /^[345]g$|^lte$/.test(w);

function wordScore(q, w, last) {
  if (q === w) return 10;
  if (w.startsWith(q)) return (/\d$/.test(q) && /^\d/.test(w.slice(q.length)) ? 3 : 7) - Math.min(3, (w.length - q.length) * 0.5) + (last ? 0.5 : 0);
  if (/\d/.test(q) || /\d/.test(w)) return 0;                   // numbers must be right
  if (q.length >= 4) {
    const max = q.length >= 7 ? 2 : 1, d = typo(q, w, max);
    if (d <= max) return 7.5 - d * 1.6;
    if (last && w.length > q.length) { const e = typo(q, w.slice(0, q.length), 1); if (e <= 1) return 4.5; }
  }
  return 0;
}

/** Best matches first. Returns [{p, score}]. */
export function search(phones, index, text, limit = 12) {
  let q = words(text);
  if (q.length > 1) { const k = q.filter((w, i) => !(FILLER.has(w) && !(w === 'phone' && /nothing|cmf|rog/.test(q.join(' '))))); if (k.length) q = k; }
  if (!q.length) return [];
  const tight = q.join(''), code = String(text).toLowerCase().replace(/[^a-z0-9]/g, '');
  const wantNet = q.some(isNet);
  // some makers use the shop name as the model code ("Pixel 11 Pro"), then the name decides and not the code
  const isCode = code.length >= 5 && /\d/.test(code) && !index.some(e => e.tight.includes(code));
  // every different word in the list is compared once, then the phones only look the score up
  const table = q.map((w, k) => {
    const opts = ALIAS[w] || [w], t = new Float32Array(index.vocab.length);
    index.vocab.forEach((v, n) => { for (const o of opts) t[n] = Math.max(t[n], wordScore(o, v, k === q.length - 1)); });
    return t;
  });
  const res = [];
  for (const e of index) {
    let score = 0, used = 0, miss = 0;
    const taken = new Set();
    for (let k = 0; k < q.length; k++) {
      let best = 0, at = -1;
      for (let j = 0; j < e.id.length; j++) {
        if (taken.has(j)) continue;
        const s = table[k][e.id[j]] - (j === k ? 0 : 0.15);
        if (s > best) { best = s; at = j; }
      }
      if (best > 0) { score += best; used++; taken.add(at); } else { miss++; if (isNet(q[k])) miss -= 0.75; }
    }
    // everything typed without spaces: "redminote12pro", "galaxya14"
    if (miss && tight.length >= 4) {
      const at = e.tight.indexOf(tight), end = at + tight.length;
      let sum = 0;
      const span = e.w.map(w => [sum, sum += w.length]), whole = span.some(s => s[1] === end);
      // "reno16" ends a word in "Reno16 5G", but "a1" must not find "A14"
      if (at >= 0 && (whole || !(/\d$/.test(tight) && /\d/.test(e.tight[end] || '')))) {
        // the match may stop inside a word ("redmi9a" in "redmi9activ"), which is worth less
        score = 9 * q.length + (whole ? 4 : -7) - at * 0.4; miss = 0; used = e.w.length;
        taken.clear(); span.forEach(([a, z], j) => { if (a < end && z > at) taken.add(j); });
      }
    }
    if (isCode) {
      const c = e.codes.includes(code) ? 60 : e.codes.some(c => c.startsWith(code)) ? 30 : 0;
      if (c > score) { score = c; miss = 0; }
    }
    if (!used && !score) continue;
    if (miss > (q.length > 2 ? 1 : 0.25)) continue;               // 0.25: only a "5G" was typed too much
    let extra = 0;
    e.w.forEach((w, j) => { if (!taken.has(j)) extra += isNet(w) ? (wantNet ? 0.6 : 0.25) : w === '+' || /^(pro|max|ultra|plus|lite|mini|prime|se)$/.test(w) ? 1.3 : j === 0 || w === 'galaxy' || w === 'phone' ? 0.1 : 1; });
    res.push({ i: e.i, score: score - miss * 7 - extra * 1.1 + e.pop * 0.28 });
  }
  res.sort((a, b) => b.score - a.score || phones[a.i].n.length - phones[b.i].n.length);
  const top = res.length ? res[0].score : 0;
  return res.filter(r => r.score > top - 14).slice(0, limit).map(r => ({ p: phones[r.i], score: r.score }));
}

/** A name the app has kept. Some names were tidied since: other capitals, "Redmi Note 4 / Redmi Note 4", a "5G" added. */
export function byName(phones, name) {
  const n = String(name).split('/').map(s => s.trim().toLowerCase()).filter(Boolean).pop();
  return phones.find(p => p.n === name) || (n && (phones.find(p => p.n.toLowerCase() === n) || phones.find(p => p.n.toLowerCase() === n + ' 5g'))) || null;
}

/** Phone in hand: Build.MODEL such as "22101316I" or "SM-A146B" -> the list entry. */
export function byCode(phones, index, model, maker = '') {
  const c = String(model || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (c.length < 3) return null;
  let hit = index.filter(e => e.codes.includes(c));
  if (!hit.length && /^sm[a-z]\d{3}/.test(c)) hit = index.filter(e => e.codes.some(x => x.slice(0, 6) === c.slice(0, 6)));  // SM-A146B, SM-A146P ...
  if (!hit.length) {
    const r = search(phones, index, model, 1)[0] || (maker && search(phones, index, maker + ' ' + model, 1)[0]);
    const want = words(model).filter(w => !isNet(w)), have = r && words(r.p.b + ' ' + r.p.n);
    if (r && want.length && want.every(w => have.includes(w))) return r.p;
    return null;
  }
  hit.sort((a, b) => b.pop - a.pop);
  return phones[hit[0].i];
}
