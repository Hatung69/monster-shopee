import { hammer } from '../content/weapons.ts';
import { c, end, grad, halo, line, oval, poly, save } from '../core/canvas.js';
import { PI, TAU, abs, clamp, cos, mix, sin, smooth } from '../core/math.ts';
import { rockProfiles, rockFrame } from '../combat/meteor.js';
import { feedback, session, viewport } from '../game/state.js';

// Ground grains arc up into the vortex. Every path ends at the eye in head space.
function suctionDust(time, ground, level) {
  const count = viewport.lowFX ? 18 : 36;
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? -1 : 1;
    const t = (time * (0.73 + 0.22 * sin(i * 54)) + 0.618 * i) % 1;
    const approach = 1 - t ** 1.6;
    const x = side * (185 + 15 * level + 59 * cos(31 * i)) * approach;
    const height = 15 + 41 * sin(7 * i) ** 2;
    const y = ground * (1 - t ** 3) - height * sin(PI * t * t);
    save(x, y, -side * t * t * 0.88);
    c.globalAlpha *= sin(t * PI) ** 0.7;
    if (i % 3 === 0) {
      const size = 20 + 14 * sin(i * 4) ** 2;
      c.scale(2.25, 0.7);
      const mist = c.createRadialGradient(0, 0, 0, 0, 0, size);
      mist.addColorStop(0, '#fff3c9d9');
      mist.addColorStop(0.5, '#eab3769e');
      mist.addColorStop(1, '#a9705100');
      oval(0, 0, size, size, mist);
    } else {
      c.rotate(side * t * 9);
      const s = 0.55 + 0.63 * sin(i * 15) ** 2;
      c.scale(s, s);
      poly([-4, 0, -1, -3, 4, -1, 2, 3, -3, 2], '#a67040', '#5d3435', 1);
      line([-3, 0, -1, -2, 3, -1], '#ffe1a6', 1.5);
    }
    end();
  }
}

// Sweep tapered bands inward along curved paths. Compress the lower arcs to follow the floor.
function windStream(time, level, ground, tint, i) {
  const cycle = time * (0.84 + 0.18 * cos(i * 7)) + 0.618 * i;
  const t = cycle % 1;
  const span = 0.32 + 0.16 * sin(i * 3.7) ** 2;
  const radius = 194 + 18 * level + 38 * cos(i * 1.45);
  const angle = i < 6 ? -PI - 1.23 + 0.59 * i + 0.24 * sin(time + i) : 2.4 * i + 0.38 * time;
  const width = (i % 3 === 0 ? 12 : 5) + level * 1.8;
  const segments = viewport.lowFX ? 12 : 24;
  const edge = [],
    inner = [],
    center = [];
  for (let j = 0; j <= segments; j++) {
    const f = j / segments;
    const u = clamp(t * (1 + span) - span * (1 - f));
    const a = angle + u * (1.54 + 0.63 * sin(i * 9)) + u * u * 1.3;
    const r = radius * (1 - u ** 1.4);
    const w = width * sin(PI * f) ** 0.85 * (1 - 0.58 * u);
    const x = cos(a),
      y = sin(a) * 0.83;
    const h = y * r;
    const py = h > 0 ? ground * Math.tanh(h / ground) : h;
    edge.push(x * (r + w), py + y * w);
    inner.push(x * (r - w), py - y * w);
    center.push(x * r, py);
  }
  for (let j = inner.length - 2; j >= 0; j -= 2) edge.push(inner[j], inner[j + 1]);
  save();
  c.globalAlpha *= sin(t * PI) ** 0.8;
  const stream = grad(
    center[0],
    center[1],
    center.at(-2),
    center.at(-1),
    tint + '00',
    tint + (level === 3 ? 'df' : 'b7'),
    level === 3 ? '#ff6c43ed' : '#fffcdfcd',
  );
  poly(edge, stream);
  line(center, stream, 2.8);
  c.globalCompositeOperation = 'lighter';
  line(center.slice(segments), level === 3 ? '#ff402a' : '#fffcea', 1.6);
  end();
}

function chargeAura(h, tint, ground) {
  const { level, at } = h;
  if (!level) return;
  const { second, full } = hammer.golf;
  // Integrate the three speeds without resetting any stream at a level boundary.
  const time = at * 1.62 + Math.max(0, at - second) * 0.48 + Math.max(0, at - full) * 0.55;
  const floor = Math.max(1, ground);
  suctionDust(time, floor, level);
  const count = (viewport.lowFX ? 9 : 14) + level * 2;
  c.lineJoin = c.lineCap = 'round';
  for (let i = 0; i < count; i++) windStream(time, level, floor, tint, i);
  const age = at - (level === 3 ? full : level === 2 ? second : 0);
  const pulse = 0.5 + 0.5 * cos(at * 14);
  const flash = (1 - smooth(age / 0.32)) * smooth(age / 0.045);
  save();
  if (level === 3) c.globalAlpha *= 0.8;
  save();
  const aura = c.createRadialGradient(0, 0, 25, 0, 0, 136 + level * 9);
  aura.addColorStop(0, tint + 'c4');
  aura.addColorStop(0.47, tint + (level === 3 ? 'df' : '70'));
  aura.addColorStop(0.71, level === 3 ? '#9210e880' : tint + '35');
  aura.addColorStop(1, tint + '00');
  c.globalAlpha *= 0.76 + 0.2 * pulse;
  oval(0, 0, 168, 168, aura);
  end();
  halo(0, 0, 128 + level * 9, tint, 0.22 + level * 0.07 + 0.55 * flash);
  if (level === 3) {
    halo(-49, -54, 106, '#ac17ff', 0.42 + 0.17 * pulse);
    halo(57, -25, 109, '#ff101a', 0.58 + 0.26 * pulse);
  }
  end();
  if (flash > 0) {
    save();
    c.globalAlpha *= flash;
    const rays = viewport.lowFX ? 7 : 13;
    for (let j = 0; j < rays; j++) {
      const a = (j / rays) * TAU + age * 0.9;
      const reach = (105 + level * 18 + 42 * cos(55 * j) ** 2) * (0.72 + 0.42 * smooth(age / 0.18));
      save(0, 0, a);
      poly([13, 0, 61, -10, reach, 0, 61, 10], tint);
      poly([19, 0, 65, -3, reach * 0.91, 0, 65, 3], '#fff9ea');
      end();
    }
    end();
  }
}

// Polar strip ending at the maul face. Signed travel reverses the trail on an uppercut.
function wake(span, radius, width, fill, rough = 0) {
  const count = viewport.lowFX ? 22 : 44;
  const pts = [];
  for (let side of [-1, 1]) {
    for (let i = 0; i <= count; i++) {
      const t = side < 0 ? i / count : 1 - i / count;
      const a = -span * (1 - t);
      const spread = t * (1.65 - 0.65 * t);
      const r = radius + side * width * spread + rough * spread * sin(i * 8.32 + session.time * 36);
      pts.push(cos(a) * r, sin(a) * r);
    }
  }
  poly(pts, fill);
}

function drawHammer(h, q, grip) {
  const meteor = q.action === 'meteor';
  const counter = q.action === 'golf' && h.pre;
  const color = counter ? '#fff0ac' : q.glow;
  save(grip.x, grip.y, q.gun);
  const head = hammer.head * q.size * q.hammerReach;
  if (q.charge) {
    c.translate(head, 0);
    c.rotate(-q.gun);
    chargeAura(h, color, -h.y - grip.y - sin(q.gun) * head - 3);
  } else {
    const arc = q.hammerArc;
    const beat = q.action === 'pound' ? hammer.combo[h.combo - 1] : null;
    const golf = q.action === 'golf';
    const extent = beat ? beat.width : meteor || counter ? 78 : 52 + 7 * h.level;
    const width = extent * clamp(abs(arc) * 1.4);
    c.globalAlpha *= clamp(abs(arc) * 1.6) * (golf ? clamp((h.at / h.duration - 0.1) / 0.07) : 1);
    const radius = golf ? 158 : head;
    c.translate(head - radius, 0);
    const body = beat
      ? grad(0, -145, 0, 130, beat.color + '77', beat.core, beat.core)
      : grad(0, -145, 0, 130, '#6a1caebb', '#371454dd', '#bc4dffb3');
    wake(arc, radius, width, body);
    wake(arc * 0.94, radius + width * 0.33, width * 0.53, beat ? beat.color + '66' : '#c55aff99');
    if (beat && h.combo > 1) {
      wake(arc * 0.97, radius - width * 0.14, width * 0.39, beat.core, 3);
      wake(arc * 0.7, radius + width * 1.17, h.combo, beat.color);
    }
    c.globalCompositeOperation = 'lighter';
    wake(arc, radius + width * 0.8, 4, color);
    wake(arc * 0.87, radius + width * 0.27, 5, counter ? '#ffe286' : '#f5c0ff', 2);
    wake(arc * 0.75, radius - width * 0.58, 2, '#ca66ff');
    if (!viewport.lowFX) {
      wake(arc * 0.74, radius + width * 1.14, 1.7, '#ffd8ff');
      wake(arc * 0.6, radius - width * 0.19, 1.8, color, 7);
    }
    halo(radius, 0, width * 1.8, color, 0.68);
  }
  end();
}

function clash(u) {
  const t = 1 - (1 - u) ** 3;
  const fade = 1 - smooth(u);
  const r = 43 + 132 * t;
  c.globalAlpha *= fade;
  oval(0, 0, r, r * 0.82, null, '#532575', 9 * fade, -0.46);
  oval(0, 0, r, r * 0.82, null, '#ffdf73', 5 * fade, -0.46);
  for (let i = 0; i < 8; i++) {
    save(0, 0, (i * TAU) / 8 - 0.41);
    const len = (i % 2 ? 114 : 172) * (0.67 + 0.51 * t);
    const ray = [12, 0, len * 0.42, -9, len * 0.35, 6, len * 0.72, -14, len, -6];
    line(ray, '#57267c', 7 * fade);
    line(ray, i % 2 ? '#7bffff' : '#ffec81', 3.7 * fade);
    end();
  }
  c.globalCompositeOperation = 'lighter';
  halo(0, 0, 103, '#ffb234', 0.96);
  for (let i = 0; i < 4; i++) {
    save(0, 0, 0.36 + (i * PI) / 4);
    const len = (i % 2 ? 213 : 83) * fade;
    poly([-len, 0, 0, -12, len, 0, 0, 12], i % 2 ? '#ffdf67' : '#a7ffff');
    poly([-len, 0, 0, -4, len, 0, 0, 4], '#ffffff');
    end();
  }
}

function scoopDust(u) {
  const count = viewport.lowFX ? 8 : 15;
  for (let i = 0; i < count; i++) {
    const k = i / (count - 1);
    const t = clamp((u - k * 0.18) * 1.24);
    if (t <= 0 || t >= 1) continue;
    const x = -118 + k * 232 + (k * 147 - 45) * t;
    const y = -6 - t * (26 + k ** 3 * 113 + 14 * sin(17 * i));
    const size = 10 + 18 * sin(PI * t) + 6 * cos(i * 5);
    save(x, y, -0.35 * k);
    c.globalAlpha *= 0.73 * (1 - t);
    oval(0, 0, size * 1.36, size * 0.73, grad(0, -size, 0, size, '#fff1cd', '#cb956b', '#7c4e46'));
    oval(-4, -size * 0.45, size * 0.85, size * 0.49, '#ffe1b8bb');
    poly([8, -size, 12, -size - 7, 16, -size + 1], '#874836');
    end();
  }
}

function volcanicRock(profile, frame) {
  const { layers, w } = profile;
  const { h, rise, rows, outline } = frame;
  const ridge = [];
  const light = ['#63459c', '#9061ca', '#493776', '#7450b5', '#ba8bfa'];
  const dark = ['#211736', '#35225c', '#472872', '#2f1c52'];
  let prev;
  for (const [j, row] of layers.entries()) {
    const { l, r, m } = rows[j];
    ridge.push(...m);
    if (prev) {
      const a = prev;
      poly([...a.l, ...l, ...m, ...a.m], dark[j % 4], '#211035', 0.9);
      poly([...a.r, ...r, ...m, ...a.m], light[j % 5], '#3a1b67', 0.9);
      poly([...a.l, ...l, ...(j % 2 ? m : a.m)], j % 2 ? '#8662bc' : '#1a122c');
      poly([...a.r, ...r, ...(j % 2 ? a.m : m)], j % 2 ? '#3a265c' : '#a079db');
      if (row.facet < 0.38 || j === 3) {
        const corner = row.facet < 0.19 ? a.l : r;
        const split = [...m, mix(m[0], corner[0], row.chip), m[1] + 0.046 * h, ...corner];
        line(split, '#ad46ff', 2.5);
        line(split, '#fcf3ff', 1);
      }
      if (!viewport.lowFX && j > 1) {
        const p = row.facet < 0.5 ? l : r;
        const cx = mix(p[0], m[0], row.chip);
        const cy = mix(p[1], m[1], row.chip);
        poly(
          [
            cx,
            cy,
            cx + 0.11 * w,
            cy + 0.018 * h,
            cx + 0.035 * w,
            cy + 0.04 * h,
            cx - 0.045 * w,
            cy + 0.027 * h,
          ],
          '#170d2fbf',
        );
        line([cx - 0.045 * w, cy + 0.027 * h, cx + 0.035 * w, cy + 0.04 * h], '#d3afff', 1.2);
      }
      if (!viewport.lowFX && j % 2 === 1) line([...a.l, ...l], '#efdfff', 2);
    }
    prev = { l, r, m };
  }
  poly(outline, null, '#1d0c33', 3);
  line(ridge, '#a42aff', 4.5 * rise);
  line(ridge, '#e3b7ff', 2.2 * rise);
  line(ridge.slice(0, 10), '#ffffff', 1.2 * rise);
}

// The front travels outward while each shard has its own rise and collapse.
function upheaval(age) {
  for (const profile of rockProfiles) {
    const frame = rockFrame(profile, age);
    if (!frame) continue;
    const { side, i, x, y, w } = profile;
    const { t, rise, h, tip } = frame;
    save(side * x, y, 0, side, 1);
    oval(0, 0, w * 1.38, 9, '#210f3ba8');
    halo(tip * 0.7, -h * 0.56, h * 0.76 + 24, '#892aff', rise * 0.87);
    volcanicRock(profile, frame);
    if (!viewport.lowFX) {
      halo(tip, -h, 37, '#ecd4ff', rise);
      halo(0, -h * 0.32, 46, '#ad42ff', rise);
    }
    halo(0, 0, w * 1.42, '#ab4bff', rise);
    for (let j = 0; j < (viewport.lowFX ? 1 : 3); j++) {
      const f = clamp(t * (1.25 + j * 0.21));
      if (f >= 1) continue;
      save(
        -w + f * (75 + 32 * j + 15 * i),
        -4 * f * (1 - f) * (51 + 21 * i + 44 * j + 21 * cos(i * 7)),
        f * 7 + i,
        0.5 + j * 0.25,
      );
      poly([-9, -5, 2, -11, 12, -2, 7, 9, -6, 6], '#634095', '#1b0f33', 2);
      poly([-9, -5, 2, -11, 12, -2, -1, -1], '#f3e7ff');
      end();
    }
    end();
  }
}

function drawHammerTerrain() {
  for (const v of feedback.fx) {
    if (v.type !== 'hammer' || (v.move !== 'meteor' && v.move !== 'scoop')) continue;
    save(v.x, v.y, 0, v.dir, 1);
    const u = clamp(1 - v.life / v.max);
    if (v.move === 'meteor') upheaval(v.max - v.life);
    else scoopDust(u);
    end();
  }
}

function drawHammerImpact(v, u) {
  if (v.move === 'scoop') return;
  if (v.move === 'clash') return clash(u);
  if (v.move === 'plungeAir') {
    // Somersault Vaulting Crusher: swirling violet-amethyst gravity vortex wrapping the diving maul.
    const fade = 1 - smooth(u);
    const travel = 1 - (1 - u) ** 2.1;
    save(0, 56 * travel, 0, v.dir, 1);
    c.globalCompositeOperation = 'lighter';
    halo(0, -14, 96 * fade, '#b952ff', 0.72 * fade);
    for (let i = 0; i < (viewport.lowFX ? 2 : 3); i++) {
      const a0 = u * TAU * 2.4 + (i * TAU) / 3;
      const r = 64 + 34 * travel + i * 16;
      save(0, -18, a0);
      c.globalAlpha = fade * (0.84 - i * 0.16);
      oval(0, 0, r, r * 0.56, null, i % 2 ? '#ffe082' : '#d37aff', (6.5 - i * 1.4) * fade + 1);
      oval(0, 0, r * 0.94, r * 0.52, null, '#ffffff', 1.8 * fade);
      end();
    }
    for (let i = -1; i <= 1; i++) {
      const ox = i * 28;
      const len = (128 + (i === 0 ? 44 : 0)) * (0.45 + 0.55 * travel);
      c.globalAlpha = fade * (i === 0 ? 0.85 : 0.55);
      line([ox, -len, ox, 24], i === 0 ? '#fff2cc' : '#c968ff', (i === 0 ? 5 : 2.8) * fade);
    }
    end();
    return;
  }
  const meteor = v.move === 'meteor';
  const plungeLand = v.move === 'plungeLand';
  const lift = v.move === 'lift';
  const radius = meteor ? 425 : plungeLand ? 295 : v.counter ? 265 : lift ? 160 : 48 + 53 * v.level;
  const color = meteor
    ? '#f6eaff'
    : plungeLand
      ? '#e8a8ff'
      : v.counter
        ? '#ffdf7b'
        : lift
          ? '#ed9cff'
          : hammer.combo[v.level - 1].color;
  const front = radius * (0.16 + 0.84 * (1 - (1 - u) ** 3));
  const fade = 1 - smooth(u);
  save(0, 0, 0, v.dir, 1);
  if (!lift) {
    for (const side of [-1, 1]) {
      save(0, 0, 0, side, 1);
      c.globalAlpha *= fade;
      const r = front * 0.84;
      const crack = [0, 0, r * 0.28, 7, r * 0.46, -4, r * 0.52, 6, r * 0.78, 1, r, 4];
      line(crack, '#371b43', meteor ? 12 : plungeLand ? 9 : 6);
      line(crack, color, meteor ? 4 : plungeLand ? 3 : 2);
      end();
    }
  }
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= fade * (meteor ? 0.56 * (1 - smooth((u - 0.09) / 0.4)) : v.counter ? 0.72 : 0.85);
  halo(0, 0, radius * 0.54, '#b952ff', 0.78);
  if (plungeLand) {
    // Hemispherical violet-gold seismic dome erupting from the somersault crater.
    const dome = front * 0.74;
    oval(0, -6, dome, dome * 0.56, null, '#d888ff', 6.5 * fade + 1);
    oval(0, -6, dome * 0.82, dome * 0.46, null, '#ffe794', 3 * fade);
  }
  if (lift) {
    c.translate(0, -u * 140);
    c.rotate(0.34);
  }
  oval(0, 0, front, front * (lift ? 0.52 : 0.16), null, '#d37aff', (meteor ? 11 : plungeLand ? 8 : 5) * fade);
  oval(0, 0, front * 0.94, front * (lift ? 0.47 : 0.14), null, meteor || plungeLand ? '#ffffff' : '#fff1d7', 3 * fade);
  if (meteor || plungeLand) {
    const r = radius * smooth((u - 0.09) / 0.81);
    oval(0, 0, r, r * 0.23, null, plungeLand ? '#ffe188' : '#d8a4ff', (meteor ? 6 : 4.5) * fade);
  }
  const count = viewport.lowFX ? 7 : 13;
  for (let j = 0; j < count; j++) {
    const k = (j / (count - 1)) * 2 - 1;
    const length = radius * (0.34 + 0.23 * cos(j * 8.4) + (meteor ? 0.27 : plungeLand ? 0.14 : 0));
    const height = length * (0.42 + 0.58 * sin(PI * clamp(u * 2 + 0.08))) * fade;
    const w = (meteor ? 12 : plungeLand ? 9.5 : 7) * fade;
    save(k * front * (lift ? 0.19 : 0.49), 0, k * (lift ? 0.48 : 1.27));
    poly([-w, 0, -w * 0.42, -height * 0.35, 0, -height, w, 0], j % 2 ? '#ae5eff' : color);
    poly([-w * 0.3, 0, 0, -height * 0.86, w * 0.3, 0], meteor || plungeLand ? '#ffffff' : '#fffbdb');
    end();
  }
  end();
}

export { drawHammer, drawHammerImpact, drawHammerTerrain };
