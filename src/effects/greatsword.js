import { PI, TAU, clamp, cos, mix, seeded, sin, smooth } from '../core/math.ts';
import { c, end, grad, halo, line, oval, poly, save } from '../core/canvas.js';
import { charge } from '../content/balance.ts';
import { greatSword } from '../content/weapons.ts';
import { viewport } from '../game/state.js';
import { drawInflow, energyRing, starburst } from './charge.js';

const thresholds = [0, charge.first, charge.second, charge.full];

function shoulderPulse(age, level, flareScale) {
  const { core, outer } = greatSword.chargeVfx[level];
  const mid = greatSword.chargeColors[level];
  energyRing(age, 0.24, 140 + level * 35, 16, 1, 5 + level * 2.5, mid, core);
  energyRing(age, 0.3, 18, 90 + level * 32, 1, 3 + level * 1.6, outer, core);
  const size = (75 + level * 35) * flareScale;
  starburst(age, 0.22 + level * 0.04, size, level === 3 && !viewport.lowFX ? 8 : 4, mid, core);
}

function drawCharge(h, q, tip) {
  const late = h.charge > charge.over;
  const level = late ? 2 : h.level;
  if (!level) return;
  const { core, outer } = greatSword.chargeVfx[level];
  const mid = greatSword.chargeColors[level];
  const age = h.charge - (late ? charge.over : thresholds[level]);
  const low = viewport.lowFX;
  const length = greatSword.bladeLength * q.size * q.bladeScale;
  const dx = length * cos(q.gun);
  const dy = length * sin(q.gun);

  save();
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  // The studio holds a hot blade rim between the shoulder flashes.
  const count = low ? 8 : 13 + level * 4;
  const r = seeded(11);
  for (let i = 0; i < count; i++) {
    const life = r(0.27, 0.55);
    const t = (h.charge + i * 0.079) % life;
    const along = r(0.03, 0.73);
    const x = tip.x - dx * along + r(-10, 10) + t * r(-30, 30);
    const y = tip.y - dy * along + r(-10, 10) - t * r(51, 110 + level * 21);
    const size = r(1.4, 3.8) * (1 - t / life);
    oval(x, y, size, size, i % 3 === 0 ? core : mid);
  }

  save(-6, q.waist + q.rise - 34);
  shoulderPulse(age, level, late ? 0.48 : low ? 0.74 : 1);
  end();
  if (!late && level >= 2) {
    save(0, -h.y - 3);
    energyRing(age, 0.28, 12, 85 + level * 42, 0.24, 4 + level * 2, outer, core);
    end();
  }
  end();
}

function drawJudgmentCharge(h, q) {
  const phase = h.at / h.duration;
  const begin = 0.035;
  const hit = greatSword.judgment.hit;
  if (phase < begin || phase >= hit) return;

  const sequence = (3 * (phase - begin)) / (hit - begin);
  const stage = Math.min(2, Math.floor(sequence));
  const level = stage + 1;
  const beat = sequence - stage;
  const { core, outer } = greatSword.chargeVfx[level];
  const mid = greatSword.chargeColors[level];
  const low = viewport.lowFX;
  const focusY = q.waist + q.rise - 29;
  const ground = -h.y - focusY - 5;
  save(q.hip - 4, focusY);
  c.globalCompositeOperation = 'lighter';
  c.lineCap = c.lineJoin = 'round';
  c.globalAlpha *= clamp((hit - phase) / 0.04);
  drawInflow(h.at, level, ground, mid, outer, core);
  save(0, 0, 0, 0.75);
  shoulderPulse(beat * 0.43, level, low ? 0.48 : 0.72);
  end();
  end();
}

function drawSlashRibbon(h, q) {
  const level = clamp(h.level || 0, 0, 3);
  const quick = level === 0;
  const { hit } = greatSword.slash[level];
  const u = clamp(h.at / Math.max(h.duration || 1, 1e-4));
  const startU = hit - 0.23;
  const age = h.at - h.duration * hit;
  const life = quick ? 0.23 : 0.32 + level * 0.045;
  if (u < startU + 0.015 || age >= life) return;

  const swing = smooth((u - startU) / 0.23);
  const drift = clamp(age / life);
  const driftEase = 1 - (1 - drift) ** 2.1;
  const settle = smooth((u - (hit + 0.145)) / (1 - (hit + 0.145)));
  const fade = (1 - smooth(drift)) * smooth(swing * 2.8);
  if (fade <= 0.004) return;

  const gripX = q.hip + q.gx * cos(q.lean) - q.gy * sin(q.lean);
  const gripY = q.waist + q.rise + q.gx * sin(q.lean) + q.gy * cos(q.lean);
  // Keep the lingering wake anchored near impact while the Hunter lifts the blade to recover.
  const px = gripX + settle * (16 + 2.5 * level);
  const py = gripY + settle * (15 + 4 * level);
  const ground = -h.y - py;
  const bladeR = Math.max(40, greatSword.bladeLength * q.size);
  const groundAngle = Math.asin(clamp(ground / bladeR, 0, 0.92));
  const impactAngle = level === 3 ? groundAngle : Math.min(groundAngle, 0.18 + 0.075 * level);
  const backswing = level === 3 ? -PI - groundAngle * 0.9 : [-2.28, -2.54, -2.92][level];
  const headAngle = age <= 0 ? q.gun : impactAngle + 0.035 * driftEase;
  const tailProgress = 0.12 * swing ** 1.7 + 0.64 * driftEase ** 1.15;
  const tailAngle = mix(backswing, headAngle - 0.16, clamp(tailProgress, 0, 0.92));
  if (headAngle <= tailAngle + 0.05) return;

  const { core, outer, dark } = greatSword.chargeVfx[level];
  const mid = quick ? greatSword.quickSlashColor : greatSword.chargeColors[level];
  const radius = bladeR * (quick ? 0.99 : 1.03 + level * 0.085);
  const span = clamp((headAngle - tailAngle) / 2.6, 0.25, 1.35);
  const width = (quick ? 44 : 52 + level * 22) * (0.72 + 0.34 * span) * (1 - 0.32 * driftEase);
  const steps = viewport.lowFX ? 24 : 46;
  const profile = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = mix(tailAngle, headAngle, t);
    const arcSin = sin(t * PI);
    // Smooth beta-curve crescent: razor-thin tail, full belly behind the blade, sleek pointed tip.
    const beta = 2.71 * t ** 1.05 * (1 - t) ** 0.52;
    const wave =
      1 + (quick ? 0.03 : 0.05 + 0.02 * level) * sin(t * (9 + level * 2) - drift * 8.5) * arcSin;
    const flare =
      (quick ? 8 : 13 + 9 * level) * arcSin ** 0.72 +
      (quick ? 6 : 12 + 5 * level) * driftEase * t ** 0.6;
    profile.push({ x: cos(a), y: sin(a), lip: radius + flare, thickness: width * beta * wave });
  }
  function edge(depth) {
    const points = [];
    for (const { x, y, lip, thickness } of profile) {
      const r = lip - depth * thickness;
      points.push(x * r, Math.min(ground, y * r));
    }
    return points;
  }
  const rim = edge(0);
  const p0 = profile[0];
  const p1 = profile[Math.round(steps * 0.9)];
  const gx0 = p0.x * p0.lip;
  const gy0 = Math.min(ground, p0.y * p0.lip);
  const gx1 = p1.x * p1.lip;
  const gy1 = Math.min(ground, p1.y * p1.lip);

  save(px, py);
  const opacity = c.globalAlpha;
  c.lineJoin = c.lineCap = 'round';
  function band(outside, inside, fill, alpha) {
    const inner = [];
    for (let i = inside.length - 2; i >= 0; i -= 2) inner.push(inside[i], inside[i + 1]);
    c.globalAlpha = opacity * fade * alpha;
    poly([...outside, ...inner], fill);
  }

  // Grounded dark-tinted wake keeps the bright slash legible against sunlit foliage.
  c.globalCompositeOperation = 'source-over';
  band(
    edge(-0.14),
    edge(1.22),
    grad(
      gx0,
      gy0,
      gx1,
      gy1,
      dark + '00',
      dark + '66',
      (level === 3 ? '#24112e' : dark) + 'b8',
      outer + '70',
    ),
    quick ? 0.36 : 0.56,
  );
  band(
    rim,
    edge(0.96),
    grad(gx0, gy0, gx1, gy1, outer + '00', outer + 'b5', mid + 'eb', core + 'f2'),
    quick ? 0.68 : 0.88,
  );

  // Additive bloom, feathered inner glow, and a razor-sharp white-hot cutting edge.
  c.globalCompositeOperation = 'lighter';
  band(
    edge(-0.22),
    edge(0.66),
    grad(gx0, gy0, gx1, gy1, outer + '00', outer + '3d', mid + '68', core + '36'),
    quick ? 0.28 : 0.42 + level * 0.06,
  );
  band(
    edge(-0.05),
    edge(0.42),
    grad(gx0, gy0, gx1, gy1, outer + '00', outer + '70', mid + 'a8', core + '94'),
    quick ? 0.24 : 0.28 + level * 0.04,
  );
  band(
    rim,
    edge(0.14),
    grad(gx0, gy0, gx1, gy1, mid + '00', mid + 'b8', core, core),
    quick ? 0.88 : 0.95,
  );

  if (!viewport.lowFX) {
    c.globalAlpha = opacity * fade * (quick ? 0.56 : 0.72);
    line(rim.slice(4, -2), core, (quick ? 1.5 : 2 + level * 0.35) * (1 - 0.3 * driftEase));
    const streaks = quick
      ? [
          { s0: 0.24, s1: 0.92, depth: -0.07, col: core, lw: 1.8, aScale: 0.52 },
          { s0: 0.36, s1: 0.86, depth: 0.42, col: mid, lw: 1.5, aScale: 0.4 },
        ]
      : [
          { s0: 0.18, s1: 0.95, depth: -0.09, col: core, lw: 2.1 + level * 0.4, aScale: 0.68 },
          { s0: 0.28, s1: 0.9, depth: 0.36, col: mid, lw: 1.8 + level * 0.35, aScale: 0.54 },
          ...(level >= 2
            ? [{ s0: 0.34, s1: 0.84, depth: 0.72, col: outer, lw: 1.6 + level * 0.3, aScale: 0.42 }]
            : []),
        ];
    for (const { s0, s1, depth, col, lw, aScale } of streaks) {
      const i0 = Math.max(1, Math.floor(s0 * steps));
      const i1 = Math.min(steps - 1, Math.ceil(s1 * steps));
      if (i1 - i0 < 2) continue;
      const pts = [];
      for (let i = i0; i <= i1; i++) {
        const { x, y, lip, thickness } = profile[i];
        const r = lip - depth * thickness;
        pts.push(x * r, Math.min(ground, y * r));
      }
      c.globalAlpha = opacity * fade * aScale;
      line(pts, col, lw * (1 - 0.35 * driftEase));
    }

    const tipFlash = age <= 0 ? swing : clamp(1 - age / 0.085);
    if (tipFlash > 0.02) {
      const tipR = radius + (quick ? 6 : 10 + 4 * level);
      const tx = cos(headAngle) * tipR;
      const ty = Math.min(ground, sin(headAngle) * tipR);
      c.globalAlpha = opacity * tipFlash;
      halo(tx, ty, (quick ? 30 : 42 + level * 14) * tipFlash, mid, 0.54);
      halo(tx, ty, (quick ? 14 : 18 + level * 6) * tipFlash, core, 0.68);
    }

    if (level >= 1) {
      const r = seeded(53 + level * 19);
      const count = 4 + level * 3;
      for (let i = 0; i < count; i++) {
        const t = r(0.22, 0.94);
        const a = mix(tailAngle, headAngle, t);
        const out = radius + r(6, 26 + level * 11) + driftEase * r(18, 52);
        const sx = cos(a) * out;
        const sy = Math.min(ground, sin(a) * out);
        const len = r(7, 15 + level * 4) * (1 - 0.55 * driftEase);
        const w = r(1.3, 2.5 + level * 0.45) * (1 - 0.45 * driftEase);
        save(sx, sy, a + PI * 0.5 + r(-0.18, 0.18));
        c.globalAlpha = opacity * fade * r(0.45, 0.88);
        poly([-len, 0, 0, -w, len * 0.65, 0, 0, w], i % 3 === 0 ? core : mid);
        end();
      }
    }
  }
  end();
}

const judgmentWakeLife = 0.49;
const judgmentBackswing = -2.76;

function darkCleave(radius, angle, ground, strength, drift) {
  if (angle <= judgmentBackswing || strength <= 0) return;
  const start = mix(judgmentBackswing, angle, 0.28 * drift);
  const span = clamp((angle - start) / 2.85);
  const width = radius * (0.25 + 0.36 * span) * (1 - 0.35 * drift);
  const count = viewport.lowFX ? 22 : 42;
  const profile = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const swing = mix(start, angle, t);
    const taper = sin(t * PI) ** 0.64;
    const curl = 1 + 0.065 * sin(t * 12 - drift * 5);
    profile.push({
      x: cos(swing),
      y: sin(swing),
      lip: radius + (26 + 54 * span + 19 * drift) * taper,
      thickness: width * taper * (0.56 + 0.53 * t) * curl,
    });
  }
  function edge(depth) {
    const points = [];
    for (const { x, y, lip, thickness } of profile) {
      const r = lip - depth * thickness;
      points.push(x * r, Math.min(ground, y * r));
    }
    return points;
  }
  const rim = edge(0);
  function band(outside, inside, fill, alpha) {
    const inner = [];
    for (let i = inside.length - 2; i >= 0; i -= 2) inner.push(inside[i], inside[i + 1]);
    c.globalAlpha = strength * alpha;
    poly([...outside, ...inner], fill);
  }
  c.globalCompositeOperation = 'source-over';
  c.lineJoin = c.lineCap = 'round';
  band(edge(-0.24), edge(1.28), grad(0, -radius, 0, ground, '#48276634', '#29143998', '#62408c53'), 0.8);
  band(
    rim,
    edge(1),
    grad(
      -radius * 0.7,
      -radius,
      radius * 0.82,
      ground,
      '#43245f',
      '#130d1b',
      '#07060b',
      '#140c21',
      '#361d51',
    ),
    0.985,
  );
  band(
    rim,
    edge(0.085),
    grad(-radius, -radius, radius, ground, '#3d265666', '#a376dfd4', '#d5b2fae3', '#5f3a91a6'),
    0.87,
  );
  if (!viewport.lowFX) {
    c.globalAlpha = strength * 0.54;
    const filaments = [edge(-0.145), edge(0.66)];
    line(filaments[0].slice(10, -10), '#a77aecbb', 2.25);
    line(filaments[1].slice(16, -8), '#9770bd87', 1.9);
  }
}

function drawJudgmentRibbon(h, q, grip) {
  const { hit, strikeSpan } = greatSword.judgment;
  const phase = h.at / h.duration;
  const progress = (phase - hit + strikeSpan) / strikeSpan;
  if (progress <= 0 || phase >= hit) return;
  save(grip.x, grip.y);
  darkCleave(
    greatSword.bladeLength * q.size * q.bladeScale,
    q.gun,
    -h.y - grip.y,
    smooth(progress * 2.6),
    0,
  );
  end();
}

function drawJudgmentWake(v, age) {
  if (!v.ribbon || age >= judgmentWakeLife) return;
  const { x, y, radius, angle } = v.ribbon;
  const t = age / judgmentWakeLife;
  // This part of the trail stays where the blade fell as the Hunter recovers.
  save(0, 0, 0, v.dir, 1);
  save(x, y);
  darkCleave(radius, angle, -y, 1 - smooth(t), smooth(t));
  end();
  end();
}

function drawChargeImpact(v, t) {
  const { level } = v;
  const { core, outer, dark } = greatSword.chargeVfx[level];
  const mid = greatSword.chargeColors[level];
  const age = (1 - t) * v.max;
  const low = viewport.lowFX;
  const r = seeded(Math.round(v.x * 13));

  c.lineCap = 'round';
  save();
  c.globalAlpha *= smooth(t);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * (23 + 11 * level) * r(0.64, 1.24);
    const y = (i % 2 ? -1 : 1) * r(5, 23);
    const crack = [0, 0, x * 0.29, y * 0.18, x * 0.63, y * 0.7, x, y];
    line(crack, '#21121b', 5 + level);
    line(crack, outer, 1.4 + level * 0.55);
  }
  end();
  for (let i = 0; i < (low ? 5 : 9 + 3 * level); i++) {
    const vx = r(-220, 220);
    const vy = r(115, 310 + 36 * level);
    const l = r(3, 10);
    const y = -vy * age + 630 * age * age;
    if (y >= 0) continue;
    save(vx * age, y, i + age * vx * 0.04);
    poly(
      [-l, -l * 0.3, l * 0.72, -l * 0.6, l, l * 0.51, -l * 0.3, l * 0.9],
      i % 2 ? dark : '#413137',
      '#21121b',
      1.5,
    );
    end();
  }

  c.globalCompositeOperation = 'lighter';
  const pillarLife = 0.26 + level * 0.09;
  if (age < pillarLife) {
    const p = age / pillarLife;
    const width = (27 + level * 20) * (1 - p * 0.85);
    const height = (142 + level * 89) * (0.35 + (1 - (1 - p) ** 2.5) * 0.85);
    save();
    c.globalAlpha *= (1 - p) ** 1.25;
    poly(
      [-width * 0.55, 0, -width * 0.14, -height, width * 0.14, -height, width * 0.55, 0],
      grad(0, 0, 0, -height, core, mid, outer, outer + '00'),
    );
    poly([-width * 0.22, 0, 0, -height * 0.92, width * 0.22, 0], core);
    end();
  }
  energyRing(age, 0.32 + level * 0.06, 18, 113 + level * 48, 0.26, 7 + level * 3.5, outer, core);
  if (level >= 2) {
    energyRing(age, 0.26 + level * 0.04, 15, 83 + level * 36, 0.72, 5 + level * 2, mid, core);
    energyRing(age - 0.075, 0.42, 22, 152 + level * 63, 0.22, 9 + level * 3.5, outer, mid);
  }
  save(0, -12);
  starburst(age, 0.23 + level * 0.045, (68 + level * 27) * (low ? 0.72 : 1), low ? 4 : 8, mid, core);
  const rays = seeded(37 + level);
  for (let i = 0; i < (low ? 9 : 12 + level * 7); i++) {
    const a = rays(0, TAU);
    const inner = rays(44, 113) + age * 190;
    const outer = inner + rays(58, 155 + 35 * level);
    const w = rays(1.7, 4.3);
    const life = rays(0.16, 0.31);
    if (age >= life) continue;
    save();
    c.globalAlpha *= (1 - age / life) * 0.73;
    line([cos(a) * inner, sin(a) * inner, cos(a) * outer, sin(a) * outer], i % 2 ? mid : core, w);
    end();
  }
  end();
}

// Live grip-anchored Guillotine Falling Cleave ribbon locked pixel-for-pixel to the Great Sword blade tip.
function drawGreatSwordPlungeRibbon(h, q) {
  const u = clamp(h.at / Math.max(h.duration || 1, 1e-4));
  if (u < 0.045) return;
  const gripX = q.hip + q.gx * cos(q.lean) - q.gy * sin(q.lean);
  const gripY = q.waist + q.rise + q.gx * sin(q.lean) + q.gy * cos(q.lean);
  const ground = -h.y - gripY;
  const bladeR = Math.max(48, greatSword.bladeLength * q.size * (q.bladeScale ?? 1));
  const headAngle = q.gun;
  const cleave = smooth((u - 0.045) / 0.14);
  const tailAngle = mix(-2.72, headAngle - 0.34, clamp(0.16 * cleave + 0.52 * smooth((u - 0.16) / 0.24), 0, 0.86));
  if (headAngle <= tailAngle + 0.06) return;

  const fade = smooth((u - 0.045) / 0.05) * (1 - smooth((u - 0.34) / 0.24));
  if (fade <= 0.005) return;

  const vfx = greatSword.chargeVfx[1];
  const gold = greatSword.chargeColors[1];
  const crystal = greatSword.chargeColors[0];
  const span = clamp((headAngle - tailAngle) / 2.6, 0.25, 1.35);
  const width = 58 * (0.76 + 0.3 * span);
  const steps = viewport.lowFX ? 20 : 38;
  const profile = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = mix(tailAngle, headAngle, t);
    const arcSin = sin(t * PI);
    const beta = 2.71 * t ** 1.05 * (1 - t) ** 0.5;
    // Keep the leading tip (t = 1) pinned exactly onto the Great Sword blade tip (bladeR).
    const flare = 12 * arcSin ** 0.8;
    profile.push({ x: cos(a), y: sin(a), lip: bladeR + flare, thickness: width * beta });
  }
  const edge = (depth) => {
    const pts = [];
    for (const { x, y, lip, thickness } of profile) {
      const r = lip - depth * thickness;
      pts.push(x * r, Math.min(ground, y * r));
    }
    return pts;
  };
  const rim = edge(0);
  const p0 = profile[0];
  const p1 = profile[steps];
  const gx0 = p0.x * p0.lip;
  const gy0 = Math.min(ground, p0.y * p0.lip);
  const gx1 = p1.x * p1.lip;
  const gy1 = Math.min(ground, p1.y * p1.lip);

  save(gripX, gripY);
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
    edge(-0.1),
    edge(1.18),
    grad(gx0, gy0, gx1, gy1, '#2a0d4200', '#2a0d4288', crystal + '9a', vfx.outer + '78'),
    0.54,
  );
  band(
    rim,
    edge(0.94),
    grad(gx0, gy0, gx1, gy1, crystal + '00', crystal + 'c0', gold + 'eb', vfx.core + 'f4'),
    0.88,
  );
  c.globalCompositeOperation = 'lighter';
  band(
    edge(-0.18),
    edge(0.54),
    grad(gx0, gy0, gx1, gy1, crystal + '00', gold + '64', vfx.core + '56'),
    0.44,
  );
  band(
    rim,
    edge(0.18),
    grad(gx0, gy0, gx1, gy1, gold + '00', gold + 'c4', vfx.core, '#ffffff'),
    0.96,
  );
  // Blazing pinpoint flare right at the Great Sword tip.
  const tipX = cos(headAngle) * bladeR;
  const tipY = Math.min(ground, sin(headAngle) * bladeR);
  c.globalAlpha = opacity * fade;
  halo(tipX, tipY, 44, gold, 0.72);
  end();
}

// Bespoke Guillotine Falling Cleave VFX (tip-anchored aerial wind-shear burst + heavy blade-bury crater).
function drawGreatSwordPlunge(v, t) {
  const u = clamp(1 - t);
  const fade = 1 - smooth(u);
  const low = viewport.lowFX;
  const age = u * v.max;
  const travel = 1 - (1 - u) ** 2.3;
  const vfx = greatSword.chargeVfx[1];
  const gold = greatSword.chargeColors[1];
  const crystal = greatSword.chargeColors[0];
  c.scale(v.dir || 1, 1);

  if (v.move === 'plungeAir') {
    // Tip-anchored supersonic launch flash & downward crystal-gold wind-shear wisps.
    const r = seeded(Math.round(v.x * 11) + (v.dir || 1));
    save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    halo(0, 0, (66 + 24 * travel) * fade, gold, 0.76 * fade);
    if (!low) starburst(age, 0.2, 54 * fade, 4, gold, vfx.core);
    for (let i = -1; i <= 1; i++) {
      const ox = i * 24 + r(-4, 4);
      const oy = 48 * travel + i * 10;
      const len = (96 + (i === 0 ? 44 : 0)) * (0.45 + 0.55 * travel);
      c.globalAlpha = fade * (i === 0 ? 0.85 : 0.52);
      line([ox, oy - len, ox, oy + 16], i === 0 ? vfx.core : i < 0 ? crystal : gold, (i === 0 ? 4.2 : 2.2) * fade);
    }
    end();
    return;
  }

  const r = seeded(Math.round(v.x * 7) + (v.dir || 1));
  const reach = 195 * travel;
  c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < 4; i++) {
    const sign = i % 2 ? -1 : 1;
    const len = reach * (sign > 0 ? 1 : 0.62) * r(0.65, 1.08);
    const y = r(4, 18) * (i < 2 ? 1 : -1);
    const pts = [0, -2, sign * len * 0.35, y * 0.4 + 4, sign * len * 0.7, y * 0.7 - 3, sign * len, y];
    c.globalAlpha = fade * 0.9;
    line(pts, '#1b0d24', 10 - 4 * travel);
    line(pts, i % 2 ? crystal : vfx.outer, 3.6 - 1.4 * travel);
    line(pts, vfx.core, 1.2);
  }
  c.globalCompositeOperation = 'lighter';
  // Sweeping vertical crystal-gold cleave shockwave rising above the buried blade.
  const flareH = 165 * (0.35 + 0.65 * travel);
  const flareW = 62 * (0.38 + 0.62 * fade);
  c.globalAlpha = fade * 0.84;
  poly(
    [-flareW, 0, -flareW * 0.36, -flareH * 0.55, 12, -flareH, flareW * 0.42, -flareH * 0.45, flareW, 0],
    grad(0, 0, 0, -flareH, vfx.core, gold + 'cc', crystal + '88', crystal + '00'),
  );
  poly([-flareW * 0.34, 0, 4, -flareH * 0.86, flareW * 0.34, 0], vfx.core);
  energyRing(age, 0.36, 20, 178, 0.24, 9, vfx.outer, vfx.core);
  if (!low) energyRing(age - 0.04, 0.34, 16, 132, 0.56, 5, crystal, vfx.core);
  save(0, -14);
  starburst(age, 0.26, (94 + 30 * travel) * (low ? 0.74 : 1), low ? 4 : 8, gold, vfx.core);
  halo(0, 0, 112 * fade, vfx.outer, 0.82 * fade);
  end();
}

export {
  drawCharge,
  drawChargeImpact,
  drawGreatSwordPlunge,
  drawGreatSwordPlungeRibbon,
  drawJudgmentCharge,
  drawSlashRibbon,
  drawJudgmentRibbon,
  drawJudgmentWake,
};
