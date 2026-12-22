// The wider town: church, windmill, railway, market, steps, gardens and the villagers who use them.
import * as THREE from 'three';
import { Kit, make, MAT, TAU, clamp, lerp, hash, hop, vary, fx, tint, halo, plume, sign } from './kit.js';
import { Person } from './people.js';
import { trainAt, waiting, TRIP, SIGHT, HALT } from './paths.js';
import { HOMES, ground, roof, windowPane, wreath, giftBox } from './world.js';

const CHURCH = [-13.5, -31, 0.18, 1.25], MILL = [26, -33, -0.35, 1.25], RAIL = { z: -41, y: 13.4, x: 64 };
const STALLS = [[-6.4, 6.3, 0.55, 'Roasted nuts', '#c8374a'], [-6.7, 10.6, 0.95, 'Candles', '#2f8a55'], [12.6, 4.6, -0.4, 'Pretzels', '#2f76b8']];

/** Runs `fn` with the solid kit and the glow kit in the same place. */
const both = (k, g, x, y, z, ry, s, fn) => k.at([x, y, z], ry, s, () => g.at([x, y, z], ry, s, fn));

function church(k, g) {
  const stone = '#a9a6c4', dark = '#7b7899', [x, z, ry, s] = CHURCH;
  both(k, g, x, ground(x, z) - 0.1, z, ry, s, () => {
    k.box(5.4, 1.6, 8.6, dark, [0, -0.5, -4.2]); k.box(5, 3.6, 8, stone, [0, 1.8, -4.4]); k.plate([[-2.5, 0], [2.5, 0], [0, 2.6]], 7.9, stone, [0, 3.55, -8.35]); roof(k, { w: 5, d: 8.4, h: 2.7, y: 3.6, z: -4.4, color: '#4d4a7c', over: 0.45, snow: 0.24 });
    for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { k.box(0.35, 3, 0.4, dark, [q * 2.6, 1.5, -1.4 - i * 2]); g.box(0.06, 1.7, 0.7, ['#ff6a4a', '#ffc04a', '#58b8ff', '#ff8ac8'][i], [q * 2.52, 1.9, -2.4 - i * 1.7], undefined, 0.02, 1.5); }
    // Bell tower
    k.box(2.6, 8.2, 2.6, stone, [0, 4.1, 0.4]); for (const y of [0.4, 3.5, 6.2, 8.2]) k.box(2.85, 0.22, 2.85, dark, [0, y, 0.4]); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.36, 8.2, 0.36, dark, [a * 1.25, 4.1, 0.4 + b * 1.25]);
    for (let i = 0; i < 60; i++) k.box(0.42, 0.18, 0.05, vary(stone, i, 0.12), [(hash(i) - 0.5) * 1.9, hash(i + 9) > 0.55 ? 5.95 + hash(i + 7) * 0.4 : 2.6 + hash(i + 7) * 1.3, 1.71], undefined, 0.02);
    k.cyl(0.02, 1.95, 4.6, '#4d4a7c', [0, 10.55, 0.4], [0, Math.PI / 4, 0], 4); k.cyl(0.02, 1.25, 3.0, '#eef4ff', [0, 11.42, 0.4], [0, Math.PI / 4, 0], 4); for (const a of [0, 1, 2, 3]) k.drift([Math.cos(a * TAU / 4 + 0.785) * 1.85, 8.35, 0.4 + Math.sin(a * TAU / 4 + 0.785) * 1.85], [Math.cos((a + 1) * TAU / 4 + 0.785) * 1.85, 8.35, 0.4 + Math.sin((a + 1) * TAU / 4 + 0.785) * 1.85], 0.17, a);
    g.ball(0.16, '#ffcf5a', [0, 12.95, 0.4], undefined, undefined, 1.6); g.box(0.95, 1.05, 0.05, '#ffb352', [0, 7.2, 1.7], undefined, 0.02, 1.2); k.lathe([[0.001, 0.5], [0.16, 0.46], [0.22, 0.2], [0.34, 0], [0.001, 0.02]], '#c98a2a', [0, 6.95, 1.78]);
    g.cyl(0.72, 0.72, 0.05, '#ffe9bf', [0, 4.95, 1.73], [Math.PI / 2, 0, 0], 28, 1.05); k.ring(0.75, 0.08, '#4a3326', [0, 4.95, 1.75]); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.box(0.04, 0.13, 0.03, '#3a2620', [Math.sin(a) * 0.58, 4.95 + Math.cos(a) * 0.58, 1.78], [0, 0, -a], 0.01); }
    k.box(1.35, 2.1, 0.12, '#6d3524', [0, 1.05, 1.72]); g.cyl(0.62, 0.62, 0.05, '#ffb44d', [0, 2.35, 1.72], [Math.PI / 2, 0, 0], 20, 1.5); k.ring(0.64, 0.09, dark, [0, 2.35, 1.75]); wreath(k, [-0.33, 1.35, 1.82], 0.2); wreath(k, [0.33, 1.35, 1.82], 0.2); for (let i = 0; i < 3; i++) k.box(2.2 + i * 0.5, 0.16, 0.45, '#dfe8fb', [0, 0.25 - i * 0.16, 2.1 + i * 0.4]);
  });
}
function mill(k, g) {
  const [x, z, ry, s] = MILL; both(k, g, x, ground(x, z) - 0.2, z, ry, s, () => {
    k.lathe([[2.0, 0], [1.75, 2.2], [1.45, 4.6], [1.25, 6.2]], '#d9c4a6', [0, 0, 0], undefined, 12); k.cyl(2.1, 2.25, 0.7, '#7b7899', [0, 0.3, 0], undefined, 12); k.ring(1.9, 0.1, '#6d3b22', [0, 2.5, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; k.rod([Math.cos(a) * 2.1, 2.5, Math.sin(a) * 2.1], [Math.cos(a) * 2.1, 3.1, Math.sin(a) * 2.1], 0.04, '#6d3b22'); } k.cyl(2.2, 2.2, 0.12, '#8a5030', [0, 2.45, 0], undefined, 20); k.ring(2.1, 0.05, '#6d3b22', [0, 3.1, 0], [Math.PI / 2, 0, 0]);
    k.add(new THREE.ConeGeometry(1.7, 1.8, 14), '#8c3b45', [0, 7.0, 0]); k.add(new THREE.ConeGeometry(1.35, 1.45, 14), '#eef4ff', [0, 7.33, 0]); k.rod([0, 6.2, 0.6], [0, 6.2, 2.0], 0.13, '#4f2e24');
    k.box(0.9, 1.6, 0.12, '#9c3240', [0, 0.9, 1.88], [-0.1, 0, 0]); windowPane(k, g, 0.55, 0.6, [0, 3.75, 1.56]); windowPane(k, g, 0.5, 0.55, [0, 5.1, 1.38]);
  });
}
function railway(k) {
  const { z, y, x: X } = RAIL, n = 26, w = (2 * X) / n, stone = '#aaa6cc', arch = [[-w / 2, 0], [w / 2, 0], [w / 2, -4.6], [w / 2 - 0.55, -4.6]];
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; arch.push([Math.cos(a) * (w / 2 - 0.55), -2.9 + Math.sin(a) * 1.9]); } arch.push([-w / 2 + 0.55, -4.6], [-w / 2, -4.6]);
  for (let i = 0; i < n; i++) { const x = -X + (i + 0.5) * w, gy = ground(x - w / 2, z); k.plate(arch, 2, vary(stone, i, 0.05), [x, y, z - 1], undefined, 0); if (gy < y - 4) k.box(1.1, y - 4.4 - gy + 1, 2.1, vary(stone, i + 3, 0.05), [x - w / 2, (y - 4.4 + gy - 1) / 2, z]); for (const q of [-1, 1]) { k.box(w, 0.3, 0.2, '#c3c2e2', [x, y + 0.3, z + q * 1.05]); k.box(w, 0.12, 0.3, '#eef4ff', [x, y + 0.48, z + q * 1.05], undefined, 0.05); } }
  for (const q of [-0.4, 0.4]) k.box(2 * X, 0.08, 0.08, '#4a4a66', [0, y + 0.08, z + q]);
}
function stall(k, g, bulbs, [x, z, ry, , c], n) {
  both(k, g, x, ground(x, z), z, ry, 1, () => {
    for (const a of [-1.15, 1.15]) for (const b of [-0.7, 0.55]) k.box(0.1, 2.2, 0.1, '#6d3b22', [a, 1.1, b]); k.box(2.5, 0.09, 0.75, '#c68a4e', [0, 0.88, 0.45]); k.box(2.35, 0.82, 0.08, '#8a5030', [0, 0.43, 0.75]); k.box(2.35, 1.7, 0.07, '#7b4a2a', [0, 0.9, -0.72]);
    for (let i = 0; i < 8; i++) { const col = i % 2 ? '#fff3e0' : c; k.box(0.335, 0.06, 1.8, col, [-1.17 + i * 0.335, 2.3, 0.05], [0.24, 0, 0], 0.02); k.ball(0.165, col, [-1.17 + i * 0.335, 2.05, 0.94], [1, 0.95, 0.2]); } k.box(2.75, 0.16, 1.5, '#eef4ff', [0, 2.45, -0.1], [0.24, 0, 0], 0.075); k.drift([-1.4, 0, 0.95], [1.4, 0, 0.95], 0.15, n * 9);
    for (let i = 0; i < 12; i++) { const px = -1.05 + (i % 6) * 0.41, pz = 0.3 + Math.floor(i / 6) * 0.28;
      if (n === 0) { k.add(new THREE.ConeGeometry(0.09, 0.24, 8), '#f0e2c4', [px, 1.05, pz], [Math.PI, 0, 0]); for (let j = 0; j < 4; j++) k.ball(0.045, vary('#8a4a20', j + i), [px + (j % 2 - 0.5) * 0.08, 1.19, pz + (j > 1 ? 0.04 : -0.04)], undefined, undefined, 1, 7); }
      else if (n === 1) { const h = 0.14 + hash(i) * 0.2; k.cyl(0.055, 0.06, h, ['#c8374a', '#fff3df', '#2f8a55', '#f2b63e'][i % 4], [px, 0.93 + h / 2, pz], undefined, 10); g.ball(0.032, '#ffb347', [px, 0.99 + h, pz], [0.8, 1.7, 0.8], undefined, 2.4, 8); }
      else { k.ring(0.1, 0.034, vary('#b0662a', i, 0.08), [px, 1.05, pz], [-0.5, 0, 0]); k.ring(0.055, 0.03, vary('#b0662a', i, 0.08), [px, 1.08, pz + 0.02], [-0.5, 0, 0]); } }
    bulbs.string(k, [-1.3, 2.12, 1.05], [1.3, 2.12, 1.05], 0.08, 11, 0.06); g.cyl(0.07, 0.07, 0.2, '#ffab45', [0.75, 1.75, 0.2], undefined, 8, 3); k.rod([0.75, 2.2, 0.2], [0.75, 1.88, 0.2], 0.01, '#241a22');
  });
}
/** Fence, small lit tree, wood pile, mailbox, sledge or snowman in front of a house. */
function garden(k, bulbs, [x, z, ry, s], n) {
  const put = (lx, lz, fn) => { const c = Math.cos(ry), q = Math.sin(ry), wx = x + (lx * c + lz * q) * s, wz = z + (-lx * q + lz * c) * s; k.at([wx, ground(wx, wz) - 0.02, wz], ry, s, fn); };
  for (const q of [-1, 1]) for (let i = 0; i < 6; i++) put(q * (0.85 + i * 0.3), 3.5, () => { k.box(0.14, 0.62, 0.05, '#f1e7da', [0, 0.32, 0], undefined, 0.02); if (i) k.box(0.32, 0.06, 0.04, '#d9ccbd', [-q * 0.15, 0.4, -0.03]); k.ball(0.09, '#eef4ff', [0, 0.65, 0], [1, 0.6, 0.8], undefined, 1, 8); });
  put(-0.75, 3.6, () => { k.box(0.08, 0.8, 0.08, '#5a3322', [0, 0.4, 0]); k.box(0.24, 0.22, 0.36, '#c8374a', [0, 0.88, 0], undefined, 0.08); k.box(0.26, 0.07, 0.38, '#eef4ff', [0, 1.01, 0]); });
  put(n % 2 ? 2.7 : -2.7, 2.5, () => { for (let i = 0; i < 4; i++) { k.add(new THREE.ConeGeometry(0.62 - i * 0.13, 0.62, 10), vary('#1f6a50', i + n, 0.06), [0, 0.5 + i * 0.35, 0]); k.add(new THREE.ConeGeometry(0.4 - i * 0.09, 0.3, 10), '#eef4ff', [0, 0.72 + i * 0.35, 0]); } for (let i = 0; i < 16; i++) { const f = i / 16, a = f * TAU * 3; bulbs.dot(k.world([Math.cos(a) * (0.62 - f * 0.5), 0.35 + f * 1.4, Math.sin(a) * (0.62 - f * 0.5)]), i + n, 0.065); } });
  put(n % 2 ? -2.75 : 2.75, 1.6, () => {
    if (n % 3 === 0) { for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) { k.cyl(0.13, 0.13, 0.9, vary('#7a4a2c', i + r * 5, 0.12), [(i - (4 - r) / 2) * 0.27, 0.14 + r * 0.23, 0], [Math.PI / 2, 0, 0], 9); k.cyl(0.1, 0.1, 0.02, '#d9a468', [(i - (4 - r) / 2) * 0.27, 0.14 + r * 0.23, 0.455], [Math.PI / 2, 0, 0], 9); } k.drift([-0.45, 0.72, 0], [0.45, 0.72, 0], 0.19, n, 0.5); }
    else if (n % 3 === 1) { for (const [y, r] of [[0.32, 0.4], [0.84, 0.28], [1.23, 0.2]]) k.ball(r, '#f4f8ff', [0, y, 0]); k.add(new THREE.ConeGeometry(0.04, 0.22, 7).rotateX(Math.PI / 2), '#ff8a2a', [0, 1.23, 0.28]); for (const q of [-1, 1]) { k.ball(0.028, '#1d1a26', [q * 0.075, 1.3, 0.18]); k.rod([q * 0.24, 0.9, 0], [q * 0.6, 1.15, 0], 0.022, '#5a3322'); } k.ring(0.21, 0.055, ['#c8374a', '#2f76b8', '#2f8a55'][n % 5 % 3], [0, 1.05, 0], [Math.PI / 2, 0, 0]); k.cyl(0.15, 0.16, 0.24, '#25243a', [0, 1.5, 0]); k.cyl(0.25, 0.25, 0.03, '#25243a', [0, 1.39, 0]); }
    else { for (const q of [-1, 1]) k.horn([[q * 0.24, 0.05, -0.6], [q * 0.24, 0.05, 0.4], [q * 0.24, 0.28, 0.68]], [0.03, 0.03, 0.025], '#7b4a2a', 7); for (let i = 0; i < 3; i++) k.box(0.17, 0.05, 1.05, '#c8374a', [(i - 1) * 0.19, 0.24, -0.1]); giftBox(k, 0, 0.27, -0.2, 0.36, 0.3, 0.36, '#2f76b8', '#ffe2a0', 0.3); }
  });
}
function wellAndSteps(k, bulbs) {
  k.at([-8.6, ground(-8.6, -2.4), -2.4], 0.3, 1, () => { for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) { const a = ((i + (r % 2) / 2) / 12) * TAU; k.box(0.34, 0.22, 0.2, vary('#8f8cae', i + r * 12, 0.12), [Math.sin(a) * 0.62, 0.12 + r * 0.23, Math.cos(a) * 0.62], [0, a, 0], 0.05); } k.cyl(0.52, 0.52, 0.02, '#16204a', [0, 0.5, 0]); for (const s of [-1, 1]) k.box(0.1, 1.5, 0.1, '#6d3b22', [s * 0.65, 1.2, 0]); k.cyl(0.07, 0.07, 1.25, '#9a5f38', [0, 1.45, 0], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) { k.box(0.72, 0.06, 1.2, '#8c3b45', [s * 0.28, 2.1, 0], [0, 0, -s * 0.75]); k.box(0.7, 0.12, 1.22, '#eef4ff', [s * 0.31, 2.18, 0], [0, 0, -s * 0.75], 0.05); } k.rod([0, 1.4, 0], [0, 0.95, 0], 0.014, '#e8d6b0'); k.cyl(0.15, 0.12, 0.24, '#b07a45', [0, 0.85, 0]); });
  // Stone steps from the tree down to the rink
  const X = 1.2, a = -2.2, b = 3.9, n = 16, top = []; for (let i = 0; i < n; i++) { const z = lerp(a, b, i / (n - 1)), y = ground(X, z); k.box(2.3, 0.3, 0.46, vary('#a5a9cf', i, 0.06), [X, y - 0.02, z], undefined, 0.04); for (const s of [-1, 1]) k.ball(0.22, '#eef4ff', [X + s * 1.2, y + 0.06, z], [0.9, 0.7, 1.3], undefined, 1, 9); if (i % 5 === 0) for (const s of [0, 1]) { const px = X + (s ? 1.35 : -1.35); k.cyl(0.05, 0.06, 1.1, '#5a332c', [px, y + 0.5, z], undefined, 8); k.ball(0.1, '#f2b63e', [px, y + 1.08, z]); if (top[s]) bulbs.string(k, top[s], [px, y + 1.0, z], 0.1, 8, 0.06); top[s] = [px, y + 1.0, z]; } }
}

const wreathX = (q, x, y, r) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; q.ball(0.09, i % 4 ? '#23694a' : '#e2333f', [x, y + Math.sin(a) * r, Math.cos(a) * r], undefined, undefined, 1, 8); } };

export class Town {
  /** `k` holds near parts, `far` holds the hillside, which only the moon lights. */
  constructor(scene, k, far, g, bulbs) {
    church(far, g); mill(far, g); railway(far); HOMES.forEach((h, n) => garden(h[1] < -12 ? far : k, bulbs, h, n)); STALLS.forEach((s, n) => stall(k, g, bulbs, s, n)); wellAndSteps(k, bulbs);
    for (const [x, z, ry, text, , ] of STALLS) { const s = sign(text, 1.35, 0.34, '#3b2018'); s.position.set(x, ground(x, z), z); s.rotation.y = ry; s.translateY(2.72); s.translateZ(0.35); scene.add(s); }
    this.stallLamps = STALLS.map(([x, z]) => new THREE.Vector3(x, ground(x, z) + 1.75, z)); this.doors = HOMES.map(([x, z, ry, s]) => { const p = new THREE.Vector3(x + Math.sin(ry) * 2.6 * s, 0, z + Math.cos(ry) * 2.6 * s); p.y = ground(p.x, p.z) + 0.9; return p; });
    const add = (o) => { scene.add(o); return o; }, pair = (solid, glow) => { const o = new THREE.Group(); o.add(make(solid), make(glow, MAT.glow)); return o; };
    // Clock hands show the real time
    const [cx, cz, cr, cs] = CHURCH, clock = add(new THREE.Group()); clock.position.set(cx, ground(cx, cz) - 0.1, cz); clock.rotation.y = cr; clock.scale.setScalar(cs); this.hands = [[0.36, 0.05], [0.54, 0.035]].map(([l, w]) => { const m = make((q) => q.box(w, l, 0.03, '#2a1a1a', [0, l / 2 - 0.05, 0], undefined, 0.01)); m.position.set(0, 4.95, 1.8); clock.add(m); return m; });
    const [mx, mz, mr, ms] = MILL, hub = add(new THREE.Group()); hub.position.set(mx, ground(mx, mz) - 0.2, mz); hub.rotation.y = mr; hub.scale.setScalar(ms); this.sails = make((q) => { q.ball(0.24, '#4f2e24', [0, 0, 0]); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU, c = Math.cos(a), s = Math.sin(a), f = (u, v) => [c * u - s * v, s * u + c * v, 0]; q.rod([0, 0, 0], f(4, 0), 0.07, '#6d3b22', 0.05); for (let j = 0; j < 8; j++) q.rod(f(0.9 + j * 0.43, 0), f(0.9 + j * 0.43, 0.85), 0.025, '#8a5030', 0.025, 5); q.box(3.1, 0.78, 0.03, '#f1e4d0', [...f(2.45, 0.44).slice(0, 2), -0.03], [0, 0, a], 0.01); } }); this.sails.position.set(0, 6.2, 2.05); hub.add(this.sails);
    // Night train: one engine and five warm carriages
    this.train = add(new THREE.Group()); const engine = pair((q) => { q.box(2.9, 0.3, 1.2, '#2a2a40', [0, 0.45, 0]); q.cyl(0.52, 0.52, 1.9, '#a3222f', [0.45, 1.1, 0], [0, 0, Math.PI / 2], 18); for (const x of [-0.1, 0.6, 1.3]) q.ring(0.53, 0.035, '#eab045', [x, 1.1, 0], [0, Math.PI / 2, 0]); q.box(1.0, 1.55, 1.2, '#7d1526', [-0.95, 1.35, 0]); q.box(1.25, 0.14, 1.4, '#eef4ff', [-0.95, 2.2, 0]); q.cyl(0.22, 0.14, 0.6, '#2a2a40', [1.05, 1.85, 0]); q.ball(0.2, '#eab045', [0.35, 1.68, 0]); for (const s of [-1, 1]) { q.box(3.0, 0.07, 0.05, '#eab045', [0, 0.62, s * 0.62]); for (let i = 0; i < 15; i++) q.ball(0.08, vary('#23694a', i, 0.12), [-0.4 + i * 0.13, 1.32 - Math.sin((i % 5) / 4 * Math.PI) * 0.12, s * 0.5], undefined, undefined, 1, 8); } wreathX(q, 1.43, 1.1, 0.3); q.cyl(0.27, 0.2, 0.12, '#eab045', [1.05, 2.18, 0]); q.ball(0.17, '#f3bd94', [-0.75, 1.62, 0.3]); q.add(new THREE.ConeGeometry(0.17, 0.3, 10), '#2f76b8', [-0.77, 1.82, 0.3]); q.add(new THREE.ConeGeometry(0.5, 0.6, 4), '#2a2a40', [1.75, 0.4, 0], [0, 0, -Math.PI / 2]); }, (q) => { q.ball(0.18, '#ffe3a0', [1.52, 1.55, 0], undefined, undefined, 3); q.box(0.62, 0.62, 1.0, '#ffb44d', [-0.95, 1.6, 0], undefined, 0.02, 1.8); }); this.train.add(engine);
    this.wheels = [-1, -0.3, 0.4, 1.1].flatMap((x) => [-1, 1].map((s) => { const m = make((q) => { q.ring(0.27, 0.04, '#c9a24a', [0, 0, 0]); q.cyl(0.07, 0.07, 0.12, '#eab045', [0, 0, 0], [Math.PI / 2, 0, 0], 10); for (let i = 0; i < 4; i++) q.box(0.54, 0.035, 0.05, '#c9a24a', [0, 0, 0], [0, 0, i * 0.785], 0.01); }); m.position.set(x, 0.36, s * 0.64); this.train.add(m); return m; })); this.rods = [-1, 1].map((s) => { const m = make((q) => q.box(1.6, 0.06, 0.04, '#dfe4f4', [0, 0, 0], undefined, 0.02), MAT.shiny); m.position.z = s * 0.72; this.train.add(m); return m; });
    for (let i = 0; i < 5; i++) { const c = pair((q) => { q.box(2.9, 1.35, 1.2, ['#2f6a4a', '#8c2f3c', '#2f5f8a'][i % 3], [0, 1.15, 0], undefined, 0.08); q.box(3.05, 0.2, 1.36, '#eef4ff', [0, 1.92, 0], undefined, 0.09); q.box(2.95, 0.07, 1.24, '#eab045', [0, 0.85, 0]); q.box(0.5, 0.1, 0.2, '#2a2a40', [1.6, 0.5, 0]); for (const s of [-1, 1]) { for (let j = 0; j < 5; j++) if (hash(i * 5 + j) > 0.3) { const px = -1.1 + j * 0.55 + 0.03, c = ['#7b4fb0', '#c8374a', '#2f76b8', '#e08a2a'][(i + j) % 4]; q.ball(0.1, ['#f3bd94', '#b67a50', '#7d4a30'][(i + j) % 3], [px, 1.3, s * 0.6], [1, 1, 0.5], undefined, 1, 10); q.ball(0.105, c, [px, 1.36, s * 0.59], [1.05, 0.7, 0.5], undefined, 1, 10); q.ball(0.13, c, [px, 1.14, s * 0.59], [1, 0.8, 0.4], undefined, 1, 10); } for (let j = 0; j < 24; j++) q.ball(0.055, j % 6 === 3 ? '#e2333f' : vary('#23694a', j, 0.12), [-1.4 + j * 0.122, 1.74 - Math.sin(((j % 6) / 6) * Math.PI) * 0.09, s * 0.63], undefined, undefined, 1, 7); } for (const x of [-0.95, 0.95]) for (const s of [-1, 1]) q.cyl(0.26, 0.26, 0.1, '#33334c', [x, 0.32, s * 0.58], [Math.PI / 2, 0, 0], 14); }, (q) => { for (let j = 0; j < 5; j++) q.box(0.38, 0.5, 1.23, '#ffb44d', [-1.1 + j * 0.55, 1.35, 0], undefined, 0.02, 1.8); }); c.position.x = -3.1 - i * 3.25; this.train.add(c); }
    // Hot-air balloon with an elf on lookout
    this.balloon = pair((q) => { q.box(0.95, 0.65, 0.95, '#9a6a3a', [0, 0.33, 0], undefined, 0.1); q.box(1.05, 0.12, 1.05, '#c98f55', [0, 0.66, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) q.rod([a * 0.45, 0.7, b * 0.45], [a * 0.75, 2.3, b * 0.75], 0.018, '#e8d6b0'); q.ring(2.24, 0.08, '#f2b63e', [0, 4.6, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 12; i++) { const g = new THREE.LatheGeometry([[0.72, 2.2], [1.25, 2.9], [1.95, 3.8], [2.22, 4.7], [2.0, 5.7], [1.3, 6.5], [0.01, 6.85]].map(([x, y]) => new THREE.Vector2(x, y)), 3, (i / 12) * TAU, TAU / 12); q.add(g, i % 2 ? '#fff1dc' : '#c8303f'); } }, (q) => q.ball(0.13, '#ffb040', [0, 1.75, 0], [0.8, 1.9, 0.8], undefined, 3)); add(this.balloon);
    const pilot = new Person({ coat: '#2f8a55', hatColor: '#f2b63e', scarf: '#c8374a' }); pilot.put(0, 0.15, 0, 0, 0.8); this.balloon.add(pilot); this.pilot = pilot;
    const person = (o, x, z, ry, s = 1) => { const p = new Person(o); p.put(x, ground(x, z), z, ry, s); return add(p); };
    this.sellers = STALLS.map(([x, z, ry, , c], i) => person({ coat: ['#7b4fb0', '#e08a2a', '#c8374a'][i], hatColor: c, apron: '#fff4e4' }, x - Math.sin(ry) * 0.15, z - Math.cos(ry) * 0.15, ry));
    const kinds = [{ coat: '#3a5f9a', hat: 'beanie', hatColor: '#f2b63e', scarf: '#c8374a', pants: '#2b3050', skin: '#b67a50', hair: '#2b1814' }, { coat: '#8c2f5a', hat: 'beanie', hatColor: '#fff3df', dress: true, hair: '#c9823a', scarf: '#5fb0e0' }, { coat: '#4a6b3a', hat: 'topper', hatColor: '#2b2438', trim: '#c8374a', scarf: '#f2b63e', pants: '#2b2438' }, { coat: '#c8602a', hat: 'beanie', hatColor: '#2f8a55', scarf: '#ffffff', skin: '#7d4a30', hair: '#1f1310', pants: '#33406b' }];
    this.shoppers = [[0, -5.3, 7.7], [1, -5.0, 11.6], [2, 11.9, 6.1]].map(([i, x, z]) => { const s = STALLS.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? b : a)); return person(kinds[i], x, z, Math.atan2(s[0] - x, s[1] - z)); });
    this.walkers = [[[-8, 3.4], [-8.2, 0.4], [-3.4, 0.2]], [[8.2, 3.2], [8.4, 0.2], [7.9, -3.4]], [[-19, -13.6], [-12, -14.6], [-6.4, -15.2]], [[15.5, -15], [21, -14.4], [26, -15.4]], [[-28, -5], [-26.8, 1], [-24.6, 5]]].map((path, i) => ({ path, p: person(kinds[i % 4], path[0][0], path[0][1], 0, i % 2 ? 0.95 : 1.05) }));
    this.kids = [[-10.2, 17.2, 1.35], [-6.2, 18.0, -1.75]].map(([x, z, ry], i) => person(kinds[i ? 3 : 1], x, z, ry, 0.8)); this.ball = add(make((q) => q.ball(0.12, '#ffffff', [0, 0, 0])));
    this.who = [this.train, this.balloon, this.sails, this.ball, ...this.sellers, ...this.shoppers, ...this.kids, ...this.walkers.map((w) => w.p)]; this.now = 0; this.trip = 26; this.zone = -1;
  }
  update(t, zone, dt) {
    if (t - this.now > 1 || !this.now) { this.now = t; const d = new Date(), m = d.getMinutes() / 60; this.hands[0].rotation.z = -((d.getHours() % 12) + m) / 12 * TAU; this.hands[1].rotation.z = -m * TAU; }
    this.sails.rotation.z = -t * 0.35; for (const p of this.doors) halo(p, 4.2, '#ff9a3a', 0.13); for (const p of this.stallLamps) halo(p, 2.6, '#ff9a3a', 0.32 + 0.03 * Math.sin(t * 6 + p.x));
    // The train crosses the viaduct and stops at the station. When the camera goes there, a waiting train stays longer, and an absent one comes at once.
    this.trip = (this.trip + dt) % (TRIP + 3); if (zone === 7 && this.zone !== 7) this.trip = waiting(this.trip) ? HALT : this.trip > SIGHT && this.trip < HALT ? this.trip : SIGHT; this.zone = zone;
    const x = trainAt(this.trip); this.train.visible = x < RAIL.x + 20; this.wheels.forEach((m) => { m.rotation.z = -x / 0.31; }); this.rods.forEach((m) => { m.position.set(0.05 + Math.cos(-x / 0.31) * 0.15, 0.36 + Math.sin(-x / 0.31) * 0.15, m.position.z); }); this.train.position.set(x, RAIL.y + 0.1 + Math.sin(t * 9) * 0.012, RAIL.z);
    if (this.train.visible) { for (let i = 0; i < 16; i++) { const k = (i + ((t * 2.4) % 1)) / 16; fx.mist.add(x + 1.05 - k * 11, RAIL.y + 2.5 + k * 2.6 + Math.sin(i * 2) * 0.1, RAIL.z - k, 0.6 + k * 2.2, tint('#dfe4ff'), 0.42 * (1 - k)); } halo(new THREE.Vector3(x + 1.6, RAIL.y + 1.3, RAIL.z + 0.7), 3.2, '#ffd890', 0.5); }
    const b = this.balloon; b.position.set(-42 + Math.sin(t * 0.045) * 3, 22 + Math.sin(t * 0.31) * 0.6, -31 + Math.cos(t * 0.045) * 3); b.rotation.y = 0.5 + Math.sin(t * 0.1) * 0.5; const f = 0.4 + 0.6 * clamp(Math.sin(t * 0.8) * 3); halo(new THREE.Vector3(b.position.x, b.position.y + 2.3, b.position.z), 4, '#ff9a3a', 0.45 * f); this.pilot.pose({ R: [-0.5 + Math.sin(t * 5) * 0.1, 1.15, 0.15], L: [0.35, 0.7, 0.3], look: Math.sin(t * 0.4) * 0.6 }, t);
    this.sellers.forEach((p, i) => { const w = hop(t * 1.4 + i * 2); p.pose({ R: [-0.25, 0.85 + w * 0.3, 0.42], L: [0.28, 0.9, 0.4], look: Math.sin(t * 0.6 + i) * 0.45, nod: 0.1, tilt: Math.sin(t * 1.1 + i) * 0.06 }, t); });
    this.shoppers.forEach((p, i) => p.pose({ R: [-0.2, 0.78 + 0.12 * Math.sin(t * 1.3 + i), 0.38], L: [0.3, 0.5, 0.15], nod: 0.06 + 0.06 * Math.sin(t * 1.7 + i), look: Math.sin(t * 0.5 + i * 2) * 0.35 }, t));
    this.walkers.forEach(({ path, p }, i) => {
      // There and back along the path; the pause at each end hides the turn
      const c = (t * 0.045 + i * 0.37) % 2, back = c > 1, k = clamp(((c % 1) - 0.05) / 0.9), v = (back ? 1 - k : k) * 2, j = Math.min(1, Math.floor(v)), A = path[j], B = path[j + 1], x = lerp(A[0], B[0], v - j), z = lerp(A[1], B[1], v - j), s = back ? -1 : 1, going = k > 0 && k < 1, want = Math.atan2((B[0] - A[0]) * s, (B[1] - A[1]) * s);
      const d = Math.atan2(Math.sin(want - p.rotation.y), Math.cos(want - p.rotation.y)); p.rotation.y += d * 0.06; p.position.set(x, ground(x, z) + (going ? hop(t * 3.4 + i) * 0.03 : 0), z); const w = going ? Math.sin(t * 6.8 + i) * 0.14 : 0; p.pose({ walk: going ? t * 3.4 + i : 0, L: [0.36, 0.48, 0.08 + w], R: [-0.36, 0.48, 0.08 - w], look: Math.sin(t * 0.5 + i) * 0.4 }, t);
    });
    // Snowball game: each child throws in turn
    const g = (t * 0.45) % 2, i = Math.floor(g), k = g % 1, A = this.kids[i].position, B = this.kids[1 - i].position, fly = clamp((k - 0.4) / 0.45); this.ball.visible = k > 0.4 && fly < 1; this.ball.position.set(lerp(A.x, B.x, fly), lerp(A.y, B.y, fly) + 0.95 + Math.sin(fly * Math.PI) * 1.1, lerp(A.z, B.z, fly));
    if (fly >= 1) for (let n = 0; n < 6; n++) fx.mist.add(B.x + (hash(n) - 0.5) * 0.7, B.y + 0.9 + (hash(n + 5) - 0.5) * 0.5, B.z + (hash(n + 9) - 0.5) * 0.5, 0.2 + (k - 0.85) * 2, tint('#ffffff'), 0.8 * (1 - (k - 0.85) / 0.15));
    this.kids.forEach((p, n) => { const up = n === i ? (k < 0.35 ? k / 0.35 : clamp(1 - (k - 0.35) * 8)) : 0, hit = n !== i && fly >= 1; p.pose({ R: [-0.32, lerp(0.5, 1.2, up), lerp(0.36, -0.12, up)], L: [0.4, hit ? 1.05 : 0.6, 0.2], lean: hit ? -0.15 : 0.05, tilt: hit ? 0.2 : 0 }, t); p.position.y = ground(p.position.x, p.position.z) + (hit ? 0.08 : hop(t * 2 + n) * 0.03); });
  }
}
