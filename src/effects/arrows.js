import { c, end, grad, halo, layer, line, oval, path, poly, save, WHITE } from '../core/canvas.js';
import { clamp, cos, mix, PI, sin, smooth, TAU } from '../core/math.ts';
import { session, viewport } from '../game/state.js';
import { bow } from '../content/weapons.ts';
import { arrow } from '../weapons/glow.js';
import { dragonCoils } from './dragon.js';
import { energyRing, starburst } from './charge.js';

function iceChip(x, y, angle, size) {
  save(x, y, angle, size);
  path('M-1 0L-0.3 -0.46 1 -0.14 0.35 0.48 -0.64 0.28Z', '#4ac0ff', '#0a2d5c', 0.14);
  path('M-0.9 0L0.95 -0.14 -0.26 -0.42Z', '#f0ffff');
  path('M-0.9 0L0.32 0.44 -0.58 0.24Z', '#1b5f9e');
  end();
}

function frostSpike(x, y, angle, length, width) {
  save(x, y, angle);
  path(
    `M0 0L${length * 0.38} ${-width} ${length} 0 ${length * 0.38} ${width}Z`,
    grad(0, 0, length, 0, '#146bc4', '#4ee4ff', '#f5ffff'),
    '#08254d',
    1.5,
  );
  poly([length * 0.14, 0, length * 0.42, -width * 0.45, length * 0.92, 0, length * 0.42, 0], WHITE);
  end();
}

function windLeaf(x, y, angle, size) {
  save(x, y, angle, size);
  path('M-1 0Q-0.23 -0.96 1 0Q-0.17 0.75 -1 0Z', '#94c93e', '#245222', 0.13);
  path('M-1 0Q-0.23 -0.96 1 0L-0.28 -0.06Z', '#ffe26e');
  end();
}

const wisps = new Map();

// Soft multi-lobe radial dust/mist sprite cached once so swirling wind-dust has
// silky feathered edges with zero hard oval rims or per-frame gradient cost.
function wispSprite(kind) {
  if (!wisps.has(kind)) {
    const dust = kind === 'dust';
    wisps.set(
      kind,
      layer(96, 48, () => {
        const lobes = [
          { cx: 48, cy: 24, rx: 44, ry: 18, inner: dust ? '#e4c7966e' : '#64e8ff64', mid: dust ? '#e4c79628' : '#64e8ff24' },
          { cx: 56, cy: 22, rx: 32, ry: 13, inner: dust ? '#fff3d678' : '#e6ffff78', mid: dust ? '#f3dbb024' : '#a8f6ff24' },
          { cx: 34, cy: 26, rx: 26, ry: 11, inner: dust ? '#c9a46c4e' : '#32c8ff4e', mid: dust ? '#c9a46c18' : '#32c8ff18' },
        ];
        for (const { cx, cy, rx, ry, inner, mid } of lobes) {
          save(cx, cy, 0, rx, ry);
          const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
          g.addColorStop(0, inner);
          g.addColorStop(0.52, mid);
          g.addColorStop(1, '#ffffff00');
          c.fillStyle = g;
          c.beginPath();
          c.arc(0, 0, 1, 0, TAU);
          c.fill();
          end();
        }
      }),
    );
  }
  return wisps.get(kind);
}

function dustWisp(x, y, angle, rx, ry, kind = 'dust', alpha = 1) {
  save(x, y, angle);
  c.globalAlpha *= alpha;
  c.drawImage(wispSprite(kind), -rx, -ry, rx * 2, ry * 2);
  end();
}

// Tapered wind-blade ribbon: starts at 0px tail, swells sleekly, and needles to a
// sharp 0px tip with a smooth alpha gradient so wind reads silky and fast, never blunt.
function taperedRibbon(pts, maxHalf, tailCol, midCol, headCol) {
  const n = (pts.length >> 1) - 1;
  if (n < 1 || maxHalf <= 0.05) return;
  const x0 = pts[0];
  const y0 = pts[1];
  const xN = pts[n * 2];
  const yN = pts[n * 2 + 1];
  if (Math.hypot(xN - x0, yN - y0) < 0.5) return;

  const left = [];
  const right = [];
  for (let i = 0; i <= n; i++) {
    const px = pts[i * 2];
    const py = pts[i * 2 + 1];
    const ax = i > 0 ? pts[(i - 1) * 2] : px;
    const ay = i > 0 ? pts[(i - 1) * 2 + 1] : py;
    const bx = i < n ? pts[(i + 1) * 2] : px;
    const by = i < n ? pts[(i + 1) * 2 + 1] : py;
    const dx = bx - ax;
    const dy = by - ay;
    const d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d;
    const ny = dx / d;
    const u = i / n;
    const w = maxHalf * sin(PI * u) ** 0.85 * (0.34 + 0.66 * u);
    left.push(px + nx * w, py + ny * w);
    right.push(px - nx * w, py - ny * w);
  }
  const shape = left.slice();
  for (let i = n; i >= 0; i--) shape.push(right[i * 2], right[i * 2 + 1]);
  poly(shape, grad(x0, y0, xN, yN, tailCol, midCol, headCol, tailCol));
}

// Sample a point along an inward wind-suction stream pulling from either side
// of the Hunter (side = -1 left, +1 right) into the Hunter's body/bow core.
function intakeSample(side, cx, cy, floor, radius, startY, groundStream, lift, seed, f) {
  const u = f * f * 0.62 + 0.38 * f;
  const arc = sin(PI * f);
  const sx = cx + side * radius;
  const ex = cx + side * 10;
  const ey = cy + sin(seed * 2.1) * 24;
  const x = mix(sx, ex, u) + side * arc * 10 * sin(seed + 5.2 * f);
  const rawY = groundStream
    ? mix(startY, ey, f ** 1.65) + arc * 9 * sin(seed + 6 * f)
    : mix(startY, ey, u) - arc * lift;
  return [x, Math.min(floor - 2, rawY)];
}

// Draw behind the Hunter in upright rig space so silky tapered gales, feathered dust wisps,
// and forest leaves pull symmetrically and forcefully from both left and right into the Hunter.
function drawBowIntake(h, q, grip) {
  const art = h.action === 'pierce';
  const level = art ? 3 : Math.max(1, h.level || 1);
  const tip = 112 * bow.arrowScale[level] - 30 - 39 * q.draw;
  const tx = grip.x + cos(q.gun) * tip;
  const ty = grip.y + sin(q.gun) * tip;
  const cx = q.hip + 6;
  const cy = mix(q.waist - 12, grip.y, 0.5);
  const floor = -h.y;
  const time = session.time;
  const low = viewport.lowFX;
  const strength = clamp(q.draw * 3.6);
  if (strength <= 0.01) return;

  save();
  c.lineCap = c.lineJoin = 'round';
  c.globalAlpha *= strength;

  // Soft ground-level swirling dust haze + razor-tapered whirling vortex arcs around the Hunter's boots.
  const floorR = (84 + level * 46) * (art ? 1.24 : 1);
  dustWisp(cx, floor - 4, 0, floorR * 0.92, floorR * 0.14, art ? 'mist' : 'dust', 0.42 + level * 0.12);
  const arcCount = low ? 3 : 5 + level;
  const arcSegs = low ? 6 : 9;
  for (let k = 0; k < arcCount; k++) {
    const rt = (time * (1.75 + 0.55 * level) + k / arcCount) % 1;
    const rx = mix(floorR * 1.18, 24, rt ** 1.25);
    const ry = rx * 0.18;
    const a0 = time * (3.6 + level * 0.9) * (k % 2 ? 1 : -1) + k * 2.15;
    const sweep = 1.15 + 0.45 * sin(k * 3.1) + level * 0.14;
    const pts = [];
    for (let j = 0; j <= arcSegs; j++) {
      const a = a0 + (j / arcSegs) * sweep;
      pts.push(cx + cos(a) * rx, floor - 3 + sin(a) * ry);
    }
    const alpha = sin(PI * rt);
    save();
    c.globalAlpha *= alpha * (art ? 0.85 : 0.78);
    taperedRibbon(
      pts,
      1.8 + level * 0.45,
      art ? '#2fd6ff00' : '#ead4a800',
      art ? '#56e8ff8a' : '#f0e2c288',
      art ? '#f0ffffdf' : '#ffffffd4',
    );
    end();
  }

  // Soft atmospheric suction pressure glow centered behind Hunter at Lv2-3.
  if (level >= 2 || art) {
    halo(cx, cy, 58 + level * 16 + sin(time * 14) * 6, art ? '#35e4ff' : '#d2fff8', art ? 0.28 : 0.18);
  }

  // Many sleek, razor-tapered wind blades curving symmetrically inward from BOTH left and right.
  const pairs = (low ? 4 : 7) + level * (low ? 1 : 2);
  const segs = low ? 6 : 9;
  for (let p = 0; p < pairs; p++) {
    for (const side of [-1, 1]) {
      const seed = p * 5.37 + (side > 0 ? 1.7 : 0) + level * 11;
      const groundStream = p % 5 !== 1 && p % 5 !== 4;
      const radius = (124 + level * 46 + 48 * sin(seed * 1.3)) * (art ? 1.15 : 1);
      const startY = groundStream
        ? floor - 3 - Math.abs(sin(seed * 2.7)) * 18
        : floor - 46 - ((p * 29) % 112);
      const lift = groundStream ? 0 : sin(seed * 1.9) * 30;
      const t = (time * (1.2 + 0.48 * level + (p % 3) * 0.16) + seed * 0.37) % 1;
      const span = 0.36 + (p % 3) * 0.05;
      const pts = [];
      for (let j = 0; j <= segs; j++) {
        const f = clamp(t - ((segs - j) / segs) * span);
        const [px, py] = intakeSample(side, cx, cy, floor, radius, startY, groundStream, lift, seed, f);
        pts.push(px, py);
      }
      const alpha = sin(PI * t);
      const bold = p % 3 === 0;
      save();
      c.globalAlpha *= alpha * (bold ? 0.88 : 0.66);
      // Soft outer wind veil + razor-thin bright core filament.
      taperedRibbon(
        pts,
        (bold ? 2.6 : 1.7) + level * 0.48,
        art ? '#28c6ff00' : '#c6f6ee00',
        art ? '#42deff66' : '#d8fbf462',
        art ? '#d8ffffaa' : '#f4fffea8',
      );
      taperedRibbon(
        pts,
        (bold ? 1.05 : 0.68) + level * 0.16,
        '#ffffff00',
        art ? '#d4ffffb8' : '#f4fffea8',
        WHITE,
      );
      end();
    }
  }

  // Feathered rushing dust wisps, razor wind-needles, fine grit specks, and wind-whipped leaves.
  const perSide = low ? 5 : 10;
  for (let layerIdx = 1; layerIdx <= level; layerIdx++) {
    for (let i = 0; i < perSide; i++) {
      for (const side of [-1, 1]) {
        const seed = layerIdx * 23 + i * 4.17 + (side > 0 ? 2.3 : 0);
        const t = (time * (1.1 + 0.6 * layerIdx) + seed * 0.618) % 1;
        const kind = i % 4;
        const groundStream = kind === 1 || i % 2 === 0;
        const radius = (116 + layerIdx * 46 + 50 * sin(seed * 1.4)) * (art ? 1.15 : 1);
        const startY = groundStream
          ? floor - 4 - Math.abs(sin(seed * 3.1)) * 16
          : floor - 42 - ((i * 27 + layerIdx * 17) % 108);
        const lift = groundStream ? 0 : sin(seed * 1.7) * 28;
        const [x, y] = intakeSample(side, cx, cy, floor, radius, startY, groundStream, lift, seed, t);
        const [px, py] = intakeSample(
          side,
          cx,
          cy,
          floor,
          radius,
          startY,
          groundStream,
          lift,
          seed,
          clamp(t - 0.09),
        );
        const [px2, py2] = intakeSample(
          side,
          cx,
          cy,
          floor,
          radius,
          startY,
          groundStream,
          lift,
          seed,
          clamp(t - 0.2),
        );
        const ang = Math.atan2(y - py, x - px);
        const arc = sin(PI * t);
        save();
        c.globalAlpha *= arc;
        if (art && kind === 0) {
          taperedRibbon([px2, py2, px, py, x, y], 1.15, '#5ceeff00', '#8cf8ff90', '#f4ffff');
          iceChip(x, y, ang + 4 * t, (6.5 + 1.8 * layerIdx) * (1 - t * 0.42));
        } else if (kind === 0) {
          taperedRibbon([px2, py2, px, py, x, y], 1.1, '#d8fff800', '#e6fff984', '#ffffffd8');
          windLeaf(x, y, ang + sin(seed + 10 * t) * 0.85, (9.5 + 2.0 * layerIdx) * (1 - t * 0.48));
        } else if (kind === 1) {
          // Silky feathered wind-stretched dust veil (zero hard oval edge).
          const rx = (30 + 6.5 * layerIdx) * (1 - t * 0.5) + 10;
          const ry = (8.5 + 1.8 * layerIdx) * (1 - t * 0.52) + 3.2;
          dustWisp(x, y, ang, rx, ry, art ? 'mist' : 'dust', 0.62 + 0.1 * layerIdx);
        } else if (kind === 2) {
          // Ultra-thin high-speed wind needle cutting inward toward Hunter.
          taperedRibbon(
            [px2, py2, px, py, x, y],
            0.95 + layerIdx * 0.22,
            art ? '#4ceeff00' : '#d8fff800',
            art ? '#80f8ffb0' : '#ecfffca8',
            WHITE,
          );
        } else {
          // Crisp tiny wind-blown dust/grit motes for crisp high-speed suction feel.
          const len = 5 + layerIdx * 2.4;
          const w = 1.05 + layerIdx * 0.2;
          save(x, y, ang);
          poly([-len, 0, 0, -w, len * 0.55, 0, 0, w], art ? '#b8fbffdd' : '#fff0c9d0');
          end();
        }
        end();
      }
    }
  }

  // Extra Dragon Piercer spirit-vortex aura & crackling lightning converging into the Hunter & bow.
  if (art) {
    save(cx, cy);
    c.globalCompositeOperation = 'lighter';
    halo(0, 0, 88 + 18 * sin(time * 14), '#28d2ff', 0.34);
    end();
    save(tx, ty);
    c.globalCompositeOperation = 'lighter';
    halo(0, 0, 84 + 20 * sin(time * 16), '#35e4ff', 0.5);
    for (let k = 0; k < (low ? 2 : 4); k++) {
      const a = time * 6.5 + (k * TAU) / (low ? 2 : 4);
      const r0 = 115 - ((time * 220 + k * 40) % 88);
      const pts = [
        cos(a) * r0,
        sin(a) * r0,
        cos(a + 0.35) * r0 * 0.6,
        sin(a + 0.35) * r0 * 0.6 + sin(time * 32 + k) * 11,
        cos(a + 0.7) * r0 * 0.25,
        sin(a + 0.7) * r0 * 0.25,
        0,
        0,
      ];
      line(pts, '#33d4ff84', 3.8);
      line(pts, WHITE, 1.3);
    }
    end();
  }
  end();
}

function shock(x, radius, color, strength, width = 8) {
  save(x, 0, 0, 0.28, 1);
  c.globalAlpha *= strength;
  oval(0, 0, radius, radius, null, color + '88', width);
  oval(0, 0, radius, radius, null, WHITE, Math.max(2.2, width * 0.34));
  end();
}

function drawBowCharge(action, level, pull) {
  const art = action === 'pierce';
  const fan = action === 'fan';
  const color = art ? '#42fff2' : fan ? '#58e2ff' : bow.glow[level];
  const tip = 112 * bow.arrowScale[level] - 30 - 39 * pull;
  const time = session.time;
  const low = viewport.lowFX;
  save(tip, 0);
  c.globalAlpha *= clamp(pull * 3.5);
  const radius = (art ? 48 : fan ? 36 : 26) + level * 13 + sin(time * 16) * 5;
  halo(0, 0, radius, color, 0.46 + pull * 0.34);

  if (fan) {
    // Crystallizing 5-lane jagged frost fan locking onto the bowstring.
    save(-tip, 0);
    halo(tip * 0.65, 0, 62 * pull, '#38d2ff', 0.48 * pull);
    for (let i = -2; i <= 2; i++) {
      save(0, 0, i * bow.spreadStep);
      const reach = tip + (58 + (2 - Math.abs(i)) * 12) * pull;
      poly(
        [8, 0, tip * 0.75, -4.5 * pull, reach, 0, tip * 0.75, 4.5 * pull],
        grad(8, 0, reach, 0, '#1264c444', '#48dcffdd', '#f5ffff'),
      );
      if (!low) frostSpike(tip * 0.45, 0, 0, 44 * pull, 6.5 * pull);
      end();
    }
    end();
    for (let i = 0; i < (low ? 4 : 8); i++) {
      const a = time * 5.2 + (i * TAU) / (low ? 4 : 8);
      const r = 46 * (1 - 0.35 * pull) + 10 * sin(time * 14 + i);
      iceChip(cos(a) * r * 0.6, sin(a) * r, a + time * 4, 5.5 + 3 * pull);
    }
  }

  // Tight spiraling energy strands converging from the bow limbs into the arrowhead.
  const count = (low ? 4 : 7) * level;
  const bowSpan = Math.min(tip * 0.78, 92) + 22;
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const t = (time * (1.7 + i * 0.12) + i * 0.618) % 1;
    const span = bowSpan + (i % 4) * 7;
    const spreadY = 58 + 26 * sin(t * TAU + i * 1.8);
    const x = -(1 - t) * span;
    const y = side * (1 - t) * spreadY;
    if (i % 2 === 0) {
      const ribbon = [];
      for (let j = 0; j <= 7; j++) {
        const f = t - ((7 - j) / 7) * Math.min(t, 0.34);
        ribbon.push(-(1 - f) * span, side * (1 - f) * (58 + 26 * sin(f * TAU + i * 1.8)));
      }
      taperedRibbon(
        ribbon,
        art ? 2.4 : 1.8,
        art ? '#3df8ff00' : '#7ae2ff00',
        art ? '#56faff7a' : '#96ecff66',
        WHITE,
      );
    }
    save(x, y, Math.atan2(-y, -x));
    c.globalAlpha *= sin(PI * t);
    if (i % 3 === 1) iceChip(0, 0, t * 5, (fan || art ? 6 : 4.2) + level * 0.8);
    else poly([-16 - 10 * pull, 0, 0, -2.4 * pull, 8, 0, 0, 2.4 * pull], i % 3 ? color : WHITE);
    end();
  }

  if (level >= 2 || art) {
    const rings = art ? 3 : level - 1;
    for (let i = 0; i < rings; i++) {
      const t = (time * (art ? 2.4 : 1.9) + i / rings) % 1;
      shock(-tip * (1 - t), (1 - t) * (art ? 68 : 52) + 11, art ? '#42fff2' : i ? '#c4ecff' : '#7bfcff', sin(PI * t) * 0.82, art ? 10 : 8);
    }
  }

  if (level === 3 || art) {
    save(0, 0, time * (art ? 4.2 : 3.0));
    const rays = art ? 8 : 4;
    for (let i = 0; i < rays; i++) {
      const long = i % 2 === 0 || rays === 4;
      const len = (art ? (long ? 46 : 26) : 28) + 12 * sin(time * 15);
      poly([0, 0, 8, -3.6, len, 0, 8, 3.6], long ? WHITE : color);
      c.rotate(TAU / rays);
    }
    end();
  }
  end();
}

function drawBolt(v) {
  const art = v.kind === 'pierce';
  const spread = v.kind === 'spread';
  const level = spread ? 3 : v.lv;
  const scale = art ? 2.3 : spread ? 1.32 : bow.arrowScale[level];
  const color = art ? '#58fff4' : spread ? '#42d8ff' : bow.glow[level];
  const age = Math.max(0, bow.lifetime - v.life);
  const trail = Math.min(115 + age * bow.speed, art ? 880 : spread ? 280 : 210 + 78 * level);
  const low = viewport.lowFX;

  save(v.x, v.y, v.dir, 1, cos(v.dir) < 0 ? -1 : 1);
  if (age < 0.2) {
    // Reveal the shaft as it leaves the string, even on a very close hit.
    c.beginPath();
    c.rect(-age * bow.speed - 22, -195, 450, 390);
    c.clip();
  }
  const w = art ? 22 : spread ? 12 : 8 + level * 2.8;
  const fade = grad(
    -trail,
    0,
    0,
    0,
    color + '00',
    art ? color + '44' : color + '84',
    art ? color + 'a8' : color + 'e0',
  );
  poly([-trail, 0, -58, -w, 0, 0, -58, w], fade);

  // Spiraling wind slipstream around normal charged shots and serrated frost wake on Spread Shot.
  if (!art && !low) {
    for (const side of [-1, 1]) {
      const y = side * w;
      taperedRibbon(
        [-trail * 0.95, y * 1.55, -trail * 0.5, y * 1.18, -38, y * 0.65, 0, 0],
        1.7,
        color + '00',
        color + '90',
        WHITE,
      );
    }
    if (!spread && level >= 2) {
      const helix = [];
      for (let i = 0; i <= 14; i++) {
        const f = i / 14;
        const hx = -f * trail * 0.85;
        const hy = sin(age * 36 - f * 11) * (10 + 4 * level) * (1 - f * 0.6);
        helix.push(hx, hy);
      }
      taperedRibbon(helix, 1.5, '#e4fffe00', '#e4fffec0', WHITE);
    }
  }

  const shaft = () => {
    poly([-trail, 0, -34, -w * (art ? 0.34 : 0.42), 4, 0, -34, w * (art ? 0.34 : 0.42)], '#ebffffd4');
    halo(-12, 0, art ? 88 : spread ? 38 : 28 * scale, color, spread ? 0.68 : 0.64);
    if (spread) {
      // Serrated glacial ice sheath & spinning frost chips along each spread arrow.
      frostSpike(-28, 0, 0, 48, 8.5);
      if (!low) {
        for (let i = 0; i < 6; i++) {
          const t = (age * 3.8 + i * 0.41) % 1;
          iceChip(-36 - t * trail * 0.75, (i % 2 ? 1 : -1) * (6 + 22 * t), i * 2.1 + t * 7, 7.5 * (1 - t) + 2);
        }
      }
    } else if (!art && level >= 2 && !low) {
      for (let i = 0; i < (level === 3 ? 12 : 6); i++) {
        const t = (age * 3.4 + i * 0.618) % 1;
        const side = i % 2 ? 1 : -1;
        const sx = -42 - t * trail * 0.75;
        const sy = side * (9 + 26 * t);
        if (i % 3 === 0) windLeaf(sx, sy, i * 2 + t * 8, 7 * (1 - t) + 2);
        else iceChip(sx, sy, i * 2 + t * 5, 5.5 * (1 - t) + 1.5);
      }
    }
    arrow(-112 * scale, 0, 0, scale, true, level);
  };

  if (art) {
    // Sleek supersonic pressure rings tearing ahead of the frost dragon.
    for (let i = 0; i < 4; i++) {
      const t = (age * 4.8 + i / 4) % 1;
      shock(-4 - t * 185, 26 + 114 * t, color, 0.74 * (1 - t), 6.5);
    }
    dragonCoils(age, shaft, v.dir);
  } else {
    shaft();
    if (!spread && level >= 2) {
      shock(-46, 14 + level * 8, color, 0.84, 8);
      if (level === 3) shock(-112, 24 + level * 6, '#e6ffff', 0.62, 6);
    }
    if (spread) shock(-32, 22, '#5ae2ff', 0.72, 7);
  }
  end();
}

// Massive, glowing, agonizing laceration tears & cross-bite rips when Dragon Piercer shreds the Wyvern.
function piercingCut(index, u) {
  const low = viewport.lowFX;
  const side = index % 2 ? 1 : -1;
  const fade = 1 - smooth((u - 0.14) / 0.86);
  const snap = smooth(clamp(u * 6.5 + 0.18));
  const primary = index % 3 === 0 ? '#ffe052' : index % 3 === 1 ? '#3bf6ff' : '#ff4f86';
  const secondary = index % 3 === 2 ? '#54faff' : '#ff527d';
  const radius = 64 + 128 * (1 - (1 - u) ** 2.8);

  // Dual expanding shockwave rings at the wound epicenter.
  shock(0, radius, primary, 0.78 * fade, 10);
  if (!low) energyRing(u * 0.45, 0.45, 22, 134, 0.72, 7, secondary, WHITE);

  // Huge, glowing radiant pain bloom & starburst flare.
  save();
  c.globalCompositeOperation = 'lighter';
  halo(0, 0, (low ? 96 : 138) * (0.7 + 0.45 * snap), primary, 0.88 * fade);
  halo(0, 0, 58 * (0.6 + 0.5 * snap), WHITE, 0.92 * fade);
  starburst(u * 0.42, 0.42, low ? 54 : 84, low ? 4 : 8, primary, WHITE);
  end();

  // Primary massive jagged laceration slash + secondary intersecting fang cross-rip.
  const angles = [side * (0.86 + 0.16 * (index % 4)), -side * (0.62 + 0.12 * (index % 3))];
  for (const [k, ang] of angles.entries()) {
    const main = k === 0;
    const len = (main ? 215 + 34 * (index % 3) : 148 + 22 * (index % 2)) * snap;
    const w = (main ? 25 : 16) * (0.18 + 0.82 * fade);
    const col = main ? primary : secondary;

    save(0, 0, ang);
    c.lineJoin = c.lineCap = 'round';
    // Deep high-contrast dark wound shadow so the glowing tear cuts brutally into Wyvern scales.
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = fade * (main ? 0.78 : 0.62);
    poly(
      [-len * 1.05, 2, -len * 0.22, -w * 1.38, len * 1.05, -2, len * 0.22, w * 1.38],
      '#120b2e',
    );
    // Blazing additive multi-layer glowing laceration ribbon.
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = fade * (main ? 0.96 : 0.82);
    poly(
      [-len, 0, -len * 0.18, -w, len, 0, len * 0.18, w],
      grad(-len, 0, len, 0, col + '00', col, WHITE, col, col + '00'),
    );
    c.globalAlpha = fade;
    poly([-len * 0.94, 0, -10, -w * 0.36, len * 0.94, 0, 10, w * 0.36], WHITE);

    // Parallel raking claw/fang pain streaks tearing along the gash.
    if (!low) {
      for (const s of [-1, 1]) {
        const oy = s * (20 + u * 22);
        c.globalAlpha = fade * 0.78;
        line([-len * 0.78, oy, len * 0.82, oy - s * 8], col, main ? 3.2 : 2.1);
        line([-len * 0.52, oy, len * 0.58, oy - s * 5], WHITE, 1.3);
      }
    }
    end();
  }

  // Violent burst of painful razor sparks and crystal/ember splinters spraying off the wound.
  if (!low) {
    save();
    c.globalCompositeOperation = 'lighter';
    const count = 12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + index * 0.73 + sin(i * 5) * 0.25;
      const dist = (28 + 148 * (1 - (1 - u) ** 2.2)) * (0.65 + 0.35 * sin(i * 9));
      const sx = cos(a) * dist;
      const sy = sin(a) * dist;
      const sl = (14 + (i % 4) * 7) * fade;
      const sw = (2.4 + (i % 3) * 0.9) * fade;
      save(sx, sy, a);
      c.globalAlpha = fade * 0.92;
      poly([-sl, 0, 0, -sw, sl * 0.7, 0, 0, sw], i % 3 === 0 ? WHITE : i % 2 ? primary : secondary);
      end();
    }
    end();
  }
}

// Intense silky swirling wind, feathered dust veils, and whipped leaves on every Left-Click bow release.
function shotWindBurst(angle, level, u) {
  const low = viewport.lowFX;
  const travel = 1 - (1 - u) ** 2.6;
  const fade = (1 - u) ** 1.15;
  const power = 0.65 + 0.35 * level;

  // Backward & lateral swirling wind-dust gust kicked up by bow release.
  save(-32, 0);
  c.globalAlpha *= fade;
  for (const side of [-1, 1]) {
    save(0, 0, 0, 1, side);
    const width = (68 + travel * 255) * power;
    const height = (34 + travel * 78) * power;
    const wind = grad(-width, 0, 0, 0, '#e5fff800', '#d6f9f282', '#ffffffd8');
    save(0, 0, 0, width / 200, height / 90);
    path('M0 0Q-34 86 -220 76Q-58 64 0 0Z M-18 8Q-74 58 -178 40Q-72 48 -18 8Z', wind);
    end();
    end();
  }
  const dustCount = (low ? 10 : 20) + level * (low ? 3 : 5);
  for (let i = 0; i < dustCount; i++) {
    const side = i % 2 ? 1 : -1;
    const spread = 0.5 + 0.5 * sin(i * 2.71 + level);
    const x = -travel * (90 + 185 * spread) * power + cos(i * 3.1) * 18;
    const y = side * (10 + travel * (48 + 46 * sin(i * 0.77))) * power;
    const r = (10 + (i % 7) * 2) * (0.65 + travel * 1.15) * (0.72 + 0.15 * level);
    if (i % 3 === 0) {
      taperedRibbon(
        [x + 28, y * 0.9, x, y, x - 38, y + side * 6],
        1.2,
        '#d8fff800',
        '#ebfffa92',
        WHITE,
      );
      windLeaf(x, y, 10 * u + i * 1.7, (8 + level * 1.6) * (1 - u * 0.35));
    } else if (i % 3 === 1) {
      dustWisp(x, y, -side * 0.28, r * 2.1, r * 0.72, 'dust', 0.72);
    } else {
      taperedRibbon(
        [x + 42 * power, y * 0.86, x, y, x - 58 * power, y + side * 8],
        1.15 + level * 0.22,
        '#d8fff800',
        '#e6fffba0',
        WHITE,
      );
    }
  }
  end();

  // Forward sleek razor-tapered wind-cone ribbons blasting along the arrow's launch axis.
  save(0, 0);
  c.globalAlpha *= fade * 0.94;
  for (let band = 0; band < (low ? 1 : 2); band++) {
    for (const side of [-1, 1]) {
      const pts = [];
      const reach = (195 + 72 * level - band * 34) * travel;
      const spreadY = (36 + band * 24) * power;
      for (let j = 0; j <= 7; j++) {
        const f = j / 7;
        const fx = f * reach;
        const fy = side * (8 + spreadY * f ** 0.78 + sin(f * 8 - u * 10 + band) * 6);
        pts.push(fx, fy);
      }
      taperedRibbon(pts, (band ? 1.8 : 2.8) + level * 0.55, '#c8fff800', '#d8fff978', WHITE);
      taperedRibbon(pts, (band ? 0.7 : 1.1) + level * 0.2, '#ffffff00', '#f4fffea8', WHITE);
    }
  }
  end();
}

// Heavy, forceful shattering ice blast for Right-Click Spread Shot.
function spreadIceBlast(angle, u) {
  const low = viewport.lowFX;
  const travel = 1 - (1 - u) ** 2.7;
  const fade = (1 - u) ** 1.18;

  // Backward freezing pressure mist & sleek frost backwash.
  save(-36, 0);
  c.globalAlpha *= fade * 0.9;
  for (const side of [-1, 1]) {
    save(0, 0, 0, 1, side);
    const width = 62 + travel * 290;
    const height = 44 + travel * 92;
    const wind = grad(-width, 0, 0, 0, '#2bb8ff00', '#58dcffa8', '#f2ffffe8');
    save(0, 0, 0, width / 200, height / 90);
    path('M0 0Q-26 85 -216 74Q-54 66 0 0Z M-16 6Q-72 60 -178 40Q-70 48 -16 6Z', wind);
    end();
    end();
  }
  for (let i = 0; i < (low ? 10 : 20); i++) {
    const side = i % 2 ? 1 : -1;
    const x = -travel * (95 + 170 * (0.5 + 0.5 * sin(i * 2.37)));
    const y = side * (14 + travel * (62 + 34 * sin(i * 0.53)));
    const r = (12 + (i % 7) * 2) * (0.65 + travel * 1.15);
    dustWisp(x, y, -side * 0.26, r * 2.0, r * 0.72, 'mist', 0.72);
    taperedRibbon(
      [x + 46, y * 0.88, x, y, x - 54, y + side * 6],
      1.3,
      '#4cd8ff00',
      '#b8f8ffa8',
      WHITE,
    );
  }
  end();

  // Forward heavy shattering ice crescent wall + 5 serrated frost lances!
  save(-10, 0);
  c.globalAlpha *= fade;
  // Grounded dark-ice outline crescent so the glacial blast reads with massive impact force.
  save(18 * travel, 0, 0, 1.38 * travel, 1.48 * travel);
  path('M-42 -108Q108 0 -42 108Q62 0 -42 -108Z', grad(-30, 0, 92, 0, '#0c3a75cc', '#2cc4ffdd', '#eaffff'), '#09244d', 2.4);
  end();
  // 5 heavy serrated glacial spikes blasting forward across the spread fan.
  for (let i = -2; i <= 2; i++) {
    save(0, 0, i * bow.spreadStep);
    const reach = (185 + 165 * travel) * (1 - 0.04 * Math.abs(i));
    frostSpike(24 * travel, 0, 0, reach * 0.58, (14 - 1.5 * Math.abs(i)) * (1 - 0.45 * u));
    c.globalCompositeOperation = 'lighter';
    poly(
      [18, 0, reach * 0.68, -(11 - Math.abs(i)) * (1 - u), reach, 0, reach * 0.68, (11 - Math.abs(i)) * (1 - u)],
      grad(18, 0, reach, 0, '#22b8ff00', '#5ae6ff', WHITE),
    );
    end();
  }
  end();

  // Dense explosion of large jagged ice shards & frost-star crystals blasting forward + falling in gravity.
  save(-18, 0);
  c.globalAlpha *= 1 - u * u;
  halo(24, 0, 118, '#5ae2ff', fade * 0.85);
  halo(16, 0, 52, WHITE, fade * 0.9);
  const shards = low ? 14 : 30;
  for (let i = 0; i < shards; i++) {
    const forward = i % 3 !== 0;
    const a = forward ? ((i / shards) - 0.5) * 1.15 + sin(i * 11) * 0.16 : i * 2.4;
    const d = (forward ? 78 + 185 * (0.4 + 0.6 * sin(13 * i) ** 2) : 58 + 108 * (0.5 + 0.5 * sin(17 * i))) * travel;
    const fall = 108 * u * u;
    const x = d * cos(a) + (forward ? 18 : -32 * travel) + sin(angle) * fall;
    const y = d * sin(a) + cos(angle) * fall;
    iceChip(x, y, a + u * (i % 2 ? 7 : -8), (10 + (i % 11)) * (1 - u * 0.45));
  }
  end();
}

function drawBowEffect(v, u) {
  c.rotate(v.angle);
  if (v.move === 'cut') return piercingCut(v.index, u);
  const art = v.move === 'pierce';
  const spread = v.move === 'spread';
  const low = viewport.lowFX;

  if (spread) spreadIceBlast(v.angle, u);
  else if (!art) shotWindBurst(v.angle, v.level || 1, u);

  if (art) {
    // Cataclysmic Dragon Piercer launch blast: wind-frost recoil + dragon fang roar shockwaves.
    const travel = 1 - (1 - u) ** 2.6;
    const fade = (1 - u) ** 1.1;
    shotWindBurst(v.angle, 3, u);
    save(-16, 0);
    c.globalCompositeOperation = 'lighter';
    halo(18 * travel, 0, 165 * (0.5 + 0.7 * travel), '#48fff4', 0.86 * fade);
    halo(12 * travel, 0, 74, WHITE, 0.92 * fade);
    starburst(u * 0.45, 0.45, low ? 74 : 118, low ? 6 : 10, '#54f6ff', WHITE);
    for (let k = 0; k < 3; k++) {
      shock((14 + k * 48) * travel, (32 + 124 * travel) * (1 - k * 0.14), k === 1 ? '#ffe475' : '#4effef', fade * (0.9 - k * 0.18), 11 - k * 2);
    }
    for (let i = 0; i < (low ? 8 : 16); i++) {
      const a = ((i / (low ? 8 : 16)) - 0.5) * 1.35 + sin(i * 9) * 0.12;
      const d = (85 + 225 * (0.4 + 0.6 * cos(i * 5) ** 2)) * travel;
      iceChip(cos(a) * d, sin(a) * d, a + u * 6, (10 + (i % 9)) * (1 - u * 0.48));
    }
    end();
  }

  const color = art ? '#62fff6' : spread ? '#5ce4ff' : bow.glow[v.level];
  const power = art ? 1.85 : spread ? 1.35 : 0.55 + 0.25 * v.level;
  const rise = 1 - (1 - u) ** 3;
  const radius = (22 + rise * 96) * power;
  shock(36 * rise, radius, color, 1 - u, art ? 10 : 8);
  halo(0, 0, radius * 0.96, color, 0.82 * (1 - u));
  if (spread || art || v.level >= 2) {
    save(0, 0, 0, power * rise, power * rise);
    const arc = 'M-45 -88Q76 0 -45 88Q45 0 -45 -88Z';
    path(arc, color + 'a8', WHITE, 2.1);
    end();
  }
  const count = spread ? 5 : art ? 11 : 3 + v.level;
  for (let i = 0; i < count; i++) {
    const offset = i - (count - 1) / 2;
    save(-6, 0, offset * (spread ? bow.spreadStep : art ? 0.13 : 0.11));
    const x = (spread ? 320 : art ? 265 : 205) * power * rise * (1 - 0.055 * Math.abs(offset));
    const w = (spread ? 8 : art ? 7 : 5) * power * (1 - u);
    poly([x * 0.1, 0, x * 0.66, -w, x, 0, x * 0.66, w], grad(0, 0, x, 0, color + '00', color, WHITE));
    end();
  }
  if (!low) {
    const streakCount = art ? 16 : spread ? 14 : 10 + v.level * 2;
    for (let i = 0; i < streakCount; i++) {
      const a = i * 2.4;
      const x = cos(a) * radius * 0.86;
      const y = sin(a) * radius;
      line([x, y, x + mix(16, 78, u), y * 1.24], i % 3 === 0 ? WHITE : color, 2.3 * (1 - u));
    }
  }
}

export { drawBolt, drawBowCharge, drawBowIntake, drawBowEffect, intakeSample };
