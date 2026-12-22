// The set as text and as a picture to send to friends.
import { SLIDERS, MAX } from './engine.js';
import { LETTERS } from './letters.js';
import { inch } from './fmt.js';

export function shareText(p, tuning, set, fire) {
  return ['SENSI X ESPORTS by ZUBAIR', 'Headshot sensitivity', '', `Phone: ${p.n}`, `Set: ${tuning.name}`, '', ...SLIDERS.map(s => `${s.name}: ${set[s.id]}`), '', `Fire button: ${fire}%`, 'DPI: default (mat badlo)'].join('\n');
}

function wordmark(g, x, y, H, color) {
  let at = x;
  for (const c of 'ZUBAIR') {
    g.save(); g.translate(at, y + H); g.scale(H, -H); g.fillStyle = color;
    if (c === 'I') { g.fillRect(0.0623, 0, 0.2726, 0.64); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0.1986, 0.848, 0.152, 0, 7); g.fill(); } else for (const s of LETTERS[c].s) g.fill(new Path2D(s.join('')), 'evenodd');
    g.restore(); at += LETTERS[c].w * H;
  }
  return at;
}

/** 1080 x 1350 picture. shot = the 3D phone as a canvas, or null. */
export async function shareCard(p, tuning, set, fire, shot) {
  await Promise.all(['600 60px Teko', '400 30px Mukta', '600 30px Mukta'].map(f => document.fonts.load(f)));
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), M = 64;
  const text = (t, x, y, font, color, align = 'left') => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(t, x, y); };
  const box = (x, y, w, h, r, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.fill(); };
  const fit = (t, x, y, size, min, width, color) => { let s = size; do { g.font = `600 ${s}px Teko`; s -= 2; } while (g.measureText(t).width > width && s > min); g.fillStyle = color; g.textAlign = 'left'; g.fillText(t, x, y); return s; };
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#180f3d'); bg.addColorStop(0.42, '#100a27'); bg.addColorStop(1, '#0a0617'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const sun = g.createRadialGradient(W * 0.76, 330, 20, W * 0.76, 330, 520); sun.addColorStop(0, 'rgba(255, 106, 38,.75)'); sun.addColorStop(0.45, 'rgba(255, 90, 31,.24)'); sun.addColorStop(1, 'rgba(255, 90, 31,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, 900);
  if (shot) g.drawImage(shot, W - 500, 24, 480, 560);
  const end = wordmark(g, M - 4, M, 80, '#fff1e4'); text('SENSI X ESPORTS', end + 16, M + 80, '500 64px Teko', '#dcae99');
  text('Headshot sensitivity', M, 226, '600 38px Mukta', '#ffb489');
  // name in up to three lines
  const room = 530, ws = p.n.split(' '), lines = []; g.font = '600 116px Teko';
  for (const w of ws) { const l = lines[lines.length - 1]; if (l && g.measureText(l + ' ' + w).width < room) lines[lines.length - 1] = l + ' ' + w; else lines.push(w); }
  const size = lines.length > 2 ? 88 : 116; let y = 260 + size * 0.8;
  for (const l of lines.slice(0, 3)) { fit(l, M, y, size, 46, room, '#fff1e4'); y += size * 0.86; }
  const facts = [inch(p) && inch(p) + ' inch', p.h && p.h + ' Hz', (p.c || '').replace('MediaTek ', '')].filter(Boolean);
  text(facts.slice(0, 2).join(', '), M, y - size * 0.86 + 58, '400 36px Mukta', '#dcae99'); if (facts[2]) text(facts[2], M, y - size * 0.86 + 104, '400 36px Mukta', '#dcae99');
  // panel with the six numbers
  const top = 592; box(M - 20, top, W - 2 * M + 40, 594, 28, '#140e2d');
  text(tuning.name, M + 20, top + 80, '600 70px Teko', '#ff8a3d'); text(tuning.what, W - M - 20, top + 74, '400 32px Mukta', '#dcae99', 'right');
  SLIDERS.forEach((s, i) => {
    const cw = (W - 2 * M - 40 - 52) / 2, x = M + 20 + (i % 2) * (cw + 52), yy = top + 206 + Math.floor(i / 2) * 158;
    text(s.name, x, yy, '600 38px Mukta', '#fff1e4'); text(String(set[s.id]), x + cw, yy + 4, '600 108px Teko', '#fff1e4', 'right');
    box(x, yy + 28, cw, 18, 9, '#090615'); box(x, yy + 28, Math.max(18, cw * set[s.id] / MAX), 18, 9, '#ff5a1f'); box(x + cw * set[s.id] / MAX - 8, yy + 20, 16, 34, 6, '#fff1e4');
  });
  text(`Fire button ${fire}%, DPI default, Aim Precision Default`, W / 2, 1252, '600 36px Mukta', '#fff1e4', 'center');
  text('Unofficial fan app. Phone ki detail se calculate kiya gaya.', W / 2, 1306, '400 30px Mukta', '#dcae99', 'center');
  return c;
}
