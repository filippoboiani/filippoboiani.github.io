// The landscape: ground, sky, mountains, pines, cottages, the great tree, the runway and falling snow.
import * as THREE from 'three';
import { Kit, make, MAT, TAU, clamp, lerp, span, hash, plume, halo, fx, tint, pixelScale, vary, sign } from './kit.js';
import { Person } from './people.js';

/** Where each place stands. `ry` turns its open side towards the middle of the village. */
export const PLACE = {
  tree: { x: 0, y: 3.6, z: -5 },
  workshop: { x: -16.5, y: 3.6, z: -5.5, ry: 0.32 },
  bakery: { x: 16.5, y: 3.6, z: -5.5, ry: -0.32 },
  stables: { x: -15.5, y: 0, z: 9.5, ry: 0.42 },
  home: { x: 20.6, y: 0, z: 9.2, ry: -0.42 },
  fair: { x: -34, y: 0.6, z: 13 },
  station: { x: 42, y: 13.95, z: -37.8 },
  palace: { x: -32, y: 15, z: -58 },
  rink: { x: 4.5, y: 0, z: 10.5, rx: 7.6, rz: 5 },
};
export const RUNWAY = { a: [4.6, -12.5], b: [10.5, -27], y0: 6.6, y1: 10.2 };
const PADS = [[-16.5, -8, 8.5, 3.6], [16.5, -8, 8.5, 3.6], [-15.5, 7, 8, 0], [4.5, 10.5, 9.5, 0], [0, -5, 6, 3.6], [20.6, 7, 7, 0], [-34, 13, 10, 0.6, 7], [42, -37, 9, 13.3, 9], [-32, -61, 12, 15, 9]];

const wave2 = (x, z) => Math.sin(x * 0.21 + z * 0.13) * 0.5 + Math.sin(x * 0.09 - z * 0.24 + 2) * 0.5;
/** Ground height at any point. Everything that stands on the snow uses this. */
export function ground(x, z) {
  const zz = z + Math.sin(x * 0.16) * 1.3;
  let h = 3.6 * span(zz, 3.4, -2.6) + 3 * span(zz, -10, -19) + wave2(x, z) * 0.28;
  h += span(Math.abs(x), 27, 62) * 5 + span(z, -26, -60) * (5 + wave2(x * 0.7, z * 0.7) * 3) - span(z, 21, 46) * 3;
  for (const [px, pz, r, y, soft = 3] of PADS) h = lerp(h, y, span(Math.hypot(x - px, z - pz), r + soft, r));
  const { a, b, y0, y1 } = RUNWAY, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), u = ((x - a[0]) * dx + (z - a[1]) * dz) / L, d = Math.abs((x - a[0]) * -dz + (z - a[1]) * dx) / L;
  return lerp(h, lerp(y0, y1, clamp(u / L) ** 1.6), span(d, 4.2, 1.9) * span(u, -5, 0) * span(u, L + 1.2, L));
}

export function terrain() {
  const g = new THREE.PlaneGeometry(190, 150, 300, 240).rotateX(-Math.PI / 2).translate(0, 0, -22), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); p.setY(i, ground(x, z));
    c.set('#e9f0ff').toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  const light = groundLight();
  mat.onBeforeCompile = (s) => { // baked light and paths, soft drifts, and tiny glints that change as the camera moves
    s.uniforms.uL = { value: light };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform sampler2D uL; vec3 gL; float gH; float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
        float n21(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h31(vec3(i,1.)),h31(vec3(i+vec2(1,0),1.)),f.x),mix(h31(vec3(i+vec2(0,1),1.)),h31(vec3(i+1.,1.)),f.x),f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 uv=(vW.xz-vec2(${AREA.x},${AREA.z}))/${AREA.s}.; gL=texture2D(uL,vec2(uv.x,1.-uv.y)).rgb*step(0.,min(uv.x,uv.y))*step(max(uv.x,uv.y),1.); float near=smoothstep(34.,10.,distance(cameraPosition,vW));
          vec2 g=vW.xz*2.6, i=floor(g), f=fract(g); float d1=9., d2=9., id=0.; if(gL.b>.02&&near>0.) for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 o=vec2(x,y), r=o+.5+.36*(vec2(h31(vec3(i+o,3.)),h31(vec3(i+o,5.)))*2.-1.)-f; float d=dot(r,r); if(d<d1){d2=d1;d1=d;id=h31(vec3(i+o,8.));}else if(d<d2)d2=d; }
          float stone=smoothstep(.08,.26,sqrt(d2)-sqrt(d1))*step(.02,gL.b)*near*smoothstep(.3,.62,gL.b*(.62+.6*n21(vW.xz*1.1)));
          float drift=n21(vW.xz*vec2(.9,2.2)+n21(vW.xz*.5)*2.); gH=drift*.05+n21(vW.xz*9.)*.012*near+stone*.05;
          diffuseColor.rgb*=.93+.12*drift; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.64,.86),gL.b*.55); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.24,.25,.38),vec3(.4,.4,.52),id),stone*.75); diffuseColor.rgb*=1.-gL.g*.72; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 dx=dFdx(vViewPosition), dy=dFdy(vViewPosition); float hx=dFdx(gH), hy=dFdy(gH); vec3 r1=cross(dy,normal), r2=cross(normal,dx); float det=dot(dx,r1); normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(1.,.47,.16)*diffuseColor.rgb*gL.r*gL.r*1.25;
        { vec3 v=normalize(cameraPosition-vW); vec3 cell=floor(vW*vec3(16.,1.,16.)); float n=h31(vec3(cell.x,7.,cell.z)); vec2 f=fract(vW.xz*16.)-.5;
          float tw=pow(.5+.5*sin(n*400.+dot(v,vec3(90.,60.,70.))),18.); totalEmissiveRadiance+=vec3(.75,.85,1.)*step(.955,n)*tw*smoothstep(.35,.05,length(f))*1.6*smoothstep(40.,12.,distance(cameraPosition,vW)); }`);
  };
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; m.renderOrder = 8; return m;
}
/** Square of ground that has baked light: x and z of its corner, and its side in metres. */
const AREA = { x: -56, z: -58, s: 112 };
/** Paints red = warm light on the snow, green = contact shade, blue = trodden path. */
function groundLight() {
  const cv = document.createElement('canvas'), N = (cv.width = cv.height = 2048), c = cv.getContext('2d'), m = N / AREA.s; c.fillStyle = '#000'; c.fillRect(0, 0, N, N); c.globalCompositeOperation = 'lighter'; c.setTransform(m, 0, 0, m, -AREA.x * m, -AREA.z * m);
  const pool = (x, z, r, a, hue = 0, squash = 1, ry = 0) => { c.save(); c.translate(x, z); c.rotate(-ry); c.scale(1, squash); const g = c.createRadialGradient(0, 0, 0, 0, 0, r), q = (k) => `rgba(${hue === 0 ? 255 : 0},${hue === 1 ? 255 : 0},0,${k * a})`; g.addColorStop(0, q(1)); g.addColorStop(0.35, q(0.62)); g.addColorStop(0.7, q(0.16)); g.addColorStop(1, q(0)); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); };
  const block = (x, z, ry, w, d, a = 0.8) => { c.save(); c.translate(x, z); c.rotate(-ry); c.fillStyle = `rgba(0,255,0,${a})`; c.shadowColor = `rgba(0,255,0,${a})`; c.shadowBlur = 1.1 * m; c.fillRect(-w / 2, -d / 2, w, d); c.restore(); };
  c.lineCap = c.lineJoin = 'round'; c.shadowColor = '#00f'; for (const [ax, az, bx, bz] of PATHS) { c.shadowBlur = 0.6 * m; c.lineWidth = 1.15; c.strokeStyle = 'rgba(0,0,255,0.6)'; c.beginPath(); c.moveTo(ax, az); c.quadraticCurveTo((ax + bx) / 2 + (hash(ax + bz) - 0.5) * 1.4, (az + bz) / 2 + (hash(az + bx) - 0.5) * 1.4, bx, bz); c.stroke(); } c.shadowBlur = 0;
  // Footprints wander away from the paths
  c.fillStyle = 'rgba(0,150,90,0.75)'; for (let k = 0; k < 46; k++) { let x = (hash(k) - 0.5) * 50, z = lerp(-24, 24, hash(k + 80)), a = hash(k + 160) * TAU; for (let i = 0; i < 34; i++) { a += (hash(k * 40 + i) - 0.5) * 0.3; x += Math.sin(a) * 0.42; z += Math.cos(a) * 0.42; const s = i % 2 ? 0.12 : -0.12; c.beginPath(); c.ellipse(x + Math.cos(a) * s, z - Math.sin(a) * s, 0.075, 0.15, -a, 0, TAU); c.fill(); } }
  for (const [x, z, ry, s] of HOMES) { block(x, z, ry, 3.9 * s, 3.9 * s); pool(x + Math.sin(ry) * 3.4 * s, z + Math.cos(ry) * 3.4 * s, 4.4 * s, 0.75, 0, 0.8, ry); for (const q of [-1, 1]) pool(x + Math.cos(ry) * 2.9 * q * s, z - Math.sin(ry) * 2.9 * q * s, 2.5 * s, 0.5); }
  for (const [x, z] of pineSpots) pool(x, z, 1.9, 0.75, 1);
  for (const [p, w, d, r] of [[PLACE.workshop, 12.6, 6.6, 7.5], [PLACE.bakery, 12.4, 5.6, 7], [PLACE.stables, 12.4, 5.8, 7.5], [PLACE.home, 9.8, 5.2, 6.5]]) { const s = Math.sin(p.ry), k = Math.cos(p.ry); block(p.x - s * d / 2, p.z - k * d / 2, p.ry, w, d); for (const o of [-0.3, 0, 0.3]) pool(p.x + s * 1.6 + k * w * o, p.z + k * 1.6 - s * w * o, r * 0.72, 0.6, 0, 0.8, p.ry); }
  for (const [x, z] of LAMP_SPOTS) { pool(x, z, 4.2, 0.95); pool(x, z, 0.5, 0.6, 1); }
  pool(PLACE.tree.x, PLACE.tree.z, 9.5, 0.95); pool(PLACE.tree.x, PLACE.tree.z, 4.6, 0.9, 1); pool(PLACE.fair.x, PLACE.fair.z, 9.5, 0.95); pool(PLACE.fair.x, PLACE.fair.z, 4.4, 0.8, 1); pool(PLACE.station.x, PLACE.station.z + 3, 10, 0.5);
  const map = new THREE.CanvasTexture(cv); map.anisotropy = 8; return map;
}
/** Street lamps: beside the main places, then along the hill streets. */
export const LAMP_SPOTS = [[-9.2, 2.2], [-6.2, -0.6], [6.4, -0.4], [9.6, 1.6], [-9, 11.8], [14.2, 9.6], [14.4, 13.6], [-20.5, -13.2], [-4.6, -14.6], [-17, -19.8], [16.8, -15.2], [23.5, -17.6], [0.6, -21.4], [30.5, -1.5], [-28.5, -3], [-28.2, 17.2], [-39.8, 16.2]];
const PATHS = [[-13.5, 0, -7, 2.4], [-7, 2.4, -2, 1], [-2, 1, 0, -1], [13.5, 0, 8, -1.5], [8, -1.5, 0, -1], [-7, 2.4, -12, 8], [-12, 8, -14.5, 13.5], [-7, 2.4, -4.5, 7.5], [14.5, 9, 21, 9.5], [21, 9.5, 13.5, 0], [0, -1, 4.6, -11], [-7, 2.4, -6.4, 11], [-10, -4, -8, -14.5], [-8, -14.5, -25, -12.5], [-25, -12.5, -30, 0], [-8, -14.5, 0.5, -14.6], [11, -13, 15, -15], [15, -15, 28, -14.5], [28, -14.5, 30, -1], [-14, -21, -4, -21.5], [-14, -21, -12.6, -27], [14.5, 9, 17.5, 11.5], [-14.5, 13.5, -24, 15], [-24, 15, -34, 17.5], [-34, 17.5, -40, 12], [-24, 15, -29.5, 8], [-6.4, 11, -8, 18]];

/* ---------- Sky ---------- */
const MOON = new THREE.Vector3(0.5, 0.31, -1).normalize();
export function sky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: { value: 0 }, uMoon: { value: MOON } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform float uT; uniform vec3 uMoon;
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec3 d=normalize(vD); float e=d.y, u=atan(d.x,-d.z);
        vec3 c=mix(vec3(.30,.18,.36),vec3(.085,.10,.34),smoothstep(-.02,.16,e)); c=mix(c,vec3(.016,.028,.125),smoothstep(.1,.5,e)); c=mix(c,vec3(.004,.008,.045),smoothstep(.45,1.,e));
        for(int k=0;k<2;k++){ vec2 g=vec2(u,e)*(k==0?70.:120.); vec2 i=floor(g); float r=h(i+float(k)*17.); vec2 o=vec2(h(i+3.),h(i+9.))*.6+.2;
          float s=smoothstep(.13,.0,length(fract(g)-o))*step(.86,r)*(.45+.55*sin(uT*(1.+r*2.)+r*90.)); c+=vec3(.75,.85,1.)*s*smoothstep(.03,.25,e)*(k==0?1.5:.7); }
        for(int k=0;k<3;k++){ float f=float(k); float w=u*2.2+f*1.9; float base=.1+f*.04+.05*sin(w*1.7+uT*.06+f)+.028*sin(w*3.9-uT*.085);
          float y=e-base; float ray=.18+1.0*pow(n(vec2(u*34.+f*9.+sin(uT*.05)*2.,uT*.2+f)),1.5); float ray2=.6+.4*n(vec2(u*9.-uT*.05,f*7.));
          float a=smoothstep(-.05,.05,y)*exp(-max(y,0.)*(12.-2.5*f))*ray*ray2; float seg=smoothstep(.25,.75,n(vec2(u*1.5+uT*.02+f*4.,f*3.+uT*.015)));
          vec3 col=mix(vec3(.04,.9,.42),mix(vec3(.12,.55,.95),vec3(.62,.22,.95),f*.5),clamp(y*4.5+f*.22,0.,1.)); c+=col*a*(.03+1.35*seg)*(f<.5?.85:.5); }
        float m=dot(d,uMoon); float disc=smoothstep(.99885,.99905,m); vec2 q=(d-uMoon*m).xy*26.; float cr=.86+.14*smoothstep(.35,.65,n(q*2.6+4.));
        c+=vec3(.35,.42,.75)*pow(max(m,0.),260.)*.55+vec3(.2,.25,.5)*pow(max(m,0.),18.)*.22; c=mix(c,vec3(1.35,1.28,1.1)*cr,disc);
        c+=(h(gl_FragCoord.xy*.37)-.5)*.006; gl_FragColor=vec4(c,1.); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat); m.frustumCulled = false; m.renderOrder = 9; return m; // drawn after solid things, so hidden sky costs nothing
}
export const moonDirection = MOON;

const ridge = (x, z) => { let v = 0, a = 0.5, f = 1; for (let i = 0; i < 6; i++) { const X = x * f + i * 17.3, Z = z * f + i * 9.1, ix = Math.floor(X), iz = Math.floor(Z), u = span(X - ix, 0, 1), w = span(Z - iz, 0, 1), h = (p, q) => hash(p * 1.37 + q * 57.31), n = lerp(lerp(h(ix, iz), h(ix + 1, iz), u), lerp(h(ix, iz + 1), h(ix + 1, iz + 1), u), w); v += a * (1 - Math.abs(2 * n - 1)) ** 1.6; a *= 0.5; f *= 2.03; } return v; };
/** One long range with ridges and gullies. Snow stays on gentle, high faces, and rock shows on steep ones. */
export function mountains() {
  const W = 420, D = 90, nx = 420, nz = 90, g = new THREE.PlaneGeometry(W, D, nx, nz).rotateX(-Math.PI / 2).translate(0, 0, -128), p = g.attributes.position, c = new THREE.Color(), rock = new THREE.Color('#3b4486'), low = new THREE.Color('#5a68b4'), snow = new THREE.Color('#d3defd'), col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), u = (z + 173) / D, peaks = 0.6 + 0.3 * Math.sin(x * 0.051 + 1.2) + 0.25 * Math.sin(x * 0.127 + 0.6); p.setY(i, 2 + span(u, 1, 0.55) * span(u, -0.1, 0.25) * (15 + 13 * peaks) * (0.3 + ridge(x * 0.062, z * 0.05) * 1.15)); }
  g.computeVertexNormals(); const N = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), s = span(N.getY(i) + (hash(i) - 0.5) * 0.1, 0.5, 0.74) * span(y, 7, 15); c.copy(rock).lerp(low, span(y, 16, 4)).lerp(snow, clamp(s + span(y, 27, 38) * 0.45)).toArray(col, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false, emissive: '#27336f', emissiveIntensity: 0.4 }));
}

/** Houses: x, z, turn, scale, wall, tiles, and 1 for a tall town house. */
export const HOMES = [[-7.2, -9.2, 0.35, 0.92, '#c98652', '#8c3b45'], [-31, -10, 0.6, 1.05, '#7ba39a', '#6e4668'], [28, 3.5, -0.7, 1, '#b85a68', '#46508c'], [27, -10, -0.5, 1.05, '#d0ad78', '#4d6b8c'], [-14, -24, 0.2, 1.1, '#b85a68', '#46508c'], [-2.5, -24, 0, 1, '#d0ad78', '#7a3b45'], [19, -23, -0.2, 1.1, '#7ba39a', '#6e4668'], [-30, 4, 0.8, 1, '#d0ad78', '#4d6b8c'], [29, -25, -0.4, 1.1, '#c98652', '#8c3b45'], [-29, -28, 0.4, 1.1, '#c98652', '#46508c'],
  // Hillside streets behind the tree
  [-22.5, -16, 0.3, 1, '#d0ad78', '#8c3b45', 1], [-10.6, -18.2, 0.15, 0.95, '#c98652', '#46508c', 1], [-5.9, -18.6, 0.05, 0.9, '#7ba39a', '#8c3b45'], [-0.6, -18.2, 0, 0.92, '#c0607a', '#6e4668', 1], [14.6, -18.6, -0.2, 0.98, '#d0ad78', '#8c3b45', 1], [20.6, -16.6, -0.25, 0.95, '#6f93b8', '#7a3b45'],
  [-20, -24.5, 0.3, 1.05, '#7ba39a', '#7a3b45', 1], [-8, -25.4, 0.1, 1, '#d8bd8c', '#8c3b45', 1], [2.6, -28.4, 0, 1, '#c98652', '#46508c', 1], [24.4, -23.6, -0.3, 1.05, '#b85a68', '#46508c', 1], [14.6, -27.6, -0.1, 1.05, '#d0ad78', '#6e4668'], [-24.6, -30, 0.3, 1, '#c0607a', '#4d6b8c', 1], [-3.4, -31.5, 0, 1.05, '#6f93b8', '#8c3b45', 1], [19.4, -30.6, -0.2, 1, '#c98652', '#7a3b45', 1], [8.4, -33.5, -0.05, 1.05, '#d8bd8c', '#46508c'],
  // Outer streets
  [-36, -17, 0.55, 1.05, '#c98652', '#46508c', 1], [-35.5, -4, 0.75, 1, '#b85a68', '#7a3b45', 1], [-38, -26, 0.5, 1.1, '#d0ad78', '#6e4668'], [33.5, -5, -0.7, 1.05, '#7ba39a', '#8c3b45', 1], [34.5, -15, -0.55, 1, '#d8bd8c', '#46508c', 1], [33.8, -23.6, -0.45, 1.05, '#c0607a', '#4d6b8c', 1], [31.5, -33, -0.4, 1, '#6f93b8', '#7a3b45'], [-33, -36, 0.4, 1, '#7ba39a', '#8c3b45', 1], [24.5, 16.5, -0.9, 1, '#6f93b8', '#8c3b45', 1]];
/** Pines stay out of these circles: x, z, radius. */
const CLEAR = [...HOMES.map(([x, z]) => [x, z, 3.6]), ...HOMES.map(([x, z, r]) => [x + Math.sin(r) * 4, z + Math.cos(r) * 4, 2.2]), [-13.5, -31, 7], [-12, -25, 4], [26, -33, 5], [-6.5, 8.5, 4], [12.6, 4.6, 2.3], [20.6, 6, 6.8], [18, 15, 5], [-34, 12, 10.5], [-33, 21, 9], [42, -38, 11], [-32, -62, 15.5], [-32, -46, 9], [42, -27, 8], [-14, -14.4, 3], [21, -14.6, 3], [-8.2, 17.6, 3.5]];

/* ---------- Pines ---------- */
function pineGeometry(seed) {
  const k = new Kit(); k.cyl(0.13, 0.19, 0.8, '#4a2f26', [0, 0.35, 0], [0, 0, 0], 8);
  for (let i = 0; i < 6; i++) {
    const y = 0.75 + i * 0.6, R = 1.32 - i * 0.2, n = 13 - i;
    k.add(new THREE.ConeGeometry(R * 0.72, 1.05, 12), vary('#1d5a4c', seed + i, 0.05), [0, y + 0.3, 0]);
    for (let j = 0; j < n; j++) { const a = (j / n) * TAU + i * 0.7 + hash(seed + j + i * 9) * 0.3, l = R * (0.88 + hash(seed + j * 3 + i) * 0.22), ca = Math.cos(a), sa = Math.sin(a);
      k.rod([ca * l * 0.12, y + 0.42, sa * l * 0.12], [ca * l, y - 0.08, sa * l], 0.2 - i * 0.013, vary('#21685a', seed + j + i * 7, 0.09), 0.035, 6);
      k.rod([ca * l * 0.2, y + 0.5, sa * l * 0.2], [ca * l * 0.97, y + 0.0, sa * l * 0.97], 0.16 - i * 0.012, '#eaf1ff', 0.045, 6); }
  }
  k.add(new THREE.ConeGeometry(0.2, 0.75, 8), '#eaf1ff', [0, 4.45, 0]); return k.geometry();
}
const pineSpots = (() => {
  const clear = (x, z) => CLEAR.every(([a, b, r]) => Math.hypot(x - a, z - b) > r), spots = [], free = (x, z) => !(Math.abs(x) < 28 && z > -15 && z < 60) && Math.hypot(x - 7.5, z + 20) > 6.5 && clear(x, z);
  for (let i = 0; i < 520 && spots.length < 230; i++) { const x = (hash(i) - 0.5) * 150, z = lerp(-68, 16, hash(i + 700)); if (free(x, z)) spots.push([x, z, 0.75 + hash(i + 50) * 0.75]); }
  for (const [x, z, s] of [[-26, -3, 1.2], [-25, 1, 0.9], [-8.6, -11, 1.1], [-7.2, -13.4, 1.3], [-10.2, -13, 1], [-25.5, 11, 1.15], [-27, 14, 1], [-9.4, 5.4, 0.8], [-8.2, 14.6, 0.7], [26, -4, 1.15], [27, 0, 1], [25.4, 14, 1.05], [23, 16, 0.75], [27, 10, 1.2], [16.4, 4, 0.8], [18, 3.2, 1], [12.5, -13.5, 1], [-3.4, -14, 0.9], [-24, 16.5, 0.9], [-1.5, -12.5, 0.75], [18.5, 15.5, 0.6]]) if (clear(x, z)) spots.push([x, z, s]);
  return spots;
})();
/** Some garden pines near the square wear their own lights. */
export function litPines(bulbs) { for (const [x, z, s] of pineSpots.slice(-19)) if (hash(x * 3 + z) > 0.42) { const y = ground(x, z), n = Math.round(44 * s); for (let i = 0; i < n; i++) { const f = i / n, a = f * TAU * 5.5; bulbs.dot(new THREE.Vector3(x + Math.cos(a) * 1.28 * s * (1 - f * 0.92), y + (0.75 + f * 3.75) * s, z + Math.sin(a) * 1.28 * s * (1 - f * 0.92)), i, 0.062); } } }
export function pines() {
  const spots = pineSpots;
  const group = new THREE.Group(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  for (let v = 0; v < 3; v++) {
    const mine = spots.filter((_, i) => i % 3 === v), mesh = new THREE.InstancedMesh(pineGeometry(v * 37 + 1), MAT.solid, mine.length);
    mine.forEach(([x, z, s], i) => mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, ground(x, z) - 0.05, z), q.setFromAxisAngle(Y, hash(i + v) * TAU), new THREE.Vector3(s, s * (0.95 + hash(i * 3) * 0.25), s))));
    mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
  }
  return group;
}

/* ---------- Buildings ---------- */
/** Two-sided roof with its ridge along z, shingles below and thick snow on top. */
export function roof(k, { w, d, h, y, z = 0, over = 0.55, color, snow = 0.2, back = null }) {
  const a = Math.atan2(h, w / 2), L = (w / 2 + over) / Math.cos(a);
  for (const s of [-1, 1]) {
    const at = (u, n) => [s * (Math.cos(a) * u + Math.sin(a) * n), y + h - Math.sin(a) * u + Math.cos(a) * n, z];
    k.box(L, 0.16, d, color, at(L / 2, 0.05), [0, 0, -s * a], 0.03);
    const rows = Math.round(L / 0.42); for (let r = 0; r < rows; r++) for (let i = 0; i < 1; i++) k.box(L / rows + 0.05, 0.07, d + 0.06, vary(color, r + s, 0.12), at((r + 0.55) * (L / rows), 0.12), [0, 0, -s * (a - 0.09)], 0.02);
    k.box(L * 0.97, snow, d + 0.05, '#eef4ff', at(L * 0.49, 0.17 + snow / 2), [0, 0, -s * a], snow * 0.49);
    for (const zz of [z + d / 2, z - d / 2]) { const p = at(0.1, 0.24), q = at(L * 0.97, 0.22); k.drift([p[0], p[1], zz], [q[0], q[1], zz], 0.15, s + zz); }
    const e = at(L * 0.98, 0.2); k.drift([e[0], e[1], z - d / 2], [e[0], e[1], z + d / 2], 0.17, s * 3);
    for (let i = 0; i < d * 1.6; i++) { const l = 0.14 + hash(i + s * 5) * 0.32; k.rod([e[0], e[1] - 0.12, z - d / 2 + 0.2 + i / 1.6], [e[0], e[1] - 0.12 - l, z - d / 2 + 0.2 + i / 1.6], 0.035, '#cfe2ff', 0.004, 5); }
  }
  if (back) k.plate([[-w / 2, 0], [w / 2, 0], [0, h]], 0.12, back, [0, y - 0.05, z - d / 2 + 0.55], undefined, 0);
  k.drift([0, y + h + 0.24, z - d / 2], [0, y + h + 0.24, z + d / 2], 0.2, 8, 0.6);
}
export function windowPane(k, g, w, h, p, ry = 0, frame = '#4a2a22') {
  k.at(p, ry, 1, () => { k.box(w + 0.16, h + 0.16, 0.08, frame, [0, 0, 0]); k.box(w + 0.3, 0.07, 0.18, frame, [0, -h / 2 - 0.09, 0.05]); k.ball(w * 0.5, '#eef4ff', [0, -h / 2 - 0.04, 0.08], [1.1, 0.12, 0.22]); k.box(0.045, h, 0.05, frame, [0, 0, 0.055]); k.box(w, 0.045, 0.05, frame, [0, 0, 0.055]); });
  const base = g.base; g.base = k.base.clone(); const v = hash(k.world(p).x * 7.3 + p[1] * 3.1), hue = ['#ffb44d', '#ffa23e', '#ffc873', '#ff9440'][Math.floor(v * 4)], q = 1.25 + hash(v * 91) * 0.9;
  g.at(p, ry, 1, () => { g.box(w, h, 0.03, hue, [0, 0, 0.035], [0, 0, 0], 0.01, q); g.box(w * 0.5, h * 0.42, 0.012, '#ffe0a0', [w * (v - 0.5) * 0.3, -h * 0.02, 0.048], [0, 0, 0], 0.005, q * 1.15); }); g.base = base;
  k.at(p, ry, 1, () => { const cloth = ['#b8404c', '#4f7f68', '#c98a4a', '#5a6aa8'][Math.floor(hash(v * 53) * 4)]; for (const s of [-1, 1]) k.plate([[0, h * 0.48], [s * w * 0.3, h * 0.48], [s * w * 0.17, -h * 0.1], [s * w * 0.06, -h * 0.48], [0, -h * 0.48]].map(([x, y]) => [x - s * w * 0.49, y]), 0.01, cloth, [0, 0, 0.056], undefined, 0); if (v > 0.45) { k.box(w * 0.94, 0.05, 0.02, '#23694a', [0, h * 0.46, 0.075], undefined, 0.01); k.box(w * 0.22, h * 0.24, 0.014, '#5a2c22', [w * 0.2, -h * 0.36, 0.06], undefined, 0.01); } });
}
export function chimney(k, x, y, z, h = 1.4) { k.box(0.62, h, 0.62, '#8f4a3e', [x, y + h / 2, z]); for (let r = 0; r < h / 0.16; r++) for (const [dx, dz, ry] of [[0, 0.31, 0], [0.31, 0, Math.PI / 2], [-0.31, 0, Math.PI / 2]]) for (let i = 0; i < 3; i++) k.box(0.18, 0.12, 0.04, vary('#a85c4b', r * 7 + i + dx, 0.14), [x + dx + (ry ? 0 : (i - 1) * 0.2), y + 0.1 + r * 0.16, z + dz + (ry ? (i - 1) * 0.2 : 0)], [0, ry, 0], 0.015); k.box(0.76, 0.12, 0.76, '#6f382f', [x, y + h, z]); k.ball(0.4, '#eef4ff', [x, y + h + 0.08, z], [1.05, 0.3, 1.05]); }
export function wreath(k, p, r = 0.24) { for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; k.ball(r * 0.3, vary('#23694a', i, 0.12), [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2]], [1, 1, 0.8], undefined, 1, 8); if (i % 4 === 0) k.ball(r * 0.13, '#e2333f', [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2] + r * 0.28], undefined, undefined, 1, 8); } k.ball(r * 0.24, '#d6303c', [p[0], p[1] - r, p[2] + r * 0.25], [1.5, 0.8, 0.8]); }

export const smokes = [];
export function cottages(near, far, g, bulbs) {
  HOMES.forEach(([x, z, ry, s, wall, tile, tall], n) => { const k = z < -12 ? far : near; k.at([x, ground(x, z) - 0.05, z], ry, s, () => {
    const w = tall ? 3.2 : 3.6, h = tall ? 3.9 : 2, H = tall ? 2.1 : 1.7, e = w / 2, wood = '#4f2e24';
    k.box(w + 0.25, 2.4, 3.65, '#77749a', [0, -1.08, 0]); k.box(w, h, 3.4, wall, [0, h / 2, 0], [0, 0, 0], 0.05); k.plate([[-e, 0], [e, 0], [0, H - 0.05]], 3.3, vary(wall, 3), [0, h - 0.05, -1.65]);
    for (const sx of [-e, e]) for (const sz of [-1.7, 1.7]) k.box(0.2, h + 0.05, 0.2, wood, [sx, h / 2 + 0.02, sz]); k.box(w + 0.2, 0.16, 0.14, wood, [0, h - 0.02, 1.7]);
    roof(k, { w, d: 4, h: H, y: h, color: tile }); chimney(k, 0.95, h + 0.6, -0.7, 1.75);
    k.box(0.86, 1.4, 0.1, vary('#9c3240', n, 0.2), [0, 0.72, 1.72], [0, 0, 0], 0.05); k.ball(0.04, '#ffc84f', [0.28, 0.7, 1.8]); wreath(k, [0, 1.02, 1.8], 0.2); k.box(1.3, 0.14, 0.6, '#eef4ff', [0, 0.07, 1.98], [0, 0, 0], 0.06);
    const q = e - 0.68, front = tall ? [[-q, 1.1], [q, 1.1], [-q, 2.95], [q, 2.95], [0, 2.95]] : [[-q, 1.12], [q, 1.12]]; for (const [wx, wy] of front) windowPane(k, g, 0.56, 0.62, [wx, wy, 1.71]); windowPane(k, g, 0.44, 0.44, [0, h + 0.65, 1.68]);
    for (const sx of [-1, 1]) for (const wy of tall ? [1.12, 2.95] : [1.12]) windowPane(k, g, 0.7, 0.62, [sx * (e + 0.01), wy, 0.3], sx * Math.PI / 2);
    if (tall) { // timber frame, a balcony line and a shop awning on some
      k.box(w + 0.16, 0.15, 0.13, wood, [0, 2.05, 1.71]); for (const sx of [-1, 1]) { k.rod([sx * (e - 0.1), 2.12, 1.71], [sx * (e - 0.42), 2.5, 1.71], 0.05, wood); k.box(0.1, 1.8, 0.09, wood, [sx * 0.46, 2.95, 1.71]); } k.drift([-e, 2.16, 1.78], [e, 2.16, 1.78], 0.07, n);
      if (n % 2) for (let i = 0; i < 7; i++) k.box(w / 7, 0.06, 0.8, i % 2 ? '#fff3e0' : ['#c8374a', '#2f8a55', '#2f76b8'][n % 3], [-e + (i + 0.5) * (w / 7), 1.78, 2.05], [0.42, 0, 0], 0.02);
    }
    k.drift([-2.1, 0.02, 1.95], [2.1, 0.02, 1.95], 0.2, n); const lit = h + H + 0.08, c = h - 0.25; bulbs.string(k, [-e - 0.5, c, 2.03], [0, lit, 2.03], 0.08, 9); bulbs.string(k, [0, lit, 2.03], [e + 0.5, c, 2.03], 0.08, 9);
    // Icicle lights, a door garland, a porch lamp and a dormer
    for (let i = 0; i < 14; i++) { const u = i / 13 * 2 - 1, y = h + H * (1 - Math.abs(u)) - 0.02 - Math.abs(u) * 0.35, l = 0.16 + hash(i + n * 3) * 0.26; bulbs.dot(k.world([u * (e + 0.42), y - l, 2.06]), n % 3 ? 1 : 3, 0.034); }
    for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; k.ball(0.1, vary('#23694a', i + n, 0.12), [Math.cos(a) * 0.56, 1.02 + Math.sin(a) * 0.62, 1.8], undefined, undefined, 1, 7); }
    k.box(0.05, 0.05, 0.24, '#1d2740', [0.72, 1.62, 1.82]); k.cyl(0.1, 0.07, 0.05, '#1d2740', [0.72, 1.58, 1.94], undefined, 6); const old = g.base; g.base = k.base.clone(); g.cyl(0.06, 0.05, 0.16, '#ffb352', [0.72, 1.46, 1.94], undefined, 6, 2.4); g.base = old;
    if (tall) for (const q of [-1, 1]) { k.box(0.5, 0.12, 0.2, '#6d3b22', [q * (e - 0.68), 2.5, 1.86]); for (let i = 0; i < 4; i++) k.ball(0.075, i % 2 ? '#c8374a' : '#2a7a52', [q * (e - 0.68) - 0.18 + i * 0.12, 2.6, 1.9], undefined, undefined, 1, 7); }
    if (n % 2 === 0) smokes.push(k.world([0.95, h + 2.5, -0.7]));
  }); });
}
export function lampPost(k, g, x, z, list, y = ground(x, z)) {
  k.at([x, y, z], 0, 1, () => { k.cyl(0.13, 0.2, 0.3, '#1d2740', [0, 0.15, 0]); k.cyl(0.05, 0.065, 2.7, '#27324f', [0, 1.6, 0], [0, 0, 0], 10); k.ring(0.075, 0.03, '#1d2740', [0, 2.2, 0], [Math.PI / 2, 0, 0]); k.cyl(0.24, 0.15, 0.06, '#1d2740', [0, 2.95, 0], [0, 0, 0], 6); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; k.rod([Math.sin(a) * 0.15, 2.95, Math.cos(a) * 0.15], [Math.sin(a) * 0.22, 3.4, Math.cos(a) * 0.22], 0.014, '#1d2740'); } k.add(new THREE.ConeGeometry(0.33, 0.26, 6), '#1d2740', [0, 3.52, 0]); k.ball(0.27, '#eef4ff', [0, 3.6, 0], [1, 0.42, 1]); wreath(k, [0, 2.3, 0.12], 0.2); });
  g.cyl(0.19, 0.13, 0.42, '#ffb352', [x, y + 3.18, z], [0, 0, 0], 6, 2.6); list.push(new THREE.Vector3(x, y + 3.18, z));
}

/* ---------- The great tree ---------- */
export function greatTree(k, shiny, g, bulbs) {
  const { x, y, z } = PLACE.tree;
  shiny.base = new THREE.Matrix4().makeTranslation(x, y, z); g.base = shiny.base.clone();
  k.at([x, y, z], 0, 1, () => {
    k.cyl(0.42, 0.6, 1.6, '#553326', [0, 0.7, 0]);
    for (let i = 0; i < 12; i++) {
      const f = i / 11, by = 1.35 + f * 9.1, R = lerp(4.1, 0.55, f ** 0.88), n = Math.round(lerp(26, 8, f));
      k.add(new THREE.ConeGeometry(R * 0.72, 1.9 - f * 0.6, 20), vary('#14493d', i, 0.04), [0, by + 0.45, 0]);
      for (let j = 0; j < n; j++) { const a = (j / n) * TAU + i * 0.37, l = R * (0.9 + hash(i * 40 + j) * 0.18), ca = Math.cos(a), sa = Math.sin(a), dy = 0.75 - f * 0.25, th = lerp(0.36, 0.17, f);
        k.rod([ca * l * 0.15, by + dy, sa * l * 0.15], [ca * l, by - 0.12, sa * l], th, vary('#1f7050', i * 9 + j, 0.1), 0.05, 7);
        for (const s of [-0.13, 0.13]) k.rod([Math.cos(a) * l * 0.45, by + dy * 0.55, Math.sin(a) * l * 0.45], [Math.cos(a + s) * l * 0.93, by - 0.02, Math.sin(a + s) * l * 0.93], th * 0.55, vary('#2b8560', i * 5 + j, 0.1), 0.03, 6);
        if (hash(i * 13 + j * 7) > 0.35) k.rod([ca * l * 0.5, by + dy * 0.62 + 0.09, sa * l * 0.5], [ca * l * 1.0, by - 0.04, sa * l * 1.0], th * 0.5, '#eef4ff', 0.06, 7);
        if ((j + i) % 3 === 0) shiny.ball(lerp(0.19, 0.11, f), ['#e02f3d', '#f2b63e', '#3f86e0', '#c84a9c'][(i + j) % 4], [ca * l * 0.98, by - 0.36, sa * l * 0.98]); }
    }
    for (const [gx, gz, w, h, c, r] of [[-2.6, 3.2, 1, 0.8, '#c8374a', '#ffe2a0'], [-1.3, 3.9, 0.8, 1.05, '#2f76b8', '#ffe2a0'], [0.2, 4.1, 1.1, 0.65, '#7b4fb0', '#ffd2e6'], [1.6, 3.8, 0.85, 0.9, '#3a8f5c', '#ffe2a0'], [2.9, 3, 1, 0.7, '#d8813a', '#fff3df'], [-3.6, 2.2, 0.75, 0.75, '#e9e2d4', '#c8374a'], [3.8, 1.8, 0.8, 0.95, '#c8374a', '#fff3df']]) giftBox(k, gx, 0, gz, w, h, w, c, r, hash(gx) - 0.5);
  });
  for (let i = 0; i < 190; i++) { const f = i / 190, a = f * TAU * 9.5, R = lerp(4.25, 0.5, f ** 0.9); bulbs.dot(new THREE.Vector3(x + Math.cos(a) * R, y + 1.3 + f * 9.9 + Math.sin(i * 1.7) * 0.06, z + Math.sin(a) * R), i, 0.095); }
  const star = [], N = 10; for (let i = 0; i < N; i++) { const a = Math.PI / 2 + (i / N) * TAU, r = i % 2 ? 0.34 : 0.82; star.push([Math.cos(a) * r, Math.sin(a) * r]); }
  g.plate(star, 0.12, '#ffcf5a', [0, 12.45, -0.06], [0, 0, 0], 0.07); g.parts.at(-1).c.multiplyScalar(1.5); g.base = new THREE.Matrix4(); shiny.base = new THREE.Matrix4();
}
export function giftBox(k, x, y, z, w, h, d, color, ribbon = '#ffe2a0', ry = 0) {
  k.at([x, y, z], ry, 1, () => { k.box(w, h, d, color, [0, h / 2, 0], [0, 0, 0], 0.03); k.box(w * 1.06, h * 0.2, d * 1.06, vary(color, 1, 0.12), [0, h * 0.9, 0], [0, 0, 0], 0.02); k.box(w * 0.16, h * 1.015, d * 1.075, ribbon, [0, h / 2, 0], [0, 0, 0], 0.01); k.box(w * 1.075, h * 1.015, d * 0.16, ribbon, [0, h / 2, 0], [0, 0, 0], 0.01); bow(k, [0, h * 1.01, 0], w * 0.26, ribbon); });
}
export function bow(k, [x, y, z], r, color) { for (const s of [-1, 1]) k.ring(r * 0.55, r * 0.2, color, [x + s * r * 0.62, y + r * 0.42, z], [0, 0.5 * s, s * 0.5], [1.15, 0.72, 1.2]); k.ball(r * 0.3, color, [x, y + r * 0.22, z]); }

/* ---------- Runway, sleigh and Santa ---------- */
export function sleighModel(k) {
  const red = '#c01f33', gold = '#eab045';
  for (const s of [-1, 1]) { k.horn([[s * 0.55, 0.08, -1.25], [s * 0.55, 0.05, 0], [s * 0.55, 0.08, 1.3], [s * 0.55, 0.32, 1.75], [s * 0.55, 0.62, 1.62]], [0.05, 0.05, 0.05, 0.045, 0.03], gold, 8); for (const z of [-0.8, 0.7]) k.rod([s * 0.55, 0.08, z], [s * 0.48, 0.5, z * 0.9], 0.04, gold); }
  const side = [[-1.35, 0.45], [1.0, 0.45], [1.45, 0.72], [1.62, 1.25], [1.42, 1.32], [1.12, 0.98], [0.3, 0.86], [-0.55, 1.0], [-1.05, 1.62], [-1.4, 1.72], [-1.5, 1.1]];
  for (const s of [-1, 1]) { k.plate(side, 0.08, red, [s * 0.56 + 0.04, 0, 0], [0, -Math.PI / 2, 0], 0.03); k.horn(side.slice(3).map(([a, b]) => [s * 0.57, b + 0.02, a]), [0.045, 0.045], gold, 8, 30); k.ring(0.17, 0.028, gold, [s * 0.625, 0.75, -0.75], [0, Math.PI / 2, 0]); k.ball(0.07, gold, [s * 0.63, 0.75, -0.75]); }
  k.box(1.1, 0.1, 2.3, '#7d1526', [0, 0.5, -0.1]); k.box(1.05, 0.95, 0.12, red, [0, 1.12, -1.18], [-0.2, 0, 0], 0.05); k.box(1.05, 0.65, 0.1, red, [0, 0.85, 1.28], [0.5, 0, 0], 0.05); k.box(1.0, 0.2, 0.6, '#5e3320', [0, 0.85, 0.15], [0, 0, 0], 0.08);
  k.ball(0.55, '#8a5a34', [0, 1.15, -0.65], [0.92, 1.05, 0.85]); k.cyl(0.2, 0.3, 0.3, '#8a5a34', [0, 1.75, -0.65]); k.ring(0.2, 0.04, gold, [0, 1.65, -0.65], [Math.PI / 2, 0, 0]); giftBox(k, 0.28, 1.35, -0.25, 0.4, 0.34, 0.4, '#2f76b8', '#ffe2a0', 0.4); giftBox(k, -0.27, 1.32, -0.3, 0.36, 0.42, 0.36, '#3a8f5c', '#ffd2e6', -0.3);
}
export class Runway {
  constructor(scene, k, shiny) {
    const { a, b } = RUNWAY, ry = Math.atan2(b[0] - a[0], b[1] - a[1]), dir = [Math.sin(ry), Math.cos(ry)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.pts = [];
    for (let i = 0; i <= 11; i++) for (const s of [-1, 1]) { const u = (i / 11) * L, x = a[0] + dir[0] * u + dir[1] * s * 1.75, z = a[1] + dir[1] * u - dir[0] * s * 1.75, y = ground(x, z); k.cyl(0.05, 0.07, 0.3, '#2b3350', [x, y + 0.15, z], [0, 0, 0], 8); this.pts.push([new THREE.Vector3(x, y + 0.36, z), i]); }
    this.lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ fog: false }), this.pts.length); const m = new THREE.Matrix4(); this.pts.forEach(([p], i) => { this.lamps.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)); this.lamps.setColorAt(i, tint('#ffb54a')); }); this.lamps.frustumCulled = false; scene.add(this.lamps);
    const at = (u, s = 0) => { const x = a[0] + dir[0] * u + dir[1] * s, z = a[1] + dir[1] * u - dir[0] * s; return [x, ground(x, z), z]; };
    // Santa is in the air, so two elves guide him home beside the next load of presents
    this.who = [[-1.9, 2.4, 0], [2.0, 4.6, 1]].map(([q, u, i]) => { const p = new Person(i ? { coat: '#e08a2a', hatColor: '#2f76b8', scarf: '#fff3df' } : { coat: '#2f8a55', hatColor: '#c8374a', scarf: '#f2b63e' }); p.put(...at(u, q), 0.1, 1.05); for (const h of [-1, 1]) p.give(h, make((g) => g.cyl(0.05, 0.05, 0.42, '#ff6a2a', [0, 0.24, 0], undefined, 10, 2.4), MAT.glow)); scene.add(p); return p; });
    [['#c8374a', 0.95], ['#2f76b8', 0.8], ['#3a8f5c', 0.7], ['#7b4fb0', 0.6], ['#f1e4d0', 0.5]].forEach(([c, w], i) => { const [x, y, z] = at(0.6 + (i % 3) * 0.95, -0.55 + (i % 2) * 0.35); giftBox(k, x, y + (i > 2 ? 0.72 : 0), z - (i > 2 ? 0.6 : 0), w, w * 0.8, w, c, i % 2 ? '#ffe2a0' : '#fff3df', i); });
  }
  update(t) {
    const c = new THREE.Color(); this.pts.forEach(([, i], n) => { const on = Math.max(0.35, 3.2 - (((t * 0.9 - i / 11) % 1 + 1) % 1) * 5); this.lamps.setColorAt(n, c.copy(tint(n % 2 ? '#ff4a35' : '#ffb54a')).multiplyScalar(on)); }); this.lamps.instanceColor.needsUpdate = true;
    this.who.forEach((p, i) => { const w = Math.sin(t * 2.6 + i * 0.4); p.pose({ L: [0.42, 0.98 + w * 0.22, 0.12], R: [-0.42, 0.98 + w * 0.22, 0.12], look: Math.sin(t * 0.5 + i) * 0.4, nod: -0.15 }, t); });
  }
}

/* ---------- Falling snow ---------- */
export function snowfall(rooms) {
  const n = 5200, s = new Float32Array(n * 4); for (let i = 0; i < n; i++) s.set([hash(i), hash(i + 9000), hash(i + 18000), hash(i + 27000)], i * 4);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 4));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uScale: pixelScale, uM: { value: rooms.map((r) => r.inverse) }, uB: { value: rooms.map((r) => r.half) } },
    vertexShader: `attribute vec4 aS; uniform float uT,uScale; uniform vec3 uC; uniform mat4 uM[${rooms.length}]; uniform vec3 uB[${rooms.length}]; varying float vA;
      void main(){ vec3 B=aS.w<.6?vec3(26.,16.,26.):vec3(70.,34.,70.); vec3 p=aS.xyz*B; p.y-=uT*(.75+aS.w*.8); p.x+=uT*.35+sin(uT*.8+aS.z*40.)*.5; p.z+=cos(uT*.6+aS.x*40.)*.4;
        p=mod(p-uC+B*.5,B)-B*.5+uC; vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; float d=-m.z, big=.03+.036*fract(aS.w*7.3); 
        float blur=smoothstep(5.,.8,d); vA=mix(.95,.16,blur)*smoothstep(.5,1.2,d)*smoothstep(48.,20.,d); 
        for(int i=0;i<${rooms.length};i++){ vec3 q=abs((uM[i]*vec4(p,1.)).xyz)-uB[i]; if(max(q.x,max(q.y,q.z))<0.) vA=0.; }
        gl_PointSize=min(big*(1.+blur*2.2)*uScale/max(.5,d),90.); }`,
    fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(.86,.91,1.),vA*smoothstep(1.,.25,d)); }',
  });
  const p = new THREE.Points(g, mat); p.frustumCulled = false; p.renderOrder = 5; return p;
}
