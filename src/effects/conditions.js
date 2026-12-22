import { c, save, end, grad, halo, line, oval, path, poly } from '../core/canvas.js';
import { session, viewport } from '../game/state.js';
import { clamp, cos, sin, TAU, floor, seeded } from '../core/math.ts';

// Draw a single sleek jagged lightning arc between two points with a soft glow and crisp core.
function boltBetween(ax, ay, bx, by, segs, jitter, seed, alpha, width = 1.6) {
  const dx = bx - ax,
    dy = by - ay;
  const dist = Math.hypot(dx, dy);
  if (dist < 4 || alpha <= 0.02) return;
  const nx = -dy / dist,
    ny = dx / dist;
  const pts = [ax, ay];
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const off = seed(-jitter, jitter) * Math.sin(t * Math.PI);
    pts.push(ax + dx * t + nx * off, ay + dy * t + ny * off);
  }
  pts.push(bx, by);
  save();
  c.globalAlpha *= alpha;
  c.lineCap = c.lineJoin = 'round';
  line(pts, '#ffae1448', width * 3.4);
  line(pts, '#ffe44d', width * 1.25);
  line(pts, '#fffef0', width * 0.58);
  end();
}

// Staggered anatomical arcs connecting pairs of joints cleanly without covering the silhouette.
export function arcChain(pairs, remaining, scale = 1) {
  const now = session.time;
  const low = viewport.lowFX;
  save();
  c.globalAlpha *= clamp(remaining * 5);
  for (let i = 0; i < pairs.length; i++) {
    if (low && i % 2 === 1) continue;
    const [a, b] = pairs[i];
    const rate = 6.5 + (i % 4) * 1.1;
    const cycle = now * rate + i * 0.37;
    const frac = cycle % 1;
    // Brief active crackle window (~52% duty cycle) so arcs dance organically instead of strobing all at once.
    if (frac > 0.54) continue;
    const env = Math.sin((frac / 0.54) * Math.PI);
    const seed = seeded(131 * floor(cycle) + i * 719 + 409);
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const segs = low ? 4 : clamp(Math.round(dist / 36), 4, 7);
    const jitter = Math.min(24 * scale, dist * 0.16);
    boltBetween(a.x, a.y, b.x, b.y, segs, jitter, seed, env * 0.92, 1.65 * scale);
    // Occasional delicate micro-branch off the midpoint on peak discharge.
    if (!low && env > 0.65 && seed(0, 1) > 0.45) {
      const mx = (a.x + b.x) * 0.5,
        my = (a.y + b.y) * 0.5;
      const ang = seed(0, TAU);
      const blen = 22 * scale * seed(0.6, 1.2);
      boltBetween(mx, my, mx + cos(ang) * blen, my + sin(ang) * blen, 3, 7 * scale, seed, env * 0.58, 1.05 * scale);
    }
  }
  end();
}

// Staggered delicate static sparks for compact targets (e.g. Hunter paralysis). Never mutates RNG.
export function sparks(anchors, radius, remaining) {
  const now = session.time;
  const low = viewport.lowFX;
  save();
  c.globalAlpha *= clamp(remaining * 6);
  // One soft ambient static aura around the target instead of overlapping halos on every point.
  if (anchors.length) {
    let cx = 0,
      cy = 0;
    for (const a of anchors) {
      cx += a.x;
      cy += a.y;
    }
    halo(cx / anchors.length, cy / anchors.length, radius * 2.1, '#ffd036', 0.22 + 0.08 * sin(now * 14));
  }
  for (let j = 0; j < anchors.length; j++) {
    if (low && j % 2 === 1) continue;
    const a = anchors[j];
    const phase = now * (7.5 + (j % 3) * 1.2) + j * 0.43;
    const frac = phase % 1;
    if (frac > 0.56) continue;
    const env = Math.sin((frac / 0.56) * Math.PI);
    const seed = seeded(97 * floor(phase) + j * 883 + 711);
    const angle = seed(0, TAU);
    const len = radius * seed(0.75, 1.35);
    const ox = a.x + seed(-radius, radius) * 0.28;
    const oy = a.y + seed(-radius, radius) * 0.28;
    const dx = cos(angle) * len * 0.5,
      dy = sin(angle) * len * 0.5;
    boltBetween(ox - dx, oy - dy, ox + dx, oy + dy, low ? 3 : 4, radius * 0.26, seed, env * 0.9, 1.35);
  }
  end();
}

// Sample rising light from the buff clock. No particles survive the last active frame.
function attackAura(h, low) {
  const age = h.wardSpan - h.ward;
  const count = low ? 12 : 18;
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const phase = (age * (0.88 + (i % 5) * 0.085) + i * 0.618) % 1;
    const angle = i * 7.71 + age * 3.4;
    const x = side * (41 + 14 * sin(angle) + 9 * phase);
    const y = -4 - 135 * phase;
    const length = (i % 3 === 0 ? 8 : 21 + 9 * cos(i * 14)) * (1 - phase * 0.35);
    save(x, y, side * (0.06 + 0.09 * cos(angle)));
    c.globalAlpha *= 0.98 * sin(phase * Math.PI);
    halo(0, 0, 19, '#ff1409', 0.64);
    save(0, 0, 0, 1, length / 10);
    path('M0 -12L3 -4 0 12 -3 -3Z', '#ff1b10', '#ff150c59', 3);
    path('M0 -10L1.15 -4 0 7 -1.15 -3Z', '#fff4bc');
    end();
    end();
  }
}

const body = [
  { x: 0, y: -95 },
  { x: -23, y: -72 },
  { x: 25, y: -70 },
  { x: -17, y: -31 },
  { x: 23, y: -24 },
];
export function hunterConditions(h) {
  if (h.hp <= 0 || !(h.burn || h.poison || h.static || h.dizzy || h.recovery || h.ward)) return;
  const t = session.time,
    low = viewport.lowFX;
  if (h.ward > 0) attackAura(h, low);
  if (h.recovery > 0) {
    save();
    c.globalAlpha *= clamp(h.recovery * 4);
    const pulse = Math.exp(-5 * h.recoveryClock);
    halo(0, -53, 84, '#21ff74', 0.08 + pulse * 0.21);
    for (let i = 0; i < (low ? 9 : 16); i++) {
      const u = (t * (0.39 + 0.05 * (i % 4)) + i * 0.618) % 1;
      const x = (i % 2 ? -1 : 1) * (47 + 17 * sin(i * 15 + t * 2.5) + 15 * u);
      const y = -6 - 139 * u + 4 * sin(5 * t + i);
      const light = sin(Math.PI * u) * (0.78 + 0.22 * sin(t * 8 + i * 4));
      halo(x, y, 13 + 6 * pulse, '#36ff68', light);
      oval(x, y, 3.7 * light, 4 * light, '#32eb71b3');
      oval(x, y, 2.4 * light, 2.9 * light, '#faffae');
    }
    end();
  }
  if (h.burn) {
    save();
    c.globalAlpha *= clamp(h.burn * 3);
    halo(-8, -55, 72, '#ff3f08', 0.27 + 0.1 * sin(t * 15));
    for (let i = 0; i < (low ? 8 : 14); i++) {
      const u = (t * (1.34 + (i % 3) * 0.12) + i * 0.373) % 1;
      const x = sin(i * 32) * 42 + sin(t * 12 + i) * 4;
      const y = -14 - (i % 4) * 13 - 57 * u;
      save(x, y, sin(t * 12 + i) * 0.24, (1 - u * 0.6) * (0.68 + (i % 3) * 0.18));
      c.globalAlpha *= sin(u * Math.PI);
      path(
        'M0 7Q-16 4 -9 -15L-5 -9Q-2 -16 -6 -32Q6 -24 5 -10L9 -18Q16 1 0 7Z',
        grad(0, 7, 0, -32, '#ff9d00', '#ff4814', '#f61c00aa'),
      );
      path('M0 6Q-9 4 -1 -14Q0 -7 4 -5Q9 1 0 6Z', '#fff39b');
      oval(3, -43 - u * 17, 1.6, 3.4, '#ffd964');
      end();
    }
    end();
  }
  if (h.poison) {
    save();
    c.globalAlpha *= clamp(h.poison * 3);
    for (let i = 0; i < (low ? 7 : 12); i++) {
      const u = (t * (0.63 + 0.17 * (i % 3)) + i * 0.417) % 1;
      const x = (i % 2 ? 1 : -1) * (35 + sin(t * 6 + i) * 10 + u * 12);
      const y = -21 - u * 112 - (i % 3) * 6;
      const r = 3 + 4 * sin(u * Math.PI);
      save(x, y);
      c.globalAlpha *= sin(u * Math.PI);
      halo(0, 0, 23, '#b021ff', 0.47);
      oval(0, 0, r, r * 1.07, '#7610afa8', '#ec8dff', 1.6);
      oval(-r * 0.29, -r * 0.42, 1.8, 1.3, '#ffedff');
      oval(6, 10, 2, 2, '#d985ff');
      end();
    }
    end();
  }
  if (h.static > 0) sparks(body, 29, h.static);
  if (h.dizzy > 0) {
    const n = low ? 6 : 9;
    const y = h.action === 'stunned' ? -128 : -151;
    for (let i = 0; i < n; i++) {
      const a = t * 9 + (i * TAU) / n;
      const size = 0.76 + 0.21 * sin(a) + 0.13 * sin(i * 21 + t * 18);
      save(50 * cos(a), y + 10 * sin(a) + 3 * sin(t * 14 + i), a * 1.6, size);
      halo(0, 0, 28, '#ffb016', 0.98);
      poly(
        [0, -14, 4, -5, 14, -4, 6, 3, 9, 13, 0, 8, -9, 13, -6, 3, -14, -4, -4, -5],
        '#ffe136',
        '#632809',
        1.7,
      );
      path('M0 -9L2 -2 8 -2 3 2 5 7 0 4 -5 7 -3 2 -8 -2 -2 -2Z', '#ffffdf');
      end();
    }
  }
}
