// 3D puppets. Each rig is posed from hand targets and time, so one rig serves every job.
import * as THREE from 'three';
import { Kit, make, MAT, Cloth, TAU, clamp, lerp, hash } from './kit.js';

const Y = new THREE.Vector3(0, 1, 0), LEN = 0.25;
const _s = new THREE.Vector3(), _d = new THREE.Vector3(), _b = new THREE.Vector3(), _e = new THREE.Vector3();
/** Two-bone reach from shoulder to target, elbow pushed towards `pole`. */
function reach(arm, target) {
  _s.copy(arm.shoulder); _d.set(...target).sub(_s);
  const dist = clamp(_d.length(), 0.06, LEN * 2 - 0.004); _d.normalize();
  _b.copy(arm.pole).addScaledVector(_d, -arm.pole.dot(_d)).normalize();
  _e.copy(_s).addScaledVector(_d, dist / 2).addScaledVector(_b, Math.sqrt(LEN * LEN - (dist * dist) / 4));
  arm.hand.position.copy(_s).addScaledVector(_d, dist);
  arm.up.position.copy(_s); arm.up.quaternion.setFromUnitVectors(Y, _b.copy(_e).sub(_s).normalize());
  arm.lo.position.copy(_e); arm.lo.quaternion.setFromUnitVectors(Y, _b.copy(arm.hand.position).sub(_e).normalize());
}

/** Elves, Santa, Mrs. Claus, carolers. Feet at the origin, facing +z, about 1.75 tall with the hat. */
export class Person extends THREE.Group {
  constructor(o = {}) {
    super();
    const { coat = '#2f8a55', trim = '#fff3df', pants = '#a92f3d', skin = '#f3bd94', hair = '#7a4024', hat = 'elf', hatColor = coat, wide = 1, dress = false, apron = null, beard = false, glasses = false, scarf = null, shoes = '#4f2a20', mitt = skin, skates = false, sing = false } = o;
    const elf = hat === 'elf'; this.o = o; this.seed = hash(Person.n = (Person.n || 0) + 1);
    this.trunk = new THREE.Group(); this.add(this.trunk);

    this.body = make((k) => {
      k.lathe(dress ? [[0.001, 0.05], [0.37, 0.06], [0.33, 0.22], [0.25, 0.56], [0.21, 0.76], [0.13, 0.88], [0.001, 0.91]] : [[0.001, 0.33], [0.29, 0.33], [0.3, 0.4], [0.24, 0.58], [0.205, 0.76], [0.13, 0.88], [0.001, 0.91]], coat, [0, 0, 0], [wide, 1, wide]);
      k.ring(dress ? 0.36 : 0.285, 0.045, trim, [0, dress ? 0.08 : 0.35, 0], [Math.PI / 2, 0, 0], [wide, wide, 1]);
      if (apron) { k.plate([[-0.2, 0.12], [0.2, 0.12], [0.16, 0.56], [0.12, 0.76], [-0.12, 0.76], [-0.16, 0.56]], 0.02, apron, [0, 0, 0.235 * wide], [-0.2, 0, 0], 0.01); k.box(0.16, 0.13, 0.03, '#ecd9c0', [0.0, 0.34, 0.33 * wide], [-0.2, 0, 0], 0.012); }
      else { k.ring(0.245, 0.034, '#33201c', [0, 0.55, 0], [Math.PI / 2, 0, 0], [wide, wide, 1]); k.box(0.12, 0.1, 0.03, '#f2b63e', [0, 0.55, 0.265 * wide], [0, 0, 0], 0.012); k.box(0.055, 0.045, 0.036, '#33201c', [0, 0.55, 0.267 * wide], [0, 0, 0], 0.004); }
      if (scarf) { k.ring(0.15, 0.065, scarf, [0, 0.87, 0], [Math.PI / 2, 0, 0]); k.box(0.1, 0.27, 0.05, scarf, [0.1, 0.71, 0.2], [-0.18, 0, 0.12], 0.02); }
      else if (elf) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.add(new THREE.ConeGeometry(0.065, 0.15, 5).rotateX(Math.PI * 0.78), trim, [Math.sin(a) * 0.17, 0.83, Math.cos(a) * 0.17], [0, a, 0]); }
      else k.ring(0.14, 0.055, trim, [0, 0.88, 0], [Math.PI / 2, 0, 0]);
    });
    this.trunk.add(this.body);

    this.legs = [-1, 1].map((s) => {
      const leg = make((k) => {
        if (!dress) { k.pill(0.075, 0.2, pants, [0, -0.19, 0]); if (elf) for (const y of [-0.16, -0.26]) k.ring(0.07, 0.022, trim, [0, y, 0], [Math.PI / 2, 0, 0]); }
        k.ball(0.1, shoes, [0, -0.36, 0.035], [0.95, 0.72, 1.35]); k.cyl(0.085, 0.09, 0.07, dress ? shoes : trim, [0, -0.29, 0]);
        if (elf && !skates) { k.horn([[0, -0.37, 0.12], [0, -0.36, 0.2], [0, -0.29, 0.245], [0, -0.24, 0.215]], [0.05, 0.035, 0.022, 0.012], shoes, 8); k.ball(0.03, '#f2b63e', [0, -0.235, 0.21]); }
        if (skates) { k.box(0.02, 0.05, 0.34, '#dfe9ff', [0, -0.47, 0.03], [0, 0, 0], 0.008); for (const z of [-0.06, 0.1]) k.box(0.02, 0.06, 0.03, '#aebad6', [0, -0.43, z]); }
      });
      leg.position.set(s * 0.105 * wide, 0.4 + (skates ? 0.09 : 0), 0); this.add(leg); return leg;
    });
    if (skates) this.trunk.position.y = 0.09;

    this.head = new THREE.Group(); this.head.position.y = 0.9; this.trunk.add(this.head);
    this.head.add(make((k) => {
      const H = 0.24; k.ball(0.285, skin, [0, H, 0], [1.02, 0.97, 0.97], undefined, 1, 24);
      const back = hat === 'bun' ? 0.02 : 0; k.ball(0.29, hair, [0, H + 0.03, -0.045 - back], [1.06, 1.0, 0.98], undefined, 1, 20);
      if (hat === 'bun') { k.ball(0.14, hair, [0, H + 0.24, -0.2]); for (const s of [-1, 1]) k.ball(0.1, hair, [s * 0.24, H + 0.06, 0.09], [0.7, 1.3, 1]); k.ball(0.2, hair, [0, H + 0.2, 0.1], [1.2, 0.45, 0.8]); }
      else if (!elf && !beard) for (const s of [-1, 1]) k.ball(0.11, hair, [s * 0.24, H - 0.06, 0.04], [0.62, 1.5, 1]);
      if (elf) for (const s of [-1, 1]) { k.add(new THREE.ConeGeometry(0.085, 0.27, 10), skin, [s * 0.36, H + 0.06, -0.02], [0, 0, s * -1.25], [1, 1, 0.55]); k.add(new THREE.ConeGeometry(0.045, 0.17, 8), '#e59a80', [s * 0.35, H + 0.055, 0.018], [0, 0, s * -1.25], [1, 1, 0.5]); }
      k.ball(0.044, vary(skin), [0, H - 0.015, 0.285]);
      for (const s of [-1, 1]) { k.ball(0.062, '#ee7f72', [s * 0.17, H - 0.07, 0.212], [1, 0.72, 0.4], [0, s * 0.62, 0]); k.pill(0.012, 0.055, hair, [s * 0.1, H + 0.115, 0.262], [0.3, 0, Math.PI / 2 + s * 0.18]); }
      if (beard) {
        for (let i = 0; i < 15; i++) { const a = lerp(-1.45, 1.45, i / 14), d = Math.cos(a); k.ball(0.105, '#f7f8ff', [Math.sin(a) * 0.255, H - 0.13 - d * 0.06, Math.cos(a) * 0.2 + 0.02], [1, 1.2, 0.9], undefined, 1, 10); }
        k.ball(0.19, '#f7f8ff', [0, H - 0.28, 0.15], [1.05, 1.15, 0.72]); k.ball(0.11, '#f7f8ff', [0, H - 0.44, 0.15], [0.9, 1.2, 0.7]);
        for (const s of [-1, 1]) k.ball(0.075, '#ffffff', [s * 0.075, H - 0.085, 0.285], [1.35, 0.6, 0.62], [0, 0, s * -0.3]);
      } else if (!sing) k.ring(0.075, 0.0125, '#7c2f2c', [0, H - 0.085, 0.262], [0.32, 0, Math.PI * 1.15], undefined, Math.PI * 0.7);
      if (glasses) { for (const s of [-1, 1]) k.ring(0.075, 0.0125, '#dca23c', [s * 0.1, H + 0.02, 0.3], [0, s * 0.18, 0]); k.rod([-0.03, H + 0.03, 0.315], [0.03, H + 0.03, 0.315], 0.01, '#dca23c'); }

      const T = H + 0.1;
      if (elf || hat === 'santa') {
        k.horn([[0, T, -0.03], [0, T + 0.2, -0.05], [0.03, T + 0.36, -0.09], [0.13, T + 0.42, -0.17], [0.24, T + 0.32, -0.2]], [0.292, 0.235, 0.15, 0.085, 0.03], hatColor, 18, 20);
        k.ring(0.268, 0.066, trim, [0, T + 0.02, -0.025], [Math.PI / 2 - 0.12, 0, 0], [1.02, 1.0, 1.05]); k.ball(0.078, elf ? '#f2b63e' : '#ffffff', [0.27, T + 0.26, -0.2]);
      } else if (hat === 'beanie') { k.ball(0.3, hatColor, [0, T + 0.02, -0.03], [1.03, 0.92, 1.03]); k.ring(0.265, 0.058, trim, [0, T + 0.01, -0.02], [Math.PI / 2 - 0.1, 0, 0]); k.ball(0.09, trim, [0, T + 0.32, -0.04]); }
      else if (hat === 'topper') { k.cyl(0.235, 0.215, 0.36, hatColor, [0, T + 0.28, -0.03]); k.cyl(0.37, 0.37, 0.035, hatColor, [0, T + 0.1, -0.03], [0, 0, 0], 24); k.cyl(0.224, 0.222, 0.08, trim, [0, T + 0.16, -0.03]); }
      else if (hat === 'bun') { k.ball(0.17, hatColor, [0.02, T + 0.2, -0.02], [1.15, 0.7, 1.1]); k.ring(0.17, 0.035, trim, [0.02, T + 0.17, -0.01], [Math.PI / 2 - 0.1, 0, 0]); }
    }));
    this.eyes = make((k) => { for (const s of [-1, 1]) k.ball(0.036, '#1d1210', [s * 0.1, 0, 0.262], [0.95, 1.25, 0.6]); }, MAT.shiny, false);
    this.spark = make((k) => { for (const s of [-1, 1]) k.ball(0.0115, '#ffffff', [s * 0.1 + 0.011, 0.018, 0.284]); }, MAT.glow, false);
    this.eyes.position.y = this.spark.position.y = 0.262; this.head.add(this.eyes, this.spark);
    if (sing) { this.mouth = make((k) => k.ball(0.05, '#5e1a20', [0, 0, 0], [1, 1, 0.4]), MAT.solid, false); this.mouth.position.set(0, 0.125, 0.262); this.mouth.rotation.x = 0.35; this.head.add(this.mouth); }

    const w = 0.2 * wide;
    [this.armL, this.armR] = [1, -1].map((s) => {
      const arm = { shoulder: new THREE.Vector3(s * w, 0.775, 0.0), pole: new THREE.Vector3(s * 0.75, -1, -0.45) };
      arm.up = make((k) => k.pill(0.076, LEN, coat, [0, LEN / 2, 0])); arm.lo = make((k) => { k.pill(0.07, LEN - 0.07, coat, [0, LEN / 2 - 0.03, 0]); k.ring(0.066, 0.034, trim, [0, LEN - 0.055, 0], [Math.PI / 2, 0, 0]); });
      arm.hand = new THREE.Group(); arm.hand.add(make((k) => k.ball(0.078, mitt, [0, 0, 0]))); this.trunk.add(arm.up, arm.lo, arm.hand); return arm;
    });
    this.pose({}, 0);
  }
  /** Puts an item in the left (1) or right (-1) hand. */
  give(side, item, p = [0, 0, 0], r = [0, 0, 0]) { item.position.set(...p); item.rotation.set(...r); (side > 0 ? this.armL : this.armR).hand.add(item); return item; }
  put(x, y, z, ry = 0, s = 1) { this.position.set(x, y, z); this.rotation.y = ry; this.scale.setScalar(s); return this; }
  pose({ L = [0.3, 0.42, 0.12], R = [-0.3, 0.42, 0.12], lean = 0, side = 0, look = 0, nod = 0, tilt = 0, walk = null, sit = false, sing = 0 }, t) {
    const q = this.seed * 20, br = Math.sin(t * 2.1 + q);
    this.trunk.rotation.set(lean, 0, side); this.body.scale.set(1 + br * 0.008, 1 + br * 0.006, 1 + br * 0.012);
    this.head.rotation.set(nod + Math.sin(t * 0.9 + q) * 0.025, look + Math.sin(t * 0.55 + q) * 0.06, tilt + Math.sin(t * 0.7 + q) * 0.03);
    const blink = (t * 0.29 + this.seed) % 1 < 0.032 ? 0.12 : 1; this.eyes.scale.y = blink; this.spark.visible = blink === 1;
    if (this.mouth) this.mouth.scale.set(0.8 + sing * 0.25, 0.25 + sing * 1.05, 1);
    this.legs.forEach((leg, i) => { leg.rotation.set(sit ? -1.35 + Math.sin(t * 1.7 + i * 2) * 0.07 : walk === null ? 0 : Math.sin(walk + i * Math.PI) * 0.55, 0, 0); });
    reach(this.armL, L); reach(this.armR, R);
  }
}
function vary(hex) { return new THREE.Color(hex).offsetHSL(-0.01, 0.05, -0.05); }

const FEET = [[-0.19, 0.4], [0.19, 0.4], [-0.2, -0.48], [0.2, -0.48]];
export class Reindeer extends THREE.Group {
  constructor({ coat = '#93562f', blanket = '#b52f41', red = false, fly = false } = {}) {
    super(); const dark = '#4d2b1c', pale = '#e2bd92'; this.seed = hash(Reindeer.n = (Reindeer.n || 0) + 7); this.red = red;
    this.add(make((k) => {
      k.ball(0.5, coat, [0, 0.98, -0.05], [0.68, 0.7, 1.32], undefined, 1, 24); k.ball(0.3, coat, [0, 1.05, 0.42], [1, 1.05, 1]); k.ball(0.42, pale, [0, 0.86, 0.02], [0.62, 0.62, 1.3]);
      if (!fly) for (const [x, z] of FEET) { k.horn([[x, 0.92, z], [x * 1.02, 0.55, z - 0.02], [x, 0.3, z + 0.03], [x, 0.1, z]], [0.125, 0.078, 0.052, 0.056], coat, 10); k.cyl(0.062, 0.08, 0.13, dark, [x, 0.065, z + 0.015]); }
      k.horn([[0, 1.1, -0.62], [0, 1.2, -0.76], [0, 1.16, -0.86]], [0.09, 0.085, 0.02], pale, 8);
      for (let i = 0; i < 12; i++) { const a = (i % 2 ? 1 : -1) * (0.5 + hash(i) * 0.5); k.ball(0.028, pale, [Math.sin(a) * 0.335, 0.98 + Math.cos(a) * 0.33, -0.25 - hash(i + 9) * 0.32], [1, 1, 1], undefined, 1, 8); }
      const arc = 3.9; k.add(new THREE.CylinderGeometry(0.375, 0.375, 0.58, 28, 1, true, -arc / 2, arc).rotateX(-Math.PI / 2), blanket, [0, 0.985, -0.03]);
      for (const z of [-0.32, 0.26]) k.add(new THREE.TorusGeometry(0.375, 0.026, 8, 28, arc).rotateZ(Math.PI / 2 - arc / 2), '#f2b63e', [0, 0.985, z]);
    }));
    this.legs = fly ? FEET.map(([x, z], i) => { const m = make((k) => { const b = i < 2 ? -0.1 : 0.1; k.horn([[0, 0, 0], [0, -0.35, -0.02 - b], [0, -0.6, 0.03 + b * 0.4], [0, -0.8, b * 2]], [0.125, 0.078, 0.052, 0.05], coat, 10); k.cyl(0.055, 0.072, 0.12, dark, [0, -0.83, b * 2.1], [b * 5, 0, 0]); }); m.position.set(x, 0.92, z); this.add(m); return m; }) : [];
    this.neck = make((k) => k.horn([[0, -0.05, 0], [0, 0.35, 0.03], [0, 0.7, 0.05], [0, 1, 0]], [0.23, 0.185, 0.145, 0.13], coat, 14)); this.add(this.neck);
    this.collar = make((k) => k.ring(0.2, 0.034, '#c9343f', [0, 0, 0], [Math.PI / 2, 0, 0])); this.neck.add(this.collar); this.collar.position.set(0, 0.42, 0.03);
    const bell = make((k) => k.ball(0.062, '#ffc33f', [0, 0, 0]), MAT.shiny); bell.position.set(0, 0.33, 0.235); this.neck.add(bell);
    this.head = new THREE.Group(); this.add(this.head);
    this.head.add(make((k) => {
      k.ball(0.2, coat, [0, 0, 0], [0.92, 0.94, 1.12], undefined, 1, 20); k.ball(0.145, pale, [0, -0.035, 0.23], [0.92, 0.82, 1.2]);
      for (const s of [-1, 1]) {
        k.ball(0.12, coat, [s * 0.25, 0.09, -0.07], [1.25, 0.6, 0.45], [0, 0, s * 0.45]); k.ball(0.08, '#d99a80', [s * 0.26, 0.09, -0.035], [1.2, 0.5, 0.3], [0, 0, s * 0.45]);
        const A = '#d3ae7e'; k.horn([[s * 0.08, 0.14, -0.04], [s * 0.17, 0.34, -0.12], [s * 0.3, 0.5, -0.12], [s * 0.3, 0.72, -0.03]], [0.036, 0.033, 0.028, 0.013], A, 8);
        k.horn([[s * 0.16, 0.32, -0.12], [s * 0.15, 0.44, 0.02], [s * 0.18, 0.54, 0.08]], [0.027, 0.022, 0.01], A, 7); k.horn([[s * 0.28, 0.47, -0.12], [s * 0.42, 0.54, -0.12], [s * 0.48, 0.68, -0.08]], [0.025, 0.021, 0.01], A, 7);
      }
      if (!red) k.ball(0.055, '#241512', [0, 0.005, 0.4], [1.1, 0.85, 0.8]);
    }));
    this.jaw = make((k) => k.ball(0.1, '#cfa67a', [0, 0, 0.1], [0.9, 0.55, 1.35])); this.jaw.position.set(0, -0.1, 0.11); this.head.add(this.jaw);
    this.eyes = make((k) => { for (const s of [-1, 1]) k.ball(0.037, '#1a0f0d', [s * 0.135, 0.055, 0.14], [0.7, 1.15, 0.9]); }, MAT.shiny, false); this.head.add(this.eyes);
    if (red) { this.nose = make((k) => k.ball(0.078, '#ff2b20', [0, 0, 0]), new THREE.MeshStandardMaterial({ color: '#ff2b20', emissive: '#ff1a10', emissiveIntensity: 2, roughness: 0.3 }), false); this.nose.position.set(0, 0.01, 0.41); this.head.add(this.nose); }
    this.mouth = new THREE.Group(); this.mouth.position.set(0.03, -0.09, 0.34); this.head.add(this.mouth); this.pose({}, 0);
  }
  /** Legs of a flying reindeer; `g` is the stride phase. */
  gallop(g) { this.legs.forEach((m, i) => { m.rotation.x = (i < 2 ? -0.35 : 0.3) + Math.sin(g + (i < 2 ? 0 : 2.6) + (i % 2) * 0.45) * 0.62; }); }
  /** down: 0 is head up, 1 is in the trough. */
  pose({ down = 0, chew = 0, look = 0, happy = 0 }, t) {
    const q = this.seed * 9, hx = Math.sin(t * 0.5 + q) * 0.04 + look * 0.25, hy = lerp(1.72, 0.92, down) + Math.sin(t * 1.4 + q) * 0.015, hz = lerp(0.8, 1.12, down);
    this.head.position.set(hx, hy, hz); this.head.rotation.set(lerp(0.12, 0.75, down) - happy * 0.18, look + Math.sin(t * 0.43 + q) * 0.12 * (1 - down), happy * Math.sin(t * 1.3) * 0.08);
    this.neck.position.set(0, 1.1, 0.42); _d.set(hx, hy - 1.13, hz - 0.5); const len = _d.length(); this.neck.quaternion.setFromUnitVectors(Y, _d.divideScalar(len)); this.neck.scale.set(1, len, 1); this.collar.scale.set(1, 1 / len, 1);
    this.jaw.rotation.x = chew * 0.22; this.eyes.scale.y = happy > 0.5 || (t * 0.23 + this.seed) % 1 < 0.03 ? 0.18 : 1;
  }
}

export class Snowman extends THREE.Group {
  constructor({ scarf = '#c8374a', hat = '#232844', skates = false } = {}) {
    super(); const w = '#edf3ff';
    if (skates) this.add(make((k) => { for (const s of [-1, 1]) { k.box(0.17, 0.12, 0.34, '#7b4a32', [s * 0.18, 0.12, 0.04]); k.box(0.02, 0.06, 0.42, '#dfe9ff', [s * 0.18, 0.03, 0.05], [0, 0, 0], 0.008); } }));
    this.bodyG = new THREE.Group(); this.add(this.bodyG);
    this.bodyG.add(make((k) => {
      k.ball(0.42, w, [0, 0.43, 0], [1, 0.95, 1], undefined, 1, 28); k.ball(0.31, w, [0, 0.98, 0], [1, 0.95, 1], undefined, 1, 24); k.ball(0.24, w, [0, 1.42, 0], undefined, undefined, 1, 24);
      for (const y of [0.85, 0.98, 1.11]) k.ball(0.034, '#23212f', [0, y, 0.29 - Math.abs(y - 0.98) * 0.1]);
      k.ring(0.2, 0.066, scarf, [0, 1.225, 0], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) k.ball(0.031, '#1b1a28', [s * 0.085, 1.48, 0.215]);
      k.add(new THREE.ConeGeometry(0.045, 0.34, 12).rotateX(Math.PI / 2), '#ff8427', [0, 1.42, 0.37]); for (let i = -2; i <= 2; i++) k.ball(0.017, '#1b1a28', [i * 0.042, 1.325 + i * i * 0.009, 0.215], undefined, undefined, 1, 8);
      k.cyl(0.18, 0.19, 0.3, hat, [0, 1.79, -0.02], [-0.1, 0, 0.08]); k.cyl(0.3, 0.3, 0.035, hat, [0, 1.63, 0], [-0.1, 0, 0.08], 24); k.cyl(0.194, 0.196, 0.07, scarf, [0, 1.685, -0.005], [-0.1, 0, 0.08]);
    }));
    this.arms = [-1, 1].map((s) => { const a = make((k) => { k.horn([[0, 0, 0], [s * 0.25, 0.06, 0.02], [s * 0.46, 0.2, 0.04]], [0.028, 0.022, 0.014], '#4b2f22', 6); k.rod([s * 0.34, 0.11, 0.03], [s * 0.5, 0.09, 0.06], 0.014, '#4b2f22'); k.rod([s * 0.4, 0.15, 0.03], [s * 0.41, 0.3, 0.02], 0.013, '#4b2f22'); }); a.position.set(s * 0.27, 1.03, 0); this.bodyG.add(a); return a; });
    this.tail = new Cloth(0.85, 0.15, scarf); this.tail.position.set(-0.13, 1.2, -0.13); this.tail.rotation.y = -0.6; this.bodyG.add(this.tail);
  }
  pose({ wave = 0, lean = 0, side = 0, wind = 1 }, t) { this.arms[0].rotation.z = -wave * 0.4; this.arms[1].rotation.z = wave * 0.9; this.bodyG.rotation.set(lean, 0, side); this.tail.wave(t * wind, 0.11); }
}
