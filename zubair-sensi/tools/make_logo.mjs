// Writes the ZUBAIR wordmark into web/index.html (between the logo marks). The I is a figure, its head is the yellow dot.
// node tools/make_logo.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { LETTERS } from '../web/js/letters.js';

const r = v => +v.toFixed(4);
let x = 0, d = '', head = '';
for (const c of 'ZUBAIR') {
  const move = p => p.replace(/([MLQC])([^MLQCZ]*)/g, (_, m, n) => m + n.trim().split(/[ ,]+/).map((v, i) => r(i % 2 ? 1 - v : +v + x)).join(' '));
  if (c === 'I') {
    const a = r(x + 0.0623), b = r(x + 0.3349);
    d += `M${a} 1L${a} 0.36L${b} 0.36L${b} 1Z`;
    head = `<circle cx="${r((a + b) / 2)}" cy="0.152" r="0.152" fill="#ffd23f"/>`;
  } else for (const shape of LETTERS[c].s) for (const p of shape) d += move(p);
  x += LETTERS[c].w;
}
const symbol = `<symbol id="zubair" viewBox="0.05 0 ${r(x - 0.05)} 1"><path fill="currentColor" fill-rule="evenodd" d="${d}"/>${head}</symbol>`;
const file = new URL('../web/index.html', import.meta.url), html = readFileSync(file, 'utf8');
writeFileSync(file, html.replace(/<!--logo-->[\s\S]*?<!--\/logo-->/, `<!--logo-->${symbol}<!--/logo-->`));
console.log('viewBox width', r(x - 0.05));
