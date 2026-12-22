// Virtual camera: a pose is an eye position `p` and a look-at point `q` (metres), with a vertical field of view for 16:9.
import { sleighView } from './paths.js';

export const HOLD = 18, IDLE_RESUME = 60;
/** Places a camera in front of a building that is turned by `ry`. */
const facing = (x, y, z, ry, dx, up, dist, look, side = 0) => ({ p: [x + Math.cos(ry) * dx + Math.sin(ry) * dist, y + up, z - Math.sin(ry) * dx + Math.cos(ry) * dist], q: [x + Math.cos(ry) * (dx + side) - Math.sin(ry) * 2.4, y + look, z - Math.sin(ry) * (dx + side) - Math.cos(ry) * 2.4] });
export const ZONES = [
  { name: 'Village', p: [0, 13, 45], q: [0, 7.4, -4], fov: 40 },
  { name: 'Workshop', ...facing(-16.5, 3.6, -5.5, 0.32, 0.1, 2.9, 9.8, 2.55), fov: 38 },
  { name: 'Bakery', ...facing(16.5, 3.6, -5.5, -0.32, 0.45, 2.8, 10.9, 2.5), fov: 38 },
  { name: 'Stables', ...facing(-15.5, 0, 9.5, 0.42, 0.1, 2.5, 9.5, 2.1), fov: 38 },
  { name: 'Ice rink', p: [8, 5.4, 29.5], q: [6.9, 1.9, 9.5], fov: 38 },
  { name: 'Santa’s house', ...facing(20.6, 0, 9.2, -0.42, 0, 2.5, 8.8, 2.05), fov: 38 },
  { name: 'Winter fair', p: [-33.4, 5.2, 29.8], q: [-33.2, 3.7, 11], fov: 38 },
  { name: 'Station', p: [42.6, 17.5, -24], q: [42.2, 15.8, -39], fov: 38 },
  { name: 'Sleigh ride', ...sleighView(0), fov: 40, live: sleighView },
  { name: 'Ice palace', p: [-31.2, 18.6, -40.6], q: [-32, 19.9, -62], fov: 42 },
];
/** A live stop moves, so its pose depends on the time. */
const poseOf = (i, t) => ({ ...ZONES[i], ...ZONES[i].live?.(t) });
export const ease = (s) => (s < 0.5 ? 4 * s ** 3 : 1 - (-2 * s + 2) ** 3 / 2);
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/** Long moves rise and pull back in the middle, so the camera clears the roofs. */
export function flight(a, b, s) {
  const k = ease(s), dist = Math.hypot(...a.p.map((v, i) => v - b.p[i])), arc = Math.sin(Math.PI * k) ** 2, p = mix(a.p, b.p, k);
  return { p: [p[0], p[1] + Math.sin(Math.PI * k) * (3 + dist * 0.13), p[2] + arc * Math.abs(a.p[0] - b.p[0]) * 0.3], q: mix(a.q, b.q, k), fov: a.fov + (b.fov - a.fov) * k };
}

export class Camera {
  pose = { ...ZONES[0] }; zone = 0; auto = true; hold = 0; idle = 0; t = 40; from = null; s = 0; dur = 1;

  constructor(onChange = () => {}, still = false) { this.onChange = onChange; this.still = still; }

  goTo(i, manual = true) {
    if (!ZONES[i]) return;
    const b = poseOf(i, this.t), dist = Math.hypot(...b.p.map((v, j) => v - this.pose.p[j]));
    this.from = { ...this.pose }; this.s = 0; this.zone = i; this.hold = 0; this.idle = 0;
    this.dur = Math.min(8, 4 + dist / 14);
    if (manual) this.auto = false;
    this.onChange();
  }
  resume() { this.auto = true; this.goTo((this.zone + 1) % ZONES.length, false); }
  touch() { this.idle = 0; }

  update(dt) {
    this.t += dt;
    if (!this.auto && (this.idle += dt) >= IDLE_RESUME) this.resume();
    if (this.from) {
      this.s = Math.min(1, this.s + dt / this.dur);
      this.pose = flight(this.from, poseOf(this.zone, this.t), this.s);
      if (this.s === 1) this.from = null;
      return;
    }
    if (ZONES[this.zone].live) this.pose = poseOf(this.zone, this.t);
    if (this.auto && (this.hold += dt) >= HOLD) this.goTo((this.zone + 1) % ZONES.length, false);
  }

  /** What to draw now: a slow floating drift is added. Narrow screens get a taller view, so nothing at the sides is lost. */
  view(aspect) {
    const { p, q, fov } = this.pose, t = this.t, a = this.still ? 0 : Math.hypot(...p.map((v, i) => v - q[i])) * 0.01;
    const half = Math.tan((fov * Math.PI) / 360) * Math.max(1, (16 / 9 / aspect) * 0.92);
    return {
      p: [p[0] + a * (2.2 * Math.sin(t * 0.21) + 0.6 * Math.sin(t * 0.57)), p[1] + a * (0.9 * Math.sin(t * 0.27 + 1) + 0.3 * Math.sin(t * 0.66)), p[2] + a * 1.5 * Math.sin(t * 0.16)],
      q: [q[0] + a * 0.5 * Math.sin(t * 0.31 + 2), q[1] + a * 0.3 * Math.sin(t * 0.37), q[2]], fov: (Math.atan(half) * 360) / Math.PI,
    };
  }
}
