// The big extras: ice palace, penguin band, fireworks, sky lanterns, toy soldier parade, cable car and wild animals.
import * as THREE from 'three';
import { Kit, make, MAT, TAU, clamp, lerp, hash, hop, vary, fx, tint, halo } from './kit.js';
import { Person } from './people.js';
import { PLACE, ground } from './world.js';
import { Place, nutcracker } from './places.js';
import { penguin } from './details.js';

const GOLD = '#eab045';
/** Faceted ice: dark and clear when you look into it, bright at the edges. */
export const ICE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.1, flatShading: true, envMapIntensity: 1.6 });
ICE.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; float hi(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }')
    .replace('#include <color_fragment>', `#include <color_fragment>
    { float row=floor(vO.y*1.25), y=fract(vO.y*1.25), n=hi(floor(vec3(vO.x*.9+row*.5,row,vO.z*.9))); diffuseColor.rgb*=mix(1.55,.7,smoothstep(15.,28.,vO.y))*(.8+.45*n); diffuseColor.rgb+=vec3(.1,.16,.2)*(smoothstep(.06,.0,y)+smoothstep(.94,1.,y))*step(14.,vO.y); }`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { float e=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.2); vec3 p=vO*1.7; float crack=abs(sin(p.x*2.1+sin(p.y*1.7)*1.3)+sin(p.y*1.3+p.z*2.3)); float vein=smoothstep(.09,.0,crack);
      totalEmissiveRadiance+=diffuseColor.rgb*(.1+.75*e+.3*vein)+vec3(.7,.9,1.)*step(.988,hi(floor(vO*9.)))*.7; }`);
};
const crystal = (k, x, y, z, h, r, lean = [0, 0, 0], c = '#7fc4ff') => { k.add(new THREE.CylinderGeometry(r * 0.72, r, h, 6), c, [x, y + h / 2, z], lean); k.add(new THREE.ConeGeometry(r * 0.72, r * 1.7, 6), vary(c, x + h, 0.1), [x - Math.sin(lean[2]) * (h / 2 + r * 0.8), y + h / 2 + Math.cos(lean[2]) * Math.cos(lean[0]) * (h / 2 + r * 0.85), z + Math.sin(lean[0]) * (h / 2 + r * 0.8)], lean); };

/* ---------- 10. Ice palace ---------- */
export class Palace extends Place {
  constructor(ctx) {
    super(ctx, PLACE.palace); const ice = (this.iceKit = new Kit()); ice.base = this.root.matrixWorld.clone(); this.spots = [];
    this.fixed((k, g) => {
      const arch = (x, y, z, w, h, c, ry = 0, b = 1.1) => { const s = [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.6], [0, h], [-w / 2, h * 0.6]]; ice.at([x, y, z], ry, 1, () => ice.plate(s.map(([a, q]) => [a * 1.35, q * 1.12 - h * 0.05]), 0.08, '#e4f5ff', [0, 0, -0.06], undefined, 0.02)); g.at([x, y, z], ry, 1, () => g.plate(s, 0.05, c, [0, 0, 0.02], undefined, 0)); g.parts.at(-1).c.multiplyScalar(b); g.at([x, y, z], ry, 1, () => g.plate(s.map(([a, q]) => [a * (h > 3 ? 0.8 : 0.5), q * (h > 3 ? 0.82 : 0.55) + (h > 3 ? 0 : h * 0.06)]), 0.02, new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.45), [0, 0, 0.06], undefined, 0)); g.parts.at(-1).c.multiplyScalar(b * 1.25); ice.at([x, y, z], ry, 1, () => { ice.box(0.05, h * 0.96, 0.05, '#dff2ff', [0, h * 0.48, 0.1], undefined, 0.01); ice.box(w, 0.05, 0.05, '#dff2ff', [0, h * 0.52, 0.1], undefined, 0.01); }); };
      const tower = (x, z, r, h, roof, c) => {
        ice.cyl(r, r * 1.12, h, c, [x, h / 2, z], undefined, 8); for (const y of [0.25, h * 0.36, h * 0.7, h]) ice.cyl(r * 1.16, r * 1.16, 0.2, '#d2ecff', [x, y, z], undefined, 8);
        for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; ice.box(r * 0.34, 0.42, 0.2, '#e4f5ff', [x + Math.sin(a) * r * 1.08, h + 0.28, z + Math.cos(a) * r * 1.08], [0, a, 0], 0.03); }
        ice.cyl(0.02, r * 1.02, roof, '#5b8fff', [x, h + 0.15 + roof / 2, z], undefined, 8); ice.cyl(0.02, r * 0.62, roof * 0.6, '#dff1ff', [x, h + 0.2 + roof * 0.71, z], undefined, 8);
        const top = [x, h + roof + 0.35, z]; g.ball(0.13, '#bfe6ff', top, [0.8, 1.7, 0.8], undefined, 2.4, 8); this.spots.push(k.world(top));
        for (let y = 1.3; y < h - 1; y += 2.1) for (const a of [-0.4, 0.4]) arch(x + Math.sin(a) * r * 1.03, y, z + Math.cos(a) * r * 1.03, r * 0.34, 0.95, hash(y + x + a) > 0.5 ? '#ffb765' : '#58c4ff', a);
      };
      tower(0, -9, 2.7, 10.2, 5.4, '#3a78dc'); tower(-3.9, -7.6, 1.45, 8.2, 3.7, '#5d9df0'); tower(3.9, -7.6, 1.45, 8.2, 3.7, '#5d9df0'); tower(-7.4, -5.8, 1.25, 5.8, 3.1, '#6ba9f4'); tower(7.4, -5.8, 1.25, 5.8, 3.1, '#6ba9f4'); tower(-1.8, -10.6, 0.9, 13.2, 2.8, '#6ba9f4'); tower(1.9, -10.8, 0.8, 12.2, 2.6, '#6ba9f4');
      // Walls, the great gate and its stairs
      ice.box(8.2, 4.4, 2.2, '#5796ea', [0, 2.2, -6.9], undefined, 0.02); for (const s of [-1, 1]) { ice.box(3.6, 3.3, 0.9, '#5f9fee', [s * 5.7, 1.65, -6.4], [0, -s * 0.45, 0], 0.02); for (let i = 0; i < 5; i++) ice.box(0.42, 0.5, 1.0, '#d9efff', [s * (4.35 + i * 0.66), 3.5, -7.05 + i * 0.32], [0, -s * 0.45, 0], 0.02); for (let i = 0; i < 2; i++) arch(s * (5.1 + i * 1.2), 1.0, -6.12 + i * 0.58, 0.55, 1.25, '#58c4ff', -s * 0.45); }
      for (let i = 0; i < 9; i++) ice.box(0.5, 0.55, 0.5, '#d9efff', [-3.9 + i * 0.975, 4.65, -5.95], undefined, 0.02); arch(0, 0.55, -5.76, 2.1, 3.3, '#ffb258', 0, 0.95); for (const s of [-1, 1]) { arch(s * 2.6, 1.5, -5.76, 0.75, 1.7, '#58c4ff'); ice.cyl(0.24, 0.3, 3.2, '#cfeaff', [s * 1.62, 1.9, -5.5], undefined, 6); crystal(ice, s * 1.62, 3.5, -5.5, 0.4, 0.26, undefined, '#eaf8ff'); }
      const flake = (x, y, z, R) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, c = Math.cos(a), s = Math.sin(a), f = (u, v) => [x + (c * u - s * v) * R, y + (s * u + c * v) * R, z]; g.rod(f(0, 0), f(1, 0), 0.035, '#d8f4ff', 0.025, 5, 1.9); for (const q of [-1, 1]) { g.rod(f(0.45, 0), f(0.68, q * 0.24), 0.026, '#d8f4ff', 0.02, 5, 1.9); g.rod(f(0.7, 0), f(0.88, q * 0.17), 0.022, '#d8f4ff', 0.018, 5, 1.9); } } }; flake(0, 9.05, -6.15, 0.8); flake(-3.9, 6.9, -6.08, 0.5); flake(3.9, 6.9, -6.08, 0.5);
      for (let i = 0; i < 6; i++) { const r = 4.6 - i * 0.42; ice.box(r, 0.14, 0.52, i % 2 ? '#9fd0ff' : '#c4e4ff', [0, 0.04 + i * 0.1, -3.3 - i * 0.42], undefined, 0.02); } for (const s of [-1, 1]) for (let i = 0; i < 4; i++) crystal(ice, s * (2.6 - i * 0.18), 0, -3.2 - i * 0.62, 0.55 + i * 0.18, 0.16, undefined, '#d9f1ff');
      // Crystal gardens and frozen fountain
      for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, x = s * (4.2 + hash(i) * 6.4), z = -4.2 + hash(i + 40) * 5.6 - Math.abs(x) * 0.12, big = 0.35 + hash(i + 80) ** 2 * 1.9; crystal(ice, x, this.snowAt(x, z) - 0.1, z, big, 0.12 + big * 0.13, [(hash(i + 7) - 0.5) * 0.5, hash(i), (hash(i + 9) - 0.5) * 0.6], ['#6fb6ff', '#9fdcff', '#8f9cff', '#c9efff'][i % 4]); }
      for (const [x, z] of [[-9.8, -1.2], [9.8, -1.2], [-6.0, -3.4], [6.0, -3.4]]) { const y = this.snowAt(x, z) + 0.25; g.cyl(0.14, 0.2, 0.7, '#7fd4ff', [x, y, z], undefined, 6, 1.7); this.spots.push(k.world([x, y + 0.2, z])); }
      k.at([0, 0, 0.4], 0, 1, () => { for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; k.ball(0.2, '#eaf3ff', [Math.cos(a) * 2.9, 0.02, Math.sin(a) * 1.35], [1.3, 0.55, 1], undefined, 1, 9); } }); ice.cyl(2.75, 2.75, 0.06, '#3f79c8', [0, 0.02, 0.4], undefined, 24); ice.parts.at(-1).m.multiply(new THREE.Matrix4().makeScale(1, 1, 0.46));
      for (const s of [-1, 1]) { k.cyl(0.05, 0.07, 3.4, '#dff1ff', [s * 4.4, 1.6, -1.6], undefined, 8); k.ball(0.11, GOLD, [s * 4.4, 3.35, -1.6]); }
    });
    this.scene.add((this.ice = ice.mesh(ICE)));
    this.flags = [-1, 1].map((s) => { const m = this.prop((k) => { for (let i = 0; i < 6; i++) k.box(0.2, 0.75 - i * 0.05, 0.03, i % 2 ? '#e8f6ff' : '#3a6fd8', [0.1 + i * 0.19, 0, 0], undefined, 0.01); }); m.position.set(s * 4.4, 2.85, -1.6); return m; });
    // The penguin band and its conductor
    const horn = (k) => { k.horn([[0, 0, 0], [0, 0.02, 0.2], [0, 0.04, 0.32]], [0.018, 0.025, 0.1], GOLD, 12); k.ring(0.06, 0.014, GOLD, [0, -0.04, 0.12], [0, Math.PI / 2, 0]); }, drum = (k) => { k.cyl(0.19, 0.19, 0.2, '#c8374a', [0, 0.2, 0.32], undefined, 18); for (const y of [0.1, 0.3]) k.cyl(0.2, 0.2, 0.03, GOLD, [0, y, 0.32], undefined, 18); k.cyl(0.175, 0.175, 0.02, '#fff6e3', [0, 0.315, 0.32], undefined, 18); }, bass = (k) => { k.ball(0.17, '#a5592c', [0.2, 0.26, 0.16], [1, 1.25, 0.5]); k.ball(0.13, '#a5592c', [0.2, 0.46, 0.16], [1, 1, 0.5]); k.rod([0.2, 0.5, 0.18], [0.2, 0.95, 0.12], 0.02, '#4a2a1c'); k.rod([0.05, 0.36, 0.28], [0.42, 0.42, 0.26], 0.008, '#f1e4d0'); }, bells = (k) => { for (let i = 0; i < 5; i++) k.box(0.07, 0.02, 0.24 - i * 0.03, ['#e2333f', '#f2b63e', '#3fae6a', '#3f86e0', '#a45ad0'][i], [-0.18 + i * 0.09, 0.3, 0.32], undefined, 0.006); k.box(0.5, 0.03, 0.2, '#8a5030', [0, 0.27, 0.32]); };
    this.band = [[-1.75, 2.35, '#c8374a', horn], [-0.9, 2.85, '#f2b63e', horn], [0, 3.05, '#2f8a55', drum], [0.95, 2.85, '#2f76b8', bells], [1.8, 2.35, '#7b4fb0', bass]].map(([x, z, c, tool], i) => { const m = penguin(c); m.scale.setScalar(1.35); m.position.set(x, 0, z); m.rotation.y = -x * 0.12; const o = make(tool, i < 2 ? MAT.shiny : MAT.solid); if (i < 2) o.position.set(0, 0.53, 0.2); m.add(o); this.root.add(m); return m; });
    this.maestro = penguin('#fff3df'); this.maestro.scale.setScalar(1.5); this.maestro.position.set(-3.1, 0.0, 3.3); this.maestro.rotation.y = 1.15; this.root.add(this.maestro); this.baton = make((k) => { k.ball(0.06, '#1d233b', [0, 0, 0]); k.rod([0, 0, 0], [0.02, 0.34, 0.16], 0.01, '#fff8ef'); }); this.baton.position.set(-0.25, 0.42, 0.16); this.maestro.add(this.baton);
    // Polar bears
    const bear = (s) => { const w = '#f4f2ea', d = '#2a2430', m = new THREE.Group(); m.add(make((k) => { k.ball(0.62, w, [0, 0.72, -0.1], [0.86, 0.86, 1.35], undefined, 1, 22); k.ball(0.42, w, [0, 0.86, 0.5], [0.95, 0.95, 1]); for (const [x, z] of [[-0.3, 0.52], [0.3, 0.52], [-0.32, -0.58], [0.32, -0.58]]) { k.pill(0.17, 0.32, w, [x, 0.32, z]); k.ball(0.18, w, [x, 0.1, z + 0.08], [1, 0.55, 1.25]); } k.ball(0.11, w, [0, 0.85, -0.95]); k.ring(0.36, 0.08, ['#c8374a', '#2f76b8', '#f2b63e'][s], [0, 0.98, 0.7], [1.1, 0, 0]); })); const h = make((k) => { k.ball(0.34, w, [0, 0, 0], [1, 0.92, 1]); k.ball(0.19, '#fffdf6', [0, -0.08, 0.28], [0.95, 0.75, 1.15]); k.ball(0.065, d, [0, -0.02, 0.49], [1.25, 0.85, 0.8]); for (const q of [-1, 1]) { k.ball(0.1, w, [q * 0.24, 0.25, -0.05]); k.ball(0.055, '#e6b8ae', [q * 0.24, 0.25, 0.025], [1, 1, 0.5]); k.ball(0.036, d, [q * 0.12, 0.07, 0.3]); } }); h.position.set(0, 1.18, 0.95); m.add(h); m.head = h; this.root.add(m); return m; };
    this.bears = [bear(0), bear(1), bear(2)]; this.bears[0].position.set(4.6, 0, 0.9); this.bears[0].rotation.y = -0.75; this.bears[1].scale.setScalar(0.52); this.bears[2].scale.setScalar(0.48);
    // Two skaters on the frozen fountain
    this.skaters = [{ coat: '#5b7fd8', hat: 'beanie', hatColor: '#fff3df', dress: true, hair: '#e9c27a', scarf: '#d8f0ff', skates: true }, { coat: '#2b3f86', hat: 'topper', hatColor: '#22306a', trim: '#cfe6ff', pants: '#22306a', skates: true }].map((o) => this.who(o, 0, 0, 0.4, 0, 0.92));
  }
  update(t) {
    for (const [i, p] of this.spots.entries()) halo(p, 2.2, '#7fc8ff', 0.3 + 0.12 * Math.sin(t * 1.3 + i)); halo(this.world(0, 2.2, -5.2), 6.5, '#ffbe78', 0.2); halo(this.world(0, 9, -6), 3.6, '#8fd4ff', 0.22 + 0.06 * Math.sin(t));
    this.flags.forEach((m, i) => { m.rotation.y = -0.4 + Math.sin(t * 1.7 + i) * 0.25; m.rotation.z = Math.sin(t * 2.3 + i) * 0.06; });
    const beat = t * Math.PI * 1.7; this.band.forEach((m, i) => { m.position.y = hop(beat + (i % 2) * 1.57) * 0.07; m.rotation.z = Math.sin(beat + i) * 0.09; }); this.maestro.rotation.z = Math.sin(beat / 2) * 0.1; this.baton.rotation.set(Math.sin(beat) * 0.6, 0, Math.cos(beat / 2) * 0.7);
    for (let i = 0; i < 7; i++) { const k = (t * 0.22 + i / 7) % 1, p = this.world(-1.4 + (i % 5) * 0.75 + Math.sin(t + i) * 0.2, 1.1 + k * 2.2, 2.8); halo(p, 0.16, i % 2 ? '#ffe2a0' : '#a8e0ff', 0.9 * Math.sin(k * Math.PI)); }
    const [a, b, c] = this.bears; a.head.rotation.set(0.12 + Math.sin(t * 0.7) * 0.1, Math.sin(t * 0.45) * 0.4, 0); a.children[0].scale.y = 1 + Math.sin(t * 1.4) * 0.012;
    // The cubs chase each other around their mother
    [b, c].forEach((m, i) => { const q = t * 0.55 - i * 0.95, R = 2.0, run = t * 7 + i; m.position.set(5.4 + Math.cos(q) * R, hop(run) * 0.16, 1.9 + Math.sin(q) * R * 0.5); m.rotation.set(Math.sin(run * 2) * 0.12, Math.atan2(-Math.sin(q) * R, Math.cos(q) * R * 0.5), 0); m.head.rotation.x = -Math.sin(run * 2) * 0.1; });
    this.skaters.forEach((p, i) => { const q = t * 0.5 + i * Math.PI, x = Math.cos(q) * 1.75, z = 0.4 + Math.sin(q) * 0.72; p.position.set(x, 0.02, z); p.rotation.y = Math.atan2(-Math.sin(q) * 1.75, Math.cos(q) * 0.72); p.pose({ L: [0.45, 0.8, 0.12], R: [-0.45, 0.8, 0.12], walk: t * 2.2 + i, side: Math.sin(q) * 0.12, lean: 0.1 }, t); });
  }
}

/* ---------- Extras around the whole village ---------- */
const CABLE = { a: [35, 23.5, -46], m: [6, 24, -52], b: [-14, 25, -62] };
export class Wonders {
  constructor(scene, far) {
    this.root = new THREE.Group(); scene.add(this.root); const add = (m) => { this.root.add(m); return m; };
    // Ice sculptures by the rink
    const ice = new Kit(), base = (x, z, ry, fn) => { ice.at([x, ground(x, z), z], ry, 1, () => { ice.box(1.1, 0.4, 0.9, '#8fc8f4', [0, 0.18, 0], undefined, 0.03); fn(ice); }); };
    base(-2.6, 17.2, 0.3, (q) => { q.ball(0.42, '#a8dcff', [0, 0.78, -0.05], [0.8, 0.75, 1.3], undefined, 1, 9); q.horn([[0, 0.8, 0.35], [0, 1.15, 0.62], [0, 1.55, 0.42], [0, 1.65, 0.66]], [0.17, 0.1, 0.085, 0.075], '#bfe6ff', 7, 9); for (const s of [-1, 1]) q.horn([[s * 0.28, 0.8, 0.2], [s * 0.42, 1.2, -0.25], [s * 0.3, 1.45, -0.7]], [0.16, 0.2, 0.02], '#cdeeff', 6, 6); });
    base(14.8, 18.2, -0.4, (q) => { for (let i = 0; i < 4; i++) q.cyl(0.02, 0.62 - i * 0.13, 0.62, '#a8dcff', [0, 0.7 + i * 0.36, 0], undefined, 7); crystal(q, 0, 2.05, 0, 0.12, 0.08, undefined, '#eafaff'); });
    add(ice.mesh(ICE));
    // Toy soldiers march around the tree
    this.men = new THREE.InstancedMesh(make((q) => { nutcracker(q); q.rod([0.24, 0.42, 0.1], [0.24, 1.15, 0.04], 0.018, '#8a5a34'); }).geometry, MAT.solid, 13); this.men.castShadow = this.men.receiveShadow = true; this.men.frustumCulled = false; add(this.men);
    this.major = new Person({ coat: '#c8374a', hat: 'topper', hatColor: '#f7f3ea', trim: GOLD, pants: '#22336b' }); this.major.scale.setScalar(0.95); this.major.give(-1, make((q) => { q.rod([0, -0.3, 0], [0, 0.5, 0], 0.018, '#fff3df'); q.ball(0.06, GOLD, [0, 0.53, 0]); })); add(this.major);
    // Sky lanterns
    const lamp = make((q) => { q.lathe([[0.2, 0], [0.33, 0.35], [0.36, 0.62], [0.24, 0.86], [0.001, 0.92]], '#ff8a34', [0, 0, 0], undefined, 10); q.ball(0.12, '#ffe6a8', [0, 0.06, 0], undefined, undefined, 2, 8); }, MAT.glow).geometry; this.sky = new THREE.InstancedMesh(lamp, MAT.glow, 64); this.sky.frustumCulled = false; add(this.sky); this.c = new THREE.Color();
    // Cable car from the station hill to the ice palace
    const P = [CABLE.a, CABLE.m, CABLE.b]; P.forEach(([x, y, z], i) => { const y0 = ground(x, z); for (const s of [-1, 1]) far.rod([x + s * 1.3, y0 - 0.5, z], [x + s * 0.25, y + 0.3, z], 0.16, '#3a4270', 0.1); for (let q = 1; q < 6; q++) { const u = q / 6; far.rod([x - lerp(1.3, 0.25, u), lerp(y0, y, u), z], [x + lerp(1.3, 0.25, u), lerp(y0, y, u), z], 0.06, '#4a5488'); } far.box(0.4, 0.2, 2.2, '#3a4270', [x, y + 0.3, z]); if (i) for (const s of [-0.9, 0.9]) { const o = P[i - 1]; let last = null; for (let j = 0; j <= 14; j++) { const u = j / 14, p = [lerp(o[0], x, u), lerp(o[1], y, u) - 6 * u * (1 - u), lerp(o[2], z, u) + s]; if (last) far.rod(last, p, 0.035, '#1b2145', 0.035, 4); last = p; } } });
    this.cars = Array.from({ length: 6 }, (_, i) => { const o = new THREE.Group(); o.add(make((q) => { const c = ['#c8374a', '#f2b63e', '#2f8a55'][i % 3]; q.box(1.7, 0.75, 1.2, c, [0, -1.9, 0], undefined, 0.16); q.box(1.8, 0.24, 1.3, c, [0, -0.85, 0], undefined, 0.1); q.box(1.7, 0.14, 1.2, '#eef4ff', [0, -0.68, 0], undefined, 0.07); for (const a of [-0.8, 0.8]) for (const b of [-0.55, 0.55]) q.box(0.09, 0.8, 0.09, c, [a, -1.25, b]); q.rod([0, -0.8, 0], [0, 0.05, 0], 0.05, '#2a3050'); }), make((q) => q.box(1.55, 0.6, 1.06, '#ffb856', [0, -1.25, 0], undefined, 0.02, 1.7), MAT.glow)); add(o); return o; });
    // Animals: rabbits, a fox and an owl
    const rabbit = (c) => make((q) => { q.ball(0.15, c, [0, 0.16, -0.04], [0.9, 0.95, 1.3]); q.ball(0.11, c, [0, 0.3, 0.14]); q.ball(0.06, '#ffffff', [0, 0.18, -0.23]); q.ball(0.018, '#e88a8a', [0, 0.29, 0.25]); for (const s of [-1, 1]) { q.ball(0.045, c, [s * 0.05, 0.47, 0.1], [0.7, 2.6, 0.5], [0.15, 0, s * -0.12]); q.ball(0.028, '#e8b4b0', [s * 0.05, 0.47, 0.122], [0.7, 2.6, 0.3], [0.15, 0, s * -0.12]); q.ball(0.017, '#1d1210', [s * 0.07, 0.33, 0.22]); q.ball(0.06, c, [s * 0.08, 0.05, 0.02], [0.8, 0.6, 1.7]); } });
    this.rabbits = ['#e9e4dc', '#b99a7c', '#d9d2ea'].map((c) => { const m = rabbit(c); m.scale.setScalar(1.25); return add(m); });
    this.fox = add(make((q) => { const o = '#d8662a', w = '#fff3e4'; q.ball(0.2, o, [0, 0.3, 0], [0.85, 1.15, 1]); q.ball(0.13, w, [0, 0.33, 0.12], [0.8, 1.2, 0.7]); for (const s of [-1, 1]) q.rod([s * 0.08, 0.3, 0.12], [s * 0.08, 0.03, 0.18], 0.045, '#4a2a20'); q.horn([[0.05, 0.1, -0.12], [0.3, 0.09, -0.2], [0.48, 0.16, 0.0], [0.5, 0.26, 0.16]], [0.07, 0.12, 0.11, 0.02], o, 10); q.ball(0.07, w, [0.5, 0.24, 0.12]); })); this.foxHead = make((q) => { const o = '#d8662a'; q.ball(0.15, o, [0, 0, 0], [1.1, 0.9, 1]); q.add(new THREE.ConeGeometry(0.075, 0.2, 10).rotateX(Math.PI / 2), '#fff3e4', [0, -0.045, 0.17]); q.ball(0.025, '#1d1210', [0, -0.04, 0.27]); for (const s of [-1, 1]) { q.add(new THREE.ConeGeometry(0.06, 0.17, 8), o, [s * 0.095, 0.17, -0.01], [0, 0, s * -0.2]); q.ball(0.02, '#1d1210', [s * 0.065, 0.03, 0.125]); } }); this.foxHead.position.set(0, 0.6, 0.06); this.fox.add(this.foxHead); this.fox.position.set(-12.8, ground(-12.8, 17.6), 17.6); this.fox.rotation.y = 0.7; this.fox.scale.setScalar(1.35);
    this.who = [this.root]; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.v = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1);
  }
  update(t) {
    const { x: tx, z: tz } = PLACE.tree, step = t * 5.2, put = (mesh, i, x, y, z, rx, ry, rz, s) => mesh.setMatrixAt(i, this.m.compose(this.v.set(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz, 'YXZ')), this.one.setScalar(s)));
    const track = (a) => [tx + Math.cos(a) * 5.35, tz + Math.sin(a) * 5.35, Math.atan2(-Math.sin(a), Math.cos(a))];
    for (let i = 0; i < 13; i++) { const [x, z, ry] = track(t * 0.11 - 0.24 - i * 0.17); put(this.men, i, x, ground(x, z) + hop(step) * 0.05, z, 0, ry, Math.sin(step) * 0.1, 0.92); } this.men.instanceMatrix.needsUpdate = true;
    { const [x, z, ry] = track(t * 0.11); this.major.position.set(x, ground(x, z), z); this.major.rotation.y = ry; this.major.pose({ walk: step, R: [-0.3, 0.95 + hop(step) * 0.2, 0.3], L: [0.36, 0.5, 0.1 + Math.sin(step) * 0.12] }, t); }
    for (let i = 0; i < 64; i++) { const k = (t * (0.008 + hash(i) * 0.005) + hash(i + 70)) % 1, x = (hash(i + 9) - 0.5) * 64 + Math.sin(t * 0.13 + i) * 1.6 + k * 5, z = -12 - hash(i + 30) * 40, y = 9 + k * 34, a = Math.min(1, k * 9) * Math.min(1, (1 - k) * 6); put(this.sky, i, x, y, z, Math.sin(t * 0.7 + i) * 0.1, i, 0, a * (1 + hash(i + 3) * 0.5)); this.sky.setColorAt(i, this.c.setScalar(1.1 + 0.4 * Math.sin(t * 5 + i * 3))); if (a > 0.2) halo(this.v, 2.4, '#ff9a40', 0.2 * a); } this.sky.instanceMatrix.needsUpdate = true; this.sky.instanceColor.needsUpdate = true;
    this.cars.forEach((o, i) => { const w = (t * 0.012 + i / 6) % 1, back = w > 0.5, u = back ? 2 - w * 2 : w * 2, first = u < 0.5, A = first ? CABLE.a : CABLE.m, B = first ? CABLE.m : CABLE.b, q = (u * 2) % 1; o.position.set(lerp(A[0], B[0], q), lerp(A[1], B[1], q) - 6 * q * (1 - q), lerp(A[2], B[2], q) + (back ? -0.9 : 0.9)); o.rotation.z = Math.sin(t * 0.9 + i) * 0.05; o.rotation.y = 0.2; });
    // Rabbits hop from spot to spot, and rest between hops
    this.rabbits.forEach((m, i) => { const w = t * 0.05 + i / 3, a = w * TAU, h = t * 1.3 + i * 0.7, j = h % 1, air = j < 0.45 ? j / 0.45 : 1, s = (Math.floor(h) + air - h) * 0.05 * TAU / 1.3, x = -9.2 + Math.cos(a + s) * 2.6, z = 16.2 + Math.sin(a + s) * 1.7; m.position.set(x, ground(x, z) + Math.sin(air * Math.PI) * 0.3, z); m.rotation.set(air < 1 ? (air - 0.5) * 0.7 : 0, Math.atan2(-Math.sin(a) * 2.6, Math.cos(a) * 1.7), 0); });
    this.foxHead.rotation.set(0.05, Math.sin(t * 0.55) * 0.7, Math.sin(t * 0.3) * 0.12);
    this.fireworks(t);
  }
  /** Five rockets take turns. The show runs for 24 seconds, then the sky rests for 26. */
  fireworks(t) {
    for (let s = 0; s < 5; s++) {
      const T = 5.5, u = t + s * 1.1, n = Math.floor(u / T), a = u % T, id = n * 7 + s * 3; if ((n * T - s * 1.1) % 50 > 24) continue;
      const x = (hash(id) - 0.5) * 66, y = 28 + hash(id + 1) * 6, z = -48 - hash(id + 2) * 14, b = a - 1.2, hue = ['#ff5a4a', '#ffc24a', '#5affa0', '#6ac0ff', '#ff7ad8', '#fff0c0'], c = tint(hue[Math.floor(hash(id + 3) * 6)], 1.7), c2 = tint(hue[Math.floor(hash(id + 4) * 6)], 1.7);
      if (b < 0) { for (let i = 0; i < 9; i++) { const k = clamp(a / 1.2 - i * 0.035); fx.light.add(x + Math.sin(k * 9) * 0.15, lerp(10, y, 1 - (1 - k) ** 2), z, 0.5 - i * 0.04, tint('#ffd9a0', 1.5), 0.8 - i * 0.085); } continue; }
      if (b > 3) continue; if (b < 0.25) fx.light.add(x, y, z, 14, c, 0.7 * (1 - b * 4));
      const kind = Math.floor(hash(id + 5) * 3), N = 90, out = 1 - Math.exp(-2.4 * b), fade = (1 - b / 3) ** 1.3;
      for (let i = 0; i < N; i++) {
        const f = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - f * f), q = i * 2.39996; let dx = Math.cos(q) * r, dy = f, dz = Math.sin(q) * r, R = 5.6, fall = 0.42;
        if (kind === 1) { const v = (i / N) * TAU; dx = 0.85 * Math.sin(v) ** 3; dy = (13 * Math.cos(v) - 5 * Math.cos(2 * v) - 2 * Math.cos(3 * v) - Math.cos(4 * v)) / 18; dz = 0; } else if (kind === 2) { R = 6.6 * (0.55 + 0.45 * hash(i)); fall = 1.0; }
        for (let j = 0; j < 2; j++) { const o = Math.max(0, out - j * 0.07); fx.light.add(x + dx * R * o, y + dy * R * o - fall * b * b, z + dz * R * o, 0.62 - j * 0.2, i % 3 ? c : c2, fade * (1 - j * 0.5) * (b > 1.6 ? 0.55 + 0.45 * Math.sin(t * 22 + i * 7) : 1)); }
      }
    }
  }
}
