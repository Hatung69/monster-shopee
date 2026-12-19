import {
  PI,
  abs,
  clamp,
  cos,
  hinge,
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
import { phases } from './patterns.ts';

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

function legPose(x, y, foot, far, front, air, fall) {
  const shoulder = { x, y };
  const ankle = { x: foot.x + (front ? 24 : 44), y: foot.y - 53 + fall * 26 };
  const bend = hinge(shoulder, ankle, front ? 83 : 92, front ? 77 : 89, -1);
  const knee = {
    x: mix(x - (front ? 64 : 50), bend.x, 0.65) - air * 12,
    y: mix(y + (front ? 57 : 74) * (1 - fall * 0.66), bend.y, 0.65) - air * 15,
  };
  return { shoulder, knee, ankle, foot, far, front };
}

// All joint coordinates live in a left-facing local space. Animation and contact tests use the same pose.
function headTransform(hx, hy, ang) {
  return (x, y) => ({
    x: hx + 1.12 * (x * cos(ang) - y * sin(ang)),
    y: hy + 1.12 * (x * sin(ang) + y * cos(ang)),
  });
}

function skeleton(b, t, title = false, aimY = session.player?.y ?? 0) {
  const move = b.move,
    u = clamp(b.t / b.d),
    breath = sin(t * 2.4),
    beat = sin(t * 1.43),
    stun = move === 'down' || move === 'dead',
    fall = stun ? smooth(b.t * 3) * (move === 'dead' ? 1 : smooth((b.d - b.t) * 3)) : 0;
  let air = 0,
    flap = 0,
    rear = 0,
    snap = 0,
    jaw = 0.075 + 0.03 * beat,
    coil = 0,
    tailTurn = 0,
    fire = 0,
    skyward = 0,
    roar = 0,
    walk = ['walk', 'ram', 'charge', 'retreat'].includes(move) ? sin(b.stride) : 0;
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
    flap += 0.32 * crouch - 0.36 * roar + 0.09 * roar * sin(t * 16);
  }
  if (move === 'bite') {
    const { lunge, active, end } = phases.bite;
    rear = windowEase(u, 0, lunge, lunge, active);
    snap = 1.18 * windowEase(u, lunge, active + 0.035, end - 0.06, 0.97);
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
  }
  if (move === 'fireRain') {
    const { lock, launch } = phases.fireRain;
    skyward = windowEase(u, 0.055, launch, launch + 0.11, 0.82);
    rear = 0.87 * skyward;
    flap -= 0.31 * skyward;
    jaw += 0.81 * windowEase(u, lock - 0.06, launch + 0.025, launch + 0.1, 0.72);
  }
  if (move === 'tail') {
    const { sweep, impact, end } = phases.tail;
    coil = windowEase(u, 0, sweep, sweep, impact);
    tailTurn = windowEase(u, sweep, impact - 0.04, end, 0.97);
    rear = coil * 0.51;
    snap = 0.31 * tailTurn;
    flap += 0.3 * coil - 0.28 * tailTurn;
  }
  if (move === 'dive') {
    const { drop, impact } = phases.dive;
    air = windowEase(u, 0, 0.32, drop, impact);
    flap = sin(u * PI * 7.3) * air * 0.8;
    flap += 0.55 * windowEase(u, drop, impact - 0.045, impact, 0.91);
    rear = air * 0.47;
    snap = 1.08 * windowEase(u, drop, impact, impact + 0.035, 0.98);
    jaw += 0.4 * air;
  }
  let tired = move === 'pant' ? 1 : b.limp || 0,
    duck = 0;
  if (move === 'pant' || tired) {
    jaw += 0.28 * tired;
    flap += tired * 0.19;
    rear -= tired * 0.22;
  }
  if (move === 'stomp') {
    const { impact } = phases.stomp;
    const crouch = windowEase(u, 0, 0.15, 0.2, 0.34);
    air = windowEase(u, 0.21, 0.42, 0.45, impact);
    rear = air * 0.93;
    flap = 0.36 * air - 0.36 * windowEase(u, 0.45, impact, impact + 0.04, 0.86);
    duck = 0.75 * crouch + windowEase(u, 0.51, impact + 0.025, impact + 0.06, 0.91);
  }
  if (move === 'charge') {
    const { lock, dash, end } = phases.charge;
    const sprint = windowEase(u, dash, dash + 0.14, end - 0.065, 0.92);
    const crouch = windowEase(u, 0, lock, lock, dash + 0.09);
    snap = 0.74 * sprint;
    duck = 0.47 * crouch;
    flap = 0.55 * sprint + 0.18 * crouch;
    jaw += 0.3 * sprint;
  }
  if (move === 'turn') {
    rear = 0.48 * sin(PI * u);
    flap = 0.21 * sin(PI * u);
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
  if (b.broken.wings) flap = flap * 0.56 + 0.21 + 0.095 * sin(t * 5.5);
  let cx = rear * 31 - snap * 26,
    cy = -172 + breath * 4 + fall * 95 - 18 * rear + 21 * snap + abs(walk) * 5;
  let hx = cx - 220 + 58 * rear - 91 * snap + fall * 10,
    hy = -148 + breath * 9 - 74 * rear + 75 * snap + fall * 109 - 63 * roar + 9 * beat;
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
  if (skyward) {
    hx += 39 * skyward;
    hy -= 65 * skyward;
    ang += 0.99 * skyward;
  }
  const neck = [];
  for (let i = 0; i <= 6; i++) {
    let v = i / 6;
    neck.push({
      x: mix(cx - 47, hx, v) + sin(v * PI) * (30 * rear - 16 * snap),
      y: mix(cy - 16, hy, v) - sin(v * PI) * (38 + rear * 10) * (1 - fall) + 5 * sin(t * 2 + v * 4),
      w: mix(72, 32, v),
    });
  }
  let rootX = cx + 61,
    rootY = cy + 10,
    tail = [{ x: rootX, y: rootY, w: 54 }],
    a = 0.31;
  for (let i = 1; i <= 6; i++) {
    let q = tail[i - 1],
      len = 72 - i * 2;
    a =
      (title ? 0.28 : 0.45) +
      0.055 * sin(t * 3.4 - i * 0.95) +
      walk * 0.04 -
      i * (title ? 0.215 : 0.113) +
      0.17 * sin(t * 2 - i * 0.73) -
      coil * (0.07 + i * 0.21);
    a = mix(a, 2.62 + min(i, 4) * 0.14 + 0.06 * sin(t * 6), tailTurn);
    a = mix(a, 0.27 - i * 0.045, fall);
    tail.push({
      x: q.x + cos(a) * len,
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
    let fold = sin(t * 1.7) * 7 + sin(t * 1.03 + 0.56) * 3;
    let wrist = {
      x: base.x + (far ? -103 : title ? 112 : 138) * v + flap * 49 * side + fold * side,
      y: base.y + ((far ? -187 : -242) * v + flap * 128 + fold) * up,
    };
    let tips = [];
    for (let i = 0; i < 5; i++) {
      let dx = [358, 299, 238, 177, 104][i] * (far ? 0.56 : 1),
        dy = [-48, 44, 118, 181, 210][i] * (far ? 0.91 : 1);
      if (b.broken.wings) {
        dx *= [1, 0.62, 0.85, 0.7, 0.91][i];
        dy += 29 + 12 * sin(t * 6.1 - i);
      }
      tips.push({
        x: wrist.x + side * (dx + flap * 7 - i * 11) * (1 - 0.29 * fall - 0.19 * tired),
        y:
          wrist.y +
          (dy + flap * 94 + sin(t * 3.2 - i * 0.48) * 7 + sin(t * 2.4 + i * 0.72) * 11) * up +
          (far ? 20 : 0),
      });
    }
    return { base, elbow, wrist, tips, far };
  });
  const headPoint = headTransform(hx, hy, ang);
  const stride = title ? sin(t * 1.63) * 3 : 0;
  const legs = {
    farHind: legPose(
      cx + 49,
      cy + 15,
      { x: 45 - walk * 46, y: -8 - air * 60 - max(walk, 0) * 36 },
      true,
      false,
      air,
      fall,
    ),
    farFore: legPose(
      cx - 51,
      cy + 13,
      { x: -167 + walk * 41, y: -9 - air * 74 - max(-walk, 0) * 43 - skyward * 11 },
      true,
      true,
      air,
      fall,
    ),
    nearHind: legPose(
      cx + 65,
      cy + 18,
      { x: 130 + walk * 43 + air * 24, y: -8 - max(0, -walk) * 41 - air * 91 },
      false,
      false,
      air,
      fall,
    ),
    nearFore: legPose(
      cx - 56,
      cy + 10,
      { x: -112 - walk * 49 - air * 24 - stride, y: -8 - max(0, walk) * 43 - air * 73 - skyward * 29 },
      false,
      true,
      air,
      fall,
    ),
  };
  return {
    cx,
    cy,
    hx,
    hy,
    ang,
    jaw,
    headPoint,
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
    roar,
    coil,
    tailTurn,
    title,
    aimY,
  };
}

export { headScaleMounts, hornMounts, lostHeadScale, skeleton, headTransform };
