// A 3D phone built from the real measurements in the list: body, screen, notch or hole, camera lenses.
// Colour and the look of the camera island are a guess from the brand; the app says so next to it.
import { THREE, C, clamp, lerp, span, ease, roundRect, canvasTexture, glowTexture, glowSprite, shadow, particles } from './kit.js';

const U = 1 / 20;                                     // 20 mm = 1 unit
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const PAINT = [[0x3f4650, 0x8a929c], [0x2f5f9e, 0x7fa6d6], [0x3c7a63, 0x86b7a2], [0xd5d9de, 0xc3c8cf], [0xe9d8bd, 0xd2bb92], [0xb9a8dc, 0xcabfe6], [0x9fc3dd, 0xb8d3e6], [0x24262b, 0x5c6069]];

/** Everything about the shape, in millimetres. */
export function build(p) {
  const [a, b] = (p.r || '1080x2400').split('x').map(Number), in2 = (p.s || 6.6) * 25.4 / Math.hypot(a, b);
  let sw = Math.min(a, b) * in2, sl = Math.max(a, b) * in2;
  const fold = (p.s || 0) >= 7 && sl / sw < 1.5;
  let w = p.w, l = p.l, t = p.t;
  if (fold) { w = sw + 7; l = sl + 7; t = Math.min(t || 6, 6.4); }
  else {
    if (w && l && w > l) [w, l] = [l, w];
    if (!w || w < sw + 1 || w > sw + 26) w = sw + (p.b === 'Apple' ? 6 : 4.6);
    if (!l || l < sl + 1.5 || l > sl + 60) l = sl + 8;
    t = clamp(t || 8.4, 4, 16);
  }
  const old = (l - sl) > 19;                            // phones with a chin and a forehead
  const sharp = /Ultra/.test(p.n) && p.b === 'Samsung';
  const r = old ? w * 0.09 : sharp ? 5 : p.b === 'Apple' && (p.y || '') > '2020' ? 12.5 : p.b === 'Apple' ? 11 : 9.5;
  return { w, l, t, sw, sl, r, fold, old, rs: old ? 0.6 : Math.max(2, r - 3), dy: old ? 0 : clamp((l - sl) / 2 - 3, 0, 3) };
}

/** Camera layout: style, lens places in mm from the top left of the back, sizes. */
function camera(p, g) {
  const n = clamp((p.cm || [12]).length, 1, 4), y = +(p.y || '2020').slice(0, 4), b = p.b, name = p.n, big = 6.6, small = 4.7;
  const col = (k, r, gap, x = 14, y0 = 14) => Array.from({ length: k }, (_, i) => [x, y0 + i * gap, i ? r * 0.92 : r]);
  const quad = (x, y0, d, k = n) => [[x, y0, big], [x + d, y0, big * 0.9], [x, y0 + d, big * 0.9], [x + d, y0 + d, small]].slice(0, k);
  if (y < 2018 && n < 2) return { style: 'bare', lens: [[/Samsung|Xiaomi|Redmi/.test(b) && y > 2016 ? 14 : g.w / 2, 15, 6]] };
  if (b === 'Apple') {
    if (/17 Pro|18 Pro/.test(name)) return { style: 'wide', box: [g.w / 2, 24, g.w - 6, 38, 14], lens: [[17, 15, 8], [17, 33, 8], [34, 24, 8]] };
    if (/Air/.test(name)) return { style: 'wide', box: [g.w / 2, 14, g.w - 8, 18, 9], lens: [[16, 14, 7.6]] };
    if (n === 1) return { style: 'bare', lens: [[13, 13, 6.5]] };
    if (n === 2) return /1[678]|X/.test(name) ? { style: 'pill', box: [15, 23, 19, 34, 9.5], lens: [[15, 15, 7], [15, 31, 7]] } : { style: 'island', box: [21, 21, 31, 31, 8.5], lens: y > 2020 && !/12/.test(name) ? [[14.5, 14.5, 6.6], [27.5, 27.5, 6.6]] : [[14.5, 14.5, 6.6], [14.5, 27.5, 6.6]] };
    return { style: 'island', box: [23, 23, 36, 36, 10], lens: [[15, 15, 7.6], [15, 31, 7.6], [31, 23, 7.6]] };
  }
  if (b === 'Google' && y >= 2021) return { style: 'wide', box: [g.w / 2, 30, y >= 2024 ? g.w - 9 : g.w + 0.4, 17, y >= 2024 ? 8.5 : 0.5], lens: Array.from({ length: Math.min(n, 3) }, (_, i) => [17 + i * 13, 30, 5.6]) };
  if (b === 'Samsung') return y >= 2025 && /A[01]\d|[MF][01]\d/.test(name) ? { style: 'pill', box: [15, 27, 17, 42, 8.5], lens: col(Math.min(n, 3), 5.6, 13, 15, 14) }
    : y >= 2022 ? { style: 'bare', lens: [...col(Math.min(n, 3), 5.9, 16.5, 14, 14), ...(n > 3 ? [[29.5, 22, 3.6]] : [])] } : { style: 'island', box: [17.5, 22, 25, 34, 7], lens: [...col(Math.min(n, 3), 5, 10.5, 12.5, 12), ...(n > 3 ? [[24, 22, 3.4]] : [])] };
  if (/OnePlus/.test(b) && !/Nord/.test(name) && y >= 2023 || /Find X[678]|realme 1[1-9] Pro|realme GT [5-9]|Magic|vivo X(9|1|2|3)\d|iQOO 1[1-9]|POCO X6 Pro|HONOR (X9|90|2|4)/.test(name))
    return { style: 'circle', box: [/OnePlus/.test(b) ? g.w * 0.36 : g.w / 2, 30, 46, 46, 23], lens: quad((/OnePlus/.test(b) ? g.w * 0.36 : g.w / 2) - 9, 21, 18) };
  if (/Nord|Reno|vivo V|vivo T|Edge|Nothing|CMF|Blaze|Pova/.test(name)) return { style: 'pill', box: [17.5, 27, 22, 42, 11], lens: [...col(Math.min(n, 2), 7.6, 19, 17.5, 17.5), ...(n > 2 ? [[17.5, 27, 2.4]] : [])] };
  if (/Redmi Note 1[4-9]|Redmi 1[4-9]C|GT \d|Camon|Zero|Phantom/.test(name)) return { style: 'island', box: [g.w / 2, 26, 38, 38, 13], lens: quad(g.w / 2 - 8.6, 17.4, 17.2) };
  return y >= 2022 ? { style: 'island', box: [22, 24, 33, 36, 8], lens: n > 2 ? [[14.5, 15.5, 6.8], [14.5, 32, 6.8], [29.5, 15.5, 4.4], [29.5, 32, 4.4]].slice(0, n) : [[14.5, 15.5, 7], [14.5, 32, 7]].slice(0, n) } : { style: 'island', box: [17, 24, 24, 37, 7], lens: [...col(Math.min(n, 3), 5, 11, 12.5, 12.5), ...(n > 3 ? [[23, 18, 3.4]] : [])] };
}

export class Phone3D {
  constructor(env) {
    const s = this.scene = new THREE.Scene(); s.environment = env; s.environmentIntensity = 1.05;
    this.cam = new THREE.PerspectiveCamera(26, 1, 0.1, 200);
    const key = new THREE.DirectionalLight(0xffeadb, 1.7); key.position.set(4, 7, 9);
    const rim = new THREE.DirectionalLight(0xff5a1f, 4.5); rim.position.set(-8, 3, -6);
    const wash = new THREE.PointLight(0xff6a2a, 60, 30, 1.7); wash.position.set(0, -5.2, 2.5);
    s.add(key, rim, wash, new THREE.HemisphereLight(0xffd0b0, 0x0d0821, 0.55));
    const bg = canvasTexture(8, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); for (const [k, c] of [[0, '#090613'], [0.4, '#100a25'], [0.7, '#1e124e'], [0.8, '#281868'], [0.805, '#110c26'], [1, '#080513']]) l.addColorStop(k, c); g.fillStyle = l; g.fillRect(0, 0, w, h); });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(150, 46), new THREE.MeshBasicMaterial({ map: bg })); back.position.set(0, 5.2, -26); s.add(back);
    const halo = glowSprite(0xff5a1f, 23, 0.62); halo.position.set(0, 0.8, -9); s.add(halo);
    // stage
    this.stage = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.5, 0.5, 72), new THREE.MeshStandardMaterial({ color: 0x171036, metalness: 0.35, roughness: 0.62 }));
    this.ringMat = new THREE.MeshBasicMaterial({ color: 0xff6a2a });
    const rg = new THREE.Mesh(new THREE.TorusGeometry(3.86, 0.045, 8, 96), this.ringMat); rg.rotation.x = Math.PI / 2; rg.position.y = 0.26;
    this.sh = shadow(5, 3, 0.95); this.sh.position.y = 0.27;
    this.stage.add(disc, rg, this.sh); s.add(this.stage);
    this.holder = new THREE.Group(); s.add(this.holder);
    this.screen = document.createElement('canvas'); this.screen.width = 420; this.screen.height = 910;
    this.tex = new THREE.CanvasTexture(this.screen); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    // scanning sheet
    const sheet = canvasTexture(8, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(255, 255, 255,0)'); l.addColorStop(0.9, 'rgba(255, 255, 255,.55)'); l.addColorStop(0.97, 'rgba(255, 255, 255,1)'); l.addColorStop(1, 'rgba(255, 255, 255,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); });
    this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.2), new THREE.MeshBasicMaterial({ map: sheet, color: 0xff7a32, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); s.add(this.sheet);
    this.dust = particles({ count: 46, color: 0xff8a45, size: 0.05, loop: 9, soft: 1, make: () => [[(Math.random() - 0.5) * 11, -4.5 + Math.random() * 2, -3 + Math.random() * 6], [0, 0.35 + Math.random() * 0.4, 0]] }); s.add(this.dust);
    this.decor = [back, halo, this.dust, this.sheet, rg];                 // left out of the share card
    this.t = 0; this.top = 0; this.room = null; this.yaw = -0.6; this.want = null; this.spin = 1; this.since = 9; this.scan = -1; this.pitch = 0;
  }

  set(p) {
    this.holder.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    this.holder.clear();
    const g = this.g = build(p), [paint, metal] = p.b === 'Nothing' ? [0xe4e6e9, 0xcfd3d8] : PAINT[hash(p.n) % PAINT.length], mm = v => v * U, B = this.phone = new THREE.Group();
    const frame = new THREE.MeshStandardMaterial({ color: metal, metalness: 0.85, roughness: 0.3 }), back = new THREE.MeshPhysicalMaterial({ color: paint, metalness: 0.15, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.25 }), black = new THREE.MeshStandardMaterial({ color: 0x070506, metalness: 0.2, roughness: 0.18 }), chrome = new THREE.MeshStandardMaterial({ color: new THREE.Color(metal).lerp(new THREE.Color(0xffffff), 0.45), metalness: 0.55, roughness: 0.26 }), lensGlass = new THREE.MeshPhysicalMaterial({ color: 0x0a0c16, metalness: 0.4, roughness: 0.06, clearcoat: 1 });
    const bev = Math.min(1.5, g.t * 0.18), bodyGeo = new THREE.ExtrudeGeometry(roundRect(mm(g.w - bev * 2), mm(g.l - bev * 2), mm(g.r - bev)), { depth: mm(g.t - bev * 2), bevelEnabled: true, bevelThickness: mm(bev), bevelSize: mm(bev), bevelSegments: 5, curveSegments: 14 });
    bodyGeo.translate(0, 0, -mm(g.t / 2 - bev)); B.add(new THREE.Mesh(bodyGeo, frame));
    const plate = (w, l, r, z, mat, flip) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(roundRect(mm(w), mm(l), mm(r)), 14), mat); m.position.z = mm(z); if (flip) m.rotation.y = Math.PI; B.add(m); return m; };
    const H = g.t / 2 + 0.03;
    plate(g.w - 1.6, g.l - 1.6, g.r - 0.8, H, black); plate(g.w - 1.4, g.l - 1.4, g.r - 0.7, -H, back, true);
    // lit screen
    const sg = new THREE.ShapeGeometry(roundRect(mm(g.sw), mm(g.sl), mm(g.rs)), 14), uv = sg.attributes.uv, ps = sg.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / mm(g.sw) + 0.5, ps.getY(i) / mm(g.sl) + 0.5);
    this.screen.height = Math.round(420 * clamp(g.sl / g.sw, 0.9, 2.4)); this.tex.dispose();
    const scr = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false })); scr.position.set(0, mm(g.dy * 0.4), mm(H + 0.04)); B.add(scr);
    const dot = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(mm(x), mm(y), mm(z)); B.add(m); return m; };
    const top = g.dy * 0.4 + g.sl / 2, island = p.b === 'Apple' && /1[4-9]|Air/.test(p.n) && p.cut === 'hole';
    if (g.fold) { const c = canvasTexture(64, 4, (x, w, h) => { const l = x.createLinearGradient(0, 0, w, 0); l.addColorStop(0, 'rgba(0, 0, 0,0)'); l.addColorStop(0.45, 'rgba(0, 0, 0,.35)'); l.addColorStop(0.55, 'rgba(255, 255, 255,.18)'); l.addColorStop(1, 'rgba(0, 0, 0,0)'); x.fillStyle = l; x.fillRect(0, 0, w, h); }); dot(new THREE.PlaneGeometry(mm(9), mm(g.sl)), new THREE.MeshBasicMaterial({ map: c, transparent: true }), 0, g.dy * 0.4, H + 0.07); if (p.cut === 'hole') dot(new THREE.CircleGeometry(mm(1.9), 24), black, g.sw * 0.25, top - 4.5, H + 0.08); }
    else if (island) dot(new THREE.ShapeGeometry(roundRect(mm(20), mm(6), mm(3)), 12), black, 0, top - 5.4, H + 0.08);
    else if (p.cut === 'hole') dot(new THREE.CircleGeometry(mm(1.9), 24), black, 0, top - 4, H + 0.08);
    else if (p.cut === 'notch' && p.b === 'Apple') dot(new THREE.ShapeGeometry(roundRect(mm(g.sw * 0.48), mm(9), mm(3.4)), 12), black, 0, top - 1.2, H + 0.08);
    else if (p.cut === 'notch') { dot(new THREE.CircleGeometry(mm(2.9), 24), black, 0, top - 2.6, H + 0.08); dot(new THREE.PlaneGeometry(mm(6.6), mm(2.6)), black, 0, top - 1.1, H + 0.08); }
    if (g.old) { dot(new THREE.ShapeGeometry(roundRect(mm(13), mm(1.7), mm(0.8)), 6), chrome, 0, g.l / 2 - (g.l - g.sl) / 4, H + 0.05); if (p.b === 'Apple') dot(new THREE.RingGeometry(mm(4.6), mm(5.4), 40), chrome, 0, -g.l / 2 + (g.l - g.sl) / 4, H + 0.05); }
    // camera
    const cam = camera(p, g), bx = x => g.w / 2 - x, by = y => g.l / 2 - y, bump = cam.style === 'bare' ? 0 : 1.1;    // seen from behind, left becomes right
    const slab = (w, h, r, d, mat, x, y, z) => { const e = new THREE.ExtrudeGeometry(roundRect(mm(w - 0.8), mm(h - 0.8), mm(Math.max(0.2, r - 0.4))), { depth: mm(d), bevelEnabled: true, bevelThickness: mm(0.4), bevelSize: mm(0.4), bevelSegments: 3, curveSegments: 18 }), m = new THREE.Mesh(e, mat); m.rotation.y = Math.PI; m.position.set(mm(x), mm(y), mm(z)); B.add(m); };
    if (cam.box) { const [x, y, w, h, r] = cam.box; slab(Math.min(w, g.w), h, r, bump, cam.style === 'circle' ? chrome : back, bx(x), by(y), -H + 0.3); if (cam.style === 'circle') { const f = new THREE.Mesh(new THREE.CircleGeometry(mm(w / 2 - 1.6), 48), black); f.rotation.y = Math.PI; f.position.set(mm(bx(x)), mm(by(y)), -mm(H + bump + 0.2)); B.add(f); } }
    for (const [x, y, r] of cam.lens) {
      const z = -(H + bump + 0.9), cyl = (r1, h, mat, dz) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(mm(r1), mm(r1), mm(h), 36), mat); m.rotation.x = Math.PI / 2; m.position.set(mm(bx(x)), mm(by(y)), mm(z + dz)); B.add(m); };
      cyl(r, 1.8, chrome, 0); cyl(r * 0.82, 1.95, black, -0.05); cyl(r * 0.52, 2.05, lensGlass, -0.08);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(mm(r * 0.3), 20), new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0x6d7cff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); gl.rotation.y = Math.PI; gl.position.set(mm(bx(x) + r * 0.12), mm(by(y) + r * 0.14), mm(z - 1.16)); B.add(gl);
    }
    const L = cam.lens[cam.lens.length - 1], fl = new THREE.Mesh(new THREE.CircleGeometry(mm(1.9), 20), new THREE.MeshStandardMaterial({ color: 0xfff6de, emissive: 0xffe2a8, emissiveIntensity: 0.5 })); fl.rotation.y = Math.PI;
    const fx = cam.style === 'bare' ? 27 : cam.box[0] + cam.box[2] / 2 - 4.6, fy = cam.style === 'bare' ? 14 : cam.style === 'circle' ? cam.box[1] + cam.box[3] / 2 + 5 : cam.box[1] - cam.box[3] / 2 + 4.6; fl.position.set(mm(bx(clamp(fx, 5, g.w - 5))), mm(by(fy)), -mm(H + bump + 0.62)); if (L) B.add(fl);
    // maker's name on the back
    const logo = canvasTexture(512, 96, (x, w, h) => { x.font = '600 62px Teko, "Arial Narrow", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const lum = ((paint >> 16) + ((paint >> 8) & 255) + (paint & 255)) / 3; x.fillStyle = lum > 150 ? 'rgba(40, 30, 30,.62)' : 'rgba(255, 255, 255,.62)'; x.fillText(p.b === 'Apple' ? 'iPhone' : p.b, w / 2, h / 2 + 4); });
    const lg = new THREE.Mesh(new THREE.PlaneGeometry(mm(34), mm(6.4)), new THREE.MeshBasicMaterial({ map: logo, transparent: true, depthWrite: false })); lg.rotation.y = Math.PI; lg.position.set(0, mm(-g.l / 2 + 22), -mm(H + 0.06)); B.add(lg);
    // buttons
    for (const [y, h] of [[g.l * 0.16, 10], [g.l * 0.29, 21]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(mm(0.9), mm(h), mm(Math.min(2.6, g.t * 0.32))), chrome); m.position.set(mm(g.w / 2 + 0.25), mm(y), 0); B.add(m); }
    this.holder.add(B);
    this.H = mm(g.l); this.W = mm(g.w); this.holder.position.y = 0; this.stage.position.y = -this.H / 2 - 0.42; this.sh.scale.set(this.W / 4.4, 1, 1);
    this.stage.scale.setScalar(clamp(this.W / 3.8, 1, 1.75));
    this.p = p; this.since = 0; this.yaw = -2.4; this.spin = 1; this.scan = -1; this.draw(0);
  }

  /** What is on the phone's own screen. k = how far the analysis is (0..1), lines = facts shown so far. */
  draw(k, lines = [], done = false) {
    const c = this.screen, g = c.getContext('2d'), w = c.width, h = c.height;
    // light screen on a dark stage: cream, a hot wedge, the figure with the yellow head zone
    g.fillStyle = '#fff1e4'; g.fillRect(0, 0, w, h);
    const u = Math.min(w, h * 0.5), r = u * 0.115, cx = w / 2, top = h * 0.3 - r * 1.2, base = top + r * 5;
    const l = g.createLinearGradient(0, base - h * 0.1, 0, h); l.addColorStop(0, '#ff7a35'); l.addColorStop(1, '#e23a0c'); g.fillStyle = l;
    g.beginPath(); g.moveTo(0, base + w * 0.06); g.lineTo(w, base - w * 0.12); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.fillStyle = '#180f3f'; g.beginPath(); g.ellipse(cx, top, r * 0.86, r, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(cx - r * 2.7, base); g.bezierCurveTo(cx - r * 2.9, top + r * 2.1, cx - r * 2, top + r * 1.65, cx - r * 0.5, top + r * 1.35); g.lineTo(cx + r * 0.5, top + r * 1.35); g.bezierCurveTo(cx + r * 2, top + r * 1.65, cx + r * 2.9, top + r * 2.1, cx + r * 2.7, base); g.closePath(); g.fill();
    g.lineWidth = u * 0.024; g.strokeStyle = '#ffc400'; g.beginPath(); g.arc(cx, top, r * 1.5, 0, 7); g.stroke();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.beginPath(); g.moveTo(cx + dx * r * 1.5, top + dy * r * 1.5); g.lineTo(cx + dx * r * 2.1, top + dy * r * 2.1); g.stroke(); }
    if (k > 0 && !done) { g.strokeStyle = 'rgba(24, 15, 63,.22)'; g.lineWidth = 1.5; const s = w / 12; g.beginPath(); for (let x = s; x < w; x += s) { g.moveTo(x, 0); g.lineTo(x, h * k); } for (let y = s; y < h * k; y += s) { g.moveTo(0, y); g.lineTo(w, y); } g.stroke(); }
    g.textAlign = 'center'; g.fillStyle = '#fff6ec';
    let y = base + (h - base) * 0.3; const fit = (t, size) => { let s = size; do { g.font = `600 ${s}px Teko, "Arial Narrow", sans-serif`; s -= 2; } while (g.measureText(t).width > w * 0.86 && s > 16); g.fillText(t, cx, y); y += size * 0.98; };
    if (lines.length) lines.slice(-4).forEach(t => fit(t, u * 0.135)); else {
      const ws = this.p.n.split(' '), half = ws.length > 2 ? Math.ceil(ws.length / 2) : ws.length; fit(ws.slice(0, half).join(' '), u * 0.17); if (half < ws.length) fit(ws.slice(half).join(' '), u * 0.17);
    }
    this.tex.needsUpdate = true;
  }

  drag(dx) { this.yaw += dx * 0.011; this.spin = 0; this.since = 0; this.want = null; this.hold = 0; }

  update(dt, aspect, height) {
    const t = this.t += dt; this.since += dt;
    // enough distance for the whole phone, whatever the picture's shape
    // top: the part of the picture that lies under the buttons; the phone stays below it
    this.room = this.room == null ? this.top : this.room + (this.top - this.room) * Math.min(1, dt * 6);
    const k = Math.tan(13 * Math.PI / 180), tall = Math.max(this.H + 2.35, (this.H + 1.6) / (1 - this.room)), at = Math.max(-0.26, this.room * tall + 0.3 - (tall - this.H) / 2);
    const d = Math.max(tall / (2 * k), (Math.max(this.W, 3.6) + 1.6) / (2 * k * aspect));
    this.cam.aspect = aspect; this.cam.updateProjectionMatrix(); this.cam.position.set(0, at + 1.76, d); this.cam.lookAt(0, at, 0);
    const come = ease.out(clamp((this.born ??= t, (t - this.born) / 0.9)));
    if (this.want != null) { let a = (this.want - this.yaw) % (Math.PI * 2); if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2; this.yaw += a * Math.min(1, dt * 5); if (this.hold > 0 && (this.hold -= dt) <= 0) { this.want = null; this.spin = 0; this.since = 2.5; } }
    else { if (this.since > 2.5) this.spin = Math.min(1, this.spin + dt); this.yaw += dt * 0.55 * this.spin * (0.55 + 0.45 * Math.abs(Math.sin(this.yaw))); }
    if (this.phone) { this.phone.rotation.set(0.02 * Math.sin(t * 0.8), this.yaw, 0); this.phone.position.y = Math.sin(t * 1.1) * 0.07 + 0.12 - (1 - come) * 1.6; this.phone.scale.setScalar(0.86 + 0.14 * come); }
    this.sh.material.opacity = 0.95 * come;
    const on = this.scan >= 0; this.sheet.material.opacity += ((on ? 0.85 : 0) - this.sheet.material.opacity) * Math.min(1, dt * 9);
    if (on) { const q = this.scan * 3 % 2, s = q < 1 ? q : 2 - q; this.sheet.position.set(0, this.H / 2 - s * this.H + 0.9 * (q < 1 ? 1 : -1), 1.1); this.sheet.rotation.x = q < 1 ? 0 : Math.PI; }
    this.ringMat.color.setHex(on ? 0xffb070 : 0xff6a2a);
    this.dust.material.uniforms.t.value = t; this.dust.material.uniforms.px.value = height * 1.6;
  }
  arrive() { this.born = this.t; this.hold = 0; this.room = null; }
}
