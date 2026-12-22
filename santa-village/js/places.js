// The four vignettes. Local axes: x right, y up, the open front at z = 0 and the back wall at negative z.
// Fixed parts go into the static kit `k`. Moving parts live in a group and follow time `t`.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { Kit, make, MAT, TAU, clamp, lerp, span, hash, hop, vary, sign, plume, halo, fx, tint, Cloth } from './kit.js';
import { Person, Reindeer, Snowman } from './people.js';
import { dressWorkshop, dressBakery, dressStables, dressRink } from './details.js';
import { PLACE, roof, chimney, wreath, windowPane, lampPost, giftBox, bow, ground, smokes } from './world.js';

const group = (parent, ...kids) => { const g = new THREE.Group(); g.add(...kids); parent.add(g); return g; };
export function garland(k, a, b, sag, n = 26) {
  for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u) - 4 * sag * u * (1 - u), z = lerp(a[2], b[2], u); for (let j = 0; j < 3; j++) k.ball(0.11, vary(['#1f5f41', '#2a7a52', '#184d37'][j], i + j, 0.08), [x + (hash(i * 3 + j) - 0.5) * 0.16, y + (hash(i * 5 + j) - 0.5) * 0.12, z + (hash(i * 7 + j) - 0.5) * 0.1], [1.2, 0.7, 0.8], [0, 0, hash(i + j) * 3], 1, 7); if (i % 4 === 2) k.ball(0.05, '#e2333f', [x, y - 0.06, z + 0.11], undefined, undefined, 1, 8); }
}
export function planks(k, w, h, d, n, color, p, ry = 0) { k.at(p, ry, 1, () => { for (let i = 0; i < n; i++) k.box(w / n - 0.012, h, d, vary(color, i + w + p[0], 0.08), [-w / 2 + (i + 0.5) * (w / n), h / 2, 0], [0, 0, 0], 0.018); k.box(w, h, d * 0.6, vary(color, 2, 0).multiplyScalar(0.4), [0, h / 2, 0], [0, 0, 0], 0); }); }
export function floorboards(k, w, d, n, color, y = 0) { for (let i = 0; i < n; i++) k.box(w, 0.1, d / n - 0.015, vary(color, i * 3 + w, 0.07), [0, y - 0.05, -(i + 0.5) * (d / n)], [0, 0, 0], 0.015); }
export function lantern(k, g, list, p, drop = 0.5) {
  const [x, y, z] = p; k.rod([x, y + drop, z], [x, y + 0.26, z], 0.012, '#241a22'); k.add(new THREE.ConeGeometry(0.17, 0.14, 8), '#241a22', [x, y + 0.2, z]); k.cyl(0.12, 0.13, 0.03, '#241a22', [x, y - 0.13, z]); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.78; k.rod([x + Math.cos(a) * 0.1, y - 0.12, z + Math.sin(a) * 0.1], [x + Math.cos(a) * 0.1, y + 0.14, z + Math.sin(a) * 0.1], 0.01, '#241a22'); }
  g.cyl(0.075, 0.075, 0.2, '#ffab45', p, [0, 0, 0], 8, 3); list.push(k.world(p));
}
const mug = (k, x, y, z, s, color) => k.at([x, y, z], -0.35, s, () => { k.lathe([[0.001, 0], [0.4, 0.01], [0.46, 0.1], [0.48, 0.85], [0.44, 0.88], [0.42, 0.8], [0.4, 0.78]], color, [0, 0, 0], undefined, 28); k.cyl(0.43, 0.43, 0.02, '#4a2213', [0, 0.77, 0], [0, 0, 0], 28); k.ring(0.22, 0.062, color, [0.6, 0.46, 0], [0, 0, 0], [0.8, 1.05, 1]); k.add(new THREE.TorusGeometry(0.475, 0.03, 8, 32).rotateX(Math.PI / 2), '#fff3df', [0, 0.62, 0]); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.ball(0.05, '#fff3df', [Math.sin(a) * 0.475, 0.4, Math.cos(a) * 0.475], undefined, undefined, 1, 8); } for (const [mx, mz] of [[-0.15, 0.1], [0.13, 0.14], [0.02, -0.14]]) k.box(0.2, 0.16, 0.2, '#fff8ef', [mx, 0.83, mz], [0.1, mx * 4, 0.08], 0.06); });

/* ---------- Toys ---------- */
export const TOYS = [
  (k) => { k.box(0.2, 0.09, 0.46, '#d2362f', [0, 0.13, 0]); k.box(0.22, 0.24, 0.19, '#2f76b8', [0, 0.27, -0.14]); k.box(0.26, 0.035, 0.24, '#f2b63e', [0, 0.405, -0.14]); k.cyl(0.085, 0.085, 0.25, '#3a8f5c', [0, 0.24, 0.09], [Math.PI / 2, 0, 0]); k.cyl(0.045, 0.03, 0.13, '#f2b63e', [0, 0.37, 0.15]); for (const s of [-1, 1]) for (const z of [-0.14, 0.02, 0.16]) { k.cyl(0.07, 0.07, 0.04, '#7a4626', [s * 0.12, 0.07, z], [0, 0, Math.PI / 2]); k.cyl(0.025, 0.025, 0.05, '#f2b63e', [s * 0.125, 0.07, z], [0, 0, Math.PI / 2], 8); } },
  (k) => { const b = '#a9713c', p = '#e6bf8d'; k.ball(0.14, b, [0, 0.15, 0], [1, 1.05, 0.9]); k.ball(0.095, p, [0, 0.15, 0.06]); k.ball(0.125, b, [0, 0.37, 0.01]); k.ball(0.058, p, [0, 0.34, 0.11]); k.ball(0.02, '#2a1814', [0, 0.355, 0.165]); for (const s of [-1, 1]) { k.ball(0.052, b, [s * 0.1, 0.47, 0]); k.ball(0.07, b, [s * 0.1, 0.05, 0.1], [0.9, 0.9, 1.3]); k.ball(0.06, b, [s * 0.16, 0.2, 0.05], [0.8, 1.4, 0.9], [0, 0, s * 0.5]); k.ball(0.017, '#2a1814', [s * 0.045, 0.4, 0.12]); } bow(k, [0, 0.235, 0.12], 0.1, '#d2362f'); },
  (k) => giftBox(k, 0, 0, 0, 0.36, 0.3, 0.36, '#2f8a55'),
  (k) => { k.ball(0.19, '#f2b63e', [0, 0.19, 0], undefined, [0.3, 0, 0.3], 1, 20); k.ring(0.19, 0.028, '#d2362f', [0, 0.19, 0], [1.2, 0.3, 0]); k.ring(0.186, 0.028, '#2f76b8', [0, 0.19, 0], [0.2, 0.7, 0]); },
  (k) => { k.cyl(0.18, 0.18, 0.24, '#c8374a', [0, 0.14, 0], [0, 0, 0], 20); k.cyl(0.19, 0.19, 0.04, '#f2b63e', [0, 0.03, 0], [0, 0, 0], 20); k.cyl(0.19, 0.19, 0.04, '#f2b63e', [0, 0.26, 0], [0, 0, 0], 20); k.cyl(0.17, 0.17, 0.05, '#fff6e3', [0, 0.265, 0], [0, 0, 0], 20); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, b = a + TAU / 16; k.rod([Math.sin(a) * 0.185, 0.25, Math.cos(a) * 0.185], [Math.sin(b) * 0.185, 0.05, Math.cos(b) * 0.185], 0.009, '#ffe2a0'); } },
  (k) => k.at([0, 0, 0], 0, 0.52, () => nutcracker(k)),
  (k) => giftBox(k, 0, 0, 0, 0.32, 0.38, 0.32, '#7b4fb0', '#ffd2e6'),
];
export function nutcracker(k, wood) {
  const q = (c) => (wood ? '#c9985f' : c); k.cyl(0.24, 0.26, 0.07, q('#2f5d49'), [0, 0.035, 0]);
  for (const s of [-1, 1]) { k.cyl(0.075, 0.075, 0.32, q('#f2ecdf'), [s * 0.09, 0.25, 0]); k.cyl(0.085, 0.09, 0.14, q('#1f1d30'), [s * 0.09, 0.13, 0.01]); k.cyl(0.058, 0.055, 0.32, q('#b2273a'), [s * 0.235, 0.56, 0]); k.ball(0.055, q('#f3bd94'), [s * 0.235, 0.38, 0]); k.ball(0.085, q('#f2b63e'), [s * 0.225, 0.72, 0], [1.1, 0.5, 1.1]); }
  k.cyl(0.165, 0.15, 0.36, q('#c8303f'), [0, 0.57, 0]); k.cyl(0.158, 0.158, 0.05, q('#1f1d30'), [0, 0.43, 0]); for (const y of [0.5, 0.58, 0.66]) k.ball(0.022, q('#f2b63e'), [0, y, 0.16]);
  k.cyl(0.125, 0.125, 0.24, q('#f3bd94'), [0, 0.88, 0]); k.box(0.15, 0.09, 0.07, q('#ffffff'), [0, 0.8, 0.1]); for (const s of [-1, 1]) { k.ball(0.02, q('#1d1210'), [s * 0.05, 0.93, 0.118]); k.ball(0.05, q('#4a2818'), [s * 0.05, 0.865, 0.12], [1.2, 0.35, 0.4], [0, 0, s * -0.3]); }
  k.cyl(0.15, 0.135, 0.24, q('#22336b'), [0, 1.1, 0]); k.cyl(0.155, 0.155, 0.04, q('#f2b63e'), [0, 1.0, 0]); k.ball(0.045, q('#f2b63e'), [0, 1.12, 0.145]); k.ball(0.05, q('#c8303f'), [0, 1.27, 0.06], [0.7, 1.4, 0.7]);
}
/** Striped cane, hook at the top. */
export function cane(k, p = [0, 0, 0], s = 1, rz = 0) {
  const pts = []; for (let i = 0; i <= 7; i++) pts.push([0, i * 0.06 - 0.12, 0]); for (let i = 1; i <= 7; i++) { const a = Math.PI - (i / 7) * Math.PI * 1.1; pts.push([0.09 + Math.cos(a) * 0.09, 0.3 + Math.sin(a) * 0.09, 0]); }
  const c = Math.cos(rz), n = Math.sin(rz), f = ([x, y, z]) => [p[0] + (x * c - y * n) * s, p[1] + (x * n + y * c) * s, p[2] + z]; for (let i = 0; i < pts.length - 1; i++) k.rod(f(pts[i]), f(pts[i + 1]), 0.032 * s, i % 2 ? '#d22a38' : '#fff8f0', undefined, 8);
}
function gingerman(k, x, y, z, s = 1) { const b = '#a85a26'; k.at([x, y, z], 0, s, () => { k.ball(0.075, b, [0, 0.27, 0], [1, 1, 0.42]); k.box(0.11, 0.16, 0.055, b, [0, 0.14, 0], undefined, 0.027); for (const q of [-1, 1]) { k.rod([0, 0.18, 0], [q * 0.12, 0.2, 0], 0.03, b); k.rod([q * 0.02, 0.1, 0], [q * 0.06, 0.0, 0], 0.033, b); k.ball(0.011, '#fff', [q * 0.027, 0.285, 0.033]); } k.ring(0.03, 0.006, '#fff', [0, 0.26, 0.032], [0, 0, Math.PI * 1.15], undefined, Math.PI * 0.7); k.ball(0.013, '#e2333f', [0, 0.17, 0.03]); k.ball(0.013, '#4be07c', [0, 0.12, 0.03]); }); }

export class Place {
  constructor(ctx, at) { Object.assign(this, ctx); this.lamps = []; this.root = new THREE.Group(); this.root.position.set(at.x, at.y, at.z); this.root.rotation.y = at.ry || 0; this.root.updateMatrixWorld(true); this.scene.add(this.root); this.k = new Kit(); this.sh = new Kit(); }
  /** Builds fixed parts in world space, so all of them merge into one mesh. */
  fixed(fn) { this.k.base = this.sh.base = this.g.base = this.root.matrixWorld.clone(); fn(this.k, this.g); this.g.base = new THREE.Matrix4(); const add = (m) => { m.receiveShadow = true; this.scene.add(m); return m; }; this.mesh = add(this.k.mesh()); if (this.sh.parts.length) add(this.sh.mesh(MAT.shiny)); }
  /** Big candy cane or parcel that stands in the snow in front. */
  snowCane(k, x, z, s, r) { const y = this.snowAt(x, z); cane(k, [x, y + 0.2 * s, z], s, r); k.ball(0.26, '#eaf1ff', [x, y - 0.02, z], [1.2, 0.5, 1.1]); }
  snowAt(x, z) { const p = this.world(x, 0, z); return ground(p.x, p.z) - this.root.position.y; }
  sign(text, w, h, p, bg, size) { const s = sign(text, w, h, bg, size); s.position.set(...p); this.root.add(s); }
  who(o, ...at) { const p = new Person(o); p.put(...at); this.root.add(p); return p; }
  prop(fn, mat) { const m = make(fn, mat); this.root.add(m); return m; }
  world(x, y, z) { return this.root.localToWorld(new THREE.Vector3(x, y, z)); }
  shine(t) { for (const p of this.lamps) halo(p, 1.5, '#ff9a3a', 0.34 + 0.05 * Math.sin(t * 7 + p.x * 9) + 0.04 * Math.sin(t * 13 + p.x)); }
}

/* ---------- 1. Toy workshop ---------- */
export class Workshop extends Place {
  constructor(ctx) {
    super(ctx, PLACE.workshop);
    this.fixed((k, g) => {
      k.box(12.6, 0.5, 6.6, '#5b3a2c', [0, -0.32, -3]); floorboards(k, 12, 6, 12, '#8f5630', 0.02);
      planks(k, 12, 4.1, 0.16, 22, '#a5623a', [0, 0, -6]); planks(k, 6, 4.1, 0.16, 11, '#98582f', [-6, 0, -3], Math.PI / 2); planks(k, 6, 4.1, 0.16, 11, '#98582f', [6, 0, -3], Math.PI / 2);
      for (const x of [-6, 6]) k.box(0.34, 4.2, 0.34, '#5a3322', [x, 2.05, 0]); k.box(12.7, 0.34, 0.36, '#5a3322', [0, 4.15, 0]);
      const H = 3; for (let i = 0; i < 24; i++) { const x = -6 + (i + 0.5) * 0.5, h = H * (1 - Math.abs(x) / 6); if (h > 0.1) k.box(0.485, h, 0.14, vary('#a5623a', i + 60, 0.08), [x, 4.3 + h / 2, -0.12], undefined, 0.015); }
      roof(k, { w: 12, d: 7.2, h: H, y: 4.25, z: -3, color: '#9c3038', over: 0.75, snow: 0.26, back: '#8a4c2a' }); chimney(k, 3.4, 5.2, -3.6, 2.4); smokes.push(k.world([3.4, 7.8, -3.6]));
      for (const s of [-1, 1]) k.rod([s * 3.4, 4.32, 0.02], [0, 6.6, 0.02], 0.09, '#5a3322'); windowPane(k, g, 0.7, 0.7, [0, 6.05, 0.0]);
      garland(k, [-5.8, 3.95, 0.16], [0, 3.95, 0.16], 0.14, 34); garland(k, [0, 3.95, 0.16], [5.8, 3.95, 0.16], 0.14, 34); k.drift([-6.6, -0.05, 0.5], [6.6, -0.05, 0.5], 0.24, 4, 0.55);
      // Workbenches
      const bench = (x, w, z = -2.1) => { k.box(w, 0.11, 0.95, '#c68a4e', [x, 0.72, z]); for (const s of [-1, 1]) for (const q of [-1, 1]) k.box(0.13, 0.68, 0.13, '#7b4a2a', [x + s * (w / 2 - 0.12), 0.35, z + q * 0.36]); k.box(w - 0.2, 0.08, 0.75, '#7b4a2a', [x, 0.2, z]); };
      bench(-3.35, 4.2); bench(-0.05, 1.7);
      for (let i = 0; i < 16; i++) k.ring(0.05, 0.014, '#e8c088', [-5.1 + hash(i) * 3.6, 0.05, -1.4 + hash(i + 9) * 0.7], [1.2, hash(i) * 3, 0], undefined, 4.5);
      for (const [x, c] of [[-1.62, '#c8303f'], [-1.45, '#2f76b8'], [-1.58, '#f2b63e']]) { k.cyl(0.07, 0.06, 0.12, '#cfd6e6', [x, 0.84, -1.78 - (c === '#f2b63e' ? 0.18 : 0)]); k.cyl(0.06, 0.06, 0.02, c, [x, 0.9, -1.78 - (c === '#f2b63e' ? 0.18 : 0)]); }
      k.cyl(0.09, 0.09, 0.09, '#fff3df', [0.62, 0.83, -1.85]); k.cyl(0.1, 0.1, 0.05, '#c8303f', [0.62, 0.83, -1.85]);
      // Back wall: shelves, tools, window
      for (const [x, y, w, n, o] of [[2.9, 2.35, 4.6, 8, 0], [2.9, 3.2, 4.6, 8, 3], [-4.4, 2.5, 2.2, 4, 1], [-4.4, 3.3, 2.2, 4, 5]]) { k.box(w, 0.09, 0.55, '#6b3d22', [x, y, -5.65]); for (const s of [-1, 1]) k.box(0.08, 0.3, 0.35, '#5a3322', [x + s * (w / 2 - 0.25), y - 0.16, -5.75]); for (let i = 0; i < n; i++) k.at([x - w / 2 + 0.32 + (i * (w - 0.64)) / (n - 1), y + 0.045, -5.62], (hash(i + o) - 0.5) * 0.9, 1, () => TOYS[(i + o) % 7](k)); }
      windowPane(k, g, 1.25, 1.25, [-0.75, 2.85, -5.88]); for (const o of g.parts.slice(-2)) o.c.set('#2b4a9a').multiplyScalar(0.8);
      k.box(1.5, 1, 0.06, '#7b4b2c', [-2.35, 2.75, -5.87]); for (const [x, l, c] of [[-2.8, 0.55, '#c98f55'], [-2.45, 0.6, '#c8374a'], [-2.1, 0.5, '#2f76b8']]) { k.rod([x, 2.5, -5.8], [x, 2.5 + l, -5.8], 0.03, c); k.box(0.22, 0.12, 0.1, '#8b97ad', [x, 2.5 + l, -5.8]); }
      k.at([-5.2, 0, -5.0], 0.4, 0.95, () => { giftBox(k, 0, 0, 0, 1, 0.8, 1, '#2f76b8'); giftBox(k, 0.1, 0.82, 0, 0.7, 0.6, 0.7, '#c8374a'); giftBox(k, 1, 0, 0.3, 0.7, 0.6, 0.7, '#3a8f5c', '#ffd2e6'); });
      // Conveyor frame
      const a = [1.5, 0.98, -2.5], b = [4.05, 1.72, -2.5], sl = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.belt = { a, b, sl };
      k.box(L, 0.1, 0.62, '#24243a', [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -2.5], [0, 0, sl]); for (const s of [-1, 1]) k.box(L + 0.1, 0.16, 0.06, '#4d9180', [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -2.5 + s * 0.34], [0, 0, sl]); for (const u of [0.15, 0.85]) for (const s of [-1, 1]) k.box(0.1, lerp(a[1], b[1], u), 0.1, '#3a3852', [lerp(a[0], b[0], u), lerp(a[1], b[1], u) / 2, -2.5 + s * 0.3]);
      // Toy maker
      k.box(1, 1.7, 1.15, '#2f8068', [1.1, 0.85, -3.15], undefined, 0.12); k.box(1.12, 0.14, 1.27, '#f2b63e', [1.1, 1.74, -3.15]); k.cyl(0.16, 0.2, 0.5, '#f2b63e', [1.1, 2.0, -3.3]); k.box(0.5, 0.5, 0.3, '#17182a', [1.42, 1.15, -2.62]);
      k.ball(0.6, '#8f1c2e', [5.05, 1.32, -2.5], [0.93, 0.12, 0.93]);
      for (const [x, z, s, r] of [[-5.1, 1.4, 2.0, 0.1], [-4.4, 1.8, 1.5, -0.12]]) this.snowCane(k, x, z, s, r);
      for (const [x, z, w, c, q] of [[3.5, 1.9, 0.75, '#2f76b8', '#ffe2a0'], [4.35, 1.6, 0.9, '#c8374a', '#ffe2a0'], [4.0, 2.4, 0.5, '#3a8f5c', '#ffd2e6'], [-3.2, 2.1, 0.6, '#7b4fb0', '#ffe2a0']]) { const y = this.snowAt(x, z) - 0.05; giftBox(k, x, y, z, w, w * 0.8, w, c, q, x); k.drift([x - w * 0.7, y, z + w * 0.5], [x + w * 0.7, y, z + w * 0.5], 0.09, x, 0.6); }
      for (const p of [[-3.4, 3.1, -2.2], [0.2, 3.2, -2.8], [3.6, 3.3, -2]]) lantern(k, g, this.lamps, p, 0.9);
      this.bulbs.string(k, [-6.75, 4.05, 0.72], [0, 7.42, 0.72], 0.16, 22); this.bulbs.string(k, [0, 7.42, 0.72], [6.75, 4.05, 0.72], 0.16, 22);
    });
    this.sign('Santa’s Toy Workshop', 4.3, 0.82, [0, 5.05, 0.06]);
    this.stack = this.world(1.1, 2.25, -3.3);
    // Moving parts
    this.train = this.prop(TOYS[0]); this.train.position.set(-3.65, 0.78, -2.0); this.train.scale.setScalar(1.35); this.train.rotation.y = 1.15;
    this.hammerer = this.who({ coat: '#2f8a55', hatColor: '#c8374a' }, -4.5, 0.26, -2.95, 0.32); this.hammerer.give(-1, make((k) => { k.rod([0, 0, -0.1], [0, 0, 0.32], 0.026, '#c98f55'); k.box(0.12, 0.24, 0.13, '#8b97ad', [0, 0, 0.34]); }));
    const wood = this.prop((k) => nutcracker(k, true)), painted = make((k) => nutcracker(k), MAT.solid.clone()); this.clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0); painted.material.clippingPlanes = [this.clip]; painted.scale.setScalar(1.012); this.nut = group(this.root, wood, painted); this.nut.position.set(-1.8, 0.78, -2.05); this.nut.rotation.y = 0.12; this.nut.scale.setScalar(0.82);
    this.painter = this.who({ coat: '#e08a2a', hatColor: '#7b4fb0', pants: '#5a3f8c' }, -2.62, 0.26, -2.95, 0.6); this.painter.give(-1, make((k) => { k.rod([0, -0.02, -0.06], [0, 0.03, 0.2], 0.013, '#8c5a33'); k.ball(0.032, '#d2303d', [0, 0.035, 0.22], [0.8, 0.8, 1.5]); })); this.painter.give(1, make((k) => { k.cyl(0.17, 0.17, 0.025, '#d9a468', [0, 0, 0]); for (const [x, z, c] of [[0.08, 0.05, '#d2303d'], [-0.06, 0.09, '#2f76b8'], [0, -0.08, '#f2b63e']]) k.ball(0.035, c, [x, 0.02, z], [1, 0.4, 1]); }), [0.04, 0.05, 0.08], [0.35, 0, -0.2]);
    this.wrapper = this.who({ coat: '#c8374a', hatColor: '#2f8a55', pants: '#2f6a4a' }, -0.05, 0.36, -2.95, 0);
    this.box = ['#c8374a', '#2f76b8', '#7b4fb0', '#3a8f5c'].map((c) => make((k) => { k.box(0.62, 0.44, 0.5, c, [0, 0.22, 0]); k.box(0.66, 0.11, 0.54, vary(c, 1, 0.12), [0, 0.4, 0]); })); const rib = (fn) => make(fn);
    this.ribX = rib((k) => k.box(0.67, 0.46, 0.09, '#ffe2a0', [0, 0.23, 0], undefined, 0.01)); this.ribZ = rib((k) => k.box(0.1, 0.465, 0.55, '#ffe2a0', [0, 0.232, 0], undefined, 0.01)); this.bow = rib((k) => bow(k, [0, 0, 0], 0.2, '#ffe2a0')); this.bow.position.y = 0.46; this.parcel = group(this.root, ...this.box, this.ribX, this.ribZ, this.bow);
    this.cogs = [[0.86, 1.05, 0.26, 1], [1.22, 0.72, 0.17, -1.53]].map(([x, y, r, w]) => { const m = this.prop((k) => { k.cyl(r, r, 0.08, '#f2b63e', [0, 0, 0], [Math.PI / 2, 0, 0], 20); k.cyl(r * 0.4, r * 0.4, 0.12, '#a86f1c', [0, 0, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.box(r * 0.3, r * 0.3, 0.08, '#f2b63e', [Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, 0], [0, 0, a], 0.01); } }, MAT.shiny); m.position.set(x, y, -2.53); m.userData.w = w; return m; });
    this.slats = Array.from({ length: 11 }, () => { const m = this.prop((k) => k.box(0.05, 0.03, 0.58, '#6d7196', [0, 0.06, 0], undefined, 0.01)); m.rotation.z = this.belt.sl; return m; });
    this.toys = Array.from({ length: 35 }, (_, i) => { const m = this.prop(TOYS[i % 7]); m.visible = false; return m; });
    this.sack = this.prop((k) => { k.lathe([[0.001, 0], [0.75, 0.0], [0.98, 0.25], [0.95, 0.75], [0.72, 1.18], [0.6, 1.36], [0.66, 1.46], [0.58, 1.46], [0.54, 1.3]], '#c02536', [0, 0, 0], undefined, 28); k.ring(0.64, 0.11, '#fff3df', [0, 1.45, 0], [Math.PI / 2, 0, 0]); k.horn([[0.5, 1.3, 0.5], [0.72, 1.12, 0.62], [0.8, 0.85, 0.65]], [0.03, 0.03, 0.03], '#f2b63e', 6); }); this.sack.position.set(5.05, 0, -2.5);
    this.checker = this.who({ coat: '#2f76b8', hatColor: '#2f76b8', pants: '#d8c9ac', glasses: true }, 2.75, 0, -1.25, 0.3); this.checker.give(1, make((k) => { k.box(0.36, 0.46, 0.03, '#8f5a30', [0, 0.1, 0]); k.box(0.3, 0.38, 0.035, '#fffaf0', [0, 0.09, -0.006]); k.box(0.12, 0.05, 0.05, '#c9d3e4', [0, 0.32, 0]); }), [-0.1, 0.02, 0.04], [-0.75, 0.15, 0]); this.checker.give(-1, make((k) => { k.rod([0, -0.08, 0.03], [0, 0.13, -0.05], 0.014, '#f2b63e'); }));
    this.extra = dressWorkshop(this);
  }
  update(t) {
    this.extra(t);
    this.shine(t); plume(this.stack, t, { n: 6, h: 1, r0: 0.2, r1: 0.7, wind: 0.15, rate: 0.35, a: 0.3, color: '#ffe9cf' });
    // Hammer: slow lift, quick strike
    const h = (t * 1.1) % 1, up = h < 0.7 ? span(h, 0, 0.7) : 1 - ((h - 0.7) / 0.3) ** 3, hit = h < 0.14 ? 1 - h / 0.14 : 0;
    this.hammerer.pose({ R: [lerp(0.14, -0.2, up), lerp(0.86, 1.24, up), lerp(0.44, 0.24, up)], L: [0.4, 0.66, 0.34], nod: 0.3 - up * 0.1, look: 0.12, lean: 0.1 - up * 0.06 }, t); this.hammerer.armR.hand.rotation.set(lerp(0.35, -0.95, up), 0.25, 0); this.train.position.y = 0.78 + hit * 0.02;
    if (hit) for (let i = 0; i < 7; i++) { const p = this.world(-3.95 + Math.cos(i * 0.9) * 0.4 * (1 - hit), 1.22 + Math.sin(i * 1.7) * 0.16 * (1 - hit) + (1 - hit) * 0.16, -2.2 + Math.sin(i * 0.9) * 0.3 * (1 - hit)); halo(p, 0.17, '#ffc46b', hit); }
    // Paint creeps up the nutcracker, then a fresh one takes its place
    const n = (t / 17) % 1, paint = span(n, 0.05, 0.85) * 1.36, sw = Math.sin(t * 4.6), swap = Math.min(span(n, 0, 0.035), 1 - span(n, 0.965, 1)); this.nut.scale.setScalar(0.82 * Math.max(0.001, swap)); this.clip.constant = PLACE.workshop.y + 0.78 + paint * 0.82;
    this.painter.pose({ R: [0.08 + sw * 0.05, clamp(0.6 + paint * 0.72, 0.7, 1.18), 0.42], L: [0.36, 0.7, 0.3], nod: 0.24 - paint * 0.2, look: 0.22, tilt: sw * 0.04, lean: 0.08 }, t); this.painter.armR.hand.rotation.set(0, 0.5 + sw * 0.2, 0);
    // Gift wrapping, one box every 8 seconds
    const wc = t / 8, w = wc % 1, away = span(w, 0.86, 0.98), inn = span(w, 0, 0.07), pull = Math.sin(w * TAU * 4); this.box.forEach((b, i) => { b.visible = i === Math.floor(wc) % 4; });
    this.parcel.position.set(-0.05 + away * 0.35, 0.78 + (1 - inn) * 0.35 + Math.sin(away * Math.PI) * 0.35, -2.05); this.parcel.scale.setScalar(0.85 * Math.max(0.001, inn * (1 - span(w, 0.93, 1)))); this.ribX.scale.x = Math.max(0.001, span(w, 0.12, 0.3)); this.ribZ.scale.y = Math.max(0.001, span(w, 0.33, 0.5)); this.bow.scale.setScalar(Math.max(0.001, span(w, 0.55, 0.72)));
    const wide = w > 0.55 && w < 0.85 ? 0.14 + 0.08 * hop(w * 30) : 0.36; this.wrapper.pose({ L: [wide, 0.74 + pull * 0.08, 0.44], R: [-wide, 0.74 - pull * 0.08, 0.44], nod: 0.32, lean: 0.1, tilt: pull * 0.05 }, t);
    // Conveyor
    const { a, b, sl } = this.belt; this.cogs.forEach((m) => { m.rotation.z = t * m.userData.w; }); this.slats.forEach((m, i) => { const k = (i / 11 + t * 0.06) % 1; m.position.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), a[2]); });
    this.toys.forEach((m) => { m.visible = false; }); let land = 0;
    for (let i = 0; i < 5; i++) {
      const raw = t * 0.05 + i / 5, k = (raw % 1) * 1.16, m = this.toys[(((Math.floor(raw) * 5 - i * 3) % 7) + 7) % 7 + i * 7], q = (k - 1) / 0.16; if (q > 0.75) { land = Math.max(land, 1 - (q - 0.75) / 0.25); continue; }
      m.visible = true; m.scale.setScalar(clamp(k * 12, 0.001)); if (k < 1) { m.position.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k) + 0.08, a[2]); m.rotation.set(0, 0.5, 0); m.rotation.z = sl; } else { m.position.set(lerp(b[0], 5.05, q / 0.75), b[1] + 0.08 + 1.0 * q - 2.2 * q * q, a[2]); m.rotation.set(0, 0.5, sl - q * 1.6); }
    }
    const sq = Math.sin(land * Math.PI) * 0.05; this.sack.scale.set(1 + sq, 1 - sq, 1 + sq);
    this.checker.pose({ L: [0.18, 0.72, 0.34], R: [0.02 + Math.sin(t * 9) * 0.03, 0.88 + Math.cos(t * 7) * 0.02, 0.42], nod: 0.18 + (Math.sin(t * 2.4) > 0.3 ? 0.12 : 0), look: Math.sin(t * 0.5) > 0.4 ? 0.7 : 0.05 }, t);
  }
}

/* ---------- 2. Bakery and cocoa stand ---------- */
export class Bakery extends Place {
  constructor(ctx) {
    super(ctx, PLACE.bakery); const X = -2.2; this.X = X;
    this.fixed((k, g) => {
      k.box(8.2, 0.5, 6, '#6b4032', [X, -0.32, -2.7]); k.at([X, 0, 0], 0, 1, () => floorboards(k, 7.6, 5.4, 11, '#a8693c', 0.02));
      k.box(7.6, 4, 0.16, '#ecc08c', [X, 2, -5.4]); for (const s of [-1, 1]) k.box(0.16, 4, 5.4, '#dfae7a', [X + s * 3.8, 2, -2.7]);
      for (let y = 0; y < 6; y++) for (let i = 0; i < 24; i++) k.box(0.29, 0.29, 0.04, (y + i) % 2 ? '#f5e6cf' : '#dd9f8d', [X - 3.62 + i * 0.315, 0.2 + y * 0.31, -5.3], undefined, 0.02);
      for (const s of [-1, 1]) k.box(0.32, 4.1, 0.32, '#8a4438', [X + s * 3.8, 2, 0]); k.box(8, 0.32, 0.34, '#8a4438', [X, 4.05, 0]);
      const H = 2.5; k.plate([[-3.9, 0], [3.9, 0], [0, H]], 0.12, '#efd6b0', [X, 4.18, -0.2]); k.at([X, 0, 0], 0, 1, () => roof(k, { w: 7.8, d: 6.4, h: H, y: 4.1, z: -2.7, color: '#4767a8', over: 0.6, snow: 0.24, back: '#d8a878' })); windowPane(k, g, 0.62, 0.62, [X, 5.75, -0.06], 0, '#8a4438');
      garland(k, [X - 3.6, 3.85, 0.18], [X, 3.85, 0.18], 0.12, 22); garland(k, [X, 3.85, 0.18], [X + 3.6, 3.85, 0.18], 0.12, 22); k.drift([X - 4.2, -0.05, 0.4], [6.2, -0.05, 0.4], 0.22, 14, 0.55);
      // Brick oven, turned a little towards the room
      k.at([X - 2.15, 0, -4.1], 0.62, 1, () => {
        this.ovenPoint = k.world([0, 1.1, 0.1]); const br = (x, y, z, w, i, r) => k.box(w, 0.2, 0.2, vary('#b5614a', i, 0.14), [x, y, z], r, 0.035);
        for (const s of [-1, 1]) k.box(0.62, 1.75, 1.5, '#7c4032', [s * 0.86, 0.87, 0]); k.box(2.3, 0.72, 1.5, '#7c4032', [0, 0.36, 0]); k.box(2.3, 1.75, 0.3, '#2a0f0c', [0, 0.87, -0.62]); k.ball(1.17, '#7c4032', [0, 1.72, 0], [1, 0.72, 0.68]); k.cyl(0.36, 0.52, 3.4, '#8f4a3b', [0, 3.6, -0.1]);
        let n = 0; for (let r = 0; r < 8; r++) for (let i = 0; i < 6; i++) { const x = -1.0 + i * 0.4 + (r % 2 ? 0.1 : -0.06), y = 0.1 + r * 0.225; if (y > 0.68 && Math.abs(x) < 0.62) continue; br(x, y, 0.72, 0.37, n++); }
        for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; br(Math.cos(a) * 0.68, 1.12 + Math.sin(a) * 0.62, 0.78, 0.2, i + 90, [0, 0, a]); } for (let r = 0; r < 9; r++) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + r * 0.35; k.box(0.24, 0.17, 0.08, vary('#a5573f', r * 9 + i, 0.14), [Math.sin(a) * 0.45, 2.5 + r * 0.2, Math.cos(a) * 0.45 - 0.1], [0, a, 0], 0.03); }
        k.box(1.9, 0.12, 0.5, '#d8c4ad', [0, 0.78, 0.86]); k.plate([[-0.62, 0], [0.62, 0], [0.6, 0.35], [0.42, 0.62], [0, 0.72], [-0.42, 0.62], [-0.6, 0.35]], 0.3, '#1c0807', [0, 0.84, 0.32], undefined, 0); for (let i = 0; i < 5; i++) k.cyl(0.1, 0.1, 0.9, vary('#7a4a2c', i, 0.1), [-0.4 + i * 0.2, 0.94, 0.55], [Math.PI / 2, 0, 0], 8);
      });
      // Shelves and counter
      for (const y of [2.35, 3.15]) { k.box(4, 0.09, 0.5, '#8a5030', [X + 1.5, y, -5.1]); for (const s of [-1, 1]) k.box(0.08, 0.26, 0.3, '#6d3b22', [X + 1.5 + s * 1.7, y - 0.15, -5.2]); }
      for (let i = 0; i < 7; i++) { const x = X - 0.25 + i * 0.58, c = ['#d2303d', '#4be07c', '#f2b63e', '#ff7ac8', '#4fa6ff', '#fff3df', '#d2303d'][i]; k.cyl(0.17, 0.17, 0.36, vary(c, i, 0.1), [x, 3.38, -5.08]); k.cyl(0.18, 0.18, 0.07, '#a9693f', [x, 3.6, -5.08]); k.box(0.2, 0.12, 0.02, '#fff8ea', [x, 3.38, -4.9], undefined, 0.008); }
      for (let i = 0; i < 6; i++) { const x = X - 0.15 + i * 0.65; k.ball(0.25, vary('#bf7634', i, 0.08), [x, 2.52, -5.05], [1, 0.62, 0.72]); for (const o of [-0.1, 0, 0.1]) k.box(0.03, 0.03, 0.2, '#f0c98f', [x + o, 2.665 - Math.abs(o) * 0.15, -5], [0, 0.5, 0], 0.01); }
      k.box(3.1, 0.12, 0.95, '#f3e2c7', [X + 1.85, 0.84, -1.75]); k.box(2.95, 0.8, 0.8, '#3f8078', [X + 1.85, 0.4, -1.75]); for (let i = 0; i < 4; i++) k.box(0.62, 0.55, 0.04, '#5aa297', [X + 0.78 + i * 0.715, 0.41, -1.34]);
      k.at([X + 2.85, 0.9, -1.8], -0.25, 1, () => { const b = '#a85a26'; k.box(0.6, 0.42, 0.5, b, [0, 0.21, 0]); k.plate([[-0.3, 0], [0.3, 0], [0, 0.3]], 0.44, b, [0, 0.42, -0.22]); for (const s of [-1, 1]) { k.box(0.5, 0.05, 0.62, '#7c3c18', [s * 0.18, 0.57, 0], [0, 0, -s * 0.78]); k.box(0.52, 0.05, 0.66, '#fff8ef', [s * 0.19, 0.61, 0], [0, 0, -s * 0.78]); k.ball(0.05, ['#e2333f', '#4be07c'][(s + 1) / 2], [s * 0.18, 0.3, 0.26]); } k.box(0.16, 0.25, 0.03, '#ffd98c', [0, 0.13, 0.255]); });
      k.cyl(0.2, 0.2, 0.03, '#ffffff', [X + 2.05, 0.92, -1.6]); for (let i = 0; i < 3; i++) k.ball(0.13, '#7a3f1f', [X + 2.0 + (i % 2) * 0.12, 0.98 + i * 0.09, -1.62], [1, 0.5, 1]);
      for (const p of [[X - 0.4, 3.0, -2.6], [X + 2.2, 3.05, -2.2]]) lantern(k, g, this.lamps, p, 0.95);
      // Cocoa stand
      k.at([4.0, 0, -0.4], 0, 1, () => {
        planks(k, 3.6, 3, 0.14, 9, '#7f4a30', [0, 0, -2.1]); k.at([0, 0, 0.0], 0, 1, () => floorboards(k, 3.9, 2.3, 5, '#7b4c34', 0.02));
        k.box(3.6, 0.12, 0.85, '#f3e2c7', [0, 0.92, -0.35]); k.box(3.45, 0.88, 0.7, '#8c2f3c', [0, 0.44, -0.35]); for (let i = 0; i < 7; i++) cane(k, [-1.45 + i * 0.48, 0.38, 0.03], 1.05, i % 2 ? 0.25 : -0.1);
        for (const s of [-1, 1]) for (let i = 0; i < 16; i++) k.cyl(0.08, 0.08, 0.2, i % 2 ? '#d22a38' : '#fff8f0', [s * 1.85, 0.1 + i * 0.19, 0.12], undefined, 12);
        for (let i = 0; i < 10; i++) { const c = i % 2 ? '#fff6e8' : '#cf2836', x = -1.89 + i * 0.42; k.box(0.415, 0.07, 2.6, c, [x, 3.05, -0.75], [0.26, 0, 0], 0.02); k.ball(0.21, c, [x, 2.72, 0.5], [1, 0.9, 0.18]); } k.box(4.1, 0.2, 2.2, '#eef4ff', [0, 3.22, -0.95], [0.26, 0, 0], 0.09); k.drift([-1.9, 2.98, 0.2], [1.9, 2.98, 0.2], 0.13, 33);
        mug(k, -0.98, 0.98, -0.35, 0.92, '#c8303f'); mug(k, 0.98, 0.98, -0.35, 0.92, '#2f8a55'); this.cups = [k.world([-0.98, 1.75, -0.35]), k.world([0.98, 1.75, -0.35])];         this.bulbs.string(k, [-2, 2.72, 0.62], [2, 2.72, 0.62], 0.1, 13);
      });
      for (const x of [2.9, 5.1]) lantern(k, g, this.lamps, [x, 2.4, -1.3], 0.6);
      for (const [x, z, s, r] of [[X - 3.3, 1.5, 2.0, 0.1], [X - 2.7, 1.9, 1.5, -0.12], [1.95, 1.0, 1.9, 0.12]]) this.snowCane(k, x, z, s, r);
      this.bulbs.string(k, [X - 4.5, 3.95, 0.6], [X, 6.75, 0.6], 0.14, 15); this.bulbs.string(k, [X, 6.75, 0.6], [X + 4.5, 3.95, 0.6], 0.14, 15);
    });
    smokes.push(this.world(X - 2.2, 7.2, -4.1)); this.k = null;
    this.sign('Mrs. Claus’s Bakery', 3.5, 0.72, [X, 4.78, -0.03]); this.sign('Hot cocoa', 1.7, 0.5, [4.0, 2.25, -2.38], '#3b2018');
    this.fire = Array.from({ length: 9 }, (_, i) => { const m = this.prop((k) => { for (const [r, h, c, b, z] of [[0.13, 0.62, '#ff5a14', 2.2, 0], [0.085, 0.4, '#ffa52e', 2.8, 0.05], [0.045, 0.22, '#ffe6a0', 3, 0.09]]) k.horn([[0, 0, z], [0, h * 0.4, z], [0, h, z]], [r * 0.75, r, 0.004], new THREE.Color(c).multiplyScalar(b), 8); }, MAT.glow); const a = 0.5, u = -0.48 + i * 0.12, v = 0.4 + (i % 2) * 0.12; m.position.set(X - 2.15 + Math.cos(a) * u + Math.sin(a) * v, 0.95, -4.1 - Math.sin(a) * u + Math.cos(a) * v); m.rotation.y = a; return m; });
    const trayModel = () => make((k) => { k.box(0.95, 0.04, 0.5, '#6f788e', [0, 0, 0], undefined, 0.015); for (let i = 0; i < 4; i++) gingerman(k, -0.33 + i * 0.22, 0.04, i % 2 ? 0.08 : -0.08, 0.95); });
    this.tray = group(this.root, trayModel()); this.next = group(this.root, trayModel()); this.next.position.set(X - 1.9, 1.02, -3.55); this.next.rotation.y = 0.5;
    this.mrs = this.who({ coat: '#b5273a', hat: 'bun', hatColor: '#b5273a', hair: '#eceef6', glasses: true, dress: true, apron: '#fff4e4', wide: 1.12, shoes: '#4a2a22' }, X, 0, -2.8, 0, 1.14);
    for (const a of [this.mrs.armL, this.mrs.armR]) { const mitt = make((k) => { k.ball(0.115, '#49a36c', [0, 0.01, 0.02], [0.95, 1, 1.15]); k.ring(0.085, 0.03, '#fff3df', [0, 0, -0.05]); }); a.hand.add(mitt); a.mitt = mitt; }
    const elf = (o, ...p) => { const e = this.who(o, ...p); e.give(-1, make((k) => cane(k, [0, 0, 0], 0.95))); return e; }; this.sneak = [elf({ coat: '#7b4fb0', hatColor: '#e08a2a', pants: '#3a5f8c', sing: true }, 4.0, 0.12, -1.5, 0), elf({ coat: '#2f8a55', hatColor: '#c8374a', sing: true }, 6.25, 0, 0.35, -0.55)];
    this.extra = dressBakery(this);
  }
  update(t) {
    this.extra(t);
    this.shine(t); const X = this.X, fl = 0.85 + 0.1 * Math.sin(t * 8.1) + 0.07 * Math.sin(t * 13.7); this.flicker = fl;
    this.fire.forEach((m, i) => { m.scale.set(1, 0.7 + 0.32 * Math.sin(t * (6 + hash(i) * 5) + i * 2), 1); m.rotation.z = Math.sin(t * 5 + i) * 0.14; }); halo(this.ovenPoint, 3.4, '#ff6a1e', 0.42 * fl);
    for (let i = 0; i < 6; i++) { const k = (t * 0.5 + i / 6) % 1; halo(new THREE.Vector3(this.ovenPoint.x + Math.sin(i * 4 + t) * 0.3, this.ovenPoint.y - 0.1 + k * 0.7, this.ovenPoint.z + 0.45), 0.09, '#ffb04a', 1 - k); }
    for (const c of this.cups) { plume(c, t + c.x, { n: 9, h: 1.7, r0: 0.35, r1: 1.0, wind: 0.2, rate: 0.16, a: 0.55, color: '#fff1e0' }); }
    // Mrs. Claus: reach in, lift the tray, walk to the counter, set it down, walk back. 12 second loop.
    const k = (t / 12) % 1, out = span(k, 0.1, 0.26), go = span(k, 0.3, 0.47), set = span(k, 0.47, 0.55), back = span(k, 0.8, 0.96), held = k < 0.57, P0 = [X - 0.72, -3.0], P1 = [X + 1.0, -2.85], m = go - back;
    const px = lerp(P0[0], P1[0], m), pz = lerp(P0[1], P1[1], m), walking = (k > 0.3 && k < 0.47) || (k > 0.8 && k < 0.96), ry = lerp(-1.75, 0.05, span(k, 0.29, 0.44)) - 1.8 * span(k, 0.78, 0.94);
    this.mrs.position.set(px, walking ? hop(t * 7) * 0.035 : 0, pz); this.mrs.rotation.y = ry; const f = [Math.sin(ry), Math.cos(ry)], carry = [px + f[0] * 0.66, 0.98, pz + f[1] * 0.66];
    const T = this.tray; T.visible = true; if (held) { T.position.set(lerp(X - 1.9, carry[0], out), lerp(1.02, carry[1], out), lerp(-3.55, carry[2], out)); T.rotation.y = lerp(0.5, ry, out); T.position.lerp(new THREE.Vector3(X + 1.0, 0.925, -1.8), set); } else { T.position.set(X + 1.0, 0.925, -1.8); T.rotation.y = 0.05; } T.scale.setScalar(Math.max(0.001, 1 - span(k, 0.93, 0.99)));
    this.next.visible = k > 0.64; this.next.scale.setScalar(Math.max(0.001, span(k, 0.64, 0.72))); const wipe = Math.sin(t * 6), r = held ? lerp(0.5, 0.5, out) : 0.4;
    for (const a of [this.mrs.armL, this.mrs.armR]) a.mitt.visible = held || k > 0.93;
    this.mrs.pose(held ? { L: [0.32, 0.82 - set * 0.05, r], R: [-0.32, 0.82 - set * 0.05, r], nod: k < 0.28 ? 0.18 : 0.06, lean: 0.1 * (1 - out) + set * 0.1, look: walking ? 0.2 : 0 } : k < 0.79 ? { L: [0.2 + wipe * 0.03, 0.72 + hop(t * 3) * 0.12, 0.34], R: [-0.2 + wipe * 0.03, 0.72 + hop(t * 3) * 0.12, 0.34], tilt: Math.sin(t * 1.4) * 0.07, nod: 0.1 } : { L: [0.38, 0.45 + Math.sin(t * 7) * 0.05, 0.12], R: [-0.38, 0.45 - Math.sin(t * 7) * 0.05, 0.12] }, t);
    if (k > 0.5 && k < 0.82) plume(this.world(X + 1.0, 1.1, -1.8), t, { n: 6, h: 0.9, r0: 0.25, r1: 0.6, wind: 0.1, rate: 0.28, a: 0.35 * (1 - span(k, 0.74, 0.82)), color: '#fff1e0' });
    // Two elves check that nobody is looking, then taste
    this.sneak.forEach((e, i) => { const q = (t / 7 + i * 0.5) % 1, bite = span(q, 0.42, 0.5) * (1 - span(q, 0.82, 0.9)), chew = q > 0.52 && q < 0.82 ? hop(t * 8) : 0, s = q < 0.42 ? Math.sin(q * 30) * 0.75 : 0; e.pose({ look: s, nod: bite * 0.12, tilt: s * 0.1, sing: chew * 0.7, R: [lerp(-0.32, -0.06, bite), lerp(0.72 - i * 0.12, 0.93, bite), lerp(0.24, 0.42, bite)], L: [0.3, 0.62 + (i ? -0.1 : 0.1), 0.24] }, t); e.armR.hand.rotation.set(0, 0, lerp(0.5, -0.25, bite)); });
  }
}

/* ---------- 3. Reindeer stables ---------- */
function carrot(k, p, ry = 0, rz = 0.3, s = 1) { const c = Math.cos(ry), n = Math.sin(ry), u = [c * Math.cos(rz), Math.sin(rz), n * Math.cos(rz)]; const at = (d) => [p[0] + u[0] * d * s, p[1] + u[1] * d * s, p[2] + u[2] * d * s]; k.rod(at(0), at(0.34), 0.062 * s, new THREE.Color('#ff7a18').multiplyScalar(1.55), 0.008, 10); for (const o of [-0.05, 0, 0.05]) { const e = at(-0.17); k.rod(at(0), [e[0], e[1] + 0.05, e[2] + o], 0.012 * s, '#4bb55c', 0.02 * s, 5); } }
export class Stables extends Place {
  constructor(ctx) {
    super(ctx, PLACE.stables);
    this.fixed((k, g) => {
      k.box(12.4, 0.5, 5.9, '#5a3830', [0, -0.33, -2.6]); k.box(12, 0.12, 5.3, '#a87838', [0, 0.0, -2.65]); for (let i = 0; i < 900; i++) { const a = hash(i) * TAU, x = (hash(i + 1000) - 0.5) * 11.6, z = -0.15 - hash(i + 2000) * 5, l = 0.12 + hash(i + 3) * 0.16; k.rod([x, 0.07 + hash(i + 5) * 0.03, z], [x + Math.cos(a) * l, 0.08 + hash(i + 7) * 0.06, z + Math.sin(a) * l], 0.011, ['#e0b050', '#c8963e', '#f0cf7c', '#d9a848'][i % 4], 0.011, 4); }
      planks(k, 12, 3.1, 0.16, 22, '#84492f', [0, 0, -5.3]); for (const s of [-1, 1]) planks(k, 5.3, 3.1, 0.16, 10, '#7a4029', [s * 6, 0, -2.65], Math.PI / 2);
      for (const x of [-6, 6]) k.box(0.32, 3.2, 0.32, '#efe3d2', [x, 1.55, 0]); k.box(12.6, 0.32, 0.34, '#efe3d2', [0, 3.15, 0]);
      const H = 1.75; for (let i = 0; i < 26; i++) { const x = -6 + (i + 0.5) * (12 / 26), h = H * (1 - Math.abs(x) / 6); if (h > 0.08) k.box(0.45, h, 0.14, vary('#a02f33', i, 0.07), [x, 3.3 + h / 2, -0.12], undefined, 0.012); } roof(k, { w: 12, d: 6.3, h: H, y: 3.2, z: -2.6, color: '#584263', over: 0.65, snow: 0.26, back: '#6d3a26' });
      garland(k, [-5.8, 2.95, 0.16], [0, 2.95, 0.16], 0.12, 34); garland(k, [0, 2.95, 0.16], [5.8, 2.95, 0.16], 0.12, 34); k.drift([-6.5, -0.06, 0.45], [6.5, -0.06, 0.45], 0.22, 24, 0.55);
      for (const x of [-5.9, -1.95, 1.75, 5.2]) { for (let i = 0; i < 3; i++) k.box(0.1, 0.17, 2.4, vary('#6d3d2b', i + x, 0.06), [x + (x < -5 ? 0.15 : 0), 0.45 + i * 0.42, -4]); k.box(0.2, 1.75, 0.2, '#54301f', [x + (x < -5 ? 0.15 : 0), 0.87, -2.8]); k.ball(0.13, '#f2b63e', [x + (x < -5 ? 0.15 : 0), 1.8, -2.8]); }
      // Trough
      k.box(1.5, 0.1, 0.75, '#7b4a2a', [-1.75, 0.36, -1.6]); for (const s of [-1, 1]) { k.box(1.6, 0.42, 0.09, '#9a5f38', [-1.75, 0.52, -1.6 + s * 0.38], [s * 0.12, 0, 0]); k.box(0.09, 0.42, 0.75, '#8a5230', [-1.75 + s * 0.76, 0.52, -1.6]); for (const z of [-1, 1]) k.box(0.11, 0.4, 0.11, '#54301f', [-1.75 + s * 0.6, 0.18, -1.6 + z * 0.28]); }
      for (let i = 0; i < 16; i++) carrot(k, [-2.3 + hash(i) * 1.0, 0.58 + hash(i + 4) * 0.12, -1.82 + hash(i + 8) * 0.42], hash(i + 2) * TAU, 0.1 + hash(i) * 0.7, 0.95);
      const bale = (x, z, ry, y = 0) => k.at([x, y, z], ry, 1, () => { k.box(1.25, 0.6, 0.75, '#cf9f48', [0, 0.3, 0], undefined, 0.08); for (let i = 0; i < 90; i++) { const q = hash(i + x) - 0.5, r = hash(i + 40) * 0.56 + 0.03, s = i % 2 ? 1 : -1; k.rod([q * 1.2, r, s * 0.38], [q * 1.2 + 0.13, r + (hash(i) - 0.5) * 0.08, s * 0.385], 0.011, i % 3 ? '#efcd80' : '#b98a38', 0.011, 4); } for (const s of [-0.32, 0.32]) k.box(0.05, 0.62, 0.78, '#a02f33', [s, 0.3, 0], undefined, 0.02); });
      bale(4.35, -1.35, -0.15); bale(4.9, -3.9, 0.2); bale(4.7, -4.1, -0.1, 0.6); bale(-5, -4.6, 0.1);
      // Harness bells on the wall
      k.horn([[3.6, 2.45, -5.12], [4.6, 1.95, -5.05], [5.6, 2.45, -5.12]], [0.05, 0.05, 0.05], '#6e2f22', 8); for (let i = 0; i <= 8; i++) { const u = i / 8; this.sh.ball(0.1, '#ffbe38', [lerp(3.6, 5.6, u), 2.36 - 2 * u * (1 - u), -4.98]); }
      for (const [x, y, z, r] of [[5.15, 0.13, -0.75, 0.13], [4.9, 0.1, -0.55, 0.1], [5.35, 0.09, -0.5, 0.09]]) this.sh.ball(r, '#ffbe38', [x, y, z]);
      k.box(0.95, 0.09, 0.6, '#9a5f38', [1.9, 0.68, -2.85]); for (const s of [-1, 1]) k.box(0.08, 0.66, 0.45, '#7b4a2a', [1.9 + s * 0.38, 0.33, -2.85]);
      for (const p of [[-3.6, 2.25, -2.6], [0, 2.3, -2.6], [4.2, 2.3, -2.4]]) lantern(k, g, this.lamps, p, 0.8);
      this.bulbs.string(k, [-6.6, 3.05, 0.6], [0, 5.12, 0.6], 0.14, 22); this.bulbs.string(k, [0, 5.12, 0.6], [6.6, 3.05, 0.6], 0.14, 22);
    });
    this.sign('Reindeer Stables', 3.2, 0.66, [0, 3.85, 0.02], '#23463b'); for (const [n, x] of [['Dasher', -3.9], ['Rudolph', -0.1], ['Comet', 2.35]]) this.sign(n, 1.25, 0.36, [x, n === 'Comet' ? 2.5 : 2.0, -5.19], '#23463b');
    const deer = (o, x, z, ry) => { const d = new Reindeer(o); d.position.set(x, 0.06, z); d.rotation.y = ry; this.root.add(d); return d; };
    this.dasher = deer({ blanket: '#2f76b8' }, -3.55, -2.1, 1.28); this.rudolph = deer({ red: true, coat: '#a0623a' }, 0.08, -2.1, -1.28); this.comet = deer({ coat: '#83492a', blanket: '#7b4fb0' }, 2.25, -1.75, 1.0);
    for (const d of [this.dasher, this.rudolph]) { d.carrot = make((k) => carrot(k, [0, 0, 0], -Math.PI / 2 + 0.3, 0.05, 1)); d.carrot.rotation.y = Math.PI * 0.9; d.mouth.add(d.carrot); }
    this.brusher = this.who({ coat: '#c8374a', hatColor: '#2f8a55', pants: '#2f6a4a' }, 1.85, 0.72, -2.8, 0.25); this.brusher.give(-1, make((k) => { k.box(0.26, 0.07, 0.13, '#b07a45', [0, -0.03, 0.06]); for (let i = 0; i < 6; i++) k.box(0.03, 0.07, 0.1, '#f3e2c0', [-0.1 + i * 0.04, -0.09, 0.06], undefined, 0.005); }));
    this.polisher = this.who({ coat: '#2f8a55', hatColor: '#f2b63e' }, 4.3, 0.24, -1.12, 0.12); this.bell = make((k) => { k.ball(0.2, '#ffbe38', [0, 0, 0], undefined, undefined, 1, 24); k.ring(0.2, 0.022, '#d99420', [0, 0, 0], [Math.PI / 2, 0, 0]); k.box(0.24, 0.035, 0.02, '#4a2a08', [0, -0.09, 0.17], [0.4, 0, 0]); k.ring(0.05, 0.016, '#d99420', [0, 0.23, 0]); }, MAT.shiny); this.polisher.give(1, this.bell, [-0.12, 0.12, 0.1]); this.polisher.give(-1, make((k) => k.box(0.2, 0.05, 0.17, '#f4efe6', [0, 0, 0.05], [0.5, 0, 0], 0.024)));
    this.extra = dressStables(this);
  }
  update(t) {
    this.extra(t);
    this.shine(t); halo(this.world(-1.75, 0.7, -1.6), 1.9, '#ff7a1e', 0.3 + 0.06 * Math.sin(t * 2.4));
    const munch = (d, len, off) => { const k = (t / len + off) % 1, down = span(k, 0, 0.13) * (1 - span(k, 0.27, 0.42)), has = k > 0.2 ? 1 - span(k, 0.44, 0.88) : 0; d.carrot.visible = has > 0.04; d.carrot.scale.setScalar(Math.max(0.05, has)); d.pose({ down, chew: k > 0.42 && k < 0.92 ? hop(t * 5.2) : down * hop(t * 6) * 0.6, look: 0 }, t); };
    munch(this.dasher, 9, 0); munch(this.rudolph, 12, 0.5); const p = 0.5 + 0.5 * Math.sin(t * 2.1); this.rudolph.nose.material.emissiveIntensity = 1.2 + p * 3.4; halo(this.rudolph.nose.getWorldPosition(new THREE.Vector3()), 1.1 + p * 0.8, '#ff2418', 0.35 + p * 0.45);
    const b = Math.sin(t * 2.5); this.comet.pose({ happy: 1, look: 0.35 + 0.1 * Math.sin(t * 0.7) }, t); this.brusher.pose({ R: [0.0 + b * 0.24, 0.74, 0.46], L: [0.34, 0.66, 0.36], nod: 0.3, lean: 0.2, look: -b * 0.12 }, t);
    for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i / 4) % 1, q = this.world(2.0 + b * 0.2 + (hash(i) - 0.5) * 0.4, 1.45 + k * 0.4, -2.3); fx.mist.add(q.x, q.y, q.z, 0.18 + k * 0.15, tint('#ffdfae'), 0.4 * (1 - k)); }
    const a = t * 4.4, s = Math.max(0, Math.sin(t * 1.1)) ** 6; this.polisher.pose({ sit: true, L: [0.17, 0.72, 0.38], R: [-0.0 + Math.cos(a) * 0.09, 0.84 + Math.sin(a) * 0.09, 0.5], nod: 0.26, look: 0.05, tilt: 0.06 }, t); halo(this.bell.getWorldPosition(new THREE.Vector3()), 0.6 + s * 0.8, '#ffc04a', 0.12 + s * 0.6);
  }
}

/* ---------- 4. Skating rink and town square ---------- */
export class Rink extends Place {
  constructor(ctx) {
    super(ctx, PLACE.rink); const { rx, rz } = PLACE.rink; this.rx = rx; this.rz = rz;
    this.fixed((k, g) => {
      for (let i = 0; i < 150; i++) { const a = (i / 150) * TAU; k.ball(0.4 + hash(i) * 0.12, '#eaf1ff', [Math.cos(a) * (rx + 0.22), 0.0, Math.sin(a) * (rz + 0.22)], [1.2, 0.42, 1.2], undefined, 1, 12); }
      const posts = [[-8.4, 1.2], [-6, -4.2], [0, -6.1], [6, -4.2], [8.4, 1.2]]; this.posts = posts;
      posts.forEach(([x, z], i) => { const y = ground(x + PLACE.rink.x, z + PLACE.rink.z); k.cyl(0.07, 0.09, 2.7, '#5a332c', [x, y + 1.3, z], undefined, 10); k.ball(0.13, '#f2b63e', [x, y + 2.7, z]); k.ball(0.3, '#eaf1ff', [x, y, z], [1, 0.45, 1]); posts[i][2] = y + 2.55; if (i) this.bulbs.string(k, [posts[i - 1][0], posts[i - 1][2], posts[i - 1][1]], [x, y + 2.55, z], 0.32, 15, 0.075); });
      // Bench with a forgotten mug, and a stack of sledges
      k.at([-5.4, 0.05, 6.0], 0.35, 1, () => { for (const z of [0, 0.17, 0.34]) k.box(1.9, 0.06, 0.14, '#9a5f38', [0, 0.5, z - 0.17]); for (const y of [0.75, 0.95]) k.box(1.9, 0.14, 0.05, '#9a5f38', [0, y, -0.28]); for (const s of [-1, 1]) { k.box(0.08, 0.5, 0.5, '#2b3350', [s * 0.8, 0.25, 0]); k.box(0.08, 0.6, 0.07, '#2b3350', [s * 0.8, 0.78, -0.32]); } k.box(1.7, 0.09, 0.4, '#eef4ff', [0, 0.57, -0.02], undefined, 0.045); });
    });
    // Ice: a real mirror of the skaters, lights and tree, blended with frosted blue and skate marks
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 674; const c = cv.getContext('2d'); const gr = c.createRadialGradient(512, 337, 40, 512, 337, 540); gr.addColorStop(0, '#9fd0ee'); gr.addColorStop(0.7, '#6ea3d8'); gr.addColorStop(1, '#4f7fc0'); c.fillStyle = gr; c.fillRect(0, 0, 1024, 674);
    c.lineCap = 'round'; for (let i = 0; i < 130; i++) { c.strokeStyle = `rgba(255,255,255,${0.05 + hash(i) * 0.13})`; c.lineWidth = 0.6 + hash(i + 3) * 1.6; c.beginPath(); c.arc(hash(i + 7) * 1024, hash(i + 11) * 674, 30 + hash(i + 13) * 210, hash(i) * TAU, hash(i) * TAU + 0.4 + hash(i + 17) * 1.2); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.5; for (let j = 0; j < 6; j++) { c.beginPath(); for (let i = 0; i <= 160; i++) { const a = (i / 160) * TAU; c.lineTo(512 + Math.sin(a) * (384 + j * 6), 337 + Math.sin(a * 2) * (196 + j * 5)); } c.stroke(); }
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    this.ice = new Reflector(new THREE.CircleGeometry(1, 72), { textureWidth: 1024, textureHeight: 576, clipBias: 0.003, shader: {
      name: 'Ice', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tIce: { value: null } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vU; varying vec2 vP; varying vec3 vW; void main(){ vP=uv; vU=textureMatrix*vec4(position,1.); vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D tDiffuse,tIce; varying vec4 vU; varying vec2 vP; varying vec3 vW; void main(){ vec3 ice=texture2D(tIce,vP).rgb; vec2 u=vU.xy/vU.w; vec2 w=(ice.rg-.4)*.012; vec3 r=vec3(0.); for(int i=-2;i<=2;i++) r+=texture2D(tDiffuse,u+w+vec2(0.,float(i)*.0035)).rgb; r=min(r/5.,vec3(2.));
        vec3 v=normalize(cameraPosition-vW); float f=.3+.55*pow(1.-max(v.y,0.),2.2); float e=length(vP-.5)*2.; gl_FragColor=vec4(ice*.42*mix(1.,.72,smoothstep(.75,1.,e))+r*f,1.); }` } });
    this.ice.material.uniforms.tIce.value = map; this.ice.rotation.x = -Math.PI / 2; this.ice.scale.set(rx, rz, 1); this.ice.position.y = 0.06; this.root.add(this.ice);
    this.skaters = [{ coat: '#c8374a', hatColor: '#2f8a55', scarf: '#f2b63e' }, { snow: true, scarf: '#2f8a55' }, { coat: '#2f76b8', hatColor: '#c8374a', scarf: '#f4f6ff' }, { snow: true, scarf: '#7b4fb0', hat: '#5b2433' }, { coat: '#e08a2a', hatColor: '#2f76b8', scarf: '#c8374a' }].map((o) => { const s = o.snow ? new Snowman({ ...o, skates: true }) : new Person({ ...o, skates: true, shoes: '#f4efe6', mitt: o.scarf }); if (!o.snow) { s.tail = new Cloth(0.62, 0.13, o.scarf); s.tail.position.set(-0.08, 0.87, -0.15); s.tail.rotation.y = -Math.PI / 2; s.trunk.add(s.tail); } else s.scale.setScalar(0.92); this.root.add(s); return s; });
    this.big = new Snowman({ scarf: '#d6303c' }); this.big.position.set(-8.2, ground(-3.7, 14.5), 4.2); this.big.rotation.y = 0.45; this.big.scale.setScalar(1.5); this.root.add(this.big);
    const book = () => make((k) => { for (const s of [-1, 1]) { k.box(0.2, 0.3, 0.02, '#8c2436', [s * 0.1, 0, 0], [0, s * -0.35, 0], 0.008); k.box(0.18, 0.27, 0.025, '#fff8e8', [s * 0.095, 0, -0.012], [0, s * -0.35, 0], 0.008); } });
    this.choir = [[9.15, 1.7, 0.95, { coat: '#7a2f55', hat: 'beanie', hatColor: '#f2b63e', hair: '#2b1814', skin: '#b67a50', dress: true, scarf: '#ffe2a0' }], [10.15, 1.35, 1.08, { coat: '#2f5f8a', hat: 'topper', hatColor: '#1f2340', hair: '#5b3a28', trim: '#c8374a', scarf: '#c8374a', pants: '#232743', shoes: '#1b1a28' }], [11.15, 1.65, 1, { coat: '#3a7a52', hat: 'beanie', hatColor: '#c8374a', hair: '#d08f3e', dress: true, scarf: '#ffffff' }], [10.4, 2.5, 0.72, { coat: '#d8813a', hat: 'beanie', hatColor: '#2f76b8', hair: '#1f1310', skin: '#7d4a30', scarf: '#5fe08a', pants: '#3b3f63' }]].map(([x, z, s, o], i) => { const p = this.who({ ...o, sing: true }, x, ground(x + 4.5, z + 10.5), z, -0.45 + (i - 1) * -0.12, s); p.book = book(); p.trunk.add(p.book); p.book.position.set(0, 0.72, 0.46); p.book.rotation.x = -0.75; return p; });
    const nm = (ch) => { const v = document.createElement('canvas'); v.width = v.height = 64; const q = v.getContext('2d'); q.font = '600 54px Georgia, serif'; q.textAlign = 'center'; q.fillStyle = '#ffe0a0'; q.fillText(ch, 32, 50); const m = new THREE.CanvasTexture(v); m.colorSpace = THREE.SRGBColorSpace; return m; }; const maps = [nm('♪'), nm('♫')];
    this.notes = Array.from({ length: 7 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: maps[i % 2], transparent: true, depthWrite: false })); this.root.add(s); return s; });
    this.extra = dressRink(this); this.root.traverse((o) => o.layers.enable(1)); this.ice.layers.set(0);
  }
  update(t) {
    this.extra(t);
    this.skaters.forEach((s, i) => {
      const a = t * 0.4 + (i / 5) * TAU, x = Math.sin(a) * this.rx * 0.76, z = Math.sin(a * 2) * this.rz * 0.6, dx = Math.cos(a) * this.rx * 0.76, dz = Math.cos(a * 2) * 2 * this.rz * 0.6, bank = -0.17 * Math.sin(a) * Math.sign(1), st = t * 3 + i * 1.3;
      s.position.set(x, 0.07, z); s.rotation.y = Math.atan2(dx, dz) + Math.sin(st) * 0.12; const turn = clamp(bank * 1.2, -0.22, 0.22);
      if (s instanceof Snowman) s.pose({ lean: 0.1, side: turn + Math.sin(st) * 0.06, wave: 0.5 + 0.5 * Math.sin(st) }, t + i); else { s.pose({ lean: 0.2, side: turn, walk: st, L: [0.44, 0.72 + Math.sin(st) * 0.12, 0.18], R: [-0.44, 0.72 - Math.sin(st) * 0.12, 0.18], nod: -0.1, look: Math.sin(t * 0.6 + i) * 0.3 }, t); s.tail.wave(t + i, 0.08); }
    });
    this.big.pose({ wave: 0.5 + 0.5 * Math.sin(t * 1.7), wind: 1.1, side: Math.sin(t * 0.9) * 0.02 }, t);
    this.choir.forEach((p, i) => { const v = t * 2.6 + i * 0.6; p.pose({ L: [0.17, 0.68, 0.42], R: [-0.17, 0.68, 0.42], sing: 0.25 + 0.75 * hop(v), side: Math.sin(t * 1.3) * 0.05, tilt: Math.sin(t * 1.3 + i) * 0.08, nod: -0.05 + 0.08 * Math.sin(v) }, t); });
    this.notes.forEach((s, i) => { const k = (t * 0.12 + i / 7) % 1; s.position.set(8.9 + hash(i) * 2.6 + Math.sin(t * 1.3 + i) * 0.25, 2 + k * 2.6, 1.6); s.material.opacity = Math.sin(k * Math.PI) * 0.9; s.scale.setScalar(0.42); });
  }
}

/** Two elves carry parcels around the tree. */
export class Strollers {
  constructor(scene) { this.who = [{ coat: '#e08a2a', hatColor: '#c8374a', scarf: '#2f76b8' }, { coat: '#7b4fb0', hatColor: '#2f8a55', scarf: '#f2b63e' }].map((o, i) => { const p = new Person(o); const g = make((k) => giftBox(k, 0, 0, 0, 0.42, 0.34, 0.36, ['#c8374a', '#2f76b8'][i])); g.position.set(0, 0.55, 0.42); p.trunk.add(g); scene.add(p); return p; }); }
  update(t) { this.who.forEach((p, i) => { const s = i ? -1 : 1, a = (t * 0.085 + i * 2.2) * s, r = 6.2 + i * 0.8, x = Math.cos(a) * r, z = -5 + Math.sin(a) * r; p.position.set(x, ground(x, z) + hop(t * 3.6 + i) * 0.03, z); p.rotation.y = Math.atan2(-Math.sin(a) * s, Math.cos(a) * s); p.pose({ L: [0.23, 0.64, 0.4], R: [-0.23, 0.64, 0.4], walk: t * 3.6 + i, look: Math.sin(t * 0.7 + i) * 0.3 }, t); }); }
}
