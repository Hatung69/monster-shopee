import { abs, clamp, cos, cycleAt, hinge, min, mix, PI, sin, smooth, TAU } from '../core/math.ts';

const strideLength = 172;

// Signed cycles make retreat play the same footfall sequence backwards.
// Limit the cadence during a charge instead of cycling through a walk at dash speed.
export function advanceStride(b, dx, dt) {
  if (dt <= 0) return;
  const velocity = (-dx * b.f) / dt;
  const speed = abs(velocity);
  const run = smooth((speed - 260) / 420);
  b.stride += clamp(velocity / (strideLength + 108 * run), -2.8, 2.8) * dt;
  const step = dt / 0.17;
  b.gaitWeight = clamp((b.gaitWeight ?? 0) + (speed > 1 ? step : -step));
  b.gallop = mix(b.gallop ?? 0, run, 1 - Math.exp(-14 * dt));
}

export function legsAt(cx, cy, air, fall, skyward, phase, shift, run) {
  const weight = smooth(shift);
  const stance = 0.62 - 0.19 * run;
  const span = strideLength + 108 * run;
  function limb(front, far, x, y, restX, restY, tuck) {
    // Four beats at a walk, converging toward diagonal support at speed.
    const offset = (far ? 0.5 : 0) + (front ? 0 : 0.25 + 0.2 * run);
    const u = cycleAt(phase / TAU + offset);
    const swing = clamp((u - stance) / (1 - stance));
    const lift = weight * sin(PI * swing) ** 2;
    const drive = weight * (u - stance / 2 - smooth(swing)) * span;
    const load = weight * sin(PI * clamp(u / stance)) ** 2;
    const roll = lift * (0.09 - 0.4 * cos(PI * swing));
    const foot = {
      x: restX + drive,
      y: restY - air * tuck - lift * ((front ? 35 : 30) + 17 * run),
      roll,
    };
    const shoulder = { x: cx + x + drive * 0.19, y: cy + y + 5 * load - 6 * lift };
    const ankle = {
      x: foot.x + (front ? 24 : 44) + 8 * lift + 12 * roll,
      y: foot.y - 53 + fall * 26 + 5 * load + 7 * lift,
    };
    const bend = hinge(shoulder, ankle, front ? 94 : 100, front ? 88 : 97, -1);
    const knee = {
      x: mix(shoulder.x - (front ? 64 : 50), bend.x, 0.65) - air * 12 - lift * 6,
      y: min(-46, mix(shoulder.y + (front ? 57 : 74) * (1 - fall * 0.66), bend.y, 0.65) - air * 15),
    };
    return { shoulder, knee, ankle, foot, far, front };
  }
  return {
    farHind: limb(false, true, 49, 15, 51, -8, 60),
    farFore: limb(true, true, -51, 13, -151, -9 - 11 * skyward, 74),
    nearHind: limb(false, false, 65, 18, 130 + air * 24, -8, 91),
    nearFore: limb(true, false, -56, 10, -112 - air * 24, -8 - 29 * skyward, 73),
  };
}
