// Renderer: lights, shadows, glow and the frame. The things in the frame come from world.js and places.js.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Kit, MAT, Bulbs, fx, plume, halo, pixelScale } from './kit.js';
import { PLACE, sky, moonDirection, terrain, mountains, pines, litPines, cottages, lampPost, LAMP_SPOTS, greatTree, Runway, snowfall, smokes } from './world.js';
import { Shot } from './finish.js';
import { Palace, Wonders } from './wonders.js';
import { sleighAt } from './paths.js';
import { Town } from './town.js';
import { Workshop, Bakery, Stables, Rink, Strollers } from './places.js';
import { Home, Fair, Station, Sleigh } from './scenes.js';

/** Warm "stage light" that casts the character shadows: [light position, aim], one per camera stop. */
const STAGE = [[[-9, 17, 18], [0, 4, -3], 230, 0.62], [[-11.5, 8.2, 4.4], [-16.4, 4.2, -7.6], 95, 0.72], [[11.5, 8, 4.2], [16.6, 4.2, -7.6], 74, 0.72], [[-10.7, 4.9, 18.2], [-16.1, 0.6, 7.2], 88, 0.72], [[14, 9.5, 20], [5.5, 0, 10], 120, 0.62],
  [[15.2, 6.2, 17.4], [20.9, 1.0, 6.9], 74, 0.72], [[-27, 11, 26], [-33.5, 2.2, 12], 165, 0.6], [[37, 21, -26], [43, 14.6, -39.4], 150, 0.62], [[-5, 5, 9], [0, 0.8, 0], 150, 0.75], [[-24, 27, -42], [-32, 17, -61], 190, 0.6, '#a9cbff']];
/** Two more warm lights that travel with the camera: [position, power, reach], per stop. */
const EXTRA = { 5: [[[21.8, 2.6, 7.2], 9, 8], [[22.9, 1.9, 6.4], 6, 6]], 6: [[[-34, 3.4, 13], 30, 11], [[-27.6, 5.5, 9.6], 22, 12]], 9: [[[-32, 17.2, -60.5], 12, 10, '#ffa860'], [[-36, 21, -53], 14, 17, '#8f8cff']], 7: [[[40.4, 17, -34.6], 11, 10], [[47.2, 17, -34.6], 11, 10]] };

export class Scene {
  constructor(cv) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas: cv, powerPreference: 'high-performance' }));
    r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.localClippingEnabled = true;
    const s = (this.s = new THREE.Scene()); s.fog = new THREE.FogExp2('#343d7c', 0.0072);
    this.cam = new THREE.PerspectiveCamera(38, 16 / 9, 0.3, 400);
    this.sky = sky(); s.add(this.sky);
    // Soft reflections and fill come from the sky itself
    const envScene = new THREE.Scene(), pm = new THREE.PMREMGenerator(r); envScene.add(sky()); envScene.children[0].material.depthTest = false; s.environment = pm.fromScene(envScene, 0.02, 0.1, 10).texture; s.environmentIntensity = 0.7; pm.dispose();

    s.add(new THREE.HemisphereLight('#6d86ea', '#3d4788', 0.5));
    const moon = new THREE.DirectionalLight('#9fb4ff', 0.85); moon.position.set(26, 34, 8); moon.target.position.set(0, 0, -2); moon.castShadow = true; moon.shadow.mapSize.set(4096, 4096); Object.assign(moon.shadow.camera, { left: -42, right: 42, top: 34, bottom: -34, near: 1, far: 110 }); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.05; moon.shadow.radius = 3; s.add(moon, moon.target);
    this.stage = new THREE.SpotLight('#ffc48c', 0, 60, 0.7, 0.75, 1.6); this.stage.castShadow = true; this.stage.shadow.mapSize.set(2048, 2048); this.stage.shadow.bias = -0.0003; this.stage.shadow.normalBias = 0.03; this.stage.shadow.radius = 4; s.add(this.stage, this.stage.target); this.at = -1; this.dim = 0;
    const point = (x, y, z, color, power, reach) => { const l = new THREE.PointLight(color, power, reach, 1.7); l.position.set(x, y, z); s.add(l); return l; };

    const k = new Kit(), far = new Kit(true), shiny = new Kit(), glow = new Kit(), bulbs = (this.bulbs = new Bulbs()), ctx = { scene: s, g: glow, bulbs }; this.lamps = [];
    cottages(k, far, glow, bulbs); for (const [x, z] of LAMP_SPOTS) lampPost(z < -12 ? far : k, glow, x, z, this.lamps); litPines(bulbs);
    this.tree = new Kit(); greatTree(this.tree, shiny, glow, bulbs);
    this.actors = [new Runway(s, k, shiny), new Workshop(ctx), new Bakery(ctx), new Stables(ctx), new Rink(ctx), new Strollers(s), new Town(s, k, far, glow, bulbs), new Home(ctx), new Fair(ctx), new Sleigh(s), new Palace(ctx), new Wonders(s, far)]; const [, shop, bake, barn, rink, , town, home] = this.actors; this.actors.push(new Station(ctx, town)); this.bake = bake;
    const hill = far.mesh(); s.add(hill); const forest = pines(), treeMesh = this.tree.mesh(), balls = shiny.mesh(MAT.shiny), bulbMesh = bulbs.build(), glowMesh = glow.mesh(MAT.glow); s.add(terrain(), mountains(), forest, k.mesh(), treeMesh, balls, bulbMesh, glowMesh, fx.mist.points, fx.light.points);
    const room = (o, x, y, z, w, h, d) => ({ inverse: new THREE.Matrix4().makeTranslation(-x, -y, -z).multiply(o.root.matrixWorld.clone().invert()), half: new THREE.Vector3(w / 2, h / 2, d / 2) });
    this.snow = snowfall([room(shop, 0, 3, -3.1, 12.6, 6.4, 6), room(bake, -2.2, 2.6, -2.8, 8, 5.4, 5.4), room(bake, 4, 1.6, -1.4, 4, 3, 2.6), room(barn, 0, 2, -2.7, 12.4, 4.4, 5.2), room(home, 0, 1.9, -2.5, 9.6, 4.1, 5)]); s.add(this.snow);

    const at = (o, x, y, z, ...l) => { const p = o.world(x, y, z); return point(p.x, p.y, p.z, ...l); };
    at(shop, -3, 3, -3.4, '#ffb066', 15, 11); at(shop, 3, 3, -3.4, '#ffb066', 15, 11); at(bake, -1.4, 3, -2.6, '#ffb15e', 13, 10); this.oven = at(bake, -3.6, 1.35, -2.9, '#ff6a22', 9, 7); at(bake, 4, 2.4, -0.9, '#ffb15e', 5, 6); at(barn, -2.6, 2.3, -2.4, '#ffb066', 12, 10); at(barn, 3, 2.3, -2.4, '#ffb066', 12, 10);
    point(PLACE.tree.x, 6.5, 1.4, '#ffbf73', 15, 19); point(14.2, 2.8, 9.9, '#ffb055', 14, 11);
    this.extra = [0, 1].map(() => point(0, -50, 0, '#ffb45e', 0, 8));
    s.traverse((o) => { if (o.isLight) o.layers.enable(1); }); for (const o of [this.sky, treeMesh, balls, bulbMesh, glowMesh, fx.light.points, ...rink.root.children]) o.layers.enable(1);
    rink.ice.layers.set(0); rink.ice.getReflectionCamera(this.cam).layers.set(1);

    // The moon only shades things that never move, so its big shadow map is drawn once.
    this.moon = moon; const movers = this.actors.map((a) => a.root || a).flatMap((a) => (a.isObject3D ? [a] : a.who || [])); movers.forEach((m) => { m.visible = false; }); r.compile(s, this.cam); r.shadowMap.needsUpdate = true; r.render(s, this.cam); moon.shadow.autoUpdate = false; hill.castShadow = false; for (const m of forest.children) m.castShadow = false; movers.forEach((m) => { m.visible = true; });

    this.shot = new Shot(s, this.cam); this.fx = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.42, 0.5, 1.0); this.fx.addPass(this.shot); this.fx.addPass(this.bloom); this.fx.addPass(new OutputPass());
    this.resize(cv.width, cv.height);
  }
  resize(w, h) { this.r.setSize(w, h, false); this.fx.setSize(w, h); this.cam.aspect = w / h; this.h = h; }

  draw(view, t, zone = 0, dt = 0) {
    const { cam } = this; cam.position.set(...view.p); cam.fov = view.fov; cam.updateProjectionMatrix(); cam.lookAt(...view.q); this.shot.u.uFocus.value = Math.hypot(...view.p.map((v, i) => v - view.q[i]));
    pixelScale.value = this.h / (2 * Math.tan((view.fov * Math.PI) / 360));
    // Fade the stage light down, move it to the next stop, then fade it up
    if (this.at !== zone) { this.dim -= dt * 0.7; if (this.dim <= 0 || this.at < 0) { this.at = zone; this.dim = Math.max(0, this.dim); this.stage.position.set(...STAGE[zone][0]); this.stage.target.position.set(...STAGE[zone][1]); this.stage.angle = STAGE[zone][3]; this.stage.color.set(STAGE[zone][4] || '#ffc48c'); this.extra.forEach((l, i) => { const e = EXTRA[zone]?.[i]; l.userData.power = e ? e[1] : 0; if (e) { l.position.set(...e[0]); l.distance = e[2]; l.color.set(e[3] || '#ffb45e'); } }); } } else this.dim = Math.min(1, this.dim + dt * 0.5);
    this.stage.intensity = STAGE[this.at][2] * this.dim; for (const l of this.extra) l.intensity = (l.userData.power || 0) * this.dim;
    if (this.at === 8) { const { p } = sleighAt(t), [from, to] = STAGE[8]; this.stage.position.set(...from.map((v, i) => v + p[i])); this.stage.target.position.set(...to.map((v, i) => v + p[i])); }
    this.sky.material.uniforms.uT.value = t; this.snow.material.uniforms.uT.value = t; this.snow.material.uniforms.uC.value.copy(cam.position).addScaledVector(cam.getWorldDirection(new THREE.Vector3()), 14);
    this.bulbs.update(t); for (const a of this.actors) a.update(t, zone, dt);
    this.oven.intensity = 9 * this.bake.flicker; smokes.forEach((p, i) => plume(p, t + i * 3, { h: 4, r1: 2.1, a: 0.38 }));
    for (const p of this.lamps) halo(p, 2.6, '#ff9a3a', 0.42 + 0.03 * Math.sin(t * 3 + p.x)); halo(new THREE.Vector3(PLACE.tree.x, PLACE.tree.y + 12.45, PLACE.tree.z + 0.3), 5.5 + 0.6 * Math.sin(t * 1.5), '#ffbe4a', 0.45);
    fx.mist.flush(); fx.light.flush(); this.fx.render();
  }
}
