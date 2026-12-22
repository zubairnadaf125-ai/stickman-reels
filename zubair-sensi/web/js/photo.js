// Real photo of the phone. The list only carries a file name; the picture itself stays on the site it belongs to
// and is shown with a link to that site. Without internet, or when the site says no, the 3D model stays.
import { words } from './search.js';

const seen = new Map();
const load = src => new Promise((ok, no) => {
  const i = new Image(); i.referrerPolicy = 'no-referrer'; i.decoding = 'async';
  const t = setTimeout(() => { i.src = ''; no(); }, 9000);
  i.onload = () => { clearTimeout(t); i.naturalWidth > 40 && i.naturalHeight > 40 ? ok(i) : no(); }; i.onerror = () => { clearTimeout(t); no(); };
  i.src = src;
});
const clean = s => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
const net = w => /^[345]g$/.test(w);
/** The page title must name this phone and no other version of it. */
export function sameName(title, name) {
  const t = words(title.replace(/^File:/, '').replace(/\.\w+$/, '').replace(/[_-]/g, ' ')), n = words(name).filter(w => !net(w));
  const kind = w => /^(pro|max|ultra|plus|\+|lite|mini|fe|se|air|neo|turbo|prime|power|edge)$/.test(w);
  return n.every(w => t.includes(w)) && !t.some(w => kind(w) && !n.includes(w));
}
async function ask(host, q) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 8000);
  try { const r = await fetch(`https://${host}/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', formatversion: 2, origin: '*', ...q })}`, { signal: c.signal, referrerPolicy: 'no-referrer' }); return (await r.json()).query?.pages || []; } finally { clearTimeout(t); }
}

async function find(p) {
  if (p.im && p.im !== 'arrow_right.gif') try { const src = 'https://phonedb.net/img/' + encodeURIComponent(p.im), img = await load(src); return { img, by: 'PhoneDB', page: `https://phonedb.net/index.php?m=device&id=${p.id}` }; } catch { /* next */ }
  const name = p.n.toLowerCase().includes(p.b.toLowerCase()) || p.b === 'Apple' ? p.n : `${p.b} ${p.n}`;
  try {
    const pages = await ask('en.wikipedia.org', { generator: 'search', gsrsearch: name, gsrlimit: 6, prop: 'pageimages|info', inprop: 'url', piprop: 'thumbnail', pithumbsize: 640 });
    const hit = pages.sort((a, b) => a.index - b.index).find(x => x.thumbnail && sameName(x.title, p.n));
    if (hit) return { img: await load(hit.thumbnail.source), by: 'Wikipedia', page: hit.fullurl };
  } catch { /* next */ }
  try {
    const pages = await ask('commons.wikimedia.org', { generator: 'search', gsrnamespace: 6, gsrsearch: `${name} filetype:bitmap`, gsrlimit: 10, prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: 640 });
    const hit = pages.sort((a, b) => a.index - b.index).find(x => x.imageinfo?.[0] && sameName(x.title, p.n));
    if (hit) { const i = hit.imageinfo[0], m = i.extmetadata || {}; return { img: await load(i.thumburl || i.url), by: [clean(m.Artist?.value), clean(m.LicenseShortName?.value), 'Wikimedia Commons'].filter(Boolean).join(', '), page: i.descriptionurl }; }
  } catch { /* none */ }
  return null;
}
/** -> { img, by, page } or null. Asked once per phone. */
export function photo(p) {
  if (!p.b || p.own) return Promise.resolve(null);
  if (!seen.has(p.n)) seen.set(p.n, find(p).then(r => { if (!r) seen.delete(p.n); return r; }));
  return seen.get(p.n);
}
export const pictures = p => 'https://www.google.com/search?udm=2&q=' + encodeURIComponent((p.n.toLowerCase().includes((p.b || '').toLowerCase()) ? '' : p.b + ' ') + p.n);
