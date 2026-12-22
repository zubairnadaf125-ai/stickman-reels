// The set as text and as a picture to send to friends.
import { SLIDERS, MAX } from './engine.js';
import { LETTERS } from './letters.js';
import { brief } from './fmt.js';

export function shareText(p, tuning, set, fire) {
  return ['ZUBAIR SENSI', 'Free Fire headshot sensitivity', '', `Phone: ${p.n}`, `Set: ${tuning.name}`, '', ...SLIDERS.map(s => `${s.name}: ${set[s.id]}`), '', `Fire button: ${fire}%`, 'DPI: default (mat badlo)'].join('\n');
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
  const fit = (t, x, y, size, min, width, color) => { let s = size; do { g.font = `600 ${s}px Teko`; s -= 2; } while (g.measureText(t).width > width && s > min); g.fillStyle = color; g.textAlign = 'left'; g.fillText(t, x, y); return s; };
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#3a0f0e'); bg.addColorStop(0.42, '#250a0c'); bg.addColorStop(1, '#16060a'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const sun = g.createRadialGradient(W * 0.76, 330, 20, W * 0.76, 330, 520); sun.addColorStop(0, 'rgba(255,106,38,.75)'); sun.addColorStop(0.45, 'rgba(255,90,31,.24)'); sun.addColorStop(1, 'rgba(255,90,31,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, 900);
  if (shot) { g.save(); g.globalCompositeOperation = 'lighten'; g.drawImage(shot, W - 520, 40, 480, 560); g.restore(); }
  const end = wordmark(g, M - 4, M, 74, '#fff1e4'); text('SENSI', end + 16, M + 74, '500 60px Teko', '#d9a793');
  text('Free Fire headshot sensitivity', M, 236, '600 34px Mukta', '#ffb489');
  // name in up to three lines
  const ws = p.n.split(' '), lines = []; g.font = '600 112px Teko';
  for (const w of ws) { const l = lines[lines.length - 1]; if (l && g.measureText(l + ' ' + w).width < 540) lines[lines.length - 1] = l + ' ' + w; else lines.push(w); }
  let y = 352; const size = lines.length > 2 ? 92 : 112; for (const l of lines.slice(0, 3)) { fit(l, M, y, size, 50, 540, '#fff1e4'); y += size * 0.84; }
  g.font = '400 27px Mukta'; const b = brief(p).split(' · ').slice(0, 3).join(', '); text(b, M, Math.max(y - 20, 480), '400 27px Mukta', '#d9a793');
  // panel with the six numbers
  const top = 600, ph = 560; g.fillStyle = '#2b0d10'; g.beginPath(); g.roundRect(M - 16, top, W - 2 * M + 32, ph, 26); g.fill();
  text(tuning.name, M + 24, top + 76, '600 64px Teko', '#ff8a3d'); text(tuning.what, W - M - 24, top + 70, '400 27px Mukta', '#d9a793', 'right');
  SLIDERS.forEach((s, i) => {
    const cw = (W - 2 * M - 48 - 44) / 2, x = M + 24 + (i % 2) * (cw + 44), yy = top + 196 + Math.floor(i / 2) * 148;
    text(s.name, x, yy, '600 32px Mukta', '#fff1e4'); text(String(set[s.id]), x + cw, yy + 4, '600 92px Teko', '#fff1e4', 'right');
    g.fillStyle = '#14060a'; g.beginPath(); g.roundRect(x, yy + 26, cw, 16, 8); g.fill();
    g.fillStyle = '#ff5a1f'; g.beginPath(); g.roundRect(x, yy + 26, Math.max(16, cw * set[s.id] / MAX), 16, 8); g.fill();
  });
  text(`Fire button ${fire}%   ·   DPI default   ·   Aim Precision Default`, W / 2, 1226, '600 30px Mukta', '#fff1e4', 'center');
  text('Phone ki detail se calculate kiya gaya. Unofficial fan app.', W / 2, 1282, '400 25px Mukta', '#d9a793', 'center');
  return c;
}
