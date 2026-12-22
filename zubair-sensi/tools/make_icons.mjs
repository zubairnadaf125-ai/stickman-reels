// Draws the app icon in all sizes Android needs, plus web/img/icon.png. Needs playwright.
// node tools/make_icons.mjs
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
const root = fileURLToPath(new URL('..', import.meta.url));
let pw; for (const at of [import.meta.url, '/opt/node-tools/node_modules/']) try { pw = createRequire(at)('playwright'); break; } catch { /* next place */ }

const BODY = 'M-25 75C-28 46-27 27-19.5 21.500C-14 17.500-9 16-8 9L8 9C9 16 14 17.500 19.500 21.500C27 27 28 46 25 75Z';
const figure = (body, head, ring) => `<g transform="translate(54 48)"><path d="${BODY}" fill="${body}"/><circle r="12" fill="${head}"/><g stroke="${ring}" stroke-width="3.8" fill="none"><circle r="18.600"/><path d="M-27.500 0h8M19.500 0h8M0-27.500v8"/></g></g>`;
const svg = (inner, size, box) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${box}">${inner}</svg>`;
const back = '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a3d"/><stop offset="1" stop-color="#dc360c"/></linearGradient></defs>';

const b = await pw.chromium.launch(), p = await b.newPage({ deviceScaleFactor: 1 });
async function save(file, html, size) {
  mkdirSync(root + file.replace(/[^/]*$/, ''), { recursive: true });
  await p.setViewportSize({ width: size, height: size }); await p.setContent(`<body style="margin:0;font-size:0">${html}</body>`);
  await p.screenshot({ path: root + file, omitBackground: true });
}
for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  const dir = `android/res/mipmap-${d}/`;
  await save(dir + 'ic_front.png', svg(figure('#fff1e4', '#ffd23f', '#2b0d10'), 108 * k, '0 0 108 108'), 108 * k);
  await save(dir + 'ic_mono.png', svg(figure('#fff', '#fff', '#fff'), 108 * k, '0 0 108 108'), 108 * k);
  await save(dir + 'ic_launcher.png', svg(`${back}<clipPath id="c"><rect x="20" y="20" width="68" height="68" rx="15"/></clipPath><g clip-path="url(#c)"><rect x="18" y="18" width="72" height="72" fill="url(#g)"/>${figure('#fff1e4', '#ffd23f', '#2b0d10')}</g>`, 48 * k, '18 18 72 72'), 48 * k);
}
await save('web/img/icon.png', svg(`${back}<clipPath id="c"><rect x="18" y="18" width="72" height="72" rx="16"/></clipPath><g clip-path="url(#c)"><rect x="18" y="18" width="72" height="72" fill="url(#g)"/>${figure('#fff1e4', '#ffd23f', '#2b0d10')}</g>`, 192, '18 18 72 72'), 192);
await b.close();
