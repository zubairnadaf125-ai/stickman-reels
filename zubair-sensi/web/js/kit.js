// Shared 3D parts: shapes, light, particles, easing.
import * as THREE from '../vendor/three.module.min.js';
import { LETTERS } from './letters.js';
export { THREE };

export const C = { ink: 0xfff1e4, hot: 0xff5a1f, hot2: 0xff8a3d, head: 0xffd23f, dark: 0x14060a, blood: 0x3d0f0d };

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const span = (t, a, b) => clamp((t - a) / (b - a));
export const ease = {
  io: k => k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2,
  out: k => 1 - (1 - k) ** 3,
  in: k => k * k * k,
  back: k => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2,
};
/** Damped swing after a hit: 1 at t=0, settles to 0. */
export const swing = (t, speed = 16, damp = 4.5) => t < 0 ? 0 : Math.exp(-damp * t) * Math.cos(speed * t);

/** SVG path data (M L Q C Z) -> THREE.Shape or THREE.Path */
export function toPath(d, K = THREE.Shape, sx = 1, sy = 1) {
  const p = new K();
  for (const m of d.matchAll(/([MLQC])([^MLQCZ]*)/g)) {
    const n = m[2].trim().split(/[ ,]+/).map((v, i) => v * (i % 2 ? sy : sx));
    if (m[1] === 'M') p.moveTo(...n); else if (m[1] === 'L') p.lineTo(...n); else if (m[1] === 'Q') p.quadraticCurveTo(...n); else p.bezierCurveTo(...n);
  }
  return p;
}
export function letterShapes(ch) {
  return LETTERS[ch].s.map(([o, ...holes]) => { const s = toPath(o); s.holes = holes.map(h => toPath(h, THREE.Path)); return s; });
}
/** One word as separate letter meshes, scaled to a width, base line at y = 0, centred on x. */
export function word(text, width, depth, face, side) {
  const total = [...text].reduce((s, c) => s + (c === ' ' ? 0.3 : LETTERS[c].w), 0), k = width / total;
  const g = new THREE.Group();
  let x = -width / 2;
  for (const c of text) {
    if (c === ' ') { x += 0.3 * k; continue; }
    const geo = new THREE.ExtrudeGeometry(letterShapes(c), { depth: depth / k, bevelEnabled: true, bevelThickness: 0.028, bevelSize: 0.02, bevelSegments: 2, curveSegments: 5 });
    geo.translate(-LETTERS[c].w / 2, 0, -depth / k / 2);
    const m = new THREE.Mesh(geo, [face, side]);
    m.scale.setScalar(k);
    m.position.x = x + LETTERS[c].w * k / 2;
    x += LETTERS[c].w * k;
    g.add(m);
  }
  g.userData.height = k;
  return g;
}

export function roundRect(w, h, r, K = THREE.Shape, cx = 0, cy = 0) {
  r = Math.min(r, w / 2, h / 2);
  const x = cx - w / 2, y = cy - h / 2, s = new K();
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

export function canvasTexture(w, h, draw, color = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
let glow;
export const glowTexture = () => glow ||= canvasTexture(128, 128, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.55)'); r.addColorStop(0.45, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
export function glowSprite(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(size);
  return s;
}
/** Soft dark blob that sits under an object. */
export function shadow(w, d, opacity = 0.75) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0x000000, transparent: true, opacity, depthWrite: false, fog: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

/** Soft boxes around a dark room, turned into reflections for metal and glass. */
export function studio(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 14, 20), new THREE.MeshBasicMaterial({ color: 0x1c0a0a, side: THREE.BackSide })));
  const box = (color, power, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(0xfff3e6, 9, 7, 3, 2, 6.5, 3); box(0xff6a2a, 11, 2, 9, -9, 1, -2); box(0xffe6d2, 5, 2.2, 8, 8.5, 1.5, 4); box(0xff8a4a, 3, 12, 2.4, 0, -5.5, 5); box(0xffffff, 3, 3, 5, -4, 2, 9);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.035).texture;
  pm.dispose();
  return t;
}

/** Embers and sparks move on the graphics chip: position = start + speed * t + gravity. */
export function particles({ count, color, size, make, gravity = 0, loop = 0, soft = 1 }) {
  const p = new Float32Array(count * 3), v = new Float32Array(count * 3), r = new Float32Array(count);
  for (let i = 0; i < count; i++) { const [a, b] = make(i); p.set(a, i * 3); v.set(b, i * 3); r[i] = Math.random(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('v', new THREE.BufferAttribute(v, 3)); g.setAttribute('r', new THREE.BufferAttribute(r, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: loop ? 0 : 99 }, map: { value: glowTexture() }, c: { value: new THREE.Color(color) }, size: { value: size }, px: { value: 800 }, fade: { value: 1 } },
    vertexShader: `uniform float t,size,px; attribute vec3 v; attribute float r; varying float a;
      void main(){ float life=${loop ? `mod(t+r*${loop.toFixed(1)},${loop.toFixed(1)})/${loop.toFixed(1)}` : 't*(0.7+r*0.9)'};
        float s=${loop ? `life*${loop.toFixed(1)}` : 't'};
        vec3 q=position+v*s; q.y+=${(-gravity / 2).toFixed(2)}*s*s;
        ${loop ? 'q.x+=sin(t*0.7+r*40.0)*0.25*life; q.z+=cos(t*0.5+r*20.0)*0.2;' : ''}
        a=${loop ? 'smoothstep(0.0,0.15,life)*(1.0-smoothstep(0.55,1.0,life))*(0.55+0.45*sin(t*6.0+r*60.0))' : 'clamp(1.0-life,0.0,1.0)'};
        vec4 e=modelViewMatrix*vec4(q,1.0); gl_Position=projectionMatrix*e; gl_PointSize=min(64.0,size*(0.4+r)*px/-e.z); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 c; uniform float fade; varying float a;
      void main(){ float k=texture2D(map,gl_PointCoord).a; gl_FragColor=vec4(c*(1.0+${soft.toFixed(1)}*k*k),k*a*fade); }`,
  });
  const o = new THREE.Points(g, m); o.frustumCulled = false;
  return o;
}
