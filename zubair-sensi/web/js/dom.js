// Small helpers for building the page. Text always goes in as text, never as HTML.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const s in v) e.style.setProperty(s, v[s]);
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(3).filter(k => k != null && k !== false));
  return e;
}
export const fill = (el, ...kids) => { el.replaceChildren(...kids.flat(3).filter(k => k != null && k !== false)); return el; };

const PATHS = {
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.3 15.3 20 20',
  close: 'M6 6l12 12M18 6 6 18',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  refresh: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3L20 9.4M20 4.5v4.9h-4.9',
  copy: 'M9 9h10v11H9zM15 9V4H5v11h4',
  share: 'M12 15V4M7.5 8 12 3.5 16.500 8M5 13v7h14v-7',
  save: 'M7 4h10v16l-5-4-5 4z',
  trash: 'M5 7h14M9.500 7V4.500h5V7M7 7l.8 13h8.400L17 7',
  sound: 'M5 9.500v5h3.500L13 18.500v-13L8.500 9.500zM16 9.200a4 4 0 0 1 0 5.600M18.300 6.800a7.400 7.400 0 0 1 0 10.400',
  mute: 'M5 9.500v5h3.500L13 18.500v-13L8.500 9.500zM16.500 9.700l4.500 4.600M21 9.700l-4.500 4.600',
  phone: 'M8 3h8a1.500 1.500 0 0 1 1.500 1.500v15A1.500 1.500 0 0 1 16 21H8a1.500 1.500 0 0 1-1.500-1.500v-15A1.500 1.500 0 0 1 8 3ZM10.500 18h3',
  aim: 'M12 5.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13ZM12 2v5M12 17v5M2 12h5M17 12h5',
  edit: 'M5 19l1-4L16.500 4.500l3 3L9 18zM14.500 6.500l3 3',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z',
  check: 'M5 12.500l4.500 4.500L19 7.500',
};
export function icon(name, size = 22) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  for (const [k, v] of [['viewBox', '0 0 24 24'], ['width', size], ['height', size], ['class', 'ic'], ['aria-hidden', 'true']]) s.setAttribute(k, v);
  p.setAttribute('d', PATHS[name]); s.append(p);
  return s;
}
/** Front of a phone with its real proportions, for lists. */
export function mini(p, H = 44) {
  const [a, b] = (p.r || '1080x2400').split('x').map(Number), k = Math.min(1, Math.max(0.4, Math.min(a, b) / Math.max(a, b)));
  const old = (p.y || '2020') < '2018' && !p.cut, w = Math.round((H - (old ? 14 : 5)) * k + 4), NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
  const add = (n, o) => { const e = document.createElementNS(NS, n); for (const i in o) e.setAttribute(i, o[i]); s.append(e); };
  for (const [i, v] of [['viewBox', `0 0 ${w} ${H}`], ['width', w], ['height', H], ['class', 'mini'], ['aria-hidden', 'true']]) s.setAttribute(i, v);
  add('rect', { x: 0.75, y: 0.75, width: w - 1.5, height: H - 1.5, rx: old ? 3 : 4.5, class: 'mini-body' });
  add('rect', { x: 2.5, y: old ? 7 : 2.75, width: w - 5, height: H - (old ? 14 : 5.5), rx: old ? 0.5 : 2.8, class: 'mini-screen' });
  if (p.cut === 'hole') add('circle', { cx: w / 2, cy: 5.6, r: 1.1, class: 'mini-cut' });
  if (p.cut === 'notch') add('rect', p.b === 'Apple' ? { x: w / 2 - 4, y: 2.4, width: 8, height: 2.6, rx: 1.2, class: 'mini-cut' } : { x: w / 2 - 1.7, y: 2.4, width: 3.4, height: 2.6, rx: 1.3, class: 'mini-cut' });
  if (old && p.b === 'Apple') add('circle', { cx: w / 2, cy: H - 3.7, r: 1.7, class: 'mini-home' });
  return s;
}

let timer;
/** Short message above the bottom bar. action = [label, fn] */
export function toast(text, action) {
  const t = $('#toast'); clearTimeout(timer);
  fill(t, h('span', null, text), action && h('button', { type: 'button', onclick: () => { t.classList.remove('on'); action[1](); } }, action[0]));
  t.classList.add('on'); timer = setTimeout(() => t.classList.remove('on'), action ? 6000 : 2800);
}

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts a number up or down in the element. */
export function count(el, to, ms = 800, from = +el.textContent || 0) {
  cancelAnimationFrame(el._c);
  if (calm() || document.hidden || from === to) { el.textContent = to; return; }
  const t0 = performance.now(), step = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - (1 - k) ** 3; el.textContent = Math.round(from + (to - from) * e); if (k < 1) el._c = requestAnimationFrame(step); };
  el._c = requestAnimationFrame(step);
}
