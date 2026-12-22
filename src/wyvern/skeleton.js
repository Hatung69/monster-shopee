import {
  PI,
  abs,
  clamp,
  cos,
  TAU,
  max,
  min,
  mix,
  pow,
  rangeEase,
  sin,
  smooth,
  windowEase,
} from '../core/math.ts';
import { session } from '../game/state.js';
import { legsAt } from './gait.js';
import { phases } from './patterns.ts';

export const noseMount = { x: -97, y: -21 };
const hornMounts = [
  { x: -3, y: -25, angle: 0, scale: 1 },
  { x: 10, y: -29, angle: 0.23, scale: 0.86 },
];
const headScaleMounts = Array.from({ length: 4 }, (_, i) => ({
  x: -5 + i * 4,
  y: -19 + i * 12,
  angle: 0.19 * i,
  scale: 1.13 - i * 0.101,
}));
const lostHeadScale = 0;

// All joint coordinates live in a left-facing local space. Animation and contact tests use the same pose.
function headTransform(hx, hy, ang, front = 0) {
  return (x, y) => ({
    x: hx + 1.12 * (x * (1 - front) * cos(ang) - y * sin(ang)),
    y: hy + 1.12 * (x * (1 - front) * sin(ang) + y * cos(ang)),
  });
}

function skeleton(b, t, title = false, aimY = session.player?.y ?? 0) {
  const move = b.move,
    u = clamp(b.t / b.d),
    breath = sin(t * 2.4) + 0.22 * sin(t * 4.8 - 0.5),
    front = move === 'turn' ? windowEase(u, 0.25, 0.49, 0.51, 0.75) : 0,
    pivot = move === 'turn' ? sin(PI * u) ** 2 : 0,
    recoil = title || move === 'dead' ? 0 : clamp((b.reaction ?? 0) / 0.24),
    kick = sin(PI * recoil) * recoil * (0.38 + 1.25 * (b.force ?? 0)),
    strain = b.part === 'body' ? kick : 0,
    beat = sin(t * 1.43),
    stun = move === 'down' || move === 'dead',
    fall = stun ? smooth(b.t * 3) * (move === 'dead' ? 1 : smooth((b.d - b.t) * 3)) : 0;
  let air = 0,
    flap = 0,
    rear = 0,
    snap = 0,
    duck = 0,
    jaw = 0.075 + 0.03 * beat,
    coil = 0,
    tailTurn = 0,
    fire = 0,
    skyward = 0,
    roar = 0,
    weight = title ? 0 : (b.gaitWeight ?? 0) * (1 - fall),
    phase = title ? 0 : (b.stride ?? 0) * TAU,
    walk = weight * sin(phase);
  if (title) {
    rear = 0.28 + 0.09 * beat;
    roar = pow(max(0, sin(t * 0.72)), 5);
    jaw = 0.19 + 0.39 * roar;
    flap = sin(t * 1.72) * 0.087 - 0.068 * roar;
  } else if (move !== 'dive') flap = 0.055 * sin(t * 1.97);
  if (move === 'roar') {
    roar = windowEase(u, phases.roar.impact - 0.1, phases.roar.impact + 0.045, 0.63, 0.93);
    const crouch = windowEase(u, 0, 0.19, 0.24, phases.roar.impact);
    rear = 0.7 * roar - 0.38 * crouch;
    jaw += 0.91 * roar;
    rear += 0.13 * roar * sin(29 * b.t);
    skyward = 0.18 * roar;
    flap += 0.32 * crouch - 0.36 * roar + 0.09 * roar * sin(t * 16);
  }
  if (move === 'bite') {
    const { lunge, active, end } = phases.bite;
    rear = windowEase(u, 0, lunge, lunge, active);
    snap = 1.08 * windowEase(u, lunge, active + 0.09, end - 0.045, 0.97);
    snap -= 0.13 * windowEase(u, 0.08, 0.34, lunge, active);
    jaw += 0.18 * windowEase(u, active + 0.07, end, end + 0.04, 0.98);
    jaw += 0.88 * windowEase(u, 0.11, lunge, active - 0.015, active + 0.065);
    flap += rear * 0.25 - snap * 0.21;
  }
  if (move === 'fire') {
    const { active, end } = phases.fire;
    fire = windowEase(u, 0, active - 0.075, end, 0.97);
    const recoil = windowEase(u, active - 0.02, active + 0.035, active + 0.05, active + 0.15);
    rear = 0.73 * fire * (1 - rangeEase(u, active - 0.065, active + 0.06)) + 0.16 * recoil;
    snap = 0.65 * windowEase(u, active - 0.04, active + 0.13, end - 0.05, 1);
    jaw += (0.76 + 0.045 * sin(t * 26)) * fire;
    flap -= 0.18 * fire;
    snap += fire * 0.045 * sin(b.t * 25);
    rear += 0.18 * windowEase(u, end - 0.04, end + 0.04, end + 0.06, 1);
  }
  if (move === 'fireRain') {
    const { lock, launch } = phases.fireRain;
    skyward = windowEase(u, 0.055, launch, launch + 0.11, 0.82);
    rear = 0.87 * skyward - 0.32 * windowEase(u, launch, launch + 0.06, launch + 0.075, 0.68);
    flap -= 0.31 * skyward;
    jaw += 0.81 * windowEase(u, lock - 0.06, launch + 0.025, launch + 0.1, 0.72);
  }
  if (move === 'tail' || move === 'infernalTail') {
    const pTail = phases[move];
    const { sweep, impact, end } = pTail;
    const scale = move === 'infernalTail' ? 1.18 : 1;
    coil = windowEase(u, 0, sweep, sweep, impact) * scale;
    tailTurn = windowEase(u, sweep, impact, end, 1);
    jaw += (move === 'infernalTail' ? 0.48 : 0.3) * coil;
    rear = coil * 0.51;
    snap = (move === 'infernalTail' ? 0.42 : 0.31) * tailTurn;
    flap += 0.3 * coil - 0.28 * tailTurn;
  }
  if (move === 'wingBlast') {
    const { windup, blast, end } = phases.wingBlast;
    const open = windowEase(u, 0.04, windup, blast, blast + 0.06);
    const clap = windowEase(u, windup, blast + 0.03, end, 0.96);
    rear = 0.78 * open - 0.16 * clap;
    snap = 0.54 * clap;
    flap = -0.76 * open + 0.95 * clap;
    jaw += 0.45 * open + 0.65 * clap;
  }
  if (move === 'magmaEruption') {
    const { lift, slam } = phases.magmaEruption;
    const rise = windowEase(u, 0, lift, lift + 0.04, slam);
    const smash = windowEase(u, lift + 0.06, slam, slam + 0.16, 0.88);
    rear = 1.08 * rise - 0.28 * smash;
    air = 0.52 * rise;
    duck = 0.92 * smash;
    flap = 0.46 * rise - 0.44 * smash;
    jaw += 0.55 * rise + 0.42 * smash;
    roar = 0.42 * windowEase(u, slam, slam + 0.1, 0.72, 0.96);
  }
  if (move === 'cinderNova') {
    const { chargeStart, detonate, end } = phases.cinderNova;
    const charge = windowEase(u, chargeStart, detonate - 0.06, detonate, detonate + 0.06);
    const burst = windowEase(u, detonate - 0.03, detonate + 0.03, end, 0.98);
    const shiver = charge * sin(t * 32) * 0.08;
    duck = 0.46 * charge * (1 - clamp((u - 0.55) / (detonate - 0.55)));
    rear = 0.32 * charge + 0.96 * burst + shiver;
    skyward = 0.38 * burst;
    flap = -0.35 * charge + 0.24 * charge * sin(t * 14) - 0.52 * burst + shiver;
    jaw += 0.52 * charge + 0.95 * burst;
    roar = 0.38 * charge + 1.15 * burst;
  }
  if (move === 'dive') {
    const { drop, impact } = phases.dive;
    air = windowEase(u, 0.08, 0.32, drop, impact);
    flap = sin(u * PI * 7.3) * air * 0.8;
    flap += 0.55 * windowEase(u, drop, impact - 0.045, impact, 0.91);
    rear = air * 0.47 - 0.22 * windowEase(u, 0, 0.08, 0.1, 0.19);
    flap -= 0.43 * windowEase(u, impact - 0.02, impact + 0.06, impact + 0.095, 1);
    snap = 1.08 * windowEase(u, drop, impact, impact + 0.035, 0.98);
    jaw += 0.4 * air;
  }
  let tired = move === 'pant' ? 1 : b.limp || 0;
  if (move === 'dive') duck = 0.68 * windowEase(u, 0.69, 0.762, 0.79, 0.96);
  // Active get-up push at the end of a topple: wings beat downward and head shakes free.
  const getUp =
    move === 'down' && b.d > 0.6
      ? windowEase(b.t, max(0, b.d - 0.44), max(0.04, b.d - 0.2), max(0.06, b.d - 0.05), b.d)
      : 0;
  if (getUp > 0) {
    flap += 0.54 * getUp;
    rear += 0.34 * getUp;
    jaw += 0.24 * getUp;
    duck += 0.22 * getUp * (1 - clamp((b.t - (b.d - 0.22)) / 0.22));
  }
  if (move === 'pant' || tired) {
    jaw += 0.28 * tired;
    flap += tired * 0.19;
    rear -= tired * 0.22;
  }
  if (move === 'stomp') {
    const { impact } = phases.stomp;
    const crouch = windowEase(u, 0, 0.15, 0.2, 0.34);
    air = windowEase(u, 0.21, 0.42, 0.45, impact);
    rear = air * 1.12;
    skyward = air * 0.24;
    jaw += 0.4 * air;
    flap = 0.36 * air - 0.36 * windowEase(u, 0.45, impact, impact + 0.04, 0.86);
    duck = 0.75 * crouch + windowEase(u, 0.51, impact + 0.025, impact + 0.06, 0.91);
  }
  if (move === 'charge') {
    const { lock, dash, end } = phases.charge;
    const sprint = windowEase(u, dash, dash + 0.14, end - 0.065, 0.92);
    const crouch = windowEase(u, 0, lock, lock, dash + 0.09);
    const brake = windowEase(u, end - 0.06, end + 0.04, end + 0.08, 1);
    snap = 0.77 * sprint - 0.29 * brake;
    flap -= 0.37 * brake;
    duck = 0.47 * crouch;
    flap += 0.37 * sprint + 0.18 * crouch;
    jaw += 0.05 * sprint;
  }
  if (move === 'turn') {
    rear = 0.42 * pivot;
    duck = 0.31 * pivot;
    flap = 0.2 * pivot;
    jaw += 0.19 * pivot;
  }
  if (move === 'buck') {
    rear = 0.36 * sin(10 * PI * u);
    flap = 0.44 * sin(u * PI * 11);
    jaw += 0.49;
  }
  if (move === 'ram') {
    snap = 0.51;
    flap = 0.16 * sin(u * PI * 6);
  }
  if (move === 'wait' && !title) {
    rear += 0.07 * breath;
    jaw += 0.08 * max(0, sin(t * 2.4 - 0.9)) ** 4;
  }
  // Smoothly blend posture scalars across move transitions so neck, wings and tail never snap.
  const from = !title ? b.blendFrom : null;
  const span = b.blendSpan ?? 0.12;
  if (from && b.t >= 0 && b.t < span && span > 0) {
    const k = 1 - smooth(b.t / span);
    rear = mix(rear, from.rear ?? rear, k);
    snap = mix(snap, from.snap ?? snap, k);
    jaw = mix(jaw, from.jaw ?? jaw, k);
    flap = mix(flap, from.flap ?? flap, k);
    air = mix(air, from.air ?? air, k);
    duck = mix(duck, from.duck ?? duck, k);
    skyward = mix(skyward, from.skyward ?? skyward, k);
    coil = mix(coil, from.coil ?? coil, k);
    tailTurn = mix(tailTurn, from.tailTurn ?? tailTurn, k);
    roar = mix(roar, from.roar ?? roar, k);
    fire = mix(fire, from.fire ?? fire, k);
  }
  flap += b.part === 'wings' ? 0.38 * kick : 0.06 * strain;
  if (b.broken.wings) flap = flap * 0.56 + 0.21 + 0.095 * sin(t * 5.5);
  const shift = weight * (1 - air);
  const compression = shift * sin(phase * 2 + 0.55);
  let cx = rear * 31 - snap * 26 + shift * 3 * sin(phase - 0.2),
    cy = -172 + breath * 4 + fall * 95 - 18 * rear + 21 * snap + 5.5 * compression;
  cx += kick * 7;
  cy += strain * 14;
  let hx = cx - 220 + 58 * rear - 91 * snap + fall * 10,
    hy = -148 + breath * 9 - 74 * rear + 75 * snap + fall * 109 - 63 * roar + 9 * beat;
  hy += 3.8 * shift * sin(phase * 2 - 0.27);
  flap += 0.034 * shift * sin(phase * 2 - 0.8);
  let ang = -0.18 + rear * 0.18 - snap * 0.04 + 0.06 * beat + roar * 0.39 + fall * 0.22;
  if (title) {
    hx = -248 + 17 * roar + 5 * beat;
    hy = -204 - 49 * roar + breath * 8;
    ang = -0.24 + roar * 0.39 + 0.045 * beat;
  }
  if (!title) {
    cy += duck * 46 + tired * (12 + sin(t * 6) * 6) + abs(walk) * tired * 8;
    hy += tired * (26 + 10 * sin(t * 5)) + duck * 49 + (move === 'pant' ? 16 : 0);
    if (move === 'wait' || move === 'walk') hy += clamp((aimY + 68) * 0.21, -62, 12);
    ang += 0.1 * duck - tired * 0.09;
    if (move === 'dead') {
      hy -= sin(fall * PI) * 101;
      ang += 0.35 * sin(fall * PI);
      jaw += 0.42 * fall;
    }
  }
  if (move === 'fire') ang += 0.13 * fire;
  if (move === 'charge') {
    const rush = windowEase(u, 0.02, 0.28, 0.71, 0.86);
    ang -= rush * 0.32;
    hy += rush * 17;
  }
  if (move === 'bite') {
    const edge = windowEase(u, 0.36, 0.49, 0.72, 0.91);
    ang += 0.24 * edge;
    hy = min(hy, -24 - 100 * sin(jaw) - max(0, -ang) * 94);
  }
  if (b.part === 'head') {
    hx += kick * 22;
    hy -= kick * 21;
    ang += kick * 0.16;
  }
  if (getUp > 0) {
    ang += 0.14 * getUp * sin(b.t * 25);
    hy -= 16 * getUp;
  }
  if (skyward) {
    hx += 39 * skyward;
    hy -= 65 * skyward;
    ang += 0.99 * skyward;
  }
  if (move === 'dive' || move === 'charge' || move === 'stomp')
    hy = min(hy, -36 - 96 * sin(jaw) - max(0, -ang) * 100);
  hx = mix(hx + pivot * 63, 0, front);
  cx *= 1 - front;
  if (move === 'turn') ang = mix(ang, 0, front);
  const neck = [];
  for (let i = 0; i <= 6; i++) {
    let v = i / 6;
    neck.push({
      x: mix(cx - 47, hx, v) + sin(v * PI) * (30 * rear - 16 * snap),
      y: mix(cy - 16, hy, v) - sin(v * PI) * (38 + rear * 10) * (1 - fall) + 5 * sin(t * 2 + v * 4),
      w: mix(72, 32, v),
    });
  }
  let rootX = cx + 61 * (1 - front),
    rootY = cy + 10,
    tail = [{ x: rootX, y: rootY, w: 54 }],
    a = 0.31;
  for (let i = 1; i <= 6; i++) {
    let q = tail[i - 1],
      len = 72 - i * 2;
    a =
      (title ? 0.28 : 0.45) +
      0.055 * sin(t * 3.4 - i * 0.95) +
      shift * sin(phase - i * 0.31) * 0.084 +
      (b.part === 'tail' ? kick * 0.19 * sin(i * 0.7) : 0) -
      i * (title ? 0.215 : 0.113) +
      0.17 * sin(t * 2 - i * 0.73) -
      coil * (0.07 + i * 0.21);
    const sweep =
      move === 'tail' || move === 'infernalTail'
        ? windowEase(
            u,
            phases[move].sweep + i * 0.006,
            phases[move].impact - 0.045 + i * 0.0075,
            phases[move].end,
            0.93 + i * 0.011,
          )
        : 0;
    a = mix(a, 2.62 + min(i, 4) * 0.14 + 0.06 * sin(t * 6), sweep);
    a += pivot * (0.26 - i * 0.24);
    a = mix(a, 0.27 - i * 0.045, fall);
    tail.push({
      x: q.x + cos(a) * len * (1 - 0.95 * front),
      y: mix(min(-13, q.y + sin(a) * len + tailTurn * 11), -29 - 4 * sin(i), tailTurn * 0.78),
      w: 50 - i * 6.8,
    });
  }
  if (b.broken.tail) tail.length = 4;
  let wings = (b.broken.wings ? [-1] : [-1, 1]).map((side) => {
    const far = side < 0,
      base = { x: cx + (far ? -22 : 9), y: cy - 32 },
      up = 1 - fall * 0.79;
    let v = (title ? 1.035 : 1) - 0.23 * tired - 0.12 * duck + 0.032 * beat + air * 0.06;
    let elbow = { x: base.x + (far ? -79 : 54), y: base.y + (-71 + flap * 57) * up };
    let fold = -pivot * 44 + sin(t * 1.7) * 7 + sin(t * 1.03 + 0.56) * 3;
    let wrist = {
      x: base.x + (far ? -103 : title ? 112 : 138) * v + flap * 49 * side + fold * side,
      y: base.y + ((far ? -187 : -242) * v + flap * 128 + fold) * up,
    };
    let tips = [];
    for (let i = 0; i < 5; i++) {
      let dx = [376, 325, 258, 181, 97][i] * (far ? 0.61 : 1),
        dy = [-55, 46, 130, 197, 226][i] * (far ? 0.91 : 1);
      if (b.broken.wings) {
        dx *= [1, 0.62, 0.85, 0.7, 0.91][i];
        dy += 29 + 12 * sin(t * 6.1 - i);
      }
      tips.push({
        x:
          wrist.x +
          side *
            (dx + flap * 7 - i * 11) *
            (1 -
              0.29 * fall -
              0.19 * tired -
              0.42 * pivot -
              (move === 'dive' ? 0.46 * windowEase(u, 0.49, 0.61, 0.71, 0.81) : 0)),
        y:
          wrist.y +
          (dy +
            flap * 94 +
            12 * shift * sin(phase * 2 - i * 0.36) +
            sin(t * 3.2 - i * 0.48) * 7 +
            sin(t * 2.4 + i * 0.72) * 11) *
            up +
          (far ? 20 : 0),
      });
    }
    if (front) {
      base.x = mix(base.x, side * 37, front);
      elbow.x = mix(elbow.x, side * 83, front);
      wrist.x = mix(wrist.x, side * 122, front);
      wrist.y = mix(wrist.y, cy - 253, front);
      for (const [j, tip] of tips.entries()) {
        tip.x = mix(tip.x, side * (386 - 57 * j), front);
        tip.y = mix(tip.y, cy - 276 + 75 * j, front);
      }
    }
    return { base, elbow, wrist, tips, far };
  });
  const headPoint = headTransform(hx, hy, ang, front);
  const legs = legsAt(cx, cy, air, fall, skyward, phase, shift, b.gallop ?? 0);
  for (const leg of Object.values(legs)) {
    const lift = move === 'turn' ? sin(PI * clamp((u - (leg.far ? 0.46 : 0.03)) / 0.51)) ** 2 : 0;
    const brace = move === 'charge' ? windowEase(u, 0.68, 0.76, 0.84, 1) : 0;
    const step = (leg.front ? -1 : 1) * (brace * 31 - pivot * 42);
    leg.foot.x += step;
    leg.ankle.x += step;
    leg.knee.x += step * 0.48;
    leg.foot.y -= lift * 32;
    leg.ankle.y -= lift * 27;
    const contact = strain
      ? clamp(1 - Math.hypot(leg.knee.x - b.impactX, leg.knee.y - b.impactY) / 123)
      : 0;
    leg.knee.y += strain * (4 + 18 * contact) - lift * 14;
    leg.knee.x += strain * contact * 13;
    leg.ankle.y += strain * contact * 6;
    if (front) {
      const side = leg.far ? -1 : 1;
      const offset = leg.front ? 83 : 127;
      leg.foot.x = mix(leg.foot.x, side * offset, front);
      leg.knee.x = mix(leg.knee.x, side * (offset + 1), front);
      leg.shoulder.x = mix(leg.shoulder.x, side * 54, front);
      leg.ankle.x = mix(leg.ankle.x, side * offset + 17, front);
    }
  }
  return {
    front,
    cx,
    cy,
    hx,
    hy,
    ang,
    jaw,
    headPoint,
    jaws: {
      hinge: headPoint(-10, 9),
      upper: headPoint(-103, 6),
      lower: headPoint(-10 - 88 * cos(jaw), 9 + 88 * sin(jaw)),
    },
    nose: {
      base: headPoint(noseMount.x, noseMount.y),
      tip: headPoint(noseMount.x - 19, noseMount.y - 79),
    },
    mouth: headPoint(-73, 13 + 22 * sin(jaw)),
    eye: headPoint(-37, -20),
    tail,
    neck,
    wings,
    legs,
    walk,
    flap,
    air,
    fall,
    fire,
    snap,
    rear,
    duck,
    skyward,
    roar,
    coil,
    tailTurn,
    title,
    aimY,
  };
}

export { headScaleMounts, hornMounts, lostHeadScale, skeleton, headTransform };
