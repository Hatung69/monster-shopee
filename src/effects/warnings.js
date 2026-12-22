import { session, viewport } from '../game/state.js';
import { localPoint } from '../combat/zones.js';
import { GOLD, c, end, grad, halo, line, oval, path, poly, rect, save } from '../core/canvas.js';
import { PI, TAU, clamp, cos, mix, pow, sin, smooth, windowEase } from '../core/math.ts';
import { chargeDistance, chargeSkid, diveLanding, diveRange, fireSpan } from '../wyvern/controller.js';
import { fireballPoint, phases } from '../wyvern/patterns.ts';
import { skillArt } from '../wyvern/skill-art.js';
import { blaze, bloom } from '../wyvern/flames.js';
import { plumeY, plumeRadius } from '../wyvern/contact.js';
import { drawSprite } from './sprite-art.js';

// Organic diegetic ground telegraph replacing flat geometric wireframe ellipses.
function drawGroundTelegraph(x, y, rx, ry, k, style = 'fire') {
  if (rx <= 1 || ry <= 1) return;
  const reduced = viewport.lowFX;
  const t = session.time;
  const palettes = {
    fire: { fill: 'rgba(220,48,16,', rim: '#ff7b28', core: '#fff2a4', glow: '#ff4810', spark: '#ffd25e' },
    gasFire: { fill: 'rgba(162,40,245,', rim: '#d072ff', core: '#ffeb9e', glow: '#a433ff', spark: '#e0a2ff' },
    electric: { fill: 'rgba(255,196,36,', rim: '#ffe45e', core: '#ffffff', glow: '#ffbe24', spark: '#98f4ff' },
    poison: { fill: 'rgba(155,36,245,', rim: '#d674ff', core: '#f3d0ff', glow: '#9a28f0', spark: '#d8ff66' },
    wind: { fill: 'rgba(235,120,62,', rim: '#ff9e5c', core: '#fff6cc', glow: '#ff5224', spark: '#ffe09c' },
    roar: { fill: 'rgba(210,58,42,', rim: '#f27858', core: '#ffe2a6', glow: '#d43624', spark: '#ffd288' },
  };
  const pal = palettes[style] ?? palettes.fire;
  const aspect = clamp(ry / rx, 0.03, 1);

  save(x, y);
  // 1. Soft feathered radial ground heat/energy wash (no hard ellipse cutout).
  save(0, 0, 0, 1, aspect);
  const wash = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  wash.addColorStop(0, `${pal.fill}${(0.12 + 0.16 * k).toFixed(3)})`);
  wash.addColorStop(0.62, `${pal.fill}${(0.16 + 0.14 * k).toFixed(3)})`);
  wash.addColorStop(0.88, `${pal.fill}${(0.34 + 0.24 * k).toFixed(3)})`);
  wash.addColorStop(1, `${pal.fill}0)`);
  c.fillStyle = wash;
  c.beginPath();
  c.arc(0, 0, rx, 0, TAU);
  c.fill();

  // 2. Broken, drifting organic perimeter arcs instead of a single rigid wireframe oval.
  const segs = reduced ? 5 : 8;
  const spin = t * (style === 'electric' ? 1.8 : 0.65);
  c.lineCap = 'round';
  for (let i = 0; i < segs; i++) {
    const a0 = (TAU * i) / segs + spin + sin(i * 3.1) * 0.12;
    const span = (TAU / segs) * (0.56 + 0.16 * sin(t * 4 + i * 1.7));
    c.beginPath();
    c.arc(0, 0, rx * 0.96, a0, a0 + span);
    c.strokeStyle = pal.glow;
    c.globalAlpha *= 0.34;
    c.lineWidth = 10 / Math.sqrt(aspect);
    c.stroke();
    c.globalAlpha /= 0.34;

    c.beginPath();
    c.arc(0, 0, rx * 0.96, a0, a0 + span);
    c.strokeStyle = pal.rim;
    c.lineWidth = 2.6 / Math.sqrt(aspect);
    c.stroke();
  }

  // 3. Feathered contracting countdown wave (soft glow + thin bright core).
  if (k > 0.01 && k < 0.99) {
    const rPulse = Math.max(2, rx * (1 - k));
    c.beginPath();
    c.arc(0, 0, rPulse, 0, TAU);
    c.strokeStyle = pal.rim;
    c.globalAlpha *= 0.36 + 0.3 * k;
    c.lineWidth = (9 + 5 * k) / Math.sqrt(aspect);
    c.stroke();
    c.globalAlpha /= 0.36 + 0.3 * k;

    c.beginPath();
    c.arc(0, 0, rPulse, 0, TAU);
    c.strokeStyle = pal.core;
    c.lineWidth = 2.2 / Math.sqrt(aspect);
    c.stroke();
  }
  end();

  // 4. Diegetic surface details (molten cracks, rising embers, dust wisps, bubbles).
  if (style === 'fire' || style === 'gasFire') {
    const cracks = reduced ? 3 : 6;
    for (let i = 0; i < cracks; i++) {
      const a = (TAU * i) / cracks + 0.45;
      const r1 = rx * (0.22 + 0.2 * (i % 2));
      const r2 = rx * (0.64 + 0.32 * k);
      const x1 = cos(a) * r1,
        y1 = sin(a) * ry * (r1 / rx);
      const x2 = cos(a + 0.14) * r2,
        y2 = sin(a + 0.14) * ry * (r2 / rx);
      const mx = (x1 + x2) * 0.5 + sin(i * 9.3) * 14,
        my = (y1 + y2) * 0.5;
      line([x1, y1, mx, my, x2, y2], '#2c101880', 4.2);
      line([x1, y1, mx, my, x2, y2], pal.rim, 1.7);
    }
    const motes = reduced ? 3 : 7;
    for (let i = 0; i < motes; i++) {
      const f = (t * (1.2 + (i % 3) * 0.25) + i / motes) % 1;
      const a = (TAU * i) / motes + t * 0.5;
      const mx = cos(a) * rx * (0.3 + 0.62 * (i % 2 ? f : 1 - f * 0.4));
      const my = sin(a) * ry * 0.6 - f * (24 + 22 * k);
      const mr = (2.6 - f * 1.4) * sin(PI * f);
      if (mr > 0.25) oval(mx, my, mr, mr * 1.5, i % 2 ? pal.spark : pal.core);
    }
  } else if (style === 'wind' || style === 'roar') {
    const streaks = reduced ? 3 : 6;
    for (let i = 0; i < streaks; i++) {
      const f = (t * 1.9 + i / streaks) % 1;
      const side = i % 2 ? 1 : -1;
      const dist = rx * (style === 'roar' ? f : 1 - f * 0.78);
      const sx = side * dist;
      const sy = sin(i * 4.2 + t * 5) * ry * 0.55 - 4 - f * 14;
      const sl = Math.min(rx * 0.28, 72) * sin(PI * f);
      if (sl > 2) line([sx - side * sl, sy, sx, sy - 4], pal.spark + 'aa', 2);
    }
  }
  end();
}

// Traveling-wave S-curved organic flame tongue (matching flames.js physical fire anatomy).
function drawLivingFlame(x, y, w, h, phase, lean = 0, gassy = false) {
  if (h <= 2 || w <= 1) return;
  const drawSinuous = (ox, width, height, ph, wind, fill) => {
    const bend = width * (0.62 * sin(ph) + 0.28 * sin(ph * 1.87));
    const curl = width * (0.85 * sin(ph - 1.55) + 0.4 * cos(ph * 1.32));
    const tipX = ox + height * wind + width * (1.05 * sin(ph - 2.8) + 0.52 * cos(ph * 1.79));
    const neckX = ox + height * wind * 0.52 + curl;
    const bellyX = ox + bend + height * wind * 0.18;
    c.beginPath();
    c.moveTo(ox - width, y);
    c.bezierCurveTo(
      bellyX - width * 1.48,
      y - height * 0.26,
      neckX - width * 0.34,
      y - height * 0.42,
      neckX - width * 0.42,
      y - height * 0.6,
    );
    c.quadraticCurveTo(neckX - width * 0.58, y - height * 0.78, tipX, y - height);
    c.bezierCurveTo(
      tipX - width * 0.42,
      y - height * 0.8,
      neckX + width * 0.7,
      y - height * 0.68,
      neckX + width * 0.46,
      y - height * 0.5,
    );
    c.bezierCurveTo(
      bellyX + width * 0.86,
      y - height * 0.26,
      ox + width * 1.24,
      y - height * 0.26,
      ox + width,
      y,
    );
    c.quadraticCurveTo(ox, y + height * 0.14, ox - width, y);
    c.fillStyle = fill;
    c.fill();
    return tipX;
  };

  if (gassy) {
    drawSinuous(
      x,
      w * 1.35,
      h * 1.12,
      phase - 0.5,
      lean + 0.08,
      grad(x, y, x + h * lean, y - h * 1.12, '#9a2eff99', '#7012c95e', '#4a088a00'),
    );
  }
  const tipX = drawSinuous(
    x,
    w,
    h,
    phase,
    lean,
    grad(x, y, x + h * lean, y - h, '#d6240ee0', '#ff540ed4', '#ff921ca6', '#ff4d0000'),
  );
  save();
  c.globalCompositeOperation = 'screen';
  drawSinuous(
    x,
    w * 0.66,
    h * 0.76,
    phase + 0.48,
    lean,
    grad(x, y, tipX, y - h * 0.76, '#fff8c4e0', '#ffd436cc', '#ff851444', '#ff590000'),
  );
  drawSinuous(
    x,
    w * 0.34,
    h * 0.44,
    phase + 0.95,
    lean,
    grad(x, y, tipX, y - h * 0.44, '#ffffff', '#fff7b5d8', '#ffcf4800'),
  );
  end();
}

// Tapered, silky anime wind ribbon that glides along an S-curve and optionally curls into a vortex tail.
function drawWindRibbon(x0, y0, len, amp, freq, phase, peakW, color, curlDir = 0) {
  const segs = viewport.lowFX ? 9 : 15;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    let px = x0 + t * len;
    let py = y0 + sin(t * freq * PI + phase) * amp * sin(PI * t);
    if (curlDir && t > 0.72) {
      const ct = (t - 0.72) / 0.28;
      const ang = ct * PI * 1.65 * curlDir;
      const rad = 18 * (1 - ct * 0.45);
      px += cos(ang) * rad - rad;
      py += sin(ang) * rad;
    }
    pts.push({ x: px, y: py, t });
  }
  const top = [],
    bot = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next.x - prev.x,
      dy = next.y - prev.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d,
      ny = dx / d;
    const hw = peakW * sin(PI * p.t) ** 1.15;
    top.push(p.x + nx * hw, p.y + ny * hw);
    bot.unshift(p.x - nx * hw, p.y - ny * hw);
  }
  poly([...top, ...bot], color);
}

function fireRainMarks(b) {
  const range = phases.fireRain.range;
  const style = b.rage ? 'gasFire' : 'fire';
  for (const target of [...b.rainTargets, ...b.fireballs]) {
    const k = clamp((session.time - target.lockedAt) / (target.impactAt - target.lockedAt));
    save(target.x, -2);
    c.globalAlpha = clamp(0.48 + k * 1.45);
    drawGroundTelegraph(0, 0, range, 18, k, style);
    if (k > 0.35) bloom(0, -4, range * (0.7 + 0.5 * k), 34, 0, (k - 0.35) * 0.75);
    poly([-8, -32 + 8 * k, 8, -32 + 8 * k, 0, -18 + 8 * k], '#ffe6a3', '#8d2d23', 1.6);
    end();
  }
}

function fireRainArt(b, mouth, u) {
  const { lock, launch } = phases.fireRain;
  const gassy = !!b.rage;
  if (b.move === 'fireRain' && u < launch + 0.14) {
    const charge = windowEase(u, 0.04, lock, launch, launch + 0.14);
    const jet = windowEase(u, launch - 0.014, launch + 0.022, launch + 0.055, launch + 0.14);
    save(mouth.x, mouth.y, -0.2 * b.f);
    c.globalAlpha = charge;
    if (gassy) halo(0, -24, 128, '#9a2eff', 0.56);
    halo(0, -18, 108, '#ff5f21', 0.88);
    oval(0, 0, 11 + charge * 15, 8 + charge * 12, '#fff7cc');
    if (jet > 0) {
      const h = 296 * jet;
      const sway = sin(session.time * 22) * 14 * jet;
      if (gassy) {
        // Swirling volatile purple gas plume intertwined around the Enraged skyward geyser.
        path(
          `M-38 0 Q${-72 + sway * 0.5} ${-h * 0.46} ${sway * 1.15} ${-h * 1.06} Q${68 + sway * 0.5} ${-h * 0.46} 38 0Z`,
          grad(0, 0, 0, -h * 1.06, '#a538ffa6', '#7214c975', '#5a0ca800'),
        );
        const puffs = viewport.lowFX ? 3 : 6;
        for (let i = 0; i < puffs; i++) {
          const f = (i / puffs + session.time * 2.2) % 1;
          const px = sway * f + sin(i * 2.7 + session.time * 9) * (24 + 22 * f);
          const py = -h * (0.14 + 0.88 * f);
          const pr = (16 + 24 * f) * sin(PI * f);
          if (pr > 1) halo(px, py, pr * 1.7, i % 2 ? '#b64eff' : '#8922eb', 0.48 * jet);
        }
      }
      // Curved magma geyser jetting skyward with soft glowing pressure halos.
      path(
        `M-28 0 Q${-54 + sway * 0.4} ${-h * 0.42} ${sway} ${-h} Q${52 + sway * 0.4} ${-h * 0.42} 28 0Z`,
        grad(0, 0, 0, -h, '#ff681ce0', '#e03116cc', '#ff821a00'),
      );
      path(
        `M-17 0 Q${-30 + sway * 0.3} ${-h * 0.4} ${sway * 0.6} ${-h * 0.84} Q${30 + sway * 0.3} ${-h * 0.4} 17 0Z`,
        grad(0, 0, 0, -h * 0.84, '#fff7b5', '#ffa024e0', '#ff641400'),
      );
      path(
        `M-9 0 Q${-12 + sway * 0.2} ${-h * 0.32} ${sway * 0.3} ${-h * 0.58} Q${12 + sway * 0.2} ${-h * 0.32} 9 0Z`,
        '#ffffff',
      );
      for (let i = 0; i < (viewport.lowFX ? 1 : 2); i++) {
        const ry = -h * (0.28 + 0.36 * i);
        halo(sway * 0.3, ry, 52 + 24 * jet, gassy ? '#c86bff' : '#ffb84d', 0.34 * jet);
      }
    }
    end();
  }
  for (const ball of b.fireballs) {
    if (session.time >= ball.impactAt) continue;
    const point = fireballPoint(ball, session.time);
    const steps = viewport.lowFX ? 6 : 10;
    let past = fireballPoint(ball, session.time - 0.035);
    const angle = Math.atan2(point.y - past.y, point.x - past.x);
    // Larger, lusher multi-layer tapered meteor flame + volatile Rage gas ribbon.
    const gasLeft = [],
      gasRight = [],
      leftEdge = [],
      rightEdge = [],
      coreLeft = [],
      coreRight = [];
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const cur = fireballPoint(ball, session.time - f * 0.28);
      const prev = fireballPoint(ball, session.time - f * 0.28 - 0.02);
      const dx = cur.x - prev.x,
        dy = cur.y - prev.y;
      const d = Math.hypot(dx, dy) || 1;
      const nx = -dy / d,
        ny = dx / d;
      const swirl = sin(f * 11 - session.time * 18) * 6 * f;
      const gw = (1 - f) ** 1.1 * 42;
      const w = (1 - f) ** 1.2 * 31;
      const cw = (1 - f) ** 1.5 * 14;
      gasLeft.push(cur.x + nx * (gw + swirl), cur.y + ny * (gw + swirl));
      gasRight.unshift(cur.x - nx * (gw - swirl), cur.y - ny * (gw - swirl));
      leftEdge.push(cur.x + nx * w, cur.y + ny * w);
      rightEdge.unshift(cur.x - nx * w, cur.y - ny * w);
      coreLeft.push(cur.x + nx * cw, cur.y + ny * cw);
      coreRight.unshift(cur.x - nx * cw, cur.y - ny * cw);
      if (!viewport.lowFX && i > 1 && i % 2 === 0) {
        if (gassy) halo(cur.x + nx * swirl * 1.4, cur.y + ny * swirl * 1.4, 24 + 16 * f, '#a638ff', (1 - f) * 0.42);
        else halo(cur.x, cur.y, 18 + 14 * f, '#ff5914', (1 - f) * 0.22);
      }
    }
    const tailEnd = fireballPoint(ball, session.time - 0.28);
    if (gassy) {
      poly(
        [...gasLeft, ...gasRight],
        grad(point.x, point.y, tailEnd.x, tailEnd.y, '#c25eff99', '#8a1ee866', '#4a088a00'),
      );
    }
    poly(
      [...leftEdge, ...rightEdge],
      grad(point.x, point.y, tailEnd.x, tailEnd.y, '#ffa834e0', '#eb3e16a8', '#78171800'),
    );
    poly(
      [...coreLeft, ...coreRight],
      grad(point.x, point.y, tailEnd.x, tailEnd.y, '#ffffffeb', '#ffe15ecc', '#ff701800'),
    );
    save(point.x, point.y, angle);
    if (gassy) halo(-18, 0, 118, '#a435ff', 0.46);
    bloom(-22, 0, 178, 98, 0, 1);
    bloom(2, 0, 96, 86, 0, 0.92, true);
    // Active licking fire corona around the enlarged blazing meteor head.
    const licks = viewport.lowFX ? 2 : 4;
    for (let i = 0; i < licks; i++) {
      const s = i % 2 ? 1 : -1;
      const sway = sin(session.time * 22 + i * 2.3) * 8;
      const l = 138 + 38 * (i % 2);
      save(0, 0, 0, 1, s);
      path(
        `M18 -11 Q-26 ${-42 + sway * 0.4} ${-l} ${-14 + sway} Q-48 -20 -18 5Z`,
        grad(0, 0, -l, 0, '#fff9b8', '#ff781cc8', '#ff3b0000'),
      );
      if (gassy && i < 2) {
        path(
          `M12 -16 Q-34 ${-54 - sway * 0.4} ${-l * 1.08} ${-22 - sway} Q-54 -26 -20 4Z`,
          grad(0, 0, -l * 1.08, 0, '#e39eff99', '#9928f078', '#5c0bb300'),
        );
      }
      end();
    }
    // Enlarged burning fireball core (1.38x) with incandescent white-gold center.
    save(0, 0, 0, 1.38, 1.38);
    if (!drawSprite('fire-rain-fireball', (session.time - ball.launchedAt) * 1000)) {
      path('M18 0Q13 -21 -17 -14L-42 -19 -29 -5 -49 0 -24 11Q8 25 18 0Z', '#f04a1e', '#772824', 2.4);
      path('M15 0Q7 -15 -10 -10L-25 -5 -16 0 -25 7Q5 17 15 0Z', '#ffac34');
      oval(4, 0, 10, 7, '#fffad2');
    }
    halo(5, 0, 26, '#fff8c4', 0.65);
    oval(6, 0, 9, 6, '#ffffffcc');
    end();
    end();
  }
}

function drawFlameZones(b) {
  if (!b.flameZones?.length) return;
  const reduced = viewport.lowFX;
  const t = session.time;
  for (const z of b.flameZones) {
    const fade = clamp(z.life / 0.85) * clamp((z.max - z.life) / 0.18);
    if (fade <= 0.01) continue;
    save(z.x, 0);
    c.globalAlpha *= fade;
    // Soft glowing molten ember carpet fused seamlessly into the scorched floor.
    save(0, 2, 0, 1, 0.2);
    const bed = c.createRadialGradient(0, 0, 0, 0, 0, z.radius * 1.24);
    bed.addColorStop(0, 'rgba(255,178,48,0.74)');
    bed.addColorStop(0.48, z.rage ? 'rgba(176,42,248,0.52)' : 'rgba(225,46,16,0.58)');
    bed.addColorStop(0.82, 'rgba(110,16,14,0.22)');
    bed.addColorStop(1, 'rgba(60,10,12,0)');
    c.fillStyle = bed;
    c.beginPath();
    c.arc(0, 0, z.radius * 1.24, 0, TAU);
    c.fill();
    end();

    // Subtle rising dark smoke / Rage purple gas wisps behind the flames.
    if (!reduced) {
      for (let i = 0; i < 3; i++) {
        const f = (t * (0.65 + i * 0.13) + i * 0.33 + z.x * 0.01) % 1;
        const sx = (i - 1) * z.radius * 0.36 + sin(t * 2.5 + i * 2) * 10;
        const sy = -18 - f * 58;
        const sr = (10 + 18 * f) * sin(PI * f);
        if (sr > 0.5) {
          if (z.rage) halo(sx, sy, sr * 1.7, '#9a2eff', (1 - f) * 0.36);
          else {
            save(sx, sy);
            c.globalAlpha *= (1 - f) * 0.24;
            oval(0, 0, sr * 1.25, sr * 0.85, '#2b151e');
            end();
          }
        }
      }
    }

    if (z.rage) halo(0, -18, z.radius * 1.65, '#a030ff', 0.34);
    bloom(0, -10, z.radius * 1.45, 52, 0, 0.72);

    // Connected undulating low fire base so individual flames emerge from one living fire pool.
    const rBase = z.radius * 0.86;
    const hBase = 15 + 4 * sin(t * 9 + z.x);
    path(
      `M${-rBase} 3 Q${-rBase * 0.55} ${-hBase * 1.1} ${-rBase * 0.18} ${-hBase * 0.75} Q${rBase * 0.12} ${-hBase * 1.25} ${rBase * 0.52} ${-hBase * 0.8} Q${rBase * 0.86} ${-hBase * 0.55} ${rBase} 3 Q0 10 ${-rBase} 3Z`,
      grad(0, 5, 0, -hBase * 1.25, '#fff3a8cc', '#ff6414d4', '#c71d0e44'),
    );

    // Low, irregular, S-curved licking flame clusters (natural campfire height ~26-54px).
    const offsets = reduced
      ? [-0.52, -0.14, 0.22, 0.56]
      : [-0.68, -0.4, -0.16, 0.05, 0.28, 0.52, 0.72];
    const wind = 0.16 * sin(t * 1.8 + z.x * 0.03) + 0.08;
    for (let i = 0; i < offsets.length; i++) {
      const frac = offsets[i];
      const fx = frac * z.radius * 0.94 + sin(i * 5.1 + z.x * 0.07) * 5;
      const centerWeight = 1 - Math.abs(frac) * 0.62;
      const phase = t * (7.8 + (i % 3) * 1.45) + i * 2.41 + z.x * 0.09;
      const h = (26 + 24 * centerWeight + 8 * sin(phase * 0.72 + i)) * (0.76 + 0.24 * fade);
      const w = (7.5 + 4.5 * centerWeight) * (0.85 + 0.15 * sin(phase * 0.5));
      drawLivingFlame(fx, 1, w, h, phase, wind + (i % 2 ? 0.06 : -0.05), z.rage && i % 2 === 1);
    }

    // Small detached flickering flame licks + tiny sharp ember flecks rising above the fire.
    const flecks = reduced ? 3 : 6;
    for (let i = 0; i < flecks; i++) {
      const f = (t * (1.55 + (i % 3) * 0.28) + i * 0.193 + z.x * 0.01) % 1;
      const sx = ((i / flecks - 0.5) * z.radius * 1.15) + wind * f * 48 + sin(t * 7 + i * 2.7) * 8;
      const sy = -14 - f * 58;
      if (i < 2 && f < 0.45) {
        // Detached curling mini flame wisp breaking off the top of the fire.
        const lf = f / 0.45;
        const lr = (4.2 - lf * 2.8) * sin(PI * lf);
        if (lr > 0.3)
          oval(sx, sy, lr * 0.75, lr * 1.7, z.rage && i === 1 ? '#d47cffb8' : '#ff982ec4', null, 1, wind);
      } else {
        const er = (1.55 - f * 0.65) * sin(PI * f);
        if (er > 0.2)
          oval(sx, sy, er * 0.85, er * 1.85, z.rage && i % 2 ? '#e8b6ff' : '#fff098', null, 1, wind);
      }
    }
    end();
  }
}

function drawMagmaVents(b, front) {
  if (!b.magmaVents?.length) return;
  const reduced = viewport.lowFX;
  const now = session.time;
  for (const v of b.magmaVents) {
    if (!front) {
      // Glowing jagged molten fissure racing outward from boss + organic magma telegraph vent.
      const k = clamp((now - v.warnAt) / Math.max(0.01, v.eruptAt - v.warnAt));
      const crackEnd = mix(b.x, v.x, clamp(k * 1.85));
      const dx = crackEnd - b.x;
      const q1x = b.x + dx * 0.32,
        q2x = b.x + dx * 0.66;
      const s = sin(v.x * 0.13);
      save();
      c.globalAlpha *= v.erupted ? clamp((v.endAt - now) / 0.44) : 0.5 + 0.5 * k;
      line([b.x, 0, q1x, 5 * s, q2x, -4 * s, crackEnd, 0], '#2c0e16a8', 8);
      line([b.x, 0, q1x, 5 * s, q2x, -4 * s, crackEnd, 0], v.rage ? '#c86bff' : '#ff5a14', 3.4);
      line([b.x, 0, q1x, 5 * s, q2x, -4 * s, crackEnd, 0], '#fff6b8', 1.4);
      if (!v.erupted) {
        drawGroundTelegraph(v.x, -1, v.radius * 1.08, 17, k, v.rage ? 'gasFire' : 'fire');
        bloom(v.x, -4, v.radius * (0.9 + 0.55 * k), 34, 0, 0.58 * k);
      }
      end();
    } else if (v.erupted) {
      // Roaring turbulent multi-stream lava & living fire geyser pillar.
      const t = clamp((now - v.eruptAt) / Math.max(0.01, v.endAt - v.eruptAt));
      const rise = smooth(t / 0.2);
      const fade = 1 - smooth((t - 0.56) / 0.44);
      const h = (325 + 46 * sin(v.x)) * rise;
      const w = v.radius * (0.58 + 0.24 * sin(PI * t)) * fade;
      if (fade <= 0.01 || h <= 6) continue;
      save(v.x, 0);
      c.globalAlpha *= fade;
      if (v.rage) halo(0, -h * 0.45, w * 3.1, '#a433ff', 0.58);
      bloom(0, -h * 0.36, w * 2.8, h * 0.72, 0, 0.92);
      bloom(0, -24, w * 2.1, 88, 0, 0.96, true);
      // 3 overlapping sinuous living flame/magma streams create organic roaring fire instead of a rigid cone.
      const streams = reduced ? 2 : 3;
      for (let i = 0; i < streams; i++) {
        const off = streams === 3 ? (i - 1) * w * 0.42 : (i - 0.5) * w * 0.5;
        const sh = h * (i === 1 ? 1.04 : 0.84 + 0.08 * sin(now * 14 + i));
        const sw = w * (i === 1 ? 0.72 : 0.56);
        const phase = now * (11 + i * 1.7) + v.x * 0.09 + i * 2.3;
        drawLivingFlame(off, 4, sw, sh, phase, (i - 1) * 0.04, v.rage);
      }
      // Flying incandescent magma droplets & embers bursting upward out of the geyser crest.
      const drops = reduced ? 3 : 7;
      for (let i = 0; i < drops; i++) {
        const f = (t * 1.45 + i * 0.14) % 1;
        const side = i % 2 ? 1 : -1;
        const spread = side * (16 + ((i * 29) % 58)) * f;
        const dy = -h * (0.28 + 0.82 * f) + 95 * f * f;
        const dr = (4.8 - f * 2.4) * fade;
        if (dr > 0.4) {
          oval(spread, dy, dr * 0.9, dr * 1.5, i % 3 === 0 ? '#fff7c4' : v.rage && i % 2 ? '#d682ff' : '#ff7b1c');
        }
      }
      if (!reduced) blaze(0, -2, 1.25 * fade, v.x * 0.1, fade, 0, v.rage);
      end();
    }
  }
}

function warnings(back) {
  let b = session.boss,
    m = b.move,
    u = b.t / b.d;
  const { eye, mouth: jaw } = session.rig;
  const face = localPoint(eye.x, eye.y);
  const mouth = localPoint(jaw.x, jaw.y);
  const reduced = viewport.lowFX;
  if (back) {
    fireRainMarks(b);
    drawFlameZones(b);
    drawMagmaVents(b, false);
    if (m === 'stomp' && u < phases.stomp.impact) {
      const k = clamp(u / phases.stomp.impact);
      drawGroundTelegraph(b.x, 0, phases.stomp.range, 26, k, 'electric');
      const arcs = reduced ? 3 : 6;
      for (let i = 0; i < arcs; i++) {
        const a = (TAU * i) / arcs + session.time * 4.5;
        const rOut = phases.stomp.range * (0.94 - 0.1 * sin(session.time * 16 + i));
        const rIn = phases.stomp.range * (0.35 + 0.35 * (1 - k));
        const x1 = b.x + cos(a) * rOut,
          y1 = sin(a) * 23;
        const x2 = b.x + cos(a + 0.14) * rIn,
          y2 = sin(a + 0.14) * 14;
        const mx = (x1 + x2) * 0.5 + sin(session.time * 26 + i * 2.3) * 14;
        const my = (y1 + y2) * 0.5 - 12 * k;
        line([x1, y1, mx, my, x2, y2], '#ffca2878', 4.5);
        line([x1, y1, mx, my, x2, y2], i % 2 ? '#fffcb0' : '#a8f6ff', 1.8);
      }
      for (const side of [-1, 1]) {
        const x = b.x + side * (214 - 151 * k);
        poly([x - 12, -36, x + 12, -36, x, -20], '#fff28c', '#7c4d10', 1.8);
      }
    }
    if (m === 'bite' && u < phases.bite.active) {
      const k = clamp(u / phases.bite.active);
      const start = 152;
      const len = b.lunge + 205;
      save(b.from, -4, 0, -b.f, 1);
      c.globalAlpha = (0.34 + 0.56 * k) * clamp(u / 0.16);
      rect(start, -10, len, 18, grad(start, 0, start + len, 0, '#ff481a18', '#ff541d6e', '#ffe07b8f'));
      line([start, -10, start + len, -10], '#ffad549e', 1.8);
      line([start, 8, start + len, 8], '#ffad549e', 1.8);
      // Twin converging fang chevrons highlight the snap distance at the front of the lunge.
      const snapX = start + len * (0.72 + 0.26 * k);
      poly([snapX - 24, -13, snapX + 8, -1, snapX - 24, 11, snapX - 13, -1], '#ffe998', '#8e2816', 1.6);
      const trailX = start + len * ((session.time * 1.6) % 0.78);
      poly([trailX - 14, -7, trailX + 5, -1, trailX - 14, 5, trailX - 8, -1], '#ffcf7ab5');
      end();
    }
    if (m === 'fire' && u < phases.fire.active) {
      const k = clamp(u / phases.fire.active);
      const len = 880 * (0.28 + 0.72 * clamp(k * 1.25));
      const pulse = 0.5 + 0.5 * sin(session.time * 22);
      save(mouth.x, -4, 0, -b.f, 1);
      c.globalAlpha = (0.28 + 0.58 * k) * clamp(u / 0.12);
      rect(0, -13, len, 24, grad(0, -13, 0, 11, '#ff350800', '#ff47126e', '#ffd46b94'));
      line([0, -12, len, -12], k > 0.78 ? '#fff2a4cc' : '#ff7b3299', k > 0.78 ? 2.4 : 1.6);
      line([0, 10, len, 10], k > 0.78 ? '#fff2a4cc' : '#ff7b3299', k > 0.78 ? 2.4 : 1.6);
      const marks = reduced ? 4 : 7;
      for (let j = 0; j < marks; j++) {
        const x = ((j / marks + session.time * 0.95) % 1) * len;
        poly([x - 16, -9, x + 9, -1, x - 16, 7, x - 9, -1], k > 0.78 && pulse > 0.5 ? '#fff6bd' : '#ffbd59c2');
      }
      end();
    }
    if (m === 'charge' && u < phases.charge.end) {
      save(b.x, -5, 0, -b.f, 1);
      const distance = chargeDistance(b);
      const w = distance - chargeSkid(distance) + (b.broken.head ? 456 : 497);
      const dashFade =
        u < phases.charge.dash
          ? 0.55 + 0.45 * clamp(u / phases.charge.lock)
          : (1 - clamp((u - phases.charge.dash) / (phases.charge.end - phases.charge.dash))) * 0.48;
      c.globalAlpha = dashFade;
      rect(0, -14, w, 25, grad(0, -14, 0, 11, '#ff250000', '#f921078c', '#fee69c'));
      for (let j = 0; j < 8; j++) {
        let x = ((j * 0.125 + session.time * 0.79) % 1) * w;
        poly([x - 18, -11, x + 11, 0, x - 18, 8, x - 10, -1], '#ffe68b');
      }
      end();
    }
    if (m === 'dive' && u < phases.dive.impact) {
      let k = u / phases.dive.impact,
        hitRadius = diveRange(b),
        r = mix(hitRadius + 113, hitRadius, clamp(u / phases.dive.lock));
      save(diveLanding(b), 1);
      c.globalAlpha = clamp(k * 4);
      drawGroundTelegraph(0, 0, r, 24, k, 'wind');
      // Darkening aerial impact shadow beneath the diving Wyvern.
      oval(0, 1, r * (0.38 + 0.48 * k), 11, 'rgba(12, 8, 18, 0.38)');
      for (let j of [-1, 1])
        poly([j * r, -30, j * (r + 18), -56, j * (r - 18), -56], '#ff5b2e', '#731725', 1.6);
      bloom(0, -5, 86 + 75 * k, 42, 0, 0.58 * k);
      end();
    }
    if (m === 'roar' && u < phases.roar.impact) {
      const k = u / phases.roar.impact;
      drawGroundTelegraph(b.x, 0, 570, 34, k, 'roar');
    }
    if (m === 'wingBlast' && u < phases.wingBlast.blast) {
      const k = clamp(u / phases.wingBlast.blast);
      const len = phases.wingBlast.range;
      save(b.x, -4, 0, -b.f, 1);
      c.globalAlpha = (0.32 + 0.54 * k) * clamp(u / 0.12);
      // Silky low-lying wind threads gliding over the grass to telegraph the incoming hurricane.
      const flows = reduced ? 4 : 7;
      for (let j = 0; j < flows; j++) {
        const f = (j / flows + session.time * 1.55) % 1;
        const x0 = f * len * 0.75;
        const y0 = ((j % 3) - 1) * 10 - 4;
        const rl = 95 + 115 * sin(PI * f);
        drawWindRibbon(
          x0,
          y0,
          rl,
          8 + (j % 2) * 6,
          1.4,
          session.time * 9 + j * 1.7,
          (2.2 + (j % 2)) * sin(PI * f),
          j % 2 ? 'rgba(232,252,255,0.62)' : 'rgba(255,244,208,0.56)',
        );
      }
      end();
    }
    if (m === 'infernalTail' && u < phases.infernalTail.active) {
      const k = clamp(u / phases.infernalTail.active);
      drawGroundTelegraph(b.x, -3, phases.infernalTail.range, 36, k, b.rage ? 'gasFire' : 'fire');
    }
    if (m === 'magmaEruption' && u < phases.magmaEruption.slam) {
      const k = clamp(u / phases.magmaEruption.slam);
      drawGroundTelegraph(b.x, 0, phases.magmaEruption.range, 22, k, b.rage ? 'gasFire' : 'fire');
      for (const side of [-1, 1]) {
        const reach = 160 + 380 * k;
        line([b.x, -2, b.x + side * reach, -2], '#ff681c75', 5);
        line([b.x, -2, b.x + side * reach, -2], '#fff0a4aa', 1.6);
      }
    }
    if (m === 'cinderNova' && u < phases.cinderNova.detonate) {
      const k = clamp((u - phases.cinderNova.chargeStart) / (phases.cinderNova.detonate - phases.cinderNova.chargeStart));
      const range = phases.cinderNova.range;
      save(b.x, 0);
      c.globalAlpha = 0.38 + 0.6 * k;
      drawGroundTelegraph(0, 0, range, 44, k, 'gasFire');
      // Ambient fire & purple volatile gas streams sucked inward across the entire arena.
      const coreX = (session.rig.cx - 18) * b.f;
      const coreY = b.y + session.rig.cy + 4;
      const streams = reduced ? 8 : 16;
      for (let i = 0; i < streams; i++) {
        const f = (session.time * (1.25 + 1.35 * k) + i / streams) % 1;
        const side = i % 2 ? 1 : -1;
        const startX = side * (220 + ((i * 97) % 680));
        const startY = -12 - ((i * 53) % 240);
        const x1 = mix(startX, coreX, f);
        const y1 = mix(startY, coreY, f) - sin(PI * f) * 58;
        const f2 = clamp(f + 0.14);
        const x2 = mix(startX, coreX, f2);
        const y2 = mix(startY, coreY, f2) - sin(PI * f2) * 58;
        const col = i % 3 === 0 ? '#d88affaa' : i % 2 ? '#fff4b8cc' : '#ff7b24cc';
        line([x1, y1, x2, y2], col, (1.8 + 2.4 * k) * sin(PI * f));
      }
      end();
    }
    if (m === 'dive') {
      const k = windowEase(u, 0, 0.22, phases.dive.drop, phases.dive.impact);
      bloom(b.x, b.y - 157, 294, 312, 0, k * 0.52);
      if (k > 0)
        for (let j = 0; j < 3; j++) {
          const f = (session.time * 1.8 + j / 3) % 1;
          save(b.x, b.y - 94 + 174 * f);
          c.globalAlpha = k * (1 - f) * 0.73;
          oval(0, 0, 117 + 196 * f, 12 + 38 * f, null, '#ffefc1', 4);
          end();
        }
    }
    return;
  }
  skillArt(b, session.rig, u);
  fireRainArt(b, mouth, u);
  drawMagmaVents(b, true);
  if (m === 'wingBlast' && u >= phases.wingBlast.blast && u < 0.92) {
    // Silky, tapered, curling anime hurricane gale ribbons + ground-skimming air curls, leaves & embers.
    const k = clamp((u - phases.wingBlast.blast) / (0.92 - phases.wingBlast.blast));
    const fade = (1 - k) ** 1.1;
    const len = phases.wingBlast.range;
    const surge = 1 - (1 - k) ** 2.4;
    save(b.x, 0, 0, -b.f, 1);
    c.globalAlpha = fade * 0.96;

    // 1. Primary sweeping S-curve tapered wind ribbons with curling vortex tips across the gale zone.
    const ribbons = reduced ? 6 : 13;
    for (let i = 0; i < ribbons; i++) {
      const f = (k * 1.45 + i * 0.089) % 1;
      const xStart = 30 + f * (len * 0.72) + surge * 75;
      const rLen = (165 + ((i * 53) % 165)) * (0.72 + 0.45 * sin(PI * f));
      const yBase = -16 - ((i * 47) % 214);
      const amp = 10 + (i % 3) * 8;
      const peakW = (2.1 + (i % 3) * 1.25) * (1 - f * 0.32);
      const curlDir = i % 3 === 0 ? (i % 2 ? 1 : -1) : 0;
      const col =
        i % 5 === 0
          ? grad(xStart, yBase, xStart + rLen, yBase, '#ffe89e00', '#ffd27894', '#fff7d4cc', '#ffffff00')
          : i % 2
            ? grad(xStart, yBase, xStart + rLen, yBase, '#ffffff00', '#e6fbffb8', '#ffffffdf', '#ffffff00')
            : grad(xStart, yBase, xStart + rLen, yBase, '#c8f2ff00', '#b8ecff88', '#e6fbffaa', '#c8f2ff00');
      drawWindRibbon(xStart, yBase, rLen, amp, 1.35 + (i % 2) * 0.5, session.time * 13 + i * 2.1, peakW, col, curlDir);
    }

    // 2. Razor-thin high-speed air-shear filaments slicing horizontally through the gusts.
    if (!reduced) {
      c.lineCap = 'round';
      for (let i = 0; i < 10; i++) {
        const f = (k * 1.9 + i * 0.113) % 1;
        const x1 = 40 + f * (len + 40);
        const sl = 110 + (i % 4) * 48;
        const y = -12 - ((i * 39) % 224);
        c.beginPath();
        c.moveTo(Math.max(18, x1 - sl), y + 4 * sin(i + session.time * 10));
        c.lineTo(x1, y);
        c.strokeStyle = i % 3 === 0 ? 'rgba(255,232,168,0.52)' : 'rgba(242,252,255,0.68)';
        c.lineWidth = (1.1 + (i % 2) * 0.7) * sin(PI * f);
        c.stroke();
      }
    }

    // 3. Low ground-skimming curling dust wisps hugging the terrain (y = -18..0).
    const groundCurls = reduced ? 3 : 6;
    for (let i = 0; i < groundCurls; i++) {
      const f = (k * 1.55 + i / groundCurls) % 1;
      const gx = 35 + f * (len * 0.82);
      const gLen = 110 + 75 * sin(PI * f);
      drawWindRibbon(
        gx,
        -8 - (i % 2) * 6,
        gLen,
        7,
        1.2,
        session.time * 11 + i * 2.4,
        (3.4 + (i % 2) * 1.4) * sin(PI * f),
        grad(gx, -8, gx + gLen, -8, '#e8d8be00', '#dcc6a278', '#f5ebd699', '#e8d8be00'),
        -1,
      );
    }

    // 4. Swept forest leaves, tiny sharp ember streaks, and tumbling gravel flecks.
    const debris = reduced ? 6 : 16;
    for (let i = 0; i < debris; i++) {
      const f = (k * 1.7 + i * 0.127) % 1;
      const dx = 45 + f * (len + 70);
      const dy = -14 - ((i * 53) % 210) + sin(f * PI * 2.4 + i) * 18;
      save(dx, dy, session.time * 13 + i * 2.3);
      if (i % 3 === 0) {
        // Two-tone fluttering leaf riding the air current.
        path('M-8 0 Q0 -5 9 0 Q0 5 -8 0Z', i % 2 ? '#78cc52' : '#c9b446');
        line([-6, 0, 7, 0], '#f2f7b888', 1);
      } else if (i % 3 === 1) {
        // Tiny sharp blazing cinder streak.
        oval(0, 0, 4.5, 1.3, '#ffdf78');
      } else {
        // Small gravel fleck kicked off the ground.
        poly([-3.5, -2, 2.5, -3.5, 4, 1.5, -1.5, 3], '#58423c');
      }
      end();
    }
    end();
  }
  if (m === 'cinderNova' && u >= phases.cinderNova.detonate && u < phases.cinderNova.end + 0.12) {
    // Apocalyptic multi-layered Cinder Nova supernova dome, central fire pillar & sweeping shockwaves.
    const t = clamp((u - phases.cinderNova.detonate) / (phases.cinderNova.end + 0.12 - phases.cinderNova.detonate));
    const rise = 1 - (1 - t) ** 3.2;
    const fade = (1 - t) ** 1.2;
    const r = 220 + 1060 * rise;
    const h = 240 + 760 * rise;
    save(b.x, 6);
    c.globalAlpha = fade;
    halo(0, -h * 0.36, r * 1.2, '#a433ff', 0.56);
    bloom(0, -h * 0.34, r * 1.18, h * 1.15, 0, 1);
    // Towering incandescent central supernova pillar shooting up to the sky.
    const pw = 110 + 190 * rise;
    path(
      `M${-pw * 1.35} 0 Q${-pw} ${-h * 0.6} ${-pw * 0.72} ${-h * 1.35} L${pw * 0.72} ${-h * 1.35} Q${pw} ${-h * 0.6} ${pw * 1.35} 0Z`,
      grad(0, 0, 0, -h * 1.35, '#ffffffeb', '#ffd84dcc', '#ff591466', '#9a2eff00'),
    );
    // Outer purple-crimson volatile gas blast dome.
    path(
      `M${-r * 1.08} 0 Q${-r * 0.94} ${-h * 1.04} 0 ${-h * 1.24} Q${r * 0.94} ${-h * 1.04} ${r * 1.08} 0Z`,
      grad(0, 0, 0, -h * 1.24, '#b84dff88', '#d41e1888', '#5e0aa800'),
    );
    // Main roaring inferno hemisphere.
    path(
      `M${-r} 0 Q${-r * 0.9} ${-h} 0 ${-h * 1.16} Q${r * 0.9} ${-h} ${r} 0Z`,
      grad(0, 0, 0, -h * 1.16, '#ff7820dc', '#e02814a8', '#ff4d0000'),
    );
    // Blinding white-gold inner core dome.
    path(
      `M${-r * 0.72} 0 Q${-r * 0.65} ${-h * 0.85} 0 ${-h * 0.96} Q${r * 0.65} ${-h * 0.85} ${r * 0.72} 0Z`,
      grad(0, 0, 0, -h * 0.96, '#ffffff', '#ffea68d8', '#ff641400'),
    );
    // Feathered ground-hugging blast rings racing outward across the arena.
    oval(0, -12, r * 1.12, 64 * (1 - t * 0.25), null, '#ff8c2e58', 28 * (1 - t));
    oval(0, -12, r * 1.04, 54 * (1 - t * 0.25), null, '#fffad4cc', 5 * (1 - t));
    oval(0, -16, r * 0.86, 46 * (1 - t * 0.2), null, '#d480ff66', 14 * (1 - t));
    end();
  }
  if ((m === 'bite' && u < phases.bite.active) || (m === 'charge' && u < phases.charge.dash)) {
    let bright = clamp(u * 3);
    save(face.x, face.y);
    c.scale(b.f, 1);
    c.globalCompositeOperation = 'lighter';
    poly([-67, 0, 0, -4, 82 + u * 120, -23, 11, 3, 0, 6], '#ff7520b7');
    halo(0, 0, 38 + u * 26, '#ff900e', bright);
    oval(0, 0, 7, 4, '#fffedc');
    line([-4, -22, 2, 22], '#ffcc78', 2);
    end();
  }
  if (m === 'charge' && u >= phases.charge.dash && u < phases.charge.end) {
    // Sleek tapered supersonic wind filaments + hot embers streaming backward during the dash.
    const alpha = windowEase(u, phases.charge.dash, 0.47, 0.62, phases.charge.end);
    save(b.x, b.y, 0, -b.f, 1);
    c.globalAlpha = alpha * 0.85;
    for (let i = 0; i < (reduced ? 6 : 14); i++) {
      const k = (i * 0.431 + session.time * 4.9) % 1;
      const x = 96 - k * 460;
      const y = -28 - ((i * 59) % 262);
      const len = 82 + 128 * k;
      const h = (i % 3 ? 2.2 : 3.4) * (1 - k * 0.45);
      poly(
        [x - len, y, x, y - h, x + 22, y, x, y + h],
        i % 3 === 0 ? '#fff5c4' : i % 2 ? '#ff8932cc' : '#ffcf78aa',
      );
    }
    end();
  }
  if (m === 'charge' && u >= phases.charge.end && u < 0.96) {
    // Ground-plowing skid plumes visually separate the safe braking recovery from the active dash.
    const skidAlpha = windowEase(u, phases.charge.end, phases.charge.end + 0.03, 0.85, 0.96);
    const k = clamp((u - phases.charge.end) / (0.96 - phases.charge.end));
    save(b.x, 0, 0, b.f, 1);
    c.globalAlpha = skidAlpha * 0.86;
    const groove = 115 + 110 * k;
    line([-155, -2, -155 + groove, -2], '#33201ca6', 8 * (1 - k * 0.5));
    line([-145, 3, -145 + groove * 0.85, 3], '#d89b62a8', 3 * (1 - k * 0.4));
    const puffs = reduced ? 3 : 6;
    for (let i = 0; i < puffs; i++) {
      const f = (k * 1.45 + i * 0.19) % 1;
      const px = -148 + i * 26 + f * 78;
      const py = -12 - f * 48 - (i % 2) * 10;
      const r = (14 + 26 * f) * (1 - f * 0.55);
      oval(px, py, r * 1.25, r * 0.82, i % 2 ? '#c5a4829c' : '#8d6c568c');
    }
    if (!reduced) {
      for (let i = 0; i < 4; i++) {
        const sx = -158 + i * 22 + k * 42;
        const sy = -14 - ((i * 19 + k * 54) % 44);
        line([sx, sy, sx + 22, sy - 8], '#ffdf96b8', 2);
      }
    }
    end();
  }
  if (m === 'dive' && u >= phases.dive.drop && u < phases.dive.impact) {
    // Sleek re-entry wind needles & vertical ember streaks hugging the diving Wyvern.
    const k = (u - phases.dive.drop) / (phases.dive.impact - phases.dive.drop);
    save(b.x, b.y - 106, 0, b.f, 1);
    c.globalAlpha = sin(k * PI) * 0.82;
    for (let i = 0; i < (reduced ? 5 : 12); i++) {
      const x = ((i * 93) % 416) - 202;
      const f = (i * 0.316 + session.time * 4.4) % 1;
      const y = -28 - f * 290;
      const len = 76 + 115 * f;
      const w = (i % 3 ? 2.4 : 4.2) * (1 - f * 0.35);
      poly(
        [x - 14 * f, y - len, x + w, y, x, y + 32, x - w, y],
        i % 3 === 0 ? '#fff5be' : i % 2 ? '#ff7d30d4' : '#ffb85ca8',
      );
    }
    end();
  }
  if (m === 'tail' && u < phases.tail.active) {
    const k = clamp(u / phases.tail.active);
    const toxic = b.rage && !b.broken.tail;
    const radius = b.broken.tail ? 154 : 366;
    save(b.x, -4, 0, b.f, 1);
    c.globalAlpha = 0.42 + k * 0.52;
    drawGroundTelegraph(0, 0, radius, 33, k, toxic ? 'poison' : 'fire');
    for (let i = 0; i < 6; i++) {
      const a = PI * ((k * 2 + i / 6) % 1);
      const x = radius * cos(a),
        y = -33 * sin(a);
      poly([x - 15, y, x + 5, y - 5, x, y, x + 5, y + 5], toxic ? '#f0c4ff' : '#ffdf90');
    }
    if (toxic) {
      const bubbles = reduced ? 3 : 6;
      for (let i = 0; i < bubbles; i++) {
        const f = (session.time * 1.4 + i * 0.19) % 1;
        const a = PI * (0.12 + 0.76 * (i / bubbles));
        const bx = radius * 0.82 * cos(a);
        const by = -22 * sin(a) - f * 26;
        const br = (4.2 - f * 1.8) * sin(PI * f);
        if (br > 0.3) oval(bx, by, br, br, i % 2 ? '#c55bff' : '#d8ff66');
      }
    }
    end();
  }
  const { active, end: fireEnd } = phases.fire;
  if (m === 'fire' && u < fireEnd + 0.045) {
    let k = clamp(u / active);
    const gassy = !!b.rage;
    save(mouth.x, mouth.y);
    c.scale(-b.f, 1);
    if (u < active) {
      if (gassy) halo(0, 0, 118 * k, '#9a2eff', 0.48 * k);
      for (let i = 0; i < (reduced ? 15 : 31); i++) {
        let a = i * 7.43 + u * 3,
          t = (i * 0.328 + session.time * 1.92) % 1;
        let x = cos(a) * 147 * t,
          y = sin(a) * 130 * t;
        const col = gassy && i % 3 === 0 ? '#c46bff' : i % 4 ? '#ff8232' : GOLD;
        line([x, y, x * 1.16, y * 1.16], col, 3 * t);
        oval(x, y, 2, 2, gassy && i % 3 === 0 ? '#f0c8ff' : '#fff495');
      }
    }
    c.globalAlpha = 1 - clamp((u - fireEnd) / 0.045);
    if (gassy) halo(12, 0, 95 + 115 * k, '#9e2eff', 0.44 * k);
    bloom(0, 0, 65 + 117 * k, 55 + 95 * k, 0, k);
    oval(0, 0, 8 + 16 * k, 6 + 12 * k, '#fff9b1');
    if (u >= active && u < fireEnd) {
      let len = fireSpan().len;
      const samples = reduced ? 28 : 54;
      // Billowing dark smoke & Rage volatile purple gas clouds rolling along the torrent.
      const smokeCount = reduced ? 6 : 12;
      for (let i = 0; i < smokeCount; i++) {
        const t = (i / smokeCount + session.time * 0.92) % 1;
        const sx = t * (len + 46);
        const sy = plumeY(mouth.y, clamp(t)) - mouth.y - plumeRadius(clamp(t)) * (0.72 + 0.52 * t) - 14 * t;
        const sr = (18 + 38 * t) * sin(PI * t);
        if (sr > 1) {
          if (gassy) {
            halo(sx, sy + 12, sr * 1.9, i % 2 ? '#9c2eff' : '#6c14c4', (1 - t) * 0.48);
          } else {
            save(sx, sy);
            c.globalAlpha *= (1 - t) * 0.36;
            oval(0, 0, sr * 1.4, sr * 0.85, i % 2 ? '#2b151e' : '#4a2328');
            end();
          }
        }
      }
      // Swirling purple volatile gas envelope wrapping the fire torrent when Enraged.
      if (gassy) {
        const gA = [],
          gB = [];
        for (let i = 0; i <= samples; i++) {
          const t = i / samples;
          const x = t * (len + 64);
          const taper = smooth((1 - t) / 0.24);
          const swirl = 14 * sin(t * 12 - session.time * 20) * sin(PI * t);
          const y = plumeY(mouth.y, t) - mouth.y + swirl;
          const r = (plumeRadius(t) * 1.38 + 10 * sin(t * 19 - session.time * 16)) * taper;
          gA.push(x, y - r);
          gB.unshift(x, y + r);
        }
        poly(
          [...gA, ...gB],
          grad(0, 0, len + 64, 0, '#b54dff44', '#9e2eff94', '#7a16d475', '#54089e00'),
        );
      }
      // Smooth 3-layer flame torrent that tapers organically to a roaring flame point (zero flat cutoff).
      const colors = [
        grad(0, 0, len + 52, 0, '#ffd452e6', '#ff5214e0', '#d11f14c8', '#ff4d1200'),
        grad(0, 0, len + 28, 0, '#fffec8', '#ffd838f0', '#ff7b14d8', '#ff591200'),
        grad(0, 0, len + 8, 0, '#ffffff', '#fffed8', '#fff08ae0', '#ffc62e00'),
      ];
      for (let j = 0; j < 3; j++) {
        let A = [],
          B = [],
          rad = [1.08, 0.74, 0.37][j],
          reach = [len + 52, len + 28, len + 8][j],
          taperZone = [0.22, 0.26, 0.3][j];
        for (let i = 0; i <= samples; i++) {
          let t = i / samples,
            x = t * reach,
            uPos = clamp(x / len),
            // Smooth end-taper removes the flat rectangular cap at t = 1.
            endTaper = smooth((1 - t) / taperZone) * (1 - 0.14 * pow(t, 2)),
            wave =
              (1 - 0.35 * j) *
              (9 * sin(t * 13 - session.time * 24 + j * 1.3) + 4 * sin(t * 24 - session.time * 16)),
            y = plumeY(mouth.y, uPos) - mouth.y + wave * sin(PI * t),
            r =
              rad *
              plumeRadius(uPos) *
              endTaper *
              (1 + 0.09 * sin(t * 22 - session.time * 28 + j) + 0.05 * sin(t * 38 - session.time * 18));
          A.push(x, y - r);
          B.unshift(x, y + r);
        }
        poly([...A, ...B], colors[j]);
      }
      // Dancing tapered flame tongues bursting past the tip so the head of the flame roars organically.
      const tipY = plumeY(mouth.y, 1) - mouth.y;
      const tipTongues = reduced ? 3 : 6;
      for (let i = 0; i < tipTongues; i++) {
        const f = (session.time * 3.1 + i / tipTongues) % 1;
        const spread = (i - (tipTongues - 1) * 0.5) * 14 + sin(session.time * 16 + i * 2.1) * 9;
        const tx = len - 34 + f * 96;
        const ty = tipY + spread * (0.45 + 0.55 * f);
        const tl = (58 + 44 * (1 - f)) * sin(PI * f);
        const tw = (16 + 10 * (1 - f)) * sin(PI * f);
        if (tl > 2) {
          save(tx, ty, spread * 0.008);
          c.globalAlpha *= (1 - f * 0.5) * 0.86;
          path(
            `M${-tl * 0.5} 0 Q0 ${-tw} ${tl} 0 Q0 ${tw} ${-tl * 0.5} 0Z`,
            gassy && i % 2 === 0
              ? grad(-tl * 0.5, 0, tl, 0, '#d585ff', '#9c2effb8', '#600eb300')
              : grad(-tl * 0.5, 0, tl, 0, '#fff7b5', '#ff7018d8', '#ff340000'),
          );
          end();
        }
      }
      // Sleek tapered flame wisps & Rage purple gas ribbons licking along the stream.
      for (let i = 0; i < (reduced ? 12 : 28); i++) {
        let t = (i * 0.134 + session.time * 2.15) % 1,
          x = t * (len + 24),
          uPos = clamp(x / len),
          y = plumeY(mouth.y, uPos) - mouth.y;
        let r = (0.5 + 0.5 * sin(i * 14 + session.time * 9)) * 26 + 11,
          off = sin(i * 419) * plumeRadius(uPos) * 0.86 * smooth((1 - t) / 0.2);
        save(x, y + off, 0, Math.min(r * 1.15, len * 0.15), r * 0.85 * (off > 0 ? 1 : -1));
        c.globalAlpha *= sin(PI * t);
        const wispCol =
          gassy && i % 3 === 1
            ? '#c666ffcc'
            : i % 3 === 0
              ? '#fff3a8cc'
              : i % 2
                ? '#ff6417dc'
                : '#ffcf4db8';
        path('M-1 0 Q0.1 -0.62 1.05 -0.16 Q2.1 0.16 2.75 -0.45 Q1.45 0.65 0.58 0.34Z', wispCol);
        end();
        if (!reduced && i % 5 === 1) bloom(x, y, 134, 68, 0, 0.5);
      }
      // Soft glowing thermal swells along the core (replacing crisp geometric rings).
      for (let j = 0; j < 5; j++) {
        const f = (session.time * 1.85 + j / 5) % 1;
        const y = plumeY(mouth.y, f) - mouth.y;
        bloom(len * f, y, 168, 94, 0, 0.42 * sin(PI * f));
        if (gassy && j % 2 === 0) halo(len * f, y - 10, 128, '#a838ff', 0.34 * sin(PI * f));
      }
      if (!reduced) {
        for (let j = 0; j < 8; j++) {
          const f = (session.time * 2.8 + j * 0.137) % 1;
          const sx = f * (len + 36);
          const uPos = clamp(sx / len);
          const sy = plumeY(mouth.y, uPos) - mouth.y + sin(j * 9.3 + session.time * 14) * plumeRadius(uPos) * 0.65;
          line(
            [sx - 36, sy, sx + 14, sy - 3 * sin(j)],
            gassy && j % 3 === 0 ? '#e3a6ffcc' : j % 2 ? '#fff6bdcc' : '#ff9836bb',
            1.7,
          );
        }
      }
      // Ground-scorch flare & swirling flames where the dragonflame licks the arena floor.
      const groundY = -mouth.y - 8;
      bloom(len + 12, groundY - 12, 168, 86, 0, 0.88, true);
      if (gassy) halo(len + 8, groundY - 22, 152, '#a635ff', 0.44);
      for (let i = 0; i < (reduced ? 3 : 5); i++) {
        const fx = len * (0.42 + 0.15 * i);
        const fh = 26 + 24 * sin(session.time * 16 + i * 2.1);
        save(fx, groundY);
        c.globalAlpha *= 0.76;
        if (gassy && i % 2 === 1) {
          path(`M-20 0 Q-5 ${-fh * 1.15} 14 ${-fh * 0.78} Q24 ${-fh * 0.2} 16 0Z`, '#a538ff99');
        }
        path(`M-16 0 Q-4 ${-fh} 12 ${-fh * 0.72} Q22 ${-fh * 0.2} 14 0Z`, '#ff741cc4');
        path(`M-8 0 Q0 ${-fh * 0.65} 8 ${-fh * 0.42} Q10 0 6 0Z`, '#fff2a4d4');
        end();
      }
    }
    end();
  }
}

// Keep the action centered, leaving room above the wings for a dive.

export { warnings };
