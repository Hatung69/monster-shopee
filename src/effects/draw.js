import { feedback, session } from '../game/state.js';
import { PI, TAU, clamp, cos, min, mix, pow, seeded, sin, smooth } from '../core/math.ts';
import {
  INK,
  UI_FONT,
  WHITE,
  c,
  end,
  halo,
  label,
  line,
  oval,
  path,
  poly,
  rect,
  save,
} from '../core/canvas.js';

function drawScars() {
  for (let a of feedback.scars) {
    let { x, size, burn, t } = a,
      r = seeded(a.seed);
    save(x, 5, 0, size / 100, 1);
    oval(0, 0, 100, 13, '#171720ad');
    if (!burn) {
      for (let i = 0; i < 19; i++) {
        let v = r(0, TAU),
          dx = cos(v) * 82,
          dy = sin(v) * 11;
        poly([dx * 0.64, dy * 0.68, dx, dy - 6, dx * 1.21, dy, dx * 0.91, dy + 3], '#463134', INK, 1.5);
        line([dx, dy, dx * 1.2, dy + 4, dx * 1.38, dy * 1.66], '#1c1920', 2);
      }
    } else {
      for (let i = 0; i < 10; i++) {
        let v = r(-82, 80),
          z = r(-5, 10);
        poly([v - 13, z, v + 34, z - 4, v + 16, z + 2, v, z + 3], t < 3 ? '#a83818' : '#271d25');
        if (t < 3) {
          let k = sin(session.time * 12 + i * 11);
          poly([v - 5, z, v + 9 * k, z - 22 - 9 * k, v + 6, z], i % 2 ? '#ffb53ec9' : '#ff5b13bd');
        }
      }
      if (t < 3) halo(0, 1, 46, '#ff5310', 0.55 * (1 - t / 3));
    }
    end();
  }
}

// A tapered strip follows the cutting edge. Layered rim strokes hold their color against bright foliage.
function drawCleave(v, t) {
  let u = 1 - t,
    r = v.size,
    up = v.angle < -0.3,
    k = clamp(u * 3.7 + 0.62);
  save();
  c.scale(v.dir, up ? -1 : 1);
  c.rotate(up ? 0.15 : v.angle + u * 0.23);
  const arc = (offset, thick, col, alpha) => {
    const rim = [],
      base = [];
    for (let j = 0; j <= 32; j++) {
      let f = j / 32,
        a = mix(-1.96 + u * 0.84, 0.73 + (1 - t) * 0.31, k * f),
        w = sin(PI * f) ** 0.8;
      let len = r * (1 + offset + 0.069 * u + 0.052 * w);
      let x = cos(a) * len,
        y = sin(a) * len * (v.light ? 0.74 : 1);
      rim.push(x, y);
      base.unshift(x - cos(a) * w * thick * t, y - sin(a) * w * thick * t);
    }
    c.globalAlpha = t * alpha;
    poly([...rim, ...base], col);
  };
  c.globalCompositeOperation = 'source-over';
  arc(0.02, v.heavy ? 72 : 44, v.color, 0.34);
  arc(0.04, 6, '#152336', 0.6);
  c.globalCompositeOperation = 'lighter';
  arc(0.02, v.heavy ? 41 : 22, v.color, 0.93);
  arc(0.015, v.heavy ? 18 : 10, WHITE, 0.97);
  arc(0.077, 4, v.color, 0.84);
  arc(-0.13, 6, v.color, 0.9);
  for (let i = 0; i < (v.heavy ? 20 : 10); i++) {
    let a = -1.46 + (2.04 * i) / (v.heavy ? 19 : 9),
      L = r * (0.96 + u * 0.26 + 0.08 * sin(i * 34));
    c.globalAlpha = t * 0.86;
    save(cos(a) * L, sin(a) * L * (v.light ? 0.74 : 1), a + 0.3);
    poly([-2, -8, 3, 0, 1, 9, -2, 2], v.color);
    end();
  }
  end();
}
function contactFlash(v, t) {
  save();
  c.rotate(v.angle);
  let size = v.size * (1 + (1 - t) * 0.42);
  c.globalCompositeOperation = 'source-over';
  for (let j = 0; j < 11; j++) {
    let len = size * (0.5 + 0.46 * sin(j * 68) ** 2);
    save(0, 0, j * 0.571);
    c.globalAlpha = t * 0.68;
    poly([0, -len, -5 * t, -len * 0.29, 0, 0, 6 * t, -len * 0.34], v.color);
    end();
  }
  c.globalCompositeOperation = 'lighter';
  halo(0, 0, size * 0.62, v.color, t * 0.79);
  c.globalAlpha = t;
  for (let j = 0; j < 4; j++) {
    c.rotate(PI / 2);
    poly([0, 0, -6 * t, -12, 0, -size * t, 6 * t, -12], WHITE);
  }
  end();
}
function drawEffects() {
  for (let v of feedback.fx) {
    let t = clamp(v.life / v.max),
      u = 1 - t,
      l = v.size;
    save(v.x, v.y);
    c.globalAlpha = min(1, t * 2.5);
    if (v.type === 'dust') {
      c.globalAlpha = t * 0.5;
      oval(0, 0, l * (1 + u), l * (0.58 + u), v.color);
    } else if (v.type === 'shard') {
      c.rotate(v.angle + u * 9);
      poly([-l, -l * 0.3, 0, -l * 0.57, l, -l * 0.1, -l * 0.24, l * 0.74], v.color, INK, 1.8);
    } else {
      c.globalCompositeOperation = 'lighter';
      if (v.type === 'cross') {
        c.rotate(v.angle);
        c.shadowColor = v.color;
        c.shadowBlur = 14;
        poly([-l, 0, -10, -7 * t, l, 0, 10, 7 * t], v.color);
        poly([-l, 0, 0, -3 * t, l, 0, 0, 3 * t], WHITE);
      }
      if (v.type === 'ring')
        oval(0, 0, l * pow(u, 0.7), l * v.ys * pow(u, 0.7), null, v.color, 2 + t * 5);
      if (v.type === 'slash') drawCleave(v, t);
      if (v.type === 'contact') contactFlash(v, t);
      if (v.type === 'leaf') {
        c.globalCompositeOperation = 'source-over';
        c.rotate(v.angle + u * 5.4);
        c.scale(l / 16, (l / 16) * sin(u * 12 + v.angle));
        path('M-21 2Q-8 -15 20 -2Q0 14 -21 2Z', v.color, '#224c26', 1.25);
        path('M-21 2Q-8 -15 20 -2Z', '#fff7946b');
      }

      if (v.type === 'drop') oval(0, 0, l * 0.65, l * 1.56, '#b6f5ff');
      if (v.type === 'spark') {
        c.rotate(Math.atan2(v.vy, v.vx));
        poly([-l * 4 * t, 0, 0, -l * 0.42, l, 0, 0, l * 0.42], v.color);
      }
      if (v.type === 'heal') {
        rect(-l, -1, l * 2, 2, v.color);
        rect(-1, -l, 2, l * 2, v.color);
        halo(0, 0, 14, '#38ff93', 0.4);
      }
      if (v.type === 'star') {
        c.rotate(u * 0.36);
        for (let i = 0; i < 18; i++) {
          c.rotate(PI / 9);
          poly([-5, 0, 0, -l * t * (i % 3 ? 0.55 : 1.3), 5, 0], v.color);
        }
        halo(0, 0, l, '#fff7ba', t);
      }
    }
    end();
  }
  if (feedback.wave)
    for (let i = 0; i < 4; i++) {
      let t = feedback.wave.t - i * 0.092;
      if (t <= 0 || t >= 0.67) continue;
      save(feedback.wave.x, feedback.wave.y);
      c.globalAlpha = 1 - t / 0.67;
      oval(0, 0, t * 1320, t * 965, null, '#fff9d6a8', 12 - 11 * t);
      oval(0, 0, t * 1320 + 10, t * 965 + 10, null, '#ff59285c', 6);
      end();
    }
}

function damageText() {
  for (let n of feedback.numbers) {
    let t = n.t,
      s = (1 + 0.35 * sin(clamp(t * 5) * PI)) * (1 - 0.22 * smooth((t - 0.54) * 3));
    save(n.x + n.dx * t, n.y - 109 * t - 24 * sin(PI * t), -0.054, s);
    c.globalAlpha = clamp((0.9 - t) * 4);
    if (n.star && t < 0.29) {
      c.globalAlpha *= 0.64 * (1 - t / 0.29);
      for (let j = 0; j < 11; j++) {
        save(0, -11, j * 0.571);
        poly([0, -20, 5, -24, 0, -66 - (j % 2) * 14, -4, -28], n.color);
        end();
      }
      c.globalAlpha = 1;
    }
    label(n.value, 0, 0, n.size, n.color, 'center', 'italic 900 ', UI_FONT, 5);
    end();
  }
}

// Telegraphs are split into ground markings and foreground effects.

export { drawScars, drawEffects, damageText };
