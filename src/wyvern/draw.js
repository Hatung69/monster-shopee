import { along, INK, WHITE, c, end, halo, line, oval, path, poly, save } from '../core/canvas.js';
import { PI, TAU, angleMix, clamp, cos, min, mix, sin, smooth, windowEase } from '../core/math.ts';
import { session, viewport } from '../game/state.js';
import { lostHeadScale } from './skeleton.js';
import { phases } from './patterns.ts';
import { arcChain, sparks } from '../effects/conditions.js';
import { blaze } from './flames.js';
import { wing } from './wing.js';
import { frontFace, noseHorn, horn, cheekScale, face } from './head.js';
import { scute, torso, neck, tailLinks, leg } from './carapace.js';

function woundArt(g, b) {
  let anchors = {
    head: [g.hx - 32, g.hy - 2],
    body: [g.cx - 15, g.cy + 14],
    wings: [g.wings.at(-1).elbow.x, g.wings.at(-1).elbow.y],
    tail: [g.tail[2].x, g.tail[2].y],
  };
  for (let k in anchors) {
    if (b.stain[k] < 282 && !(b.wound[k] > 0)) continue;
    let active = b.wound[k] > 0;
    save(...anchors[k], 0.24 * sin(g.cx * 0.02), k === 'head' ? 0.71 : 1);
    const t = session.time;
    if (active) halo(0, 0, 52, '#ff2715', 0.34 + 0.11 * sin(t * 8));
    for (let i = -1; i <= 1; i++) {
      save(i * 14, i * 4, i * 0.13, i ? 0.79 : 1);
      path(
        'M-14 29L-10 7 -14 9 -4 -7 -5 -16 1 -13 16 -32 11 -12 16 -15 5 1 7 9 0 7Z',
        active ? '#bd282d' : '#522334',
        '#2a101c',
        2.2,
      );
      path('M-13 26L-6 1 -9 3 3 -11 14 -28 5 -4 9 -6 -2 9Z', active ? '#3a0616' : '#331324');
      if (active) {
        line([-12, 22, -8, 5, -11, 7, -2, -7, -4, -14, 1, -11, 13, -27], '#ff9578', 2);
        line([-6, 13, 2, 3, 4, 6, 3, -1, 11, -14], '#ea4650', 2.5);
        path('M-10 15Q-8 24 -12 34Q-15 38 -15 29L-13 20Z M1 -1L3 -7 1 4 -2 6Z', '#87031f');
        const u = (t * 0.83 + i * 0.38 + 1) % 1;
        oval(-13, 26 + u * u * 28, 2.8 * (1 - u * 0.7), 4, '#a40627', '#4c0b19', 1);
        oval(-13.7, 25 + u * u * 28, 0.8, 1.4, '#ff7561');
      }
      end();
    }
    end();
  }
}
function drawPartDebris(parts) {
  for (const q of parts) {
    const wingPart = q.kind === 'wing';
    const tailPart = q.kind === 'tail';
    const headScale = q.kind === 'headScale';
    const settle = q.landed ? 1 : q.vy > 0 ? smooth((q.y + 161) / 116) : 0;
    const angle = tailPart
      ? q.r
      : angleMix(q.r, wingPart ? 0 : headScale ? 0.15 : q.kind === 'noseHorn' ? 1.8 : 0.95, settle);
    const scale = tailPart ? 1 : wingPart ? mix(1, 0.82, settle) : q.scale;
    const depth = wingPart ? mix(1, 0.24, settle) : scale;
    oval(q.x + (tailPart ? 82 * q.f : 0), 5, wingPart ? 188 : tailPart ? 105 : 30, 8, '#11101d77');
    save(q.x, q.y, angle * q.f, q.f * scale, depth);
    if (tailPart) tailLinks(q.points, true, false);
    else if (wingPart) wing(q.model, false, false);
    else if (q.kind === 'noseHorn') noseHorn();
    else if (headScale) {
      cheekScale(lostHeadScale, false, false);
      path('M-15 1L-4 -13 1 -4 12 -2 7 7 -4 16Z', '#a43e55', INK, 1.8);
    } else {
      horn();
      path('M-27 -4L-5 -15 1 -8 13 -9 9 2 21 11Z', '#914132', INK, 2);
    }
    end();
  }
}

function poisonMouth(p, b, headAngle) {
  const fade = clamp(b.poison / 0.8);
  if (fade <= 0.01) return;
  const low = viewport.lowFX;
  const t = session.time;
  const gx = sin(headAngle);
  const gy = cos(headAngle);
  const cosJ = cos(-p.jaw);
  const sinJ = sin(-p.jaw);
  save();
  c.lineCap = c.lineJoin = 'round';
  c.globalAlpha *= fade;
  halo(-76, 15, 38, '#a435ff', 0.42 * (0.85 + 0.15 * sin(t * 7)));

  // Viscous purple slime strands stretching between the upper fangs and lower jaw.
  const strands = low ? 2 : 4;
  for (let i = 0; i < strands; i++) {
    const ux = -95 + i * (low ? 26 : 15);
    const uy = 6 + (i % 2) * 2.5;
    const dx = ux + 10;
    const dy = -1;
    const lx = -10 + dx * cosJ - dy * sinJ;
    const ly = 9 + dx * sinJ + dy * cosJ;
    const mx = mix(ux, lx, 0.5) + sin(t * 5.2 + i * 1.9) * 2.2;
    const my = mix(uy, ly, 0.5) + 2.5;
    const w = (2.4 - 0.35 * sin(p.jaw)) * (i % 2 ? 0.85 : 1.1);
    line([ux, uy, mx, my, lx, ly], '#2b0a40', w + 1.8);
    line([ux, uy, mx, my, lx, ly], '#a436ff', w);
    line([ux, uy, mx, my, lx, ly], '#e3b5ff', w * 0.38);
  }

  // Thick bubbling venom ooze clinging to the snout and upper lip.
  path(
    'M-103 4Q-88 9 -75 5Q-60 9 -44 6Q-52 15 -63 12Q-75 21 -86 13Q-96 19 -104 10Z',
    '#9a2ef5',
    '#2a0b3e',
    1.8,
  );
  path('M-99 6Q-85 10 -73 7Q-62 11 -49 8Q-62 13 -74 11Q-87 14 -99 9Z', '#d896ff');
  const bubbles = low ? 3 : 5;
  for (let i = 0; i < bubbles; i++) {
    const bx = -99 + i * (low ? 20 : 12);
    const by = 8 + (i % 2) * 4 + sin(t * 4.5 + i * 2.1) * 1.4;
    const br = (2.3 + (i % 3) * 0.9) * (0.72 + 0.28 * sin(t * 6.4 + i * 1.7));
    oval(bx, by, br * 1.1, br, i % 2 ? '#b248ff' : '#9428eb', '#2a0a3f', 1.2);
    oval(bx - br * 0.3, by - br * 0.25, br * 0.36, br * 0.32, i % 3 === 0 ? '#dcff74' : '#f4d6ff');
  }

  // Heavy hanging slime strings and gravity-true falling venom globs straight down from the jaws.
  const drips = low ? 3 : 6;
  for (let i = 0; i < drips; i++) {
    const anchorX = -100 + i * (low ? 22 : 11);
    const onLower = i % 2 === 1;
    let sx = anchorX;
    let sy = 11 + (i % 3) * 2;
    if (onLower) {
      const dx = anchorX + 12;
      const dy = 5;
      sx = -10 + dx * cosJ - dy * sinJ;
      sy = 9 + dx * sinJ + dy * cosJ;
    }
    const cycle = (t * (0.92 + 0.17 * i) + i * 0.317) % 1;
    const wobble = sin(t * 6 + i * 2.4) * 1.6;
    if (cycle < 0.44) {
      const s = smooth(cycle / 0.44);
      const len = 8 + 22 * s;
      const ex = sx + gx * len + gy * wobble * 0.4;
      const ey = sy + gy * len - gx * wobble * 0.4;
      const r = 2.1 + 2.7 * s;
      line([sx, sy, ex, ey], '#2a0a3f', 4.2 - 1.4 * s);
      line([sx, sy, ex, ey], '#a638ff', 2.5 - 0.8 * s);
      oval(ex, ey, r * 0.92, r * 1.24, '#b54dff', '#2a0a3f', 1.3);
      oval(ex - r * 0.28, ey - r * 0.3, r * 0.35, r * 0.38, i % 2 ? '#dcff74' : '#f5d8ff');
    } else {
      const fall = (cycle - 0.44) / 0.56;
      const dist = 30 + fall * fall * 94;
      const dx = sx + gx * dist + gy * wobble * 0.3;
      const dy = sy + gy * dist - gx * wobble * 0.3;
      const dropFade = 1 - smooth((fall - 0.65) / 0.35);
      if (fall < 0.25) {
        const stub = (1 - fall / 0.25) * 11;
        line([sx, sy, sx + gx * stub, sy + gy * stub], '#a638ff', 2);
      }
      save(dx, dy, -headAngle);
      c.globalAlpha *= dropFade;
      const rx = 3.1 - 0.8 * fall;
      const ry = 4.4 + 2.6 * fall;
      poly([0, -ry * 1.45, rx, 0, 0, ry * 0.95, -rx, 0], '#b044ff', '#2a0a3f', 1.35);
      oval(-rx * 0.28, -ry * 0.1, rx * 0.36, ry * 0.34, i % 2 ? '#dcff74' : '#f5d8ff');
      end();
    }
  }

  // Rising toxic fumes drifting gently off the poisoned snout.
  if (!low) {
    for (let i = 0; i < 4; i++) {
      const u = (t * 0.72 + i * 0.27) % 1;
      const fx = -96 + i * 16 - gx * (10 + u * 34) + sin(t * 4 + i * 3) * 5;
      const fy = 4 - gy * (10 + u * 34);
      const r = (3.4 + 3.2 * u) * sin(u * PI);
      if (r > 0.4) {
        save();
        c.globalAlpha *= (1 - u) * 0.52;
        oval(fx, fy, r * 1.15, r, i % 2 ? '#c46bff' : '#9c36eb');
        end();
      }
    }
  }
  end();
}

function skull(p, b, hit, heat) {
  const fury = b.rage && heat > 0;
  const overdrive = !!b.finalRush && heat > 0;
  if (!b.broken.head) {
    const crown = p.headPoint(27, -49);
    blaze(crown.x, crown.y, 1.05, 1.1, heat, 0.48, fury, overdrive);
    const brow = p.headPoint(-22, -47);
    blaze(brow.x, brow.y, 0.54, 3.6, heat, 0.31, fury, overdrive);
  }
  const headAngle = p.ang;
  save(p.hx, p.hy, headAngle, 1.12);
  const broken = b.broken.head;
  if (p.front > 0.51) {
    frontFace(p, b, hit, heat);
    if (b.poison > 0 && b.hp > 0) {
      save(76, 12);
      poisonMouth(p, b, headAngle);
      end();
    }
    end();
    return;
  }
  if (p.front) c.scale(1 - p.front, 1);
  face(p, b, hit, heat);
  if (broken) {
    path('M-56 -20L-43 -26 -31 -22 -19 -26 -28 -14 -43 -11 -51 -14Z', '#4f142c', INK, 2);
    line([-49, -24, -40, -16, -44, -8, -41, 3, -48, 20], '#850c31', 8);
    line([-48, -23, -42, -16, -46, -8, -43, 2, -48, 17], '#f04460', 3.3);
    const jawDrop = 26 + 31 * sin(p.jaw);
    path('M-96 4L-83 5 -72 3 -64 7 -49 5 -39 8 -56 13 -69 11 -73 18 -78 11 -89 14Z', '#a72b48');
    for (let i = 0; i < (viewport.lowFX ? 4 : 6); i++) {
      const t = (session.time * (1.3 + 0.19 * i) + i * 0.385) % 1;
      const x = i === 0 ? -48 : -98 + (i % 4) * 13;
      const y = (i === 0 ? 19 : 13) + (jawDrop + i * 4) * t * t;
      oval(x - t * 4, y, 2.2 - t, 3 + t * 3, i % 2 ? '#b12043' : '#eb4c67');
    }
  }
  if (b.poison > 0 && b.hp > 0 && !p.title) poisonMouth(p, b, headAngle);
  end();
}

function paralysis(p, remaining) {
  const time = session.time;
  const pulse = 0.5 + 0.5 * sin(time * 11);
  const wing = p.wings.at(-1);
  const torsoPt = { x: p.cx, y: p.cy - 10 };
  const tailMid = p.tail[min(2, p.tail.length - 1)];
  const tailTip = p.tail.at(-1);
  save();
  c.globalAlpha *= clamp(remaining * 5);
  // Subtle golden static glow anchored at torso and head so the Wyvern silhouette stays clean.
  halo(torsoPt.x, torsoPt.y, 175, '#ffd036', 0.16 + 0.08 * pulse);
  halo(p.hx, p.hy, 86, '#ffe052', 0.18 + 0.07 * pulse);

  // Clean anatomical lightning arcs tracing along neck, wings, limbs, and tail.
  arcChain(
    [
      [p.eye, p.neck[2]],
      [p.neck[2], torsoPt],
      [torsoPt, wing.elbow],
      [wing.elbow, wing.wrist],
      [wing.wrist, wing.tips[1]],
      [torsoPt, p.legs.nearFore.knee],
      [torsoPt, p.legs.nearHind.knee],
      [torsoPt, tailMid],
      [tailMid, tailTip],
    ],
    remaining,
    1.15,
  );

  // A few delicate localized sparks on key joints.
  sparks([p.eye, wing.wrist, p.legs.nearFore.knee, tailMid], 34, remaining);

  // Clean, compact golden lightning emblem over the head (distinct from stun stars, not bulky).
  save(p.hx, min(p.hy - 92, p.cy - 148) + 4 * sin(time * 5), 0.08 * sin(time * 9));
  halo(0, 0, 44, '#ffca2e', 0.42 + pulse * 0.18);
  path('M-2 -24 L13 -24 1 -5 13 -7 -10 23 -4 4 -15 6Z', '#ffd636', '#4a2434', 2.6);
  path('M0 -21 L8 -21 -4 -1 6 -3 -6 12 -1 1 -10 3Z', WHITE);
  end();
  end();
}

function brokenNearWing(x, y, heat, fury) {
  const t = session.time;
  const sway = sin(t * 4.6) * 0.08;
  save(x + 21, y - 42, -0.26 + sway);
  // Torn hanging wing membrane tatters fluttering below the fractured humerus.
  const flutter = sin(t * 7.8) * 6;
  path(
    `M-12 6 L18 14 L52 ${38 + flutter * 0.4} L36 ${62 + flutter} L19 41 L8 ${74 - flutter * 0.6} L-6 44 L-22 ${58 + flutter * 0.5} L-24 22Z`,
    '#4c1324',
    INK,
    2.4,
  );
  path(
    `M-6 12 L14 18 L41 ${40 + flutter * 0.3} L26 48 L12 31 L4 ${58 - flutter * 0.4} L-10 34Z`,
    '#8b1d32',
  );
  // Scorched ember fringes along the torn edge.
  if (heat > 0.1) {
    save();
    c.globalAlpha *= clamp(heat * 0.9);
    line([48, 37 + flutter * 0.4, 36, 60 + flutter, 20, 41, 8, 72 - flutter * 0.6], '#ff7b28', 2.2);
    end();
  }
  // Fractured upper wing-arm bone and jagged splintered tip.
  path(
    'M-26 15 L-35 -5 -19 -31 -6 -21 12 -39 24 -27 64 -49 51 -24 68 -19 42 -6 29 13 10 18Z',
    '#2a1624',
    INK,
    3,
  );
  path('M-20 -24 L-7 -16 11 -32 22 -22 57 -43 44 -23 26 -14 8 -14 -8 -4Z', '#722336');
  // Exposed bone splinters & glowing magma marrow inside the break.
  path('M42 -26 L62 -46 49 -23 64 -19 41 -11 46 -19Z', '#e7c9a1', INK, 1.8);
  path('M-17 -19 L-6 -12 8 -24 19 -14 34 -18 22 -4 6 -6 -5 5 -15 -2Z', '#ff8248');
  if (heat > 0.15) halo(34, -22, fury ? 56 : 38, '#ff5318', 0.34 * heat);
  // Rising thin smoke & ember wisps from the severed wing joint.
  const wisps = viewport.lowFX ? 2 : 4;
  for (let i = 0; i < wisps; i++) {
    const u = (t * 0.85 + i * 0.27) % 1;
    const wx = 18 + i * 10 + sin(t * 4 + i * 2.1) * 8;
    const wy = -24 - u * 54;
    const r = (4 + 8 * u) * sin(PI * u);
    if (r > 0.4) {
      save();
      c.globalAlpha *= (1 - u) * 0.46;
      oval(wx, wy, r * 1.15, r * 0.9, i % 2 ? '#3d2833' : '#6b474f');
      end();
    }
  }
  end();
}

function monster(p, b) {
  const { cx: x, cy: y, air } = p;
  const hit = (key) => b.blink > 0 && b.part === key;
  const shocked = !p.title && b.para > 0 && b.move !== 'dead';
  const exhausted = !p.title && (b.move === 'pant' || b.move === 'down');
  const nova =
    !p.title && b.move === 'cinderNova'
      ? windowEase(
          clamp(b.t / b.d),
          phases.cinderNova.chargeStart,
          phases.cinderNova.detonate - 0.04,
          phases.cinderNova.detonate + 0.06,
          0.96,
        )
      : 0;
  // Breath, anger, agitation, exhaustion, Last Stand and Cinder Nova drive one cohesive heat level.
  const flare = b.move === 'fireRain' ? p.jaw : p.fire;
  const baseHeat = exhausted
    ? b.rage
      ? 0.26
      : 0.14
    : nova > 0 || b.finalRush
      ? 1
      : b.rage
        ? 0.88
        : b.aggressive
          ? 0.62
          : 0.42;
  const heat =
    b.move === 'dead'
      ? 0
      : clamp(baseHeat + 0.09 * sin(session.time * 2.4) + 0.56 * flare + 0.38 * p.roar);
  const fury = (b.rage || nova > 0) && !exhausted && heat > 0;
  const overdrive = (!!b.finalRush || nova > 0.25) && !exhausted && heat > 0;
  if (fury) {
    const pulse = sin(session.time * (overdrive ? 13 : 9));
    halo(x, y - 64, overdrive ? 355 : 305, overdrive ? '#ff590c' : '#ff2805', (overdrive ? 0.38 : 0.29) + 0.07 * pulse);
    if (overdrive) {
      halo(x, y - 82, 230, '#ffcf38', 0.22 + 0.06 * pulse);
      const embers = viewport.lowFX ? 4 : 9;
      for (let i = 0; i < embers; i++) {
        const u = (session.time * (1.2 + (i % 3) * 0.25) + i * 0.173) % 1;
        const ex = x + ((i * 89) % 340) - 170 + sin(session.time * 5 + i * 2) * 18;
        const ey = y + 36 - u * 260;
        const r = (2.8 + (i % 3) * 1.1) * sin(PI * u);
        if (r > 0.3) oval(ex, ey, r, r * 1.9, i % 2 ? '#fff4a8' : '#ff7b24');
      }
    }
    for (let i = 1; i < p.tail.length - 1; i += 2) {
      const knot = p.tail[i];
      blaze(knot.x, knot.y - knot.w * 0.7, 0.57, i * 2.4, heat, 0.54, true, overdrive);
    }
  }
  wing(p.wings[0], b.broken.wings, hit('wings'), heat, fury, nova);
  leg(p.legs.farHind, air, hit('body'), heat, fury);
  leg(p.legs.farFore, air, hit('body'), heat, fury);
  if (!b.broken.tail) {
    const tip = p.tail.at(-1);
    blaze(tip.x, tip.y - 6, 1.11, 8.7, heat, 0.23, fury, overdrive);
    const spur = p.tail[4];
    blaze(spur.x, spur.y - spur.w, 0.49, 3.2, heat, 0.31, fury, overdrive);
  }
  tailLinks(p.tail, b.partHP.tail < 0.55, hit('tail'), heat, nova);
  if (b.broken.tail) {
    let tip = p.tail[3];
    oval(tip.x, tip.y, 11, 23, '#98281c', INK, 2);
    oval(tip.x, tip.y, 5, 14, '#ffb866');
  }
  for (let i = 0; i < 3; i++) {
    const joint = p.neck[i + 1];
    blaze(joint.x + 18, joint.y - joint.w * 0.8, 1.21 - i * 0.13, 4.7 + i * 1.9, heat, 0.51, fury, overdrive);
  }
  blaze(x + 98, y - 43, 1.03, 9.2, heat, 0.31, fury, overdrive);
  torso(p, hit('body'), heat, nova);
  leg(p.legs.nearHind, air, hit('body'), heat, fury);
  neck(p, hit('body'), heat, nova);
  leg(p.legs.nearFore, air, hit('body'), heat, fury);
  if (p.wings[1]) {
    wing(p.wings[1], false, hit('wings'), heat, fury, nova);
    for (let j = 0; j < 3; j++)
      scute(x + 27 - j * 21, y - 57 + j * 24, -0.42, 1.23 - j * 0.08, hit('wings'), j === 2, heat, nova);
  } else {
    brokenNearWing(x, y, heat, fury);
  }
  if (heat > 0 || nova > 0) {
    save(x - 21, y + 5, -0.2);
    halo(0, 0, nova > 0 ? 115 * (0.65 + 0.55 * nova) : 68, nova > 0.3 ? '#fff6c4' : '#ff3909', (nova > 0 ? 0.85 : 0.44) * clamp(heat + nova));
    c.globalAlpha *= clamp(heat + nova);
    for (let i = 0; i < 3; i++) {
      save(-4 + i * 15, 7 - i * 7, 0.16, 1 - i * 0.08);
      path('M-12 -14Q3 -9 1 5L-4 21 7 9Q11 -13 -12 -14Z', '#381223', INK, 1.5);
      path('M-5 -10Q7 0 -1 16L5 8Q10 -7 -5 -10Z', nova > 0.35 ? '#fff8cc' : '#ff4a0c');
      path('M1 -5Q6 0 2 10L5 6 5 0Z', nova > 0.2 ? '#ffffff' : '#ffe162');
      end();
    }
    if (nova > 0.05) {
      // Exposed superheated chest core during Cinder Nova — cracks brighten as the Hunter deals damage.
      const damageRatio = clamp((b.novaDamage ?? 0) / Math.max(1, b.novaThreshold ?? 950));
      const pulse = 1 + 0.12 * sin(session.time * 22);
      const r = (22 + 26 * nova) * pulse;
      halo(4, 0, r * 2.8, '#ff7b1c', 0.65 * nova);
      halo(4, 0, r * 1.9, '#ffffff', 0.72 * nova);
      oval(4, 0, r, r * 0.86, '#fff8d4', '#ff9d2e', 3);
      oval(4, 0, r * 0.58, r * 0.5, '#ffffff');
      if (damageRatio > 0.08) {
        const cracks = Math.min(6, Math.ceil(damageRatio * 6));
        for (let k = 0; k < cracks; k++) {
          const a = (TAU * k) / 6 + 0.35;
          const cr = r * (0.45 + 0.55 * damageRatio);
          line([4, 0, 4 + cos(a) * cr * 0.55, sin(a) * cr * 0.45, 4 + cos(a + 0.18) * cr, sin(a + 0.18) * cr * 0.85], '#6cf3ff', 2.4);
          line([4, 0, 4 + cos(a) * cr * 0.55, sin(a) * cr * 0.45, 4 + cos(a + 0.18) * cr, sin(a + 0.18) * cr * 0.85], '#ffffff', 1.1);
        }
      }
    }
    end();
  }
  skull(p, b, hit('head'), heat);
  if (!p.title) woundArt(p, b);
  // Electrical arcs belong to the paralysis overlay.
  if (shocked) paralysis(p, b.para);
}

export { along, drawPartDebris, monster };
