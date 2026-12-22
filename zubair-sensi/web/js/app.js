// Zubair Sensi: pages, buttons and the order things happen in.
import { $, $$, h, fill, icon, mini, toast, count, calm } from './dom.js';
import { store } from './store.js';
import { buildIndex, byName, search } from './search.js';
import { SLIDERS, TUNINGS, MAX, FRESH, analyse, build, resume, landing, dragWindow, nudge, toHundred, fireButton, signed, BASE } from './engine.js';
import { brief, sheet, when, inch } from './fmt.js';
import { native, facts, whoAmI, measureHz, buzz } from './device.js';
import { photo, pictures } from './photo.js';
import { shareText, shareCard } from './share.js';
import { sound } from './sound.js';
import { openLab, closeLab } from './lab.js';

const S = { phones: [], index: null, stage: null, mine: null, view: '', p: null, an: null, set: null, ti: 0, st: { ...FRESH }, ram: null, pin: null, live: {}, job: 0, homeY: 0, hundred: store.get('hundred', false) };
const BRANDS = ['Redmi', 'realme', 'vivo', 'OPPO', 'Samsung', 'POCO', 'Infinix', 'TECNO', 'iQOO', 'Motorola', 'OnePlus', 'iPhone', 'Nothing', 'Lava', 'itel'];
const BYTES = 3.6e6;                                  // size of the phone list, for the loading line
const wait = ms => new Promise(r => setTimeout(r, ms));

// camera for each place the target is shown
const HOME = a => a > 1.7 ? { tall: 1.62, wide: 1.2, at: 1.44, ndcX: 0.52, ndcY: 0.02 } : { tall: 2.02, wide: 1.1, at: 1.45, ndcX: 0.5, ndcY: 0.16 };
const RESULT = () => ({ tall: 1.62, wide: 1.25, at: 1.42, ndcX: -0.04, ndcY: -0.04 });

// ------------------------------------------------------------------ remembering

const key = p => (p.own ? '~' : '') + p.n;
const byKey = k => k[0] === '~' ? store.get('own', []).find(p => p.n === k.slice(1)) : byName(S.phones, k);
const link = p => '#/phone=' + encodeURIComponent(key(p));          // the slash keeps the browser from jumping to an element of that name
function memory(p, v) {
  const all = store.get('tune', {}), k = key(p);
  if (!v) return all[k] || {};
  delete all[k]; all[k] = v;
  for (const old of Object.keys(all).slice(0, -40)) delete all[old];
  store.set('tune', all);
}
const keep = () => memory(S.p, { ti: S.ti, st: S.st, ram: S.ram, made: !!S.set, pin: S.pin });
/** The six numbers for what is chosen now. S.pin is the saved set the page was opened from, until another style or RAM is chosen. */
function numbers() {
  const id = TUNINGS[S.ti].id;
  if (S.pin && (S.pin.ti !== S.ti || S.pin.ram !== S.ram)) S.pin = null;
  return S.pin ? resume(S.an, id, S.st.off, S.pin) : build(S.an, id, S.st.off);
}
const isMine = p => !!S.mine && key(S.mine) === key(p);

// ------------------------------------------------------------------ pages

function go(hash) { if (location.hash === hash) return route(); location.hash = hash; if (location.hash !== hash) route(hash); }
function route(force) {
  const raw = (typeof force === 'string' ? force : location.hash).replace(/^#\/?/, ''), i = raw.indexOf('='), name = i < 0 ? raw : raw.slice(0, i);
  let arg = ''; try { arg = i < 0 ? '' : decodeURIComponent(raw.slice(i + 1)); } catch { /* broken link */ }
  if (name === 'phone') { const p = byKey(arg); if (p) return openPhone(p); }
  if (name === 'lab') return showLab();
  if (name === 'saved') return showSaved();
  showHome();
}
function show(v, title) {
  if (S.view === 'home') S.homeY = scrollY;
  if (S.view === 'lab') closeLab();
  if ($('#own').open) $('#own').close();
  S.job++; S.busy = false; S.stage.stopDrill(); $('#toast').classList.remove('on');
  for (const id of ['home', 'phone', 'lab', 'saved']) $('#' + id).hidden = id !== v;
  S.view = v; document.title = title ? title + ' | Zubair Sensi' : 'Zubair Sensi';
  scrollTo(0, v === 'home' ? S.homeY : 0);
}

// ------------------------------------------------------------------ home

function showHome() {
  show('home');
  S.stage.mount($('#home-stage')); S.stage.showRange(HOME); S.stage.drill();
  paintRest();
}
const row = (p, extra = {}) => h('a', { class: 'row', href: link(p), ...extra }, h('span', { class: 'slot' }, mini(p)), h('span', null, h('b', null, p.n), h('small', null, brief(p))), icon('next', 20));

function paintRest() {
  const recent = [...new Set(store.get('recent', []).map(byKey).filter(Boolean))].slice(0, 4);
  fill($('#rest'),
    recent.length > 0 && h('section', null, h('h2', null, 'Pichhle phone'), h('div', { class: 'list' }, recent.map(p => row(p)))),
    h('section', null, h('h2', null, 'Brand se chuno'), h('div', { class: 'brands' }, BRANDS.map(b => h('button', { type: 'button', onclick: () => { q.value = b; find(); $('#find').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); } }, b)))),
    h('a', { class: 'lab-card', href: '#/lab' }, h('h2', { style: { margin: 0 } }, 'Drag Lab'), h('p', null, 'Apna halka drag naapo. Sensitivity tumhare haath ke hisaab se set ho jayegi.'), icon('aim', 40)));
}

const q = $('#q'), results = $('#results');
let limit = 8, active = -1, timer;
const brandOf = t => BRANDS.find(b => b.toLowerCase() === t.toLowerCase());

function find() {
  const text = q.value.trim(); active = -1;
  $('#clear').hidden = !q.value; $('#mine-hint').hidden = true;
  if (!text || !S.index) { results.hidden = true; q.setAttribute('aria-expanded', 'false'); return; }
  const b = brandOf(text), name = b === 'iPhone' ? 'Apple' : b;
  const hits = b ? S.phones.filter(p => p.b === name).sort((x, y) => y.y.localeCompare(x.y)) : search(S.phones, S.index, text, limit + 1).map(r => r.p);
  list(hits, b ? `${b} ke ${hits.length} phone, naye pehle` : hits.length ? null : 'Is naam ka phone list me nahi mila.');
}
function list(hits, head) {
  results.hidden = false; q.setAttribute('aria-expanded', 'true');
  fill(results,
    head && h('p', { class: 'results-head' }, head),
    hits.slice(0, limit).map((p, i) => row(p, { role: 'option', id: 'r' + i, 'aria-selected': 'false' })),
    hits.length > limit && h('button', { type: 'button', class: 'row', onclick: () => { limit += 16; find(); } }, h('span', { class: 'slot' }, icon('search')), h('span', null, h('b', null, 'Aur phone dikhao'))),
    h('button', { type: 'button', class: 'row', onclick: () => askOwn({ n: brandOf(q.value.trim()) ? '' : q.value.trim() }) }, h('span', { class: 'slot' }, icon('edit')), h('span', null, h('b', null, 'Mera phone yahan nahi hai'), h('small', null, 'Screen size aur RAM khud bharo'))));
}
q.addEventListener('input', () => { limit = 8; active = -1; clearTimeout(timer); timer = setTimeout(find, 90); });
q.addEventListener('focus', () => { if (innerWidth < 900) setTimeout(() => $('#find').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }), 120); });
q.addEventListener('keydown', e => {
  const rows = $$('a.row', results);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    if (!rows.length) return; e.preventDefault();
    active = (active + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
    rows.forEach((r, i) => { r.classList.toggle('on', i === active); r.setAttribute('aria-selected', i === active); }); q.setAttribute('aria-activedescendant', rows[active].id); rows[active].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter') { const pick = active; clearTimeout(timer); if (pick < 0) find(); const r = $$('a.row', results)[Math.max(0, pick)]; if (r) { q.blur(); go(r.getAttribute('href')); } }
  else if (e.key === 'Escape') { q.value = ''; find(); }
});
$('#clear').append(icon('close')); $('#clear').addEventListener('click', () => { q.value = ''; find(); q.focus(); });

// ---- the phone in hand

function paintMine() {
  const b = $('#mine');
  if (S.mine) { b.className = 'row wide-btn mine'; fill(b, h('span', { class: 'slot' }, mini(S.mine)), h('span', null, h('small', null, 'Tumhara phone'), h('b', null, S.mine.n)), icon('next', 20)); }
  else fill(b, icon('phone'), 'Mera phone khud pehchano');
}
$('#mine').addEventListener('click', async () => {
  if (S.mine) return go(link(S.mine));
  const r = await whoAmI(S.phones, S.index), hint = $('#mine-hint');
  if (r.phone) { setMine(r.phone); return go(link(r.phone)); }
  if (r.choices?.length) { limit = 12; list(r.choices, 'Screen ke hisaab se in me se ek hai. Apna phone chuno:'); return; }
  hint.hidden = false;
  if (r.name) { hint.textContent = `Phone ka model ${r.name} hai, par list me nahi mila.`; askOwn(guessOwn(r)); } else { hint.textContent = 'Ye browser phone ka naam nahi batata. Upar naam likho.'; q.focus(); }
});
function setMine(p) { S.mine = p; store.set('mine', key(p)); $('#mine-hint').hidden = true; paintMine(); }
const guessOwn = r => { const f = r.facts || {}; return { n: r.name || '', s: f.inch, h: f.hz, r: f.w && f.h ? `${f.w}x${f.h}` : null, m: f.ram, mine: true }; };

// ---- details typed in by hand

const SPEED = [['Dheema', 'Lag karta hai', 95], ['Normal', 'Theek chalta hai', 330], ['Tez', 'Smooth chalta hai', 800], ['Bahut tez', 'Gaming ya flagship', 1900]];
function askOwn(o = {}) {
  const d = $('#own'), pick = (name, title, opts, on) => h('fieldset', null, h('legend', null, title), h('div', { class: 'chips' }, opts.map(([v, t, sub]) => h('label', { class: 'chip' }, h('input', { type: 'radio', name, value: v, checked: v === on }), h('span', null, t, sub && h('small', null, ' ' + sub))))));
  const near = (v, a) => v ? a.reduce((x, y) => Math.abs(y - v) < Math.abs(x - v) ? y : x) : null;
  const wide = o.r ? Math.min(...o.r.split('x').map(Number)) : 0;
  const form = h('form', { method: 'dialog', onsubmit: e => {
    e.preventDefault(); const f = new FormData(form), s = Math.min(12, Math.max(3.5, parseFloat(String(f.get('size')).replace(',', '.')) || 6.6)), n = String(f.get('name')).trim().slice(0, 40) || 'Mera phone', r = o.r && o.mine ? o.r : f.get('res'), [a, b] = r.split('x').map(Number);
    const p = { n, b: '', y: '2024', s, r, p: Math.round(Math.hypot(a, b) / s), h: +f.get('hz'), v: +f.get('speed'), m: [+f.get('ram')], own: 1 };
    store.set('own', [p, ...store.get('own', []).filter(x => x.n !== n)].slice(0, 8)); d.close(); if (o.mine) setMine(p); go(link(p));
  } },
    h('div', { class: 'head-row' }, h('h2', { id: 'own-title' }, 'Phone ki detail bharo'), h('button', { type: 'button', class: 'round', 'aria-label': 'Band karo', onclick: () => d.close() }, icon('close'))),
    h('label', null, h('span', null, 'Phone ka naam'), h('input', { name: 'name', type: 'text', maxlength: 40, value: o.n || '', autocomplete: 'off' })),
    h('label', null, h('span', null, 'Screen size (inch)'), h('input', { name: 'size', type: 'text', inputmode: 'decimal', value: o.s ? o.s.toFixed(1) : '6.6', required: true })),
    pick('hz', 'Refresh rate', [60, 90, 120, 144].map(v => [v, v + ' Hz']), near(o.h, [60, 90, 120, 144]) || 90),
    pick('res', 'Resolution', [['720x1600', 'HD+'], ['1080x2400', 'Full HD+'], ['1440x3200', '2K']], wide >= 1300 ? '1440x3200' : wide && wide < 1000 ? '720x1600' : '1080x2400'),
    pick('ram', 'RAM', [2, 3, 4, 6, 8, 12].map(v => [v, v + ' GB']), near(o.m, [2, 3, 4, 6, 8, 12]) || 4),
    pick('speed', 'Game kaisa chalta hai?', SPEED.map(([t, sub, v]) => [v, t, sub]), 330),
    h('button', { class: 'btn hot' }, 'Phone banao'));
  fill(d, form); if (!d.open) d.showModal();
}
$('#own').addEventListener('click', e => { if (e.target.id === 'own') e.target.close(); });

// ------------------------------------------------------------------ phone page

const P = {};                                        // live parts of the phone page
function openPhone(p) {
  const again = S.p && S.view === 'phone' && key(S.p) === key(p) && S.set;
  if (again) return;
  show('phone', p.n);
  const m = memory(p);
  Object.assign(S, { p, an: null, set: null, ti: m.ti || 0, st: { ...FRESH, ...m.st }, ram: m.ram && p.m?.includes(m.ram) ? m.ram : null, pin: m.pin || null, want: false, photo: null });
  store.set('recent', [key(p), ...store.get('recent', []).filter(k => k !== key(p))].slice(0, 6)); store.set('last', key(p));

  P.stage = h('div', { class: 'stage' }); P.photo = h('div', { class: 'photo', hidden: true }); P.credit = h('p', { class: 'credit' }); P.stamp = h('p', { class: 'stamp', 'aria-hidden': 'true' }, 'HEADSHOT');
  P.thumb = h('div', { class: 'thumb', hidden: true, 'aria-hidden': 'true' }, h('b'), h('span', null, 'Halka drag, 10 mm')); P.tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Picture' }); P.snap = h('button', { type: 'button', class: 'snap', hidden: true, 'aria-label': 'Asli photo dekho', onclick: () => tab('photo') });
  P.screen = h('div', { class: 'screen' }, P.stage, P.photo, P.snap, P.stamp, P.thumb, h('a', { class: 'round back', href: '#/home', 'aria-label': 'Wapas' }, icon('back')), P.tabs);
  P.bar = h('div', { class: 'bar' });
  P.result = h('section', { class: 'result', hidden: true }); P.tune = h('section', { class: 'tune', hidden: true }); P.extra = h('section', { hidden: true });
  P.facts = h('div', { class: 'table' }); P.about = h('p', { class: 'about' });
  P.ram = h('div', { class: 'chips ram' });
  const line = [inch(p) && inch(p) + '\u2033', p.h && p.h + ' Hz', (p.c || '').replace('MediaTek ', ''), !p.own && when(p)?.replace(/^(\w{3})\w+/, '$1')].filter(Boolean).join(' · ');
  fill($('#phone'),
    h('div', { class: 'phone-side' }, P.screen, P.credit, P.bar),
    h('div', { class: 'body' },
      h('section', { class: 'name' }, h('h1', null, p.n), h('p', null, line)),
      P.result, P.tune,
      h('section', null, h('h2', { style: { 'margin-bottom': '12px' } }, 'Phone ka analysis'), p.m?.length > 1 && P.ram, P.facts, P.about),
      P.extra,
      h('section', null, h('h2', { style: { 'margin-bottom': '12px' } }, 'Phone ki poori detail'), h('div', { class: 'sheets' }, sheet(p).map(t => h('dl', { class: 'table' }, h('h3', null, t.title), t.rows.map(([a, b, guess]) => h('div', null, h('dt', null, a), h('dd', null, String(b), guess ? h('small', null, 'andaza') : null)))))),
        h('p', { class: 'about' }, p.own ? 'Ye detail tumne khud bhari hai.' : p.id ? ['Source: ', h('a', { href: `https://phonedb.net/index.php?m=device&id=${p.id}`, target: '_blank', rel: 'noopener noreferrer' }, 'PhoneDB'), (p.x ? ' aur phone ke spec pages' : '') + '. RAM aur storage ke options jagah ke hisaab se alag ho sakte hain.'] : 'Source: phone ke spec pages. Kuch baatein market ke hisaab se alag ho sakti hain.'))));
  paintRam();
  S.stage.mount(P.stage); S.stage.showPhone(p); S.tab = 'phone'; paintTabs(); paintCredit();
  photo(p).then(r => { if (S.p !== p || !r) return; S.photo = r; fill(P.photo, r.img); r.img.alt = 'Photo: ' + p.n; const t = r.img.cloneNode(); t.alt = ''; fill(P.snap, t); paintTabs(); paintCredit(); });
  const made = m.made;
  check().then(ok => { if (ok && (S.want || made)) generate(); });
}

function paintRam() {
  const p = S.p; if (!(p.m?.length > 1)) return;
  const on = S.ram || S.live.ram || p.m[Math.floor((p.m.length - 1) / 2)];
  fill(P.ram, h('span', null, 'RAM'), p.m.map(v => h('button', { type: 'button', class: 'chip', 'aria-pressed': v === on ? 'true' : 'false', onclick: () => { S.ram = v; keep(); paintRam(); if (!S.busy) { S.an = analyse(p, { ram: v, live: S.live }); paintFacts(S.an, 9); if (S.set) generate({ quiet: true }); } } }, v + ' GB')));
}

function paintTabs() {
  const t = [S.set && ['head', 'Headshot'], ['phone', S.stage.flat ? 'Phone' : '3D phone'], S.photo && ['photo', 'Photo']].filter(Boolean);
  P.tabs.hidden = t.length < 2; S.stage.headroom = P.tabs.hidden ? 0 : 58;
  fill(P.tabs, t.map(([id, name]) => h('button', { type: 'button', 'aria-pressed': S.tab === id ? 'true' : 'false', onclick: () => tab(id) }, name)));
  P.snap.hidden = !(S.photo && S.tab === 'phone');
}
function paintCredit() {
  const p = S.p;
  if (S.tab === 'photo') fill(P.credit, 'Photo: ', h('a', { href: S.photo.page, target: '_blank', rel: 'noopener noreferrer' }, S.photo.by));
  else if (S.tab === 'phone') fill(P.credit, p.own ? 'Tumhari bhari hui detail se bana model.' : [S.stage.flat ? 'Picture asli naap se bani hai. ' : '3D model asli naap se bana hai, rang aur camera ka design andaza hai. ', !S.photo && h('a', { href: pictures(p), target: '_blank', rel: 'noopener noreferrer' }, 'Asli photo dekho')]);
  else fill(P.credit);
}
function tab(id) {
  if (S.tab === id) return; S.tab = id; P.photo.hidden = id !== 'photo'; P.thumb.hidden = id !== 'head';
  if (id === 'phone') { S.stage.stopDrill(); S.stage.showPhone(S.p); }
  if (id === 'head') replay(false);
  paintTabs(); paintCredit();
}
// turning the phone with a finger
{
  let x = null;
  const box = $('#phone');
  box.addEventListener('pointerdown', e => { if (S.tab === 'phone' && e.target.closest('.screen') && !e.target.closest('a,button')) x = e.clientX; });
  addEventListener('pointermove', e => { if (x == null) return; S.stage.rotate(e.clientX - x); x = e.clientX; });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { x = null; });
}

// ---- analysis

function paintFacts(an, upTo) {
  if (P.an !== an) {
    P.an = an;
    P.rows = an.factors.map(f => h('div', { class: 'fact' }, h('b', null, f.label), h('span', { class: 'v' }, f.value), h('small', null, f.why + (f.guess ? ' (andaza)' : '')), h('span', { class: 'push' }, h('i', { class: f.points < 0 ? 'down' : '', style: { '--n': 0 } }), h('em', null, signed(f.points)))));
    P.level = h('b'); P.sum = h('div', { class: 'sum' }, h('span', null, 'Aim response', P.level), h('span', null, `General (average phone ${BASE.general})`, h('b', null, Math.round(an.base.general))));
    fill(P.facts, h('div', { class: 'key', style: { 'padding-top': '14px' } }, h('span', null, 'Kya dekha'), h('span', { class: 'ends' }, h('span', null, 'kam'), h('span', null, 'zyada'))), P.rows, P.sum);
  }
  P.rows.forEach((r, i) => { const on = i < upTo; if (on && !r.classList.contains('on')) { r.classList.add('on'); $('i', r).style.setProperty('--n', Math.abs(an.factors[i].points) / Math.max(4, ...an.factors.map(f => Math.abs(f.points)))); } });
  P.sum.style.opacity = upTo > P.rows.length ? 1 : 0.35;
  P.level.textContent = upTo > P.rows.length ? an.level : '...';
}

/** Goes over the whole phone. Runs when a phone is opened and again on every refresh. */
async function check({ again = false } = {}) {
  const job = ++S.job, p = S.p, mine = isMine(p), f = mine ? facts() : null;
  S.busy = true; S.an = null; S.again = again; S.k = 0;
  if (S.tab !== 'phone') tab('phone');
  const live = {};
  if (f) { if (f.ram) live.ram = f.ram; if (f.saver) live.saver = true; if (f.temp >= 41) live.hot = f.temp; }
  if (mine && S.touch) live.touch = S.touch;
  const speed = mine ? measureHz(again ? 800 : 1300) : null;
  P.result.classList.add('wait');
  let an = analyse(p, { ram: S.ram, live });
  P.an = null; paintFacts(an, 0); paintBar();
  const lines = an.factors.filter(x => x.id !== 'saver' && x.id !== 'heat').map(x => x.value).concat(p.c || []);
  await S.stage.scan(calm() ? 0.4 : again ? 1.7 : 2.6, k => k >= 1 ? [] : lines.slice(0, Math.floor(k * (lines.length + 0.5))), k => {
    if (job !== S.job) return;
    S.k = k; paintProgress(); paintFacts(an, Math.floor(k * (an.factors.length + 0.6)));
  });
  if (job !== S.job) return false;
  let tip = '';
  if (speed) {
    const hz = await speed; if (job !== S.job) return false;
    if (hz && (p.hq || hz > p.h)) live.hz = hz; else if (hz && hz < p.h - 15) tip = `Screen abhi ${hz} Hz par chal rahi hai. Phone ki Display settings me ${p.h} Hz on karo.`;
  }
  S.live = live; S.busy = false; an = S.an = analyse(p, { ram: S.ram, live });
  paintFacts(an, 99);
  P.about.textContent = tip || (an.factors.some(x => x.guess) ? '"Andaza" wali cheez company nahi batati, isliye phone ke baaki parts se nikaali gayi hai.' : '');
  paintRam(); paintBar();
  return true;
}

// ---- bottom bar

function paintBar() {
  const done = S.set && !S.busy; P.bar.classList.toggle('done', !!done); P.bar.classList.toggle('busy', S.busy);
  if (done) return fill(P.bar, h('button', { type: 'button', class: 'btn hot', onclick: refresh }, icon('refresh'), h('span', null, 'Refresh')), h('button', { type: 'button', class: 'btn', onclick: copy }, icon('copy'), h('span', null, 'Copy')), h('button', { type: 'button', class: 'btn', onclick: share }, icon('share'), h('span', null, 'Share')));
  P.go = h('button', { type: 'button', class: 'btn hot', onclick: () => { sound.wake(); if (S.busy) { S.want = true; paintProgress(); } else generate(); } }, h('i'), h('span'));
  fill(P.bar, P.go); paintProgress();
}
function paintProgress() {
  if (!P.go?.isConnected || (S.set && !S.busy)) return;
  $('span', P.go).textContent = S.busy ? `${S.want ? 'Ban rahi hai' : S.again ? 'Phir se analyse' : 'Phone analyse'} ${Math.round(S.k * 100)}%` : 'Generate sensitivity';
  $('i', P.go).style.transform = `scaleX(${S.busy ? S.k : 0})`;
}

// ---- the numbers

function generate({ quiet = false } = {}) {
  if (!S.an) { S.want = true; return; }
  const before = S.set;
  S.set = numbers(); S.want = false; keep();
  P.result.classList.remove('wait'); if (P.result.hidden) buildResult();
  P.result.hidden = P.tune.hidden = P.extra.hidden = false;
  paintResult(before); paintBar();
  if (!quiet) { replay(true); if (scrollY > 40) scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); }
}

function buildResult() {
  P.sets = h('div', { class: 'chips scroll', role: 'radiogroup', 'aria-label': 'Tarika' }, TUNINGS.map((t, i) => h('button', { type: 'button', class: 'chip', role: 'radio', onclick: () => { S.ti = i; generate(); } }, t.name)));
  P.what = h('div', { class: 'what' }); P.count = h('p');
  P.save = h('button', { type: 'button', class: 'pill', style: { border: 0 }, onclick: save });
  P.sliders = {};
  const set = h('div', { class: 'set' }, SLIDERS.map(s => {
    const o = h('output', null, '0'), note = h('small', null, s.use), tr = h('div', { class: 'track' }, h('i'));
    P.sliders[s.id] = { o, note, tr, use: s.use };
    return h('div', { class: 'slider' }, h('div', null, h('span', null, h('b', null, s.name), note), o), tr);
  }));
  const sw = h('button', { type: 'button', role: 'switch', 'aria-checked': S.hundred ? 'true' : 'false', 'aria-label': '0 se 100 wale slider', onclick: () => { S.hundred = store.set('hundred', !S.hundred); sw.setAttribute('aria-checked', S.hundred); paintResult(null); } });
  fill(P.result,
    h('div', { class: 'head-row' }, h('h2', null, 'Headshot sensitivity'), P.save), set, P.sets, P.what,
    h('div', { class: 'switch' }, h('span', null, 'Game me slider 100 tak hi hai'), sw));
  P.said = h('p', { role: 'status' });
  fill(P.tune, h('h2', null, 'Game me khel kar batao'), P.said,
    h('div', { class: 'three' }, [['over', 'Head ke upar gaya'], ['under', 'Chest par ruk gaya'], ['ok', 'Head par laga']].map(([id, t]) => h('button', { type: 'button', onclick: () => correct(id) }, t))),
    h('a', { class: 'lab-card', href: '#/lab', style: { 'margin-top': '8px' } }, h('h3', null, 'Drag Lab me naapo'), h('p', null, 'Apna halka drag naap kar set ko apne haath ke hisaab se karo.'), icon('aim', 40)));
}

const games = () => { try { return native ? JSON.parse(native.games()) : []; } catch { return []; } };
const shown = v => S.hundred ? toHundred(v) : v;
function paintResult(before) {
  const T = TUNINGS[S.ti], w = dragWindow(S.an, S.set), fire = fireButton(S.an);
  $$('button', P.sets).forEach((b, i) => { b.setAttribute('aria-checked', i === S.ti ? 'true' : 'false'); if (i === S.ti && P.sets.scrollWidth > P.sets.clientWidth) P.sets.scrollTo({ left: b.offsetLeft - 60, behavior: calm() ? 'auto' : 'smooth' }); });
  fill(P.what, h('p', null, `${T.what} Best: ${T.best}.`), h('p', null, `Set ${S.ti + 1} / ${TUNINGS.length}. Hisaab se ${w.from.toFixed(0)} se ${w.to.toFixed(0)} mm ka drag head par rukta hai.`));
  for (const { id } of SLIDERS) {
    const x = P.sliders[id], v = shown(S.set[id]);
    count(x.o, v); x.tr.style.setProperty('--w', S.set[id] / MAX * 100 + '%');
    const was = before && before[id] !== S.set[id]; x.note.textContent = was ? 'pehle ' + shown(before[id]) : x.use; x.note.classList.toggle('was', !!was);
  }
  P.said.textContent = S.st.ok ? 'Badhiya. Ye set isi phone ke liye yaad rahega.' : S.st.taps || S.st.drag ? `Tumhare haath ke hisaab se Red Dot ${signed(S.st.off)} kiya hai. 2-3 match aur khelo.` : '2-3 match khelo, fir batao aim kahan ruki. Numbers usi hisaab se badlenge.';
  const hz = S.p.h || 60;
  fill(P.extra, h('h2', { style: { 'margin-bottom': '12px' } }, 'Game me ye bhi rakho'), h('dl', { class: 'table' }, [
    ['DPI', 'Default, mat badlo'], ['Aim Precision', 'Default'], ['Fire button size', fire + '%'], ['Graphics', 'Smooth'], ['High FPS', S.an.chip >= 38 ? 'High ya Max' : 'Normal, taaki frame na gire'], hz > 60 && ['Phone ki refresh rate', `${hz} Hz`],
  ].filter(Boolean).map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))),
    h('h3', { style: { margin: '22px 0 8px' } }, 'Kaise lagana hai'), h('ol', { class: 'steps' }, ['Free Fire kholo, Settings me jao.', 'Sensitivity kholo aur upar wale 6 number daalo.', 'Training me chest par aim rakho, FIRE button ko halka upar kheencho aur chhod do.'].map(t => h('li', null, t))),
    games().map(g => h('button', { type: 'button', class: 'btn', style: { 'margin-top': '12px', width: '100%' }, onclick: () => native.play(g.id) }, icon('aim'), h('span', null, g.name + ' kholo'))));
  paintSave();
}

function correct(what) {
  const before = S.set; S.st = nudge(S.st, what); buzz(12); sound.tick();
  S.set = numbers(); keep(); paintResult(before);
  if (what === 'ok') return toast('Set yaad rahega. Dost ko bhi bhejo.', ['Share', share]);
  const d = S.set.red - before.red;
  toast(d ? `Red Dot ${shown(before.red)} se ${shown(S.set.red)} kar diya.` : 'Is se aage number nahi jaate. Drag thoda badlo.');
}

/** The target again, this time with the drag that these numbers allow. */
function replay(first) {
  S.tab = 'head'; P.photo.hidden = true; P.thumb.hidden = false; paintTabs(); paintCredit();
  const y = landing(S.an, build(S.an, TUNINGS[S.ti].id, 0)); let stamp = first;
  const px = 10 * Math.max(screen.width, screen.height) / 150;       // 10 mm on a usual phone
  S.stage.showRange(RESULT); if (first) S.stage.rise();
  S.stage.drill({ y, from: 0.95, ondrag: k => P.thumb.style.setProperty('--pull', (k * px * 0.8).toFixed(1) + 'px'), onshot: hit => {
    if (!stamp || hit !== 'head') return; stamp = false;
    P.stamp.classList.remove('on'); void P.stamp.offsetWidth; P.stamp.classList.add('on'); sound.shot(); sound.ring(); buzz(30);
  } });
}

/** Looks at the phone again and makes the next set. */
async function refresh() {
  if (S.busy || !S.p) return;
  sound.wake(); scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
  if (await check({ again: true })) { S.ti = (S.ti + 1) % TUNINGS.length; generate(); }
}

// pulling the page down does the same
{
  let y0 = null, d = 0, dot;
  addEventListener('touchstart', e => { y0 = S.view === 'phone' && S.set && !S.busy && scrollY <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null; d = 0; }, { passive: true });
  addEventListener('touchmove', e => {
    if (y0 == null) return;
    d = e.touches[0].clientY - y0; if (d < 12 || scrollY > 0) { if (dot) dot.style.transform = ''; return; }
    dot ||= document.body.appendChild(h('div', { class: 'pull', 'aria-hidden': 'true' }, icon('refresh', 26)));
    dot.style.transform = `translateY(${Math.min(60, d * 0.42) - 36}px) rotate(${d * 2}deg)`; dot.style.opacity = d > 96 ? 1 : 0.6;
  }, { passive: true });
  addEventListener('touchend', () => {
    if (y0 == null) return; y0 = null;
    if (d > 96 && dot) { const x = dot; dot = null; x.style.transform = ''; x.classList.add('go'); setTimeout(() => x.remove(), 900); refresh(); } else if (dot) { dot.remove(); dot = null; }
  });
}

// ---- copy, share, save

async function toClipboard(t) {
  if (native) { native.copy(t); return true; }
  try { await navigator.clipboard.writeText(t); return true; } catch { /* older way */ }
  const a = h('textarea', { style: { position: 'fixed', opacity: 0 } }); a.value = t; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* no */ } a.remove(); return ok;
}
const asText = () => shareText(S.p, TUNINGS[S.ti], Object.fromEntries(SLIDERS.map(s => [s.id, shown(S.set[s.id])])), fireButton(S.an));
async function copy() { toast(await toClipboard(asText()) ? 'Sensitivity copy ho gayi.' : 'Copy nahi hua. Number screen se dekh lo.'); }

let sharing = false;
async function share() {
  if (sharing) return; sharing = true;
  try {
    const c = await shareCard(S.p, TUNINGS[S.ti], S.set, fireButton(S.an), S.stage.snapshot(S.p, 480, 560)), text = asText();
    if (native) { native.share(c.toDataURL('image/png').split(',')[1], text); return; }
    const blob = await new Promise(r => c.toBlob(r, 'image/png')), file = new File([blob], 'zubair-sensi.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file], text }); return; } catch (e) { if (e.name === 'AbortError') return; }
    showCard(blob, text);
  } catch { toast('Card nahi bana. Copy button se text bhej do.'); } finally { sharing = false; }
}
// The preview on claude.ai blocks normal downloads and offers its own way to save a file. Elsewhere this is null.
const saver = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;
function showCard(blob, text) {
  const d = $('#own'), url = URL.createObjectURL(blob), name = 'zubair-sensi.png', note = h('p', { class: 'about', role: 'status', hidden: true, style: { margin: 0 } });
  const viaClaude = async () => {
    try { const s = await Promise.race([saver, wait(2000)]); await s.save({ filename: name, data: blob }); d.close(); toast('Photo save ho gayi.'); }
    catch (e) { if (e?.code === 'declined') return; note.hidden = false; note.textContent = 'Yahan save nahi hua. Photo ko daba kar rakho aur save karo.'; }
  };
  const style = { flex: 1 };
  fill(d, h('form', { method: 'dialog' }, h('div', { class: 'head-row' }, h('h2', { id: 'own-title' }, 'Dost ko bhejo'), h('button', { class: 'round', 'aria-label': 'Band karo' }, icon('close'))), h('img', { src: url, alt: `${S.p.n} ki sensitivity ka card`, style: { width: '100%', 'border-radius': '12px', display: 'block' } }),
    h('div', { style: { display: 'flex', gap: '8px' } }, saver ? h('button', { type: 'button', class: 'btn hot', style, onclick: viaClaude }, 'Photo save') : h('a', { class: 'btn hot', style, href: url, download: name }, 'Photo save'), h('button', { type: 'button', class: 'btn', style, onclick: async () => { d.close(); toast(await toClipboard(text) ? 'Text copy ho gaya.' : 'Copy nahi hua.'); } }, 'Text copy')), note));
  if (!d.open) d.showModal(); d.scrollTop = 0; d.addEventListener('close', () => URL.revokeObjectURL(url), { once: true });
}

const saved = () => store.get('saved', []);
const sameSet = x => x.k === key(S.p) && SLIDERS.every(s => x.set[s.id] === S.set[s.id]);
function paintSave() { const on = saved().some(sameSet); fill(P.save, icon(on ? 'check' : 'save', 20), h('span', { style: { 'margin-left': '8px' } }, on ? 'Saved' : 'Save')); P.save.setAttribute('aria-pressed', on); }
function save() {
  const all = saved(), i = all.findIndex(sameSet);
  if (i >= 0) { all.splice(i, 1); toast('Saved se hata diya.'); } else { all.unshift({ k: key(S.p), n: S.p.n, ti: S.ti, st: S.st, ram: S.ram, set: S.set, at: Date.now() }); toast('Save ho gaya.', ['Dekho', () => go('#/saved')]); }
  store.set('saved', all.slice(0, 60)); paintSave();
}

function showSaved() {
  show('saved', 'Saved');
  const all = saved(), root = $('#saved');
  fill(root, h('h1', null, 'Saved sensitivity'), all.length ? h('div', { class: 'list' }, all.map(x => {
    const p = byKey(x.k), T = TUNINGS[x.ti] || TUNINGS[0];
    return h('div', { class: 'item' }, h('button', { type: 'button', class: 'row', onclick: () => { if (!p) return toast('Ye phone ab list me nahi hai.'); memory(p, { ti: x.ti, st: x.st, ram: x.ram, made: true, pin: { ti: x.ti, ram: x.ram, off: x.st?.off || 0, set: x.set } }); S.p = null; go(link(p)); } }, h('span', { class: 'slot' }, mini(p || {})), h('span', null, h('b', null, x.n), h('small', null, `${T.name}, ${new Date(x.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}`), h('span', { class: 'six' }, SLIDERS.map(s => shown(x.set[s.id])).join('  ')))),
      h('button', { type: 'button', class: 'round', 'aria-label': `${x.n} hatao`, onclick: () => { const now = saved(); store.set('saved', now.filter(y => y.at !== x.at)); showSaved(); toast('Hata diya.', ['Wapas lao', () => { store.set('saved', now); showSaved(); }]); } }, icon('trash')));
  })) : h('div', { class: 'empty' }, h('p', null, 'Abhi koi set save nahi hai. Phone chuno, sensitivity banao aur Save dabao.'), h('a', { class: 'btn hot', href: '#/home' }, 'Phone chuno')),
    all.length > 0 && h('p', { class: 'about' }, 'Number is order me hain: ' + SLIDERS.map(s => s.name).join(', ') + '.'));
}

// ------------------------------------------------------------------ drag test

function showLab() {
  const last = store.get('last', ''), p = S.p || S.mine || (last && byKey(last)) || null;
  show('lab', 'Drag Lab');
  openLab($('#lab'), {
    stage: S.stage, phone: p, mine: S.mine, an: p ? analyse(p, { ram: memory(p).ram, live: isMine(p) ? S.live : null }) : analyse({}), state: p ? { ...FRESH, ...memory(p).st } : { ...FRESH }, tuning: p ? TUNINGS[memory(p).ti || 0] : TUNINGS[0],
    onTouch: hz => { S.touch = hz; },
    onApply: st => { if (!p) { toast('Pehle apna phone chuno.'); return go('#/home'); } const m = memory(p); memory(p, { ti: m.ti || 0, ram: m.ram || null, st, made: true }); S.p = null; go(link(p)); },
  });
}

// ------------------------------------------------------------------ start

async function loadPhones() {
  const r = await fetch(new URL('../data/phones.json', import.meta.url));
  if (!r.ok) throw new Error('list ' + r.status);
  if (!r.body?.getReader) return r.json();
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; if (document.body.classList.contains('boot')) $('#load').textContent = `Phone list ${(n / 1e6).toFixed(1)} / ${(BYTES / 1e6).toFixed(1)} MB`; }
  return JSON.parse(await new Blob(parts).text());
}
async function makeStage() {
  try { const { Stage } = await import('./stage.js'); return new Stage(); } catch { const { Flat } = await import('./flat.js'); return new Flat(); }
}

async function opening(stage, data) {
  const o = $('#opening'); let ready = false; data.then(() => { ready = true; }, () => {});
  const flat = stage.flat || calm();
  let skip; const tapped = new Promise(r => { skip = r; }), tap = () => skip(); o.addEventListener('pointerdown', tap); addEventListener('keydown', tap);
  sound.wake();
  const at = { x: innerWidth / 2, y: innerHeight / 2 };
  if (flat) { o.classList.add('flat', 'play'); await Promise.race([wait(calm() ? 1300 : 1900), tapped]); }
  else {
    stage.mount($('#opening-stage')); o.classList.add('play');
    const run = stage.opening({ onthud: i => { sound.thud(i); buzz(8); }, onshot: () => { sound.shot(); sound.ring(); buzz(40); }, onstep: t => o.classList.toggle('line', t > 2.45 && t < 3.3) });
    tapped.then(() => run.skip()); $('#opening-stage').append(await run); o.classList.remove('line');
  }
  if (!ready) { o.classList.add('late'); await data; }   // slow internet: the list may still be on its way
  removeEventListener('keydown', tap);
  // the home page opens out of the crosshair
  const shell = $('#shell'); route(); document.body.classList.remove('boot'); shell.style.zIndex = 60;
  if (!flat && shell.animate) { const R = Math.hypot(innerWidth, innerHeight); await shell.animate([{ clipPath: `circle(0px at ${at.x}px ${at.y}px)` }, { clipPath: `circle(${R}px at ${at.x}px ${at.y}px)` }], { duration: 620, easing: 'cubic-bezier(.45, 0, .2, 1)' }).finished.catch(() => {}); }
  shell.style.zIndex = ''; o.remove();
}

async function start() {
  $('#sound').addEventListener('click', () => { const on = sound.toggle(); fill($('#sound'), icon(on ? 'sound' : 'mute')); $('#sound').setAttribute('aria-pressed', on); });
  fill($('#sound'), icon(sound.on ? 'sound' : 'mute')); $('#sound').setAttribute('aria-pressed', sound.on);
  paintMine();
  const data = loadPhones().then(list => { S.phones = list; S.index = buildIndex(list); });
  const fonts = Promise.race([Promise.all(['600 40px Teko', '400 16px Mukta'].map(f => document.fonts.load(f))), wait(2500)]).catch(() => {});
  data.catch(() => {});
  [S.stage] = await Promise.all([makeStage(), fonts]);
  window.zsUp = true; history.scrollRestoration = 'manual';
  const known = data.then(async () => {
    const last = store.get('mine'); if (last) { S.mine = byKey(last) || null; }
    if (!S.mine) { const r = await whoAmI(S.phones, S.index).catch(() => ({})); if (r.phone) S.mine = r.phone; }
    paintMine();
  });
  known.catch(() => {});
  try {
    // a reload on a phone's page means "look at my phone again": no opening, straight to the next set
    const reload = performance.getEntriesByType('navigation')[0]?.type === 'reload' && /^#\/?phone=/.test(location.hash);
    if (reload) {
      await known; const p = byKey(decodeURIComponent(location.hash.slice(location.hash.indexOf('=') + 1))), m = p && memory(p);
      if (m?.made) memory(p, { ...m, ti: ((m.ti || 0) + 1) % TUNINGS.length });
      route(); document.body.classList.remove('boot'); $('#opening').remove();
    } else { await Promise.race([data, wait(1500)]); await opening(S.stage, known); }
    addEventListener('hashchange', () => route());
  } catch (e) {
    console.error(e); $('#load').textContent = 'Phone list nahi khuli. Internet dekho aur app dobara kholo.'; document.body.classList.add('stuck');
  }
}
/** Back button of the Android app. false = nothing left to go back to, the app may close. */
window.zsBack = () => {
  if ($('#own').open) { $('#own').close(); return true; }
  if (!S.view) return false;
  if (S.view === 'home') { if (!q.value) return false; q.value = ''; find(); return true; }
  if (history.length > 1) history.back(); else go('#/home');
  return true;
};
window.zs = S;
start();
