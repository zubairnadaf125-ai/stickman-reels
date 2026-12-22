// Turns one record of the phone list into lines people can read. Unknown things are left out, guesses are marked.
import { screenSize } from './engine.js';

const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ONE = new Set(['Apple', 'Samsung', 'Google', 'Sony', 'OnePlus', 'Nothing']);

export const inch = p => p.s ? (ONE.has(p.b) || Number.isInteger(p.s * 10) ? p.s.toFixed(1) : p.s.toFixed(2)) : null;
export const when = p => { const [y, m] = (p.y || '').split('-'); return y ? (m ? MONTH[+m - 1] + ' ' : '') + y : null; };
export const ram = p => p.m && p.m.length ? (p.m.length > 1 ? p.m.join(' / ') : p.m[0]) + ' GB' : null;
/** 380 (thousand points) -> "3.8 lakh" */
export const lakh = v => v ? (v < 100 ? Math.round(v) + ' hazaar' : (v / 100).toFixed(v < 1000 ? 1 : 0) + ' lakh') : null;

/** One line under a name in lists. */
export const brief = p => [!p.own && (p.y || '').slice(0, 4), inch(p) && inch(p) + '\u2033', p.h && p.h + ' Hz', (p.c || '').replace('MediaTek ', '')].filter(Boolean).join(' · ');

const sharp = p => { const a = Math.min(...p.r.split('x').map(Number)); return a >= 2160 ? '4K' : a >= 1440 ? 'QHD+' : a >= 1080 ? 'Full HD+' : a >= 720 ? 'HD+' : a >= 540 ? 'qHD' : 'WVGA'; };
const long = p => { const [a, b] = p.r.split('x').map(Number); return Math.max(a, b) / Math.min(a, b) > 1.8; };
const list = (a, u) => a.length > 1 ? `${a.slice(0, -1).join(', ')} ya ${a[a.length - 1]} ${u}` : `${a[0]} ${u}`;
const CORES = { octa: '8 core', hexa: '6 core', quad: '4 core', dual: '2 core', single: '1 core', deca: '10 core', hepta: '7 core' };
const VIDEO = { '8K': '8K tak', '4K': '4K tak', FHD: 'Full HD (1080p)', HD: 'HD (720p)' };
const gb = v => v >= 1024 ? v / 1024 + ' TB' : v < 1 ? v * 1024 + ' MB' : v + ' GB';

/** Everything known about the phone: [{ title, rows: [[label, value, guess]] }] */
export function sheet(p) {
  const out = [], add = (title, ...rows) => { const r = rows.filter(x => x && x[1] != null && x[1] !== '' && x[1] !== false); if (r.length) out.push({ title, rows: r }); };
  const lcd = p.r && p.s && screenSize(p), res = p.r && p.r.split('x').map(Number);
  const mm = [p.l, p.w, p.t].filter(Boolean).map(v => +v.toFixed(1));
  add('Screen',
    ['Size', inch(p) && inch(p) + ' inch'],
    ['Resolution', res && `${Math.min(...res)} × ${Math.max(...res)} (${long(p) ? sharp(p) : sharp(p).replace('+', '')})`, p.rq],
    ['Refresh rate', p.h && p.h + ' Hz', p.hq],
    ['Touch sampling', p.tr && p.tr + ' Hz'],
    ['Pixel density', p.p && p.p + ' ppi', p.rq],
    ['Panel', p.d],
    ['Glass', p.gl],
    ['Front camera ki jagah', { hole: 'Punch hole', notch: 'Notch' }[p.cut]],
    ['Screen ka naap', lcd && `${Math.round(lcd.short)} × ${Math.round(lcd.long)} mm`]);
  add('Performance',
    ['Chip', p.c],
    ['Chip ka model', p.cc && p.cc !== p.c && !(p.c || '').includes(p.cc) && p.cc],
    ['Chip banavat', p.nm && p.nm + ' nm'],
    ['CPU', [CORES[p.co], p.ck && p.ck.toFixed(1) + ' GHz tak'].filter(Boolean).join(', ')],
    ['GPU', p.g && p.g !== 'N/A' && p.g],
    ['Speed (AnTuTu)', lakh(p.v), 1],
    ['RAM', p.m && p.m.length && p.m.map(gb).join(' / ')],
    ['RAM type', p.mt && p.mt !== 'LPDDR' && p.mt.replace('4x', '4X')],
    ['Storage', p.st && p.st.length && p.st.map(gb).join(' / ')],
    ['Storage type', p.sf],
    ['Memory card', p.sd && 'Lagta hai'],
    ['Launch software', p.os]);
  add('Camera',
    ['Back camera', p.cm && p.cm.length && p.cm.join(' + ') + ' MP'],
    ['Front camera', p.fc && p.fc + ' MP'],
    ['Video', VIDEO[p.vr]]);
  add('Battery',
    ['Capacity', p.bt && p.bt + ' mAh']);
  add('Body',
    ['Lambai × chaudai × motai', mm.length === 3 && mm.join(' × ') + ' mm'],
    ['Vajan', p.wt && p.wt + ' g'],
    ['Paani aur dhool', p.ip],
    ['Fingerprint', { screen: 'Screen ke andar', body: 'Body par' }[p.fp]],
    ['Headphone jack', p.jk && 'Hai'],
    ['Speaker', { stereo: 'Stereo (2)', mono: 'Mono (1)' }[p.sp]]);
  add('Network aur baaki',
    ['Network', p.g5 ? '5G' : (p.y || '') >= '2020' && !p.own ? '4G' : null],
    ['Bluetooth', p.bl],
    ['NFC', p.nf && 'Hai'],
    ['Gyroscope', p.gy && 'Hai'],
    ['IR remote', p.ir && 'Hai'],
    ['Launch', when(p)],
    ['Model number', p.k && p.k.length && p.k.slice(0, 5).join(', ')]);
  return out;
}
export { list };
