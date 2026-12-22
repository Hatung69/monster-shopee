import { c, end, grad, halo, layer, line, oval, path, poly, save, WHITE } from '../core/canvas.js';
import { clamp, cos, PI, sin, TAU } from '../core/math.ts';
import { bow } from '../content/weapons.ts';
import { viewport } from '../game/state.js';

const ink = '#061635';
let upperCrown;
let lowerCrown;
let mistOrb;

// Cached ultra-soft radial frost-mist sprite so the dragon's aura & sinking cold vapor
// blend seamlessly with zero hard banded rings or per-frame gradient allocations.
function dragonMist() {
  mistOrb ??= layer(96, 96, () => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 46);
    g.addColorStop(0, '#c4ffff62');
    g.addColorStop(0.32, '#4ee2ff3e');
    g.addColorStop(0.68, '#1a8eff16');
    g.addColorStop(1, '#1a8eff00');
    c.fillStyle = g;
    c.beginPath();
    c.arc(48, 48, 46, 0, TAU);
    c.fill();
  });
  return mistOrb;
}

// Tapered silky ribbon along a spine/streamer polyline: starts at 0px, swells smoothly,
// and tapers to a sharp 0px tip with a linear alpha fade.
function dragonRibbon(pts, maxHalf, tailCol, midCol, headCol, power = 0.85) {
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
    const w = maxHalf * sin(PI * u) ** power;
    left.push(px + nx * w, py + ny * w);
    right.push(px - nx * w, py - ny * w);
  }
  const shape = left.slice();
  for (let i = n; i >= 0; i--) shape.push(right[i * 2], right[i * 2 + 1]);
  poly(shape, grad(x0, y0, xN, yN, tailCol, midCol, headCol, tailCol));
}

// Sculpted Eastern ice-dragon tail fin + whipping translucent frost-flame streamers.
function dragonTail(x, y, tilt, time, low) {
  save(x, y, tilt);

  // Whipping frost-flame tail streamers undulating seamlessly behind the tail fin.
  const streamerCount = low ? 2 : 3;
  for (let s = 0; s < streamerCount; s++) {
    const spread = (s - (streamerCount - 1) / 2) * 15;
    const len = 108 - Math.abs(spread) * 1.4;
    const pts = [];
    const segs = low ? 6 : 9;
    for (let j = 0; j <= segs; j++) {
      const u = j / segs;
      const sx = -10 - u * len;
      const wave = sin(time * 20 - u * 5.2 + s * 1.7) * (6 + 15 * u);
      pts.push(sx, spread * u * 0.9 + wave);
    }
    dragonRibbon(
      pts,
      s === 1 ? 8.0 : 5.0,
      '#1e90ff00',
      '#58e8ffb0',
      '#ecfffff0',
      0.8,
    );
    dragonRibbon(pts, s === 1 ? 2.6 : 1.6, '#ffffff00', '#e0ffffd8', WHITE, 0.85);
  }

  // Soft glowing frost mist halo wrapping the tail fin.
  const mist = dragonMist();
  save(-36, 0, 0, 1.5, 0.95);
  c.globalAlpha *= 0.65;
  c.drawImage(mist, -48, -48, 96, 96);
  end();

  // Layered crystalline frost-fin plumes fanning symmetrically behind the armored tip.
  path(
    'M8 0Q-14 -24 -64 -34L-38 -14 -82 -16 -44 -2 -86 12 -40 12 -64 32Q-14 22 8 0Z',
    grad(-82, 0, 8, 0, '#1058c440', '#2cc8ffda', '#e6ffff'),
    ink,
    2.1,
  );
  path(
    'M4 0L-56 -27 -30 -10 -72 -12 -36 -1 -74 9 -32 9 -52 24 -12 8Z',
    grad(-68, 0, 4, 0, '#4be6ff', '#d6ffff', WHITE),
  );
  // Central armored tail spear-tip & dorsal ridge lock.
  path(
    'M14 -6L-18 -9 -46 0 -18 9 14 6Z',
    grad(-44, 0, 14, 0, '#96f8ff', '#1ca8eb', '#0f56a6'),
    ink,
    2.1,
  );
  path('M8 -3L-16 -4 -38 0 -16 4 8 3Z', '#dcffff');
  end();
}

// Sparkling crystalline shard & glinting frost dust particle tumbling downward under gravity.
function iceDustParticle(x, y, angle, size, sparkle) {
  save(x, y, angle);
  if (sparkle) {
    // 4-point shimmering ice crystal glint.
    poly(
      [-size, 0, -size * 0.24, -size * 0.24, 0, -size * 0.85, size * 0.24, -size * 0.24, size, 0, size * 0.24, size * 0.24, 0, size * 0.85, -size * 0.24, size * 0.24],
      WHITE,
    );
  } else {
    // Faceted translucent frost shard catching cold light as it falls.
    path(
      `M${-size} 0L${-size * 0.2} ${-size * 0.48} ${size} ${-size * 0.1} ${size * 0.25} ${size * 0.48}Z`,
      '#58d6ff',
      '#0c3975',
      0.9,
    );
    poly([-size * 0.9, 0, -size * 0.16, -size * 0.42, size * 0.88, -size * 0.1], '#f0ffff');
  }
  end();
}

function dragonUpperSkull() {
  // Flaring razor frost-flame mane swept aggressively backward.
  path(
    'M-20 -12Q-52 -52 -106 -56L-62 -30 -98 -32 -44 -6 -84 4 -40 16 -82 44Q-34 40 -8 18Z',
    grad(-96, 0, -10, 0, '#1056c928', '#158be0d6', '#afffff'),
    '#66fbff',
    2.2,
  );
  // Massive swept twin golden-ivory jagged dragon antlers.
  for (const side of [-1, 1]) {
    save(-16, -8, side * 0.24, 1.15, side);
    path(
      'M8 -6Q-42 -16 -86 -54L-52 -42 -64 -62 -26 -34 -32 -52 16 -14Z',
      grad(-44, -52, -26, -8, '#fffef0', '#ffcf4d', '#b84c1c'),
      ink,
      2.6,
    );
    path('M-79 -49L-48 -37 -58 -56 -20 -26 -28 -46 10 -12 -28 -25Z', '#fff9b5');
    end();
  }
  // Fierce armored upper skull, furrowed predator brow and hooked snout.
  path(
    'M-14 -34L14 -29 29 -13 52 -12 64 -3 58 13 43 17 26 9 8 10 -18 28 -48 31 -32 14 -60 10 -36 -3 -59 -27 -31 -22 -44 -39Z',
    grad(0, -36, 0, 26, '#f6ffff', '#4df6ff', '#0074c4', '#16205a'),
    ink,
    3.4,
  );
  // Deep predatory eye socket and cheek armor plates.
  path('M-48 -21L-6 -16 18 -4 -8 6 -38 22 -20 4 -45 8 -24 -4Z', '#102e66');
  path('M-34 -32L8 -25 22 -14 -6 -19 -24 -14 -14 -21Z M20 -11L50 -9 60 -2 34 -4Z', '#e4ffff');
  path('M-36 22L-4 4 10 6 -12 18Z', '#54fff4');
  // Jagged swept cheek crest spines.
  path(
    'M-26 -24L-68 -43 -48 -21 -86 -28 -58 -8 -74 -3 -40 8 -55 -14Z',
    grad(-74, -34, -40, 2, '#f2ffff', '#6be0ff', '#2072b8'),
    ink,
    1.9,
  );
  path('M-36 -32L-16 -49 -5 -35 6 -41 15 -26 -10 -30 -21 -25Z', '#88ebff', ink, 1.8);
  path('M-17 -45L-12 -32 -29 -31Z M5 -38L10 -29 -5 -32Z', WHITE);
  // Fierce angled brow and glowing predator eye.
  path('M-36 -17L-4 -12 15 -4 -4 2 -20 -6Z', '#ffdf4d', ink, 1.8);
  path('M-24 -12L8 -5 -6 -3Z', '#fff9d6');
  poly([-7, -9, -2, -10, -5, -4, -9, -5], '#ff2a3c');
  // Oversized razor-sharp upper fangs curving down to tear.
  for (const [fx, fy, len, w] of [
    [48, 12, 22, 6.2],
    [35, 11, 16, 4.8],
    [22, 9, 19, 5.4],
    [10, 9, 13, 4.2],
  ]) {
    path(`M${fx - w} ${fy}L${fx + w * 0.4} ${fy} ${fx - 2} ${fy + len}Z`, '#f6ffff', ink, 1.7);
    path(`M${fx - w * 0.55} ${fy + 1}L${fx} ${fy + 1} ${fx - 1.5} ${fy + len * 0.78}Z`, '#fffef2');
  }
  oval(48, -2, 5.5, 2.4, ink);
}

function dragonLowerJaw() {
  // Heavy articulated lower jaw pivoted at origin (rear hinge) for snapping bites.
  path('M-6 -4L46 -2 62 12 48 25 14 28 -16 14Z', '#09214a', ink, 3);
  path(
    'M-8 4L24 14 56 8 46 25 10 30 -20 15Z',
    grad(0, 4, 0, 30, '#8ff1ff', '#1f8ed6', '#103470'),
    ink,
    2.4,
  );
  // Swept chin spikes beneath the jaw.
  path('M-6 18L-28 32 -8 24 -22 39 8 28 22 38 18 25 40 28 28 19Z', '#78e6ff', ink, 1.8);
  // Sharp upturned interlocking lower fangs.
  for (const [fx, fy, len, w] of [
    [47, 7, 18, 5.2],
    [34, 9, 14, 4.4],
    [21, 9, 15, 4.6],
    [9, 8, 11, 3.8],
  ]) {
    path(`M${fx - w} ${fy}L${fx + w * 0.5} ${fy} ${fx + 2} ${fy - len}Z`, '#ecffff', ink, 1.6);
  }
}

function dragonClaw(x, y, tilt, scale, phase, front) {
  save(x, y, tilt + 0.18 * sin(phase * 1.4), scale * (front ? 1.12 : 0.94), front ? 1 : -1);
  // Muscular armored dragon forelimb lunging forward with raking talons.
  path(
    'M-26 2Q-12 -14 14 -10L34 -4 26 8 4 10 -18 14Z',
    front ? grad(-20, -10, 30, 10, '#135ba8', '#22b7ef', '#a8ffff') : '#1c4487',
    ink,
    2.2,
  );
  path('M-14 -8L10 -18 6 -6 22 -14 16 -4 -6 -2Z', front ? '#8df4ff' : '#3d8fd4', ink, 1.4);
  // Three ferocious curved talons raking forward.
  for (const [i, [tx, ty, a, len]] of [
    [28, -9, -0.34, 29],
    [34, 0, -0.04, 34],
    [26, 9, 0.28, 26],
  ].entries()) {
    save(tx, ty, a);
    path(
      `M-4 -4Q${len * 0.55} -6 ${len} 2Q${len * 0.45} 3 -4 4Z`,
      grad(0, -4, len, 2, '#fffce6', '#ffd254', '#ffffff'),
      ink,
      1.6,
    );
    if (!viewport.lowFX) {
      save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha *= 0.72;
      line([len * 0.2, 0, len + 26 + i * 5, 2 + (i - 1) * 4], i === 1 ? WHITE : '#6efbff', 2.4);
      end();
    }
    end();
  }
  end();
}

function crest(x, y, angle, time) {
  const chomp = 0.5 + 0.5 * sin(time * 26);
  const jawOpen = 0.16 + 0.48 * chomp;
  const snapFlash = clamp((0.36 - chomp) / 0.36);

  save(x, y, angle, 1.42);
  halo(4, 0, 142, '#5ce6ff', 0.72);
  halo(28, 10, 62 + 24 * chomp, '#b8ffff', 0.45 + 0.35 * snapFlash);

  upperCrown ??= layer(
    190,
    144,
    () => {
      c.translate(116, 72);
      dragonUpperSkull();
    },
    2,
  );
  lowerCrown ??= layer(
    112,
    78,
    () => {
      c.translate(34, 24);
      dragonLowerJaw();
    },
    2,
  );

  // Blazing inner maw energy furnace between the snapping jaws.
  save(14, 14);
  c.globalCompositeOperation = 'lighter';
  halo(16, 4, 36 + 18 * chomp, '#42f6ff', 0.78);
  halo(22, 4, 18 + 8 * chomp, WHITE, 0.85);
  end();

  // Articulated snapping lower jaw.
  save(-8, 12, jawOpen);
  c.drawImage(lowerCrown, -34, -24, 112, 78);
  end();

  // Fierce upper skull drawn over the jaw hinge.
  c.drawImage(upperCrown, -116, -72, 190, 144);

  // Snapping bite-energy fangs & jaw shockwave whenever the dragon chomps down.
  if (snapFlash > 0.05) {
    save(42, 14);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha *= snapFlash * 0.92;
    for (const s of [-1, 1]) {
      poly([-18, s * 28, 16, s * 10, 42, 0, 14, s * 4], '#78ffff');
      poly([-8, s * 20, 16, s * 6, 36, 0, 12, s * 2], WHITE);
    }
    oval(14, 0, 16 + 26 * (1 - snapFlash), 28 + 18 * (1 - snapFlash), null, '#a6ffff', 3.4);
    end();
  }

  // Fierce glowing predator eye flare and streaming golden eye flame.
  halo(-6, -8, 19, '#ffe145', 0.96);
  if (!viewport.lowFX) {
    save(-6, -8);
    c.globalCompositeOperation = 'lighter';
    const flame = sin(time * 22) * 8;
    poly([2, 0, -24, -10 + flame * 0.3, -58, -16 + flame, -28, -2 + flame * 0.2], '#ffdc4dc4');
    poly([2, 0, -18, -5 + flame * 0.2, -38, -8 + flame * 0.6, -18, 0], WHITE);
    end();
  }

  // Wild whipping spirit dragon whiskers.
  for (const side of [-1, 1]) {
    const whisker = new Path2D();
    whisker.moveTo(46, 2);
    whisker.bezierCurveTo(
      2,
      4 + side * 78,
      -72,
      side * (16 + 26 * sin(time * 19)),
      -132,
      side * (44 + 18 * cos(time * 16)),
    );
    c.strokeStyle = '#1270be';
    c.lineWidth = 4.6;
    c.stroke(whisker);
    c.strokeStyle = '#eeffff';
    c.lineWidth = 2.1;
    c.stroke(whisker);
  }
  end();
}

// Project a thicker, muscular armored helix onto the arrow axis. Split the coils by
// depth so the shaft alternates behind and in front, flanked by tearing claws, snapping jaws,
// sculpted frost tail, silky tapered aura ribbons, and falling ice dust under real gravity.
function dragonCoils(age, drawShaft, dir = 0) {
  const low = viewport.lowFX;
  const length = Math.min(820, Math.max(58, age * bow.speed - 44));
  const count = Math.max(22, Math.ceil(length / (low ? 10 : 6)));
  const phase = age * 21;
  const points = [];
  const pitch = 236;
  const turns = length / pitch;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const a = phase - t * TAU * turns;
    const radius = 42 + 26 * sin(t * PI);
    const z = cos(a);
    const r = (22 + 5 * z) * (1 - t * t * 0.72) * (0.36 + 0.64 * clamp((1 - t) * 4.5));
    const tilt = Math.atan((z * radius * TAU) / pitch);
    points.push({ x: -72 - length * t, y: sin(a) * radius, z, r, tilt });
  }

  // Local-space world-DOWN gravity vector (invariant across left/right/diagonal aim angles).
  const gx = sin(dir);
  const gy = Math.abs(cos(dir));
  const mist = dragonMist();

  // 1) Soft, seamless feathered frost-mist aura hugging the dragon's spine and tapering cleanly to the tail.
  const mistStep = low ? 5 : 3;
  for (let i = 0; i <= count; i += mistStep) {
    const t = i / count;
    const p = points[i];
    const rad = (58 + 20 * sin(t * PI)) * (1 - t * 0.52);
    save(p.x, p.y);
    c.globalAlpha *= (0.56 + 0.18 * (1 - t)) * (1 - t * 0.45);
    c.drawImage(mist, -rad, -rad, rad * 2, rad * 2);
    end();
  }

  // 2) Silky razor-tapered spirit-frost wind ribbons weaving organically around the dragon's coils.
  const ribbonCount = low ? 1 : 3;
  for (let k = 0; k < ribbonCount; k++) {
    const pts = [];
    const offset = (k - (ribbonCount - 1) / 2) * 1.35;
    const amp = 18 + k * 7;
    const step = low ? 3 : 2;
    for (let i = 0; i <= count; i += step) {
      const t = i / count;
      const p = points[i];
      const env = sin(PI * t) ** 0.75;
      const wave = sin(phase * 1.15 - t * 11 + offset) * amp * env;
      const ox = -sin(p.tilt) * wave;
      const oy = cos(p.tilt) * wave;
      pts.push(p.x + ox, p.y + oy);
    }
    dragonRibbon(
      pts,
      k === 1 ? 6.2 : 3.8,
      '#28b6ff00',
      k === 1 ? '#58ecff84' : '#32c8ff66',
      '#eaffffdd',
      0.75,
    );
    if (!low) {
      dragonRibbon(pts, k === 1 ? 2.1 : 1.2, '#ffffff00', '#d8ffffaa', WHITE, 0.8);
    }
  }

  // 3) Sinking cold frost vapor clouds & cascading ice shards / ice dust falling downward under gravity.
  const vaporStep = low ? 6 : 3;
  for (let i = 0; i <= count; i += vaporStep) {
    const t = i / count;
    const p = points[i];
    const drift = (age * 2.5 + i * 0.38197) % 1;
    const fall = 18 * drift + 92 * drift * drift;
    const trail = 64 * drift;
    const sway = sin(i * 2.1 + drift * 5) * 14 * drift;
    const vx = p.x - trail + gx * fall + sway;
    const vy = p.y + gy * fall + (sin(i * 1.7) * 14);
    const alpha = sin(PI * drift) * (1 - t * 0.45);
    const vr = (26 + 24 * drift) * (1 - t * 0.35);
    save(vx, vy, 0, 1.35, 0.82);
    c.globalAlpha *= alpha * 0.46;
    c.drawImage(mist, -vr, -vr, vr * 2, vr * 2);
    end();
  }

  // Follow the local normal so the armored belly and dorsal ridge bend with the spine.
  function band(start, end, lower, upper, fill, stroke = null) {
    const ribbon = [];
    const point = (p, k) => ribbon.push(p.x - sin(p.tilt) * p.r * k, p.y + cos(p.tilt) * p.r * k);
    for (let j = start; j <= end; j++) point(points[j], lower);
    for (let j = end; j >= start; j--) point(points[j], upper);
    poly(ribbon, fill, stroke, 2.2);
  }
  const body = (front) => {
    for (let start = 0; start < count; ) {
      let end = start + 1;
      const near = points[start].z > 0;
      while (end < count && points[end].z > 0 === near) end++;
      if (near === front) {
        band(start, end, -1, 1, front ? '#0f64b5' : '#1b3a82', ink);
        band(start, end, -0.94, -0.45, front ? '#8bf8ff' : '#25b5f2');
        band(start, end, 0.22, 0.9, front ? '#d4fff8' : '#58aee8');
      }
      start = end;
    }
    const stride = Math.max(2, Math.round((17 * count) / length));
    for (let i = count - stride; i > 0; i -= stride) {
      const p = points[i];
      if (p.z > 0 !== front || p.r < 3.5) continue;
      save(p.x, p.y, p.tilt, p.r / 15);
      // Larger, sharper jagged dorsal spikes and sweeping armored scales.
      path('M-10 -13L-32 -39 -8 -27 -13 -35 13 -14 2 -9Z', front ? '#98f6ff' : '#3d9ad6', ink, 1.8);
      path('M-29 -36L-6 -24 6 -16 -10 -20Z', WHITE);
      path('M-20 -31L-10 -20 -1 -15Z', '#2784e0');
      path('M-10 -12L8 -9 13 -2 -5 7 -15 4 -2 -1Z', front ? '#1ce4f2' : '#2c86d4', ink, 1.5);
      line([-5, 7, 0, 15], '#123969', 1.4);
      end();
    }
  };

  // Sculpted crystalline dragon tail fin & frost-flame streamers attached seamlessly at the tail end.
  const tail = points[count];
  const prevTail = points[Math.max(0, count - 2)];
  const tailTilt = Math.atan2(prevTail.y - tail.y, prevTail.x - tail.x);
  if (length > 72) dragonTail(tail.x, tail.y, tailTilt, age, low);

  // Far tearing dragon claw behind the shaft.
  const farClaw = points[Math.min(count, 4)];
  if (farClaw) dragonClaw(farClaw.x + 28, farClaw.y - 26, farClaw.tilt - 0.16, 0.92, phase + 1.4, false);

  body(false);
  drawShaft();
  body(true);

  // Near tearing dragon claw lunging aggressively in front of the coils.
  const nearClaw = points[Math.min(count, 2)];
  if (nearClaw) dragonClaw(nearClaw.x + 34, nearClaw.y + 24, nearClaw.tilt + 0.14, 1.08, phase, true);

  // Fine, razor-thin spirit lightning filaments surging along the front coils.
  if (!low && points.length > 6) {
    save();
    c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 2; k++) {
      const pts = [];
      const limit = Math.min(count, 18);
      for (let i = 0; i < limit; i += 2) {
        const p = points[i];
        const env = sin((PI * i) / limit);
        const jag = (i % 4 === 0 ? 1 : -1) * (10 + 9 * sin(age * 45 + i * 3 + k * 5)) * env;
        pts.push(p.x, p.y + jag * (k === 0 ? 1 : -1));
      }
      dragonRibbon(pts, 2.4, '#4eeeff00', '#58f2ff84', WHITE, 0.7);
      dragonRibbon(pts, 0.9, '#ffffff00', '#e6ffffcc', WHITE, 0.8);
    }
    end();
  }

  // Foreground raining ice shards, glittering frost crystals, and snow/ice dust falling downward.
  const dustStep = low ? 5 : 2;
  for (let i = 0; i <= count; i += dustStep) {
    const t = i / count;
    const p = points[i];
    const subCount = low ? 1 : 3;
    for (let j = 0; j < subCount; j++) {
      const seed = i * 3.17 + j * 11.4;
      const drift = (age * (2.1 + 0.65 * j) + seed * 0.2718) % 1;
      const fall = (28 + 22 * j) * drift + (148 + 46 * (i % 3)) * drift * drift;
      const drag = (38 + 26 * j) * drift;
      const spreadX = sin(seed * 2.3) * 24;
      const spreadY = cos(seed * 1.9) * 20;
      const fx = p.x - drag + spreadX + gx * fall;
      const fy = p.y + spreadY + gy * fall;
      const alpha = sin(PI * drift) * (1 - t * 0.28);
      save();
      c.globalAlpha *= alpha;
      if ((i + j) % 3 === 0) {
        // Tumbling faceted ice shard with a delicate falling frost trail behind it.
        const streak = 14 + 18 * drift;
        line([fx - gx * streak + 6, fy - gy * streak, fx, fy], '#98f4ff92', 1.6);
        iceDustParticle(fx, fy, seed + age * (j ? -7 : 8), (8.2 + (i % 4) * 2.2) * (1 - drift * 0.32), false);
      } else if ((i + j) % 3 === 1) {
        // Shimmering 4-point frost-dust sparkle falling like frozen snow.
        const twinkle = 0.62 + 0.38 * sin(age * 24 + seed);
        c.globalAlpha *= twinkle;
        iceDustParticle(fx, fy, drift * 2.5 + seed, (4.8 + (i % 3) * 1.8) * (1 - drift * 0.26), true);
      } else {
        // Crisp ice-powder speck & soft frost halo drifting downward.
        const r = (2.1 + (i % 3) * 0.9) * (1 - drift * 0.3);
        oval(fx, fy, r, r, j === 1 ? WHITE : '#7ceeff', '#0e3c7866', 0.8);
      }
      end();
    }
  }

  const head = points[0];
  crest(head.x + 12, head.y, 0.2 * cos(phase), age);
}

export { dragonCoils };
