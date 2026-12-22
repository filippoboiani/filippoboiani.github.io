// Modelling kit. Every object in the village is assembled here from rounded primitives, in code.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
/** Eased 0 to 1 progress of `v` from a to b. Works in both directions. */
export const span = (v, a, b) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const hop = (v) => Math.abs(Math.sin(v));
const V = (p) => new THREE.Vector3(...p);
/** Small random lightness change, so planks, bricks and shingles do not look stamped. */
export const vary = (hex, seed, amt = 0.08) => new THREE.Color(hex).offsetHSL(0, 0, (hash(seed) - 0.5) * amt);

// Skip lamps that do not reach a pixel. The picture is the same, and it saves about a fifth of the frame time.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(/(getPointLightInfo[\s\S]*?)RE_Direct\(/, '$1if ( directLight.visible ) RE_Direct(');
export const MAT = {
  solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }),
  shiny: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.35 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }),
};

/* ---------- Surface detail ---------- */
// Wood grain, cloth and snow texture come from noise on the model's own coordinates, so moving things keep their pattern.
MAT.solid.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO, vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vOn=normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vO, vOn; float gGrain, gNear, gSnow;
    float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
    float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    { float d=length(vViewPosition); gNear=smoothstep(26.,7.,d); vec3 c=diffuseColor.rgb;
      gSnow=smoothstep(.62,.8,min(c.r,min(c.g,c.b)))*step(c.r,c.b); float wood=smoothstep(1.7,2.6,c.r/max(c.b,.004))*smoothstep(.62,.4,c.r)*smoothstep(1.2,1.6,c.g/max(c.b,.004));
      vec3 q=abs(vOn.y)>.7?vO*vec3(1.7,17.,17.):vO*vec3(17.,1.7,17.);
      float broad=n3(vO*2.3); gGrain=.5; if(gNear>0.) gGrain=gSnow>.5?n3(vO*11.):wood>.5?n3(q):n3(vO*34.); // far away, the fine grain is invisible
      diffuseColor.rgb*=1.+(broad-.5)*mix(.3,.1,gSnow)+(gGrain-.5)*mix(.16,.6,wood)*(1.-gSnow)*gNear; }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    if(gNear>0.){ vec3 dx=dFdx(vViewPosition), dy=dFdy(vViewPosition); float h=gGrain*mix(.006,.03,gSnow)*gNear, hx=dFdx(h), hy=dFdy(h); vec3 r1=cross(dy,normal), r2=cross(normal,dx); float det=dot(dx,r1); normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)); }`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.5); totalEmissiveRadiance+=vec3(.12,.17,.38)*rim*(.25+gSnow*.35);
      float g=h3(floor(vO*30.)); totalEmissiveRadiance+=vec3(.8,.88,1.)*gSnow*gNear*step(.985,g)*pow(.5+.5*sin(g*900.+dot(normalize(vViewPosition),vec3(80.,60.,70.))),14.); }`);
};

/* ---------- Primitive geometry, cached ---------- */
const cache = new Map();
function prim(id, make) {
  if (!cache.has(id)) {
    let g = make(); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    g.clearGroups(); g = g.index ? g : mergeVertices(g, 1e-4); cache.set(id, g);
  }
  return cache.get(id);
}
/** Tube with a changing radius along a smooth path: hats, antlers, necks, tails, canes. */
export function hornGeometry(pts, radii, seg = 10, steps = pts.length * 4) {
  const curve = new THREE.CatmullRomCurve3(pts.map(V)), pos = [], nor = [], idx = [];
  const side = new THREE.Vector3(), up = new THREE.Vector3(), tan = new THREE.Vector3(), prev = new THREE.Vector3(1, 0, 0.01), p = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const k = i / steps, f = k * (radii.length - 1), a = Math.min(radii.length - 2, Math.floor(f)), r = lerp(radii[a], radii[a + 1], f - a);
    curve.getPoint(k, p); curve.getTangent(k, tan);
    up.crossVectors(tan, prev).normalize(); side.crossVectors(up, tan).normalize(); prev.copy(side);
    for (let j = 0; j < seg; j++) { const q = (j / seg) * TAU, x = Math.cos(q), y = Math.sin(q), n = side.clone().multiplyScalar(x).addScaledVector(up, y); nor.push(n.x, n.y, n.z); pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); }
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + ((j + 1) % seg); idx.push(a, b, a + seg, b, b + seg, a + seg); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}

/** Collects coloured primitives, then merges them into one mesh per kit. */
export class Kit {
  parts = []; base = new THREE.Matrix4();
  /** `coarse` kits use square boxes and simpler balls. They are for things that are always far away. */
  constructor(coarse = false) { this.coarse = coarse; }
  /** Runs `fn` with everything it adds placed at this position, turn and scale. */
  at([x, y, z], ry, s, fn) {
    const old = this.base;
    this.base = old.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)));
    fn(this); this.base = old; return this;
  }
  world(p) { return V(p).applyMatrix4(this.base); }
  add(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], boost = 1) {
    const m = new THREE.Matrix4().compose(V(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : V(s));
    this.parts.push({ geo, m: this.base.clone().multiply(m), c: new THREE.Color(color).multiplyScalar(boost) });
    return this;
  }
  box(w, h, d, color, p, r, round = 0.04, boost) { if (this.coarse) return this.add(prim(`B${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), color, p, r, 1, boost); const q = Math.min(round, w / 2.01, h / 2.01, d / 2.01); return this.add(prim(`b${w},${h},${d},${q}`, () => new RoundedBoxGeometry(w, h, d, 1, q)), color, p, r, 1, boost); }
  ball(rad, color, p, s, r, boost, seg = 16) { if (this.coarse) seg = Math.min(seg, 8); return this.add(prim(`s${seg}`, () => new THREE.SphereGeometry(1, seg, Math.ceil(seg * 0.7))), color, p, r, (s || [1, 1, 1]).map((v) => v * rad), boost); }
  cyl(rt, rb, h, color, p, r, seg = 16, boost) { return this.add(prim(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), color, p, r, 1, boost); }
  pill(rad, len, color, p, r) { return this.add(prim(`p${rad},${len}`, () => new THREE.CapsuleGeometry(rad, len, 4, 10)), color, p, r); }
  ring(R, tube, color, p, r, s, arc = TAU) { return this.add(prim(`t${R},${tube},${arc}`, () => new THREE.TorusGeometry(R, tube, 8, 24, arc)), color, p, r, s); }
  lathe(prof, color, p, s, seg = 20) { return this.add(prim(`l${prof}`, () => new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), seg)), color, p, [0, 0, 0], s); }
  horn(pts, radii, color, seg, steps) { return this.add(hornGeometry(pts, radii, seg, steps), color); }
  /** Flat outline in x and y, pushed out along z. */
  plate(outline, depth, color, p, r, bevel = 0.02) {
    return this.add(prim(`e${outline},${depth},${bevel}`, () => new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 })), color, p, r);
  }
  /** Straight stick from a to b. */
  rod(a, b, r, color, r2 = r, seg = 8, boost) {
    const s = V(a), d = V(b).sub(s), len = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(len));
    this.parts.push({ geo: prim(`r${seg},${(r2 / r).toFixed(3)}`, () => new THREE.CylinderGeometry(r2 / r, 1, 1, seg).translate(0, 0.5, 0)), m: this.base.clone().multiply(new THREE.Matrix4().compose(s, q, new THREE.Vector3(r, len, r))), c: new THREE.Color(color).multiplyScalar(boost || 1) });
    return this;
  }
  /** Lumpy snow lying along the line a to b. */
  drift(a, b, r = 0.16, seed = 1, flat = 0.7) {
    const p = V(a), q = V(b), n = Math.max(2, Math.ceil(p.distanceTo(q) / (r * 1.15)));
    for (let i = 0; i <= n; i++) { const k = r * (0.8 + hash(seed + i) * 0.55), v = p.clone().lerp(q, i / n); this.ball(k, '#eef4ff', [v.x, v.y, v.z], [1.15, flat, 1.15], undefined, 1, 10); }
    return this;
  }
  geometry() {
    let nv = 0, ni = 0; for (const { geo } of this.parts) { nv += geo.attributes.position.count; ni += geo.index.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new Uint32Array(ni), v = new THREE.Vector3(), nm = new THREE.Matrix3();
    let o = 0, io = 0;
    for (const { geo, m, c } of this.parts) {
      const P = geo.attributes.position, N = geo.attributes.normal; nm.getNormalMatrix(m);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m).toArray(pos, (o + i) * 3); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(nor, (o + i) * 3); c.toArray(col, (o + i) * 3); }
      for (let i = 0; i < geo.index.count; i++) idx[io + i] = geo.index.getX(i) + o;
      o += P.count; io += geo.index.count;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    return g;
  }
  mesh(mat = MAT.solid, shadow = true) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = m.receiveShadow = shadow && mat !== MAT.glow; return m; }
}
/** One-off mesh: make((kit) => ...) */
export const make = (fn, mat, shadow) => { const k = new Kit(); fn(k); return k.mesh(mat, shadow); };

/* ---------- Soft dots: smoke, steam, sparks, light halos ---------- */
export const pixelScale = { value: 1000 }; // set each frame: pixels per world unit at distance 1
export class Puffs {
  constructor(max, additive) {
    this.max = max; this.n = 0;
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 4); this.size = new Float32Array(max);
    const g = (this.g = new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uScale: pixelScale }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: 'attribute vec4 aCol; attribute float aSize; uniform float uScale; varying vec4 vC; void main(){ vC=aCol; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(aSize*uScale/max(.1,-m.z),900.); }',
      fragmentShader: 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-d),1.8); gl_FragColor=vec4(vC.rgb,vC.a*a); }',
    }));
    this.points.frustumCulled = false;
  }
  add(x, y, z, size, color, a) {
    if (this.n >= this.max || a <= 0.002) return; const i = this.n++;
    this.pos.set([x, y, z], i * 3); this.col.set([color.r, color.g, color.b, a], i * 4); this.size[i] = size;
  }
  flush() { this.g.setDrawRange(0, this.n); for (const k of ['position', 'aCol', 'aSize']) this.g.attributes[k].needsUpdate = true; this.n = 0; }
}
export const fx = { mist: new Puffs(900, false), light: new Puffs(2600, true) };
const tints = new Map();
export const tint = (hex, k = 1) => { const id = hex + k; if (!tints.has(id)) tints.set(id, new THREE.Color(hex).multiplyScalar(k)); return tints.get(id); };
/** Rising column of puffs, computed from time alone. */
export function plume(p, t, { n = 9, h = 3, r0 = 0.3, r1 = 1.5, wind = 0.8, rate = 0.12, a = 0.4, color = '#aebbe0' } = {}) {
  const c = tint(color);
  for (let i = 0; i < n; i++) { const k = (t * rate + i / n + hash(i + p.x) * 0.05) % 1; fx.mist.add(p.x + wind * k * k + Math.sin(t * 0.8 + i * 2 + k * 5) * 0.12 * h * 0.3 * k, p.y + h * k, p.z + Math.cos(i * 3 + k * 4) * 0.1 * k, lerp(r0, r1, k), c, a * Math.min(1, k * 7) * (1 - k)); }
}
export const halo = (p, size, hex, a) => fx.light.add(p.x, p.y, p.z, size, tint(hex), a);

/* ---------- Fairy lights: one instanced mesh for the whole village ---------- */
const HUES = ['#ff1f14', '#ff9a1c', '#16d64e', '#1f7dff', '#ff3fa8'].map((h) => new THREE.Color(h));
export class Bulbs {
  list = [];
  dot(v, hue = this.list.length, size = 0.065) { this.list.push({ v, hue, size }); }
  /** Hangs a sagging string between two local points of `kit`. */
  string(kit, a, b, sag, n, size) {
    let last = a;
    for (let i = 0; i <= n; i++) { const k = i / n, p = [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - 4 * sag * k * (1 - k), lerp(a[2], b[2], k)]; if (i) kit.rod(last, p, 0.012, '#1c2a2a', 0.012, 5); last = p; this.dot(kit.world([p[0], p[1] - 0.06, p[2]]), i, size); }
  }
  build() {
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ fog: false }), this.list.length);
    const m = new THREE.Matrix4(); this.list.forEach((b, i) => { m.makeScale(b.size, b.size * 1.25, b.size).setPosition(b.v); this.mesh.setMatrixAt(i, m); this.mesh.setColorAt(i, HUES[0]); });
    this.mesh.frustumCulled = false; this.c = new THREE.Color(); return this.mesh;
  }
  update(t) { this.list.forEach((b, i) => this.mesh.setColorAt(i, this.c.copy(HUES[b.hue % 5]).multiplyScalar(0.9 + 1.7 * (0.5 + 0.5 * Math.sin(t * 1.6 + b.hue * 2.4 + i * 0.7))))); this.mesh.instanceColor.needsUpdate = true; }
}

/** Painted board with lettering. */
export function sign(text, w, h, bg = '#7a2430', size = 0.5) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round((1024 * h) / w); const c = cv.getContext('2d');
  c.fillStyle = '#e8b55a'; c.beginPath(); c.roundRect(0, 0, cv.width, cv.height, cv.height * 0.22); c.fill();
  c.fillStyle = bg; c.beginPath(); c.roundRect(16, 16, cv.width - 32, cv.height - 32, cv.height * 0.16); c.fill();
  c.font = `600 ${cv.height * size}px "Iowan Old Style", Palatino, "Palatino Linotype", Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffedc8'; c.fillText(text, 512, cv.height * 0.53, 940);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.5, roughness: 0.7, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.06 })); return m;
}
/** Cloth strip that ripples. Update it with wave(t). */
export class Cloth extends THREE.Mesh {
  constructor(len, w, color, seg = 9) {
    const g = new THREE.PlaneGeometry(len, w, seg, 1); g.translate(-len / 2, 0, 0);
    super(g, new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide })); this.rest = g.attributes.position.array.slice(); this.len = len; this.castShadow = true;
  }
  wave(t, amp = 0.09) {
    const p = this.geometry.attributes.position, r = this.rest;
    for (let i = 0; i < p.count; i++) { const k = -r[i * 3] / this.len; p.setXYZ(i, r[i * 3], r[i * 3 + 1] + Math.sin(t * 5 - k * 5) * amp * k - k * k * 0.1, Math.sin(t * 4.1 - k * 6 + 1) * amp * 1.3 * k); }
    p.needsUpdate = true; this.geometry.computeVertexNormals();
  }
}
