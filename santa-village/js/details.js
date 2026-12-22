// Small things for the close-up views. Each function dresses one place and returns its update(t).
import * as THREE from 'three';
import { Kit, make, MAT, TAU, clamp, lerp, hash, hop, vary, fx, tint, halo, plume } from './kit.js';
import { Person, Reindeer } from './people.js';
import { ground, bow, giftBox, wreath } from './world.js';
import { TOYS } from './places.js';

/** Fixed details: one extra mesh per place, built in local axes. */
function fixed(p, fn) {
  const k = new Kit(); k.base = p.root.matrixWorld.clone(); p.g.base = k.base.clone(); fn(k, p.g); p.g.base = new THREE.Matrix4(); p.scene.add(k.mesh());
}
/** Paper, chalkboard or label with a title and lines of text. */
function note(p, title, lines, w, h, at, ry = 0, bg = '#fff6e0', ink = '#7a2430', rx = 0) {
  const c = document.createElement('canvas'), q = c.getContext('2d'), S = 300; c.width = w * S; c.height = h * S; q.fillStyle = bg; q.fillRect(0, 0, c.width, c.height); q.fillStyle = q.strokeStyle = ink; q.textAlign = 'center';
  const row = c.height / (lines.length + 2.1); q.font = `700 ${Math.min(row * 0.85, c.width / title.length * 1.7)}px Georgia, serif`; q.fillText(title, c.width / 2, row * 1.05); q.font = `${row * 0.62}px Georgia, serif`; q.textAlign = 'left'; lines.forEach((s, i) => q.fillText(s, c.width * 0.1, row * (2.15 + i), c.width * 0.8));
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.95 })); m.position.set(...at); m.rotation.set(rx, ry, 0, 'YXZ'); m.receiveShadow = true; p.root.add(m); return m;
}
const star = (k, r, color, p = [0, 0, 0]) => { const o = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i / 10) * TAU, q = i % 2 ? r * 0.45 : r; o.push([Math.cos(a) * q, Math.sin(a) * q]); } k.plate(o, 0.03, color, [p[0], p[1], p[2] - 0.015], undefined, 0.012); };
const rug = (k, x, z, rx, rz, c1, c2) => { for (const [s, c, y] of [[1, c1, 0.035], [0.86, c2, 0.045], [0.74, c1, 0.055], [0.3, c2, 0.065]]) k.ball(1, c, [x, y, z], [rx * s, 0.012, rz * s], undefined, 1, 32); };
const barrel = (k, x, z, s = 1) => k.at([x, 0, z], 0, s, () => { k.lathe([[0.001, 0], [0.27, 0], [0.34, 0.35], [0.27, 0.7], [0.24, 0.7], [0.24, 0.62], [0.001, 0.62]], '#9a6238', [0, 0, 0]); for (const [y, r] of [[0.13, 0.31], [0.57, 0.31]]) k.ring(r, 0.022, '#4a4a60', [0, y, 0], [Math.PI / 2, 0, 0]); });
const sackOf = (k, x, z, s, c = '#d8bd8e') => k.at([x, 0, z], hash(x) * 2, s, () => { k.lathe([[0.001, 0], [0.28, 0.02], [0.34, 0.2], [0.29, 0.5], [0.13, 0.62], [0.19, 0.74], [0.001, 0.7]], c, [0, 0, 0]); k.ring(0.135, 0.025, '#8c2436', [0, 0.62, 0], [Math.PI / 2, 0, 0]); });
const stocking = (k, x, y, z, c, s = 1) => k.at([x, y, z], 0, s, () => { k.pill(0.085, 0.2, c, [0, -0.2, 0]); k.pill(0.08, 0.12, c, [0.08, -0.36, 0], [0, 0, Math.PI / 2 - 0.25]); k.ball(0.08, '#fff3df', [0.17, -0.345, 0]); k.cyl(0.11, 0.11, 0.1, '#fff3df', [0, -0.04, 0]); });
/** Things on a thread that swing: returns the group, hung at `at`. */
function hang(p, at, len, fn) { const m = make((k) => { k.rod([0, 0, 0], [0, -len, 0], 0.007, '#f2e3c4', 0.007, 5); k.at([0, -len, 0], 0, 1, () => fn(k)); }); m.position.set(...at); p.root.add(m); return m; }
const swing = (list, t, a = 0.07) => list.forEach((m, i) => { m.rotation.z = Math.sin(t * 1.1 + i * 1.9) * a; m.rotation.y = Math.sin(t * 0.5 + i * 2.3) * 0.7; });

/* ---------- Workshop ---------- */
export function dressWorkshop(p) {
  const T = { x: -1.3, z: -0.78, rx: 2.15, rz: 0.44 };
  fixed(p, (k, g) => {
    // Toy railway on the floor
    for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, b = ((i + 1) / 60) * TAU; for (const q of [-0.055, 0.055]) k.rod([T.x + Math.cos(a) * (T.rx + q), 0.07, T.z + Math.sin(a) * (T.rz + q)], [T.x + Math.cos(b) * (T.rx + q), 0.07, T.z + Math.sin(b) * (T.rz + q)], 0.012, '#c3c9da', 0.012, 5); k.box(0.05, 0.025, 0.2, '#6d3b22', [T.x + Math.cos(a) * T.rx, 0.045, T.z + Math.sin(a) * T.rz], [0, -Math.atan2(Math.cos(a) * T.rz, -Math.sin(a) * T.rx) + Math.PI, 0], 0.008); }
    for (const [x, z, s] of [[-2.1, -0.8, 0.13], [-1.75, -0.68, 0.1], [-0.6, -0.85, 0.12]]) for (let i = 0; i < 3; i++) k.add(new THREE.ConeGeometry(s * (1 - i * 0.22), s * 1.5, 9), i === 2 ? '#eef4ff' : '#2a7a52', [x, 0.12 + i * s * 0.85, z]); k.box(0.3, 0.2, 0.22, '#d0ad78', [-1.2, 0.13, -0.78]); k.plate([[-0.2, 0], [0.2, 0], [0, 0.16]], 0.24, '#c8374a', [-1.2, 0.23, -0.9]);
    // Left wall: coats, clock case, long shelf with boxes. Right wall: shelf, wrapping rolls
    k.at([-5.86, 0, 0], Math.PI / 2, 1, () => {
      k.box(1.9, 0.12, 0.08, '#5a3322', [1.6, 2.5, 0]); [[0.95, '#c8374a'], [1.6, '#2f76b8'], [2.2, '#2f8a55']].forEach(([x, c], i) => { k.rod([x, 2.5, 0.03], [x, 2.47, 0.16], 0.025, '#eab045'); if (i !== 1) { k.lathe([[0.32, 0], [0.24, 0.5], [0.12, 0.85], [0.001, 0.92]], c, [x, 1.58, 0.13], [1, 1, 0.45]); k.ring(0.3, 0.05, '#fff3df', [x, 1.6, 0.13], [Math.PI / 2, 0, 0], [1, 0.45, 1]); } else { k.box(0.17, 1.05, 0.06, c, [x - 0.07, 1.95, 0.12]); k.box(0.17, 0.8, 0.06, vary(c, 2, 0.1), [x + 0.08, 2.05, 0.14]); for (let j = 0; j < 4; j++) k.rod([x - 0.13 + j * 0.04, 1.43, 0.12], [x - 0.13 + j * 0.04, 1.32, 0.12], 0.01, '#fff3df', 0.01, 5); } });
      k.box(1.8, 0.08, 0.4, '#6b3d22', [3.9, 2.0, 0.18]);
    });
    for (let i = 0; i < 4; i++) k.at([-5.6, 2.05, -3.35 - i * 0.42], Math.PI / 2, 0.95, () => TOYS[[3, 5, 0, 4][i]](k));
    k.at([5.86, 0, 0], -Math.PI / 2, 1, () => { for (const y of [2.2, 3.0]) { k.box(2.6, 0.08, 0.42, '#6b3d22', [-2.7, y, 0.18]); for (let i = 0; i < 6; i++) { const c = ['#c8374a', '#2f76b8', '#3a8f5c', '#7b4fb0', '#f2b63e', '#e9e2d4'][(i + (y > 2.5 ? 2 : 0)) % 6]; if (y > 2.5) giftBox(k, -3.75 + i * 0.42, y + 0.04, 0.18, 0.3, 0.2 + hash(i) * 0.16, 0.28, c, i % 2 ? '#ffe2a0' : '#fff3df'); else k.cyl(0.075, 0.075, 0.42, c, [-3.8 + i * 0.4, y + 0.12, 0.18], [Math.PI / 2, 0, 0]); } } });
    // Front left: barrel of wrapping paper, blocks, a tool box
    barrel(k, -5.35, -1.15); for (let i = 0; i < 6; i++) k.rod([-5.35 + (hash(i) - 0.5) * 0.22, 0.55, -1.15 + (hash(i + 4) - 0.5) * 0.22], [-5.35 + (hash(i) - 0.5) * 0.6, 1.25 + hash(i + 2) * 0.25, -1.15 + (hash(i + 4) - 0.5) * 0.4], 0.06, ['#c8374a', '#2f76b8', '#f2b63e', '#3a8f5c', '#7b4fb0', '#fff3df'][i], 0.06, 10);
    for (const [x, y, z, c, r] of [[1.75, 0.13, -0.75, '#c8374a', 0.3], [2.02, 0.13, -0.68, '#2f76b8', -0.2], [1.88, 0.37, -0.72, '#f2b63e', 0.15], [1.45, 0.13, -0.55, '#3a8f5c', 0.7]]) { k.box(0.23, 0.23, 0.23, c, [x, y, z], [0, r, 0], 0.03); k.box(0.13, 0.13, 0.24, '#fff3df', [x, y, z], [0, r, 0], 0.02); }
    k.box(0.6, 0.26, 0.3, '#c8374a', [-4.65, 0.17, -0.75], [0, 0.25, 0]); k.rod([-4.88, 0.46, -0.69], [-4.42, 0.46, -0.81], 0.022, '#eab045'); for (const s of [-1, 1]) k.rod([-4.65 + s * 0.23, 0.28, -0.75 - s * 0.06], [-4.65 + s * 0.23, 0.46, -0.75 - s * 0.06], 0.018, '#eab045'); k.rod([-4.8, 0.3, -0.72], [-4.62, 0.62, -0.74], 0.025, '#c98f55'); k.box(0.16, 0.09, 0.07, '#8b97ad', [-4.61, 0.63, -0.74]);
    // On the benches: glue, saw, wood blocks, wheels, gears, ribbon ends
    k.lathe([[0.001, 0], [0.09, 0], [0.09, 0.14], [0.05, 0.18], [0.05, 0.24], [0.001, 0.25]], '#fff3df', [-5.15, 0.78, -1.95]); k.box(0.1, 0.07, 0.19, '#2f76b8', [-5.15, 0.87, -1.95]); for (let i = 0; i < 5; i++) { k.cyl(0.075, 0.075, 0.035, i % 2 ? '#c8374a' : '#f2b63e', [-4.95 + (i % 3) * 0.17, 0.8 + (i > 2 ? 0.036 : 0), -1.72 - (i % 2) * 0.05]); k.cyl(0.02, 0.02, 0.04, '#5a3322', [-4.95 + (i % 3) * 0.17, 0.802 + (i > 2 ? 0.036 : 0), -1.72 - (i % 2) * 0.05]); }
    for (let i = 0; i < 4; i++) k.box(0.3, 0.07, 0.12, vary('#d9a468', i, 0.1), [-2.85 + (i % 2) * 0.06, 0.82 + i * 0.07, -1.8], [0, i * 0.3, 0], 0.015); k.horn([[-0.62, 0.8, -1.72], [-0.5, 0.82, -1.62], [-0.38, 0.8, -1.7], [-0.25, 0.83, -1.63]], [0.018, 0.018, 0.018], '#ffe2a0', 6);
    // Bunting of paper stars, name tags on the shelves, wall lights
    for (const [x, w] of [[-4.4, 2.2], [2.9, 4.6]]) for (const y of x < 0 ? [2.5, 3.3] : [2.35, 3.2]) for (let i = 0; i < w * 1.6; i++) k.box(0.2, 0.09, 0.02, '#fff3df', [x - w / 2 + 0.35 + i * 0.6, y, -5.365], undefined, 0.008);
    p.bulbs.string(k, [-5.7, 3.85, -5.75], [-1.6, 3.85, -5.75], 0.15, 14, 0.06); p.bulbs.string(k, [0.1, 3.85, -5.75], [5.7, 3.85, -5.75], 0.15, 18, 0.06); wreath(k, [-0.75, 3.72, -5.8], 0.2);
    // Cuckoo clock case
    k.box(0.62, 0.62, 0.25, '#6d3b22', [0.45, 2.9, -5.78]); k.plate([[-0.48, 0], [0.48, 0], [0, 0.4]], 0.32, '#8c3b45', [0.45, 3.18, -5.88]); k.cyl(0.2, 0.2, 0.03, '#fff3df', [0.45, 2.87, -5.64], [Math.PI / 2, 0, 0], 20); k.box(0.02, 0.15, 0.02, '#2a1a1a', [0.45, 2.94, -5.61]); k.box(0.11, 0.02, 0.02, '#2a1a1a', [0.5, 2.87, -5.61]);
  });
  note(p, 'Nice list', ['Emma ✓', 'Leo ✓', 'Sofia ✓', 'Noah ✓', 'Mia ✓', 'Luca ✓'], 0.75, 1.15, [-5.8, 2.75, -5.0 + 0.55], Math.PI / 2); note(p, 'Days to go', ['Build', 'Paint', 'Wrap', 'Load'], 0.62, 0.8, [5.77, 1.4, -1.55], -Math.PI / 2, '#24453a', '#fff3df');
  const pend = p.prop((k) => { k.rod([0, 0, 0], [0, -0.5, 0], 0.012, '#eab045'); k.cyl(0.075, 0.075, 0.025, '#eab045', [0, -0.52, 0], [Math.PI / 2, 0, 0]); }); pend.position.set(0.45, 2.6, -5.7);
  const stars = [[-5.0, 3.95, -2.6, 0.45, '#f2b63e'], [-1.75, 3.95, -3.2, 0.35, '#e9f0ff'], [1.5, 3.95, -1.9, 0.5, '#c8374a'], [5.0, 3.95, -2.4, 0.4, '#f2b63e'], [-4.3, 3.95, -1.2, 0.25, '#e9f0ff']].map(([x, y, z, l, c]) => hang(p, [x, y, z], l, (k) => star(k, 0.17, c, [0, -0.15, 0])));
  const plane = p.prop((k) => { k.pill(0.075, 0.4, '#c8374a', [0, 0, 0], [Math.PI / 2, 0, 0]); k.box(0.95, 0.03, 0.17, '#f2b63e', [0, 0.05, 0.06]); k.box(0.34, 0.025, 0.1, '#f2b63e', [0, 0.02, -0.26]); k.box(0.025, 0.16, 0.12, '#2f76b8', [0, 0.1, -0.26]); k.box(0.36, 0.04, 0.015, '#fff3df', [0, 0, 0.31]); k.rod([0, 0.07, 0], [0, 0.35, 0], 0.006, '#f2e3c4'); });
  const cars = ['loco', '#2f76b8', '#f2b63e', '#3a8f5c'].map((c, i) => { const m = p.prop(i ? (k) => { k.box(0.17, 0.12, 0.27, c, [0, 0.13, 0]); k.ball(0.07, ['#c8374a', '#fff3df', '#7b4fb0'][i - 1], [0, 0.21, 0.04]); k.ball(0.06, '#f2b63e', [0.02, 0.2, -0.07]); for (const s of [-1, 1]) for (const z of [-0.08, 0.08]) k.cyl(0.04, 0.04, 0.025, '#5a3322', [s * 0.09, 0.05, z], [0, 0, Math.PI / 2], 10); } : TOYS[0]); m.scale.setScalar(i ? 1 : 0.78); return m; });
  return (t) => {
    swing(stars, t); pend.rotation.z = Math.sin(t * 3.1) * 0.28; const a = t * 0.45; plane.position.set(1.85 + Math.cos(a) * 0.35, 3.45 + Math.sin(t * 0.9) * 0.05, -4.2 + Math.sin(a) * 0.35); plane.rotation.set(0, -a, 0.25);
    cars.forEach((m, i) => { const q = -t * 0.55 + i * 0.16 * 1.05, dx = Math.sin(q) * T.rx, dz = -Math.cos(q) * T.rz; m.position.set(T.x + Math.cos(q) * T.rx, 0.075, T.z + Math.sin(q) * T.rz); m.rotation.y = Math.atan2(dx, dz); });
    const l = cars[0].position; for (let i = 0; i < 4; i++) { const k = (t * 0.8 + i / 4) % 1, w = p.world(l.x, l.y + 0.35 + k * 0.4, l.z); fx.mist.add(w.x, w.y, w.z, 0.08 + k * 0.2, tint('#fff1e0'), 0.4 * (1 - k)); }
  };
}

/* ---------- Bakery ---------- */
export function dressBakery(p) {
  const X = p.X, L = X - 3.7;
  fixed(p, (k, g) => {
    rug(k, X + 0.1, -0.75, 1.35, 0.5, '#a8323f', '#f3e2c7');
    // Pan rail over the counter
    k.rod([X + 0.0, 2.06, -5.15], [X + 3.0, 2.06, -5.15], 0.025, '#c98a2a'); for (let i = 0; i < 6; i++) { const x = X + 0.25 + i * 0.5; k.rod([x, 2.06, -5.13], [x, 1.8, -5.13], 0.014, '#5a3322'); if (i % 3 === 0) { k.cyl(0.17, 0.15, 0.07, '#c8743a', [x, 1.62, -5.12], [Math.PI / 2, 0, 0], 20); k.cyl(0.14, 0.14, 0.075, '#8f4a22', [x, 1.62, -5.115], [Math.PI / 2, 0, 0], 20); } else if (i % 3 === 1) k.ball(0.08, '#b9c1d3', [x, 1.75, -5.12], [1, 1, 0.5]); else for (const q of [-1, 0, 1]) k.ring(0.075, 0.008, '#b9c1d3', [x, 1.7, -5.12], [0, q * 1.05, 0], [0.8, 1.5, 1]); }
    // Left wall: window, shelf of bowls and flour, dresser below
    k.at([L + 0.1, 0, 0], Math.PI / 2, 1, () => {
      k.box(1.9, 0.08, 0.36, '#8a5030', [1.55, 2.3, 0.18]); for (let i = 0; i < 4; i++) { k.lathe([[0.001, 0], [0.09, 0.01], [0.16, 0.1], [0.18, 0.18], [0.15, 0.17], [0.001, 0.06]], ['#5aa297', '#c8374a', '#f2b63e', '#4767a8'][i], [0.85 + i * 0.45, 2.34, 0.18]); }
      k.box(1.9, 0.9, 0.5, '#7b4a2a', [1.55, 0.47, 0.25]); k.box(2.0, 0.08, 0.6, '#f3e2c7', [1.55, 0.95, 0.27]); for (let i = 0; i < 6; i++) { k.box(0.56, 0.35, 0.03, '#96603a', [0.95 + (i % 3) * 0.6, 0.28 + Math.floor(i / 3) * 0.4, 0.51]); k.ball(0.03, '#eab045', [0.95 + (i % 3) * 0.6, 0.28 + Math.floor(i / 3) * 0.4, 0.54]); }
      k.lathe([[0.001, 0], [0.12, 0], [0.24, 0.16], [0.26, 0.2], [0.21, 0.18], [0.001, 0.1]], '#e9e2f0', [0.95, 0.99, 0.28]); for (let i = 0; i < 4; i++) k.ball(0.06, '#f6dcc0', [0.9 + (i % 2) * 0.11, 1.15, 0.23 + (i > 1 ? 0.1 : 0)], [1, 1.2, 1]); k.cyl(0.05, 0.05, 0.42, '#c98f55', [1.55, 1.04, 0.35], [0, 0.3, Math.PI / 2]); for (const s of [-1, 1]) k.cyl(0.022, 0.022, 0.1, '#8a5030', [1.55 + s * 0.25, 1.04, 0.35 - s * 0.075], [0, 0.3, Math.PI / 2]);
      k.at([2.2, 0.98, 0.25], 0, 0.5, () => { k.lathe([[0.001, 0], [0.28, 0.02], [0.34, 0.2], [0.29, 0.5], [0.13, 0.62], [0.19, 0.74], [0.001, 0.7]], '#f1e7d6', [0, 0, 0]); });
    });
    // Tea table with a layer cake
    const tx = X - 2.35, tz = -1.0; k.cyl(0.62, 0.62, 0.05, '#f7ecdc', [tx, 0.72, tz], undefined, 28); k.lathe([[0.66, 0], [0.63, 0.25]], '#c8374a', [tx, 0.48, tz], undefined, 28); k.cyl(0.07, 0.07, 0.7, '#6d3b22', [tx, 0.36, tz]); k.cyl(0.3, 0.34, 0.06, '#6d3b22', [tx, 0.05, tz]);
    for (const [r, y] of [[0.3, 0.8], [0.22, 0.95], [0.14, 1.1]]) { k.cyl(r, r, 0.15, '#fff6ee', [tx, y + 0.02, tz], undefined, 24); k.cyl(r + 0.005, r + 0.005, 0.03, '#8a4a22', [tx, y - 0.02, tz], undefined, 24); for (let i = 0; i < r * 40; i++) { const a = (i / Math.floor(r * 40)) * TAU; k.ball(0.028, i % 2 ? '#e2333f' : '#fff', [tx + Math.sin(a) * r * 0.93, y + 0.105, tz + Math.cos(a) * r * 0.93], undefined, undefined, 1, 8); } } star(k, 0.09, '#f2b63e', [tx, 1.29, tz]);
    for (const s of [-1, 1]) { k.lathe([[0.001, 0], [0.05, 0.0], [0.065, 0.1], [0.055, 0.1], [0.001, 0.08]], '#4767a8', [tx + s * 0.45, 0.75, tz + 0.15]); k.cyl(0.19, 0.19, 0.07, '#a8693c', [tx + s * 0.95, 0.45, tz + 0.05]); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; k.rod([tx + s * 0.95 + Math.cos(a) * 0.08, 0.42, tz + 0.05 + Math.sin(a) * 0.08], [tx + s * 0.95 + Math.cos(a) * 0.17, 0.02, tz + 0.05 + Math.sin(a) * 0.17], 0.025, '#6d3b22'); } }
    // Flour sacks and bread baskets by the counter, firewood by the oven
    sackOf(k, X + 3.35, -0.75, 0.95, '#f1e7d6'); sackOf(k, X + 2.95, -0.5, 0.7); for (const x of [X + 0.65, X + 2.0]) { k.lathe([[0.001, 0], [0.22, 0], [0.3, 0.26], [0.26, 0.26], [0.001, 0.12]], '#b07a3e', [x, 0.02, -0.98]); k.ring(0.28, 0.035, '#c98f55', [x, 0.28, -0.98], [Math.PI / 2, 0, 0]); for (let i = 0; i < 5; i++) k.pill(0.05, 0.42, vary('#c98240', i, 0.1), [x + (i - 2) * 0.09, 0.42 + (i % 2) * 0.05, -0.98], [0.15 * (i - 2), 0, (i - 2) * -0.16]); }
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) k.cyl(0.1, 0.1, 0.55, vary('#7a4a2c', i + r * 4, 0.12), [X - 3.35 + (i + r / 2) * 0.2, 0.11 + r * 0.17, -2.75], [Math.PI / 2, 0, 0], 9);
    // On the counter: scales, cookie jar, icing cones
    k.lathe([[0.001, 0], [0.13, 0], [0.16, 0.12], [0.13, 0.25], [0.001, 0.25]], '#5aa297', [X + 0.45, 0.9, -1.95]); k.cyl(0.14, 0.14, 0.04, '#eab045', [X + 0.45, 1.17, -1.95]); k.ball(0.035, '#eab045', [X + 0.45, 1.21, -1.95]); for (let i = 0; i < 3; i++) k.ball(0.075, ['#ffb0c8', '#fff3df', '#8a4a22'][i], [X + 3.25, 0.95 + i * 0.085, -1.55], [1, 0.55, 1]);
    // Cocoa stand: little cups, marshmallow bowl, swags
    for (const [x, c] of [[3.66, '#f2b63e'], [4.0, '#fff3df'], [4.34, '#2f76b8']]) { k.lathe([[0.001, 0], [0.07, 0], [0.085, 0.16], [0.075, 0.16], [0.001, 0.13]], c, [x, 0.98, -0.52]); k.ring(0.045, 0.014, c, [x + 0.1, 1.06, -0.52]); k.cyl(0.07, 0.07, 0.01, '#4a2213', [x, 1.13, -0.52]); }
    for (let i = 0; i < 9; i++) k.ball(0.075, ['#c8374a', '#fff3df', '#2f8a55'][i % 3], [2.45 + i * 0.39, 2.5 - 0.0, -1.55], undefined, undefined, 1, 12);
    // Outside: barrel table with a lantern and cups; a stack of milk cans
    const oy = p.snowAt(1.9, 1.6); k.at([0, oy, 0], 0, 1, () => { barrel(k, 0.35, 1.7, 1.05); k.cyl(0.38, 0.38, 0.05, '#c68a4e', [0.35, 0.76, 1.7], undefined, 20); k.lathe([[0.001, 0], [0.06, 0], [0.075, 0.13], [0.001, 0.12]], '#c8374a', [0.18, 0.79, 1.8]); k.lathe([[0.001, 0], [0.06, 0], [0.075, 0.13], [0.001, 0.12]], '#2f8a55', [0.55, 0.79, 1.66]); k.drift([0.0, 0, 2.0], [0.7, 0, 2.0], 0.12, 5); });
  });
  note(p, 'Today', ['Gingerbread', 'Plum cake', 'Star cookies', 'Warm bread'], 0.95, 1.05, [L + 0.04, 3.16, -1.55], Math.PI / 2, '#2b3a36', '#fff3df');
  note(p, 'Menu', ['Cocoa', 'Mint cocoa', 'Extra cream'], 0.72, 0.9, [2.25, p.snowAt(2.25, 1.5) + 0.5, 1.5], 0.3, '#2b3a36', '#fff3df', -0.18);
  const strings = [0, 1, 2, 3, 4].map((i) => hang(p, [X - 0.9 + i * 0.95, 3.75, -1.1 - (i % 2) * 0.5], 0.2 + (i % 3) * 0.12, (k) => { if (i % 2) star(k, 0.12, '#c98240', [0, -0.1, 0]); else { k.cyl(0.11, 0.11, 0.025, '#f08a2a', [0, -0.11, 0], [Math.PI / 2, 0, 0], 18); k.cyl(0.085, 0.085, 0.03, '#ffc46a', [0, -0.11, 0], [Math.PI / 2, 0, 0], 18); } }));
  // Cat asleep in a basket near the warm oven
  const cat = p.prop((k) => { k.ball(0.25, '#e59a4a', [0, 0.2, 0], [1.25, 0.72, 0.95]); for (const s of [-1, 0, 1]) k.ring(0.17, 0.022, '#b86a24', [s * 0.12, 0.2, 0], [0, Math.PI / 2, 0], [1, 1, 1.35]); k.ball(0.14, '#e59a4a', [0.23, 0.22, 0.16]); for (const s of [-1, 1]) { k.add(new THREE.ConeGeometry(0.045, 0.1, 6), '#e59a4a', [0.23 + s * 0.08, 0.36, 0.14]); k.box(0.05, 0.01, 0.01, '#3a1d10', [0.23 + s * 0.055, 0.235, 0.297]); } k.ball(0.05, '#fff3df', [0.23, 0.19, 0.28], [1.2, 0.8, 0.7]); k.ball(0.016, '#e0707a', [0.23, 0.215, 0.315]); }); cat.position.set(X - 0.75, 0.05, -0.85);
  const basket = p.prop((k) => { k.ring(0.37, 0.07, '#a8743c', [0, 0.1, 0], [Math.PI / 2, 0, 0], [1.05, 0.85, 1]); k.cyl(0.36, 0.34, 0.06, '#5fb0c8', [0, 0.06, 0]); }); basket.position.copy(cat.position); const tail = p.prop((k) => k.horn([[0, 0, 0], [-0.13, 0.02, 0.14], [0.02, 0.02, 0.24], [0.1, 0.05, 0.25]], [0.045, 0.045, 0.035], '#d98a3a', 8)); tail.position.set(X - 1.0, 0.2, -0.8);
  return (t) => { swing(strings, t, 0.06); const b = Math.sin(t * 1.5); cat.scale.set(1 + b * 0.012, 1 + b * 0.05, 1 + b * 0.012); tail.rotation.y = Math.max(0, Math.sin(t * 0.7)) * Math.sin(t * 3) * 0.35; plume(p.world(X - 1.9, 0.95, -0.85), t, { n: 4, h: 0.45, r0: 0.08, r1: 0.25, wind: 0.05, rate: 0.3, a: 0.35, color: '#fff1e0' }); for (const x of [3.66, 4.34]) plume(p.world(x, 1.16, -0.52), t + x, { n: 4, h: 0.4, r0: 0.08, r1: 0.24, wind: 0.05, rate: 0.3, a: 0.35, color: '#fff1e0' }); };
}

/* ---------- Stables ---------- */
export function dressStables(p) {
  fixed(p, (k, g) => {
    // Back wall: horseshoes, tack, wheel, window
    for (const x of [-4.95, -2.0, 1.0]) k.ring(0.17, 0.04, '#aeb6cc', [x, 2.35, -5.16], [0, 0, Math.PI * 0.85], [1, 1.15, 0.6], Math.PI * 1.3);
    k.ring(0.55, 0.06, '#8a5030', [-2.95, 1.35, -5.12]); k.cyl(0.11, 0.11, 0.12, '#6d3b22', [-2.95, 1.35, -5.12], [Math.PI / 2, 0, 0]); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; k.rod([-2.95, 1.35, -5.12], [-2.95 + Math.cos(a) * 0.54, 1.35 + Math.sin(a) * 0.54, -5.12], 0.028, '#8a5030'); }
    for (const [x, c] of [[0.75, '#c8374a'], [1.25, '#2f76b8']]) { k.rod([x, 1.95, -5.2], [x, 1.93, -5.0], 0.03, '#eab045'); k.ring(0.2, 0.035, c, [x, 1.72, -5.05], [0, 0, 0], [0.8, 1.2, 1]); k.ball(0.055, '#ffbe38', [x, 1.47, -5.0]); }
    // Tools, feed sacks, milk cans, buckets
    k.rod([5.55, 0.05, -2.9], [5.8, 2.1, -3.2], 0.03, '#c98f55'); for (const q of [-0.1, 0, 0.1]) k.rod([5.8 + q * 0.3, 2.08, -3.2 + q], [5.86 + q * 0.3, 2.45, -3.26 + q], 0.014, '#aeb6cc'); sackOf(k, -5.35, -2.2, 1.05); sackOf(k, -5.1, -1.7, 0.85, '#c9a878'); for (const [x, z] of [[-0.95, -4.6], [-0.5, -4.75]]) { k.lathe([[0.001, 0], [0.2, 0], [0.21, 0.42], [0.11, 0.58], [0.12, 0.68], [0.001, 0.7]], '#c3cadb', [x, 0.06, z]); k.ring(0.21, 0.015, '#8b97ad', [x, 0.4, z], [Math.PI / 2, 0, 0]); }
    const bucket = (x, z, c, fill) => { k.lathe([[0.001, 0], [0.15, 0], [0.21, 0.32], [0.19, 0.32], [0.17, 0.24], [0.001, 0.24]], c, [x, 0.06, z]); k.cyl(0.175, 0.175, 0.01, fill, [x, 0.33, z]); k.ring(0.2, 0.012, '#aeb6cc', [x, 0.38, z], [0.5, 0, 0], undefined, Math.PI); }; bucket(-0.75, -0.75, '#8b97ad', '#7fb7e6'); bucket(3.35, -0.62, '#c8374a', '#d9a848'); for (let i = 0; i < 5; i++) k.ball(0.07, ['#c8374a', '#7fb04a'][i % 2], [3.35 + (hash(i) - 0.5) * 0.2, 0.42, -0.62 + (hash(i + 3) - 0.5) * 0.2]);
    // Name stockings on the front beam, folded blankets on the rails
    [[-4.7, '#2f76b8'], [-2.7, '#c8374a'], [2.1, '#7b4fb0'], [4.9, '#2f8a55']].forEach(([x, c]) => stocking(k, x, 2.78, 0.28, c, 1.1)); for (const [x, c] of [[-5.75, '#7b4fb0'], [5.2, '#2f76b8']]) { k.box(0.24, 0.5, 0.75, c, [x, 1.28, -4.1], undefined, 0.06); k.box(0.25, 0.06, 0.76, '#f2b63e', [x, 1.08, -4.1]); }
    // Shelf with grooming things over the hay
    k.box(1.5, 0.07, 0.34, '#6d3b22', [4.6, 1.72, -5.05]); for (let i = 0; i < 5; i++) { k.cyl(0.075, 0.075, 0.22, ['#2f8a55', '#fff3df', '#c8374a', '#f2b63e', '#2f76b8'][i], [4.05 + i * 0.28, 1.87, -5.02]); k.cyl(0.05, 0.05, 0.06, '#eab045', [4.05 + i * 0.28, 2.0, -5.02]); }
    // In front: sledge with hay and carrots, snow-covered barrel, gift for the reindeer
    let y = p.snowAt(-2.3, 2.2); k.at([-2.3, y, 2.2], 1.2, 1, () => { for (const q of [-1, 1]) k.horn([[q * 0.3, 0.04, -0.75], [q * 0.3, 0.04, 0.5], [q * 0.3, 0.36, 0.85]], [0.035, 0.035, 0.03], '#7b4a2a', 7); for (let i = 0; i < 4; i++) k.box(0.17, 0.05, 1.3, '#c8374a', [(i - 1.5) * 0.18, 0.28, -0.12]); k.ball(0.36, '#d9a848', [0, 0.42, -0.25], [1, 0.6, 1.4]); for (let i = 0; i < 60; i++) { const a = hash(i) * TAU, r = hash(i + 7) * 0.42; k.rod([Math.cos(a) * r, 0.5, -0.25 + Math.sin(a) * r * 1.3], [Math.cos(a) * (r + 0.13), 0.55 + hash(i + 3) * 0.1, -0.25 + Math.sin(a) * (r + 0.13) * 1.3], 0.01, i % 2 ? '#f0cf7c' : '#c8963e', 0.01, 4); } for (let i = 0; i < 4; i++) k.rod([-0.18 + i * 0.12, 0.63, 0.25], [-0.2 + i * 0.13, 0.72, -0.12], 0.055, '#ff8a2a', 0.01, 9, 1.2); });
    y = p.snowAt(5.0, 1.5); k.at([0, y, 0], 0, 1, () => { barrel(k, 5.05, 1.35, 1.15); k.ball(0.32, '#eef4ff', [5.05, 0.8, 1.35], [1, 0.42, 1]); giftBox(k, 4.35, -0.02, 1.6, 0.5, 0.42, 0.5, '#2f8a55', '#ffe2a0', 0.4); k.drift([4.0, 0, 1.95], [5.4, 0, 1.75], 0.13, 7); });
  });
  note(p, 'Flight plan', ['24 Dec, 18:00', 'Start: runway', 'Stops: all roofs'], 1.25, 0.72, [-4.15, 1.45, -5.19]);
  // A fawn, a sweeping elf and two robins on the rail
  const fawn = new Reindeer({ coat: '#b9794a', blanket: '#f2b63e' }); fawn.position.set(1.12, 0.06, -0.85); fawn.scale.setScalar(0.52); p.root.add(fawn);
  const sweeper = p.who({ coat: '#2f76b8', hatColor: '#c8374a', pants: '#d8c9ac', scarf: '#f2b63e' }, -4.95, 0.06, -0.72, 0.5, 0.95); const broom = p.prop((k) => { k.rod([0, 0.3, 0], [0, 1.45, 0], 0.024, '#c98f55'); k.add(new THREE.ConeGeometry(0.17, 0.36, 10), '#e0b050', [0, 0.17, 0]); k.ring(0.075, 0.022, '#c8374a', [0, 0.32, 0], [Math.PI / 2, 0, 0]); }); sweeper.add(broom);
  const robins = [[-1.95, 1.88, -2.8, 0.4], [5.05, 1.93, -2.8, -0.5], [5.05, 1.2, 1.35, -0.4]].map(([x, y, z, ry], i) => { const m = p.prop((k) => { k.ball(0.1, '#7a5238', [0, 0.1, 0], [0.9, 0.95, 1.15]); k.ball(0.075, '#e2512c', [0, 0.095, 0.05]); k.ball(0.07, '#7a5238', [0, 0.2, 0.045]); k.ball(0.045, '#e2512c', [0, 0.185, 0.08]); k.add(new THREE.ConeGeometry(0.014, 0.05, 6).rotateX(Math.PI / 2), '#f2b63e', [0, 0.2, 0.13]); for (const s of [-1, 1]) { k.ball(0.011, '#1d1210', [s * 0.035, 0.22, 0.1]); k.ball(0.06, '#65422c', [s * 0.08, 0.11, -0.02], [0.4, 0.8, 1.3]); } k.box(0.05, 0.02, 0.14, '#65422c', [0, 0.1, -0.15], [0.35, 0, 0], 0.008); }); m.position.set(x, i === 2 ? p.snowAt(5.05, 1.35) + 0.92 : y, z); m.rotation.y = ry; m.userData = { y: m.position.y, ry }; return m; });
  return (t) => {
    fawn.rotation.y = 0.45 + Math.sin(t * 0.3) * 0.12; fawn.pose({ look: Math.sin(t * 0.55) * 0.6, happy: 0.7, down: Math.max(0, Math.sin(t * 0.23)) ** 8 * 0.7 }, t * 1.3);
    const s = Math.sin(t * 2.6); broom.position.set(0.02 + s * 0.2, 0, 0.42); broom.rotation.z = -s * 0.22; sweeper.pose({ L: [0.14 + s * 0.03, 0.98, 0.4], R: [-0.05 + s * 0.08, 0.72, 0.4], nod: 0.22, side: s * 0.05, lean: 0.12 }, t);
    for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1, w = p.world(-4.75 + s * 0.25 + (hash(i) - 0.5) * 0.3, 0.15 + k * 0.25, -0.3); fx.mist.add(w.x, w.y, w.z, 0.1 + k * 0.25, tint('#ffdfae'), 0.22 * (1 - k)); }
    robins.forEach((m, i) => { const c = (t * 0.4 + i * 0.37) % 1; m.position.y = m.userData.y + (c < 0.24 ? hop(c * 13) * 0.07 : 0); m.rotation.y = m.userData.ry + Math.sign(Math.sin(t * 0.9 + i * 2)) * 0.5; });
  };
}

/* ---------- Rink ---------- */
export function penguin(scarf) { return make((k) => { k.ball(0.2, '#232a45', [0, 0.27, 0], [1, 1.3, 0.92]); k.ball(0.165, '#f7f8ff', [0, 0.25, 0.06], [0.95, 1.28, 0.85]); k.ball(0.155, '#232a45', [0, 0.56, 0]); for (const s of [-1, 1]) { k.ball(0.075, '#f7f8ff', [s * 0.055, 0.55, 0.09], [0.9, 1.1, 0.8]); k.ball(0.02, '#10131f', [s * 0.055, 0.575, 0.152]); k.ball(0.075, '#ff9a2a', [s * 0.085, 0.025, 0.07], [0.9, 0.35, 1.4]); k.ball(0.13, '#1d233b', [s * 0.21, 0.29, 0], [0.3, 1.15, 0.65], [0, 0, s * 0.35]); } k.add(new THREE.ConeGeometry(0.035, 0.1, 8).rotateX(Math.PI / 2), '#ff9a2a', [0, 0.53, 0.18]); k.ring(0.13, 0.04, scarf, [0, 0.44, 0], [Math.PI / 2, 0, 0]); k.box(0.07, 0.17, 0.03, scarf, [0.07, 0.36, 0.17], [-0.1, 0, 0.1]); k.ball(0.11, scarf, [0, 0.68, -0.01], [1.05, 0.7, 1.05]); k.ball(0.04, '#fff3df', [0, 0.77, -0.01]); }); }
export function dressRink(p) {
  const gy = (x, z) => ground(x + 4.5, z + 10.5), F = [7.4, 8.5]; // the camp fire, right of the camera
  fixed(p, (k, g) => {
    // Camp fire with log seats
    k.at([F[0], gy(...F), F[1]], 0, 1, () => { for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; k.ball(0.15, vary('#8f8cae', i, 0.14), [Math.cos(a) * 0.55, 0.06, Math.sin(a) * 0.55], [1.1, 0.8, 1], undefined, 1, 9); } for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.rod([Math.cos(a) * 0.42, 0.05, Math.sin(a) * 0.42], [Math.cos(a) * 0.05, 0.42, Math.sin(a) * 0.05], 0.065, vary('#5e3620', i, 0.12)); } });
    for (const [x, z, ry] of [[F[0] - 1.35, F[1] - 0.45, 0.35], [F[0] + 1.35, F[1] - 0.45, -0.35], [F[0], F[1] - 1.45, 0]]) k.at([x, gy(x, z), z], ry + (x === F[0] ? 0 : Math.PI / 2), 1, () => { k.cyl(0.2, 0.2, 1.25, '#7a4a2c', [0, 0.18, 0], [0, 0, Math.PI / 2], 14); for (const s of [-1, 1]) k.cyl(0.165, 0.165, 0.02, '#d9a468', [s * 0.63, 0.18, 0], [0, 0, Math.PI / 2], 14); k.drift([-0.5, 0.36, -0.04], [0.5, 0.36, -0.04], 0.09, x, 0.35); });
    // Boots, skates, thermos and a sledge by the ice
    for (const [x, z, c, r] of [[-3.0, 6.9, '#6d3b22', 0.3], [-2.72, 6.95, '#6d3b22', 0.1], [-2.2, 7.1, '#c8374a', -0.3], [-1.94, 7.05, '#c8374a', -0.1]]) k.at([x, gy(x, z), z], r, 1, () => { k.cyl(0.085, 0.09, 0.26, c, [0, 0.2, 0]); k.ball(0.1, c, [0, 0.07, 0.07], [0.95, 0.75, 1.5]); k.ring(0.085, 0.03, '#fff3df', [0, 0.33, 0], [Math.PI / 2, 0, 0]); });
    const sx = 2.6, sz = 7.7; k.at([sx, gy(sx, sz), sz], 1.15, 1.25, () => { for (const q of [-1, 1]) k.horn([[q * 0.26, 0.04, -0.7], [q * 0.26, 0.04, 0.5], [q * 0.26, 0.34, 0.82]], [0.035, 0.035, 0.03], '#7b4a2a', 7); for (let i = 0; i < 3; i++) k.box(0.18, 0.05, 1.25, '#2f76b8', [(i - 1) * 0.2, 0.27, -0.1]); giftBox(k, 0, 0.3, -0.35, 0.45, 0.36, 0.42, '#c8374a', '#ffe2a0', 0.2); giftBox(k, 0.02, 0.3, 0.12, 0.34, 0.28, 0.34, '#2f8a55', '#ffd2e6', -0.2); k.horn([[0, 0.36, 0.8], [0.35, 0.1, 1.2], [0.2, 0.04, 1.7], [0.6, 0.04, 2.0]], [0.018, 0.018, 0.018], '#e8d6b0', 6, 20); });
    // Igloo-style snow fort with snowballs, footprints around the ice, rabbits' tree
    const ix = 10.2, iz = 4.6; g.ball(0.45, '#ffb44d', [ix, gy(ix, iz) + 0.3, iz], [1, 0.7, 0.6], undefined, 0.9); k.at([ix, gy(ix, iz), iz], -0.5, 1, () => { for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) { const a = ((i + (r % 2) / 2) / 14) * TAU, R = 1.05 * Math.cos(r * 0.36); if (r < 2 && Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.42) continue; k.box(0.44 * Math.cos(r * 0.36), 0.32, 0.26, vary('#dfe8fb', i + r * 14, 0.05), [Math.cos(a) * R, 0.15 + r * 0.29, Math.sin(a) * R], [r * -0.3 * Math.sin(a), Math.PI / 2 - a, 0], 0.07); } k.ball(0.58, '#eaf1ff', [0, 1.13, 0], [1, 0.4, 1]); for (const [x, y, z] of [[-1.35, 0.12, 0.8], [-1.6, 0.12, 0.65], [-1.42, 0.12, 0.5], [-1.46, 0.32, 0.65]]) k.ball(0.14, '#f7faff', [x, y, z]); });
    for (let i = 0; i < 46; i++) { const u = i / 45, a = lerp(2.75, 0.35, u), x = Math.cos(a) * (p.rx + 1.55), z = Math.sin(a) * (p.rz + 1.75), q = i % 2 ? 0.1 : -0.1; k.ball(0.09, '#a9bce8', [x + Math.cos(a) * q, gy(x, z) + 0.004, z + Math.sin(a) * q], [1, 0.08, 1.6], [0, -a, 0], 1, 8); }
    // Pennants under the light strings
    const P = p.posts; for (let j = 1; j < P.length; j++) for (let i = 1; i < 10; i++) { const u = i / 10, A = P[j - 1], B = P[j], x = lerp(A[0], B[0], u), z = lerp(A[1], B[1], u), y = lerp(A[2], B[2], u) - 0.42 - 0.9 * u * (1 - u); k.add(new THREE.ConeGeometry(0.13, 0.26, 3), ['#c8374a', '#fff3df', '#2f8a55', '#f2b63e'][i % 4], [x, y, z], [Math.PI, 0, 0], [1, 1, 0.15]); if (i > 1) { const v = (i - 1) / 10; k.rod([lerp(A[0], B[0], v), lerp(A[2], B[2], v) - 0.29 - 0.9 * v * (1 - v), lerp(A[1], B[1], v)], [x, y + 0.13, z], 0.009, '#f2e3c4', 0.009, 4); } }
  });
  const flames = Array.from({ length: 7 }, (_, i) => { const m = p.prop((k) => { for (const [r, h, c, b, z] of [[0.13, 0.75, '#ff5a14', 2.2, 0], [0.08, 0.5, '#ffa52e', 2.8, 0.05], [0.04, 0.27, '#ffe6a0', 3, 0.09]]) k.horn([[0, 0, z], [0, h * 0.4, z], [0, h, z]], [r * 0.75, r, 0.004], new THREE.Color(c).multiplyScalar(b), 8); }, MAT.glow); const a = (i / 7) * TAU; m.position.set(F[0] + Math.cos(a) * 0.17, gy(...F) + 0.18, F[1] + Math.sin(a) * 0.17); return m; });
  const y = gy(...F), stick = () => make((k) => { k.rod([0, 0, -0.1], [0, 0.02, 0.85], 0.014, '#8a5a34'); k.cyl(0.05, 0.05, 0.1, '#fff3e6', [0, 0.02, 0.86], [Math.PI / 2, 0, 0], 12); });
  const campers = [[{ coat: '#8c2f5a', hat: 'beanie', hatColor: '#f2b63e', scarf: '#5fb0e0', hair: '#c9823a' }, F[0] - 1.35, F[1] - 0.45, 1.25], [{ coat: '#2f6a4a', hatColor: '#c8374a', scarf: '#f2b63e' }, F[0] + 1.35, F[1] - 0.45, -1.25], [{ coat: '#3a5f9a', hat: 'beanie', hatColor: '#c8374a', scarf: '#fff3df', skin: '#b67a50', hair: '#2b1814', pants: '#2b3050' }, F[0], F[1] - 1.45, 0]].map(([o, x, z, ry], i) => { const c = p.who(o, x, gy(x, z) - 0.02, z, ry, 1); if (i < 2) c.give(-1, stick()); return c; });
  const walk = ['#c8374a', '#2f8a55', '#f2b63e', '#7b4fb0'].map((c) => { const m = penguin(c); p.root.add(m); return m; });
  const light = new THREE.PointLight('#ff8a3a', 9, 9, 1.7); light.position.set(F[0], y + 1, F[1]); p.root.add(light);
  return (t) => {
    const f = 0.88 + 0.08 * Math.sin(t * 9.3) + 0.06 * Math.sin(t * 14.9); light.intensity = 9 * f; flames.forEach((m, i) => { m.scale.set(1, 0.7 + 0.32 * Math.sin(t * (6 + hash(i) * 5) + i * 2), 1); m.rotation.z = Math.sin(t * 5 + i) * 0.14; }); halo(p.world(F[0], y + 0.5, F[1]), 3.4, '#ff7a26', 0.4 * f);
    for (let i = 0; i < 8; i++) { const k = (t * 0.4 + i / 8) % 1; halo(p.world(F[0] + Math.sin(i * 4 + t * 1.3) * 0.3 * (0.4 + k), y + 0.5 + k * 1.9, F[1]), 0.09, '#ffb04a', 1 - k); }
    campers.forEach((c, i) => { const s = Math.sin(t * 1.2 + i * 2); c.pose(i < 2 ? { sit: true, R: [-0.12, 0.66 + s * 0.03, 0.4], L: [0.2, 0.55, 0.32], nod: 0.12, look: Math.max(0, Math.sin(t * 0.5 + i * 3)) * (i ? 0.5 : -0.5) } : { sit: true, R: [-0.14, 0.72 + s * 0.02, 0.44], L: [0.14, 0.72 - s * 0.02, 0.44], nod: 0.1, look: Math.sin(t * 0.45) * 0.5 }, t); });
    // Penguins waddle there and back in a line along the front of the ice
    walk.forEach((m, i) => { const w = (((t * 0.028) % 2) + 2) % 2, s = w < 1 ? 1 : -1, u = w < 1 ? w : 2 - w, a = lerp(2.3, 1.0, u) + s * i * 0.085, x = Math.cos(a) * (p.rx + 1.1), z = Math.sin(a) * (p.rz + 1.2), dir = Math.atan2(Math.sin(a) * (p.rx + 1.1), -Math.cos(a) * (p.rz + 1.2)) + (s > 0 ? 0 : Math.PI), d = Math.atan2(Math.sin(dir - m.rotation.y), Math.cos(dir - m.rotation.y)); m.position.set(x, gy(x, z) + hop(t * 3 + i * 0.8) * 0.03, z); m.rotation.y += d * 0.08; m.rotation.z = Math.sin(t * 9.4 + i * 2.5) * 0.13; });
  };
}
