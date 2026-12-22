import { dualBlades } from '../content/weapons.ts';
import { c, end, grad, halo, layer, line, oval, path, poly, save } from '../core/canvas.js';
import { PI, TAU, clamp, cos, mix, seeded, sin, smooth } from '../core/math.ts';
import { session, viewport } from '../game/state.js';

let phantomSprite;

// Cached spectral Oni / Demon phantom bust rising behind the Hunter on Demon Dance.
// Soft translucent shadow-violet body with sweeping curved horns, ghostly rim aura,
// wild flame-mane and snarling fangs, tapering cleanly into phantom wisps below.
function demonPhantomSprite() {
  phantomSprite ??= layer(
    300,
    300,
    () => {
      c.translate(150, 168);

      // Soft ghostly shadow-crimson backdrop fog so the phantom silhouette reads clearly on any sky.
      const fog = c.createRadialGradient(0, -18, 12, 0, -10, 126);
      fog.addColorStop(0, '#36052c92');
      fog.addColorStop(0.48, '#7a0a4a52');
      fog.addColorStop(0.78, '#b8105c22');
      fog.addColorStop(1, '#26032200');
      c.fillStyle = fog;
      c.beginPath();
      c.arc(0, -10, 126, 0, TAU);
      c.fill();

      // Broad ghostly demon torso, hunched shoulders, and ragged spectral mist tendrils below.
      path(
        'M-98 78Q-92 18 -64 -16Q-36 -38 0 -40Q36 -38 64 -16Q92 18 98 78L76 54 64 96 42 58 24 106 0 64 -24 106 -42 58 -64 96 -76 54Z',
        grad(0, -40, 0, 108, '#200428d8', '#6e0d4cb4', '#c2186666', '#4a063800'),
        '#ff3e9062',
        2.2,
      );

      // Spectral clawed phantom arms/energy wisps flaring subtly outward from both flanks.
      for (const side of [-1, 1]) {
        save(0, 0, 0, side, 1);
        path(
          'M58 -6Q94 4 114 38L96 34 108 58 84 44 92 70 68 42Q60 18 46 6Z',
          grad(48, 0, 114, 58, '#4e083ca8', '#b8166472', '#ff3b8e00'),
          '#ff52a854',
          1.5,
        );
        end();
      }

      // Wild upward-sweeping spectral demon mane / ghostly hair flames behind the skull.
      path(
        'M-58 -24L-92 -66 -54 -56 -78 -104 -36 -74 -44 -124 -12 -84 0 -134 12 -84 44 -124 36 -74 78 -104 54 -56 92 -66 58 -24Z',
        grad(0, -134, 0, -20, '#ff3a8e14', '#9e126894', '#2a0532cc'),
        '#ff52a866',
        1.6,
      );

      // Massive twin sweeping Oni / Demon horns curving fiercely outward and upward.
      for (const side of [-1, 1]) {
        save(0, 0, 0, side, 1);
        path(
          'M24 -64Q64 -84 82 -142Q54 -116 42 -100Q56 -110 66 -124Q42 -78 14 -50Z',
          grad(14, -50, 82, -142, '#2d0636dc', '#9c145ec4', '#ff64b8a8'),
          '#ff8cd088',
          1.8,
        );
        // Subtle horn ridge highlights.
        path('M28 -62Q52 -82 72 -128Q50 -92 22 -58Z', '#ffd6f258');
        // Secondary smaller lower demon temple spike.
        path(
          'M38 -42Q68 -48 86 -74Q62 -56 36 -30Z',
          grad(36, -30, 86, -74, '#42083ac4', '#c91c6e88'),
          '#ff6db866',
          1.2,
        );
        end();
      }

      // Sculpted hollow-ghost Oni visage / horned brow & gaunt cheekbones.
      path(
        'M0 -84Q36 -82 48 -50Q54 -18 36 12L18 34 0 42 -18 34 -36 12Q-54 -18 -48 -50Q-36 -82 0 -84Z',
        grad(0, -84, 0, 42, '#12021ef0', '#400634dc', '#88105494', '#30042820'),
        '#ff54b0a8',
        2.6,
      );
      // Furrowed shadow brow ridge & hollow cheekbone contour.
      path('M-40 -48L-10 -34 0 -42 10 -34 40 -48 26 -24 0 -30 -26 -24Z', '#090010e0');
      path('M-34 -12Q-18 -2 -14 14L-32 4Z M34 -12Q18 -2 14 14L32 4Z', '#100118c4');

      // Menacing snarling spectral Oni mouth & glowing phantom fangs.
      path('M-28 10Q0 28 28 10Q18 34 0 36Q-18 34 -28 10Z', '#090012e2', '#ff4c9c92', 1.6);
      for (const side of [-1, 1]) {
        save(0, 0, 0, side, 1);
        // Curved outer tusk & inner fangs.
        path('M18 14L24 28 12 20Z', '#fff0fae4');
        path('M8 19L11 30 4 21Z', '#ffd2eec8');
        path('M14 29L18 19 9 27Z', '#ffa8d8b2');
        end();
      }

      // Glowing spectral rim ribs/collar lines across the upper chest.
      path('M-48 16Q-18 38 0 46Q18 38 48 16', null, '#ff4ea254', 2);
      path('M-64 38Q-24 54 0 60Q24 54 64 38', null, '#c842ff42', 1.7);
    },
    2,
  );
  return phantomSprite;
}

// Ghostly expanding Oni / Demon phantom rising behind the Hunter when Demon Dance begins,
// starting small, looming large in spectral form, then dissolving cleanly into mist.
function drawDemonPhantom(h, q) {
  const u = clamp(h.at / Math.max(h.duration || 1, 1e-4));
  const span = 0.7;
  if (u <= 0.002 || u >= span) return;
  const p = u / span;
  const low = viewport.lowFX;
  const sprite = demonPhantomSprite();

  // Start small behind Hunter's shoulders, smoothly loom up tall & clear above the slash storm, then vanish.
  const grow = 1 - (1 - p) ** 1.65;
  const scale = mix(0.34, 1.92, grow);
  const fadeIn = smooth(p / 0.14);
  const fadeOut = 1 - smooth((p - 0.56) / 0.44);
  const alpha = fadeIn * fadeOut;
  if (alpha <= 0.01) return;

  const lift = -46 - 96 * p ** 0.85 - 28 * Math.max(0, p - 0.55);
  const sway = sin(session.time * 9) * (3 + 7 * p);
  const stretchY = 1 + 0.16 * smooth((p - 0.52) / 0.48);
  const cx = q.hip - 16 * (1 - 0.25 * p) + sway;
  const cy = q.waist + q.rise + lift;

  save(cx, cy);
  // Subtle eerie phantom shimmer & dark crimson-violet aura backing.
  if (!low) {
    save(0, 0, 0, scale * 1.12, scale * 1.12 * stretchY);
    c.globalAlpha *= alpha * 0.42;
    halo(0, -14, 118, '#a6125c', 0.65);
    end();
  }

  // Main translucent phantom Oni silhouette.
  save(0, 0, 0, scale, scale * stretchY);
  c.globalAlpha *= alpha * 0.82;
  c.drawImage(sprite, -150, -168, 300, 300);

  // Piercing glowing demonic eyes + trailing eye-flame wisps.
  c.globalCompositeOperation = 'lighter';
  const eyePulse = 0.78 + 0.22 * sin(session.time * 28);
  for (const side of [-1, 1]) {
    save(0, 0, 0, side, 1);
    c.globalAlpha = alpha * 0.94 * eyePulse;
    path('M11 -26L34 -37 26 -21 12 -19Z', '#ff2b6a');
    path('M14 -25L30 -33 24 -22 15 -21Z', '#fff08a');
    halo(22, -26, 20, '#ff2666', 0.74 * alpha);
    if (!low) {
      const flick = sin(session.time * 24 + side * 2) * 5;
      poly([28, -32, 54, -46 + flick, 78, -58 + flick * 1.6, 46, -34], '#ff3b8888');
      poly([26, -31, 44, -40 + flick * 0.6, 58, -46 + flick, 38, -31], '#ffe985b4');
    }
    end();
  }
  end();

  // Translucent spectral double-image ghost echo expanding slightly ahead of the main body.
  if (!low) {
    const echoScale = scale * (1.06 + 0.05 * sin(session.time * 18));
    save(sin(session.time * 15) * 4, -6 * p, 0, echoScale, echoScale * stretchY);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha *= alpha * 0.34;
    c.drawImage(sprite, -150, -168, 300, 300);
    end();

    // Dissolving ghostly mist wisps drifting upward as the demon fades out.
    const mistPower = smooth((p - 0.32) / 0.32) * (1 - smooth((p - 0.78) / 0.22));
    if (mistPower > 0.02) {
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) {
        const seed = i * 2.13;
        const t = (p * 1.5 + i * 0.17) % 1;
        const wx = sin(seed * 3.1 + t * 4) * 76 * scale * 0.65;
        const wy = (36 - 148 * t) * scale * 0.65;
        const wr = (14 + (i % 4) * 5) * scale * 0.45 * (1 - t * 0.55);
        c.globalAlpha = mistPower * sin(PI * t) * 0.42;
        oval(wx, wy, wr * 0.65, wr * 1.65, i % 2 ? '#c438ff' : '#ff3282');
      }
    }
  }
  end();
}

// Sculpted beta-curve crescent arc shared across Dual Blades combos, spine shred and Demon Dance.
function roseArc({
  radius,
  width,
  start,
  sweep,
  drift,
  fade,
  palette,
  yScale = 1,
  rotation = 0,
  flipY = 1,
  heavy = false,
}) {
  if (fade <= 0.005) return;
  const driftEase = 1 - (1 - clamp(drift)) ** 2;
  const head = start + sweep * (0.45 + 0.55 * smooth(clamp(drift * 4.2 + 0.35)));
  const tail = mix(start, head - Math.sign(sweep) * 0.25, clamp(0.68 * driftEase ** 1.15, 0, 0.9));
  if (Math.abs(head - tail) < 0.06) return;

  const steps = viewport.lowFX ? 16 : 30;
  const profile = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = mix(tail, head, t);
    const arcSin = sin(t * PI);
    const beta = 2.71 * t ** 1.05 * (1 - t) ** 0.52;
    const flare = (heavy ? 18 : 10) * arcSin ** 0.72 + (heavy ? 16 : 9) * driftEase * t ** 0.6;
    const wave = 1 + (heavy ? 0.06 : 0.035) * sin(t * 10 - drift * 9) * arcSin;
    profile.push({
      x: cos(a),
      y: sin(a),
      lip: radius + flare,
      thickness: width * (1 - 0.34 * driftEase) * beta * wave,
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
    edge(-0.12),
    edge(1.18),
    grad(gx0, gy0, gx1, gy1, palette.shadow + '00', palette.shadow + '88', palette.rim + '70'),
    heavy ? 0.56 : 0.42,
  );
  band(
    rim,
    edge(0.92),
    grad(
      gx0,
      gy0,
      gx1,
      gy1,
      palette.rim + '00',
      palette.rim + 'c4',
      palette.mid + 'ee',
      palette.core + 'ea',
    ),
    heavy ? 0.88 : 0.78,
  );

  c.globalCompositeOperation = 'lighter';
  band(
    edge(-0.18),
    edge(0.54),
    grad(gx0, gy0, gx1, gy1, palette.rim + '00', palette.mid + '70', palette.core + '64'),
    heavy ? 0.44 : 0.34,
  );
  band(
    rim,
    edge(0.16),
    grad(gx0, gy0, gx1, gy1, palette.mid + '00', palette.mid + 'c0', palette.core, palette.core),
    heavy ? 0.96 : 0.9,
  );

  if (!viewport.lowFX) {
    c.globalAlpha = opacity * fade * (heavy ? 0.74 : 0.58);
    line(rim.slice(4, -2), palette.core, (heavy ? 2.2 : 1.55) * (1 - 0.32 * driftEase));
    const streak = edge(0.42).slice(8, -6);
    if (streak.length >= 4) {
      c.globalAlpha = opacity * fade * 0.46;
      line(streak, palette.mid, (heavy ? 1.8 : 1.3) * (1 - 0.35 * driftEase));
    }
  }
  end();
}

function rosePetals(age, life, count, reach, palette, seed) {
  if (viewport.lowFX || age < 0 || age >= life) return;
  const u = age / life;
  const fade = 1 - smooth(u);
  const r = seeded(seed);
  const opacity = c.globalAlpha;
  for (let i = 0; i < count; i++) {
    const a = r(0, TAU) + u * r(-1.1, 1.1);
    const dist = reach * (0.2 + 0.8 * (1 - (1 - u) ** 1.8)) * r(0.55, 1.25);
    const x = cos(a) * dist;
    const y = sin(a) * dist * r(0.55, 1) - u * r(8, 36);
    const len = r(5, 12) * (1 - 0.42 * u);
    const w = r(1.8, 4.2) * (1 - 0.35 * u);
    save(x, y, a + u * r(-3.5, 3.5));
    c.globalAlpha = opacity * fade * r(0.55, 0.95);
    poly(
      [-len, 0, -len * 0.15, -w, len * 0.8, 0, -len * 0.15, w],
      i % 4 === 0 ? palette.spark : i % 3 === 0 ? palette.core : palette.mid,
    );
    end();
  }
}

function crossBeam(age, life, length, width, angle, palette) {
  if (age < 0 || age >= life) return;
  const u = age / life;
  const fade = 1 - smooth(u);
  const span = length * mix(0.42, 1.06, smooth(u * 4.5));
  const w = width * (0.14 + 0.86 * fade);
  save(0, 0, angle);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = fade * 0.56;
  poly(
    [-span * 1.04, 0, -span * 0.18, -w * 1.35, span * 1.04, 0, -span * 0.18, w * 1.35],
    palette.shadow,
  );
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = fade * 0.9;
  poly(
    [-span, 0, -span * 0.15, -w, span, 0, -span * 0.15, w],
    grad(-span, 0, span, 0, palette.rim + '00', palette.mid, palette.rim + '00'),
  );
  c.globalAlpha = fade;
  poly([-span * 0.92, 0, 0, -w * 0.28, span * 0.92, 0, 0, w * 0.28], palette.core);
  end();
}

function prismAt(index) {
  const list = dualBlades.prism;
  return list[((index % list.length) + list.length) % list.length];
}

function outwardRay(age, life, angle, innerR, outerR, width, palette) {
  if (age < 0 || age >= life) return;
  const u = age / life;
  const fade = 1 - smooth(u);
  const travel = 1 - (1 - u) ** 2.1;
  const r0 = innerR + travel * 28;
  const r1 = mix(innerR + 22, outerR, smooth(u * 2.8)) + travel * 46;
  const midR = mix(r0, r1, 0.58);
  const w = width * (0.2 + 0.8 * fade);
  save(0, 0, angle);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = fade * 0.45;
  poly([r0 - 8, 0, midR, -w * 1.4, r1 + 10, 0, midR, w * 1.4], palette.shadow);
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = fade * 0.9;
  poly(
    [r0, 0, midR, -w, r1, 0, midR, w],
    grad(r0, 0, r1, 0, palette.rim + '00', palette.mid, palette.core),
  );
  c.globalAlpha = fade;
  poly([r0 + 6, 0, midR, -w * 0.3, r1 - 2, 0, midR, w * 0.3], palette.core);
  end();
}

function drawDualBladesEffect(v) {
  const age = v.max - v.life;
  const u = clamp(age / Math.max(v.max, 1e-4));
  const fade = 1 - smooth(u);
  const palette = v.demon ? dualBlades.palette.demon : dualBlades.palette.normal;
  const low = viewport.lowFX;
  c.scale(v.dir, 1);

  if (v.move === 'slash') {
    const combo = v.combo || 1;
    const hit = v.hit || 0;
    if (combo === 1) {
      // Combo 1 — Low Fang Dash: crisp downward diagonal then low horizontal ankle-skim wave.
      if (hit === 0) {
        roseArc({
          radius: 108,
          width: 34,
          start: -1.78,
          sweep: 2.38,
          drift: u,
          fade,
          palette,
          rotation: 0.16,
        });
      } else {
        save(14, 18);
        roseArc({
          radius: 136,
          width: 32,
          start: -2.25,
          sweep: 3.15,
          drift: u,
          fade,
          palette: prismAt(1),
          yScale: 0.28,
          rotation: -0.05,
        });
        if (!low) crossBeam(age, v.max * 0.8, 128, 10, -0.04, palette);
        end();
      }
      rosePetals(age, v.max, 5, 86, palette, 101 + hit * 17);
    } else if (combo === 2) {
      // Combo 2 — Skyward Double Uppercut: tall vertical soaring rose & violet-gold arcs.
      const pal2 = hit === 0 ? palette : prismAt(3);
      save(hit === 0 ? 6 : 16, hit === 0 ? 4 : -14);
      roseArc({
        radius: hit === 0 ? 124 : 146,
        width: hit === 0 ? 38 : 44,
        start: 1.52,
        sweep: -3.05,
        drift: u,
        fade,
        palette: pal2,
        rotation: hit === 0 ? -0.22 : -0.34,
        heavy: hit === 1,
      });
      if (hit === 1) {
        outwardRay(age, v.max * 0.85, -PI * 0.44, 18, 178, 14, prismAt(1));
        if (!low) halo(18, -72, 46 * fade, pal2.mid, 0.65 * fade);
      }
      end();
      rosePetals(age, v.max, 7, 118, pal2, 211 + hit * 23);
    } else if (combo === 3) {
      // Combo 3 — Cyclone Rotor Spin: wide flat 360-degree horizontal magenta + cyan tornado rings.
      const spinPhase = hit * 1.15;
      const cyan = prismAt(2);
      roseArc({
        radius: 148 + hit * 8,
        width: 36,
        start: -2.6 + spinPhase,
        sweep: 3.85,
        drift: u,
        fade,
        palette,
        yScale: 0.26,
        rotation: -0.05 + (hit % 2 ? 0.09 : -0.04),
      });
      roseArc({
        radius: 132 + hit * 6,
        width: 26,
        start: 0.55 + spinPhase,
        sweep: 3.55,
        drift: u,
        fade: fade * 0.84,
        palette: cyan,
        yScale: 0.24,
        rotation: 0.04,
      });
      if (!low) {
        outwardRay(age, v.max * 0.72, hit % 2 ? 0.06 : PI - 0.06, 52, 168, 9, cyan);
      }
      rosePetals(age, v.max, 6, 146, hit % 2 ? cyan : palette, 307 + hit * 29);
    } else {
      // Combo 4 — Aerial Flip -> Giant Crimson-Gold X-Slam Finisher.
      if (v.heavy) {
        const gold = prismAt(1);
        const crimson = dualBlades.palette.demon;
        roseArc({
          radius: 150,
          width: 52,
          start: -2.02,
          sweep: 2.98,
          drift: u,
          fade,
          palette: crimson,
          rotation: 0.16,
          heavy: true,
        });
        roseArc({
          radius: 146,
          width: 48,
          start: 1.82,
          sweep: -2.98,
          drift: u,
          fade,
          palette: gold,
          rotation: -0.16,
          heavy: true,
        });
        save(58, -4);
        crossBeam(age, v.max * 0.86, 168, 19, -0.56, crimson);
        crossBeam(age, v.max * 0.86, 168, 18, 0.56, gold);
        c.globalCompositeOperation = 'lighter';
        const shock = mix(24, 158, 1 - (1 - u) ** 2.3);
        c.globalAlpha = fade * 0.76;
        oval(0, 56, shock, shock * 0.22, null, crimson.mid, 5 * fade + 1.2);
        oval(0, 56, shock * 0.82, shock * 0.16, null, gold.core, 2.4 * fade + 0.8);
        if (!low) halo(0, 0, 74 * fade, crimson.mid, 0.78 * fade);
        end();
        rosePetals(age, v.max, 12, 160, crimson, 419);
      } else {
        // Mid-somersault tight circular flip trails.
        roseArc({
          radius: 96,
          width: 30,
          start: hit === 0 ? -2.4 : 0.65,
          sweep: 3.15,
          drift: u,
          fade,
          palette: hit === 0 ? palette : prismAt(1),
          rotation: hit === 0 ? -0.15 : 0.2,
        });
        rosePetals(age, v.max, 5, 92, palette, 401 + hit * 13);
      }
    }
    return;
  }

  if (v.move === 'counter') {
    c.globalCompositeOperation = 'lighter';
    const ringR = mix(24, 148, 1 - (1 - u) ** 2.6);
    c.globalAlpha = fade * 0.85;
    oval(0, 0, ringR, ringR * 0.72, null, palette.mid, 6 * fade + 1.5);
    oval(0, 0, ringR * 0.82, ringR * 0.56, null, palette.core, 2.6 * fade + 0.8);
    crossBeam(age, v.max * 0.85, 168, 22, -0.62, palette);
    crossBeam(age, v.max * 0.85, 168, 22, 0.62, dualBlades.palette.normal);
    halo(0, 0, 92 * fade, palette.mid, 0.78 * fade);
    halo(0, 0, 38 * fade, palette.core, 0.88 * fade);
    rosePetals(age, v.max, 12, 150, palette, 521);
    return;
  }

  if (v.move === 'spinCut') {
    const heavy = !!v.heavy;
    const tilt = ((v.index || 0) % 2 ? 1 : -1) * 0.44 + sin((v.index || 0) * 1.9) * 0.25;
    roseArc({
      radius: heavy ? 132 : 84,
      width: heavy ? 46 : 30,
      start: -2.25,
      sweep: 3.35,
      drift: u,
      fade,
      palette,
      rotation: tilt,
      heavy,
    });
    crossBeam(age, v.max * 0.88, heavy ? 176 : 108, heavy ? 19 : 11, tilt - 0.55, palette);
    crossBeam(
      age,
      v.max * 0.88,
      heavy ? 168 : 96,
      heavy ? 16 : 9,
      tilt + 0.55,
      dualBlades.palette.normal,
    );
    c.globalCompositeOperation = 'lighter';
    if (!low) halo(0, 0, (heavy ? 76 : 44) * fade, palette.mid, 0.68 * fade);
    rosePetals(age, v.max, heavy ? 14 : 6, heavy ? 156 : 92, palette, 613 + (v.index || 0) * 31);
    return;
  }

  if (v.move === 'demonStart') {
    c.globalCompositeOperation = 'lighter';
    const r1 = mix(24, 198, 1 - (1 - u) ** 2.5);
    c.globalAlpha = fade * 0.88;
    oval(0, -4, r1, r1 * 0.22, null, prismAt(0).mid, 7 * fade + 1.5);
    oval(0, -6, r1 * 0.86, r1 * 0.18, null, prismAt(2).mid, 4 * fade + 1);
    save(0, -58);
    oval(0, 0, r1 * 0.72, r1 * 0.72, null, prismAt(3).mid, 4.5 * fade + 1);
    halo(0, 0, 118 * fade, prismAt(0).mid, 0.68 * fade);
    halo(0, 0, 68 * fade, prismAt(2).mid, 0.54 * fade);
    halo(0, 0, 42 * fade, '#ffffff', 0.8 * fade);
    const rays = low ? 4 : 6;
    for (let i = 0; i < rays; i++) {
      outwardRay(age, v.max * 0.82, (i / rays) * TAU + 0.24, 24, 168, 11, prismAt(i));
    }
    rosePetals(age, v.max, 14, 172, prismAt(1), 733);
    end();
    return;
  }

  if (v.move === 'flurry') {
    // Large, wild, non-fixed multi-directional prismatic slashes radiating chaotically around Hunter.
    const idx = v.index || 0;
    const rng = seeded(v.seed ?? 809 + idx * 97);
    const colorOffset = Math.floor(rng(0, 6));
    const palA = prismAt(idx + colorOffset);
    const palB = prismAt(idx + colorOffset + 2);
    const palC = prismAt(idx + colorOffset + 4);
    const rotA = rng(0, TAU);
    const rotB = rotA + rng(1.3, 4.9);
    const yScaleA = rng(0.32, 0.92);
    const yScaleB = rng(0.36, 0.9);
    const dirA = rng(-1, 1) >= 0 ? 1 : -1;
    const dirB = rng(-1, 1) >= 0 ? 1 : -1;
    const radA = rng(152, 214);
    const radB = rng(134, 192);
    const ox = rng(-34, 34);
    const oy = rng(-30, 22);

    save(ox, oy);
    roseArc({
      radius: radA,
      width: rng(44, 62),
      start: rng(-PI, PI),
      sweep: dirA * rng(2.65, 3.95),
      drift: u,
      fade,
      palette: palA,
      yScale: yScaleA,
      rotation: rotA,
      flipY: dirA,
      heavy: true,
    });
    roseArc({
      radius: radB,
      width: rng(34, 50),
      start: rng(-PI, PI),
      sweep: dirB * rng(2.45, 3.65),
      drift: u,
      fade: fade * 0.9,
      palette: palB,
      yScale: yScaleB,
      rotation: rotB,
      flipY: dirB,
      heavy: idx % 2 === 0,
    });

    // Large crisscrossing directional slash beams shooting out at erratic non-fixed angles.
    const beamAngle = rng(0, TAU);
    crossBeam(age, v.max * 0.88, rng(195, 268), rng(15, 22), beamAngle, palA);
    outwardRay(age, v.max * 0.92, rng(0, TAU), radA * 0.42, radA + rng(76, 128), rng(13, 19), palA);
    outwardRay(age, v.max * 0.92, rng(0, TAU), radB * 0.42, radB + rng(68, 118), rng(11, 16), palB);
    if (!low) {
      outwardRay(age, v.max * 0.84, rng(0, TAU), radA * 0.35, radA + rng(56, 108), rng(9, 14), palC);
      rosePetals(age, v.max, 7, radA + 62, palA, (v.seed || 809) + idx * 19);
    }
    end();
    return;
  }

  if (v.move === 'xFinisher') {
    // Grand multi-directional Prismatic Nova Finisher with giant erratic slashes bursting outward.
    const rng = seeded(v.seed ?? 941);
    const rose = prismAt(0);
    const gold = prismAt(1);
    const cyan = prismAt(2);
    const violet = prismAt(3);
    roseArc({
      radius: 214,
      width: 68,
      start: -2.45 + rng(-0.5, 0.5),
      sweep: 3.95,
      drift: u,
      fade,
      palette: rose,
      yScale: rng(0.62, 0.88),
      rotation: rng(-0.45, 0.45),
      heavy: true,
    });
    roseArc({
      radius: 202,
      width: 62,
      start: 0.7 + rng(-0.5, 0.5),
      sweep: -3.85,
      drift: u,
      fade,
      palette: cyan,
      yScale: rng(0.54, 0.84),
      rotation: rng(-0.55, 0.55),
      heavy: true,
    });
    if (!low) {
      roseArc({
        radius: 186,
        width: 52,
        start: rng(-PI, PI),
        sweep: 3.55,
        drift: u,
        fade: fade * 0.88,
        palette: gold,
        yScale: 0.38,
        rotation: rng(-0.35, 0.35),
        heavy: true,
      });
    }
    const tilt = rng(-0.22, 0.22);
    crossBeam(age, v.max * 0.92, 294, 30, -0.56 + tilt, rose);
    crossBeam(age, v.max * 0.92, 294, 28, 0.56 + tilt, gold);
    if (!low) crossBeam(age, v.max * 0.86, 256, 22, rng(-0.3, 0.3), cyan);
    const rays = low ? 7 : 12;
    for (let i = 0; i < rays; i++) {
      const angle = (i / rays) * TAU + rng(-0.28, 0.28);
      outwardRay(age, v.max * 0.94, angle, 42, rng(265, 355), rng(12, 20), prismAt(i));
    }
    c.globalCompositeOperation = 'lighter';
    const shock = mix(42, 278, 1 - (1 - u) ** 2.3);
    c.globalAlpha = fade * 0.85;
    oval(0, 0, shock, shock * 0.76, null, violet.mid, 6.5 * fade + 1.5);
    oval(0, 56, shock * 1.18, shock * 0.22, null, gold.mid, 6 * fade + 1.2);
    halo(0, 0, 154 * fade, rose.mid, 0.78 * fade);
    halo(0, 0, 86 * fade, cyan.mid, 0.64 * fade);
    halo(0, 0, 54 * fade, '#ffffff', 0.94 * fade);
    rosePetals(age, v.max, 22, 272, gold, (v.seed || 941) + 7);
    return;
  }

  if (v.move === 'plungeAir') {
    // Spiral Crimson Drill Dive: double-helix downward tornado ribbons & spinning buzzsaw rings.
    const travel = 1 - (1 - u) ** 2.1;
    const dropY = 64 * travel;
    const altPal = prismAt(v.demon ? 1 : 3);
    save(0, dropY);
    const rings = low ? 2 : 4;
    for (let i = 0; i < rings; i++) {
      const f = i / rings;
      const ry = -112 + f * 138 + travel * 24;
      const rad = 52 + (1 - f) * 58;
      roseArc({
        radius: rad,
        width: 24 + (i % 2) * 8,
        start: u * TAU * 3.2 + i * 1.55,
        sweep: 3.85,
        drift: u * 0.65,
        fade: fade * (0.86 - f * 0.2),
        palette: i % 2 ? altPal : palette,
        yScale: 0.34,
        rotation: 0.14 * (i % 2 ? 1 : -1),
        heavy: i === 0,
      });
    }
    // Twin intertwined spiral drill trails slicing vertically down behind the spinning Hunter.
    c.globalCompositeOperation = 'lighter';
    for (const side of [-1, 1]) {
      const pts = [];
      const steps = low ? 8 : 14;
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const ang = f * PI * 3 + u * 18 + (side > 0 ? 0 : PI);
        const rad = (44 - 28 * f) * (0.7 + 0.3 * fade);
        pts.push(cos(ang) * rad, -135 * (1 - f) + 28);
      }
      c.globalAlpha = fade * 0.78;
      line(pts, side > 0 ? palette.mid : altPal.mid, 5.2 * fade + 1);
      line(pts, '#ffffff', 1.8 * fade);
    }
    halo(0, -14, 76 * fade, palette.mid, 0.72 * fade);
    rosePetals(age, v.max, 12, 138, palette, 821);
    end();
    return;
  }

  if (v.move === 'plungeLand') {
    // Twin X-Slash Landing Burst: sleek rose-gold cross-cleave + ground shock ring & petal spray.
    const travel = 1 - (1 - u) ** 2.3;
    const gold = prismAt(1);
    save(0, -24);
    roseArc({
      radius: 138,
      width: 36,
      start: -2.6,
      sweep: 2.95,
      drift: u,
      fade,
      palette,
      yScale: 0.34,
      rotation: 0.08,
      heavy: true,
    });
    crossBeam(age, v.max * 0.9, 198, 22, -0.54, palette);
    crossBeam(age, v.max * 0.9, 198, 20, 0.54, gold);
    c.globalCompositeOperation = 'lighter';
    const shock = mix(32, 196, travel);
    c.globalAlpha = fade * 0.84;
    oval(0, 22, shock, shock * 0.22, null, palette.mid, 5.5 * fade + 1);
    oval(0, 22, shock * 0.88, shock * 0.18, null, '#ffffff', 2.2 * fade);
    halo(0, 8, 92 * fade, palette.mid, 0.78 * fade);
    rosePetals(age, v.max, 16, 196, gold, 863);
    end();
  }
}

function drawDualBladesVenom(h, q, title) {
  const stow = q.stow ?? (q.stowed ? 1 : 0);
  if (stow > 0.45 || h.action === 'roll' || h.action === 'spine') return;
  const alphaFade = 1 - smooth(stow / 0.45);
  const low = viewport.lowFX;
  const t = session.time;
  const ground = -(h.y || 0) + 2;
  const cosL = cos(q.lean);
  const sinL = sin(q.lean);
  const blades = [
    {
      gx: q.hip + q.gx * cosL - q.gy * sinL,
      gy: q.waist + q.rise + q.gx * sinL + q.gy * cosL,
      ang: q.gun,
      scale: q.size || 1,
      seed: 0,
    },
    {
      gx: q.hip + q.nwx * cosL - q.nwy * sinL,
      gy: q.waist + q.rise + q.nwx * sinL + q.nwy * cosL,
      ang: q.lean + q.second,
      scale: title ? 0.805 : 0.85,
      seed: 3.7,
    },
  ];
  const perBlade = low ? 2 : 3;
  save();
  c.lineCap = c.lineJoin = 'round';
  const baseAlpha = c.globalAlpha * alphaFade;
  for (const blade of blades) {
    const ca = cos(blade.ang);
    const sa = sin(blade.ang);
    for (let i = 0; i < perBlade; i++) {
      const localX = 32 + i * 20;
      const dist = localX * blade.scale;
      const edge = (7.5 - 19 * ((localX - 18) / 82) ** 2.3) * dualBlades.thickness * blade.scale;
      const bx = blade.gx + ca * dist - sa * edge;
      const by = blade.gy + sa * dist + ca * edge;
      const cycle = (t * (0.95 + i * 0.24) + blade.seed + i * 0.41) % 1;
      const sway = sin(t * 5 + i * 2.1 + blade.seed) * 1.4;
      if (cycle < 0.4) {
        // Viscous venom bead swelling and stretching a thin slime strand downward from the blade.
        const s = smooth(cycle / 0.4);
        const hang = (5 + 13 * s) * blade.scale;
        const tipY = Math.min(ground, by + hang);
        const r = (1.5 + 1.8 * s) * blade.scale * dualBlades.thickness;
        c.globalAlpha = baseAlpha * 0.92;
        line([bx, by, bx + sway * 0.4, tipY - r * 0.4], '#2c0a42', 2.8 - 0.9 * s);
        line([bx, by, bx + sway * 0.4, tipY - r * 0.4], '#a638ff', 1.65 - 0.5 * s);
        oval(bx + sway * 0.4, tipY, r * 0.88, r * 1.28, '#b44dff', '#2a0a40', 1.1);
        oval(
          bx + sway * 0.4 - r * 0.25,
          tipY - r * 0.3,
          r * 0.32,
          r * 0.42,
          i % 2 ? '#e4ff7a' : '#f4d4ff',
        );
      } else {
        // Detached teardrop accelerating straight down with gravity and splashing on the floor.
        const fall = (cycle - 0.4) / 0.6;
        const dropX = bx + sway * 0.4 - fall * 3.5;
        const dropY = by + 18 * blade.scale + fall * fall * 74;
        if (fall < 0.22) {
          const stub = (1 - fall / 0.22) * 7 * blade.scale;
          c.globalAlpha = baseAlpha * (1 - fall / 0.22) * 0.8;
          line([bx, by, bx, by + stub], '#a638ff', 1.5);
        }
        if (dropY < ground) {
          const fade = 1 - smooth((fall - 0.72) / 0.28);
          const rx = (2.2 - 0.55 * fall) * blade.scale;
          const ry = (3.1 + 1.9 * fall) * blade.scale;
          c.globalAlpha = baseAlpha * fade * 0.94;
          poly(
            [dropX, dropY - ry * 1.55, dropX + rx, dropY, dropX, dropY + ry * 0.9, dropX - rx, dropY],
            '#b046ff',
            '#2a0a40',
            1.1,
          );
          oval(
            dropX - rx * 0.26,
            dropY - ry * 0.12,
            rx * 0.34,
            ry * 0.34,
            i % 2 ? '#e4ff7a' : '#f5d8ff',
          );
        } else {
          const splat = clamp((dropY - ground) / 22);
          const fade = 1 - smooth(splat);
          if (fade > 0.02) {
            c.globalAlpha = baseAlpha * fade * 0.78;
            oval(
              dropX,
              ground,
              (3.6 + 5.2 * splat) * blade.scale,
              (1.4 + 0.6 * splat) * blade.scale,
              '#b046ff',
            );
          }
        }
      }
    }
  }
  end();
}

function drawDualBladesAura(h, q, title = false) {
  drawDualBladesVenom(h, q, title);
  if (title) return;
  const a = h.action;
  const u = clamp(h.at / Math.max(h.duration || 1, 1e-4));
  const low = viewport.lowFX;
  const demon = a === 'dance' || a === 'spine' || h.demon;
  const palette = demon ? dualBlades.palette.demon : dualBlades.palette.normal;

  if (a === 'dbCounter') {
    const pulse = smooth(u * 4.5) * (1 - smooth((u - 0.8) / 0.2));
    if (pulse <= 0.01) return;
    save(q.hip + 16, q.waist - 22);
    c.globalCompositeOperation = 'lighter';
    const shimmer = 0.65 + 0.35 * sin(session.time * 32);
    halo(0, 0, 48 * pulse, palette.mid, 0.42 * pulse * shimmer);
    c.globalAlpha = pulse * 0.82;
    const len = 32 * (0.7 + 0.3 * shimmer);
    line([-len, -len * 0.72, len, len * 0.72], palette.core, 2.4);
    line([-len, len * 0.72, len, -len * 0.72], palette.mid, 2.4);
    if (!low) {
      c.globalAlpha = pulse * 0.48;
      oval(0, 0, 42 + 12 * sin(u * PI), 42 + 12 * sin(u * PI), null, palette.mid, 2.2);
    }
    end();
    return;
  }

  if (a === 'spine') {
    const spinPower = smooth(u / 0.12) * (1 - smooth((u - 0.84) / 0.16));
    if (spinPower <= 0.01) return;
    save(q.hip, q.waist - 12);
    c.globalCompositeOperation = 'lighter';
    const rot = session.time * 34;
    halo(0, 0, 96 * spinPower, palette.mid, 0.56 * spinPower);
    for (let i = 0; i < (low ? 1 : 2); i++) {
      roseArc({
        radius: 68 + i * 16,
        width: 24 + i * 6,
        start: rot + i * PI,
        sweep: 4.1,
        drift: 0.16,
        fade: spinPower * (i === 0 ? 0.92 : 0.65),
        palette: i === 0 ? palette : dualBlades.palette.normal,
        heavy: i === 0,
      });
    }
    end();
    return;
  }

  if (a === 'dance') {
    const glow = smooth(u / 0.08) * (1 - smooth((u - 0.9) / 0.1));
    if (glow <= 0.01) return;
    const rot = session.time * 18;
    const colorShift = Math.floor(session.time * 9);
    save(q.hip, q.waist - 14);
    c.globalCompositeOperation = 'lighter';
    // Multi-color prismatic aura + super-armor sheen around the Hunter.
    halo(0, 0, 114 * glow, prismAt(colorShift).mid, 0.42 * glow);
    halo(cos(rot * 0.5) * 14, sin(rot * 0.5) * 10, 74 * glow, prismAt(colorShift + 2).mid, 0.36 * glow);
    halo(
      -cos(rot * 0.5) * 14,
      -sin(rot * 0.5) * 10,
      62 * glow,
      prismAt(colorShift + 1).mid,
      0.32 * glow,
    );
    // Multi-plane spinning multicolored slash bands slicing around the Hunter at shifting tilts.
    const bandCount = low ? 2 : 4;
    for (let i = 0; i < bandCount; i++) {
      const dirSign = i % 2 === 0 ? 1 : -1;
      const bandPal = prismAt(colorShift + i);
      const tilt = (i - (bandCount - 1) / 2) * 0.58 + sin(session.time * 4.5 + i * 2.1) * 0.35;
      roseArc({
        radius: 112 + i * 19,
        width: 28 + (i % 2) * 10,
        start: rot * dirSign + (i * TAU) / bandCount,
        sweep: dirSign * (3.1 + (i % 2) * 0.65),
        drift: 0.18,
        fade: glow * (i < 2 ? 0.86 : 0.62),
        palette: bandPal,
        yScale: 0.44 + (i % 3) * 0.2,
        rotation: tilt,
        heavy: i === 0,
      });
    }
    if (!low) {
      // Armored prismatic energy ring & colorful orbiting rose petals.
      c.globalAlpha = glow * 0.58;
      oval(
        0,
        0,
        56 + 6 * sin(session.time * 24),
        68 + 6 * cos(session.time * 24),
        null,
        prismAt(colorShift + 1).core,
        2.1,
      );
      const t = session.time * 9;
      for (let i = 0; i < 8; i++) {
        const p = (t * 0.34 + i * 0.125) % 1;
        const angle = i * 0.85 + p * 4.2;
        const rx = cos(angle) * (44 + 48 * sin(p * PI));
        const ry = 32 - p * 96;
        const s = 5.2 * sin(p * PI);
        c.globalAlpha = glow * 0.86 * sin(p * PI);
        poly(
          [rx - s * 1.5, ry, rx, ry - s * 0.6, rx + s * 1.5, ry, rx, ry + s * 0.6],
          prismAt(i + colorShift).mid,
        );
      }
    }
    end();
    return;
  }

  if (a === 'twin' && h.combo === 3) {
    const spinPower = smooth(u / 0.12) * (1 - smooth((u - 0.78) / 0.22));
    if (spinPower <= 0.01) return;
    save(q.hip, q.waist - 14);
    roseArc({
      radius: 126,
      width: 26,
      start: u * TAU * 2.5 - 2.2,
      sweep: 3.6,
      drift: 0.18,
      fade: spinPower * 0.82,
      palette,
      yScale: 0.26,
    });
    if (!low) {
      roseArc({
        radius: 108,
        width: 18,
        start: u * TAU * 2.5 + 0.9,
        sweep: 3.1,
        drift: 0.18,
        fade: spinPower * 0.68,
        palette: prismAt(2),
        yScale: 0.24,
      });
    }
    end();
  }
}

export { drawDemonPhantom, drawDualBladesAura, drawDualBladesEffect };
