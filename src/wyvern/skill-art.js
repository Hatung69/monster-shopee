import { c, save, end, halo, line, oval, path, poly, grad, along } from '../core/canvas.js';
import { PI, TAU, clamp, sin, cos, windowEase } from '../core/math.ts';
import { session, viewport } from '../game/state.js';
import { phases } from './patterns.ts';
import { blaze, bloom } from './flames.js';

// Local coordinates follow the same rig as the damage volumes.
function snap(rig, u) {
  const { lunge, active, end: release } = phases.bite;
  const { upper, lower } = rig.jaws;
  const pull = windowEase(u, 0.04, lunge, active, active + 0.07);
  if (pull > 0) {
    save();
    c.globalAlpha *= pull;
    for (let j = 0; j < 3; j++) {
      const x = upper.x + 14 + j * 14;
      const y = upper.y + 8;
      const y2 = lower.y - 5 - j * 6;
      const mid = (y + y2) * 0.5;
      if (y2 > y) {
        line(
          [x, y, x + 7 + 3 * sin(session.time * 12 + j), mid, lower.x + 6 + j * 11, y2],
          '#d1f7ffb5',
          1.4,
        );
        oval(x + 7, mid, 1.6, 3, '#fffde1');
      }
    }
    end();
  }
  if (u < lunge || u >= release) return;
  const k = clamp((u - active) / (release - active));
  const snapAlpha = windowEase(u, lunge, active, active + 0.03, release);
  save(upper.x, upper.y);
  c.globalAlpha *= snapAlpha;
  bloom(7, 4, 162, 98, 0, 0.84, true);
  // Silky feathered jaw-snap crescents + soft directional bite pressure haze on closure.
  for (const s of [-1, 1]) {
    save(0, s * (1 - k) * 6, s * (0.06 + 0.28 * k), 1.06, s);
    path(
      'M-44 4 Q-14 -92 176 -78 Q48 -62 -10 4Z',
      grad(0, 0, 166, -74, '#ff7d2688', '#ff471652', '#d61c0c00'),
    );
    path(
      'M-34 0 Q-8 -72 148 -64 Q24 -52 -12 0Z',
      grad(0, 0, 136, -62, '#ffffe6e0', '#ffb8429e', '#ff642000'),
    );
    path(
      'M-26 0 Q-4 -49 96 -56 Q0 -42 -19 0Z',
      grad(0, 0, 96, -54, '#ffffff', '#fff7c4b8', '#ffe28000'),
    );
    end();
  }
  if (u >= active) {
    const shock = clamp((u - active) / (release - active));
    save(-12 - shock * 48, 8);
    c.globalAlpha *= (1 - shock) ** 1.5;
    halo(0, 0, 56 + 64 * shock, '#ffae42', 0.48);
    oval(0, 0, 18 + 46 * shock, 36 + 70 * shock, null, '#ffe59c66', 7 * (1 - shock));
    oval(0, 0, 14 + 38 * shock, 28 + 58 * shock, null, '#fffce8b8', 2.2 * (1 - shock));
    end();
  }
  end();
}

function whip(rig, u, broken, toxic) {
  const { sweep, impact, end: release } = phases.tail;
  const tip = rig.tail.at(-1);
  const hot = windowEase(u, 0.08, sweep, impact, release);
  if (!hot) return;
  save();
  c.globalAlpha *= hot;
  const edgeColor = toxic ? '#d57bff' : broken ? '#ff9650' : '#ffca51';
  const fillTint = toxic ? '#9e2ef24a' : '#f54a173d';
  for (let j = 1; j < rig.tail.length; j++) {
    const a = rig.tail[j - 1],
      z = rig.tail[j];
    const w = z.w * 0.44;
    along(a, z, (l) => {
      if (l < 1) return;
      poly([0, -w, l, -w * 0.74, l, 0, 0, w * 0.37], fillTint);
      line([0, -w, l, -w * 0.74], edgeColor, toxic ? 2.2 : 1.7);
    });
  }
  if (toxic) {
    halo(tip.x, tip.y, 94, '#a633ff', 0.68);
    // Dripping toxic droplets telegraphing the Enraged poison tail before and during sweep.
    const drops = viewport.lowFX ? 3 : 5;
    for (let i = 0; i < drops; i++) {
      const f = (session.time * 1.9 + i * 0.23) % 1;
      const dx = tip.x + (i - 2) * 14 + sin(session.time * 7 + i * 2) * 5;
      const dy = tip.y + 8 + f * f * 58;
      const r = (3.4 - f * 1.4) * (1 - f * 0.45);
      oval(dx, dy, r * 0.85, r * 1.35, i % 2 ? '#b84bff' : '#d8ff66', '#2e0a45', 1.2);
    }
  } else {
    bloom(tip.x, tip.y, 107, 72, 0, 0.96);
  }
  if (u > sweep) {
    const r = windowEase(u, sweep, impact - 0.067, impact, release);
    save(tip.x, tip.y, 0, (broken ? 0.45 : 1) * r, 1);
    if (toxic) {
      halo(92, 22, 138, '#a433ff', 0.32);
      path(
        'M-22 4 Q64 66 402 -22 Q164 88 2 42Z',
        grad(0, 0, 396, 0, '#d88aff80', '#961eff9e', '#5206aa00'),
      );
      path(
        'M-12 6 Q58 44 352 -15 Q140 65 4 31Z',
        grad(0, 0, 346, 0, '#f7ddffe0', '#b545ffb8', '#7012cf00'),
      );
      path(
        'M-8 9 Q104 37 286 -1 Q74 53 -8 9Z',
        grad(0, 0, 280, 0, '#ffffffeb', '#f0c8ffbb', '#c266ff00'),
      );
      path(
        'M-4 20 Q84 64 238 30 Q60 72 -4 20Z',
        grad(0, 20, 236, 30, '#d8ff789e', '#9eff5258', '#60cc2000'),
      );
      if (!viewport.lowFX) {
        line([8, 22, 128, 36, 268, 12], '#e8b6ff66', 2);
        for (let i = 0; i < 6; i++) {
          const sx = 34 + i * 44;
          const sy = 22 - i * 4 + sin(i * 2.4 + session.time * 12) * 12;
          oval(sx, sy, 5.2 - i * 0.5, 2.6, i % 2 ? '#d27bff' : '#dcff70');
        }
      }
    } else {
      bloom(96, 22, 168, 72, 0, 0.36);
      path(
        'M-22 4 Q66 64 398 -20 Q158 84 2 40Z',
        grad(0, 0, 392, 0, '#ffcf7080', '#ff541294', '#b8150c00'),
      );
      path('M-13 6 Q54 45 358 -14 Q144 67 6 32Z', grad(0, 0, 346, 0, '#fff7bde0', '#ff7b1eb8', '#d9211100'));
      path(
        'M-9 9 Q100 38 285 1 Q72 55 -9 9Z',
        grad(0, 0, 282, 0, '#ffffffeb', '#fff5b8b8', '#ffad3300'),
      );
      path(
        'M-4 18 Q81 60 226 31 Q57 69 -4 18Z',
        grad(0, 18, 224, 31, '#ffb85c94', '#ff7d2c52', '#ff4d0000'),
      );
      if (!viewport.lowFX) line([10, 20, 134, 34, 274, 10], '#fff3ba66', 2);
    }
    end();
  }
  end();
}

function hornRush(b, r, u) {
  const { lock, dash, end: brake } = phases.charge;
  const tip = b.broken.head ? r.jaws.upper : r.nose.tip;
  const glow = windowEase(u, 0.02, lock, brake, brake + 0.09);
  if (!glow) return;
  save(tip.x, tip.y);
  c.globalAlpha *= glow;
  bloom(0, 0, 96, 114, 0, 0.98, true);
  if (u < dash) {
    const k = clamp(u / dash);
    // Spiraling energy strands pulling into the horn tip + sharp cross-glint before launch.
    const count = viewport.lowFX ? 5 : 10;
    for (let j = 0; j < count; j++) {
      const a = (TAU * j) / count + u * 5.2;
      const f = (j * 0.37 + session.time * 2.8) % 1;
      const dist = (1 - f) * 138;
      const x1 = cos(a) * dist,
        y1 = sin(a) * dist * 0.68;
      const x2 = cos(a + 0.25) * dist * 0.52,
        y2 = sin(a + 0.25) * dist * 0.36;
      line([x1, y1, x2, y2], j % 2 ? '#fff4b0' : '#ff9836', 2.4 * (1 - f * 0.4));
    }
    if (k > 0.55) {
      const g = (k - 0.55) / 0.45;
      path(`M${-54 * g} 0 L0 ${-7 * g} ${54 * g} 0 0 ${7 * g}Z`, '#fffce0');
      path(`M0 ${-36 * g} L${6 * g} 0 0 ${36 * g} ${-6 * g} 0Z`, '#ffe285');
    }
  } else if (u < brake) {
    // Feathered multi-layered Mach-cone enveloping the charging head and shoulders smoothly.
    bloom(64, 0, 195, 118, 0, 0.44);
    for (const s of [-1, 1]) {
      save(-14, 0, 0, 1, s);
      path(
        'M-26 0 Q18 106 364 146 Q74 88 -4 0Z',
        grad(0, 0, 344, 102, '#ff8d2e88', '#ff47124d', '#d61c0c00'),
      );
      path(
        'M-18 0 Q26 78 292 108 Q52 68 -4 0Z',
        grad(0, 0, 256, 68, '#fffad8d8', '#ffab3694', '#ff520000'),
      );
      path(
        'M-16 0 Q40 66 214 90 Q34 72 -16 0Z',
        grad(0, 0, 210, 88, '#ffffffd4', '#fff2b888', '#ffb84d00'),
      );
      end();
    }
    const rings = viewport.lowFX ? 2 : 4;
    for (let j = 0; j < rings; j++) {
      const f = (session.time * 4.6 + j / rings) % 1;
      const rx = 28 + f * 228;
      const fade = (1 - f) * sin(PI * f);
      bloom(rx, 0, 34 + 28 * f, 54 + 78 * f, -0.2, 0.34 * fade, true);
      oval(rx, 0, 6 + 20 * f, 34 + f * 82, null, '#ffe9a844', 5 * (1 - f), -0.2);
      oval(rx, 0, 5 + 17 * f, 30 + f * 76, null, '#ffffff52', 1.4 * (1 - f), -0.2);
    }
  }
  end();
}

function pressure(b, r, u) {
  const start = phases.roar.impact;
  const overdrive = !!b.finalRush;
  save(r.mouth.x, r.mouth.y);
  if (u < start) {
    const k = clamp(u / start);
    bloom(0, 0, 134, 98, 0, k, true);
    // Feathered inward pressure pull + thin wind threads converging into the throat.
    const pull = 1 - k;
    oval(0, 0, 26 + 150 * pull, 22 + 122 * pull, null, overdrive ? '#fff5b052' : '#ff98424d', 6 * k);
    oval(0, 0, 24 + 148 * pull, 20 + 120 * pull, null, '#fff8d47a', 1.8 * k);
    const needles = viewport.lowFX ? 5 : 10;
    for (let i = 0; i < needles; i++) {
      const a = (TAU * i) / needles + session.time * 2.4;
      const f = (i * 0.29 + session.time * 2.6) % 1;
      const d = (1 - f) * 165 + 18;
      line([cos(a) * d, sin(a) * d * 0.78, cos(a) * (d - 34), sin(a) * (d - 34) * 0.78], '#ffdf9a88', 1.6);
    }
  }
  const waves = viewport.lowFX ? 3 : 4;
  for (let j = 0; j < waves; j++) {
    const t = (u - start - j * 0.062) / 0.41;
    if (t <= 0 || t >= 1) continue;
    save(-115 * t, 0, 0, 0.82, 1);
    c.globalAlpha *= (1 - t) ** 1.65;
    const radius = 42 + 455 * t;
    // Layered soft feathered shockwave rings (no hard opaque borders or chunky spikes).
    oval(0, 0, radius, radius * 0.94, null, overdrive ? '#ffb82e36' : '#ff681c36', 44 * (1 - t));
    oval(0, 0, radius * 0.97, radius * 0.91, null, overdrive ? '#ffe6885c' : '#ff9d4252', 16 * (1 - t));
    oval(0, 0, radius * 0.96, radius * 0.9, null, overdrive ? '#ffffffd8' : '#fff5bfcc', 3 * (1 - t));
    const spikes = viewport.lowFX ? 6 : 12;
    for (let n = 0; n < spikes; n++) {
      const a = (n * TAU) / spikes + 0.35 * j;
      const r0 = radius * 0.9;
      const r1 = radius + (52 + 42 * (n % 2)) * t;
      const ca = cos(a),
        sa = sin(a);
      const px = -sa * 1.9 * (1 - t),
        py = ca * 1.9 * (1 - t);
      poly(
        [ca * r0 + px, sa * r0 + py, ca * r1, sa * r1, ca * r0 - px, sa * r0 - py],
        overdrive ? '#ffffff99' : '#ffefb394',
      );
    }
    end();
  }
  end();
}

export function skillArt(b, r, u) {
  save(b.x, b.y, 0, b.f, 1);
  switch (b.move) {
    case 'bite':
      snap(r, u);
      break;
    case 'charge':
      hornRush(b, r, u);
      break;
    case 'tail':
      whip(r, u, b.broken.tail, b.rage && !b.broken.tail);
      break;
    case 'roar':
      pressure(b, r, u);
      break;
    case 'wingBlast': {
      const { windup, blast, end: release } = phases.wingBlast;
      const charge = windowEase(u, 0.05, windup, blast, blast + 0.04);
      const clap = windowEase(u, blast - 0.02, blast + 0.03, release + 0.08, 0.92);
      if (charge > 0) {
        // Silky thin suction wind threads spiraling into the raised wings before the clap.
        for (const [wi, w] of r.wings.entries()) {
          save(w.wrist.x, w.wrist.y);
          c.globalAlpha *= charge;
          c.lineCap = 'round';
          const threads = viewport.lowFX ? 3 : 6;
          for (let i = 0; i < threads; i++) {
            const f = (session.time * 2.6 + i / threads + wi * 0.19) % 1;
            const a = (TAU * i) / threads + session.time * 4.2;
            const rOut = (1 - f) * 180 + 22;
            const rMid = rOut * 0.64;
            const rIn = rOut * 0.26;
            c.beginPath();
            c.moveTo(cos(a) * rOut, sin(a) * rOut * 0.72);
            c.quadraticCurveTo(
              cos(a + 0.36) * rMid,
              sin(a + 0.36) * rMid * 0.72,
              cos(a + 0.68) * rIn,
              sin(a + 0.68) * rIn * 0.72,
            );
            c.strokeStyle = i % 2 ? 'rgba(232,250,255,0.58)' : 'rgba(255,248,224,0.52)';
            c.lineWidth = (1.2 + 1.6 * (1 - f)) * sin(PI * f);
            c.stroke();
          }
          end();
        }
      }
      if (clap > 0) {
        // Delicate translucent air-shear shock arcs + curling wingtip vortices (no bulky solid crescents).
        const reach = clamp((u - blast) / (0.9 - blast));
        const ease = 1 - (1 - reach) ** 2.3;
        save(r.cx - 86 - ease * 390, r.cy + 16);
        c.globalAlpha *= clap;
        c.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const ox = -i * (88 + 46 * ease);
          const rx = 54 + ease * 78 + i * 18;
          const ry = 108 + ease * 82 + i * 24;
          const fade = 1 - i * 0.24;
          c.beginPath();
          c.ellipse(ox, 0, rx, ry, 0, PI * 0.62, PI * 1.38);
          c.strokeStyle = `rgba(218,247,255,${(0.24 * fade).toFixed(3)})`;
          c.lineWidth = (12 - i * 2.5) * (1 - reach * 0.35);
          c.stroke();

          c.beginPath();
          c.ellipse(ox - 4, 0, rx, ry * 0.94, 0, PI * 0.68, PI * 1.32);
          c.strokeStyle = `rgba(255,253,242,${(0.74 * fade).toFixed(3)})`;
          c.lineWidth = (2.4 - i * 0.4) * (1 - reach * 0.3);
          c.stroke();
        }
        // Twin curling vortex eddies peeling off upper & lower wing edges.
        if (!viewport.lowFX) {
          for (const s of [-1, 1]) {
            const vx = -22 + ease * 42;
            const vy = s * (96 + ease * 58);
            c.beginPath();
            for (let k = 0; k <= 14; k++) {
              const t = k / 14;
              const ang = t * PI * 2.2 * s;
              const rad = (28 - t * 22) * (0.7 + 0.5 * ease);
              const px = vx + cos(ang) * rad + t * 52;
              const py = vy + sin(ang) * rad * 0.72;
              if (k === 0) c.moveTo(px, py);
              else c.lineTo(px, py);
            }
            c.strokeStyle = 'rgba(240,252,255,0.52)';
            c.lineWidth = 2 * (1 - reach * 0.4);
            c.stroke();
          }
        }
        end();
      }
      break;
    }
    case 'infernalTail': {
      const { sweep, impact, end: release } = phases.infernalTail;
      const gassy = !!b.rage;
      const tip = r.tail.at(-1);
      // Progressive ignition running from tail base to tip during charge-up.
      for (let j = 1; j < r.tail.length; j++) {
        const q = r.tail[j];
        const frac = j / (r.tail.length - 1);
        const lit = windowEase(u, 0.04 + frac * 0.26, 0.14 + frac * 0.28, impact, release);
        if (!lit) continue;
        bloom(q.x, q.y, 68 + frac * 54, 54 + frac * 38, 0, 0.68 * lit, true);
        if (gassy) halo(q.x, q.y, 58 + frac * 42, '#a838ff', 0.44 * lit);
        blaze(q.x, q.y - q.w * 0.4, (0.45 + 0.55 * frac) * lit, j * 1.9, lit, 0.28, gassy);
      }
      if (u > sweep && u < release) {
        const sw = windowEase(u, sweep, impact - 0.05, impact + 0.02, release);
        save(tip.x, tip.y, 0, 1.24 * sw, 1.15);
        c.globalAlpha *= sw;
        bloom(110, 20, 210, 96, 0, 0.54);
        if (gassy) {
          halo(118, 22, 185, '#a433ff', 0.46);
          path(
            'M-26 4 Q72 74 445 -24 Q182 98 2 46Z',
            grad(0, 0, 440, 0, '#d88aff94', '#921cff88', '#5206aa00'),
          );
        }
        path(
          'M-24 4 Q70 68 430 -20 Q174 90 2 42Z',
          grad(0, 0, 425, 0, '#ffdc78b8', '#ff4d12a6', '#b8150c00'),
        );
        path(
          'M-14 6 Q60 48 375 -14 Q152 70 4 32Z',
          grad(0, 0, 370, 0, '#fff9cbe6', '#ff801ec4', '#d9211100'),
        );
        path(
          'M-9 9 Q106 38 300 0 Q78 55 -9 9Z',
          grad(0, 0, 296, 0, '#ffffffeb', '#fff5b8c0', '#ffad3300'),
        );
        end();
      }
      break;
    }
    case 'magmaEruption': {
      const { slam } = phases.magmaEruption;
      const k = windowEase(u, 0.05, slam - 0.04, slam, slam + 0.08);
      if (k > 0) {
        for (const foot of [r.legs.nearFore.foot, r.legs.farFore.foot]) {
          save(foot.x, foot.y);
          c.globalAlpha *= k;
          bloom(0, -18, 86, 78, 0, 0.9 * k, true);
          if (b.rage) halo(0, -18, 68, '#a838ff', 0.46 * k);
          blaze(0, -12, 0.72 * k, foot.x * 0.02, k, 0.15, b.rage);
          end();
        }
      }
      break;
    }
    case 'cinderNova': {
      const { chargeStart, detonate, end: release } = phases.cinderNova;
      const coreX = r.cx - 18,
        coreY = r.cy + 4;
      if (u >= chargeStart && u < detonate) {
        const k = clamp((u - chargeStart) / (detonate - chargeStart));
        save(coreX, coreY);
        halo(0, 0, 120 + 185 * k, '#ff681c', 0.44 * k);
        halo(0, 0, 82 + 120 * k, '#a838ff', 0.34 * k);
        halo(0, 0, 48 + 76 * k, '#ffffff', 0.62 * k);
        // Swirling inflow fire & violet gas arcs pulled into the superheated chest core.
        const arcs = viewport.lowFX ? 6 : 12;
        for (let i = 0; i < arcs; i++) {
          const f = (session.time * (1.8 + 1.4 * k) + i / arcs) % 1;
          const a = (TAU * i) / arcs + session.time * 2.2 + f * 1.4;
          const dist = (1 - f) * (240 + 180 * k) + 22;
          const x1 = cos(a) * dist,
            y1 = sin(a) * dist * 0.78;
          const x2 = cos(a + 0.28) * dist * 0.62,
            y2 = sin(a + 0.28) * dist * 0.48;
          line(
            [x1, y1, x2, y2],
            i % 3 === 0 ? '#e0a2ffaa' : i % 2 ? '#fff4b8cc' : '#ff7b24b8',
            (1.6 + 2.4 * k) * (1 - f * 0.4),
          );
        }
        end();
      } else if (u >= detonate && u < release) {
        const t = clamp((u - detonate) / (release - detonate));
        save(coreX, coreY);
        c.globalAlpha *= (1 - t) ** 1.3;
        bloom(0, 0, 220 + 480 * t, 220 + 420 * t, 0, 1, true);
        end();
      }
      break;
    }
    case 'fire':
    case 'fireRain': {
      const start = b.move === 'fire' ? phases.fire.active : phases.fireRain.launch;
      for (let j = 0; j < r.neck.length; j++) {
        const q = r.neck[j];
        const v = windowEase(u, start * (j / 9), (start * (j + 2)) / 9, start + 0.015, start + 0.12);
        if (!v) continue;
        bloom(q.x, q.y + 18, 98, 68, -0.2, 0.62 * v);
        if (b.rage) halo(q.x, q.y + 14, 72, '#a435ff', 0.44 * v);
        save(q.x, q.y + 12, -0.48, 0.9);
        c.globalAlpha *= v;
        path('M-8 -14 L4 -7 6 9 1 15 1 -4Z', b.rage && j % 2 ? '#e0a2ff' : '#ffda79');
        end();
      }
      break;
    }
    case 'dive':
    case 'stomp': {
      const dive = b.move === 'dive';
      const k = windowEase(
        u,
        dive ? 0.49 : 0.24,
        dive ? 0.61 : 0.42,
        phases[b.move].impact,
        phases[b.move].impact + 0.05,
      );
      if (!k) break;
      for (const [fi, foot] of [r.legs.nearFore.foot, r.legs.farFore.foot].entries()) {
        save(foot.x, foot.y);
        c.globalAlpha *= k;
        if (dive) {
          // Sleek re-entry meteor flame plumes trailing upward off the diving foreclaws.
          bloom(0, -24, 98, 88, 0, k, true);
          for (let i = 0; i < 3; i++) {
            const x = (i - 1) * 26;
            const h = (i === 1 ? 248 : 186) * k;
            const sway = sin(session.time * 18 + i * 2.1 + fi) * 14;
            save(x, -8);
            path(
              `M-15 0 Q${-18 + sway * 0.4} ${-h * 0.45} ${sway} ${-h} Q${16 + sway * 0.4} ${-h * 0.45} 14 0Z`,
              grad(0, 0, 0, -h, '#fff7b5', '#ff6d18a8', '#ff3b0800'),
            );
            path(
              `M-7 0 Q${-6 + sway * 0.3} ${-h * 0.32} ${sway * 0.5} ${-h * 0.68} Q${7 + sway * 0.3} ${-h * 0.32} 6 0Z`,
              '#fffee4cc',
            );
            end();
          }
        } else {
          // Electric golden-cyan charge on forefeet signals the paralysis stomp before impact.
          halo(0, -18, 76, '#ffd636', 0.56 * k);
          halo(0, -14, 44, '#7bf3ff', 0.34 * k);
          const bolts = viewport.lowFX ? 2 : 4;
          for (let i = 0; i < bolts; i++) {
            const a = (TAU * i) / bolts + session.time * 9 + fi * 1.4;
            const r1 = 18 + 10 * sin(session.time * 18 + i);
            const r2 = 46 + 18 * sin(session.time * 14 + i * 2.1);
            const x1 = cos(a) * r1,
              y1 = -16 + sin(a) * r1 * 0.7;
            const x2 = cos(a + 0.25) * r2,
              y2 = -16 + sin(a + 0.25) * r2 * 0.7;
            const mx = (x1 + x2) * 0.5 + sin(session.time * 24 + i * 3) * 10;
            const my = (y1 + y2) * 0.5 - 6;
            line([x1, y1, mx, my, x2, y2], '#ffb820a8', 5.2);
            line([x1, y1, mx, my, x2, y2], '#fffca8', 2);
          }
        }
        end();
      }
      break;
    }
    case 'wait':
    case 'pant': {
      const q = r.headPoint(-102, -6);
      const panting = b.move === 'pant';
      const exhale = Math.max(0, sin(session.time * (panting ? 4.2 : 2.4) - 0.7));
      const count = viewport.lowFX ? (panting ? 3 : 2) : panting ? 7 : 5;
      for (let i = 0; i < count; i++) {
        const t = (session.time * (panting ? 1.45 : 1.12) + i * (1 / count)) % 1;
        save(
          q.x - (panting ? 96 : 75) * t,
          q.y + (panting ? 14 * t - 42 * t * t : -36 * t * t) + 7 * sin(i * 2 + t * 4),
        );
        c.globalAlpha *= (panting ? 0.45 + 0.55 * exhale : exhale) * sin(PI * t) * (panting ? 0.48 : 0.31);
        if (panting) {
          // Heavy ash-grey smoke puffs signal exhaustion instead of hot embers.
          oval(0, 0, 12 + 24 * t, 9 + 17 * t, i % 2 ? '#7f7c86' : '#585461');
          oval(-3, -2, 6 + 10 * t, 4 + 7 * t, '#d2d7e082');
        } else {
          bloom(0, 0, 16 + 42 * t, 14 + 33 * t, 0, 0.98, true);
          oval(0, 0, 6 + 12 * t, 4 + 6 * t, '#ffe3c367');
        }
        end();
      }
      if (panting) {
        // Hanging exhausted drool drops from the sagging jaw.
        const mouth = r.headPoint(-88, 18);
        for (let i = 0; i < (viewport.lowFX ? 2 : 3); i++) {
          const d = (session.time * (1.25 + i * 0.2) + i * 0.37) % 1;
          const dx = mouth.x + i * 16;
          const dy = mouth.y + d * d * 72;
          save(dx, dy);
          c.globalAlpha *= (1 - d) * 0.72;
          oval(0, 0, 2.4 - d * 0.8, 4.2 + d * 2.2, '#e3f3ff', '#6a8298', 1);
          end();
        }
      }
      break;
    }
  }
  end();
}

// Impact events outlive the attack pose, including a staggered caster.
export function groundImpact(v, t) {
  const rain = v.move === 'fireRain',
    dive = v.move === 'dive',
    gassy = rain && !!(v.rage ?? session.boss?.rage);
  const size = v.size;
  const rise = 1 - (1 - t) ** 4;
  const alpha = 1 - t;
  bloom(0, -14, size * (rain ? 1.85 : 1.4), rain ? 195 : 99, 0, alpha * (rain ? 1.15 : 1));
  if (gassy) halo(0, -34, size * 1.65, '#a433ff', 0.56 * alpha);
  if (rain) {
    // Expanding fiery fireball dome + glowing core flash for the enlarged Fire Rain blast.
    const domeR = size * (0.42 + 0.72 * rise);
    const domeH = size * (0.48 + 0.58 * rise);
    save(0, 0);
    c.globalAlpha *= alpha * 0.88;
    path(
      `M${-domeR} 0 Q${-domeR * 0.85} ${-domeH} 0 ${-domeH * 1.12} Q${domeR * 0.85} ${-domeH} ${domeR} 0Z`,
      grad(0, 0, 0, -domeH * 1.12, '#fff9c4cc', '#ff6e1ab0', '#d11e1200'),
    );
    if (gassy) {
      path(
        `M${-domeR * 1.18} 0 Q${-domeR * 0.95} ${-domeH * 1.16} 0 ${-domeH * 1.32} Q${domeR * 0.95} ${-domeH * 1.16} ${domeR * 1.18} 0Z`,
        grad(0, 0, 0, -domeH * 1.32, '#c86bff88', '#8a1ee85c', '#4a088a00'),
      );
      const puffs = viewport.lowFX ? 3 : 6;
      for (let i = 0; i < puffs; i++) {
        const px = (i - (puffs - 1) * 0.5) * (size * 0.36) * (0.6 + 0.55 * rise);
        const py = -22 - rise * (85 + (i % 2) * 38);
        halo(px, py, 34 + 36 * rise, i % 2 ? '#b84dff' : '#7e1ad6', 0.52 * alpha);
      }
    }
    bloom(0, -28 * rise, size * 0.95, domeH * 0.85, 0, alpha * 0.95, true);
    end();
  }
  oval(0, 0, size * rise, 26 * rise, '#47162175', gassy ? '#c86bff' : rain ? '#ff7a1f' : '#ffd388', 4 * alpha);
  const n = viewport.lowFX ? 7 : 13;
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n + 0.23;
    const x = cos(a) * size * rise,
      y = sin(a) * 27 * rise;
    const z = sin(i * 43.1);
    const crack = [0, 0, x * 0.36, y * 0.29 + 6 * z, x * 0.61 - 13 * z, y * 0.65 - 4, x, y];
    line(crack, '#291622', 6);
    line(crack, gassy ? '#d480ff' : rain ? '#ff991f' : '#ffe89c', 2.2 * alpha);
    if (t > 0.84) continue;
    const h = (dive ? 171 : rain ? 142 : 83) * (0.63 + 0.32 * z);
    const flight = t / 0.84;
    save(
      x * (0.44 + flight * 0.76),
      y * 0.43 - h * 4 * flight * (1 - flight),
      z + flight * 4,
      0.48 + 0.27 * z + (dive ? 0.43 : rain ? 0.28 : 0.16),
    );
    path('M-16 -3L-7 -14 9 -12 16 1 5 14 -13 8Z', rain ? '#8e281c' : '#483139', '#271724', 2);
    path('M-16 -3L-7 -14 9 -12 3 -4 -8 1Z', rain ? '#ffb330' : '#bd8b65');
    path('M-14 2L2 5 12 1 5 12Z', '#241722');
    end();
  }
  if (!rain) {
    for (const side of [-1, 1]) {
      save(0, 0, 0, side, 1);
      if (dive) {
        // Feathered twin downwash shock plumes sweeping smoothly along the arena floor.
        save(0, 0, 0, 0.56 + rise * 0.96, 0.64 + alpha);
        c.globalAlpha *= alpha;
        path(
          'M0 0Q113 -3 164 -41L148 -16 Q231 -25 296 -104 Q252 -14 126 6Z',
          grad(63, 0, 276, -86, '#ff8e28cc', '#ffefac99', '#fff8dc00'),
        );
        path(
          'M42 3 Q220 -15 268 -72 Q225 -9 42 3Z',
          grad(42, 0, 268, -72, '#fffbd0d8', '#ffe49499', '#fff4cc00'),
        );
        path(
          'M24 2 Q96 -28 158 -68 Q128 -16 54 4Z',
          grad(24, 0, 158, -68, '#ff5c197a', '#ffc65c44', '#fff4cc00'),
        );
        end();
      } else {
        // Forked golden-cyan paralysis lightning erupting from the cracked ground fissures.
        for (let i = 0; i < 3; i++) {
          const x = (52 + i * 62) * rise;
          const h = (52 + 16 * sin(i * 14 + 1)) * alpha;
          const mx = x + 12,
            my = -h * 0.5;
          const bolt = [x, 0, mx, my, x + 4, -h * 0.44, x + 24, -h];
          line(bolt, '#ffbb1878', 9.5);
          line(bolt, i === 1 ? '#a8f6ff' : '#fffdd0', 2.2);
          if (!viewport.lowFX) {
            const branch = [mx, my, mx + 18, my - h * 0.24, mx + 26, my - h * 0.16];
            line(branch, '#7ef0ff88', 3.6);
            line(branch, '#ffffffcc', 1.2);
          }
          bloom(x, -h * 0.36, 52, 68, 0, alpha, true);
        }
      }
      end();
    }
  }
  if (rain)
    for (let i = -1; i <= 1; i++)
      blaze(i * 48, -2, (i ? 1.02 : 1.86) * alpha, i + 4, alpha, 0.08 + i * 0.46, gassy);
  for (const side of [-1, 1]) {
    save(side * size * rise, 0, 0, side, 1);
    c.globalAlpha *= alpha;
    path(
      'M-132 -2 Q-50 -7 36 -52 L9 -19 82 -37 Q16 1 -43 5Z',
      grad(0, 2, 0, -49, gassy ? '#e6b8ffbb' : '#fff6d2cc', gassy ? '#9e2eff44' : '#ffcc8844', '#ffb96c00'),
    );
    end();
  }
}
