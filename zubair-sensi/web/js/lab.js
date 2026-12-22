// Drag Lab: measures the player's own light drag in millimetres, then lets them shoot with the numbers it leads to.
import { h, fill, icon, toast, calm } from './dom.js';
import { build, landing, verdict, fromDrag, LIGHT_DRAG } from './engine.js';
import { mmPerPx, buzz } from './device.js';
import { sound } from './sound.js';

const VIEW = a => a > 1.4 ? { tall: 2.1, wide: 1.4, at: 1.42, ndcX: 0, ndcY: -0.02 } : { tall: 2.45, wide: 1.5, at: 1.42, ndcX: -0.14, ndcY: -0.02 };
const MEASURE = 3, SHOTS = 5;
let off = () => {};
export function closeLab() { off(); off = () => {}; }

/** Touch samples per second from the time stamps of one drag. */
export function samples(times) {
  const d = times.slice(1).map((t, i) => t - times[i]).filter(x => x > 0.4 && x < 40).sort((a, b) => a - b);
  return d.length < 12 ? null : Math.round(1000 / d[d.length >> 1]);
}

export function openLab(root, { stage, phone, mine, an, state, tuning, onTouch, onApply }) {
  closeLab();
  const mm = mmPerPx(mine), touch = matchMedia('(pointer: coarse)').matches;
  const title = h('h1'), text = h('p', { role: 'status' }), dots = h('div', { class: 'dots', 'aria-hidden': 'true' }), knob = h('b', null, 'FIRE'), fire = h('div', { class: 'fire', 'aria-hidden': 'true' }, knob);
  const pic = h('div', { class: 'stage' }), box = h('div', { class: 'lab-box' }, pic, h('div', { class: 'lab-top' }, title, text), dots, fire), end = h('div', { class: 'lab-end' });
  fill(root, box, end);
  stage.mount(pic); stage.showRange(VIEW); stage.clean(); stage.rise();
  let phase = 'measure', drags = [], hits = [], set = null, next = null, st = state, down = null, busy = false, best = null, timers = [];
  const later = (f, ms) => timers.push(setTimeout(f, calm() ? ms / 2 : ms));
  const say = (a, b) => { if (a != null) title.textContent = a; text.textContent = b; };
  const paint = () => { const n = phase === 'measure' ? MEASURE : SHOTS, got = phase === 'measure' ? drags.map(() => 'under') : hits; fill(dots, Array.from({ length: n }, (_, i) => h('i', { class: got[i] || '' }))); };

  function begin() {
    phase = 'measure'; drags = []; hits = []; busy = false; paint(); stage.aimAt(0, false); fill(end, note());
    say('Apna halka drag naapo', 'Screen ke neeche FIRE ko utna hi upar kheencho jitna game me kheenchte ho. 3 baar.');
  }
  const note = () => h('p', { class: 'about', style: { margin: 0 } }, !touch ? 'Ye test phone ki screen par karo. Mouse se drag ka naap sahi nahi aata.' : phone ? `Phone: ${phone.n}. ${mm.exact ? 'Naap is screen ke asli size se nikalta hai.' : 'Naap andaza hai, kyunki is screen ka asli size pata nahi.'}` : 'Phone chunne ke baad ye naap uski sensitivity me lagega.');

  function play() {
    phase = 'play'; hits = []; next = fromDrag(st, drags); set = build(an, tuning.id, next.off); paint(); stage.aimAt(0);
    say('Ab head par maaro', `5 goli. Wahi halka drag karo, naye number lage hue hain (Red Dot ${set.red}).`);
  }
  function finish() {
    phase = 'end'; const n = hits.filter(x => x === 'head').length, d = next.drag, before = build(an, tuning.id, st.off);
    say(`${SHOTS} me se ${n} head`, n >= 4 ? 'Ye set tumhare haath par baith gaya.' : n >= 2 ? 'Theek hai. Thodi practice se aur lagenge.' : 'Drag har baar alag ja raha hai. Ek jaisa halka drag karo aur phir se naapo.');
    const why = Math.abs(d - LIGHT_DRAG) < 1 ? 'bilkul normal hai' : d > LIGHT_DRAG ? 'normal 10 mm se lamba hai, isliye number kam kiye' : 'normal 10 mm se chhota hai, isliye number badhaye';
    fill(end, h('p', null, `Tumhara halka drag ${d.toFixed(1)} mm hai. Ye ${why}. Red Dot ${before.red} se ${set.red}.`),
      h('div', { class: 'btns' }, h('button', { type: 'button', class: 'btn hot', onclick: () => onApply(next) }, phone ? 'Ye setting lagao' : 'Phone chuno'), h('button', { type: 'button', class: 'btn', onclick: begin }, icon('refresh'), h('span', null, 'Phir se naapo'))), note());
    end.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'nearest' });
  }

  function release() {
    const up = Math.max(0, down.y0 - down.y) * mm.k, times = down.times; down = null; busy = true; knob.style.setProperty('--pull', '0px');
    if (up < 1.5) { busy = false; stage.aimAt(0, phase === 'play'); return say(null, 'Bahut chhota tha. FIRE ko pakad kar upar kheencho, fir chhodo.'); }
    const hz = mine && times.length ? samples(times) : null; if (hz && hz >= 58 && hz <= 1000 && (!best || hz > best)) { best = hz; onTouch(hz); }
    buzz(10);
    if (phase === 'measure') {
      drags.push(up); paint(); sound.shot(); say(null, `${drags.length}. drag: ${up.toFixed(1)} mm`);
      return later(() => { busy = false; if (drags.length >= MEASURE) play(); else say(null, `${up.toFixed(1)} mm. ${MEASURE - drags.length} baar aur.`); }, 750);
    }
    const y = landing(an, set, up), v = verdict(y); stage.aimAt(Math.min(y, 1.9)); stage.shoot(); sound.shot(); if (v === 'head') { sound.ring(); buzz(35); }
    hits.push(v); paint(); say(null, { head: 'Head!', over: 'Aim head ke upar nikal gayi.', under: 'Aim chest par ruk gayi.' }[v] + ` Drag ${up.toFixed(1)} mm.`);
    later(() => { stage.aimAt(0); busy = false; if (hits.length >= SHOTS) finish(); }, 1000);
  }
  const start = e => { if (busy || phase === 'end' || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); sound.wake(); down = { id: e.pointerId, y0: e.clientY, y: e.clientY, times: [] }; try { box.setPointerCapture(e.pointerId); } catch { /* fine */ } };
  const move = e => {
    if (!down || e.pointerId !== down.id) return; down.y = e.clientY;
    if (e.pointerType === 'touch') for (const c of e.getCoalescedEvents?.() || [e]) down.times.push(c.timeStamp);
    const px = Math.max(0, down.y0 - down.y); knob.style.setProperty('--pull', Math.min(px, 150) + 'px');
    if (phase === 'play') stage.aimAt(Math.min(landing(an, set, px * mm.k), 1.9));
  };
  const stop = e => { if (down && e.pointerId === down.id) release(); };
  box.addEventListener('pointerdown', start); box.addEventListener('pointermove', move); box.addEventListener('pointerup', stop); box.addEventListener('pointercancel', () => { down = null; knob.style.setProperty('--pull', '0px'); if (phase === 'play') stage.aimAt(0); });
  off = () => { timers.forEach(clearTimeout); stage.aimAt(0, true); };
  begin();
}
