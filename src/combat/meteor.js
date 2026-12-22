import { hammer } from '../content/weapons.ts';
import { clamp, seeded, smooth } from '../core/math.ts';

const { rocks } = hammer.meteor;

// Fixed fracture profiles keep chips and seams in place as the stone rises.
const rockProfiles = Array.from({ length: rocks.pairs * 2 }, (_, index) => {
  const rand = seeded(571 + index * 43);
  const lean = rand(0.13, 0.33) + (index % rocks.pairs) * 0.026;
  const layers = [0, 0.16, 0.27, 0.39, 0.45, 0.61, 0.69, 0.83, 0.93, 1].map((y) => {
    const radius = (1 - y) ** 0.58;
    const left = -radius * rand(0.74, 1.16);
    const right = radius * rand(0.72, 1.14);
    const seam = radius * rand(-0.42, 0.38);
    return {
      y,
      left,
      right,
      seam,
      offset: rand(-0.052, 0.052),
      chip: rand(0.34, 0.71),
      facet: rand(0, 1),
    };
  });
  const i = index % rocks.pairs;
  const side = index < rocks.pairs ? 1 : -1;
  return {
    index,
    i,
    side,
    lean,
    layers,
    delay: (i + (side === 1 ? 0.5 : 1)) * rocks.interval,
    x: 18 + 36 * i + 5 * i * i,
    y: 4 + (i % 2) * 3,
    height: 32 + i * 23 + i * i * 2.2,
    w: 20 + 7.4 * i,
  };
});

// The simulation and renderer sample the same outline, independent of graphics quality.
function rockFrame(profile, age) {
  const elapsed = age - profile.delay;
  const t = clamp(elapsed / (rocks.lifetime - rocks.pairs * rocks.interval));
  const rise = (1 - (1 - clamp(elapsed / rocks.rise)) ** 3) * (1 - smooth((t - 0.43) / 0.57));
  if (rise < 0.01) return null;
  const { w, layers } = profile;
  const h = profile.height * rise;
  const tip = h * profile.lean;
  const outline = [];
  const rows = layers.map((row, j) => {
    const x = tip * row.y;
    const y = -h * row.y;
    const jag = j === 0 || j === layers.length - 1 ? 0 : h * row.offset;
    const l = [x + w * row.left, y + jag];
    const r = [x + w * row.right, y - jag];
    const m = [x + w * row.seam, y];
    outline.unshift(...l);
    outline.push(...r);
    return { l, r, m };
  });
  return { t, rise, h, tip, rows, outline };
}

// Project a joint disc onto each boundary segment. Also handle a center inside the rock.
function rockContact(outline, cx, cy, radius) {
  let best = Infinity;
  let closest;
  let inside = false;
  for (let i = 0, j = outline.length - 2; i < outline.length; j = i, i += 2) {
    const ax = outline[j],
      ay = outline[j + 1],
      bx = outline[i],
      by = outline[i + 1];
    const dx = bx - ax,
      dy = by - ay;
    const length2 = dx * dx + dy * dy;
    if (!length2) continue;
    if (ay > cy !== by > cy && cx < ax + ((cy - ay) * dx) / dy) inside = !inside;
    const u = clamp(((cx - ax) * dx + (cy - ay) * dy) / length2);
    const x = ax + dx * u,
      y = ay + dy * u;
    const d = (x - cx) ** 2 + (y - cy) ** 2;
    if (d < best) {
      best = d;
      closest = { x, y };
    }
  }
  return inside || best <= radius * radius ? closest : null;
}

export { rockProfiles, rockFrame, rockContact };
