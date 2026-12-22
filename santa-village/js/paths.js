// Where moving things are at time `t`. No drawing code here, so the camera and the tests can use it too.
const TAU = Math.PI * 2, LAP = 52;
const at = (t) => { const w = (t / LAP) * TAU; return [25 * Math.sin(w), 21.6 + 0.9 * Math.sin(w * 3 + 1), 4 + 7 * Math.sin(w * 2)]; };
/** Santa's sleigh flies a figure of eight above the village. `turn` faces along the path, `bank` leans into the curve. */
export function sleighAt(t) {
  const p = at(t), a = at(t - 0.3), b = at(t + 0.3), c = at(t + 1.2), turn = Math.atan2(b[0] - a[0], b[2] - a[2]), next = Math.atan2(c[0] - b[0], c[2] - b[2]), d = Math.atan2(Math.sin(next - turn), Math.cos(next - turn));
  return { p, turn, bank: Math.max(-0.4, Math.min(0.4, -d * 1.6)), climb: Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2])) };
}
/** Camera pose beside the sleigh. It always looks north, over the roofs. */
export function sleighView(t) {
  const { p } = sleighAt(t), s = Math.sin((t / LAP) * TAU);
  return { p: [p[0] - 4.5 * s, p[1] + 3.1, p[2] + 13], q: [p[0] + 0.6 * s, p[1] - 1.1, p[2]] };
}

export const STOP = 45.5; // engine position at the platform
const V = 4, SLOW = 14, WAIT = 26, FROM = -66, TO = 86, T1 = (STOP - SLOW - FROM) / V, T2 = T1 + (2 * SLOW) / V, T3 = T2 + WAIT, T4 = T3 + (2 * SLOW) / V;
export const TRIP = T4 + (TO - STOP - SLOW) / V;
/** Engine position after `t` seconds of the trip: cruise, brake, wait at the station, leave. */
export function trainAt(t) {
  if (t < T1) return FROM + V * t;
  if (t < T2) { const u = 1 - (t - T1) / (T2 - T1); return STOP - SLOW * u * u; }
  if (t < T3) return STOP;
  if (t < T4) { const u = (t - T3) / (T4 - T3); return STOP + SLOW * u * u; }
  return STOP + SLOW + V * (t - T4);
}
/** Trip time at which the engine comes into sight of the platform. */
export const SIGHT = T1 - 4;
/** Trip time at which the engine has just stopped. */
export const HALT = T2;
export const waiting = (t) => t > T2 && t < T3;
