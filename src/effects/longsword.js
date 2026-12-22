import { longSword } from '../content/weapons.ts';
import { c, end, grad, halo, oval, poly, rect, save } from '../core/canvas.js';
import { PI, TAU, clamp, cos, mix, sin, smooth } from '../core/math.ts';
import { session, viewport } from '../game/state.js';

function drawIaiScreenCut(cut, sx, sy, zoom) {
  if (!cut) return;
  const { W, H, lowFX } = viewport;
  const x = clamp(sx + cut.x * zoom, W * 0.12, W * 0.88);
  const y = clamp(sy + cut.y * zoom, H * 0.12, H * 0.86);
  const strength = clamp(cut.life / longSword.iai.screenCutTime) ** 1.5;
  const glow = (0.6 + 0.4 * strength) * clamp(H * 0.041, 16, 34);
  const edge = 1 + 3.5 * strength;
  save(0, y);
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = strength * 0.84;
  rect(
    0,
    -glow,
    W,
    2 * glow,
    grad(0, -glow, 0, glow, '#93cbff00', '#bde5ff31', '#e5f6ffba', '#bde5ff31', '#93cbff00'),
  );
  if (!lowFX) halo(x, 0, glow * 2.55, '#c5ebff', 0.68);
  c.globalAlpha = strength;
  poly(
    [
      0,
      -0.7,
      x * 0.57,
      -edge * 0.48,
      x,
      -edge,
      x + (W - x) * 0.55,
      -edge * 0.37,
      W,
      -0.65,
      W,
      0.65,
      x + (W - x) * 0.55,
      edge * 0.4,
      x,
      edge,
      x * 0.57,
      edge * 0.46,
      0,
      0.7,
    ],
    grad(0, 0, W, 0, '#e9f7ffae', '#ffffff', '#e9f7ffae'),
  );
  end();
}

function drawLongSwordTrail(hunter, trail) {
  if (!trail || trail.points.length < 2) return;
  const { points, level, width, released, flat } = trail;
  const palette = longSword.palette[level];
  const fade = released == null ? 1 : 1 - smooth((session.time - released) / 0.17);
  if (fade <= 0) return;
  const outer = [];
  const bands = [];
  const last = points.length - 1;
  for (let i = 0; i <= last; i++) {
    if (viewport.lowFX && i % 2 && i !== last) continue;
    const point = points[i];
    const t = i / last;
    const strength = 1 - smooth((session.time - point.time) / longSword.trailLife);
    const widthAt = width * (0.04 + 0.96 * sin(PI * t) ** 0.6) * strength * (0.47 + 0.53 * t);
    const inset = widthAt / Math.max(1, point.length);
    const x = (point.x - hunter.x) * hunter.f;
    const y = point.y - hunter.y;
    outer.push(x, y);
    const dx = flat ? 0.13 * widthAt : (point.gx - point.x) * hunter.f * inset;
    const dy = flat ? -0.6 * widthAt : (point.gy - point.y) * inset;
    bands.push({ x, y, dx, dy });
  }
  save();
  const alpha = c.globalAlpha * fade;
  const base = viewport.lowFX
    ? palette.rim
    : grad(outer[0], outer[1], outer.at(-2), outer.at(-1), palette.shadow, palette.rim, palette.mid);
  const layers = [
    { color: base, scale: 1.18, alpha: 0.67 },
    { color: palette.mid, scale: 0.76, alpha: 0.79 },
    { color: palette.core, scale: 0.23, alpha: 0.93 },
  ];
  for (const layer of layers) {
    c.globalAlpha = alpha * layer.alpha;
    const edge = outer.slice();
    for (let i = bands.length - 1; i >= 0; i--) {
      const { x, y, dx, dy } = bands[i];
      edge.push(x + dx * layer.scale, y + dy * layer.scale);
    }
    poly(edge, layer.color);
  }
  if (!viewport.lowFX) {
    for (const [start, end, depth] of [
      [0.11, 0.73, 0.9],
      [0.31, 0.94, 0.46],
    ]) {
      const streak = [];
      for (let i = Math.floor(start * last); i <= Math.floor(end * last); i++) {
        const { x, y, dx, dy } = bands[i];
        const t = i / last;
        const inset = depth * (0.87 + 0.13 * sin(t * PI));
        streak.push(x + dx * inset, y + dy * inset);
      }
      c.globalAlpha = alpha * 0.64;
      poly(streak, null, palette.core, 1.65, false);
    }
    if (released == null) {
      c.globalAlpha = alpha;
      halo(outer.at(-2), outer.at(-1), 33, palette.mid, 0.44);
    }
  }
  end();
}

function razorCut(age, x, y, angle, length, width, life, palette, bright = false) {
  if (age < 0 || age >= life) return;
  const fade = 1 - smooth(age / life);
  const span = length * mix(0.47, 1, smooth(age / 0.052));
  const w = width * (0.15 + 0.85 * fade);
  save(x, y, angle);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = fade * 0.61;
  poly(
    [-span * 1.04, 2, -span * 0.21, -w * 1.38, span * 1.045, -4, span * 0.21, w * 1.22],
    palette.shadow,
  );
  c.globalAlpha = fade * 0.87;
  poly(
    [-span, 1, -span * 0.18, -w, span, -2, span * 0.19, w],
    grad(-span, 0, span, 0, palette.rim, palette.mid, palette.rim),
  );
  if (bright) {
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = fade * 0.49;
    poly([-span, 0, -span * 0.19, -w * 0.58, span, -2, span * 0.16, w * 0.49], palette.mid);
  }
  c.globalAlpha = fade;
  poly([-span, 0, -span * 0.14, -w * 0.25, span, -2, span * 0.13, w * 0.3], palette.core);
  if (!viewport.lowFX && age < 0.17) {
    halo(0, 0, 38 + width, palette.mid, (bright ? 0.72 : 0.47) * (1 - age / 0.17));
    for (let i = 0; i < 8; i++) {
      const px = sin(i * 16 + angle) * span * (0.22 + age * 2.5);
      const py = sin(i * 11 + angle) * (w + age * 125);
      poly([px - 7, py, px, py - 1.75, px + 3, py, px, py + 1.75], palette.mid);
    }
  }
  end();
}

const iaiAngles = [-0.42, 0.29, -0.075];
const helmAngles = [-0.86, 0.57, -0.15, 1.05, -0.53, 0.25, -0.045];

function groundWave(age, size, width, palette) {
  if (age < 0 || age >= 0.46) return;
  const u = age / 0.46;
  const r = mix(20, size, 1 - (1 - u) ** 2.6);
  save();
  c.globalAlpha = (1 - u) ** 1.25;
  oval(0, -2, r, r * 0.2, null, palette.rim, width * (1 - 0.78 * u));
  oval(0, -4, r * 0.98, r * 0.2, null, palette.core, 1.5 + 2.8 * (1 - u));
  end();
}

function drawSpiritEffect(v) {
  const age = v.max - v.life;
  const palette = longSword.palette[clamp(v.level, 0, 3)];
  c.scale(v.dir, 1);
  c.globalCompositeOperation = 'lighter';
  if (v.move === 'round') {
    if (v.tipX != null && age < 0.19)
      halo((v.tipX - v.x) * v.dir, v.tipY - v.y, v.wide ? 59 : 39, palette.mid, 0.74 * (1 - age / 0.19));
    if (v.levelUp) {
      c.globalAlpha = 0.8 * (1 - smooth(age / 0.39));
      const radius = mix(31, 163, smooth(age / 0.37));
      oval(-12, 56 - age * 115, radius, radius * 0.23, null, palette.mid, 1.5 + 4 * (1 - age / v.max));
    }
  } else if (v.move === 'iai') {
    razorCut(age - 0.07, 111, -6, -0.085, 307, 29, 0.37, palette);
    const cutX = (v.cutX - v.x) * v.dir,
      cutY = v.cutY - v.y;
    for (const [i, angle] of iaiAngles.entries()) {
      const final = i === iaiAngles.length - 1;
      razorCut(
        age - 0.21 - i * 0.084,
        cutX + 37 + (i - 1) * 24,
        cutY + (i - 1) * 21,
        angle,
        final ? 282 : 189,
        final ? 34 : 21,
        final ? 0.4 : 0.31,
        palette,
      );
    }
  } else if (v.move === 'dive') {
    const fade = 1 - smooth(age / 0.27);
    const fall = mix(-123, -v.y, smooth(age / 0.24));
    const count = viewport.lowFX ? 3 : 7;
    c.globalAlpha = 0.64 * fade;
    for (let i = 0; i < count; i++) {
      const x = 99 + sin(i * 33) * 86;
      const y = fall + sin(i * 17) * 64;
      const height = 76 + (i % 3) * 56;
      poly(
        [x - 29, y - height, x + 3, y - 43, x + 12, y, x - 5, y - 53],
        i % 3 ? palette.rim : palette.core,
      );
    }
  } else if (v.move === 'plungeAir') {
    // Tip-anchored Spirit flash & crisp downward air-shear needles right off the katana tip
    // (the main curved crescent ribbon is drawn directly along the live blade tip by drawLongSwordTrail).
    const u = clamp(age / v.max);
    const fade = 1 - smooth(u);
    const travel = 1 - (1 - u) ** 2.2;
    save(0, 44 * travel);
    c.globalCompositeOperation = 'lighter';
    halo(0, 0, (54 + 16 * travel) * fade, palette.mid, 0.72 * fade);
    razorCut(age, 0, 0, 0.62, 118, 12, Math.min(0.22, v.max), palette, true);
    for (let i = -1; i <= 1; i++) {
      const ox = i * 18;
      const h = (84 + (i === 0 ? 32 : 0)) * (0.45 + 0.55 * travel);
      c.globalAlpha = fade * (i === 0 ? 0.78 : 0.44);
      poly([ox - 3, -h, ox + 1.5, -h * 0.3, ox + 7, 16, ox - 1.5, -h * 0.35], i === 0 ? palette.core : palette.mid);
    }
    end();
  } else if (v.move === 'helm' || v.move === 'plunge') {
    const helm = v.move === 'helm';
    groundWave(age, helm ? 254 : 182, helm ? 13 : 8.5, palette);
    groundWave(age - 0.065, helm ? 211 : 138, helm ? 8 : 5, palette);
    const flash = 1 - smooth(age / (helm ? 0.29 : 0.24));
    const scale = helm ? 1 : 0.68;
    if (flash > 0) {
      save(0, 0, 0, scale);
      c.globalAlpha = flash;
      halo(0, -13, 108, palette.mid, 0.82);
      poly(
        [-94, -5, -41, -43, -55, -149, -8, -87, 28, -233, 38, -79, 67, -49, 85, -6],
        grad(0, 0, 0, -225, palette.core, palette.mid, palette.rim + '00'),
      );
      poly([-32, -5, -13, -58, 16, -132, 13, -45, 38, -5], palette.core);
      end();
    }
    if (!helm) {
      // Crisp samurai diagonal razor-cut flash centered directly on the buried katana tip.
      razorCut(age - 0.02, 0, -28, -0.58, 224, 20, 0.34, palette, true);
      if (!viewport.lowFX) razorCut(age - 0.06, 6, -22, 0.34, 158, 13, 0.26, palette);
      return;
    }
    for (const [i, angle] of helmAngles.entries()) {
      const final = i === helmAngles.length - 1;
      razorCut(
        age - 0.14 - i * 0.053,
        sin((i * TAU) / 5) * 43 + 29,
        -106 + cos(i * 7) * 34,
        angle,
        final ? 408 : 203 + i * 19,
        final ? 45 : 20 + i * 3,
        final ? 0.44 : 0.29,
        palette,
        true,
      );
    }
  }
}

export { drawSpiritEffect, drawLongSwordTrail, drawIaiScreenCut };
