// Stand-in for the 3D stage on phones without WebGL 2: the same controls, drawn as a flat picture.
import { mini } from './dom.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (n, o = {}, ...kids) => { const e = document.createElementNS(NS, n); for (const k in o) e.setAttribute(k, o[k]); e.append(...kids); return e; };
const io = k => k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;

export class Flat {
  constructor() {
    this.flat = true; this.tasks = [];
    this.el = document.createElement('div'); this.el.className = 'gl flat'; this.el.setAttribute('aria-hidden', 'true');
    // figure: chest at y=0, head centre at y=-62 (the same proportions as in 3D)
    this.cross = el('g', { class: 'flat-cross' }, el('circle', { r: 13, fill: 'none', 'stroke-width': 1.6 }), el('circle', { r: 1.5, class: 'dot' }), el('path', { d: 'M-24 0h8M16 0h8M0 -24v8M0 16v8', 'stroke-width': 1.6 }));
    this.head = el('ellipse', { cx: 0, cy: -62, rx: 16, ry: 19.5, fill: '#fff1e4' });
    this.figure = el('g', {}, el('path', { d: 'M-37 57C-46 35-48 20-48 5C-48-12-42-22-30-26C-20-29-12-31-10-46L10-46C12-31 20-29 30-26C42-22 48-12 48 5C48 20 46 35 37 57Z', fill: '#e2461a' }), el('circle', { r: 15, fill: 'none', stroke: '#ffd9c2', 'stroke-width': 1.5 }), el('circle', { r: 4.5, fill: '#ffd9c2' }), this.head, el('circle', { cx: 0, cy: -62, r: 11.5, fill: 'none', stroke: '#ffd23f', 'stroke-width': 2.4 }), this.cross);
    this.range = el('svg', { viewBox: '-90 -95 180 150', preserveAspectRatio: 'xMidYMid meet' }, this.figure);
    this.phoneBox = document.createElement('div'); this.phoneBox.className = 'flat-phone';
    this.aimAt(0);
  }
  mount(box) { this.box = box; box.prepend(this.el); }
  loop() { if (this.id) return; let last = performance.now(); const f = t => { const dt = Math.min(0.05, (t - last) / 1000); last = t; for (const x of [...this.tasks]) x(dt); this.id = this.tasks.length ? requestAnimationFrame(f) : 0; }; this.id = requestAnimationFrame(f); }
  tween(sec, fn) { let t = 0; return new Promise(done => { const s = dt => { t += dt; const k = Math.min(1, t / sec); fn(k, t); if (k >= 1) { this.tasks = this.tasks.filter(x => x !== s); done(); } }; this.tasks.push(s); this.loop(); }); }
  showRange(framing) { const f = framing(1.2); this.view = 'range'; this.el.replaceChildren(this.range); this.range.setAttribute('viewBox', f.ndcX > 0.1 ? '-150 -95 220 170' : '-95 -125 190 190'); }
  rise() { return this.tween(0.5, k => { this.figure.style.opacity = k; }); }
  drill({ y = 1, from = 0.7, every = 4.6, ondrag, onshot } = {}) {
    this.stopDrill(); let t = from, shot = false;
    this._drill = dt => { if (this.view !== 'range') return; t += dt; if (t >= every) { t -= every; shot = false; } const k = Math.min(1, Math.max(0, (t - 1.7) / 0.42)); this.aimAt(t < 0.9 && !shot ? y * (1 - io(Math.min(1, t / 0.8))) : y * io(k)); ondrag?.(t < 1.7 ? 0 : k, t); if (t > 2.35 && !shot) { shot = true; onshot?.(this.shoot()); } };
    this.tasks.push(this._drill); this.loop();
  }
  stopDrill() { this.tasks = this.tasks.filter(x => x !== this._drill); this._drill = null; }
  aimAt(y, show = true) { this.y = y; this.cross.setAttribute('transform', `translate(0 ${-62 * y})`); this.cross.style.display = show ? '' : 'none'; this.cross.classList.toggle('on', y > 0.71 && y < 1.29); }
  shoot() { const hit = this.y > 0.71 && this.y < 1.29 ? 'head' : this.y < 0.55 && this.y > -0.8 ? 'body' : 'miss'; if (hit === 'head') { this.head.setAttribute('fill', '#ffd23f'); setTimeout(() => this.head.setAttribute('fill', '#fff1e4'), 260); } return hit; }
  clean() {}
  showPhone(p) { this.view = 'phone'; this.phoneBox.replaceChildren(mini(p, 210)); this.el.replaceChildren(this.phoneBox); }
  rotate() {}
  scan(sec, lines, onstep) { this.phoneBox.classList.add('scan'); return this.tween(sec, onstep).then(() => this.phoneBox.classList.remove('scan')); }
  snapshot() { return null; }
}
