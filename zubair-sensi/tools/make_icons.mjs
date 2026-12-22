// Draws the app icon in all sizes Android needs, plus web/img/icon.png. Needs playwright.
// node tools/make_icons.mjs
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
const root = fileURLToPath(new URL('..', import.meta.url));
let pw; for (const at of [import.meta.url, '/opt/node-tools/node_modules/']) try { pw = createRequire(at)('playwright'); break; } catch { /* next place */ }

// The mark: an X of four blades that closes in on a head in a crosshair. Colours: blades up, blades down, head, ring.
const blade = 'M-28-31L-12.500-31L-4.500-15.500A16 16 0 0 0-15.500-5.500Z';
const figure = (up, down, head, ring) => `<g transform="translate(54 54) scale(.93)"><g fill="${up}"><path d="${blade}"/><path transform="scale(-1 1)" d="${blade}"/></g><g fill="${down}"><path transform="scale(1 -1)" d="${blade}"/><path transform="scale(-1 -1)" d="${blade}"/></g><circle r="6.200" fill="${head}"/><circle r="11.600" fill="none" stroke="${ring}" stroke-width="2.600"/><path d="M0-15.500v5M0 15.500v-5M-15.500 0h5M15.500 0h-5" stroke="${ring}" stroke-width="2.600"/></g>`;
const svg = (inner, size, box) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${box}">${inner}</svg>`;
const back = '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#24165c"/><stop offset="1" stop-color="#0a061a"/></linearGradient></defs>';

const b = await pw.chromium.launch(), p = await b.newPage({ deviceScaleFactor: 1 });
async function save(file, html, size) {
  mkdirSync(root + file.replace(/[^/]*$/, ''), { recursive: true });
  await p.setViewportSize({ width: size, height: size }); await p.setContent(`<body style="margin:0;font-size:0">${html}</body>`);
  await p.screenshot({ path: root + file, omitBackground: true });
}
for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  const dir = `android/res/mipmap-${d}/`;
  await save(dir + 'ic_front.png', svg(figure('#fff4e8', '#ff7a30', '#ffd23f', '#ffd23f'), 108 * k, '0 0 108 108'), 108 * k);
  await save(dir + 'ic_mono.png', svg(figure('#fff', '#fff', '#fff', '#fff'), 108 * k, '0 0 108 108'), 108 * k);
  await save(dir + 'ic_launcher.png', svg(`${back}<clipPath id="c"><rect x="20" y="20" width="68" height="68" rx="15"/></clipPath><g clip-path="url(#c)"><rect x="18" y="18" width="72" height="72" fill="url(#g)"/>${figure('#fff4e8', '#ff7a30', '#ffd23f', '#ffd23f')}</g>`, 48 * k, '18 18 72 72'), 48 * k);
}
await save('web/img/icon.png', svg(`${back}<clipPath id="c"><rect x="18" y="18" width="72" height="72" rx="16"/></clipPath><g clip-path="url(#c)"><rect x="18" y="18" width="72" height="72" fill="url(#g)"/>${figure('#fff4e8', '#ff7a30', '#ffd23f', '#ffd23f')}</g>`, 192, '18 18 72 72'), 192);
// Google Play icon (full square) and the logo with the name
await save('store/icon-512.png', svg(`${back}<rect x="18" y="18" width="72" height="72" fill="url(#g)"/>${figure('#fff4e8', '#ff7a30', '#ffd23f', '#ffd23f')}`, 512, '18 18 72 72'), 512);
const { LETTERS } = await import('../web/js/letters.js');
const line = (t, w, y) => { let x = 0, out = ''; for (const c of t) { if (c === ' ') { x += 0.3; continue; } out += `<path transform="translate(${x} 0)" fill-rule="evenodd" d="${LETTERS[c].s.map(p => p.join('')).join('')}"/>`; x += LETTERS[c].w; } const k = w / x; return `<g transform="translate(${54 - w / 2} ${y + k}) scale(${k} ${-k})">${out}</g>`; };
const logo = bg => svg(`${back}${bg ? '<rect width="108" height="108" fill="url(#g)"/>' : ''}<g transform="translate(0 -20)">${figure('#fff4e8', '#ff7a30', '#ffd23f', '#ffd23f')}</g><g fill="#fff4e8">${line('SENSI X', 76, 69)}</g><g fill="#ff7a30">${line('ESPORTS', 50, 88.500)}</g>`, 1024, '0 0 108 108');
await save('store/logo-1024.png', logo(true), 1024);
await save('store/logo-transparent-1024.png', logo(false), 1024);
await b.close();
