export interface Point {
  x: number;
  y: number;
}
export type Keyframe = readonly [time: number, value: number, slope: number];

let randomSource = () => Math.random();
export function withRandom<T>(source: () => number, run: () => T): T {
  const previous = randomSource;
  randomSource = source;
  try {
    return run();
  } finally {
    randomSource = previous;
  }
}

const PI = Math.PI,
  TAU = 2 * PI,
  { sin, cos, abs, min, max, pow, floor } = Math,
  clamp = (v: number, a = 0, b = 1) => max(a, min(b, v)),
  mix = (a: number, b: number, t: number) => a + (b - a) * t,
  smooth = (t: number) => ((t = clamp(t)), t * t * (3 - 2 * t)),
  rnd = (a = 0, b = 1) => a + (b - a) * randomSource();
function seeded(seed: number) {
  const next = (a = 0, b = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return a + ((b - a) * seed) / 4294967296;
  };
  return Object.assign(next, { state: () => seed });
}
// Two-link inverse kinematics, with a bounded bend even when a wrist is out of reach.
function hinge(a: Point, b: Point, l: number, r: number, side: number) {
  let dx = b.x - a.x,
    dy = b.y - a.y,
    d = max(0.01, Math.hypot(dx, dy)),
    q = clamp(d, abs(l - r) + 0.01, l + r - 0.01);
  let t = (l * l - r * r + q * q) / (2 * q),
    h = side * Math.sqrt(max(0, l * l - t * t));
  return { x: a.x + (t * dx + h * dy) / d, y: a.y + (t * dy - h * dx) / d };
}
const easeTo = (x: number, y: number, rate: number, dt: number) => mix(x, y, 1 - Math.exp(-rate * dt));
const rangeEase = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const windowEase = (t: number, a: number, b: number, c: number, d: number) =>
  rangeEase(t, a, b) * (1 - rangeEase(t, c, d));
const angleMix = (a: number, b: number, t: number) => a + Math.atan2(sin(b - a), cos(b - a)) * t;
const cycleAt = (f: number) => f - floor(f);
function curve(t: number, a: number, b: number, da: number, db: number) {
  return mix(a, b, t * t * (3 - 2 * t)) + t * (1 - t) * (da * (1 - t) - db * t);
}
function gaitTrack(t: number, keys: readonly Keyframe[]) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i],
    b = keys[i + 1],
    dt = b[0] - a[0];
  return curve(clamp((t - a[0]) / dt), a[1], b[1], dt * a[2], dt * b[2]);
}
const seconds = (t: number) =>
  String(floor(t / 60)).padStart(2, '0') + ':' + String(floor(t % 60)).padStart(2, '0');

export {
  max,
  TAU,
  PI,
  min,
  sin,
  floor,
  cos,
  clamp,
  smooth,
  mix,
  abs,
  seeded,
  rnd,
  pow,
  hinge,
  cycleAt,
  easeTo,
  rangeEase,
  angleMix,
  curve,
  gaitTrack,
  windowEase,
  seconds,
};
