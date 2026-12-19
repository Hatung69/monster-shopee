import { PI, abs, clamp, cos, hinge, max, min, mix, rangeEase, sin } from '../core/math.ts';
import { feedback, session, viewport } from '../game/state.js';
import { c, end, grad, halo, line, paint, path, poly, rect, save } from '../core/canvas.js';
import { kitLink, wear } from './armor.js';
import { along } from '../wyvern/draw.js';
import { motionState, sampleHunter } from './motion.js';
import { accessory, buckler, drawArm } from '../weapons/glow.js';

function huntScarf(h, title, lean) {
  const speed = clamp((h.scarf || 0) * 0.96 + feedback.wind * 0.14),
    drift = clamp((h.vy || 0) / 820, -1, 1),
    spin = h.action === 'roll' ? 1 : 0;
  // Two independently bending, forked ribbons with lightning stitches.
  for (let j = 0; j < 2; j++) {
    const k = j ? 1 : -1,
      flow = (title ? session.time * 4.4 : h.motion?.cloth || 0) + j * 1.44;
    const angle =
      (j ? -0.43 : -0.92) * (1 - speed) - lean * 0.79 + drift * 0.38 + speed * 0.04 + 0.058 * sin(flow);
    save(-12, -39 + j * 4, angle);
    const L = (j ? 64 : 85) * (title ? 1.07 : 1) * (1 + speed * 0.36 - spin * 0.34);
    /** @returns {[number, number]} */
    const edge = (q, d = 0) => [
      -q * L,
      d * (0.44 + q * 0.75) +
        (sin(5 * q - flow) * 6 + sin(8 * q - session.time * 6 + j) * 2 + k * 5) * q -
        3 * sin(q * PI),
    ];
    const knot = new Path2D();
    let v = edge(0, -8);
    knot.moveTo(...v);
    for (let n = 1; n <= 10; n++) knot.lineTo(...edge(n / 10, -7.2));
    knot.lineTo(...edge(0.876, 0.6));
    knot.lineTo(...edge(1.04, 7.8));
    for (let n = 9; n >= 0; n--) knot.lineTo(...edge(n / 10, 7.4));
    knot.closePath();
    paint(
      knot,
      j
        ? grad(-L, 0, 0, 0, '#fb4021', '#ca221e', '#75152a', '#ee4920')
        : grad(-L, 0, 0, 0, '#bc2321', '#ed3823', '#691121'),
      '#34131a',
      1.64,
    );
    save();
    c.clip(knot);
    const stitch = [
      ...edge(0.52, 9),
      ...edge(0.67, -2),
      ...edge(0.68, 3),
      ...edge(0.85, -9),
      ...edge(0.78, -1),
      ...edge(0.64, 7),
      ...edge(0.63, 2),
    ];
    poly(stitch, j ? '#ffc94f' : '#ff9440');
    poly(
      [...edge(0.12, -6), ...edge(0.35, 2), ...edge(0.81, 4), ...edge(0.51, 11), ...edge(0, 10)],
      '#5a0c222e',
    );
    line([0, -3, ...edge(0.31, -6), ...edge(0.57, -6), ...edge(0.7, -5)], '#ff8d42', 1.45);
    end();
    end();
  }
}

// Save a few world-space positions to taper the wind trails around abrupt turns.
function drawSprint(p) {
  const a = p.trace;
  if (a.length < 2) return;
  let front = a[a.length - 1],
    tail = a[0],
    strength = clamp(1 - front.age / 0.18) * clamp(abs(front.x - tail.x) / 65);
  if (!strength) return;
  save(front.x, 0, 0, front.dir, 1);
  c.globalCompositeOperation = 'lighter';
  const len = abs(front.x - tail.x);
  for (let i = 0; i < 6; i++) {
    let x = 21 - ((session.time * 3.8 + i * 0.373) % 1) * len * 0.57,
      y = -9 - i * 16 + 4 * sin(session.time * 16 + i * 4),
      w = len * (0.63 + 0.32 * sin(i * 7 + session.time * 9)),
      lift = i % 2 ? 5 : -6;
    c.globalAlpha = strength * (i % 3 ? 0.48 : 0.79);
    let g = grad(
      x - w,
      y,
      x,
      y,
      i % 2 ? '#10e9c400' : '#f6d25800',
      i % 2 ? '#52f7ce7d' : '#ffc85180',
      '#fff8b9',
    );
    c.beginPath();
    c.moveTo(x - w, y + lift);
    c.quadraticCurveTo(x - w * 0.27, y + 4, x, y);
    c.quadraticCurveTo(x - w * 0.25, y - 2, x - w, y + lift);
    c.fillStyle = g;
    c.fill();
  }
  c.globalAlpha = 0.56 * strength;
  for (let i = 0; i < 2; i++) {
    let y = -38 - 26 * i;
    c.beginPath();
    c.moveTo(-len, y - 13);
    c.quadraticCurveTo(73, y + 28, 45, y - 22);
    c.quadraticCurveTo(80, y + 35, -len, y - 13);
    c.fillStyle = grad(-len, y, 46, y, '#58ffe300', '#adfff7', '#fffac4');
    c.fill();
  }
  end();
}

function drawHunterLeg(q, near) {
  const side = near ? -1 : 1;
  const base = { x: q.hip + side * q.pelvis, y: q.waist - 0.18 * side * q.twist };
  const ankle = { x: near ? q.nx : q.fx, y: near ? q.ny : q.fy };
  let pitch = near ? q.na : q.fa;
  const knee = hinge(base, ankle, 28.5, 26.5, 1);
  if (q.tuck < 0.12) knee.y = min(knee.y, -9);
  // The greave follows the shin, while the boot pivots about its own planted sole.
  const bend = Math.atan2(ankle.x - knee.x, ankle.y - knee.y);
  kitLink('thigh', base, knee, 0.26);
  kitLink('shin', knee, ankle, 0.244);
  wear('boot', ankle.x, ankle.y, pitch, 0.24);
  wear('knee', knee.x + 1, knee.y, -0.14 - 0.26 * bend, 0.238);
  if (!near) {
    along(base, knee, (l) => poly([0, -9, l, -9, l + 6, 2, l - 1, 9, -2, 9], '#0c102341'));
    along(knee, ankle, (l) => poly([-4, -9, l, -6, l + 3, 7, -3, 10], '#0c10234c'));
  }
}
function drawHunterArm(q, near, skull) {
  const joint = { x: near ? q.nsx : q.fsx, y: near ? q.nsy : q.fsy };
  const hand = { x: near ? q.nwx : q.fwx, y: near ? q.nwy : q.fwy };
  const dx = hand.x - joint.x,
    dy = hand.y - joint.y,
    dist = max(0.01, Math.hypot(dx, dy));
  // Slide the shoulder into an extended grip to avoid stretching the gauntlet.
  const reach = clamp((dist - 46) / dist, 0, 0.3);
  joint.x += dx * reach;
  joint.y += dy * reach;
  const elbow = hinge(joint, hand, 24.5, 22, near ? -1 + 2 * q.front : -1);
  // Keep a bent elbow clear of the chest when the hilt crosses its pivot.
  const keep = 1 - rangeEase(dist, 8, 23);
  elbow.x = mix(elbow.x, joint.x + (near ? -17 : 15), keep);
  elbow.y = mix(elbow.y, joint.y + 16, keep);
  kitLink('sleeve', joint, elbow, near ? 0.237 : 0.216);
  kitLink('bracer', elbow, hand, 0.216);
  if (near && skull && q.id !== 5) kitLink('slinger', elbow, hand, 0.187);
  const wrist = Math.atan2(hand.y - elbow.y, hand.x - elbow.x) - PI * 0.5;
  wear('gauntlet', hand.x, hand.y, 0.12 + wrist, 0.219);
  const lift = clamp((-hand.y - 14) / 48);
  const tilt = q.lean * 0.13 + clamp((hand.x - joint.x) / 124, -0.27, 0.19) - 0.16 * lift;
  wear(
    skull ? 'skull' : 'pauldron',
    joint.x + (near ? -1 : 3),
    joint.y - 1.5 * lift,
    tilt,
    near ? 0.239 : 0.221,
  );
}
function drawHunterHead(q) {
  const angle = -q.lean * 0.58 + q.nod;
  save(1.8, -63.6 + q.breathe * 0.62 + q.tuck * 8, angle);
  if (q.front > 0.54) {
    wear('mug', -1, -1, 0.025 * sin(session.time * 7), 0.236);
  } else {
    wear('plume', -3.3, -19.5, 0.069 * sin(session.time * 5) + q.crest - 0.085 * q.lean, 0.266);
    wear('mask', 0, 0, 0, 0.269);
    halo(15, 6, 9, '#14daff', 0.19 + 0.12 * sin(session.time * 3.4));
  }
  end();
}
function hunter(h, title = false, prior = null) {
  const m = title ? motionState(h) : h.motion || motionState(h);
  const q =
    prior ||
    (!title && m.pose && m.pose.action === h.action && m.pose.id === h.weapon
      ? m.pose
      : sampleHunter(h, title, m));
  const { gx, gy, glow, charge, tuck, lean, swing, step, id, action: a } = q;
  const roll = a === 'roll',
    skullNear = title || h.f === -1;
  save(0, -49 + q.rise, q.spin);
  c.translate(0, 49);
  drawHunterLeg(q, false);
  drawHunterLeg(q, true);
  save(q.hip, q.waist, lean);
  huntScarf(h, title, lean);
  wear(
    'tails',
    0,
    -1,
    (h.scarf || 0) * 0.25 + 0.055 * sin(session.time * 4.2) - lean * 0.65 + 0.12 * step,
    0.25,
    0.245 - 0.053 * clamp((q.waist + 57) / 30),
  );
  // Keep accessories behind the articulated arms. The second blade and shield
  // move with the back harness when sprinting, and with the near hand in combat.
  const surge = prior
    ? 0
    : charge
      ? 0.42 + h.level * 0.21
      : swing || a === 'guard' || a === 'counter'
        ? 0.84
        : a === 'equip'
          ? 1
          : title
            ? 0.26
            : 0;
  if (id === 1 && !roll && !q.stowed) accessory(7, -2, -3, -3.29 - lean * 0.28 - 0.04 * step, 0.66);
  if (id === 4 && !roll) accessory(8, -28, -25, -2.15 - 0.07 * step, 0.92);
  const behind = q.stowed || (!swing && id !== 4 && a !== 'plunge' && a !== 'hone');
  function weaponAtGrip() {
    const scale = q.stowed ? 0.69 : 1;
    save(gx, gy, q.gun - lean, q.size * scale, (q.size + 0.34 * tuck) * scale * (id === 4 ? 0.852 : 1));
    if (id === 2 && q.stowed) {
      save(0, -4, -0.49, 0.93);
      drawArm(2, glow, 0, 0, surge, 0.49);
      end();
    }
    if (id === 5 && q.stowed) {
      save(20, -9, 0.87);
      buckler(0.88, surge);
      end();
    }
    drawArm(id, glow, h.level, q.draw, surge, 0, false, q.stowed);
    end();
  }
  if (behind) weaponAtGrip();
  drawHunterArm(q, false, !skullNear);
  wear('chest', 0, 0, -0.009 * q.twist, 0.254, 0.252);
  wear('collar', 0, 0, 0, 0.25);
  wear('belt', 0, 0, -lean * 0.21 + 0.014 * q.twist, 0.25);
  if (!behind) weaponAtGrip();
  drawHunterHead(q);
  if (id === 2 && !q.stowed) {
    save(q.nwx, q.nwy, q.second, title ? 0.805 : 0.85);
    c.translate(15, 0);
    drawArm(2, glow, 0, 0, surge, 0.49);
    end();
  }
  const hand = { x: q.nwx, y: q.nwy };
  if (a !== 'drink')
    wear('flask', 8, -0.75, q.pend - 0.76 * lean + 0.058 * sin(3.4 * session.time), 0.24);
  drawHunterArm(q, true, skullNear);
  if (q.shield > 0.02) {
    save(hand.x - 4, hand.y - 4, a === 'guard' ? 0.22 : -0.19 + 0.16 * step);
    buckler((title ? 0.94 : 1) * q.shield, surge);
    end();
  }
  if (a === 'drink') {
    const scale = mix(0.43, 0.54, q.drink);
    const pulse = 0.53 + 0.13 * sin(session.time * 6.5) + 0.16 * q.drink;
    const core = scale * 43;
    save(hand.x, hand.y - 1, -q.drink * 2.35);
    halo(0, core, 59, '#67f456', pulse * 0.68);
    wear('flask', 0, 0, 0, scale);
    halo(0, core, 23, '#d4ff80', pulse * 0.52);
    if (!viewport.lowFX && !prior) {
      halo(0, core, 39, '#94ff52', pulse * 0.24);
      for (let i = 0; i < 5; i++) {
        const t = (session.time * 1.6 + i * 0.23) % 1;
        const x = sin(i * 23 + t * 2) * (16 + t * 19);
        const y = core - 39 * t;
        const s = 2.1 * sin(t * PI);
        poly([x, y - s * 2, x + s, y, x, y + s * 2, x - s, y], '#d8ffa3bb');
      }
    }
    end();
  }

  if (a === 'hone') {
    save(hand.x, hand.y, -0.25);
    rect(-9, -5, 20, 7, '#c2ebdb');
    rect(-9, -5, 20, 2, '#fff8ca');
    end();
  }
  if (!title && h.hp < 95)
    path('M-21 -35 -15 -31 -17 -26 -12 -23M-3 -11 2 -6 -3 -2', null, '#491324', 1.65);
  if ((h.inv > 0 || roll || a === 'tackle' || a === 'counter') && session.mode === 'play')
    halo(0, -14, 63, a === 'counter' ? '#5fcfff' : '#d6edff', 0.54);
  if (roll || a === 'tackle') path('M-25 -23Q-19 -38 12 -28L21 0 0 18 -28 0Z', '#d4fdff47');
  if (glow) {
    halo(gx, gy, 44, glow, 0.46);
    if (charge && h.level >= 2)
      for (let j = 0; j < 4; j++) {
        let v = session.time * 4 + (j * PI) / 2;
        line(
          [
            cos(v) * 40,
            sin(v) * 50 - 16,
            cos(v + 0.22) * 56,
            sin(v + 0.22) * 60 - 16,
            cos(v + 0.33) * 37,
            sin(v + 0.33) * 46 - 16,
            cos(v + 0.59) * 49,
            sin(v + 0.59) * 57 - 16,
          ],
          glow,
          1.6,
        );
      }
  }
  end();
  end();
}

export { hunter, drawSprint };
