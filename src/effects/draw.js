import { feedback, session, viewport } from '../game/state.js';
import { PI, TAU, clamp, cos, min, mix, pow, seeded, sin, smooth } from '../core/math.ts';
import { drawChargeImpact, drawGreatSwordPlunge, drawJudgmentWake } from './greatsword.js';
import { drawSpiritEffect } from './longsword.js';
import { groundImpact } from '../wyvern/skill-art.js';
import { drawHammerImpact } from './hammer.js';
import { drawBowEffect } from './arrows.js';
import { drawDualBladesEffect } from './dualblades.js';
import { drawChargeBladeEffect } from './chargeblade.js';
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

const minorFxTypes = new Set(['dust', 'spark', 'drop', 'leaf', 'shard']);

function drawScars() {
  const low = viewport.lowFX;
  const start = low ? Math.max(0, feedback.scars.length - 18) : 0;
  for (let idx = start; idx < feedback.scars.length; idx++) {
    let a = feedback.scars[idx],
      { x, size, burn, t } = a,
      r = seeded(a.seed);
    save(x, 5, 0, size / 100, 1);
    if (a.lifetime) c.globalAlpha *= 1 - smooth(t / a.lifetime);
    oval(0, 0, 100, 13, '#171720ad');
    if (!burn) {
      const cracks = low ? 6 : 19;
      for (let i = 0; i < cracks; i++) {
        let v = r(0, TAU),
          dx = cos(v) * 82,
          dy = sin(v) * 11;
        poly([dx * 0.64, dy * 0.68, dx, dy - 6, dx * 1.21, dy, dx * 0.91, dy + 3], '#463134', INK, 1.5);
        if (!low) line([dx, dy, dx * 1.2, dy + 4, dx * 1.38, dy * 1.66], '#1c1920', 2);
      }
    } else {
      const tongues = low ? 4 : 10;
      for (let i = 0; i < tongues; i++) {
        let v = r(-82, 80),
          z = r(-5, 10);
        poly([v - 13, z, v + 34, z - 4, v + 16, z + 2, v, z + 3], t < 3 ? '#a83818' : '#271d25');
        if (t < 3) {
          let k = sin(session.time * 12 + i * 11);
          poly([v - 5, z, v + 9 * k, z - 22 - 9 * k, v + 6, z], i % 2 ? '#ffb53ec9' : '#ff5b13bd');
        }
      }
      if (!low && t < 3) halo(0, 1, 46, '#ff5310', 0.55 * (1 - t / 3));
    }
    end();
  }
}

// A tapered strip follows the cutting edge. Layered rim strokes hold their color against bright foliage.
function drawCleave(v, t) {
  let u = 1 - t,
    r = v.size,
    up = v.angle < -0.3,
    k = clamp(u * 3.7 + 0.62),
    low = viewport.lowFX,
    steps = low ? 14 : 32;
  save();
  c.scale(v.dir, up ? -1 : 1);
  c.rotate(up ? 0.15 : v.angle + u * 0.23);
  const arc = (offset, thick, col, alpha) => {
    const rim = [],
      base = [];
    for (let j = 0; j <= steps; j++) {
      let f = j / steps,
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
  if (!low) arc(0.04, 6, '#152336', 0.6);
  c.globalCompositeOperation = 'lighter';
  arc(0.02, v.heavy ? 41 : 22, v.color, 0.93);
  arc(0.015, v.heavy ? 18 : 10, WHITE, 0.97);
  if (!low) {
    arc(0.077, 4, v.color, 0.84);
    arc(-0.13, 6, v.color, 0.9);
  }
  const flecks = low ? (v.heavy ? 8 : 4) : v.heavy ? 20 : 10;
  for (let i = 0; i < flecks; i++) {
    let a = -1.46 + (2.04 * i) / Math.max(1, flecks - 1),
      L = r * (0.96 + u * 0.26 + 0.08 * sin(i * 34));
    c.globalAlpha = t * 0.86;
    save(cos(a) * L, sin(a) * L * (v.light ? 0.74 : 1), a + 0.3);
    poly([-2, -8, 3, 0, 1, 9, -2, 2], v.color);
    end();
  }
  end();
}
function drawMountImpact(v, u) {
  const { beat, dir } = v;
  const hook = beat === 0;
  const finish = beat === 3;
  const color = hook ? '#56ffff' : finish ? '#ff702d' : '#ffc14e';
  const edge = hook ? '#116184' : finish ? '#952032' : '#853335';
  const size = hook ? 87 : finish ? 196 : 88 + 17 * beat;
  const travel = 1 - (1 - u) ** 3;
  const fade = 1 - smooth(u);
  save(0, 0, 0, dir, 1);
  halo(0, 0, size * 0.68, color, 0.75 * fade);
  if (hook || finish) {
    // Broken pressure wave around the anchor and the final wound.
    for (let j = 0; j < 3; j++) {
      const r = size * (0.17 + travel * 0.79);
      const a = (j * TAU) / 3 + 0.62 * travel;
      const arc = [];
      for (let k = 0; k <= 16; k++) {
        const theta = a + k * 0.101;
        arc.push(cos(theta) * r, sin(theta) * r * 0.72);
      }
      line(arc, edge, 8 * fade);
      line(arc, color, 5 * fade);
      line(arc, WHITE, 1.9 * fade);
    }
  }
  if (!hook) {
    const reach = size * (0.72 + 0.59 * travel);
    const w = (finish ? 12 : 7) * fade;
    for (const side of finish ? [-1, 1] : [beat === 2 ? -1 : 1]) {
      save(0, 0, 0.77 * side);
      poly([-reach, 0, 0, -w, reach, 0, 0, w], color, edge, 2 * fade);
      poly([-reach, 0, 0, -w * 0.45, reach, 0, 0, w * 0.45], WHITE);
      end();
    }
  }
  const count = (viewport.lowFX ? 6 : 11) + (finish ? 6 : 0);
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + beat;
    const r = size * (0.25 + travel) * (0.61 + 0.48 * sin(i * 36) ** 2);
    save(cos(a) * r, sin(a) * r * 0.76 + u * u * size * 0.55, a + u * u * 3);
    const len = (finish ? 38 : 21) * fade;
    poly([-len, 0, 1, -4, 10, 0, -1, 4], color, edge, 1.5);
    poly([-len * 0.7, 0, 0, -2, 8, 0], WHITE);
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

function brightLightning(points, width) {
  c.globalCompositeOperation = 'source-over';
  line(points, '#92163260', width * 3.8);
  c.globalCompositeOperation = 'lighter';
  if (!viewport.lowFX) line(points, '#ff17433b', width * 7.2);
  line(points, '#ff0b3a7a', width * 3);
  line(points, '#ff335b', width * 1.3);
  line(points, '#fff0df', width * 0.5);
}

function drawGreatSwordImpact(v, t, skyTop) {
  const age = (1 - t) * v.max;
  const front = smooth(age / 0.2);
  const r = seeded(Math.round(v.x * 9) + v.dir);
  const reach = v.size;
  c.scale(v.dir, 1);
  c.lineJoin = c.lineCap = 'round';
  c.globalAlpha *= t;
  for (let i = 0; i < 5; i++) {
    const sign = i % 2 ? -1 : 1;
    const length = reach * (sign > 0 ? 1 : 0.65) * r(0.56, 1.13) * front;
    const y = r(5, 26) * ((i % 3) - 1);
    const split = [
      0,
      -2,
      sign * length * 0.36,
      y * 0.4 + 5,
      sign * length * 0.67,
      y * 0.7 - 4,
      sign * length,
      y,
    ];
    line(split, '#1a0e19', 13 - 6 * front);
    line(split, '#ff173c', 4.1 - 1.8 * front);
    line(split, '#ffb1aa', 1.25);
    line(
      [split[4], split[5], sign * length * 0.85, y - 11, sign * length * 1.17, y - 15],
      '#8c2031',
      2.1,
    );
  }
  for (let i = 0; i < (viewport.lowFX ? 4 : 8); i++) {
    const d = r(-1, 1);
    const x = d * reach * front * r(0.29, 0.85);
    const lift = Math.sin(PI * smooth(age / 0.34)) * r(21, 76);
    const size = r(5, 15);
    poly(
      [x - size, -lift + 4, x + size * 0.3, -lift - size, x + size, -lift + 1, x + 2, -lift + 7],
      i % 2 ? '#5d3536' : '#845752',
      '#1c141d',
      2.3,
    );
    line(
      [x - size * 0.64, -lift + 2, x + size * 0.24, -lift - size + 2, x + size * 0.7, -lift + 1],
      '#ff5c59',
      1.75,
    );
  }
  const strike = clamp(1 - age / 0.4);
  if (!strike) return;
  c.globalAlpha = strike * (0.9 + 0.1 * sin(age * 67));
  const height = Math.max(820, v.y - skyTop + 75);
  const meeting = [12, -height * 0.19];
  // Keep all three bolts visible in both quality modes and join them above the blade tip.
  for (const side of [-1, 0, 1]) {
    const branch = [];
    for (const [i, progress] of [0, 0.17, 0.26, 0.39, 0.53, 0.62, 0.76, 0.9].entries()) {
      const spread = (1 - progress) ** 1.26;
      const x = mix(side * 342, meeting[0], 1 - spread) + (i % 2 ? 1 : -1) * r(16, 46) * spread;
      branch.push(x, mix(-height, meeting[1], progress));
    }
    branch.push(...meeting);
    brightLightning(branch, 2 + (side === 0 ? 8.4 : 6.8) * strike);
  }
  const bolt = [...meeting, -27, -height * 0.145, 14, -height * 0.105, -8, -height * 0.049, 0, 0];
  brightLightning(bolt, 3 + 13 * strike);
  halo(meeting[0], meeting[1], 104, '#ff173c', 0.83);
  halo(0, -8, 145, '#ff1847', 0.92);
  halo(0, -8, 48, '#ffe1be', 0.89);
  oval(0, 1, 24 + 112 * front, 4 + 14 * front, null, '#ffbdab', 2 + 6 * strike);
}

function drawEffects(skyTop = -750) {
  const low = viewport.lowFX;
  let skipMinor = 0;
  if (low && feedback.fx.length > 55) {
    let minorCount = 0;
    for (let v of feedback.fx) if (minorFxTypes.has(v.type)) minorCount++;
    skipMinor = Math.max(0, minorCount - 55);
  }
  for (let v of feedback.fx) {
    if (skipMinor > 0 && minorFxTypes.has(v.type)) {
      skipMinor--;
      continue;
    }
    let t = clamp(v.life / v.max),
      u = 1 - t,
      l = v.size;
    save(v.x, v.y);
    c.globalAlpha = min(1, t * 2.5);
    if (v.type === 'terrainImpact') groundImpact(v, u);
    else if (v.type === 'bow') {
      drawBowEffect(v, u);
    } else if (v.type === 'longSword') {
      drawSpiritEffect(v);
    } else if (v.type === 'dualBlades') {
      drawDualBladesEffect(v);
    } else if (v.type === 'chargeBlade') {
      drawChargeBladeEffect(v);
    } else if (v.type === 'hammer') {
      drawHammerImpact(v, u);
    } else if (v.type === 'mount') {
      drawMountImpact(v, u);
    } else if (v.type === 'greatImpact') {
      drawJudgmentWake(v, u * v.max);
      drawGreatSwordImpact(v, t, skyTop);
    } else if (v.type === 'greatPlunge') {
      drawGreatSwordPlunge(v, t);
    } else if (v.type === 'chargeImpact') {
      drawChargeImpact(v, t);
    } else if (v.type === 'dust') {
      c.globalAlpha = t * 0.5;
      oval(0, 0, l * (1 + u), l * (0.58 + u), v.color);
    } else if (v.type === 'shard') {
      c.rotate(v.angle + u * 9);
      poly([-l, -l * 0.3, 0, -l * 0.57, l, -l * 0.1, -l * 0.24, l * 0.74], v.color, INK, 1.8);
    } else {
      c.globalCompositeOperation = 'lighter';
      if (v.type === 'cross') {
        c.rotate(v.angle);
        if (!low) {
          c.globalAlpha *= 0.42;
          poly([-l * 1.15, 0, -14, -13 * t, l * 1.15, 0, 14, 13 * t], v.color);
          c.globalAlpha = min(1, t * 2.5);
        }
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
        if (!low) halo(0, 0, 14, '#38ff93', 0.4);
      }
      if (v.type === 'star') {
        c.rotate(u * 0.36);
        const rays = low ? 8 : 18;
        const stepAngle = TAU / rays;
        for (let i = 0; i < rays; i++) {
          c.rotate(stepAngle);
          poly([-5, 0, 0, -l * t * (i % 3 ? 0.55 : 1.3), 5, 0], v.color);
        }
        halo(0, 0, l, '#fff7ba', t);
      }
    }
    end();
  }
  if (feedback.wave) {
    const waveCount = low ? 2 : 4;
    for (let i = 0; i < waveCount; i++) {
      let t = feedback.wave.t - i * 0.092;
      if (t <= 0 || t >= 0.67) continue;
      save(feedback.wave.x, feedback.wave.y);
      c.globalAlpha = 1 - t / 0.67;
      oval(0, 0, t * 1320, t * 965, null, '#fff9d6a8', 12 - 11 * t);
      if (!low) oval(0, 0, t * 1320 + 10, t * 965 + 10, null, '#ff59285c', 6);
      end();
    }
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
