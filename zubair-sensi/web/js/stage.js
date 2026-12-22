// One canvas and one renderer for the whole app. The canvas moves to whichever box needs a picture.
import { THREE, clamp, lerp, ease, studio } from './kit.js';
import { Range, INTRO, HEADY } from './range.js';
import { Phone3D } from './phone3d.js';

export class Stage {
  constructor() {
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
    r.setClearColor(0x1a070a, 1);
    this.el = r.domElement; this.el.className = 'gl'; this.el.setAttribute('aria-hidden', 'true');
    this.env = studio(r);
    this.range = new Range(this.env);
    this.view = this.range; this.dpr = Math.min(devicePixelRatio || 1, 2); this.slow = 0; this.tasks = []; this.tweens = 0;
    this.ro = new ResizeObserver(() => this.size());
    this.io = new IntersectionObserver(e => { this.seen = e[e.length - 1].isIntersecting; this.kick(); });
    this.io.observe(this.el);
    document.addEventListener('visibilitychange', () => this.kick());
    this.el.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    this.el.addEventListener('webglcontextrestored', () => { this.lost = false; this.kick(); });
    this.loop = this.loop.bind(this);
  }
  /** The phone scene is made when it is needed for the first time. */
  get phone() { return this._phone ||= new Phone3D(this.env); }

  mount(box) {
    if (this.box === box) return;
    if (this.box) this.ro.unobserve(this.box);
    this.box = box; box.prepend(this.el); this.ro.observe(box); this.size();
  }
  size() {
    const w = this.box.clientWidth, h = this.box.clientHeight;
    if (!w || !h) return;
    if (w === this.w && h === this.h && this.dpr === this.was) return;
    this.w = w; this.h = h; this.was = this.dpr; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.aim(); this.draw(0); this.kick();
  }
  get visible() { return this.seen !== false && !document.hidden && !this.lost && !!this.box; }
  /** Starts the loop when there is something to see, or something that must finish (the scan goes on while the player scrolls down). */
  kick() { if (!this.id && (this.visible || this.tweens)) { this.last = performance.now(); this.id = requestAnimationFrame(this.loop); } }
  loop(ms) {
    this.id = 0;
    if (!this.visible && !this.tweens) return;
    const raw = (ms - this.last) / 1000, dt = clamp(raw, 0, 0.05); this.last = ms; this.id = requestAnimationFrame(this.loop);
    if (!this.visible) return this.step(dt);
    // weak phones: fewer pixels instead of fewer frames
    if (raw > 0.03) this.slow++; else this.slow = Math.max(0, this.slow - 0.5);
    if (this.slow > 28 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr * 0.75); this.slow = 0; this.size(); }
    this.draw(dt);
  }
  step(dt) { for (const f of [...this.tasks]) f(dt); }
  draw(dt) {
    if (!this.w) return;
    this.step(dt);
    if (this._phone) this._phone.top = clamp((this.headroom || 0) / this.h, 0, 0.32);
    this.view.update(dt, this.w / this.h, this.h * this.dpr);
    this.after?.();
    this.r.render(this.view.scene, this.view.cam);
  }
  /** Runs fn(k) with k going from 0 to 1 over so many seconds, in step with the picture. */
  tween(sec, fn) {
    let t = 0, stop; this.tweens++;
    const p = new Promise(done => {
      const step = dt => { t += dt; const k = clamp(t / sec); fn(k, t); if (k >= 1) stop(); };
      stop = () => { if (!this.tasks.includes(step)) return; this.tasks = this.tasks.filter(x => x !== step); this.tweens--; done(); };
      this.tasks.push(step);
    });
    p.stop = stop; this.kick();
    return p;
  }

  // ---- shooting range
  aim() { if (this.view === this.range && this.framing && !this.playing) this.range.pose = this.range.frame(this.framing(this.w / this.h), this.w / this.h); }
  /** framing: aspect ratio -> what the camera must show (see Range.frame) */
  showRange(framing) { this.view = this.range; this.framing = framing; this.aim(); this.kick(); }
  /** The target flips up from the floor. */
  rise() { const R = this.range; R.up = 0; return this.tween(0.9, (k, t) => { R.up = k >= 1 ? 1 : clamp(1 - Math.exp(-7 * t) * Math.cos(11 * t), 0, 1.12); }); }

  /**
   * Endless demonstration: the crosshair goes down to the chest, a light drag brings it up to y, shot.
   * ondrag(k) reports the drag from 0 to 1, onshot('head' | 'body' | 'miss') every shot.
   */
  drill({ y = 1, from = 0.7, every = 4.6, ondrag, onshot } = {}) {
    this.stopDrill();
    const R = this.range; let t = from, shot = false; R.clean(); R.aim(0);
    const f = dt => {
      if (this.view !== R || this.playing) return;
      t += dt;
      if (t >= every) { t -= every; shot = false; }
      const drag = clamp((t - 1.7) / 0.42);
      if (t < 0.9 && !shot) R.aim(y * (1 - ease.io(clamp(t / 0.8)))); else R.aim(y * ease.io(drag));
      ondrag?.(t < 1.7 ? 0 : drag, t);
      if (t > 2.35 && !shot) { shot = true; onshot?.(R.shoot(0.6)); if (R.dents.length > 3) R.dents.shift().removeFromParent(); }
    };
    this.tasks.push(f); this._drill = f; this.kick();
  }
  stopDrill() { if (this._drill) { this.tasks = this.tasks.filter(x => x !== this._drill); this._drill = null; } }

  // the drag test controls the crosshair itself
  aimAt(y, show = true) { this.range.aim(y, 0, show); }
  shoot() { return this.range.shoot(1); }
  clean() { this.range.clean(); }

  // ---- phone
  showPhone(p) { this.view = this.phone; if (this.phone.p !== p) this.phone.set(p); this.phone.arrive(); this.phone.want = null; this.kick(); }
  rotate(dx) { this.phone.drag(dx); }
  /** Scan of the phone, k runs from 0 to 1. lines(k) = facts to print on the phone's own screen. */
  scan(sec, lines, onstep) {
    const P = this.phone; let n = -1; P.want = 0.38;
    return this.tween(sec, k => {
      const l = lines(k), key = l.length + (k >= 1 ? 100 : 0) + Math.floor(k * 24) / 100;
      P.scan = k < 1 ? k : -1; P.want = k > 0.62 && k < 0.86 ? 2.65 : 0.38;
      if (key !== n) { n = key; P.draw(k, l, k >= 1); }
      if (k >= 1) P.hold = 3;
      onstep(k);
    });
  }
  /** The phone as a picture for the share card. */
  snapshot(p, w, h) {
    const keep = [this.view, this.w, this.h, this.dpr], P = this.phone;
    if (P.p !== p) P.set(p);
    const yaw = P.yaw, want = P.want, t = P.t, born = P.born, scan = P.scan, room = P.room;
    P.born = -9; P.yaw = 0.42; P.want = 0.42; P.t = 0; P.scan = -1; P.top = P.room = 0;
    this.r.setPixelRatio(1); this.r.setSize(w, h, false); P.update(0, w / h, h);
    P.decor.forEach(o => { o.visible = false; }); this.r.setClearAlpha(0); this.r.render(P.scene, P.cam);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(this.el, 0, 0);
    P.decor.forEach(o => { o.visible = true; }); this.r.setClearAlpha(1);
    P.yaw = yaw; P.want = want; P.t = t; P.born = born; P.scan = scan; P.room = room;
    [this.view, this.w, this.h, this.dpr] = keep; this.r.setPixelRatio(this.dpr); this.r.setSize(this.w, this.h, false); this.draw(0);
    return c;
  }

  // ---- opening
  /** Resolves when it is over or skipped. */
  opening({ onthud, onshot, onstep } = {}) {
    const R = this.range; this.view = R; this.playing = true; R.resetIntro(); R.onthud = onthud; R.onshot = onshot;
    this.after = () => R.introFix();
    let t = 0;
    const run = this.tween(INTRO, (_, s) => { t = s; R.intro(t, this.w / this.h); onstep?.(t); });
    // the last picture stays behind as a still, because the canvas moves on to the home page
    const end = run.then(() => { const c = document.createElement('canvas'); c.width = this.el.width; c.height = this.el.height; c.className = 'gl'; c.getContext('2d').drawImage(this.el, 0, 0); this.after = null; R.settle(); this.playing = false; return c; });
    end.skip = () => { if (t < INTRO - 0.8) run.stop(); };
    return end;
  }
}
export { INTRO };
