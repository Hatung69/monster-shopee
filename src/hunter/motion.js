import { movement } from '../content/balance.ts';
import {
  PI,
  TAU,
  abs,
  angleMix,
  clamp,
  cos,
  curve,
  cycleAt,
  easeTo,
  gaitTrack,
  max,
  min,
  mix,
  rangeEase,
  sin,
  smooth,
  windowEase,
} from '../core/math.ts';
import { controls, feedback, session } from '../game/state.js';
import { footfallFX } from './sprint.js';
import { dust } from '../effects/feedback.js';
import { ARMS, swings } from '../content/weapons.ts';

// One animation clock per hunter. Pose input comes from actual displacement,
// including acceleration and wall stops, never from keyboard repeat or draw rate.
function motionState(h) {
  return {
    x: h.x || 0,
    y: h.y || 0,
    f: h.f || 1,
    speed: 0,
    gait: 0,
    pace: 0,
    fast: 0,
    cycle: 0,
    stride: 114,
    brake: 0,
    launch: 0,
    turn: 0,
    flight: 0,
    landTime: 1,
    impact: 0,
    cloth: 0,
    posture: 0,
    postureVel: 0,
    plume: 0,
    plumeVel: 0,
    pend: 0,
    pendVel: 0,
    contact: [null, null],
    after: [],
    lastTag: '',
    pose: null,
    blend: 1,
  };
}
// Exact solution of a critically damped spring, stable during frame-rate changes.
function followJoint(m, key, goal, rate, dt) {
  const v = key + 'Vel',
    d = m[key] - goal,
    k = m[v] + rate * d,
    e = Math.exp(-rate * dt);
  m[key] = goal + (d + k * dt) * e;
  m[v] = (m[v] - rate * k * dt) * e;
}
function animateHunter(h, dt) {
  const m = h.motion || (h.motion = motionState(h)),
    dx = h.x - m.x,
    dist = abs(dx);
  const ending = h.action === 'faint' || session.mode === 'ending' || session.mode === 'result',
    footing = h.y === 0 && !ending;
  const travel = footing && ['rest', 'charge', 'draw'].includes(h.action);
  const speed = travel && dt > 0 ? min(movement.sprint, dist / dt) : 0;
  const change = h.f !== m.f,
    braking = change || speed < m.speed - 48;
  if (!footing || change || !travel) {
    m.contact[0] = m.contact[1] = null;
  }
  if (change) {
    // Exchange stance legs on a pivot, without delaying the requested attack direction.
    m.cycle = cycleAt(m.cycle + 0.5);
    m.turn = 1;
    m.after.length = 0;
  }
  if (braking && travel && m.speed > 95) m.brake = max(m.brake, min(1, m.speed / 495));
  if (speed > m.speed + 50 && !braking) m.launch = max(m.launch, clamp((speed - m.speed) / 180));
  if (m.y < 0 && h.y === 0 && !ending) {
    m.landTime = 0;
    m.impact = clamp(-m.y / max(dt, 1e-5) / 610, 0.42, 1.3);
  } else m.landTime += dt;
  m.brake *= Math.exp(-dt * 11);
  m.turn *= Math.exp(-dt * 14);
  m.launch *= Math.exp(-dt * 9);
  m.speed = speed;
  // Accumulate cloth phase to avoid a phase jump on sudden speed changes.
  h.scarf = easeTo(h.scarf || 0, clamp(speed / 416 + feedback.wind * 0.6), 7, dt);
  m.cloth = (m.cloth + dt * (4.4 + 2 * h.scarf)) % TAU;
  m.gait = easeTo(m.gait, rangeEase(speed, 6, 100), travel ? 23 : 32, dt);
  m.pace = easeTo(m.pace, rangeEase(speed, 89, 300), 16, dt);
  m.fast = easeTo(m.fast, rangeEase(speed, 362, 646), 15, dt);
  m.flight = easeTo(m.flight, h.y < 0 ? 1 : 0, h.y < 0 ? 21 : 43, dt);
  const stride = 102 + 77 * m.pace + 83 * m.fast;
  if (travel && dist > 0.001) {
    if (m.gait < 0.17 && speed > 37) m.cycle = 0.015;
    m.cycle = cycleAt(m.cycle + dist / stride);
  }
  m.stride = stride;
  h.stepPhase = m.cycle * TAU;
  const beat = m.cycle * TAU;
  followJoint(
    m,
    'posture',
    m.gait * (0.115 + 0.115 * m.pace + 0.155 * m.fast) + m.launch * 0.14 - m.brake * 0.22,
    31,
    dt,
  );
  followJoint(
    m,
    'plume',
    m.gait * (0.15 + 0.09 * m.fast + 0.089 * sin(2 * beat)) +
      0.2 * clamp((h.vy || 0) / 760, -1, 1) +
      feedback.wind * 0.18,
    22,
    dt,
  );
  followJoint(
    m,
    'pend',
    m.gait * (0.28 * sin(beat - 0.6) + 0.19 * m.fast) - 0.38 * m.brake + 0.13 * sin(session.time * 3.5),
    22,
    dt,
  );
  m.x = h.x;
  m.y = h.y;
  m.f = h.f;
  const tag = ending
    ? h.hp > 0
      ? 'win'
      : 'loss'
    : h.action + ':' + h.weapon + ':' + (h.sheathed ? 's' : 'd');
  if (tag !== m.lastTag) {
    m.from = m.pose;
    m.blend = 0;
    m.lastTag = tag;
    m.fade = ending
      ? 0.155
      : h.action === 'roll'
        ? 0.055
        : h.action === 'hurt'
          ? 0.057
          : h.action === 'rest'
            ? 0.126
            : h.action === 'slash' && h.ls
              ? 0.049
              : h.action === 'counter'
                ? 0.047
                : h.action === 'equip'
                  ? 0.105
                  : 0.074;
  }
  // Repeated rendering and ghost images reuse this pose. Only simulation ticks change it.
  const target = sampleHunter(h, false, m);
  m.blend = min(1, m.blend + dt / m.fade);
  if (m.from && m.blend < 1) {
    const w = smooth(m.blend);
    for (const prop of poseFields) {
      const v = m.from[prop],
        to = target[prop];
      target[prop] =
        prop === 'gun' || prop === 'second' || prop === 'spin' ? angleMix(v, to, w) : mix(v, to, w);
    }
  } else m.from = null;
  if (m.pose && (h.action === 'roll' || h.glint > 0)) {
    if (!m.after.length || session.time - m.after[0].time >= 0.018) {
      m.after.unshift({ pose: m.pose, time: session.time, x: m.px, y: m.py, f: h.f });
      if (m.after.length > 4) m.after.pop();
    }
  } else m.after.length = 0;
  m.px = h.x;
  m.py = h.y;
  m.pose = target;
}
// Cubic Hermite tracks with matching endpoint velocities for a continuous looping stride.
/** @type {import('../core/math.ts').Keyframe[]} */
const bootPitch = [
  [0, 0.63, 4],
  [0.21, 1.18, 0],
  [0.51, 0.7, -2.4],
  [0.84, -0.32, 0],
  [1, -0.17, 2.1],
];
/** @type {import('../core/math.ts').Keyframe[]} */
const heelRise = [
  [0, 0, 0],
  [0.28, 0.95, 1.3],
  [0.42, 1, 0],
  [0.69, 0.63, -1.85],
  [1, 0, 0],
];
function soleHeight(a) {
  return max(7.65 * cos(a), 6.5 * cos(a) - 8.5 * sin(a), 6.25 * cos(a) + 19.1 * sin(a));
}
function footPath(h, m, near, phase, stride) {
  const slot = near ? 0 : 1,
    fast = m.fast,
    pace = m.pace,
    reach = 22 + 5 * pace + 5 * fast;
  const span = (2 * reach) / stride,
    ground = phase < span;
  const ankle = ground ? reach - stride * phase : -reach;
  let x = ankle,
    lift = 0,
    angle = 0;
  if (ground) {
    // Lock the sole in world space until the toe leaves the ground.
    let plant = m.contact[slot];
    if (!plant || phase < plant.phase) {
      plant = m.contact[slot] = { world: h.x + ankle * h.f, phase };
      if (m.gait > 0.91 && phase < 0.14 && h.y === 0 && m.speed > 185) {
        if (m.fast > 0.45) footfallFX(plant.world, h.f);
        else if (!feedback.lowFX) dust(plant.world, 2);
      }
    }
    plant.phase = phase;
    x = clamp((plant.world - h.x) * h.f, -reach - 4, reach + 4);
    const s = phase / span;
    angle = -0.17 * (1 - rangeEase(s, 0, 0.27)) + 0.63 * rangeEase(s, 0.6, 1);
  } else {
    m.contact[slot] = null;
    const r = (phase - span) / (1 - span),
      sweep = stride - 2 * reach;
    const back = -reach - 6 - 5 * pace - 4 * fast,
      front = reach + 3 + 2 * fast;
    const ext = 0.22,
      pass = 0.645,
      kick = 0.9;
    if (r < ext) x = curve(r / ext, -reach, back, -sweep * ext, 0);
    else if (r < pass) x = curve((r - ext) / (pass - ext), back, -3, 0, 159 * (pass - ext));
    else if (r < kick) x = curve((r - pass) / (kick - pass), -3, front, 159 * (kick - pass), 0);
    else x = curve((r - kick) / (1 - kick), front, reach, 0, -sweep * (1 - kick));
    lift = gaitTrack(r, heelRise) * (5.7 + 8 * pace + 4 * fast);
    angle = gaitTrack(r, bootPitch) * (0.73 + 0.27 * pace);
  }
  return { x, lift, angle };
}

function weaponPose(h, title, m) {
  let a = h.action,
    t = h.at,
    u = clamp(t / h.duration),
    step = m.gait * cos(TAU * m.cycle);
  let charge = a === 'charge',
    roll = a === 'roll',
    swing = a === 'slash' || a === 'spirit' || !!swings[a],
    lsword = h.ls,
    sp = h.spirit;
  let glow =
    charge || (!lsword && swing && h.level)
      ? ['#f69a32', '#ffaf32', '#ff4421', '#fffacc'][h.level]
      : lsword && sp
        ? ['', '#e1f8ff', '#ffdc41', '#ff4521'][sp]
        : null;
  const load = charge ? 3 * smooth((h.charge || 0) / 1.2) : 0;
  let strokeTiming = lsword ? smooth((u - 0.055) / 0.306) : smooth((u - 0.105) / 0.36);
  let lean = title
    ? -0.025
    : charge
      ? -0.12 - load * 0.082
      : swing
        ? 0.55 * sin(PI * strokeTiming) - 0.19 * (1 - strokeTiming)
        : a === 'tackle'
          ? 0.73
          : a === 'hurt'
            ? -0.54
            : 0;
  let down = title
    ? 0
    : roll
      ? 31
      : a === 'counter'
        ? 23
        : a === 'tackle'
          ? 21
          : charge
            ? 10
            : swing
              ? 13 * sin(PI * u)
              : 0;
  let gun = title
    ? (lsword ? -1.97 : -2.099) + 0.024 * sin(session.time * 2.7)
    : charge
      ? -2.44 - 0.085 * load
      : roll
        ? -2.82
        : a === 'counter'
          ? 2.98
          : a === 'tackle'
            ? -2.97
            : a === 'hurt'
              ? -1.12
              : -2.22 + 0.058 * sin(session.time * 3) + 0.07 * step;
  if (swing) {
    gun = lsword && h.combo === 2 ? mix(0.69, -2.38, strokeTiming) : mix(-2.65, 0.47, strokeTiming);
    if (h.combo === 3 && lsword) gun = mix(-2.73, 0.16, strokeTiming) + 0.32 * sin(u * PI * 2);
    if (!lsword && h.level === 3) gun -= 0.71 * sin(clamp(u * 5) * PI);
    gun = mix(gun, -2.25, smooth((u - 0.71) / 0.29));
  }
  if (a === 'plunge') gun = 1.13;
  let id = h.weapon || 0,
    draw = 0;
  if (title) {
    if (id === 2 || id === 5) gun = -0.4 + 0.028 * sin(session.time * 2);
    if (id === 4) gun = -0.14 + 0.049 * sin(session.time * 2);
    if (id === 3) gun = -2.085;
  }

  if (h.demon || h.ward > 0) glow = h.demon ? '#ff176d' : '#97ffee';
  if (id === 4) {
    gun = title ? -0.26 : -0.12 - 0.42 * m.gait;
    if (['draw', 'pierce', 'fan', 'loose'].includes(a)) {
      draw = a === 'loose' ? 0 : a === 'pierce' ? min(1, u * 2) : clamp(t);
      gun = controls.keys.w ? -0.54 : controls.keys.s ? 0.07 : -0.15;
      lean -= draw * 0.09;
      glow = '#7bf6ff';
    }
  }
  if ((id === 2 || id === 5) && !swing && !title)
    gun = 0.12 + 0.048 * sin(session.time * 3) - 0.59 * m.gait;
  if (a === 'guard') {
    gun = -1.43;
    lean = 0.36;
    down = 21;
  }
  if (a === 'hone') {
    gun = 0.12;
    down = 24;
    lean = 0.33;
  }
  if (a === 'equip') gun -= 0.85 * sin(u * PI);
  if (a === 'stunned') {
    down = 21;
    lean = 0.3 + 0.18 * sin(session.time * 6);
    gun = 0.35;
  }
  if (a === 'hook') {
    gun = -0.1;
    lean = -0.37;
  }
  if (a === 'mount') {
    down = 26;
    lean = 0.37;
    gun = -1.73 + 2.51 * sin(PI * clamp(h.swat / 0.34));
  }
  if (a === 'rest' && h.st < 8 && h.y === 0 && !h.moving) {
    lean = 0.39;
    down = 15;
    gun = 0.43;
  }
  if (swings[a]) {
    let [n, t0] = swings[a],
      v = n === 1 ? u : (u * n) % 1;
    if (a === 'spin' || a === 'dance') gun = -2.6 + TAU * u * (a === 'spin' ? 3 : 4);
    else if (a === 'twin' || a === 'cut' || a === 'rush') {
      let progress = 0.5 - 0.5 * cos(u * PI * n);
      gun = mix(-2.21, 0.45, n === 1 ? smooth(v * 1.8) : progress);
    } else if (a === 'helm') gun = mix(-2.63, 1.22, smooth((u - 0.35) * 3.35));
    else if (id === 3 || a === 'judgment') gun = mix(-2.66, 0.46, smooth((u - t0 + 0.23) * 3.6));
    lean = a === 'helm' ? 0.25 : 0.41 * sin(PI * v) - 0.15 * cos(PI * u);
    glow = ARMS[id].color;
    if (n === 1) gun = mix(gun, -2.24, smooth((u - 0.83) / 0.17));
    if (a === 'spin') gun += 0.36 * rangeEase(u, 0.84, 1);
  }
  let gx = title ? 23 : swing ? 25 + 13 * sin(PI * strokeTiming) : lsword && a === 'counter' ? 34 : 17;
  let gy = swing ? -25 : a === 'counter' ? -12 : -29;
  if (title && id < 2) {
    gy = -23;
    gun -= 0.06;
  }
  if (id === 4) {
    gx = title ? 49 : 42;
    gy = -38;
  }
  if ((id === 2 || id === 5) && title) {
    gx = 29;
    gy = -19;
  }
  if (a === 'mount') gy = -13;
  return { gun, gx, gy, lean, down, charge, glow, swing, draw };
}
const poseFields = (
  'hip waist lean spin rise gun gx gy size tuck pelvis twist breathe nod crest pend ' +
  'nx ny na fx fy fa nsx nsy fsx fsy nwx nwy fwx fwy second drink salute front crouch shield'
).split(' ');
function sampleHunter(h, title, m) {
  const a = h.action,
    u = clamp(h.at / h.duration),
    id = h.weapon || 0,
    fainting = !title && a === 'faint',
    finish = !title && (fainting || session.mode === 'ending' || session.mode === 'result'),
    finishPhase = fainting ? u : clamp((2.18 - session.finishTime) / 2.18),
    win = finish && h.hp > 0;
  const k = weaponPose(h, title, m),
    swing = k.swing;
  const phase = m.cycle,
    rad = phase * TAU,
    beat = rad * 2;
  const breathe = sin(session.time * 2.92),
    air = h.y < 0,
    vy = clamp((h.vy || 0) / 740, -1, 1);
  const flow = title || finish ? 0 : m.gait,
    fast = m.fast,
    pace = m.pace;
  const walk = flow * (a === 'rest' ? 1 : 0);
  const pump = cos(rad - 0.26) * walk,
    beatY = cos(beat - 1.26);
  const crouch = windowEase(u, 0, 0.25, 0.77, 1),
    sip = windowEase(u, 0.07, 0.45, 0.69, 0.98);
  const roll = a === 'roll',
    reel = a === 'hurt';
  const sink =
    m.impact *
    (windowEase(m.landTime, 0, 0.056, 0.06, 0.206) * 15 -
      2.3 * windowEase(m.landTime, 0.12, 0.22, 0.22, 0.33));
  const attack = swing ? sin(PI * u) : 0;
  let lean = k.lean + (title ? 0.013 : 0.022) * sin(session.time * 2.92 - 0.67);
  let hip = -1.5 + 1.25 * sin(session.time * 1.46) + flow * 1.12 * sin(beat - 0.53);
  let waist = -57 + k.down + breathe * (1.32 - flow) + sink;
  let nod = 0.026 * sin(session.time * 2.92 - 0.93),
    twist = 1.72 * sin(session.time * 1.46);
  let spin = 0,
    rise = 0,
    tuck = 0,
    front = 0,
    salute = 0;
  let { gun, gx, gy } = k;
  let size = title && id === 3 ? 0.86 : 1,
    drink = 0,
    shield = id === 5 ? 1 : 0;
  if (!title) {
    waist += flow * (2.4 + (3.4 + 1.65 * pace + 1.62 * fast) * beatY) + m.brake * 10 + m.turn * 6;
    hip += -5.5 * m.launch + 6 * m.brake - 2.5 * flow;
    lean +=
      m.posture * (a === 'charge' ? 0.28 : 1) +
      flow * 0.052 * sin(beat - 0.37) +
      m.turn * 0.095 +
      sink * 0.009;
    nod += -0.065 * flow * sin(beat - 1.16) - 0.045 * m.brake;
    twist += pump * 5.4 + 3 * m.turn;
  }
  const lift = air ? m.flight : 0;
  if (air && a !== 'mount' && a !== 'hook') {
    lean += lift * (a === 'plunge' ? 0.32 : 0.14 + vy * 0.14);
    waist += lift * (3 - 2 * vy);
    hip -= 3 * lift;
    nod -= 0.12 * lift * (1 - vy);
  }
  // Shift the hips into the strike and let the stance catch the weight.
  if (swing) {
    hip += 10 * attack - 3.2;
    twist += 7 * sin(PI * (u - 0.27) * 2);
    nod -= 0.14 * attack;
  }
  if (a === 'tackle') {
    hip += 11 * crouch;
    twist -= 6 * crouch;
  }
  if (a === 'hone' || a === 'set') {
    waist = -56 + 25 * crouch + 1.7 * sin(13 * h.at) * crouch;
    lean = 0.06 + crouch * (a === 'set' ? 0.65 : 0.4);
    nod = 0.35 * crouch;
    hip -= 9 * crouch;
  }
  if (a === 'drink') {
    waist += 4 * sin(PI * u * 2);
    lean = -0.23 * sip + 0.09 * sin(u * TAU);
    nod = -0.26 * sip;
    drink = sip;
  }
  if (a === 'hook' || a === 'mount') {
    twist = 6;
    nod = -0.23;
  }
  if (reel) {
    const flinch = windowEase(u, 0, 0.105, 0.23, 0.65),
      recover = windowEase(u, 0.39, 0.7, 0.74, 1);
    const dir = (Math.sign(h.vx) || -h.f) * h.f;
    hip = dir * (flinch * 9 - recover * 5);
    lean = dir * ((h.heavy ? 0.84 : 0.58) * flinch - 0.43 * recover);
    waist = -55 + recover * (h.heavy ? 26 : 15) + flinch * 2;
    nod = dir * (flinch * 0.35 - 0.3 * recover);
    twist = -5 * flinch;
    gun = -2.08 + 0.86 * flinch - 0.62 * recover;
  }
  if (roll) {
    // Bend, plant a glove, fold the heels to the hips, rotate, then push up.
    tuck = windowEase(u, 0, 0.23, 0.72, 1);
    const windup = windowEase(u, 0, 0.125, 0.16, 0.29),
      brace = windowEase(u, 0.67, 0.84, 0.87, 1);
    spin = TAU * rangeEase(u, 0.084, 0.88) * (h.rollF === -h.f ? -1 : 1);
    hip = -24 * tuck + windup * 10 + brace * 9;
    waist = -56 + 30 * tuck + 8 * brace + 6 * windup;
    lean = 0.02 + 1.02 * tuck + 0.16 * windup - 0.44 * brace;
    nod = 0.93 * tuck;
    twist = -5 * tuck;
    rise =
      -11 * windowEase(u, 0.065, 0.164, 0.185, 0.24) -
      7 * windowEase(u, 0.16, 0.27, 0.63, 0.8) -
      9 * windowEase(u, 0.68, 0.81, 0.84, 0.955);
  }
  if (finish) {
    const t = finishPhase;
    spin = 0;
    twist = 0;
    hip = 0;
    nod = 0;
    rise = 0;
    if (win) {
      const dip = windowEase(t, 0, 0.158, 0.19, 0.32);
      salute = rangeEase(t, 0.18, 0.4);
      front = rangeEase(t, 0.025, 0.285);
      lean = 0.33 * dip - 0.055 * salute;
      waist = -55 + 14 * dip - 3 * salute + 2 * sin(19 * t) * salute;
      nod = 0.16 * dip - 0.09 * salute;
      hip = -3 * dip;
      twist = 5 * front;
    } else {
      const fall = rangeEase(t, 0.09, 0.53);
      lean = -0.32 * (1 - fall) + 1.015 * fall + 0.07 * sin(t * 10) * fall;
      nod = 0.4 * fall;
      waist = -47 + 24 * fall;
      hip = -10 * fall;
      twist -= 5 * fall;
      if (fainting) {
        const ground = rangeEase(t, 0.39, 0.94);
        spin = 1.4 * ground;
        rise = 29 * ground;
        lean *= 1 - ground;
      }
    }
  }
  function legPose(near) {
    const side = near ? -1 : 1;
    let x = side * (title ? 10.5 : 13.3),
      lift = 0,
      angle = 0;

    if (flow > 0.001 && h.y === 0) {
      const foot = footPath(h, m, near, cycleAt(phase + (near ? 0 : 0.5)), m.stride);
      x = mix(x, foot.x, flow);
      lift = foot.lift * flow;
      angle = flow * foot.angle;
    } else if (!title) m.contact[near ? 0 : 1] = null;
    if (air) {
      const thrust = clamp(0.56 - vy * 0.47);
      let ahead = near ? -1 : 1;
      if (a === 'plunge') ahead = -ahead;
      const fx = ahead * (17 + 8 * thrust) - 6 * thrust;
      x = mix(x, fx, m.flight);
      lift = m.flight * (ahead < 0 ? 12 + 8 * thrust : 6 + 12 * thrust);
      angle = m.flight * (ahead < 0 ? 0.78 + 0.33 * thrust : -0.31 + 0.31 * vy);
    }
    if (!air && swing) {
      x += side * (9 + 9 * attack);
      lift += near ? 0 : 8 * windowEase(u, 0, 0.14, 0.15, 0.33);
      angle += near ? 0.45 * attack : -0.07 * attack;
    }
    if (!air && ['guard', 'counter', 'tackle', 'charge'].includes(a)) {
      x += side * 10 * (1 - flow);
      if (near) angle += 0.22 * (1 - flow);
    }
    if (a === 'hone' || a === 'set') {
      x = mix(x, near ? -36 : 18, crouch);
      angle = near ? 1.03 * crouch : 0;
      lift = 0;
    }
    if (a === 'mount' || a === 'hook') {
      x = near ? -26 : 22;
      lift = near ? 6 : 2;
      angle = near ? 0.58 : 0.26;
    }
    if (reel) {
      const kick = windowEase(u, 0, 0.26, 0.42, 0.79);
      x = mix(x, near ? -18 : 36, kick);
      angle = mix(angle, near ? 0.88 : -0.33, kick);
      lift = mix(lift, near ? 11 : 7, kick);
      if (!air) lift = 0;
    }
    if (roll) {
      const reach = windowEase(u, 0.6, 0.78, 0.83, 1);
      x = mix(x, near ? -40 : -18, tuck) + reach * (near ? 23 : 36);
      angle = mix(angle, near ? 1.27 : 0.65, tuck) - 0.65 * reach;
      lift = near ? 6 * tuck : 1.5 * tuck;
    }
    if (finish) {
      const r = rangeEase(finishPhase, 0.04, 0.49);
      x = win ? side * (12 + 4 * front) : mix(13 * side, near ? -35 : 23, r);
      lift = 0;
      angle = win ? 0 : near ? r * 1.05 : 0;
    }
    const y = -soleHeight(angle) - lift;
    return { x, y, angle };
  }
  const n = legPose(true),
    f = legPose(false);
  // The leading hip rotates toward the reach, keeping both strides symmetric.
  const pelvis = mix(5.3, -5.4 * cos(rad + 0.48), flow);
  // Keep the center of gravity within leg reach as the lead heel comes down.
  if (!roll && !air && !finish) {
    for (const side of [-1, 1]) {
      const foot = side === -1 ? n : f;
      const dx = foot.x - (hip + side * pelvis);
      const limit = foot.y - Math.sqrt(max(420, 55.5 ** 2 - dx * dx));
      if (limit > waist - 3) {
        const blend = clamp((limit - waist + 3) / 6);
        waist = mix(waist, limit, blend) + 3 * blend * (1 - blend);
      }
    }
  }

  const rest = a === 'rest';
  const stowed = h.sheathed || ['drink', 'hook', 'set'].includes(a) || roll || finish;
  const loose = stowed ? 1 : rest ? clamp(walk + lift * 0.8) : 0;
  if (!title && rest) {
    const load = id === 3 || id === 0 ? 1 : 0.58;
    const bob = sin(beat - 0.95);
    // A drawn weapon rides the far hand. Its mass lags the upward step.
    gx += walk * (9 + 6 * cos(rad)) + (1 - flow) * sin(session.time * 2.92 - 0.64) * 1.7;
    gy += walk * (6 - 3 * bob) + 2.3 * sin(session.time * 2.92 - 1.18) * (1 - flow);
    gun += walk * (load * (0.104 * bob + 0.13 * cos(rad + 0.2)) - 0.14) + 0.12 * lift;
    if (id === 4) {
      gx -= walk * 10;
      gy += walk * 4;
    }
  }
  if (title) {
    gx += 1.23 * sin(session.time * 2.92 - 0.68);
    gy += 1.8 * sin(session.time * 2.92 - 1);
    gun += 0.024 * sin(session.time * 2.92 - 0.31);
  }
  if (stowed) {
    gx = -16;
    gy = -15;
    gun = lean - 2.04 - 0.66 * flow + 0.048 * sin(beat - 1.1) * flow;
    size = 0.82;
    if (id === 4) {
      gun = lean - 0.42 - 0.5 * flow;
      gx = -31;
      gy = -20;
      size = 0.76;
    }
    if (roll) {
      gun = lean - 2.28;
      gx = -18;
      gy = -13;
      size = 0.8 - 0.49 * tuck;
    }
    if (finish) {
      gun = lean - 2.23;
      size = win ? 0.69 : 0.58;
    }
    shield = 0;
  }
  if (a === 'hone') {
    gx = 18;
    gy = -8;
    gun = 0.13 - 0.12 * crouch;
  }
  if (reel && !finish) {
    gx = 19 - 4 * lean;
    gy = -21 - 8 * lean;
    size = 0.85;
  }
  const blade = gun - lean;
  const nsx = -11 - twist,
    nsy = -28.5 + 1.62 * sin(rad * 2 - 0.4) * walk - 2 * salute;
  const fsx = 12 + twist,
    fsy = -27.5 + 0.98 * sin(rad * 2 - 1.6) * walk - 2 * salute;
  function freeArm(near) {
    const sign = near ? -1 : 1;
    const s = near ? nsx : fsx,
      t = near ? nsy : fsy;
    const swing = cos(rad + 0.38) * sign;
    const stride = flow * (0.56 + 0.34 * pace + 0.21 * fast);
    const relaxed = near ? -0.38 : 0.03;
    // Independently swing the upper arm and curl the elbow; hands lag by 1/12 cycle.
    const upper =
      mix(relaxed, -0.47, flow) +
      swing * stride +
      0.085 * sin(session.time * 2.92 - 0.51) * sign +
      lean * 0.8;
    const curl =
      0.49 +
      0.115 * sin(session.time * 2.92 - 1.31) * sign +
      flow * (0.49 + 0.15 * pace + 0.17 * fast + 0.26 * swing + 0.17 * sign * sin(rad));
    const wrist = upper + curl;
    return [s + 23 * sin(upper) + 20 * sin(wrist), t + 23 * cos(upper) + 20 * cos(wrist)];
  }
  let [ax, ay] = freeArm(true),
    [bx, by] = freeArm(false);
  let nwx = gx - 17 * size * cos(blade),
    nwy = gy - 17 * size * sin(blade);
  let fwx = gx - 4 * size * cos(blade),
    fwy = gy - 4 * size * sin(blade);
  let second = gun + 2.57;
  if (id === 4 && !stowed) {
    const pulling = 30 + 39 * k.draw;
    nwx = gx - pulling * cos(blade);
    nwy = gy - pulling * sin(blade);
    fwx = gx;
    fwy = gy;
  }
  if (id === 2 && !stowed) {
    second = swing ? gun + 2.57 : mix(-3.37, -2.46 + 0.47 * cos(rad), walk);
    fwx = nwx;
    fwy = nwy;
    nwx = mix(-13, ax, loose);
    nwy = mix(-1, ay, loose);
  } else if (id === 5 && !stowed) {
    fwx = nwx;
    fwy = nwy;
    nwx = a === 'guard' ? 23 : mix(-4, ax, loose);
    nwy = a === 'guard' ? -19 : mix(-10, ay, loose);
    if (a !== 'guard') shield = 0.74;
  } else {
    nwx = mix(nwx, ax, loose);
    nwy = mix(nwy, ay, loose);
  }
  if (stowed) {
    fwx = bx;
    fwy = by;
  }
  if (air && rest) {
    nwx = mix(nwx, -25 + vy * 13, lift);
    nwy = mix(nwy, -7 - 12 * vy, lift);
    if (stowed) {
      fwx = mix(fwx, 46, lift);
      fwy = mix(fwy, -35 + vy * 12, lift);
    }
  }
  if (a === 'hook') {
    nwx = 33;
    nwy = -45;
    fwx = 37;
    fwy = -39;
  }
  if (a === 'drink') {
    nwx = mix(9, 27, smooth(2 * sip));
    nwy = mix(6, -49, sip);
    fwx = 16 + 8 * sip;
    fwy = -12 + 6 * sip;
  }
  if (a === 'hone') {
    nwx = 31 + 13 * sin(h.at * 15);
    nwy = -13 + 2 * sin(h.at * 15);
  }
  if (a === 'set') {
    nwx = 8 + 26 * crouch;
    nwy = 10 - 4 * crouch;
    fwx = 19;
    fwy = 3;
  }
  if (roll) {
    const plant = windowEase(u, 0, 0.1, 0.14, 0.225),
      push = windowEase(u, 0.72, 0.85, 0.88, 1);
    nwx = mix(ax, 16, tuck) + plant * 5;
    nwy = mix(ay, -40, tuck) + 21 * plant + 25 * push;
    fwx = mix(bx, 21, tuck);
    fwy = mix(by, -28, tuck) + 17 * plant + 19 * push;
  }
  if (finish && win) {
    const r = salute,
      wave = sin((2.18 - session.finishTime) * 13);
    nwx = -28 - r * (19 + wave * 4);
    nwy = 10 - r * (75 + wave * 4);
    fwx = 31 + r * (17 + wave * 4);
    fwy = 10 - r * (75 + wave * 4);
    gy = -16;
    gx = -15;
  }
  if (finish && !win) {
    nwx = 19;
    nwy = -2;
    fwx = 28;
    fwy = -5;
  }
  return {
    hip,
    waist,
    lean,
    spin,
    rise,
    gun,
    gx,
    gy,
    size,
    tuck,
    pelvis,
    twist,
    breathe,
    nod,
    crest: m.plume,
    pend: m.pend,
    nx: n.x,
    ny: n.y,
    na: n.angle,
    fx: f.x,
    fy: f.y,
    fa: f.angle,
    nsx,
    nsy,
    fsx,
    fsy,
    nwx,
    nwy,
    fwx,
    fwy,
    second,
    drink,
    salute,
    front,
    crouch,
    shield,
    stowed,
    id,
    glow: k.glow,
    draw: k.draw,
    charge: k.charge,
    swing,
    step: flow * cos(rad),
    action: a,
  };
}

export { motionState, sampleHunter, animateHunter, poseFields };
