import { PI, TAU, cos, mix, sin } from '../core/math.ts';
import { c, end, halo, line, oval, poly, save } from '../core/canvas.js';
import { viewport } from '../game/state.js';

function energyRing(age, life, from, to, flat, width, color, core) {
  if (age < 0 || age >= life) return;
  const t = age / life;
  const r = mix(from, to, 1 - (1 - t) ** 2.4);
  const w = width * (1 - t * 0.8);
  save();
  c.globalAlpha *= (1 - t) * 0.85;
  oval(0, 0, r, r * flat, null, color, w);
  oval(0, 0, r, r * flat, null, core, w * 0.36);
  end();
}

function starburst(age, life, size, rays, mid, core) {
  if (age < 0 || age >= life) return;
  const t = age / life;
  const reach = size * (0.4 + sin(t * PI) * 0.9);
  const alpha = 1 - t ** 1.5;
  halo(0, 0, reach, mid, alpha * 0.68);
  halo(0, 0, reach * 0.4, core, alpha * 0.77);
  save(0, 0, 0.065);
  c.globalAlpha *= alpha;
  for (let i = 0; i < rays; i++) {
    const long = i % 2 === 0 || rays === 4;
    const a = (i / rays) * TAU;
    const r = reach * (long ? 1.52 : 0.83);
    const w = (long ? 6.5 : 3.8) * (1 - 0.56 * t);
    poly([-sin(a) * w, cos(a) * w, cos(a) * r, sin(a) * r, sin(a) * w, -cos(a) * w], long ? core : mid);
  }
  end();
}

function drawInflow(time, level, ground, mid, outer, core) {
  const count = viewport.lowFX ? 6 : 12;
  const radius = 155 + 29 * level;
  const opacity = c.globalAlpha;
  for (let i = 0; i < count; i++) {
    const progress = (time * (2.8 + 0.47 * level) + i / count) % 1;
    const tail = Math.max(0, progress - 0.23);
    const direction = (i / count) * TAU + 0.23 * sin(i * 5);
    const points = [];
    for (let j = 0; j <= 5; j++) {
      const t = mix(tail, progress, j / 5);
      const angle = direction + t * (i % 2 ? 0.64 : -0.64);
      const reach = radius * (1 - t ** 1.65);
      points.push(cos(angle) * reach, Math.min(ground, sin(angle) * reach * 0.79));
    }
    const strength = opacity * sin(progress * PI) ** 0.7;
    c.globalAlpha = strength * 0.48;
    line(points, outer, 5 + level * 2);
    c.globalAlpha = strength;
    line(points.slice(4), i % 3 ? mid : core, 1.2 + level * 0.54);
  }
  c.globalAlpha = opacity;
  halo(0, 0, 54 + level * 11, mid, 0.38 + level * 0.09);
}

export { drawInflow, energyRing, starburst };
