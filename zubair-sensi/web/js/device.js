// The phone in the player's hand: what it is called, how fast its screen runs, how big a millimetre is on it.
import { byCode } from './search.js';
import { screenSize } from './engine.js';

/** Bridge of the Android app (see android/). Missing in a normal browser. */
export const native = window.ZS || null;
const RATES = [30, 45, 48, 60, 72, 75, 90, 96, 120, 144, 165, 180, 185, 240];

export function facts() {
  if (!native) return null;
  try { return JSON.parse(native.device()); } catch { return null; }
}

/**
 * Finds this phone in the list.
 * -> { phone } when it is certain, { choices } when several fit, { name } when it is known but not in the list, {} when unknown
 */
export async function whoAmI(phones, index) {
  const f = facts();
  if (f) {
    const phone = byCode(phones, index, f.model, f.brand) || byCode(phones, index, f.name || '', f.brand) || byCode(phones, index, f.device || '', f.brand);
    return phone ? { phone, facts: f } : { name: [f.brand, f.model].filter(Boolean).join(' '), facts: f };
  }
  const ua = navigator.userAgent;
  let model = '';
  try { model = (await navigator.userAgentData?.getHighEntropyValues?.(['model']))?.model || ''; } catch { /* not allowed here */ }
  if (!model) model = (ua.match(/Android[^;)]*;\s*(?:[a-z]{2}[-_][a-zA-Z]{2};\s*)?([^;)]+?)(?:\s+Build\/[^;)]*)?[;)]/) || [])[1] || '';
  if (model && !/^K$|^wv$|^rv:|^Mobile$/i.test(model)) {
    const phone = byCode(phones, index, model);
    return phone ? { phone } : { name: model };
  }
  if (/iPhone/.test(ua)) {
    const k = devicePixelRatio || 1, a = Math.round(Math.min(screen.width, screen.height) * k), b = Math.round(Math.max(screen.width, screen.height) * k);
    const near = (x, y) => Math.abs(x - y) <= y * 0.012;
    const choices = phones.filter(p => p.b === 'Apple' && p.r && (([c, d]) => near(a, c) && near(b, d))(p.r.split('x').map(Number))).sort((x, y) => y.y.localeCompare(x.y));
    return choices.length === 1 ? { phone: choices[0] } : { choices };
  }
  return {};
}

/** Real refresh rate of the screen right now, from the time between frames. null when it cannot be told. */
export function measureHz(ms = 900) {
  return new Promise(done => {
    const d = []; let last = 0, t0 = 0;
    const end = () => {
      if (d.length < 20) return done(null);
      d.sort((a, b) => a - b);
      const hz = 1000 / d[Math.floor(d.length * 0.3)], near = RATES.reduce((a, b) => Math.abs(b - hz) < Math.abs(a - hz) ? b : a);
      done(Math.abs(near - hz) / near < 0.07 ? near : null);
    };
    const f = t => { t0 ||= t; if (last && t > last) d.push(t - last); last = t; t - t0 < ms ? requestAnimationFrame(f) : end(); };
    requestAnimationFrame(f);
    setTimeout(() => { if (!last) done(null); }, ms + 1500);
  });
}

/** Millimetres per page pixel. Exact when the phone in hand is known, otherwise the usual value for phones or monitors. */
export function mmPerPx(mine) {
  const css = Math.max(screen.width, screen.height);
  if (mine && mine.s && mine.r && css) return { k: screenSize(mine).long / css, exact: true };
  return { k: matchMedia('(pointer: coarse)').matches ? 1 / 6.3 : 25.4 / 96, exact: false };
}
export const buzz = ms => { try { native ? native.vibrate(ms) : navigator.vibrate?.(ms); } catch { /* no motor */ } };
