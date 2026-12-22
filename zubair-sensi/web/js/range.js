// The shooting range: used by the opening, the home picture, the replay after Generate and the drag test.
import { THREE, C, clamp, lerp, span, ease, swing, toPath, word, canvasTexture, glowTexture, glowSprite, shadow, particles } from './kit.js';

export const CHEST = 1.17, HEADY = 1.79;            // metres above the floor
const FOV = 40, GLOW = 0.2;                         // field of view, own light of the letters

// half of the figure, mirrored below
const BODY = [[0.37, 0.6], [0.425, 0.655], ['C', 0.455, 0.85, 0.478, 1.02, 0.478, 1.17], ['C', 0.478, 1.33, 0.42, 1.4, 0.3, 1.435], ['C', 0.2, 1.465, 0.125, 1.48, 0.108, 1.56], [0.1, 1.655]];
function bodyShape(k = 1, cy = 1.05) {
  const f = (x, y) => [x * k, cy + (y - cy) * k];
  let d = 'M0 ' + f(0, 0.6)[1];
  const seg = [];
  for (const s of BODY) if (s[0] === 'C') { const n = [f(s[1], s[2]), f(s[3], s[4]), f(s[5], s[6])]; seg.push(n); d += 'C' + n.flat().join(' '); } else { const n = f(...s); seg.push([n]); d += 'L' + n.join(' '); }
  const m = p => [-p[0], p[1]];
  d += 'L' + m(seg[seg.length - 1][0]).join(' ');
  for (let i = seg.length - 1; i > 0; i--) {
    const end = m(seg[i - 1][seg[i - 1].length - 1]);
    d += seg[i].length > 1 ? 'C' + [m(seg[i][1]), m(seg[i][0]), end].flat().join(' ') : 'L' + end.join(' ');
  }
  return d + 'Z';
}
const TAU = Math.PI * 2;
const ring = (r, w) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, TAU); if (w < r) { const h = new THREE.Path(); h.absarc(0, 0, r - w, 0, TAU); s.holes = [h]; } return s; };

export class Range {
  constructor(env) {
    const s = this.scene = new THREE.Scene();
    s.environment = env; s.environmentIntensity = 0.55;
    s.fog = new THREE.Fog(0x201453, 9, 44);
    this.cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 120);
    const key = new THREE.DirectionalLight(0xffe2cc, 2.3); key.position.set(3, 5, 6);
    const rim = new THREE.DirectionalLight(0x7a5cff, 5); rim.position.set(-5, 4, -5);
    this.flash = new THREE.PointLight(0xffb45e, 0, 14, 1.6); this.flash.position.set(0, 1.4, 3);
    s.add(key, rim, this.flash, new THREE.HemisphereLight(0xa58cff, 0x0a061a, 0.8));
    this.backdrop(); this.lane(); this.target(); this.letters(); this.crosshair();
    this.embers = particles({ count: 130, color: 0xff7a2e, size: 0.05, loop: 7, soft: 2, make: () => [[(Math.random() - 0.5) * 9, Math.random() * 1.2 - 0.2, 4 - Math.random() * 14], [0.1 + Math.random() * 0.16, 0.35 + Math.random() * 0.45, 0.1]] });
    this.sparks = particles({ count: 70, color: 0xffc04a, size: 0.05, gravity: 6, soft: 4, make: () => { const a = Math.random() * 6.3, k = 0.6 + Math.random() * 2.6; return [[0, 0, 0], [Math.cos(a) * k, Math.sin(a) * k + 0.6, 1 + Math.random() * 2.4]]; } });
    s.add(this.embers, this.sparks);
    this.t = 0; this.hitAt = -9; this.bodyAt = -9; this.shakeAt = -9; this.shakeK = 0; this.y = 0; this.locked = 0;
    this.pose = { x: 0, y: 1.3, d: 6, tilt: 0, yaw: 0 }; this.up = 1; this.mode = 'idle'; this.drift = 1;
  }

  /** An esports arena: two stands full of people, light beams from the roof, a big screen with the logo. 1 m = 17 px. */
  backdrop() {
    const K = 1024 / 60, Y = y => (45.2 - y) * K, X = x => (x + 60) * K;
    const hall = canvasTexture(2048, 1024, (g, w, h) => {
      const l = g.createLinearGradient(0, 0, 0, h);
      for (const [k, c] of [[0, '#070512'], [0.35, '#0f0a2a'], [0.6, '#251560'], [0.735, '#4a2392'], [0.76, '#120b30'], [1, '#080616']]) l.addColorStop(k, c);
      g.fillStyle = l; g.fillRect(0, 0, w, h);
      let r = 77; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
      const stand = (y0, y1, dark) => {
        g.fillStyle = dark; g.fillRect(0, Y(y1), w, (y1 - y0) * K);
        for (let y = y0 + 0.4; y < y1; y += 0.62) for (let x = -60 + rnd() * 0.5; x < 60; x += 0.42 + rnd() * 0.24) {
          const c = rnd(); g.fillStyle = c > 0.965 ? '#ffd23f' : c > 0.93 ? '#4fd8ff' : c > 0.89 ? '#ff7a30' : `rgba(${110 + rnd() * 70 | 0},${80 + rnd() * 50 | 0},${190 + rnd() * 60 | 0},${0.2 + 0.4 * rnd()})`;
          g.beginPath(); g.arc(X(x), Y(y), 3.1, 0, 7); g.fill();
        }
      };
      stand(0, 5.6, '#150c3a'); stand(7, 13, '#110a2f');
      const strip = (y, c) => { g.shadowColor = c; g.shadowBlur = 22; g.fillStyle = c; g.fillRect(0, Y(y), w, 7); g.shadowBlur = 0; };
      g.fillStyle = '#0b0720'; g.fillRect(0, Y(7), w, 1.4 * K); strip(6.5, '#ff5a1f'); g.fillStyle = '#0b0720'; g.fillRect(0, Y(14.2), w, 1.2 * K); strip(13.7, '#4fd8ff');
      // roof with lamps, their beams cross over the stands
      g.strokeStyle = '#2c2063'; g.lineWidth = 4; g.beginPath(); for (let x = -60; x <= 60; x += 3) { g.moveTo(X(x), Y(27)); g.lineTo(X(x + 1.5), Y(25)); g.lineTo(X(x + 3), Y(27)); } g.moveTo(0, Y(27)); g.lineTo(w, Y(27)); g.moveTo(0, Y(25)); g.lineTo(w, Y(25)); g.stroke();
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 20; i++) {
        const x = -57 + i * 6, to = x + (i % 2 ? 11 : -11), c = ['122,92,255', '79,216,255', '255,122,48'][i % 3], b = g.createLinearGradient(X(x), Y(25), X(to), Y(2));
        b.addColorStop(0, `rgba(${c},.5)`); b.addColorStop(1, `rgba(${c},0)`); g.fillStyle = b; g.beginPath(); g.moveTo(X(x - 0.15), Y(25)); g.lineTo(X(x + 0.15), Y(25)); g.lineTo(X(to + 2.4), Y(2)); g.lineTo(X(to - 2.4), Y(2)); g.fill();
        const q = g.createRadialGradient(X(x), Y(25), 0, X(x), Y(25), 26); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(0.25, `rgba(${c},.7)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(X(x) - 26, Y(25) - 26, 52, 52);
      }
      g.globalCompositeOperation = 'source-over';
      // big screens left and right of the middle
      const mark = new Path2D('M-28-31L-12.5-31L-4.5-15.5A16 16 0 0 0-15.5-5.5Z');
      for (const x of [-45, -15, 15, 45]) {
        g.save(); g.shadowColor = '#7a5cff'; g.shadowBlur = 40; g.fillStyle = '#1b1150'; g.fillRect(X(x - 5.4), Y(22), 10.8 * K, 7.4 * K); g.shadowBlur = 0; g.strokeStyle = '#8f78ff'; g.lineWidth = 4; g.strokeRect(X(x - 5.4), Y(22), 10.8 * K, 7.4 * K);
        g.translate(X(x), Y(18.3)); g.scale(1.6, 1.6);
        for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.save(); g.scale(a, b); g.fillStyle = b > 0 ? '#fff4e8' : '#ff7a30'; g.fill(mark); g.restore(); }
        g.strokeStyle = g.fillStyle = '#ffd23f'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 6.2, 0, 7); g.fill(); g.beginPath(); g.arc(0, 0, 11.6, 0, 7); g.stroke(); g.restore();
      }
    });
    hall.wrapS = THREE.RepeatWrapping; hall.repeat.set(3, 1); hall.anisotropy = 8;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(360, 60), new THREE.MeshBasicMaterial({ map: hall, fog: false })); back.position.set(0, 15.2, -52);
    const glow = glowSprite(0x7a5cff, 40, 0.55); glow.position.set(0, 4, -50);
    this.scene.add(back, glow);
  }

  lane() {
    const tex = canvasTexture(256, 1024, (g, w, h) => {
      g.fillStyle = '#140e2c'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,170,130' : '0,0,0'},${Math.random() * 0.07})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 5); }
      g.fillStyle = 'rgba(255, 120, 60,.5)'; g.fillRect(w * 0.3, 0, 3, h); g.fillRect(w * 0.7 - 3, 0, 3, h);
      g.fillStyle = 'rgba(255, 214, 190,.28)'; for (let y = 0; y < h; y += 256) g.fillRect(w * 0.3, y, w * 0.4, 3);
      g.fillStyle = 'rgba(0, 0, 0,.35)'; for (let y = 0; y < h; y += 128) g.fillRect(0, y, w, 2);
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 6);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(9, 60), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.1, envMapIntensity: 0.5 })); f.rotation.x = -Math.PI / 2; f.position.z = -20;
    const far = new THREE.Mesh(new THREE.PlaneGeometry(300, 60), new THREE.MeshBasicMaterial({ color: 0x0e091e })); far.rotation.x = -Math.PI / 2; far.position.set(0, -0.02, -22);
    this.scene.add(f, far);
    const n = 13, posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.62, 0.09), new THREE.MeshStandardMaterial({ color: 0x1b133d, roughness: 0.6 }), n * 2);
    const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.12, 0.13), new THREE.MeshBasicMaterial({ color: 0xffa35c }), n * 2);
    const halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0xff6a24, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), n * 2);
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) for (const s of [0, 1]) {
      const x = s ? 2.5 : -2.5, z = 2.5 - i * 3.4, k = i * 2 + s;
      posts.setMatrixAt(k, m.makeTranslation(x, 0.31, z)); lamps.setMatrixAt(k, m.makeTranslation(x, 0.68, z)); halos.setMatrixAt(k, m.makeTranslation(x, 0.68, z + 0.08));
    }
    this.scene.add(posts, lamps, halos);
    // other targets down the lane
    const geo = new THREE.ShapeGeometry(toPath(bodyShape()), 8), head = new THREE.CircleGeometry(0.17, 20), dim = new THREE.MeshStandardMaterial({ color: 0xa8361a, roughness: 0.7 }), dimHead = new THREE.MeshStandardMaterial({ color: 0xe8b04a, roughness: 0.7 });
    for (const [x, z] of [[-1.55, -5.5], [1.5, -9.5], [-1.2, -14.5], [1.35, -20], [-0.6, -27]]) {
      const b = new THREE.Mesh(geo, dim), h = new THREE.Mesh(head, dimHead), leg = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.62), dim);
      b.position.set(x, 0, z); h.position.set(x, HEADY, z); leg.position.set(x, 0.31, z - 0.01); const sh = shadow(1.6, 0.7, 0.6); sh.position.set(x, 0.01, z);
      this.scene.add(b, h, leg, sh);
    }
  }

  target() {
    const T = this.T = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: 0xe2461a, metalness: 0.35, roughness: 0.46, envMapIntensity: 0.9 });
    const edge = new THREE.MeshStandardMaterial({ color: 0x2e1c76, metalness: 0.5, roughness: 0.4 });
    const line = new THREE.MeshStandardMaterial({ color: 0xffd9c2, metalness: 0.2, roughness: 0.6 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1b133d, metalness: 0.7, roughness: 0.4 });
    const ex = (shape, depth, bevel, mats, seg = 10) => new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: seg }), mats);
    const body = this.body = new THREE.Group();
    body.add(ex(toPath(bodyShape()), 0.05, 0.014, [steel, edge]));
    const o = toPath(bodyShape(0.9)); o.holes = [toPath(bodyShape(0.865), THREE.Path)];
    const inner = ex(o, 0.006, 0, line); inner.position.z = 0.062;
    const c1 = ex(ring(0.15, 0.014), 0.006, 0, line, 30), c2 = ex(ring(0.045, 0.045), 0.006, 0, line, 20); for (const c of [c1, c2]) c.position.set(0, CHEST, 0.062);
    body.add(inner, c1, c2);
    // head plate hangs on its own hinge so that it can swing back
    const H = this.headPivot = new THREE.Group(); H.position.set(0, 1.6, -0.02);
    const hs = new THREE.Shape(); hs.absellipse(0, HEADY - 1.6, 0.158, 0.192, 0, TAU);
    this.headMat = new THREE.MeshStandardMaterial({ color: 0xfff1e4, metalness: 0.3, roughness: 0.42, emissive: C.head, emissiveIntensity: 0 });
    const head = ex(hs, 0.045, 0.013, [this.headMat, edge], 24);
    this.zone = new THREE.Mesh(new THREE.ExtrudeGeometry(ring(0.118, 0.02), { depth: 0.006, bevelEnabled: false, curveSegments: 40 }), new THREE.MeshStandardMaterial({ color: C.head, emissive: C.head, emissiveIntensity: 0.55, roughness: 0.5 })); this.zone.position.set(0, HEADY - 1.6, 0.071);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.03), dark); neck.position.set(0, -0.01, -0.02);
    head.position.z = 0.012; H.add(head, this.zone, neck);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.62, 0.06), dark); post.position.set(0, 0.31, -0.045);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.42), dark); foot.position.set(0, 0.025, -0.02);
    // old hits
    const dent = canvasTexture(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, 'rgba(8, 5, 20,.95)'); r.addColorStop(0.32, 'rgba(20, 12, 51,.8)'); r.addColorStop(0.42, 'rgba(255, 226, 205,.85)'); r.addColorStop(0.6, 'rgba(255, 190, 150,.25)'); r.addColorStop(1, 'rgba(255, 190, 150,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    this.dentMat = new THREE.MeshBasicMaterial({ map: dent, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const dg = this.dentGeo = new THREE.PlaneGeometry(0.075, 0.075);
    for (const [x, y] of [[-0.21, 1.33], [0.25, 1.02], [-0.1, 0.8], [0.12, 1.36]]) { const m = new THREE.Mesh(dg, this.dentMat); m.position.set(x, y, 0.067); body.add(m); }
    this.dents = [];
    this.swingGroup = new THREE.Group(); this.swingGroup.add(body, H, post);
    T.add(this.swingGroup, foot);
    const sh = shadow(1.9, 0.95, 0.9); sh.position.set(0.1, 0.012, 0.1); this.scene.add(sh, T);
    this.shadowBlob = sh;
  }

  letters() {
    const skin = canvasTexture(256, 256, (g, w, h) => {
      const l = g.createLinearGradient(0, 0, 0, h); for (const [k, c] of [[0, '#fffaf2'], [0.42, '#fff0dd'], [0.6, '#ffd9b0'], [0.82, '#ff9a52'], [1, '#ff6322']]) l.addColorStop(k, c); g.fillStyle = l; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) { g.strokeStyle = `rgba(${Math.random() > 0.6 ? '120,40,14' : '255,255,255'},${Math.random() * 0.13})`; g.lineWidth = Math.random() * 1.2; const x = Math.random() * w, y = Math.random() * h, n = 6 + Math.random() * 34; g.beginPath(); g.moveTo(x, y); g.lineTo(x + n, y - n * 0.35); g.stroke(); }
    });
    skin.wrapS = THREE.RepeatWrapping;
    const face = this.face = new THREE.MeshStandardMaterial({ map: skin, metalness: 0.2, roughness: 0.36, emissive: 0xffffff, emissiveMap: skin, emissiveIntensity: GLOW }), side = new THREE.MeshStandardMaterial({ color: 0xd8330c, metalness: 0.5, roughness: 0.38 });
    const L = this.L = new THREE.Group(), W = 2.5;
    const a = word('SENSI X', W, 0.32, face, side), b = word('ESPORTS', W, 0.32, face, side);
    a.position.y = b.userData.height + 0.1;
    this.rows = [a, b]; this.lettersHeight = a.position.y + a.userData.height;
    this.glyphs = [...a.children, ...b.children]; this.glyphs.forEach(m => m.userData.x = m.position.x);
    L.add(a, b); L.visible = false;
    const sh = shadow(4.4, 1.9, 0.95); sh.position.set(0, 0.014, 0.15); L.add(sh);
    this.scene.add(L);
  }

  crosshair() {
    const X = this.X = new THREE.Group(), mat = this.xMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, fog: false });
    const add = (geo, x, y) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, 0); m.renderOrder = 20; X.add(m); return m; };
    add(new THREE.RingGeometry(0.118, 0.131, 48), 0, 0); add(new THREE.CircleGeometry(0.0115, 14), 0, 0);
    this.ticks = [[0.2, 0, 1], [-0.2, 0, 1], [0, 0.2, 0], [0, -0.2, 0]].map(([x, y, h]) => ({ m: add(new THREE.PlaneGeometry(h ? 0.085 : 0.014, h ? 0.014 : 0.085), x, y), x, y }));
    this.trail = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 1), new THREE.MeshBasicMaterial({ color: C.hot2, transparent: true, opacity: 0, depthTest: false, fog: false })); this.trail.renderOrder = 19;
    X.position.z = 0.08; this.trail.position.z = 0.08;
    this.xGlow = glowSprite(C.head, 1.1, 0); this.xGlow.position.set(0, HEADY, 0.1); this.xGlow.material.depthTest = false;
    this.scene.add(X, this.trail, this.xGlow);
    X.visible = this.trail.visible = false;
  }

  /** Crosshair height: 0 = chest, 1 = middle of the head. */
  aim(y, x = 0, show = true) { this.y = y; this.ax = x; this.X.visible = show; }
  worldY(y) { return lerp(CHEST, HEADY, y); }

  /** A shot at the current aim. Returns what was hit. */
  shoot(power = 1) {
    const y = this.worldY(this.y), x = this.ax || 0;
    const head = ((x / 0.165) ** 2 + ((y - HEADY) / 0.2) ** 2) <= 1.05, body = !head && y < 1.5 && y > 0.6 && Math.abs(x) < 0.42;
    this.flashAt = this.t; this.flashK = power;
    if (head) { this.hitAt = this.t; this.hitK = power; }
    if (body) this.bodyAt = this.t;
    if (head || body) {
      this.sparks.position.set(x, y, 0.12); this.sparks.material.uniforms.t.value = 0; this.sparkAt = this.t;
      const m = new THREE.Mesh(this.dentGeo, this.dentMat);
      if (head) { m.position.set(x, y - 1.6, 0.078); this.headPivot.add(m); } else { m.position.set(x, y, 0.068); this.body.add(m); }
      this.dents.push(m); if (this.dents.length > 7) this.dents.shift().removeFromParent();
    }
    this.shake(0.05 * power);
    return head ? 'head' : body ? 'body' : 'miss';
  }
  clean() { for (const d of this.dents.splice(0)) d.removeFromParent(); }
  shake(k) { this.shakeAt = this.t; this.shakeK = k; }

  /**
   * Framing. ndcX/ndcY = where the target's neck sits on the picture (-1..1), tall = metres of height that must fit,
   * wide = metres of width that must fit.
   */
  frame({ tall = 2.4, wide = 1.4, at = 1.35, ndcX = 0, ndcY = 0 }, aspect) {
    const k = Math.tan(FOV * Math.PI / 360), d = Math.max(tall / (2 * k), wide / (2 * k * aspect));
    return { d, x: -ndcX * d * k * aspect, y: at - ndcY * d * k, tilt: 0, yaw: 0 };
  }

  update(dt, aspect, height) {
    const t = this.t += dt, p = this.pose;
    // camera: gentle drift plus shake
    const s = this.shakeK * Math.exp(-9 * (t - this.shakeAt)), dr = this.drift;
    this.cam.aspect = aspect; this.cam.updateProjectionMatrix();
    this.cam.position.set(p.x + Math.sin(t * 0.5) * 0.07 * dr + Math.sin(t * 91) * s, p.y + Math.sin(t * 0.37) * 0.035 * dr + Math.cos(t * 83) * s, p.d + 0.05);
    this.cam.rotation.set(p.tilt || 0, (p.yaw || 0) + Math.sin(t * 0.5) * 0.008 * dr, Math.sin(t * 77) * s * 0.12);
    // target
    const h = t - this.hitAt, b = t - this.bodyAt;
    this.headPivot.rotation.x = -Math.abs(swing(h, 9, 3.2)) * 0.85 * (this.hitK || 1) * (h < 3 ? 1 : 0);
    this.headMat.emissiveIntensity = h < 1.2 ? Math.exp(-3.2 * h) * 0.9 : 0;
    this.swingGroup.rotation.x = -(1 - this.up) * 1.5 + (b < 2 ? -Math.abs(swing(b, 14, 6)) * 0.06 : 0);
    this.shadowBlob.material.opacity = 0.9 * this.up;
    // flash of the gun
    const f = t - (this.flashAt ?? -9); this.flash.intensity = f < 0.3 ? 60 * (this.flashK || 1) * Math.exp(-16 * f) : 0;
    this.sparks.material.uniforms.t.value = t - (this.sparkAt ?? -99);
    this.embers.material.uniforms.t.value = t;
    this.sparks.material.uniforms.px.value = this.embers.material.uniforms.px.value = height * 1.35;
    // crosshair
    if (this.X.visible) {
      const y = this.worldY(this.y), on = clamp(1 - Math.abs(y - HEADY) / 0.17) > 0 && Math.abs(this.ax || 0) < 0.15;
      this.locked += ((on ? 1 : 0) - this.locked) * Math.min(1, dt * 14);
      const L = this.locked, z = this.zoom ?? 1;
      this.X.position.x = this.ax || 0; this.X.position.y = y; this.X.scale.setScalar((1.22 - 0.22 * L) * z);
      this.xMat.color.setHex(C.ink).lerp(new THREE.Color(C.head), L); this.xMat.opacity = this.xOpacity ?? 1;
      for (const k of this.ticks) { const o = 1 - 0.26 * L; k.m.position.set(k.x * o, k.y * o, 0); }
      const y0 = CHEST; this.trail.visible = y - y0 > 0.03; this.trail.position.y = (y + y0) / 2 - 0.06; this.trail.scale.y = Math.max(0.001, y - y0 - 0.12); this.trail.material.opacity = 0.75 * (this.xOpacity ?? 1);
      this.xGlow.material.opacity = 0.34 * L * (this.xOpacity ?? 1);
    } else { this.trail.visible = false; this.xGlow.material.opacity = 0; this.locked = 0; }
  }

  // ---------------------------------------------------------------- opening

  /** Sets the whole picture for one moment of the opening. Total length: INTRO seconds. */
  intro(t, aspect) {
    this.L.visible = true; this.drift = 0;
    // the poster: figure stands behind the letters
    const wide = aspect > 1, H = this.lettersHeight;
    this.T.position.set(0, wide ? 0.42 : 0.62, -1.7); this.T.scale.setScalar(wide ? 1.28 : 1.5); this.shadowBlob.position.set(0, 0.012, -1.6);
    const end = this.frame({ tall: wide ? 4.05 : 4.6, wide: 2.95, at: wide ? 1.62 : 1.75, ndcY: wide ? 0 : -0.03 }, aspect);
    // the camera circles the letters so that their depth shows, then dives into the crosshair
    const k = ease.out(span(t, 0, 1.9)), slide = span(t, 0.2, INTRO), push = ease.in(span(t, INTRO - 0.75, INTRO));
    const hy = this.T.position.y + HEADY * this.T.scale.x, d = lerp(end.d * 0.74, end.d, k) - 0.3 * slide, x = lerp(-3.4, -0.9, k) + 1.5 * slide * k;
    this.pose = { x: lerp(x, 0, push), y: lerp(lerp(0.5, end.y - 0.42, k), hy, push), d: lerp(d, -1.28, push), tilt: lerp(lerp(0.17, 0.42 / d, k), 0, push), yaw: lerp(Math.atan(x / d), 0, push) };
    // letters slam in from the camera side
    this.glyphs.forEach((m, i) => {
      const a = 0.18 + i * 0.1, q = span(t, a, a + 0.42), e = ease.out(q);
      m.visible = q > 0;
      m.position.set(m.userData.x + (1 - e) * (i % 4 - 1.5) * 0.9, (1 - e) * 2.2, (1 - e) * 5.2);
      m.rotation.set((1 - e) * -1.3, (1 - e) * (i % 2 ? 0.9 : -0.9), (1 - e) * 0.5);
      if (q >= 1 && !m.userData.down) { m.userData.down = true; this.shake(0.035); this.onthud?.(i); }
    });
    // the target flips up
    const u = t - 1.15; this.T.visible = this.shadowBlob.visible = u > 0; this.up = u < 0 ? 0 : clamp(1 - Math.exp(-7 * u) * Math.cos(11 * u), 0, 1.12);
    // light drag from chest to head, then the shot
    const inK = ease.out(span(t, 1.6, 1.85)), drag = ease.io(span(t, 1.95, 2.3));
    this.zoom = (3.2 - 2.2 * inK) * this.T.scale.x; this.xOpacity = inK;
    this.X.visible = t > 1.6; this.y = drag; this.ax = 0;
    if (t > 2.38 && !this.fired) { this.fired = true; this.flashAt = this.t; this.flashK = 1.6; this.hitAt = this.t; this.hitK = 1; this.sparkAt = this.t; this.shake(0.11); this.onshot?.(); }
    this.face.emissiveIntensity = GLOW + (t > 2.38 ? 0.5 * Math.exp(-2.6 * (t - 2.38)) : 0);
  }
  /** Crosshair and sparks follow the bigger figure of the opening. */
  introFix() {
    const s = this.T.scale.x, o = this.T.position, y = o.y + this.worldY(this.y) * s, y0 = o.y + CHEST * s;
    this.X.position.set(0, y, o.z + 0.12); this.trail.position.set(0, (y + y0) / 2 - 0.08, o.z + 0.12); this.trail.scale.set(s, Math.max(0.001, y - y0 - 0.17), 1); this.trail.visible = this.X.visible && y - y0 > 0.05;
    this.xGlow.position.set(0, o.y + HEADY * s, o.z + 0.3); this.xGlow.scale.setScalar(1.9);
    this.sparks.position.set(0, o.y + HEADY * s, o.z + 0.3);
    this.flash.position.set(0, 1.6, 3.4);
  }
  resetIntro() { this.fired = false; this.glyphs.forEach(m => m.userData.down = false); }
  /** Back to normal size after the opening. */
  settle() {
    this.L.visible = false; this.T.visible = this.shadowBlob.visible = true; this.T.position.set(0, 0, 0); this.T.scale.setScalar(1); this.shadowBlob.position.set(0.1, 0.012, 0.1); this.drift = 1; this.zoom = 1; this.xOpacity = 1; this.up = 1;
    this.trail.scale.set(1, 1, 1); this.trail.position.set(0, 0, 0.08); this.X.position.set(0, 0, 0.08); this.xGlow.position.set(0, HEADY, 0.1); this.xGlow.scale.setScalar(1.1); this.flash.position.set(0, 1.4, 3);
  }
}
export const INTRO = 4.1;
