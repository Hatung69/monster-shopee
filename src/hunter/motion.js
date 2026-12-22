import { charge as chargeTiming, movement } from '../content/balance.ts';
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
import { ARMS, bow, chargeBlade, dualBlades, greatSword, hammer, longSword, swings } from '../content/weapons.ts';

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
    stow: h.sheathed ? 1 : 0,
    demon: h.demon ? 1 : 0,
    animated: false,
    posture: 0,
    postureVel: 0,
    carry: 0,
    carryVel: 0,
    sway: 0,
    swayVel: 0,
    settle: 0,
    settleVel: 0,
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
  m.animated = true;
  const ending = h.action === 'faint' || session.mode === 'ending' || session.mode === 'result',
    footing = h.y === 0 && !ending;
  const travel = footing && ['rest', 'charge', 'draw'].includes(h.action);
  const speed = travel && dt > 0 ? min(movement.sprint, dist / dt) : 0;
  const accel = travel && dt > 0 ? (speed - m.speed) / dt : 0;
  const change = h.f !== m.f,
    braking = change || (travel && accel < -950 && m.speed > 75);
  const starting = travel && dist > 0.001 && speed > 18 && m.gait < 0.08 && m.speed <= 18;
  if (!footing || change || !travel) {
    m.contact[0] = m.contact[1] = null;
  }
  if (change) {
    // Exchange stance legs on a pivot, without delaying the requested attack direction.
    m.cycle = cycleAt(m.cycle + 0.5);
    m.turn = 1;
    const impulse = min(1, m.speed / 380);
    m.postureVel -= impulse * 3.4;
    m.swayVel -= impulse * 6.2;
    m.carryVel -= impulse * 5.2;
    m.after.length = 0;
    m.bladeTrail = null;
  }
  if (braking && travel && m.speed > 85) {
    const brakeGoal = change
      ? min(1, m.speed / 440)
      : min(1, clamp(-accel / 4400) * clamp(m.speed / 360));
    m.brake = max(m.brake, brakeGoal);
  }
  if (travel && !change && accel > 1050) m.launch = max(m.launch, clamp(accel / 5000));
  if (m.y < 0 && h.y === 0 && !ending) {
    m.landTime = 0;
    m.impact = clamp(-m.y / max(dt, 1e-5) / 610, 0.42, 1.3);
    m.carryVel += m.impact * 4.2;
  } else m.landTime += dt;
  m.brake *= Math.exp(-dt * 10.5);
  m.turn *= Math.exp(-dt * 12.5);
  m.launch *= Math.exp(-dt * 8.5);
  m.speed = speed;
  // Accumulate cloth phase to avoid a phase jump on sudden speed changes.
  h.scarf = easeTo(h.scarf || 0, clamp(speed / 416 + feedback.wind * 0.6), 7, dt);
  m.cloth = (m.cloth + dt * (4.4 + 2.2 * h.scarf)) % TAU;
  m.gait = easeTo(m.gait, rangeEase(speed, 6, 100), travel ? 23 : 32, dt);
  m.pace = easeTo(m.pace, rangeEase(speed, 89, 300), 16, dt);
  m.fast = easeTo(m.fast, rangeEase(speed, 362, 646), 15, dt);
  m.flight = easeTo(m.flight, h.y < 0 ? 1 : 0, h.y < 0 ? 21 : 43, dt);
  const stowGoal =
    h.sheathed || ['drink', 'hook', 'set'].includes(h.action) || h.action === 'roll' || ending ? 1 : 0;
  if (h.action === 'rest' && !ending) {
    m.stow = easeTo(m.stow, stowGoal, stowGoal > m.stow ? 11.5 : 19, dt);
    if (abs(m.stow - stowGoal) < 0.002) m.stow = stowGoal;
  } else {
    m.stow = stowGoal;
  }
  m.demon = easeTo(m.demon || 0, h.demon ? 1 : 0, 14, dt);
  const stride = 102 + 77 * m.pace + 85 * m.fast;
  if (travel && dist > 0.001) {
    if (starting) m.cycle = m.cycle > 0.25 && m.cycle < 0.75 ? 0.51 : 0.01;
    m.cycle = cycleAt(m.cycle + dist / stride);
  }
  m.stride = stride;
  h.stepPhase = m.cycle * TAU;
  const beat = m.cycle * TAU;
  const id = h.weapon || 0;
  const heavy = id === 0 || id === 3;
  const drawnPosture = heavy
    ? 0.12 + 0.12 * m.pace
    : id === 1
      ? 0.13 + 0.155 * m.pace
      : id === 2
        ? 0.14 + (0.18 + 0.13 * m.demon) * m.pace
        : id === 4
          ? 0.08 + 0.1 * m.pace
          : 0.11 + 0.125 * m.pace;
  const stowPosture = 0.095 + 0.1 * m.pace + 0.215 * m.fast;
  followJoint(
    m,
    'posture',
    m.gait * mix(drawnPosture, stowPosture, m.stow) + m.launch * 0.15 - m.brake * 0.23,
    21,
    dt,
  );
  followJoint(
    m,
    'carry',
    m.gait * (0.58 * sin(2 * beat - 1.35) + 0.36 * cos(beat + 0.15)) +
      m.launch * 0.65 -
      m.brake * 0.85 +
      0.6 * clamp((h.vy || 0) / 760, -1, 1),
    heavy ? 15 : id === 2 || id === 4 ? 23 : 19,
    dt,
  );
  followJoint(m, 'sway', m.launch * 0.5 - m.brake * 0.85, 18, dt);
  followJoint(m, 'settle', m.brake * 8.5 + m.turn * 5.2 + m.launch * 2.8, 22, dt);
  followJoint(
    m,
    'plume',
    m.gait * (0.15 + 0.12 * m.fast + 0.095 * sin(2 * beat - 0.3)) +
      0.22 * clamp((h.vy || 0) / 760, -1, 1) -
      0.14 * m.sway +
      feedback.wind * 0.18,
    20,
    dt,
  );
  followJoint(
    m,
    'pend',
    m.gait * (0.28 * sin(beat - 0.65) + 0.22 * m.fast) -
      0.36 * m.brake +
      0.18 * m.sway +
      0.13 * sin(session.time * 3.5),
    20,
    dt,
  );
  m.x = h.x;
  m.y = h.y;
  m.f = h.f;
  const tag = ending
    ? h.hp > 0
      ? 'win'
      : 'loss'
    : h.action + ':' + h.weapon + (h.action === 'pound' ? ':' + h.combo : '');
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
              : h.action === 'counter' ||
                  h.action === 'iai' ||
                  h.action === 'dbCounter' ||
                  h.action === 'spine'
                ? 0.047
                : h.action === 'twin'
                  ? 0.052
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
      const to = target[prop],
        v = m.from[prop] ?? to;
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
  if (h.ls || m.bladeTrail) recordLongSwordTrail(h, m, target);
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
    heavyDrawn = (1 - (m.stow ?? (h.sheathed ? 1 : 0))) * (h.weapon === 0 || h.weapon === 3 ? 1 : 0),
    reach = 22 + 5 * pace + 6 * fast - 1.5 * heavyDrawn,
    pitchScale = 0.76 + 0.24 * pace + 0.12 * fast;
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
      if (session.mode === 'play' && m.gait > 0.91 && phase < 0.14 && h.y === 0 && m.speed > 185) {
        if (m.fast > 0.45) footfallFX(plant.world, h.f);
        else if (!feedback.lowFX) dust(plant.world, 2);
      }
    }
    plant.phase = phase;
    x = clamp((plant.world - h.x) * h.f, -reach - 4, reach + 4);
    const s = phase / span;
    angle = (-0.17 * (1 - rangeEase(s, 0, 0.28)) + 0.63 * rangeEase(s, 0.58, 1)) * pitchScale;
  } else {
    m.contact[slot] = null;
    const r = (phase - span) / (1 - span),
      sweep = stride - 2 * reach;
    const back = -reach - 6 - 5 * pace - 5.5 * fast,
      front = reach + 3 + 2.5 * fast;
    const ext = 0.21,
      pass = 0.63,
      kick = 0.89;
    if (r < ext) x = curve(r / ext, -reach, back, -sweep * ext, 0);
    else if (r < pass) x = curve((r - ext) / (pass - ext), back, -3, 0, 159 * (pass - ext));
    else if (r < kick) x = curve((r - pass) / (kick - pass), -3, front, 159 * (kick - pass), 0);
    else x = curve((r - kick) / (1 - kick), front, reach, 0, -sweep * (1 - kick));
    lift = gaitTrack(r, heelRise) * (5.8 + 7.8 * pace + 7.2 * fast - 2.2 * heavyDrawn);
    angle = gaitTrack(r, bootPitch) * pitchScale;
  }
  return { x, lift, angle };
}

function greatSwordPose(h, u) {
  const { action, level } = h;
  const color = greatSword.chargeColors[level];
  if (action === 'charge') {
    const t = h.charge || 0;
    const load =
      (rangeEase(t, 0, chargeTiming.first) +
        rangeEase(t, chargeTiming.first, chargeTiming.second) +
        rangeEase(t, chargeTiming.second, chargeTiming.full)) /
      3;
    return {
      gun: mix(-2.25, -3.12, load),
      gx: mix(9, -15, load),
      gy: mix(-31, -36, load),
      lean: mix(-0.1, -0.48, load),
      down: 7 + 15 * load,
      glow: t > chargeTiming.over ? greatSword.chargeColors[2] : color,
      load,
      graze: rangeEase(t, chargeTiming.full, chargeTiming.full + 0.115),
      strike: 0,
      settle: 0,
      tackle: 0,
    };
  }
  if (action === 'tackle') {
    const tackle = windowEase(u, 0.055, 0.34, 0.63, 0.98);
    return {
      gun: mix(-2.58, -3.17, tackle),
      gx: mix(8, -20, tackle),
      gy: mix(-25, -14, tackle),
      lean: mix(0.12, 0.76, tackle),
      down: 7 + 19 * tackle,
      glow: null,
      load: 0,
      graze: 0,
      strike: 0,
      settle: 0,
      tackle,
    };
  }
  if (action === 'plunge') {
    // Guillotine Falling Cleave: raises the colossal blade high overhead then drives it straight down.
    const raise = smooth(u / 0.08);
    const cleave = smooth((u - 0.05) / 0.14);
    return {
      gun: u < 0.06 ? mix(-2.1, -2.72, raise) : mix(-2.72, 0.92, cleave),
      gx: u < 0.06 ? mix(14, 4, raise) : mix(4, 34, cleave),
      gy: u < 0.06 ? mix(-32, -52, raise) : mix(-52, -16, cleave),
      lean: u < 0.06 ? mix(-0.1, -0.26, raise) : mix(-0.26, 0.62, cleave),
      down: u < 0.06 ? 4 : mix(4, 18, cleave),
      glow: greatSword.chargeColors[1],
      load: 0,
      graze: 0,
      strike: 0,
      settle: 0,
      tackle: 0,
      bladeGrowth: 0.08 * cleave,
    };
  }
  if (action === 'slash' || action === 'judgment') {
    const art = action === 'judgment';
    const { judgment } = greatSword;
    const hit = art ? judgment.hit : greatSword.slash[level].hit;
    const start = hit - (art ? judgment.strikeSpan : 0.23);
    const lift = art ? rangeEase(u, 0.03, 0.25) : 1;
    const drawBack = art ? rangeEase(u, 0.24, start - 0.045) : 0;
    const strike = rangeEase(u, start, hit);
    const settle = rangeEase(u, hit + (art ? 0.16 : 0.145), 1);
    return {
      gun: art ? mix(-2.49, -1.92, lift) - 0.84 * drawBack : [-2.28, -2.52, -2.92, -3.14][level],
      gx:
        mix(art ? mix(17, 18, lift) - 21 * drawBack : 6 - 6 * level, art ? 37 : 27 + 2 * level, strike) -
        15 * settle,
      gy:
        mix(art ? mix(-31, -66, lift) + 8 * drawBack : -34, art ? -24 : -18 - level, strike) -
        4 * settle,
      lean:
        mix(
          art ? -0.19 - 0.19 * lift - 0.19 * drawBack : -0.12 - 0.1 * level,
          art ? 0.82 : 0.43 + 0.08 * level,
          strike,
        ) *
        (1 - settle),
      down: (art ? 22 : 10 + 4 * level) * strike * (1 - settle) + 6 * drawBack * (1 - strike),
      glow: art ? '#ff2446' : level === 0 ? greatSword.quickSlashColor : color,
      load: 0,
      graze: !art && level === 3 ? 1 : 0,
      strike,
      settle,
      tackle: 0,
      bladeGrowth: art ? judgment.bladeGrowth * windowEase(u, 0.075, 0.52, hit, 0.96) : 0,
    };
  }
  return null;
}

function longSwordPose(h, u) {
  const a = h.action;
  const color = longSword.palette[a === 'helm' ? h.level : h.spirit].mid;
  if (a === 'slash' || a === 'spirit') {
    const hit = longSword.roundslash.hit;
    if (a === 'spirit' || h.combo === 3) {
      const start = 0.115;
      const wind = rangeEase(u, 0, start);
      const sweep = rangeEase(u, start, 0.39);
      const settle = rangeEase(u, 0.54, 0.98);
      const load = wind * (1 - sweep);
      const drive = sweep * (1 - settle);
      const turn = sin(sweep * PI);
      return {
        gun: mix(mix(-2.23, 0.11 + 0.16 * turn, wind), -2.23, settle),
        bladeYaw: 1 - 2 * load,
        gx: 17 - 42 * load + 39 * drive,
        gy: -23 + 9 * load + 13 * drive + 11 * turn,
        lean: -0.32 * load + 0.6 * drive,
        down: 15 * load + 16 * drive,
        pivot: drive - load,
        glow: color,
        swing: true,
        flat: true,
        ribbon: u > start && u < 0.51 ? 128 : 0,
      };
    }
    const rising = h.combo === 2;
    const start = rising ? 0.215 : 0.13;
    const end = rising ? 0.5 : 0.43;
    const wind = rangeEase(u, 0, start);
    const cut = rangeEase(u, start, rising ? end : hit + 0.065);
    const settle = rangeEase(u, rising ? 0.54 : 0.49, 0.98);
    const load = wind * (1 - cut);
    const drive = rangeEase(u, start, hit + 0.055) * (1 - settle);
    const pivot = drive - 0.72 * load;
    const follow = rising ? 0 : rangeEase(u, hit + 0.055, end) * 0.15;
    const from = rising ? 0.68 : -2.6;
    const to = rising ? -1.92 : 0.3;
    const ready = rising ? 0.48 : -2.24;
    const rest = h.combo === 1 && a === 'slash' ? 0.49 : -2.23;
    return {
      gun: mix(mix(mix(ready, from, wind), to, cut) + follow, rest, settle),
      gx: 19 - 33 * load + 23 * drive,
      gy: -24 + (rising ? -23 : 15) * drive + (rising ? 11 : -9) * load,
      lean: 0.56 * drive - 0.34 * load,
      down: 13 * load + (rising ? -8 : 16) * drive,
      pivot,
      glow: color,
      swing: true,
      ribbon: u > start && u < end ? (rising ? 87 : 96) : 0,
    };
  }
  if (a === 'counter' || a === 'iai') {
    const ready = a === 'counter' ? rangeEase(u, 0, 0.36) : 1;
    const draw = a === 'iai' ? rangeEase(u, 0.01, longSword.iai.dashEnd * 0.92) : 0;
    const settle = a === 'iai' ? rangeEase(u, 0.53, 0.98) : 0;
    const crouch = ready * (1 - draw) + 0.42 * draw * (1 - settle);
    return {
      gun: mix(mix(-2.22 - 0.77 * ready, 0.17, draw), -2.22, settle),
      gx: mix(mix(17 - 28 * ready, 55, draw), 17, settle),
      gy: mix(mix(-29 + 19 * ready, -22, draw), -29, settle),
      lean: (0.34 * ready + 0.49 * draw) * (1 - settle),
      down: 28 * crouch,
      saya: ready * (1 - draw),
      pivot: draw * (1 - settle),
      glow: a === 'counter' ? null : color,
      swing: a === 'iai',
      ribbon: draw > 0.24 && u < 0.44 ? 113 : 0,
    };
  }
  if (a === 'helm') {
    const { dive, diveSpan } = longSword.helm;
    const start = dive - 0.022;
    const lift = windowEase(u, 0, 0.28, start, dive + diveSpan * 0.75);
    const cut = rangeEase(u, start, dive + diveSpan * 0.82);
    const settle = rangeEase(u, 0.77, 0.99);
    const landing = cut * (1 - settle);
    return {
      gun: mix(mix(-2.22 - 0.87 * lift, 2.06, cut), -2.22, settle),
      gx: 17 - 41 * lift + 41 * landing,
      gy: -29 - 22 * lift + 20 * landing,
      lean: -0.48 * lift + 0.79 * landing,
      down: 37 * landing,
      pivot: landing,
      lift,
      glow: color,
      swing: true,
      ribbon: u > start && u < dive + diveSpan + 0.07 ? 147 : 0,
    };
  }
  if (a === 'plunge') {
    // Crescent Moon Plunging Draw: quick overhead samurai coil into a sleek diagonal diving cut.
    const coil = smooth(u / 0.045);
    const cut = smooth((u - 0.035) / 0.16);
    return {
      gun: u < 0.04 ? mix(-1.45, -2.35, coil) : mix(-2.35, 1.38, cut),
      gx: u < 0.04 ? mix(18, 6, coil) : mix(6, 38, cut),
      gy: u < 0.04 ? mix(-34, -48, coil) : mix(-48, -14, cut),
      lean: u < 0.04 ? mix(0.05, -0.22, coil) : mix(-0.22, 0.64, cut),
      down: 14 * cut,
      pivot: cut,
      glow: color,
      swing: true,
      ribbon: 132,
    };
  }
  return null;
}

function dualBladesPose(h, u) {
  const a = h.action;
  const pal =
    a === 'dance' || a === 'spine' || h.demon ? dualBlades.palette.demon : dualBlades.palette.normal;
  if (a === 'twin') {
    const combo = clamp(h.combo || 1, 1, 4);
    if (combo === 1) {
      // Combo 1 — Low Fang Dash: deep crouched dash, sharp down-slash then low horizontal ankle sweep.
      const cut1 = rangeEase(u, 0.07, 0.31);
      const cut2 = rangeEase(u, 0.31, 0.58);
      const settle = rangeEase(u, 0.72, 1);
      const drive1 = cut1 * (1 - settle);
      const drive2 = cut2 * (1 - settle);
      return {
        gun: mix(mix(-1.92, 0.82, cut1), 0.12, settle),
        second: mix(mix(2.55, -0.18, cut2), -3.28, settle),
        gx: mix(mix(12, 40, cut1), 18, settle),
        gy: mix(mix(-38, 2, cut1), -26, settle),
        nwx: mix(mix(-14, 42, cut2), -12, settle),
        nwy: mix(mix(8, -2, cut2), -2, settle),
        lean: (0.54 * drive1 + 0.08 * drive2) * (1 - settle),
        down: (21 * drive1 + 4 * drive2) * (1 - settle),
        twist: (16 * drive1 - 18 * drive2) * (1 - settle),
        hip: (12 * drive1 + 5 * drive2) * (1 - settle),
        spin: 0,
        rise: 0,
        tuck: 0,
        glow: pal.mid,
        swing: true,
      };
    }
    if (combo === 2) {
      // Combo 2 — Skyward Double Uppercut: low coil springing high overhead with arched back.
      const coil = windowEase(u, 0, 0.14, 0.18, 0.36);
      const rise1 = rangeEase(u, 0.13, 0.41);
      const rise2 = rangeEase(u, 0.32, 0.62);
      const settle = rangeEase(u, 0.74, 1);
      const lift = windowEase(u, 0.16, 0.42, 0.56, 0.88);
      return {
        gun: mix(mix(1.32, -2.28, rise2), 0.12, settle),
        second: mix(mix(1.48, -1.96, rise1), -3.28, settle),
        gx: mix(mix(12, 30, rise2), 18, settle),
        gy: mix(mix(4, -60, rise2), -26, settle),
        nwx: mix(mix(-6, 22, rise1), -12, settle),
        nwy: mix(mix(12, -54, rise1), -2, settle),
        lean: (0.42 * coil - 0.36 * rise2) * (1 - settle),
        down: (22 * coil - 10 * rise2) * (1 - settle),
        twist: (-14 * coil + 18 * rise1 - 10 * rise2) * (1 - settle),
        hip: (8 * rise1 + 2 * rise2) * (1 - settle),
        spin: 0,
        rise: -42 * lift,
        tuck: 0,
        glow: dualBlades.prism[3].mid,
        swing: true,
      };
    }
    if (combo === 3) {
      // Combo 3 — Cyclone Rotor Spin: fast 720-degree horizontal twin-rotor tornado glide.
      const spinT = rangeEase(u, 0.05, 0.82);
      const rot = TAU * 2 * spinT;
      const active = windowEase(u, 0.03, 0.13, 0.72, 0.96);
      return {
        gun: -0.06 + 0.32 * sin(rot),
        second: -3.08 - 0.32 * sin(rot),
        gx: mix(18, 8 + 38 * cos(rot), active),
        gy: mix(-26, -20 + 6 * sin(rot), active),
        nwx: mix(-12, 4 - 38 * cos(rot), active),
        nwy: mix(-2, -16 - 6 * sin(rot), active),
        lean: 0.22 * active,
        down: 17 * active,
        twist: 22 * sin(rot) * active,
        hip: 10 * active,
        spin: 0,
        rise: -16 * sin(PI * spinT),
        tuck: 0,
        glow: dualBlades.prism[2].mid,
        swing: true,
      };
    }
    // Combo 4 — Aerial Flip -> Giant Crimson-Gold X-Slam Finisher.
    const flip = rangeEase(u, 0.05, 0.46);
    const hop = windowEase(u, 0.04, 0.22, 0.38, 0.54);
    const cleave = rangeEase(u, 0.5, 0.72);
    const settle = rangeEase(u, 0.78, 1);
    const drive = cleave * (1 - settle);
    return {
      gun: mix(mix(-2.15, 0.84, cleave), 0.12, settle),
      second: mix(mix(1.34, -2.02, cleave), -3.28, settle),
      gx: mix(mix(22, 46, cleave), 18, settle),
      gy: mix(mix(-34, -6, cleave), -26, settle),
      nwx: mix(mix(-16, 38, cleave), -12, settle),
      nwy: mix(mix(-14, -42, cleave), -2, settle),
      lean: (0.48 * hop + 0.64 * drive) * (1 - settle),
      down: (18 * hop + 24 * drive) * (1 - settle),
      twist: (-12 * hop + 20 * drive) * (1 - settle),
      hip: (-4 * hop + 16 * drive) * (1 - settle),
      spin: TAU * flip,
      rise: -34 * hop,
      tuck: 0.72 * hop,
      glow: cleave > 0.12 ? dualBlades.palette.demon.mid : dualBlades.prism[1].mid,
      swing: true,
    };
  }
  if (a === 'plunge') {
    // Spiral Crimson Drill Dive: high-speed tucked corkscrew spin with blades fanned as twin rotors.
    const tuck = smooth(u / 0.08);
    return {
      gun: -0.42,
      second: 2.72,
      gx: 24,
      gy: -22,
      nwx: -22,
      nwy: -18,
      lean: 0.68 * tuck,
      down: 22 * tuck,
      twist: 0,
      hip: -6 * tuck,
      spin: TAU * 3.4 * u,
      rise: -8 * tuck,
      tuck: 0.7 * tuck,
      glow: pal.mid,
      swing: true,
    };
  }
  if (a === 'dbCounter') {
    const ready = rangeEase(u, 0, 0.28);
    const hold = ready * (1 - rangeEase(u, 0.84, 1));
    return {
      gun: mix(0.12, -1.08, hold),
      second: mix(-3.28, 0.92, hold),
      gx: mix(18, 28, hold),
      gy: mix(-26, -24, hold),
      nwx: mix(-12, 16, hold),
      nwy: mix(-2, -16, hold),
      lean: 0.28 * hold,
      down: 22 * hold,
      twist: -9 * hold,
      hip: -5 * hold,
      spin: 0,
      rise: 0,
      tuck: 0,
      glow: pal.mid,
      swing: false,
    };
  }
  if (a === 'spine') {
    const { start, end: rideEnd } = dualBlades.spine;
    const vault = rangeEase(u, 0, start);
    const ride = clamp((u - start) / (rideEnd - start));
    const land = rangeEase(u, rideEnd, 1);
    const tuck = windowEase(u, 0.04, 0.14, 0.78, 0.94);
    return {
      gun: mix(-0.35, 0.12, land),
      second: mix(2.75, -3.28, land),
      gx: mix(24, 18, land),
      gy: mix(-24, -26, land),
      nwx: mix(-20, -12, land),
      nwy: mix(-18, -2, land),
      lean: 0.72 * tuck,
      down: 24 * tuck,
      twist: 0,
      hip: -8 * tuck,
      spin: TAU * (0.75 * vault + 5.25 * ride + smooth(land)),
      rise: -10 * tuck,
      tuck,
      glow: pal.mid,
      swing: true,
    };
  }
  if (a === 'dance') {
    // 360-degree omnidirectional prismatic whirl: blades continuously sweep both front & back.
    const { flurryStart, flurryEnd, finishAt } = dualBlades.dance;
    const ignite = windowEase(u, 0, 0.08, 0.1, 0.15);
    const flurry = windowEase(u, flurryStart - 0.03, flurryStart + 0.04, flurryEnd, flurryEnd + 0.05);
    const coil = windowEase(u, flurryEnd, finishAt - 0.04, finishAt - 0.01, finishAt + 0.05);
    const fin = rangeEase(u, finishAt - 0.04, finishAt + 0.06);
    const settle = rangeEase(u, finishAt + 0.08, 1);
    const drive = fin * (1 - settle);
    const beat = (u - flurryStart) * 44;
    const sw1 = cos(beat);
    const sw2 = sin(beat);
    const prism = dualBlades.prism[Math.floor(u * 18) % dualBlades.prism.length];
    return {
      gun: mix(mix(-0.2 + 2.4 * sw2, -2.32, coil), 0.36, fin) * (1 - settle) + 0.12 * settle,
      second: mix(mix(-2.9 - 2.4 * sw1, 1.38, coil), -2.76, fin) * (1 - settle) + -3.28 * settle,
      gx: mix(mix(42 * sw1, 10, coil), 46, fin) * (1 - settle) + 18 * settle,
      gy: mix(mix(-22 - 18 * sw2, -40, coil), -18, fin) * (1 - settle) + -26 * settle,
      nwx: mix(mix(-40 * sw1, -8, coil), -42, fin) * (1 - settle) + -12 * settle,
      nwy: mix(mix(-18 + 18 * sw2, 4, coil), -28, fin) * (1 - settle) + -2 * settle,
      lean: (0.42 * ignite + 0.24 * sw1 * flurry - 0.24 * coil + 0.16 * drive) * (1 - settle),
      down: (24 * ignite + (15 + 5 * Math.abs(sw2)) * flurry + 20 * coil + 12 * drive) * (1 - settle),
      twist: (22 * sw1 * flurry - 14 * coil + 16 * drive) * (1 - settle),
      hip: (6 * sw1 * flurry - 6 * coil + 4 * drive) * (1 - settle),
      spin: 0,
      rise: -10 * flurry - 16 * windowEase(u, flurryEnd + 0.02, finishAt - 0.01, finishAt + 0.05, 0.96),
      tuck: 0,
      glow: prism.mid,
      swing: true,
    };
  }
  return null;
}

function hammerPose(h, u) {
  const charge = h.action === 'charge';
  const golf = h.action === 'golf';
  const meteor = h.action === 'meteor';
  const combo = clamp(h.combo || 1, 1, 3);
  if (charge || golf) {
    // The head passes in front of the knees in depth, then climbs over the shoulder.
    const load = smooth(h.charge / hammer.golf.full);
    const turn = charge ? 0 : rangeEase(u, 0, hammer.golf.takeoff);
    const lift = charge ? 0 : rangeEase(u, hammer.golf.takeoff, 0.435);
    const reset = charge ? 0 : rangeEase(u, 0.62, 1);
    const push = sin(PI * lift);
    const brace = (1 - turn) * (0.72 + 0.28 * load);
    const scoop = sin(PI * turn);
    const pitch = 0.19 * brace + 0.125 * scoop - 2.88 * lift + 0.68 * reset;
    const dx = -cos(PI * turn) * cos(pitch);
    const dy = sin(pitch);
    return {
      gun: Math.atan2(dy, dx),
      projection: Math.hypot(dx, dy),
      backswing: 1 - turn,
      roll: -cos(PI * turn),
      floor: 0,
      sweep: charge ? 0 : -(turn * 0.45 + lift * 2.84) * (1 - rangeEase(u, 0.46, 0.71)),
      gx: 24 - 39 * brace + 10 * push - 8 * lift,
      gy: -32 - 19 * brace - 8 * scoop - 10 * lift,
      lean: 0.33 * brace + 0.52 * scoop + 0.27 * push - 0.38 * lift * (1 - reset),
      down: 16 * brace + 13 * scoop - 4 * push,
      shift: -12 * brace + 12 * push,
      twist: -11 * brace + 11 * push,
      rise: 0,
      glow: hammer.colors[h.level],
      charge,
      swing: !charge,
    };
  }
  if (h.action === 'plunge') {
    // Somersault Vaulting Crusher: full forward somersault spinning the maul squarely into the floor.
    const spin = TAU * smooth(u / 0.28);
    const drop = smooth((u - 0.05) / 0.16);
    return {
      gun: -2.42 + spin,
      floor: drop,
      turns: spin,
      sweep: 4.5 * (1 - rangeEase(u, 0.28, 0.5)),
      gx: mix(14, 30, drop),
      gy: mix(-42, -22, drop),
      lean: mix(-0.34, 0.64, drop),
      down: 18 * drop,
      shift: mix(-8, 14, drop),
      twist: mix(-8, 12, drop),
      rise: 0,
      glow: hammer.colors[0],
      swing: true,
      charge: false,
    };
  }
  const beat = hammer.combo[combo - 1];
  const hit = meteor ? hammer.meteor.hit : beat.hit;
  const start = hit - (meteor ? 0.15 : beat.drive);
  const load = rangeEase(u, 0, start - 0.035);
  const drive = rangeEase(u, start, hit) ** 1.45;
  const settle = rangeEase(u, hit + (meteor ? 0.09 : combo * 0.031), 1);
  const recoil = sin(PI * settle);
  const spin = meteor ? 2 * TAU * rangeEase(u, 0.035, 0.51) : 0;
  const back = meteor ? -3.26 : beat.draw;
  const windup = mix(-2.18, back, load);
  const weight = drive * (1 - settle);
  const coil = load * (1 - drive);
  const arc = meteor ? windowEase(u, 0.05, 0.22, 0.44, 0.55) : 0;
  const force = meteor ? 3 : combo;
  const press = weight * (1 + 0.24 * windowEase(u, hit, hit + 0.06, hit + 0.07, hit + 0.17));
  const hop = meteor ? 0 : windowEase(u, 0.09, start, start, hit);
  return {
    gun: mix(windup, -2.22, settle) + spin,
    floor: weight,
    turns: spin,
    sweep: 4.8 * arc - back * drive * (1 - rangeEase(u, hit + 0.025, hit + 0.25)),
    gx: 18 - (2 + 5 * force) * coil + 14 * weight + 7 * recoil,
    gy: -29 - 16 * coil - 10 * weight,
    lean: -0.17 * force * coil + (0.22 + 0.139 * force) * press,
    down: (meteor ? 15 : beat.sink) * press - 5 * coil,
    shift: -4 * force * coil + (4 + 2 * force) * weight,
    twist: -4 * force * coil + 9 * weight,
    rise: -[0, 0, 11, 39][force] * hop,
    glow: meteor ? '#ffdc78' : beat.color,
    swing: true,
    charge: false,
  };
}

function bowPose(h, u) {
  if (h.action === 'draw') {
    // Set the lead foot, turn the shoulders, then sink into the full draw.
    const set = rangeEase(h.at, 0, 0.14);
    const turn = rangeEase(h.at, 0.24, bow.secondDraw);
    const brace = rangeEase(h.at, 0.63, bow.fullDraw);
    return {
      draw: 0.34 * set + 0.32 * turn + 0.34 * brace,
      lean: 0.16 * set - 0.32 * turn + 0.22 * brace,
      sink: 6 * set - 5 * turn + 15 * brace,
      shift: 5 * set - 11 * turn + 3 * brace,
      twist: 3 * set + 6 * turn - 13 * brace,
      stance: 5 * set + 3 * turn + 6 * brace,
      kick: 0,
    };
  }
  const art = h.action === 'pierce';
  const loose = h.action === 'loose';
  const release = loose ? 0 : bow.release[h.action];
  const pull = loose ? 0 : rangeEase(u, 0, release * 0.85);
  const settle = 1 - rangeEase(u, release + 0.05, 1);
  const force = art ? 1.4 : loose ? 0.34 * h.level : 0.84;
  const kick = force * windowEase(u, release, release + 0.11, release + 0.14, 0.98);
  const brace = (loose ? force : pull) * settle;
  if (loose) {
    // Quick snap, shoulder follow-through, then a deep planted recoil.
    const snap = windowEase(u, 0, 0.12, 0.16, 0.61);
    const pivot = windowEase(u, 0.06, 0.25, 0.35, 0.86);
    if (h.level === 1)
      return {
        draw: 0,
        lean: 0.12 * snap,
        sink: 3 * snap,
        shift: 4 * snap,
        twist: -4 * snap,
        stance: 5 * settle,
        kick: 0.4 * snap,
      };
    if (h.level === 2)
      return {
        draw: 0,
        lean: -0.19 * kick,
        sink: 5 * settle,
        shift: -5 * pivot,
        twist: -11 * pivot,
        stance: 9 * settle,
        kick,
      };
    return {
      draw: 0,
      lean: 0.12 * settle - 0.36 * kick,
      sink: 16 * settle - 9 * kick,
      shift: -10 * kick,
      twist: -9 * settle + 15 * pivot,
      stance: 14 * settle,
      kick,
    };
  }
  return {
    draw: h.struck ? 0 : pull,
    lean: (art ? 0.25 : -0.12) * brace - 0.28 * kick,
    sink: (art ? 22 : 9) * brace - 6 * kick,
    shift: (art ? 8 : -3) * brace - 9 * kick,
    twist: 9 * brace - 14 * kick,
    stance: (art ? 16 : 10) * brace,
    kick,
  };
}

function chargeBladePose(h, u) {
  const a = h.action;
  if (!['cbCombo', 'guard', 'perfectCounter', 'plunge', 'saed'].includes(a)) return null;

  if (a === 'plunge') {
    // Aerial Shield Drop Slam: quickly snaps the giant horned shield face-down
    // so even a low jump slams squarely shield-first into the earth!
    const raise = smooth(u / 0.06);
    const drop = smooth((u - 0.04) / 0.1);
    return {
      gun: mix(-1.4, -2.58, smooth(u / 0.12)),
      gx: mix(8, -14, drop),
      gy: -26,
      lean: u < 0.05 ? mix(-0.08, -0.2, raise) : mix(-0.2, 0.52, drop),
      down: u < 0.05 ? 4 : mix(4, 20, drop),
      hip: u < 0.05 ? -6 * raise : mix(-6, 16, drop),
      twist: u < 0.05 ? -10 * raise : mix(-10, 16, drop),
      rise: 0,
      shield: mix(1.14, 1.34, smooth(u / 0.12)),
      shieldTilt: u < 0.05 ? mix(-0.15, -0.45, raise) : mix(-0.45, 1.42, drop),
      nwx: u < 0.05 ? mix(16, 22, raise) : mix(22, 32, drop),
      nwy: u < 0.05 ? mix(-22, -40, raise) : mix(-40, 8, drop),
      axe: false,
      bladeScale: 1,
      swing: true,
      glow: '#ffe878',
    };
  }

  if (a === 'guard') {
    const brace = smooth(u * 6);
    const perfect = h.at < chargeBlade.guard.perfectWindow;
    return {
      gun: mix(-0.85, -1.52, brace),
      gx: 10,
      gy: -22,
      lean: mix(0.14, 0.3, brace),
      down: mix(10, 21, brace),
      hip: -6 * brace,
      twist: 10 * brace,
      rise: 0,
      shield: perfect ? 1.24 : 1.16,
      shieldTilt: 0.12,
      nwx: 28,
      nwy: -20,
      axe: false,
      bladeScale: 1,
      swing: false,
      glow: perfect ? '#ffe878' : '#ffca44',
    };
  }

  if (a === 'perfectCounter') {
    // Heroic Aegis Judgment Discharge: locks horned shield upright across chest, drives
    // sword into shield core, then erupts heroically upward flaring sword skyward!
    const snap = smooth(u / 0.18);
    const flare = smooth((u - 0.12) / 0.26);
    const settle = smooth((u - 0.62) / 0.38);
    const hop = sin(PI * clamp(u / 0.56));
    return {
      gun: mix(mix(-1.52, -0.45, snap), -2.76, flare) + 1.2 * settle,
      gx: mix(16, -16, flare) + 18 * settle,
      gy: mix(-24, -48, flare) + 18 * settle,
      lean: mix(0.32, -0.3, flare) * (1 - 0.72 * settle),
      down: mix(24, 2, flare) * (1 - 0.65 * settle),
      hip: mix(-6, -14, flare) * (1 - 0.75 * settle),
      twist: mix(14, -24, flare) * (1 - 0.7 * settle),
      rise: -14 * hop,
      shield: mix(1.26, 1.38, snap) * (1 - 0.2 * settle),
      shieldTilt: mix(0.06, -0.18, flare) * (1 - 0.6 * settle),
      nwx: mix(26, 16, flare) - 4 * settle,
      nwy: mix(-20, -30, flare) + 12 * settle,
      axe: false,
      bladeScale: 1,
      swing: true,
      glow: '#ffe878',
    };
  }

  if (a === 'cbCombo') {
    const combo = clamp(h.combo || 1, 1, 3);
    if (combo === 1) {
      // Combo 1 — Heavy Overhead-to-Low Diagonal Sword Cleave.
      const wind = smooth(u / 0.26);
      const cut = smooth((u - 0.22) / 0.28);
      const settle = smooth((u - 0.68) / 0.32);
      return {
        gun: mix(mix(-0.24, -2.54, wind), 0.84, cut) - 0.72 * settle,
        gx: mix(12, 34, cut) - 12 * settle,
        gy: mix(-38, -14, cut),
        lean: mix(-0.24, 0.44, cut) * (1 - 0.62 * settle),
        down: mix(4, 19, cut) * (1 - 0.7 * settle),
        hip: mix(-10, 18, cut) * (1 - 0.6 * settle),
        twist: mix(-16, 19, cut) * (1 - 0.6 * settle),
        rise: -5 * sin(PI * clamp(u / 0.42)),
        shield: 0.98,
        shieldTilt: -0.2 + 0.14 * cut,
        nwx: mix(6, -16, cut) + 12 * settle,
        nwy: -14,
        axe: false,
        bladeScale: 1,
        swing: true,
        glow: '#ffca44',
      };
    }
    if (combo === 2) {
      // Combo 2 — Heavy Coiled Rising Reverse Cross-Slash Uppercut with athletic hop.
      const coil = smooth(u / 0.26);
      const riseCut = smooth((u - 0.22) / 0.3);
      const settle = smooth((u - 0.68) / 0.32);
      const arc = sin(PI * clamp((u - 0.18) / 0.54));
      return {
        gun: mix(mix(0.68, 1.52, coil), -2.4, riseCut) + 1.32 * settle,
        gx: mix(10, 35, riseCut) - 14 * settle,
        gy: mix(-10, -44, riseCut) + 16 * settle,
        lean: mix(0.42, -0.32, riseCut) * (1 - 0.66 * settle),
        down: mix(22, -6, riseCut) * (1 - settle),
        hip: mix(-8, 18, riseCut) * (1 - 0.6 * settle),
        twist: mix(18, -22, riseCut) * (1 - 0.6 * settle),
        rise: -22 * arc,
        shield: 0.98,
        shieldTilt: -0.32 * riseCut,
        nwx: mix(8, -22, riseCut) + 14 * settle,
        nwy: mix(-12, -4, riseCut),
        axe: false,
        bladeScale: 1,
        swing: true,
        glow: '#ffe262',
      };
    }
    // Combo 3 — Phial Overdrive Shield Ram!
    const load = smooth(u / 0.26);
    const push = smooth((u - 0.24) / 0.22);
    const settle = smooth((u - 0.66) / 0.34);
    const recoil = u > 0.38 && u < 0.62 ? sin(session.time * 58) * 3.5 * (1 - (u - 0.38) / 0.24) : 0;
    return {
      gun: mix(-1.2, -2.62, load) + 1.55 * settle,
      gx: mix(14, -12, push) + 18 * settle,
      gy: -24,
      lean: mix(-0.28, 0.54, push) * (1 - 0.65 * settle),
      down: mix(12, 22, push) * (1 - 0.75 * settle),
      hip: mix(-16, 28, push) * (1 - 0.7 * settle),
      twist: mix(-18, 22, push) * (1 - 0.7 * settle),
      rise: -8 * sin(PI * clamp((u - 0.24) / 0.28)),
      shield: mix(1.06, 1.36, push) * (1 - 0.22 * settle),
      shieldTilt: mix(-0.26, 0.48, push) * (1 - 0.65 * settle),
      nwx: mix(-22, 48, push) + recoil - 26 * settle,
      nwy: mix(-14, -22, push),
      axe: false,
      bladeScale: 1,
      swing: true,
      glow: '#ffe878',
    };
  }

  // Weapon Art R — SAED: Morph Sword+Shield -> Giant Golden Charge Axe -> Colossal Overhead Ground Slam!
  const { morphEnd, hit } = chargeBlade.saed;
  if (u < morphEnd) {
    // Morph Phase: snap sword into the giant shield at chest height.
    const m = smooth(u / morphEnd);
    return {
      gun: mix(0.15, -1.55, m),
      gx: mix(16, 22, m),
      gy: mix(-24, -30, m),
      lean: mix(0.05, -0.14, m),
      down: mix(6, 14, m),
      hip: -6 * m,
      twist: 8 * sin(PI * m),
      rise: 0,
      shield: mix(1.05, 0.1, smooth((m - 0.55) / 0.45)),
      shieldTilt: 0.15,
      nwx: mix(8, 22, m),
      nwy: mix(-14, -30, m),
      axe: m >= 0.72,
      bladeScale: mix(0.75, 1.06, clamp((m - 0.72) / 0.28)),
      swing: true,
      glow: '#ffe878',
    };
  }
  const raise = smooth((u - morphEnd) / (hit - morphEnd - 0.09));
  const slam = smooth((u - (hit - 0.09)) / 0.09);
  const recover = smooth((u - 0.8) / 0.2);
  const tremor = u >= hit && u < 0.8 ? sin(session.time * 52) * 0.045 * (1 - (u - hit) / 0.24) : 0;
  const axe = u < 0.92;
  const gun =
    u < hit - 0.09
      ? mix(-1.55, -2.96, raise)
      : u < 0.8
        ? mix(-2.96, -0.06, slam) + tremor
        : mix(-0.06, -0.22, recover);
  return {
    gun,
    gx: u < hit - 0.09 ? mix(22, 8, raise) : mix(8, 30, slam) - 10 * recover,
    gy: u < hit - 0.09 ? mix(-30, -48, raise) : mix(-48, -28, slam) - 4 * recover,
    lean:
      u < hit - 0.09
        ? mix(-0.14, -0.38, raise)
        : mix(-0.38, 0.54, slam) * (1 - 0.75 * recover),
    down:
      u < hit - 0.09
        ? mix(14, 4, raise)
        : mix(4, 22, slam) * (1 - 0.8 * recover),
    hip: u < hit - 0.09 ? mix(-6, -16, raise) : mix(-16, 20, slam) * (1 - 0.7 * recover),
    twist: u < hit - 0.09 ? mix(6, -16, raise) : mix(-16, 18, slam) * (1 - 0.7 * recover),
    rise: u < hit ? -14 * sin(PI * clamp((u - morphEnd) / (hit - morphEnd))) : 0,
    shield: axe ? 0 : smooth((u - 0.92) / 0.08) * 0.96,
    shieldTilt: 0,
    nwx: 0,
    nwy: 0,
    axe,
    bladeScale: axe ? mix(1.06, 1.18, raise) * (1 - 0.14 * recover) : 1,
    swing: true,
    glow: '#ffe878',
  };
}

function weaponPose(h, title, m) {
  let a = h.action,
    t = h.at,
    u = clamp(t / h.duration),
    step = m.gait * cos(TAU * m.cycle);
  const long = h.ls && !title ? longSwordPose(h, u) : null;
  if (long)
    return {
      charge: false,
      draw: 0,
      saya: 0,
      ribbon: 0,
      bladeYaw: 1,
      flat: false,
      ...long,
      archery: null,
      long,
      maul: null,
      great: null,
      dual: null,
      cb: null,
    };
  const dual = h.weapon === 2 && !title ? dualBladesPose(h, u) : null;
  if (dual)
    return {
      charge: false,
      draw: 0,
      saya: 0,
      ribbon: 0,
      bladeYaw: 1,
      flat: false,
      ...dual,
      archery: null,
      long: null,
      maul: null,
      great: null,
      dual,
      cb: null,
    };
  const cb = h.weapon === 5 && !title ? chargeBladePose(h, u) : null;
  if (cb)
    return {
      charge: false,
      draw: 0,
      saya: 0,
      ribbon: 0,
      bladeYaw: 1,
      flat: false,
      ...cb,
      archery: null,
      long: null,
      maul: null,
      great: null,
      dual: null,
      cb,
    };
  let charge = a === 'charge',
    roll = a === 'roll',
    swing = a === 'slash' || a === 'spirit' || !!swings[a],
    lsword = h.ls,
    sp = h.spirit;
  let glow =
    charge || (!lsword && swing && h.level)
      ? ['#f69a32', '#ffaf32', '#ff4421', '#fffacc'][h.level]
      : lsword && sp
        ? longSword.palette[sp].mid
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
  let down = title ? 0 : roll ? 31 : a === 'tackle' ? 21 : charge ? 10 : swing ? 13 * sin(PI * u) : 0;
  let gun = title
    ? (lsword ? -1.97 : -2.099) + 0.024 * sin(session.time * 2.7)
    : charge
      ? -2.44 - 0.085 * load
      : roll
        ? -2.82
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
  let archery;
  let id = h.weapon || 0,
    draw = 0;
  if (title) {
    if (id === 2 || id === 5) gun = -0.4 + 0.028 * sin(session.time * 2);
    if (id === 4) gun = -0.14 + 0.049 * sin(session.time * 2);
    if (id === 3) gun = -2.085;
  }

  if (h.hp > 0 && (h.demon || h.ward > 0)) glow = h.demon ? '#ff176d' : '#ff3021';
  if (id === 4) {
    gun = title ? -0.26 : -0.12;
    if (['draw', 'pierce', 'fan', 'loose'].includes(a)) {
      archery = bowPose(h, u);
      draw = archery.draw;
      gun = controls.keys.w ? -0.54 : controls.keys.s ? 0.07 : -0.15;
      lean += archery.lean;
      down += archery.sink;
      glow = '#7bf6ff';
    }
  }
  if (id === 2 && !swing && !title) gun = 0.12 + 0.048 * sin(session.time * 3);
  if (id === 5 && !swing && !title) gun = -0.56 + 0.042 * sin(session.time * 3);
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
    if (a === 'dance') gun = -2.6 + TAU * u * 4;
    else if (a === 'twin' || a === 'cbCombo') {
      let progress = 0.5 - 0.5 * cos(u * PI * n);
      gun = mix(-2.21, 0.45, n === 1 ? smooth(v * 1.8) : progress);
    } else if (a === 'judgment') gun = mix(-2.66, 0.46, smooth((u - t0 + 0.23) * 3.6));
    lean = 0.41 * sin(PI * v) - 0.15 * cos(PI * u);
    glow = ARMS[id].color;
    if (n === 1) gun = mix(gun, -2.24, smooth((u - 0.83) / 0.17));
  }
  let gx = title ? 23 : swing ? 25 + 13 * sin(PI * strokeTiming) : 17;
  let gy = swing ? -25 : -29;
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
  const great = id === 0 && !title ? greatSwordPose(h, u) : null;
  const maul =
    id === 3 && !title && ['pound', 'charge', 'golf', 'meteor', 'plunge'].includes(a)
      ? hammerPose(h, u)
      : null;
  return {
    gun,
    gx,
    gy,
    lean,
    down,
    charge,
    glow,
    swing,
    draw,
    archery,
    saya: 0,
    ribbon: 0,
    bladeYaw: 1,
    flat: false,
    ...great,
    great,
    ...maul,
    maul,
    long: null,
    dual: null,
    cb: null,
  };
}
const poseFields = (
  'hip waist lean spin rise gun gx gy size hammerReach tuck pelvis twist breathe nod crest pend ' +
  'nx ny na fx fy fa nsx nsy fsx fsy nwx nwy fwx fwy second drink salute front crouch shield tackle bladeScale bladeYaw saya stow turn sway'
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
  const tackle = k.great?.tackle ?? 0;
  const saya = k.saya ?? 0;
  const pivot = k.long?.pivot ?? 0;
  const vault = k.long?.lift ?? 0;
  const phase = m.cycle,
    rad = phase * TAU,
    beat = rad * 2;
  const breathe = sin(session.time * 2.92),
    air = h.y < 0,
    vy = clamp((h.vy || 0) / 740, -1, 1);
  const flow = title || finish ? 0 : m.gait,
    fast = m.fast,
    pace = m.pace;
  const rest = a === 'rest';
  const walk = flow * (rest ? 1 : 0);
  const roll = a === 'roll',
    reel = a === 'hurt';
  const stowTarget = h.sheathed || ['drink', 'hook', 'set'].includes(a) || roll || finish ? 1 : 0;
  const stow = title ? 0 : m.animated ? m.stow : stowTarget;
  const stowed = stow > 0.5;
  const stowEase = smooth(stow);
  const stowArc = rest && !title && !finish ? sin(PI * stow) : 0;
  const demonMix = title ? 0 : m.animated ? m.demon || 0 : h.demon ? 1 : 0;
  const heavy = id === 0 || id === 3;
  const tired = rest && h.st < 8 && h.y === 0 && !h.moving;
  const carry = title || finish ? 0 : m.carry || 0;
  const sway = title || finish ? 0 : m.sway || 0;
  const settle = title || finish ? 0 : m.settle || 0;
  const turn = title || finish ? 0 : m.turn || 0;
  const pump = cos(rad - 0.24) * walk;
  const weightPhase = beat - 1.52;
  const beatY = cos(weightPhase) + 0.16 * cos(2 * weightPhase);
  const crouch = windowEase(u, 0, 0.25, 0.77, 1),
    sip = windowEase(u, 0.07, 0.45, 0.69, 0.98);
  const sink =
    m.impact *
    (windowEase(m.landTime, 0, 0.056, 0.06, 0.206) * 15 -
      2.3 * windowEase(m.landTime, 0.12, 0.22, 0.22, 0.33));
  const attack = swing ? sin(PI * u) : 0;
  let lean = k.lean + (title ? 0.013 : 0.022) * sin(session.time * 2.92 - 0.67);
  let hip = -1.5 + 1.25 * sin(session.time * 1.46) + flow * 1.45 * sin(beat - 0.65);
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
  const twistScale = mix(heavy ? 0.46 : id === 4 ? 0.68 : id === 5 ? 0.72 : 0.86, 1 + 0.24 * fast, stow);
  if (!title) {
    const drawnDrop = heavy ? 4.4 : id === 2 ? 4.2 + 3.4 * demonMix : id === 1 ? 3.2 : 2.6;
    const stowDrop = 2.1 + 3.6 * fast;
    const baseDrop = mix(drawnDrop, stowDrop, stowEase);
    const bounceAmp = (3.1 + 1.55 * pace + 1.75 * fast) * mix(heavy ? 0.82 : 0.94, 1.05, stowEase);
    waist += flow * (baseDrop + bounceAmp * beatY) + settle + 1.5 * stowArc;
    hip += -5.2 * m.launch + 5.8 * m.brake - (2.4 + 1.4 * fast) * flow;
    lean +=
      m.posture * (a === 'charge' ? 0.28 : 1) +
      flow * (0.048 + 0.018 * fast) * sin(beat - 0.45) +
      turn * 0.085 +
      stowArc * 0.042 +
      sink * 0.009;
    nod += -0.058 * flow * sin(beat - 1.25) - 0.052 * m.brake + 0.036 * sway - 0.032 * stowArc;
    twist += pump * 5.2 * twistScale + turn * 4.5 - stowArc * 4.4;
  }
  const lift = air ? m.flight : 0;
  if (air && a !== 'mount' && a !== 'hook') {
    lean += lift * (a === 'plunge' ? 0.32 : 0.14 + vy * 0.14);
    waist += lift * (3 - 2 * vy);
    hip -= 3 * lift;
    nod -= 0.12 * lift * (1 - vy);
  }
  // Shift the hips into the strike and let the stance catch the weight.
  if (k.archery) {
    hip += k.archery.shift;
    twist += k.archery.twist;
    nod += 0.16 * k.draw - 0.17 * k.archery.kick;
  }
  if (swing) {
    hip += 10 * attack - 3.2;
    twist += 7 * sin(PI * (u - 0.27) * 2);
    nod -= 0.14 * attack;
  }
  if (k.long) {
    hip += 13 * pivot - 8 * saya;
    twist += 16 * pivot - 7 * saya;
    nod += 0.27 * saya + 0.16 * pivot - 0.29 * vault;
  }
  if (k.dual) {
    hip += k.dual.hip;
    twist += k.dual.twist;
    spin = k.dual.spin;
    rise += k.dual.rise;
    tuck = k.dual.tuck;
    nod += a === 'dbCounter' ? 0.18 : a === 'spine' ? 0.85 * tuck : -0.08 * attack;
  }
  if (k.cb) {
    hip += k.cb.hip;
    twist += k.cb.twist;
    rise += k.cb.rise;
    nod += a === 'guard' ? 0.16 : a === 'saed' ? 0.22 * k.cb.lean : -0.08 * attack;
  }
  if (k.flat) twist += 9 * pivot;
  if (k.maul) {
    hip += k.maul.shift;
    twist += k.maul.twist;
    rise += k.maul.rise;
    nod += 0.34 * k.maul.lean;
  }
  if (a === 'tackle') {
    hip += k.great ? 21 * tackle : 11 * crouch;
    twist -= k.great ? 11 * tackle : 6 * crouch;
  }
  if (k.great && a === 'charge') {
    hip -= 8 * k.great.load;
    nod += 0.19 * k.great.load;
    twist -= 5 * k.great.load;
  }
  if (k.great && swing) {
    hip += (a === 'judgment' ? 13 : 5) * k.great.strike * (1 - k.great.settle);
    nod -= 0.16 * k.great.strike * (1 - k.great.settle);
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
  // Apply title choreography before solving the legs and both hands.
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
    if (!air && k.archery) {
      x += side * k.archery.stance * (1 - flow);
      if (near) angle += 0.017 * k.archery.stance * (1 - flow);
    }
    if (k.long) {
      x += (near ? -12 : 16) * pivot - 7 * saya;
      lift += (near ? 23 : 13) * vault;
      angle += (near ? 0.47 : -0.24) * pivot + (near ? 0.45 : -0.12) * vault;
    }
    if (!air && ['guard', 'counter', 'dbCounter', 'tackle', 'charge'].includes(a)) {
      x += side * 10 * (1 - flow);
      if (near) angle += 0.22 * (1 - flow);
    }
    if (a === 'spine') {
      x = mix(x, near ? -34 : -14, tuck);
      angle = mix(angle, near ? 1.18 : 0.62, tuck);
      lift = near ? 8 * tuck : 3 * tuck;
    }
    if (!air && tackle) {
      x += (near ? -10 : 17) * tackle;
      angle += (near ? 0.55 : -0.12) * tackle;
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
  const pelvis = mix(5.3, -(4.6 + 1.35 * pace + 1.1 * fast) * cos(rad + 0.44), flow);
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

  if (!title && rest && !tired) {
    const idleB = 1 - flow;
    const idleX = 1.45 * sin(session.time * 2.92 - 0.64) * idleB;
    const idleY = 2.1 * sin(session.time * 2.92 - 1.18) * idleB;
    const idleA = 0.036 * sin(session.time * 2.92 - 0.35) * idleB;
    // Tailored drawn-weapon carry with spring-damped mass follow-through.
    if (id === 0) {
      gx = mix(17, 18.5, walk) + walk * 3.2 * cos(rad - 0.35) + idleX;
      gy = mix(-29, -29.5, walk) + walk * 2.6 * sin(beat - 1.35) + carry * 2.2 + idleY;
      gun = mix(-2.21, -2.34, walk) + carry * 0.115 + idleA + 0.1 * lift;
    } else if (id === 3) {
      gx = mix(17, 18.5, walk) + walk * 3.8 * cos(rad - 0.3) + idleX;
      gy = mix(-28.5, -27.5, walk) + walk * 3.1 * sin(beat - 1.25) + carry * 2.5 + idleY;
      gun = mix(-2.18, -2.31, walk) + carry * 0.135 + idleA + 0.1 * lift;
    } else if (id === 1) {
      gx = mix(17, 16, walk) + walk * 5.2 * cos(rad + 0.1) + idleX;
      gy = mix(-29, -18, walk) + walk * 2.5 * sin(beat - 1.2) + carry * 1.8 + idleY;
      gun = mix(-2.22, -2.5, walk) + carry * 0.12 + walk * 0.08 * cos(rad + 0.2) + idleA + 0.12 * lift;
    } else if (id === 2) {
      gx = mix(18, mix(20, -2, demonMix), walk) + walk * 5.2 * cos(rad + 0.15) + idleX;
      gy = mix(-26, mix(-18, -14, demonMix), walk) + walk * 2.4 * sin(beat - 1.15) + carry * 1.6 + idleY;
      gun = mix(0.12, mix(-0.34, -2.58, demonMix), walk) + carry * 0.11 + walk * 0.09 * cos(rad) + idleA;
    } else if (id === 4) {
      gx = mix(41, 29, walk) + walk * 4.4 * cos(rad + 0.12) + idleX;
      gy = mix(-37, -25, walk) + walk * 2.4 * sin(beat - 1.1) + carry * 1.5 + idleY;
      gun = mix(-0.12, -0.24, walk) + carry * 0.08 + walk * 0.06 * cos(rad) + idleA;
    } else {
      gx = mix(18, 24, walk) + walk * 4.8 * cos(rad + 0.15) + idleX;
      gy = mix(-25, -18, walk) + walk * 2.3 * sin(beat - 1.15) + carry * 1.6 + idleY;
      gun = mix(-0.56, -0.44, walk) + carry * 0.1 + walk * 0.08 * cos(rad) + idleA;
    }
  }
  if (title) {
    gx += 1.23 * sin(session.time * 2.92 - 0.68);
    gy += 1.8 * sin(session.time * 2.92 - 1);
    gun += 0.024 * sin(session.time * 2.92 - 0.31);
  }
  if (stow > 0.001) {
    const stowGx = id === 4 ? -30 : -16;
    const stowGy =
      (id === 4 ? -20 : -15) +
      carry * (id === 4 ? 1.2 : heavy ? 1.65 : 1.35) * flow +
      (id === 4 ? 1.0 : 1.2) * sin(beat - 1.35) * flow;
    const stowGun =
      id === 4
        ? lean - 0.46 - 0.12 * fast + carry * 0.045
        : lean - 2.08 - 0.14 * fast + carry * (heavy ? 0.065 : 0.05);
    const stowSize = id === 4 ? 0.76 : 0.82;
    if (roll || finish || !rest) {
      gx = stowGx;
      gy = stowGy;
      gun = stowGun;
      size = stowSize;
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
    } else {
      gx = mix(gx, stowGx, stowEase) - 5 * stowArc;
      gy = mix(gy, stowGy, stowEase) - 13 * stowArc;
      gun = angleMix(gun, stowGun, stowEase);
      size = mix(size, stowSize, stowEase);
      shield = mix(shield, 0, rangeEase(stow, 0.15, 0.65));
    }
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
  const bladeScale = stowed ? 1 : (k.cb?.bladeScale ?? 1 + (k.great?.bladeGrowth ?? 0));
  if (k.maul && !finish) {
    // The crescent edge faces the floor on both the rear charge and the forward slam.
    const gripY = waist + rise + gx * sin(lean) + gy * cos(lean);
    const contactAngle = (point) => {
      const edge = hammer.head + point.x;
      return (
        Math.asin(clamp(-gripY / (Math.hypot(edge, point.y) * size), 0, 1)) - Math.atan2(point.y, edge)
      );
    };
    if (k.maul.backswing || k.maul.floor) {
      let floor = PI;
      for (const point of hammer.bevel) floor = min(floor, contactAngle(point));
      if (k.maul.backswing) gun = angleMix(gun, PI - floor, k.maul.backswing ** 3);
      else gun = mix(gun, floor + (k.maul.turns || 0), k.maul.floor);
    }
  }
  if (k.great && (swing || a === 'charge')) {
    // Match the downstroke and the fully loaded backswing to the arena floor.
    const gripY = h.y + rise + waist + gx * sin(lean) + gy * cos(lean);
    const ground = Math.asin(clamp(-gripY / (greatSword.bladeLength * size * bladeScale), 0, 0.92));
    const windup = mix(gun, -PI - ground, k.great.graze);
    const downstroke = a === 'judgment' || h.level === 3 ? ground : min(ground, 0.18 + 0.075 * h.level);
    gun = mix(mix(windup, downstroke, k.great.strike), -2.23, k.great.settle);
  }
  if (k.long && k.swing && !finish) {
    const vertical = cos(lean);
    const gripY = h.y + waist + gx * sin(lean) + gy * vertical;
    const groundedGrip = min(-19, gripY);
    gy += (groundedGrip - gripY) / vertical;
    const { x, y } = longSword.bladeTip;
    const floorAngle =
      Math.asin(clamp((-groundedGrip - 8) / (Math.hypot(x, y) * size))) - Math.atan2(y, x);
    gun = min(gun, floorAngle);
  }
  const aimed =
    id === 4 &&
    !title &&
    !finish &&
    !stowed &&
    Number.isFinite(h.aimAngle) &&
    ['rest', 'draw', 'loose', 'pierce', 'fan'].includes(a);
  if (aimed) {
    // Invert the torso transform so the nocked arrow stays on the world-space ray.
    gun = h.aimAngle;
    const reach = 39 + 5 * k.draw - 9 * (k.archery?.kick ?? 0);
    const x = cos(gun) * reach - hip;
    const y = sin(gun) * reach - bow.originHeight - waist - rise;
    gx = x * cos(lean) + y * sin(lean);
    gy = y * cos(lean) - x * sin(lean);
  }
  const blade = gun - lean;
  const rightNear = h.f > 0;
  const armRoll = cos(rad + 0.28) * walk * twistScale;
  const nsx = -11 - twist + (rightNear ? 35 : -6) * tackle,
    nsy =
      -28.5 +
      (1.5 * sin(beat - 0.55) + 1.35 * armRoll) * walk -
      2 * salute -
      (rightNear ? 5 : 0) * tackle;
  const fsx = 12 + twist + (rightNear ? -6 : 24) * tackle,
    fsy =
      -27.5 +
      (1.25 * sin(beat - 1.55) - 1.15 * armRoll) * walk -
      2 * salute -
      (rightNear ? 0 : 5) * tackle;
  function freeArm(near) {
    const sign = near ? -1 : 1;
    const s = near ? nsx : fsx,
      t = near ? nsy : fsy;
    const swingArm = cos(rad + 0.34) * sign;
    const lag = sin(rad + 0.34) * sign;
    const stride = flow * (0.48 + 0.34 * pace + 0.24 * fast);
    const relaxed = near ? -0.32 : 0.06;
    const center = mix(relaxed, -0.36 - 0.08 * fast, flow);
    // Independently swing the upper arm and curl the elbow with forearm follow-through.
    const upper =
      center +
      swingArm * stride +
      0.065 * sin(session.time * 2.92 - (near ? 0.51 : 1.05)) * (1 - flow * 0.7) * sign +
      lean * (0.72 + 0.14 * fast) -
      sway * 0.16 * sign;
    const curl =
      mix(0.46, 0.92 + 0.18 * pace + 0.24 * fast, flow) +
      0.095 * sin(session.time * 2.92 - (near ? 1.31 : 1.85)) * (1 - flow * 0.7) * sign +
      flow * (0.34 * swingArm + 0.16 * lag);
    const wrist = upper + curl;
    return [s + 23 * sin(upper) + 20 * sin(wrist), t + 23 * cos(upper) + 20 * cos(wrist)];
  }
  let [ax, ay] = freeArm(true),
    [bx, by] = freeArm(false);
  const hammerReach = stowed || finish ? 1 : (k.maul?.projection ?? 1);
  const bladeAxisX = cos(blade) * hammerReach + (k.bladeYaw - 1) * cos(gun) * cos(lean);
  const bladeAxisY = sin(blade) * hammerReach - (k.bladeYaw - 1) * cos(gun) * sin(lean);
  let nwx = gx - 17 * size * bladeAxisX,
    nwy = gy - 17 * size * bladeAxisY;
  let fwx = gx - 4 * size * bladeAxisX,
    fwy = gy - 4 * size * bladeAxisY;
  let second = gun + 2.57;
  const nearStowFree = rangeEase(stow, 0.28, 0.82);
  const farStowFree = rangeEase(stow, 0.45, 0.9);
  if (id === 4 && (!stowed || rest)) {
    const pulling = 30 + 39 * k.draw + 28 * (k.archery?.kick ?? 0);
    const bowNearX = gx - pulling * cos(blade);
    const bowNearY = gy - pulling * sin(blade);
    const rangerX = mix(ax, -10 + 7 * cos(rad + 0.35), 0.34);
    const rangerY = mix(ay, -6 + 3.5 * sin(beat - 0.9), 0.34);
    const bowWalkFree = rest && !aimed ? clamp(walk + lift * 0.8) : 0;
    nwx = mix(mix(bowNearX, rangerX, bowWalkFree), ax, nearStowFree);
    nwy = mix(mix(bowNearY, rangerY, bowWalkFree), ay, nearStowFree);
    fwx = gx;
    fwy = gy;
  } else if (id === 2 && (!stowed || rest)) {
    if (k.dual) {
      second = k.dual.second;
      fwx = nwx;
      fwy = nwy;
      nwx = k.dual.nwx;
      nwy = k.dual.nwy;
    } else {
      second = swing
        ? gun + 2.57
        : mix(-3.28, mix(-2.48, -2.74, demonMix) + 0.36 * cos(rad - 0.15) + carry * 0.1, walk);
      fwx = nwx;
      fwy = nwy;
      const dbRunX = ax - 7 * demonMix * walk;
      const dbRunY = ay + 4 * demonMix * walk;
      const dbDrawnX = mix(-12, dbRunX, rest ? clamp(walk + lift * 0.8) : 0);
      const dbDrawnY = mix(-2, dbRunY, rest ? clamp(walk + lift * 0.8) : 0);
      nwx = mix(dbDrawnX, ax, nearStowFree) - 5 * stowArc;
      nwy = mix(dbDrawnY, ay, nearStowFree) - 14 * stowArc;
    }
  } else if (id === 5 && (!stowed || rest)) {
    if (k.cb?.axe) {
      // SAED Giant Charge Axe: both hands firmly grip the heavy mechanical axe shaft!
      shield = 0;
    } else if (k.cb) {
      fwx = nwx;
      fwy = nwy;
      shield = k.cb.shield;
      nwx = k.cb.nwx;
      nwy = k.cb.nwy;
    } else if (title) {
      // Rest the shield beside the hip to keep the visor visible in the Armory.
      fwx = nwx;
      fwy = nwy;
      shield = 0.8;
      nwx = -25;
      nwy = 9;
    } else {
      fwx = nwx;
      fwy = nwy;
      shield = 0.94 * (1 - rangeEase(stow, 0.15, 0.65));
      const shieldRunX = 6 + 7 * cos(rad + 0.35);
      const shieldRunY = -12 + 3.2 * sin(beat - 0.85) - 2.6 * sin(rad + 0.35);
      const shieldDrawnX = mix(-2, shieldRunX, rest ? clamp(walk + lift * 0.5) : 0);
      const shieldDrawnY = mix(-10, shieldRunY, rest ? clamp(walk + lift * 0.5) : 0);
      nwx = mix(shieldDrawnX, ax, rangeEase(stow, 0.38, 0.88)) - 4 * stowArc;
      nwy = mix(shieldDrawnY, ay, rangeEase(stow, 0.38, 0.88)) - 10 * stowArc;
    }
  } else if (heavy) {
    // Keep both hands on Great Sword and Hammer while running; release when stowing or jumping.
    const heavyFree = rest ? clamp(lift * 0.65) : 0;
    nwx = mix(mix(nwx, ax, heavyFree), ax, nearStowFree);
    nwy = mix(mix(nwy, ay, heavyFree), ay, nearStowFree);
  } else {
    // Long Sword: poised samurai counter-arm while running drawn.
    const lsArmX = mix(ax, nsx + 12 + 9 * cos(rad + 0.3), 0.22);
    const lsArmY = mix(ay, nsy + 26 + 4 * sin(beat - 0.9), 0.22);
    const lsFree = rest ? clamp(walk + lift * 0.8) : 0;
    nwx = mix(mix(nwx, lsArmX, lsFree), ax, nearStowFree);
    nwy = mix(mix(nwy, lsArmY, lsFree), ay, nearStowFree);
  }
  if (rest && !title) {
    fwx = mix(fwx, bx, farStowFree);
    fwy = mix(fwy, by, farStowFree);
  } else if (stowed) {
    fwx = bx;
    fwy = by;
    nwx = ax;
    nwy = ay;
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
  if (tackle && rightNear) {
    nwx = mix(nwx, nsx + 15, tackle);
    nwy = mix(nwy, nsy + 22, tackle);
  } else if (tackle) {
    fwx = mix(fwx, fsx + 15, tackle);
    fwy = mix(fwy, fsy + 22, tackle);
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
    bladeScale,
    bladeYaw: k.bladeYaw,
    hammerReach,
    hammerRoll: stowed || finish ? 1 : (k.maul?.roll ?? 1),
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
    shieldTilt: k.cb?.shieldTilt ?? null,
    cbAxe: !stowed && !finish && !!k.cb?.axe,
    tackle,
    saya,
    stow,
    turn,
    sway,
    ribbon: stowed ? 0 : k.ribbon,
    hammerArc: stowed || finish ? 0 : k.maul?.sweep || 0,
    flat: k.flat,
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

function weaponGrip(q) {
  return {
    x: q.hip + q.gx * cos(q.lean) - q.gy * sin(q.lean),
    y: q.waist + q.rise + q.gx * sin(q.lean) + q.gy * cos(q.lean),
  };
}

function hammerHead(q) {
  const grip = weaponGrip(q);
  const reach = hammer.head * q.size * q.hammerReach;
  return { x: grip.x + reach * cos(q.gun), y: grip.y + reach * sin(q.gun) };
}

function greatSwordTip(q) {
  const grip = weaponGrip(q);
  const length = greatSword.bladeLength * q.size * (q.bladeScale ?? 1);
  return { x: grip.x + length * cos(q.gun), y: grip.y + length * sin(q.gun) };
}

function longSwordBlade(q) {
  // Match the root, torso and grip transforms in hunter/draw.js.
  const x = q.hip + q.gx * cos(q.lean) - q.gy * sin(q.lean);
  const y = 49 + q.waist + q.gx * sin(q.lean) + q.gy * cos(q.lean);
  const bx = longSword.bladeTip.x * q.size;
  const by = longSword.bladeTip.y * (q.size + 0.34 * q.tuck);
  const gx = x * cos(q.spin) - y * sin(q.spin);
  const gy = x * sin(q.spin) + y * cos(q.spin) - 49 + q.rise;
  const vx = (bx * cos(q.gun) - by * sin(q.gun)) * q.bladeYaw;
  const vy = bx * sin(q.gun) + by * cos(q.gun);
  const angle = q.spin + Math.atan2(vy, vx);
  const length = Math.hypot(vx, vy) * q.bladeScale;
  return { gx, gy, angle, length, x: gx + length * cos(angle), y: gy + length * sin(angle) };
}

function recordLongSwordTrail(h, m, pose) {
  const now = session.time;
  let trail = m.bladeTrail;
  if (!pose.ribbon) {
    if (trail) {
      trail.released ??= now;
      if (!h.ls || now - trail.released >= longSword.trailLife) m.bladeTrail = null;
    }
    return;
  }
  const blade = longSwordBlade(pose);
  const next = {
    gx: h.x + h.f * blade.gx,
    gy: h.y + blade.gy,
    angle: blade.angle,
    length: blade.length,
    x: h.x + h.f * blade.x,
    y: h.y + blade.y,
    time: now,
  };
  let previous = trail?.points.at(-1);
  if (
    !previous ||
    trail.released != null ||
    trail.action !== h.action ||
    h.at < trail.at ||
    now - previous.time > 0.13 ||
    now < previous.time ||
    Math.hypot(next.gx - previous.gx, next.gy - previous.gy) > 110
  ) {
    trail = m.bladeTrail = {
      action: h.action,
      at: h.at,
      width: pose.ribbon,
      flat: pose.flat,
      points: [],
      released: null,
    };
    previous = next;
  }
  trail.at = h.at;
  trail.level = h.action === 'helm' ? h.level : h.spirit;
  const angle = angleMix(previous.angle, next.angle, 1);
  const span = trail.flat
    ? Math.hypot(next.x - previous.x, next.y - previous.y) / 16
    : abs(angle - previous.angle) / 0.14;
  const samples = clamp(Math.ceil(span), 1, 6);
  for (let i = 1; i <= samples; i++) {
    const t = i / samples;
    const gx = mix(previous.gx, next.gx, t);
    const gy = mix(previous.gy, next.gy, t);
    const a = mix(previous.angle, angle, t);
    const length = mix(previous.length, next.length, t);
    trail.points.push({
      gx,
      gy,
      angle: a,
      length,
      x: trail.flat ? mix(previous.x, next.x, t) : gx + h.f * length * cos(a),
      y: trail.flat ? mix(previous.y, next.y, t) : gy + length * sin(a),
      time: mix(previous.time, now, t),
    });
  }
  trail.points = trail.points.filter((point) => now - point.time <= longSword.trailLife).slice(-36);
}

export {
  motionState,
  sampleHunter,
  animateHunter,
  poseFields,
  weaponGrip,
  hammerHead,
  greatSwordTip,
  longSwordBlade,
};
