import { clamp, min, max, sin, PI, mix } from '../core/math.ts';

// Hunter coordinates are at the feet. Sample a vertical capsule against each
// tapered bone, including both endpoints, in the left-facing rig's space.
function touches(b, h, a, z, r0, r1 = r0) {
  const x = (h.x - b.x) * b.f,
    y = h.y - b.y;
  const dx = z.x - a.x,
    dy = z.y - a.y;
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 18));
  for (let i = 0; i <= count; i++) {
    const u = i / count,
      px = a.x + dx * u,
      py = a.y + dy * u;
    const dyGap = py - clamp(py, y - 112, y - 16);
    if ((x - px) ** 2 + dyGap ** 2 <= (mix(r0, r1, u) + 21) ** 2) return true;
  }
  return false;
}

export function jawContact(b, rig, h) {
  const { hinge, upper, lower } = rig.jaws;
  return touches(b, h, hinge, upper, 39, 23) || touches(b, h, hinge, lower, 35, 20);
}

export function sweepContact(b, rig, h, previous) {
  for (let i = 1; i < rig.tail.length; i++) {
    const a = rig.tail[i - 1],
      z = rig.tail[i];
    if (touches(b, h, a, z, a.w, z.w + 9)) return true;
    // A quick sweep can cross a Hunter between two simulation ticks.
    const old = previous?.tail[i];
    if (old && touches(b, h, old, z, z.w + 9)) return true;
  }
  return false;
}

export function rushContact(b, rig, h) {
  return (
    touches(b, h, rig.neck[0], rig.neck[6], 76, 55) ||
    touches(b, h, rig.neck[6], rig.jaws.upper, 52, 35) ||
    (!b.broken.head && touches(b, h, rig.nose.base, rig.nose.tip, 20, 7)) ||
    touches(b, h, rig.legs.nearFore.knee, rig.legs.nearFore.foot, 39, 23)
  );
}

// Shared centerline and thermal envelope for the breath mesh and its damage.
export function plumeY(y, u) {
  return mix(y, -36, min(1, u * 3));
}
export function plumeRadius(u) {
  return 14 + 51 * sin(PI * u) * (1 - 0.55 * u);
}
export function breathContact(span, h) {
  const distance = (h.x - span.x) * span.f;
  const u = clamp(distance / span.len);
  const y = plumeY(span.y, u);
  const gap = max(0, -distance, distance - span.len);
  return gap ** 2 + (y - clamp(y, h.y - 112, h.y - 16)) ** 2 <= (plumeRadius(u) + 21) ** 2;
}
