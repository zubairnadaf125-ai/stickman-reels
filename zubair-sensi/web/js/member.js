// Membership without a server. The owner signs "this phone, until this day" with a private key; the app checks it with the public key.
// So a code works on one phone only and nobody can make codes from what is inside the app.
import { store } from './store.js';
import { native } from './device.js';
import { PLAN } from './plan.js';

export const plan = globalThis.zsPlan || PLAN;                 // zsPlan: tests only
export const on = !!(plan.qr && plan.contact);
const EC = { name: 'ECDSA', namedCurve: 'P-256' }, SIGN = { name: 'ECDSA', hash: 'SHA-256' }, ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const utf = s => new TextEncoder().encode(s);
const pack = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const jwk = d => ({ kty: 'EC', crv: 'P-256', x: plan.key.x, y: plan.key.y, ...(d && { d }) });
const text = (phone, day) => utf(`sensix|${phone}|${day}`);
export const dayOf = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
export const niceDay = n => new Date(Math.floor(n / 10000), Math.floor(n / 100) % 100 - 1, n % 100).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

/** Eight characters that stand for this phone. The Android ID behind them cannot be read back from the code. */
let mine;
export async function phoneCode() {
  if (mine) return mine;
  let id = ''; try { id = native?.id?.() || ''; } catch { /* older app */ }
  if (!id) id = store.get('pid') || store.set('pid', [...crypto.getRandomValues(new Uint8Array(12))].join('.'));
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', utf('sensix:' + id))); let s = '';
  for (let i = 0; i < 8; i++) s += ABC[b[i] % ABC.length];
  return mine = s.slice(0, 4) + '-' + s.slice(4);
}
export const cleanPhone = s => { const m = String(s).toUpperCase().match(/\b([2-9A-HJKMNP-Z]{4})[-\s]?([2-9A-HJKMNP-Z]{4})\b/); return m ? m[1] + '-' + m[2] : ''; };

async function good(code, phone) {
  const m = String(code).replace(/\s+/g, '').match(/SX1\.(\d{8})\.([\w-]{86})/); if (!m) return 0;
  try {
    const key = await crypto.subtle.importKey('jwk', jwk(), EC, false, ['verify']);
    return await crypto.subtle.verify(SIGN, key, unpack(m[2]), text(phone, m[1])) ? +m[1] : 0;
  } catch { return 0; }
}
let until = 0, boss = '';
/** Setting the phone's date back does not bring a finished membership back. */
const today = () => { const t = Math.max(dayOf(new Date()), store.get('seen', 0)); if (t !== store.get('seen', 0)) store.set('seen', t); return t; };
export const member = () => !on || !!boss || until >= today();
export const till = () => until;
export const owner = () => !!boss;

export async function start() {
  if (!on) return;
  until = await good(store.get('code', ''), await phoneCode());
  if (store.get('boss')) await enter(store.get('boss'));
}
/** What was typed in the code box. -> 'ok' | 'owner' | 'old' | 'bad' */
export async function enter(typed) {
  const o = String(typed).replace(/\s+/g, '').match(/OWNER\.([\w-]{43})/);
  if (o) {
    try { const c = await sign(o[1], 'TEST-TEST', 20000101); if (!await good(c, 'TEST-TEST')) return 'bad'; } catch { return 'bad'; }
    boss = o[1]; store.set('boss', 'OWNER.' + boss); return 'owner';
  }
  const day = await good(typed, await phoneCode()); if (!day) return 'bad';
  if (day < today()) return 'old';
  if (day > until) { until = day; store.set('code', String(typed)); }
  return 'ok';
}
async function sign(d, phone, day) {
  const key = await crypto.subtle.importKey('jwk', jwk(d), EC, false, ['sign']);
  return `SX1.${day}.${pack(await crypto.subtle.sign(SIGN, key, text(phone, day)))}`;
}
/** Owner only: a code for one phone. */
export async function issue(phone, months = 1) {
  const d = new Date(); d.setDate(d.getDate() + plan.days * months); const day = dayOf(d);
  return { code: await sign(boss, phone, day), day };
}
export const payLink = () => plan.upi ? `upi://pay?pa=${encodeURIComponent(plan.upi)}&pn=${encodeURIComponent(plan.name || 'Sensi X')}&am=${plan.price}&cu=INR&tn=${encodeURIComponent('Sensi X membership')}` : '';
