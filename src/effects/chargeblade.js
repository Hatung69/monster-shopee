import { chargeBlade } from '../content/weapons.ts';
import { c, end, grad, halo, layer, line, oval, path, poly, save, WHITE } from '../core/canvas.js';
import { PI, TAU, clamp, cos, mix, seeded, sin, smooth } from '../core/math.ts';
import { session, viewport } from '../game/state.js';

const pal = chargeBlade.palette;
const orange = '#ff7414';
const orangeDeep = '#e83e04';
const glows = new Map();
const pillars = new Map();

// Cached ultra-soft radial glow sprites so Charge Blade plasma, craters and electric
// aura blend seamlessly with zero hard polygon rims or per-frame gradient allocations.
function glowSprite(kind) {
  if (!glows.has(kind)) {
    glows.set(
      kind,
      layer(96, 96, () => {
        const g = c.createRadialGradient(48, 48, 0, 48, 48, 46);
        if (kind === 'electric') {
          g.addColorStop(0, '#e8ffff88');
          g.addColorStop(0.28, '#58e8ff62');
          g.addColorStop(0.62, '#1888f028');
          g.addColorStop(1, '#1888f000');
        } else if (kind === 'orange') {
          g.addColorStop(0, '#ffe8c286');
          g.addColorStop(0.3, '#ff822468');
          g.addColorStop(0.64, '#e03c0428');
          g.addColorStop(1, '#e03c0400');
        } else if (kind === 'smoke') {
          g.addColorStop(0, '#3a1b0882');
          g.addColorStop(0.45, '#5a2a0c42');
          g.addColorStop(0.78, '#7a3c1214');
          g.addColorStop(1, '#3a1b0800');
        } else {
          g.addColorStop(0, '#fffce08c');
          g.addColorStop(0.3, '#ffd24a64');
          g.addColorStop(0.64, '#e07e1226');
          g.addColorStop(1, '#e07e1200');
        }
        c.fillStyle = g;
        c.beginPath();
        c.arc(48, 48, 46, 0, TAU);
        c.fill();
      }),
    );
  }
  return glows.get(kind);
}

function softGlow(x, y, rx, ry, kind = 'gold', alpha = 1) {
  if (alpha <= 0.01) return;
  save(x, y);
  c.globalAlpha *= alpha;
  c.drawImage(glowSprite(kind), -rx, -ry, rx * 2, ry * 2);
  end();
}

// Smooth razor-tapered ribbon polygon: 0px tail -> sleek body -> 0px needle tip.
function taperedRibbon(pts, maxHalf, tailCol, midCol, headCol, power = 0.82) {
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

// Sleek broken tapered shockwave arc around an ellipse (replaces blunt flat oval rings).
function shockArc(cx, cy, rx, ry, start, sweep, maxHalf, col, alpha = 1) {
  if (alpha <= 0.01) return;
  const segs = viewport.lowFX ? 7 : 11;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const a = start + (i / segs) * sweep;
    pts.push(cx + cos(a) * rx, cy + sin(a) * ry);
  }
  save();
  c.globalAlpha *= alpha;
  taperedRibbon(pts, maxHalf, col + '00', col + 'b8', WHITE, 0.78);
  taperedRibbon(pts, maxHalf * 0.42, '#ffffff00', '#ffffffcc', WHITE, 0.82);
  end();
}

// Razor-sharp tapered electric lightning bolt with silky luminous core and fine fork.
// Set glow = true for vibrant glowing-orange SAED discharge arcs.
/** @param {string} [col] */
function silkBolt(x0, y0, x1, y1, seed, amp, halfWidth, col = pal.bolt, fork = true, glow = false) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 6) return;
  const nx = -dy / len;
  const ny = dx / len;
  const segs = viewport.lowFX ? 6 : 9;
  const pts = [x0, y0];
  for (let i = 1; i < segs; i++) {
    const f = i / segs;
    const jag = (sin(seed * 17.3 + i * 11.7) * 0.72 + cos(seed * 9.7 + i * 21.3) * 0.28) * amp * sin(PI * f);
    pts.push(x0 + dx * f + nx * jag, y0 + dy * f + ny * jag);
  }
  pts.push(x1, y1);
  if (glow) {
    // Wide luminous molten-orange outer bloom -> saturated glowing-orange sheath -> hot peach-white core.
    taperedRibbon(pts, halfWidth * 3.9, col + '00', '#ff54005c', '#ff7b1478', 0.66);
    taperedRibbon(pts, halfWidth * 2.15, col + '00', '#ff7c18cc', '#ffb63ae8', 0.7);
    taperedRibbon(pts, halfWidth * 0.8, '#fff0d600', '#fff4dfee', WHITE, 0.76);
  } else {
    taperedRibbon(pts, halfWidth * 2.15, col + '00', col + '76', col + 'a8', 0.7);
    taperedRibbon(pts, halfWidth * 0.82, '#ffffff00', '#ffffffdd', WHITE, 0.75);
  }
  if (fork && !viewport.lowFX && segs >= 8) {
    const idx = 4;
    const mx = pts[idx * 2];
    const my = pts[idx * 2 + 1];
    const side = sin(seed * 9.1) >= 0 ? 1 : -1;
    const fx = mx + dx * 0.26 + nx * side * amp * 1.4;
    const fy = my + dy * 0.26 + ny * side * amp * 1.4;
    const midX = mix(mx, fx, 0.5) - ny * side * 6;
    const midY = mix(my, fy, 0.5) + nx * side * 6;
    if (glow) {
      taperedRibbon([mx, my, midX, midY, fx, fy], halfWidth * 2.2, col + '00', '#ff640872', '#ff8e248a', 0.72);
      taperedRibbon([mx, my, midX, midY, fx, fy], halfWidth * 0.9, '#fff0d600', '#ffc458d8', WHITE, 0.76);
    } else {
      taperedRibbon([mx, my, midX, midY, fx, fy], halfWidth * 0.9, col + '00', col + 'a4', WHITE, 0.75);
    }
  }
}

// Crisp rotating golden-and-electric mechanical cogwheel rune for Morph & Perfect Block.
/** @param {string} [col] */
function goldenGear(x, y, r, rot, alpha, col = pal.mid) {
  if (alpha <= 0.01) return;
  save(x, y, rot);
  c.globalAlpha *= alpha;
  const teeth = 12;
  const pts = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * TAU;
    const rad = i % 2 === 0 ? r : r * 0.82;
    pts.push(cos(a) * rad, sin(a) * rad);
  }
  poly(pts, null, col, 2.0);
  oval(0, 0, r * 0.66, r * 0.66, null, WHITE, 1.35);
  path(`M0 ${-r * 0.48}L${r * 0.36} 0 0 ${r * 0.48} ${-r * 0.36} 0Z`, null, WHITE, 1.5);
  end();
}

// Sculpted smooth beta-curve crescent slash ribbon (supports both metallic-gold & electric-cyan).
function chargeCrescent({
  radius,
  width,
  start,
  sweep,
  drift,
  fade,
  yScale = 1,
  rotation = 0,
  flipY = 1,
  heavy = false,
  electric = false,
  seed = 1,
}) {
  if (fade <= 0.005) return;
  const driftEase = 1 - (1 - clamp(drift)) ** 2.1;
  const head = start + sweep * (0.42 + 0.58 * smooth(clamp(drift * 4.4 + 0.32)));
  const tail = mix(start, head - Math.sign(sweep) * 0.24, clamp(0.68 * driftEase ** 1.15, 0, 0.88));
  if (Math.abs(head - tail) < 0.06) return;

  const rimCol = electric ? pal.electricDeep : pal.rim;
  const midCol = electric ? pal.electric : pal.mid;
  const coreCol = electric ? '#f2ffff' : pal.core;
  const shadowCol = electric ? '#082040' : pal.shadow;

  const steps = viewport.lowFX ? 18 : 34;
  const profile = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = mix(tail, head, t);
    const arcSin = sin(t * PI);
    const beta = 2.71 * t ** 1.04 * (1 - t) ** 0.54;
    const flare = (heavy ? 20 : 12) * arcSin ** 0.72 + (heavy ? 18 : 10) * driftEase * t ** 0.6;
    const ripple = 1 + 0.032 * sin(t * 10 - drift * 8) * arcSin;
    profile.push({
      x: cos(a),
      y: sin(a),
      lip: radius + flare,
      thickness: width * (1 - 0.34 * driftEase) * beta * ripple,
    });
  }
  const edge = (depth) => {
    const pts = [];
    for (const { x, y, lip, thickness } of profile) {
      const r = lip - depth * thickness;
      pts.push(x * r, y * r * yScale);
    }
    return pts;
  };
  const rim = edge(0);
  const p0 = profile[0];
  const p1 = profile[Math.round(steps * 0.88)];
  const gx0 = p0.x * p0.lip;
  const gy0 = p0.y * p0.lip * yScale;
  const gx1 = p1.x * p1.lip;
  const gy1 = p1.y * p1.lip * yScale;

  save(0, 0, rotation, 1, flipY);
  const opacity = c.globalAlpha;
  c.lineJoin = c.lineCap = 'round';
  const band = (outside, inside, fill, alpha) => {
    const inner = [];
    for (let i = inside.length - 2; i >= 0; i -= 2) inner.push(inside[i], inside[i + 1]);
    c.globalAlpha = opacity * fade * alpha;
    poly([...outside, ...inner], fill);
  };

  c.globalCompositeOperation = 'source-over';
  band(
    edge(-0.08),
    edge(1.16),
    grad(gx0, gy0, gx1, gy1, shadowCol + '00', shadowCol + '76', rimCol + '62'),
    heavy ? 0.52 : 0.4,
  );
  band(
    rim,
    edge(0.94),
    grad(gx0, gy0, gx1, gy1, rimCol + '00', rimCol + 'be', midCol + 'e8', coreCol + 'ea'),
    heavy ? 0.88 : 0.78,
  );

  c.globalCompositeOperation = 'lighter';
  band(
    edge(-0.2),
    edge(0.56),
    grad(gx0, gy0, gx1, gy1, rimCol + '00', midCol + '6a', coreCol + '62'),
    heavy ? 0.46 : 0.34,
  );
  band(
    rim,
    edge(0.16),
    grad(gx0, gy0, gx1, gy1, midCol + '00', midCol + 'c2', coreCol, WHITE),
    heavy ? 0.96 : 0.9,
  );

  if (!viewport.lowFX) {
    // Sleek tapered outer cutting filament + snapping lightning arc hugging the blade curve.
    c.globalAlpha = opacity * fade * 0.78;
    taperedRibbon(rim.slice(2), (heavy ? 1.8 : 1.3) * (1 - 0.3 * driftEase), midCol + '00', coreCol, WHITE, 0.8);
    const a1 = profile[Math.round(steps * 0.16)];
    const a2 = profile[Math.round(steps * 0.86)];
    silkBolt(
      a1.x * (a1.lip + 5),
      a1.y * (a1.lip + 5) * yScale,
      a2.x * (a2.lip + 5),
      a2.y * (a2.lip + 5) * yScale,
      seed + Math.floor(drift * 10),
      heavy ? 15 : 10,
      heavy ? 1.65 : 1.15,
      electric ? pal.electric : pal.bolt,
      heavy,
    );
  }
  end();
}

function chargeSparks(age, life, count, reach, seed, accent = 'none') {
  if (viewport.lowFX || age < 0 || age >= life) return;
  const u = age / life;
  const fade = 1 - smooth(u);
  const r = seeded(seed);
  const opacity = c.globalAlpha;
  save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const a = r(0, TAU) + u * r(-0.7, 0.7);
    const dist = reach * (0.16 + 0.84 * (1 - (1 - u) ** 1.95)) * r(0.45, 1.25);
    const x = cos(a) * dist;
    const y = sin(a) * dist * r(0.55, 1) - u * r(6, 42);
    const len = r(7, 17) * (1 - 0.44 * u);
    const w = r(1.3, 3.2) * (1 - 0.4 * u);
    const col =
      accent === 'electric' && i % 3 === 1
        ? pal.electric
        : accent === 'orange' && i % 3 === 1
          ? orange
          : i % 3 === 0
            ? WHITE
            : pal.mid;
    save(x, y, a);
    c.globalAlpha = opacity * fade * r(0.55, 0.98);
    poly([-len, 0, -len * 0.12, -w, len * 0.72, 0, -len * 0.12, w], col);
    end();
  }
  end();
}

// Cached 2D feathered vertical energy plume sprite — smooth horizontal Gaussian-like fade
// and organic tapered silhouette so SAED phial pillars have zero hard triangular edges.
function pillarSprite(kind) {
  if (!pillars.has(kind)) {
    pillars.set(
      kind,
      layer(128, 256, () => {
        const cx = 64;
        const slices = 72;
        const stops =
          kind === 'orange'
            ? ['#ff480000', '#ff540822', '#ff7a1878', '#ffb63ad6', '#ff7a1878', '#ff540822', '#ff480000']
            : kind === 'core'
              ? ['#ffe89e00', '#ffefc02a', '#fff8de98', '#ffffffff', '#fff8de98', '#ffefc02a', '#ffe89e00']
              : ['#df7b0c00', '#ef9c1c28', '#ffd24886', '#fff6c4e2', '#ffd24886', '#ef9c1c28', '#df7b0c00'];
        for (let i = 0; i < slices; i++) {
          const f = i / (slices - 1);
          const y = 252 - f * 246;
          // Smooth organic concave-to-spire plasma taper, widest near the ground crater.
          const halfW = Math.max(2, 60 * (1 - f ** 1.12) ** 0.88 * (0.9 + 0.14 * sin(PI * f)));
          const vFade = smooth(f / 0.06) * (1 - f) ** 1.08;
          if (vFade <= 0.004) continue;
          const g = c.createLinearGradient(cx - halfW, 0, cx + halfW, 0);
          g.addColorStop(0, stops[0]);
          g.addColorStop(0.18, stops[1]);
          g.addColorStop(0.36, stops[2]);
          g.addColorStop(0.5, stops[3]);
          g.addColorStop(0.64, stops[4]);
          g.addColorStop(0.82, stops[5]);
          g.addColorStop(1, stops[6]);
          c.globalAlpha = vFade * 0.72;
          c.fillStyle = g;
          c.fillRect(cx - halfW, y - 5.5, halfW * 2, 11);
        }
      }),
    );
  }
  return pillars.get(kind);
}

function featheredPillar(baseW, height, kind, alpha) {
  if (alpha <= 0.005 || height < 4 || baseW < 1) return;
  save();
  c.globalAlpha *= alpha;
  c.drawImage(pillarSprite(kind), -baseW, -height, baseW * 2, height);
  end();
}

function drawChargeBladeEffect(v) {
  const age = v.max - v.life;
  const u = clamp(age / Math.max(v.max, 1e-4));
  const fade = 1 - smooth(u);
  const low = viewport.lowFX;
  c.scale(v.dir || 1, 1);

  if (v.move === 'slash1') {
    // Combo 1 — Heavy Metallic-Gold Diagonal Cleave with sleek electric-cyan rim resonance!
    chargeCrescent({
      radius: 158,
      width: 56,
      start: -2.04,
      sweep: 2.74,
      drift: u,
      fade,
      rotation: 0.16,
      heavy: true,
      seed: 103,
    });
    if (!low) {
      chargeCrescent({
        radius: 142,
        width: 24,
        start: -1.88,
        sweep: 2.48,
        drift: clamp(u * 1.08),
        fade: fade * 0.76,
        rotation: 0.22,
        electric: true,
        seed: 117,
      });
    }
    save();
    c.globalCompositeOperation = 'lighter';
    softGlow(64, -14, 78 * fade, 78 * fade, 'gold', 0.62 * fade);
    // Razor speed-slash ray cutting diagonally downward along the cleave impact line.
    const ray = 186 * (0.4 + 0.6 * (1 - (1 - u) ** 2.2));
    save(24, -22, 0.48);
    taperedRibbon([-32, 0, ray * 0.5, 0, ray, 0], 7.5 * fade, pal.rim + '00', pal.mid + 'd8', WHITE, 0.72);
    taperedRibbon([-18, 0, ray * 0.5, 0, ray * 0.94, 0], 2.6 * fade, '#ffffff00', WHITE, WHITE, 0.75);
    end();
    end();
    chargeSparks(age, v.max, 14, 162, 107, 'electric');
    return;
  }

  if (v.move === 'slash2') {
    // Combo 2 — Heavy Spinning Rising Cross-Slash Uppercut with twin Gold + Electric-Blue arcs!
    chargeCrescent({
      radius: 172,
      width: 60,
      start: 1.66,
      sweep: -3.08,
      drift: u,
      fade,
      rotation: -0.24,
      heavy: true,
      seed: 211,
    });
    chargeCrescent({
      radius: 148,
      width: 32,
      start: 1.48,
      sweep: -2.86,
      drift: clamp(u * 1.06),
      fade: fade * 0.84,
      rotation: -0.16,
      electric: true,
      seed: 229,
    });
    save();
    c.globalCompositeOperation = 'lighter';
    const reach = 216 * (0.42 + 0.58 * (1 - (1 - u) ** 2.2));
    save(22, -16, -0.78);
    taperedRibbon([-28, 0, reach * 0.52, 0, reach, 0], 11 * fade, pal.rim + '00', pal.mid + 'e4', WHITE, 0.72);
    taperedRibbon([-16, 0, reach * 0.52, 0, reach * 0.96, 0], 4.2 * fade, pal.electric + '00', pal.electric, WHITE, 0.75);
    end();
    softGlow(38, -56, 86 * fade, 86 * fade, 'gold', 0.65 * fade);
    if (!low) softGlow(48, -68, 62 * fade, 62 * fade, 'electric', 0.48 * fade);
    end();
    chargeSparks(age, v.max, 16, 178, 223, 'electric');
    return;
  }

  if (v.move === 'thrust') {
    // Combo 3 — Phial Overdrive Shield Ram: giant spectral horned-shield battering-ram crest,
    // supersonic golden-blue bow-wave barrier, staggered Mach rings & forward phial lightning!
    const travel = 1 - (1 - u) ** 2.35;
    const snap = smooth(clamp(u * 5.2 + 0.15));
    save(20, 0);

    // 1) Giant expanding spectral horned-shield projection surging forward off the shield face!
    const crestX = 12 + 126 * travel;
    const crestS = mix(0.85, 2.05, travel);
    save(crestX, 0, 0, crestS * 0.72, crestS);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = fade * 0.48;
    // Pointed horned shield ram silhouette (dark bronze shadow rim so gold pops on bright sky).
    path(
      'M-26 -54Q-6 -64 8 -74Q6 -54 18 -46L44 -16 44 16 18 46Q6 54 8 74Q-6 64 -26 54L-4 28 10 0 -4 -28Z',
      grad(-26, 0, 44, 0, pal.shadow + '00', pal.rim + 'c4', pal.mid),
      pal.shadow,
      2.2,
    );
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = fade * 0.92;
    path(
      'M-18 -48Q-2 -56 10 -66Q8 -48 20 -40L42 -14 42 14 20 40Q8 48 10 66Q-2 56 -18 48L2 24 16 0 2 -24Z',
      grad(-18, 0, 42, 0, pal.rim + '00', pal.mid + 'd8', WHITE),
    );
    path('M18 -44L44 -14 44 14 18 44', null, WHITE, 2.8 * fade + 0.8);
    end();

    // 2) High-contrast supersonic bow-wave crescent & 3 staggered golden-blue Mach shock rings!
    const ramLen = 128 + 204 * travel;
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = fade * 0.42;
    save(ramLen * 0.56, 0);
    path(
      `M-54 ${-92 * snap}Q64 0 -54 ${92 * snap}Q12 0 -54 ${-92 * snap}Z`,
      grad(-50, 0, 52, 0, pal.shadow + '00', pal.rim + 'b8', pal.mid),
    );
    end();

    c.globalCompositeOperation = 'lighter';
    softGlow(24, 0, 108 * fade, 76 * fade, 'gold', 0.82 * fade);
    softGlow(ramLen * 0.45, 0, 96 * fade, 56 * fade, 'electric', 0.52 * fade);

    // Blazing diamond phial core flash + mechanical gear pulse right at the shield strike point.
    goldenGear(8, 0, 34 + 34 * travel, u * 3.6, fade * 0.84, pal.mid);
    save(10, 0, 0, 1, 1);
    for (let i = 0; i < (low ? 4 : 8); i++) {
      const len = (i % 2 === 0 ? 96 : 56) * fade;
      c.globalAlpha = fade * (i % 2 === 0 ? 0.94 : 0.68);
      taperedRibbon([0, 0, len * 0.45, 0, len, 0], (i % 2 === 0 ? 4.4 : 2.4) * fade, '#ffffff00', i % 2 ? pal.electric : pal.mid, WHITE, 0.7);
      c.rotate(TAU / (low ? 4 : 8));
    }
    end();

    // Forward phial plasma jet + 3 staggered Mach shockwave rings!
    taperedRibbon([4, 0, ramLen * 0.52, 0, ramLen, 0], 18 * fade + 3, pal.rim + '00', pal.mid + 'd8', WHITE, 0.68);
    taperedRibbon([6, 0, ramLen * 0.5, 0, ramLen * 0.96, 0], 6.5 * fade + 1.2, '#ffffff00', pal.electric, WHITE, 0.72);
    for (let r = 0; r < (low ? 2 : 3); r++) {
      const rx = 28 + travel * (92 + r * 68);
      const rad = 46 + travel * (54 + r * 24);
      shockArc(rx, 0, rad * 0.34, rad, -1.42, 2.84, (5.8 - r * 1.4) * fade + 1.0, r === 1 ? pal.electric : pal.mid, fade * 0.92);
    }

    // 5 forward-lancing golden & electric-blue lightning spears erupting from the shield push.
    const bolts = low ? 3 : 5;
    for (let i = 0; i < bolts; i++) {
      const a = (i - (bolts - 1) / 2) * 0.21;
      const len = ramLen * (0.8 + 0.22 * sin(i * 4.7));
      c.globalAlpha = fade * 0.95;
      silkBolt(8, 0, cos(a) * len, sin(a) * len, 311 + i * 23 + Math.floor(u * 10), 13, 1.65, i % 2 ? pal.electric : pal.bolt, !low && i % 2 === 1);
    }
    end();
    chargeSparks(age, v.max, 18, 236, 331, 'electric');
    return;
  }

  if (v.move === 'perfectCounter') {
    // Perfect Block — Colossal Aegis Fortress Barrier Shatter + 360° Judgment Shockwave Dome
    // + Homing Gold-Blue Lightning Chains + Secondary Mini-Vortex Thunderclap on the Boss!
    const travel = 1 - (1 - u) ** 2.15;
    const domeR = 54 + 225 * travel;

    // 1) High-contrast dark-gold/cobalt Aegis barrier ring so the 360° dome pops violently on any sky!
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = fade * 0.44;
    oval(0, 0, domeR * 0.96, domeR * 0.86, null, pal.shadow, 10 * fade + 2);
    oval(0, 0, domeR * 0.72, domeR * 0.65, null, pal.electricDeep, 6 * fade + 1.5);

    c.globalCompositeOperation = 'lighter';
    softGlow(0, 0, domeR * 0.94, domeR * 0.88, 'gold', 0.76 * fade);
    softGlow(0, 0, domeR * 0.72, domeR * 0.68, 'electric', 0.72 * fade);

    // Octagonal crystalline Aegis Fortress Barrier facets shattering outward from the shield!
    const facets = low ? 6 : 8;
    const shieldR = 46 + 118 * travel;
    for (let i = 0; i < facets; i++) {
      const a0 = (i / facets) * TAU + u * 0.45;
      const a1 = ((i + 1) / facets) * TAU + u * 0.45;
      const push = 10 + 36 * travel;
      const mx = cos((a0 + a1) * 0.5) * push;
      const my = sin((a0 + a1) * 0.5) * push * 0.88;
      const x0 = mx + cos(a0) * shieldR;
      const y0 = my + sin(a0) * shieldR * 0.88;
      const x1 = mx + cos(a1) * shieldR;
      const y1 = my + sin(a1) * shieldR * 0.88;
      c.globalAlpha = fade * 0.85;
      taperedRibbon([x0, y0, (x0 + x1) * 0.5, (y0 + y1) * 0.5, x1, y1], 3.4 * fade + 0.8, pal.mid + '00', i % 2 ? pal.electric : pal.mid, WHITE, 0.72);
    }

    // Twin interlocking golden + electric-blue mechanical Guard-Point mandala gears!
    goldenGear(0, 0, 52 + 78 * travel, u * 3.4, fade * 0.92, pal.mid);
    goldenGear(0, 0, 36 + 56 * travel, -u * 5.0, fade * 0.82, pal.electric);

    // 360-degree expanding spherical shockwave rings + ground shock ripples beneath Hunter!
    const arcSets = low ? 4 : 6;
    for (let i = 0; i < arcSets; i++) {
      const a0 = (i / arcSets) * TAU + u * 2.2;
      shockArc(0, 0, domeR, domeR * 0.88, a0, 1.05, 6.2 * fade + 1.2, i % 2 ? pal.electric : pal.mid, fade * 0.95);
      if (!low) {
        shockArc(0, 0, domeR * 0.68, domeR * 0.6, -a0 + 0.4, 0.95, 3.8 * fade + 0.9, i % 2 ? pal.mid : pal.electric, fade * 0.82);
      }
    }
    shockArc(0, 58, domeR * 1.08, domeR * 0.22, -0.3 + u * 2, 3.4, 5.2 * fade + 1, pal.mid, fade * 0.88);
    shockArc(0, 58, domeR * 0.88, domeR * 0.18, PI - 0.3 - u * 2, 3.4, 4.0 * fade + 0.9, pal.electric, fade * 0.82);

    // Blinding 8-ray Guard-Point parry flare right on Hunter's shield core.
    save(0, 0, u * 1.2);
    const rays = low ? 4 : 8;
    for (let i = 0; i < rays; i++) {
      const len = (i % 2 === 0 ? 162 : 94) * (0.45 + 0.55 * travel) * fade;
      c.globalAlpha = fade * (i % 2 === 0 ? 0.96 : 0.72);
      taperedRibbon([0, 0, len * 0.45, 0, len, 0], (i % 2 === 0 ? 6.2 : 3.4) * fade, '#ffffff00', i % 2 ? pal.electric : pal.mid, WHITE, 0.65);
      c.rotate(TAU / rays);
    }
    end();

    // 2) Intertwined Gold + Electric-Blue Counter-Judgment Lightning lashing directly into the Boss!
    const tx = v.targetX != null ? v.targetX : (v.reach || 320);
    const ty = v.targetY != null ? v.targetY : -14;
    const chainCount = low ? 3 : 5;
    for (let i = 0; i < chainCount; i++) {
      const curveY = (i - (chainCount - 1) / 2) * 48;
      const mx = tx * 0.5;
      const my = ty * 0.5 + curveY * sin(PI * clamp(u * 2.4));
      c.globalAlpha = fade * 0.96;
      silkBolt(0, 0, mx, my, 419 + i * 29 + Math.floor(u * 12), 20, 2.0, i % 2 ? pal.electric : pal.bolt, false);
      silkBolt(mx, my, tx, ty, 457 + i * 31 + Math.floor(u * 12), 22, 2.1, i % 2 ? pal.bolt : pal.electric, true);
    }

    // 3) Massive Thunderclap Cross-Explosion & Swirling Counter-Shockwave right ON the Boss!
    const hitR = 38 + 152 * travel;
    softGlow(tx, ty, hitR * 1.05, hitR * 1.05, 'electric', 0.78 * fade);
    softGlow(tx, ty, hitR * 0.8, hitR * 0.8, 'gold', 0.88 * fade);
    halo(tx, ty, 64 * fade, WHITE, 0.94 * fade);
    // Bold X-judgment lightning cross cutting straight across the Boss impact point!
    for (const ang of [-0.64, 0.64]) {
      save(tx, ty, ang);
      const xLen = 148 * (0.4 + 0.6 * travel);
      taperedRibbon([-xLen, 0, 0, 0, xLen, 0], 12 * fade + 1.5, pal.electric + '00', ang < 0 ? pal.mid : pal.electric, WHITE, 0.68);
      taperedRibbon([-xLen * 0.88, 0, 0, 0, xLen * 0.88, 0], 4.2 * fade + 0.8, '#ffffff00', WHITE, WHITE, 0.72);
      end();
    }
    for (let k = 0; k < 4; k++) {
      const a0 = (k / 4) * TAU - u * 3.1;
      shockArc(tx, ty, hitR, hitR * 0.84, a0, 1.2, 6.0 * fade + 1.1, k % 2 ? pal.electric : pal.mid, fade * 0.95);
    }
    chargeSparks(age, v.max, 22, domeR * 0.95, 443, 'electric');
    return;
  }

  if (v.move === 'plungeAir') {
    // Aerial Shield Drop: downward-plunging spectral horned-shield meteor barrier & golden-orange slipstream!
    const travel = 1 - (1 - u) ** 2.1;
    const dropY = 78 * travel;
    save(0, dropY);

    // Spectral downward-facing horned shield entry barrier tearing straight down through the air!
    const crestS = mix(0.9, 1.55, travel);
    save(0, 12, PI * 0.5, crestS * 0.78, crestS);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = fade * 0.44;
    path(
      'M-24 -52Q-4 -62 10 -72Q8 -52 20 -44L44 -14 44 14 20 44Q8 52 10 72Q-4 62 -24 52L-4 26 10 0 -4 -26Z',
      grad(-24, 0, 44, 0, pal.shadow + '00', orangeDeep + 'b8', pal.mid),
      pal.shadow,
      2,
    );
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = fade * 0.9;
    path(
      'M-18 -46Q-2 -54 10 -64Q8 -46 20 -38L42 -12 42 12 20 38Q8 46 10 64Q-2 54 -18 46L2 22 14 0 2 -22Z',
      grad(-18, 0, 42, 0, orange + '00', pal.mid + 'd8', WHITE),
    );
    path('M18 -42L42 -12 42 12 18 42', null, WHITE, 2.6 * fade + 0.8);
    end();

    c.globalCompositeOperation = 'lighter';
    softGlow(0, 8, 86 * fade, 72 * fade, 'gold', 0.72 * fade);
    softGlow(0, -14, 74 * fade, 92 * fade, 'orange', 0.56 * fade);

    // Vertical downward shockwave Mach rings + rushing upward golden-orange meteor trails.
    for (let r = 0; r < 2; r++) {
      const ry = -16 - r * 38;
      const rw = 44 + (38 + r * 18) * travel;
      shockArc(0, ry, rw, rw * 0.28, 0.25, 2.64, (4.8 - r * 1.2) * fade + 0.9, r ? orange : pal.mid, fade * 0.9);
    }
    for (let i = -1; i <= 1; i++) {
      const ox = i * 28;
      const len = (138 + (i === 0 ? 48 : 0)) * (0.45 + 0.55 * travel);
      taperedRibbon([ox, -len, ox, -len * 0.45, ox, 18], (i === 0 ? 9.5 : 5.2) * fade, orange + '00', i === 0 ? pal.mid : orange, WHITE, 0.72);
    }
    if (!low) {
      silkBolt(-34, -128, -14, 34, 373 + Math.floor(u * 10), 14, 1.6, orange, true);
      silkBolt(34, -116, 16, 32, 389 + Math.floor(u * 10), 14, 1.5, pal.bolt, false);
    }
    end();
    chargeSparks(age, v.max, 14, 168, 397, 'orange');
    return;
  }

  if (v.move === 'plungeLand') {
    // Aerial Shield Ground-Slam Crash: giant ground-imprinted golden shield seal + wide
    // horizontal shockwave dome + lingering feathered golden-orange phial burst!
    const travel = 1 - (1 - u) ** 2.3;
    const rise = 1 - (1 - clamp(u * 3.2)) ** 2.4;
    const pillarFade = 1 - smooth(clamp((u - 0.34) / 0.66));
    const colH = 166 * rise;
    const colW = 58 * (0.56 + 0.44 * pillarFade);

    // 1) Feathered crater shadow beneath the slammed shield.
    c.globalCompositeOperation = 'source-over';
    softGlow(0, 2, 92 + 96 * travel, 24 + 20 * travel, 'smoke', 0.72 * fade);

    c.globalCompositeOperation = 'lighter';
    // 2) Ground-projected golden diamond shield-crest & rotating mechanical gear seal!
    save(0, -2, 0, 1, 0.26);
    goldenGear(0, 0, 56 + 68 * travel, u * 3.4, fade * 0.88, pal.mid);
    goldenGear(0, 0, 36 + 44 * travel, -u * 4.8, fade * 0.72, orange);
    c.globalAlpha = fade * 0.9;
    const dR = 64 + 88 * travel;
    path(`M0 ${-dR}L${dR * 0.74} 0 0 ${dR} ${-dR * 0.74} 0Z`, null, WHITE, 3.2 * fade + 1);
    end();

    // 3) Wide bilateral ground shockwave rings blasting out in BOTH directions from the shield!
    for (let r = 0; r < (low ? 2 : 3); r++) {
      const rx = 44 + (152 + r * 58) * travel;
      const ry = rx * 0.22;
      c.globalAlpha = fade * (0.48 - r * 0.12);
      oval(0, -3, rx, ry, null, r === 1 ? orange : pal.mid, (8 - r * 2) * fade + 1.4);
      for (let k = 0; k < 2; k++) {
        const a0 = k * PI + u * (r % 2 ? -2.1 : 1.9);
        shockArc(0, -3, rx, ry, a0, 2.3, (5.4 - r * 1.1) * fade + 0.9, r === 1 ? orange : pal.mid, fade * 0.94);
      }
    }

    // 4) Expanding hemispherical shield-impact shockwave dome arching above the slam!
    const domeR = 46 + 142 * travel;
    shockArc(0, -6, domeR, domeR * 0.62, -PI + 0.18, PI - 0.36, 6.2 * fade + 1.2, pal.mid, fade * 0.9);
    if (!low) {
      shockArc(0, -6, domeR * 0.78, domeR * 0.48, -PI + 0.32, PI - 0.64, 4.2 * fade + 0.9, orange, fade * 0.82);
    }

    // 5) Lingering molten-orange + golden feathered phial eruption plume & crackling orange lightning!
    softGlow(0, -20, 148 * pillarFade, 94 * pillarFade, 'gold', 0.88 * pillarFade);
    softGlow(0, -34, 128 * pillarFade, 90 * pillarFade, 'orange', 0.72 * pillarFade);
    featheredPillar(colW * 1.54, colH * 1.04, 'orange', pillarFade * 0.86);
    featheredPillar(colW * 0.98, colH * 1.05, 'gold', pillarFade * 0.94);
    featheredPillar(colW * 0.52, colH * 1.06, 'core', pillarFade * 0.98);

    const bolts = low ? 3 : 6;
    for (let i = 0; i < bolts; i++) {
      const a = -PI + ((i + 0.5) / bolts) * PI;
      const r = (104 + 122 * travel) * (0.78 + 0.24 * sin(i * 4.3));
      c.globalAlpha = fade * 0.96;
      silkBolt(0, -8, cos(a) * r, -8 + sin(a) * r * 0.82, 673 + i * 19 + Math.floor(u * 10), 16, 1.85, orange, true, true);
    }
    halo(0, -14, 62 * fade, WHITE, 0.94 * fade);
    save(0, -38);
    chargeSparks(age, v.max, 20, 212, 691, 'orange');
    end();
    return;
  }

  if (v.move === 'morph') {
    // SAED Morph Lock: silky golden-orange gear flash & surging orange/gold lightning.
    const travel = 1 - (1 - u) ** 2.4;
    c.globalCompositeOperation = 'lighter';
    softGlow(0, 0, (82 + 44 * travel) * fade, (82 + 44 * travel) * fade, 'gold', 0.84 * fade);
    softGlow(0, 0, (62 + 34 * travel) * fade, (62 + 34 * travel) * fade, 'orange', 0.62 * fade);
    goldenGear(0, 0, 34 + 44 * travel, u * 4.5, fade * 0.92, pal.mid);
    goldenGear(0, 0, 24 + 28 * travel, -u * 6.2, fade * 0.78, orange);
    for (let i = 0; i < (low ? 3 : 6); i++) {
      const a = (i / (low ? 3 : 6)) * TAU + u * 2.2;
      const r = 42 + 68 * travel;
      c.globalAlpha = fade * 0.92;
      silkBolt(0, 0, cos(a) * r, sin(a) * r, 509 + i * 17, 11, 1.45, i % 2 ? orange : pal.bolt, false);
    }
    chargeSparks(age, v.max, 12, 116, 521, 'orange');
    return;
  }

  if (v.move === 'saedSlam') {
    // SAED Colossal Overhead Axe Ground Slam — refined smooth v1 structure infused with orange lightning!
    const travel = 1 - (1 - u) ** 2.4;
    save(-128, -92);
    chargeCrescent({
      radius: 244,
      width: 82,
      start: -2.05,
      sweep: 2.52,
      drift: u,
      fade: fade * 0.96,
      heavy: true,
      seed: 601,
    });
    end();

    c.globalCompositeOperation = 'source-over';
    softGlow(0, -2, 112 + 94 * travel, 26 + 20 * travel, 'smoke', 0.65 * fade);

    c.globalCompositeOperation = 'lighter';
    softGlow(0, -18, (158 + 86 * travel) * fade, (134 + 70 * travel) * fade, 'gold', 0.92 * fade);
    softGlow(0, -22, (124 + 64 * travel) * fade, (104 + 54 * travel) * fade, 'orange', 0.7 * fade);
    halo(0, -16, 74 * fade, WHITE, 0.94 * fade);

    // Smooth razor-tapered starburst rays instead of hard-edged triangles.
    save(0, -18, u * 0.9);
    const rays = low ? 6 : 10;
    for (let i = 0; i < rays; i++) {
      const len = (i % 2 === 0 ? 188 : 106) * (0.4 + 0.6 * travel) * fade;
      c.globalAlpha = fade * (i % 2 === 0 ? 0.94 : 0.72);
      taperedRibbon(
        [0, 0, len * 0.45, 0, len, 0],
        (i % 2 === 0 ? 6.5 : 3.8) * fade,
        '#ffffff00',
        i % 2 === 0 ? pal.mid : orange,
        WHITE,
        0.68,
      );
      c.rotate(TAU / rays);
    }
    end();

    // Silky smooth ground crater shockwave rings (soft orange-gold glow + razor tapered arcs).
    for (let r = 0; r < 2; r++) {
      const rx = 56 + (210 + r * 74) * travel;
      const ry = rx * 0.22;
      c.globalAlpha = fade * (0.48 - r * 0.14);
      oval(0, -4, rx, ry, null, r ? orange : pal.mid, (8 - r * 2) * fade + 1.5);
      for (let k = 0; k < 3; k++) {
        const a0 = (k / 3) * TAU + u * (r ? -1.8 : 1.6);
        shockArc(0, -4, rx, ry, a0, 1.6, (5.2 - r * 1.4) * fade + 1.0, r ? orange : pal.mid, fade * 0.9);
      }
    }

    // Glowing Orange lightning veins spidering out from the slam crater.
    const bolts = low ? 3 : 6;
    for (let i = 0; i < bolts; i++) {
      const a = -PI + ((i + 0.5) / bolts) * PI;
      const r = (122 + 138 * travel) * (0.78 + 0.24 * sin(i * 5));
      c.globalAlpha = fade * 0.96;
      silkBolt(0, -10, cos(a) * r, -10 + sin(a) * r * 0.72, 641 + i * 23 + Math.floor(u * 10), 16, 1.85, orange, true, true);
    }
    chargeSparks(age, v.max, 22, 238, 659, 'orange');
    return;
  }

  if (v.move === 'saedPhial') {
    // SAED Chain Super-Explosion Pillar: silky 2D-feathered plasma columns that start low
    // near the slam and ascend progressively taller across the 6-phial chain, wrapped in
    // vivid Glowing-Orange crackling lightning arcs!
    const idx = clamp(v.index || 0, 0, 5);
    const prog = idx / 5;
    const scale = 0.72 + prog * 0.72;
    const rise = 1 - (1 - clamp(u * 3.2)) ** 2.6;
    const travel = 1 - (1 - u) ** 2.2;
    // Hold the feathered plasma column at full richness longer so it never vanishes before the lightning.
    const pillarFade = 1 - smooth(clamp((u - 0.36) / 0.64));
    const boltFade = 1 - smooth(clamp((u - 0.12) / 0.88));
    const colH = (260 + prog * 250) * rise;
    const colW = (42 + prog * 54) * (0.58 + 0.42 * pillarFade);
    const baseW = colW * (1.42 + prog * 0.82);

    // 1) Soft feathered crater smoke shadow (widens significantly across later phials).
    c.globalCompositeOperation = 'source-over';
    softGlow(0, 2, (80 + 72 * travel) * scale, (20 + 18 * travel) * scale, 'smoke', 0.68 * pillarFade);

    c.globalCompositeOperation = 'lighter';
    // Smooth feathered ground shockwave rings + sweeping golden & orange tapered shock arcs.
    for (let r = 0; r < 2; r++) {
      const rx = (38 + (122 + r * 52) * travel) * scale;
      const ry = rx * 0.24;
      c.globalAlpha = pillarFade * (0.44 - r * 0.12);
      oval(0, -3, rx, ry, null, r ? orange : pal.mid, (6.5 - r * 1.8) * pillarFade + 1.2);
      for (let k = 0; k < 2; k++) {
        const a0 = k * PI + idx * 0.6 + u * (r ? -2.0 : 1.8);
        shockArc(0, -3, rx, ry, a0, 2.2, (4.8 - r * 1.2) * pillarFade + 0.9, r ? orange : pal.mid, pillarFade * 0.92);
      }
    }

    // 2) Silky 2D-feathered plasma pillar — taller overall with progressively wider flared bases on later phials!
    softGlow(0, -colH * 0.28, colW * 2.1, colH * 0.48, 'orange', 0.64 * pillarFade);
    softGlow(0, -colH * 0.22, colW * 1.75, colH * 0.44, 'gold', 0.62 * pillarFade);

    // Flared wide molten base skirt that expands heavily on later phials ("chân cột càng to hơn").
    featheredPillar(baseW * 1.38, colH * 0.48, 'orange', pillarFade * 0.82);
    featheredPillar(baseW * 0.96, colH * 0.44, 'gold', pillarFade * 0.88);
    // Outer molten orange atmospheric plasma veil.
    featheredPillar(colW * 1.66, colH * 1.04, 'orange', pillarFade * 0.9);
    // Mid luminous metallic-gold energy plume.
    featheredPillar(colW * 1.16, colH * 1.06, 'gold', pillarFade * 0.96);
    // Blinding incandescent white-gold central discharge spire.
    featheredPillar(colW * 0.6, colH * 1.08, 'core', pillarFade);

    // Smooth rising collar shockwave arcs ascending gracefully along the pillar.
    if (!low) {
      for (let k = 0; k < 2; k++) {
        const yRing = -colH * (0.24 + k * 0.34 + 0.22 * travel);
        const rw = colW * (1.18 - k * 0.18) * (0.85 + 0.42 * travel);
        shockArc(0, yRing, rw, rw * 0.25, -0.5 + k * 2.1 + u * 2.2, 3.8, 3.0 * pillarFade + 0.8, k ? orange : pal.core, pillarFade * 0.86);
      }
    }

    // 3) Vivid Glowing-Orange razor-tapered lightning arcs shooting violently up the pillar!
    const bolts = low ? 2 : 5;
    for (let i = 0; i < bolts; i++) {
      const ox = (i - (bolts - 1) / 2) * baseW * 0.34;
      const topX = ox * 1.15 + sin(idx * 3.7 + i * 5.2) * (32 + prog * 22);
      c.globalAlpha = boltFade * 0.98;
      silkBolt(
        ox,
        -4,
        topX,
        -colH * (0.88 + 0.16 * (i % 2)),
        701 + idx * 43 + i * 19 + Math.floor(u * 12),
        17 * scale,
        1.75 + prog * 0.35,
        orange,
        true,
        true,
      );
    }

    // 4) Soft feathered base & mid-column glow (broader base burst on later phials) + spark shower.
    softGlow(0, -18, (124 + prog * 116) * pillarFade, (76 + prog * 46) * pillarFade, 'orange', 0.8 * pillarFade);
    softGlow(0, -16, (108 + prog * 96) * pillarFade, (68 + prog * 38) * pillarFade, 'gold', 0.86 * pillarFade);
    softGlow(0, -colH * 0.44, 100 * scale * pillarFade, 82 * scale * pillarFade, 'orange', 0.58 * pillarFade);
    halo(0, -14, (52 + prog * 36) * pillarFade, WHITE, 0.94 * pillarFade);
    save(0, -colH * 0.28);
    chargeSparks(age, v.max, low ? 0 : 14, 152 * scale, 761 + idx * 37, 'orange');
    end();
  }
}

// Live Hunter-attached Charge Blade aura (Hold-Guard / Strained Guard / Perfect Guard aegis & SAED windup).
function drawChargeBladeAura(h, q) {
  const a = h.action;
  const low = viewport.lowFX;
  const t = session.time;

  if (a === 'guard') {
    const perfect = h.at < chargeBlade.guard.perfectWindow;
    const strained = !perfect && (h.st ?? 100) <= chargeBlade.guard.breakThreshold;
    const pulse = 0.74 + 0.26 * sin(t * (perfect ? 38 : strained ? 26 : 14));
    const sx = q.hip + q.nwx * cos(q.lean) - q.nwy * sin(q.lean) + 22;
    const sy = q.waist + q.rise + q.nwx * sin(q.lean) + q.nwy * cos(q.lean) - 6;
    save(sx, sy);
    c.globalCompositeOperation = 'lighter';
    softGlow(
      0,
      0,
      (perfect ? 72 : strained ? 58 : 52) * pulse,
      (perfect ? 78 : strained ? 64 : 56) * pulse,
      strained ? 'orange' : 'gold',
      (perfect ? 0.68 : strained ? 0.64 : 0.42) * pulse,
    );
    if (perfect) softGlow(4, 0, 52 * pulse, 58 * pulse, 'electric', 0.44 * pulse);
    // Shimmering diamond Guard-Point energy aegis right in front of the raised horned shield.
    c.globalAlpha = (perfect ? 0.92 : strained ? 0.78 : 0.56) * pulse;
    const hY = perfect ? 58 : 46;
    const wX = perfect ? 22 : 16;
    const tint = perfect ? pal.electric : strained ? orange : pal.mid;
    path(
      `M0 ${-hY}L${wX} 0 0 ${hY} ${-wX * 0.45} 0Z`,
      grad(-wX, 0, wX, 0, (strained ? orangeDeep : pal.rim) + '14', tint + '58', WHITE),
      strained ? '#ff9d4a' : WHITE,
      perfect ? 2.2 : 1.5,
    );
    if (!low) {
      goldenGear(0, 0, perfect ? 34 : 24, t * (perfect ? 4.8 : strained ? 3.2 : 2.0), perfect ? 0.72 : 0.4, tint);
      if (perfect) silkBolt(-5, -44, 7, 44, Math.floor(t * 22), 9, 1.3, pal.electric, false);
      else if (strained) silkBolt(-4, -36, 6, 36, Math.floor(t * 24), 10, 1.35, orange, false, true);
    }
    end();
    return;
  }

  if (a === 'plunge') {
    // Blazing golden-orange meteor entry aura wrapping the downward-facing giant horned shield!
    const u = clamp(h.at / Math.max(h.duration || 1, 1e-4));
    const sx = q.hip + q.nwx * cos(q.lean) - q.nwy * sin(q.lean);
    const sy = q.waist + q.rise + q.nwx * sin(q.lean) + q.nwy * cos(q.lean) + 12;

    save();
    c.globalCompositeOperation = 'lighter';
    softGlow(sx, sy, 74, 56, 'gold', 0.76);
    softGlow(sx, sy - 14, 62, 74, 'orange', 0.62);
    // Curved golden-orange atmospheric bow-wave hugging the bottom face of the diving shield.
    shockArc(sx, sy + 10, 56, 22, 0.15, PI - 0.3, 4.8, pal.mid, 0.92);
    if (!low) shockArc(sx, sy + 4, 44, 16, 0.28, PI - 0.56, 3.2, orange, 0.82);
    // Streaming vertical dive-comet ribbons rushing upward behind the plummeting shield.
    for (let i = 0; i < (low ? 1 : 3); i++) {
      const ox = (i - 1) * 22;
      const len = 88 + 42 * sin(t * 24 + i * 2);
      taperedRibbon(
        [sx + ox, sy - len, sx + ox, sy - len * 0.45, sx + ox, sy + 12],
        i === 1 ? 6.8 : 3.8,
        (i % 2 ? pal.mid : orange) + '00',
        (i % 2 ? pal.mid : orange) + 'c8',
        WHITE,
        0.74,
      );
    }
    if (!low && u > 0.08) {
      silkBolt(sx - 30, sy - 74, sx - 12, sy + 16, Math.floor(t * 22), 12, 1.5, orange, false);
      silkBolt(sx + 28, sy - 66, sx + 12, sy + 14, Math.floor(t * 22) + 9, 12, 1.4, pal.bolt, false);
    }
    end();
    return;
  }

  if (a === 'saed') {
    const u = clamp(h.at / Math.max(h.duration || 1, 1e-4));
    const hit = chargeBlade.saed.hit;
    if (u >= hit + 0.06) return;
    const build = smooth(u / hit);
    const fade = u < hit ? 1 : 1 - smooth((u - hit) / 0.06);
    const gripX = q.hip + q.gx * cos(q.lean) - q.gy * sin(q.lean);
    const gripY = q.waist + q.rise + q.gx * sin(q.lean) + q.gy * cos(q.lean);
    const headX = gripX + cos(q.gun) * 148 * (q.bladeScale || 1);
    const headY = gripY + sin(q.gun) * 148 * (q.bladeScale || 1);

    save();
    c.globalCompositeOperation = 'lighter';
    softGlow(headX, headY, (58 + 68 * build) * fade, (58 + 68 * build) * fade, 'gold', (0.5 + 0.4 * build) * fade);
    softGlow(headX, headY, (46 + 52 * build) * fade, (46 + 52 * build) * fade, 'orange', (0.38 + 0.36 * build) * fade);
    goldenGear(headX, headY, 34 + 28 * build, t * 5.2, 0.74 * build * fade, pal.mid);
    goldenGear(headX, headY, 22 + 18 * build, -t * 6.8, 0.58 * build * fade, orange);
    softGlow(q.hip, q.waist - 14, 72 * build * fade, 78 * build * fade, 'orange', 0.3 * build * fade);
    if (!low) {
      for (let i = 0; i < 4; i++) {
        const ang = t * 5.5 + (i * TAU) / 4;
        const r = 98 - ((t * 190 + i * 32) % 72);
        c.globalAlpha = fade * (0.48 + 0.44 * build);
        silkBolt(
          headX + cos(ang) * r,
          headY + sin(ang) * r,
          headX,
          headY,
          Math.floor(t * 20) + i * 11,
          11,
          1.45,
          i % 2 ? orange : pal.bolt,
          false,
        );
      }
      const floor = -(h.y || 0) - 3;
      shockArc(q.hip, floor, 48 + 46 * build, 10 + 7 * build, t * 4, 2.6, 2.4 * build, pal.mid, fade * 0.78);
      shockArc(q.hip, floor, 44 + 42 * build, 9 + 6 * build, t * 4 + PI, 2.6, 2.0 * build, orange, fade * 0.74);
    }
    end();
  }
}

export { drawChargeBladeAura, drawChargeBladeEffect };
