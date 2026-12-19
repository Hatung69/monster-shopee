import { hitstop, toppleDuration } from '../content/balance.ts';
import { selectTarget, actualDamage, hitContact, hitWeight, partWear, isHeavy } from './rules.ts';
import { activeEncounter, controls, feedback, session } from '../game/state.js';
import { afflict, avoid, modifyHit } from './status.js';
import { ARMS } from '../content/weapons.ts';
import { localPoint, zones } from './zones.js';
import { primaryMoves } from '../input/buffer.js';
import {
  burst,
  crescent,
  dust,
  flutterLeaves,
  focusShot,
  juice,
  notice,
  number,
  ring,
  scar,
} from '../effects/feedback.js';
import { clamp, max, min, mix } from '../core/math.ts';
import { finish } from '../game/finish.js';
import { GOLD, WHITE } from '../core/colors.js';
import { topple } from '../wyvern/brain.js';
import { headScaleMounts, hornMounts, lostHeadScale, skeleton } from '../wyvern/skeleton.js';
import { act, faint } from '../hunter/actions.js';

// Test the sweep against individual joint discs. A plunge prioritizes a raised wing over armor.
function strike(power, reach, kind, quietMiss = false) {
  let p = session.player,
    x = p.x,
    y = p.y - 67,
    d = p.f,
    air = kind === 'plunge',
    counter = kind === 'counter',
    heavy = isHeavy(kind);
  let tint =
    p.weapon >= 2
      ? ARMS[p.weapon].color
      : counter
        ? '#69dcff'
        : p.ls
          ? ['#b9ebff', '#f5feff', '#ffe261', '#ff4b31'][p.spirit]
          : ['#42ffdc', '#ffb34f', '#ff4925', '#fffbb3'][p.level];
  const hit = selectTarget(zones(), {
    x,
    y,
    direction: d,
    reach,
    airborne: air,
    guided: !!controls.keys.aim && primaryMoves.has(p.action),
    canReachWings: p.y <= -35 || !!session.rig.fall,
  });
  if (!hit && quietMiss) return false;
  if (kind !== 'tackle')
    crescent(x, y, d, reach, tint, air ? 1.04 : p.combo === 2 ? -0.72 : 0.09, heavy);
  if (!hit) return false;
  damage(hit, power, kind, { x, y });
  return true;
}

function damage(hit, power, kind, source = { x: session.player.x, y: session.player.y - 67 }) {
  let p = session.player,
    b = session.boss,
    k = hit.key,
    weak = k === 'head' || k === 'tail' || b.wound[k] > 0,
    heavy = isHeavy(kind);
  if (b.hp <= 0) return;
  power = modifyHit(p, b, hit, power, kind);
  let amount = actualDamage(k, power, b.hp);
  const impact = hitWeight(amount);
  b.hp -= amount;
  session.stats[k] += amount;
  b.blink = mix(0.07, 0.118, impact.weight);
  b.part = k;
  const { x, y } = hitContact(hit, source);
  let color = weak ? '#ffad33' : k === 'body' ? '#d5dce6' : '#ffdb87';
  number(amount, x, y - 14, color, mix(24, 61, impact.weight), weak || impact.weight > 0.56);
  burst(x, y, Math.round(mix(9, 46, impact.weight)), color, mix(260, 670, impact.weight));
  const spark = mix(0.18, 0.34, impact.weight);
  feedback.fx.push({
    type: 'contact',
    x,
    y,
    life: spark,
    max: spark,
    angle: Math.atan2(y - source.y, x - source.x),
    color: impact.weight > 0.54 ? '#ff9b43' : p.ls ? '#74e2ff' : '#ffb028',
    size: mix(42, 178, impact.weight),
  });
  if (heavy) {
    if (kind === 'true' || kind === 'judgment') {
      const { left, right } = activeEncounter();
      let tip = clamp(p.x + 150 * p.f, left, right);
      scar(tip, 145, false);
      burst(tip, -14, 25, '#ffe892', 496, 'shard');
      dust(tip, 19);
      ring(tip, -3, 285, '#ffec86', 0.51, 0.19);
    }
    flutterLeaves(x, 17, 323);
  }
  if (impact.weight > 0.45) ring(x, y, mix(88, 243, impact.weight), '#fff4bb', 0.31, 0.61);
  juice(x, y, impact.shake, impact.stop, p.f, impact.weight > 0.57);
  if (p.ls && !['shot', 'pierce', 'spread', 'counter', 'helm', 'trap', 'wall', 'ride'].includes(kind)) {
    p.spiritHits++;
    if (p.spiritHits >= 3) {
      p.spiritHits = 0;
      p.spirit = min(3, p.spirit + 1);
      burst(p.x, p.y - 70, 16, '#fff4c4', 180);
    }
  }
  if (k !== 'body' && !b.broken[k]) {
    b.partHP[k] = max(0, b.partHP[k] - partWear(k, amount));
    if (b.partHP[k] === 0) breakPart(k, x, y);
  }
  if (b.hp <= 0) finish(true);
}

// Snapshot the attached geometry before the break replaces the rig.
function detachPart(k, b, rig) {
  const debris = (x, y, vx, vy, r = 0) => ({
    ...localPoint(x, y),
    vx: vx * b.f,
    vy,
    r,
    f: b.f,
    landed: false,
  });
  if (k === 'head') {
    for (const [i, horn] of hornMounts.entries()) {
      const { x, y } = rig.headPoint(horn.x, horn.y);
      session.partDebris.push({
        ...debris(x, y, i ? 126 : -157, -340 - 52 * i, rig.ang + horn.angle),
        kind: 'horn',
        scale: 1.12 * horn.scale,
        spin: i ? 6.8 : -8.2,
      });
    }
    const scale = headScaleMounts[lostHeadScale];
    const pt = rig.headPoint(scale.x, scale.y);
    session.partDebris.push({
      ...debris(pt.x, pt.y, -94, -252, rig.ang + scale.angle),
      kind: 'headScale',
      scale: 1.12 * scale.scale,
      spin: -9.3,
    });
  } else if (k === 'wings') {
    const wing = rig.wings[1];
    const x = mix(wing.base.x, wing.tips[0].x, 0.47);
    const y = mix(wing.base.y, wing.tips[0].y, 0.47);
    const offset = (p) => ({ x: p.x - x, y: p.y - y });
    session.partDebris.push({
      ...debris(x, y, 88, -235),
      kind: 'wing',
      spin: 3.9,
      model: {
        base: offset(wing.base),
        elbow: offset(wing.elbow),
        wrist: offset(wing.wrist),
        tips: wing.tips.map(offset),
        far: wing.far,
      },
    });
  } else {
    const a = rig.tail[3];
    session.partDebris.push({
      ...debris(a.x, a.y, 175, -430),
      kind: 'tail',
      spin: 7.1,
      points: rig.tail.slice(3).map((q) => ({ x: q.x - a.x, y: q.y - a.y, w: q.w })),
    });
  }
}

function breakPart(k, x, y) {
  let b = session.boss;
  detachPart(k, b, session.rig);
  b.broken[k] = true;
  if (k === 'tail') focusShot(0.69, 0.26);
  burst(x, y, 18, k === 'head' ? '#ed9852' : '#774844', 495, 'shard');
  notice(
    k === 'tail' ? 'TAIL SEVERED!' : 'PART BROKEN!',
    1.72,
    GOLD,
    k === 'head' ? 'HEAD' : k === 'wings' ? 'WINGS' : '',
  );
  topple(toppleDuration[k]);
  session.rig = skeleton(b, session.time);
  juice(x, y, 20, hitstop.break, session.player.f, true);
  feedback.flash = 0.31;
}

function hurt(n, source, move = session.boss.move) {
  let p = session.player,
    b = session.boss;
  if (session.mode !== 'play' || (session.party && p.hp <= 0) || avoid(p, b, n, source)) return;
  if (p.action === 'counter') {
    p.spirit = min(3, p.spirit + 1);
    p.spiritHits = 0;
    p.inv = 1.03;
    p.glint = 0.41;
    p.f = Math.sign(b.x - p.x) || p.f;
    act('spirit', 0.43);
    p.struck = true;
    let x = p.x + p.f * 55,
      y = p.y - 68;
    for (let q of [-0.75, 0.75]) {
      crescent(x, y, p.f, 196, q < 0 ? '#56cfff' : '#ffe16d', q, true);
      feedback.fx.push({
        x,
        y,
        type: 'cross',
        angle: q,
        color: q < 0 ? '#56cfff' : '#ffe16d',
        life: 0.34,
        max: 0.34,
        size: 231,
      });
    }
    burst(x, y, 37, '#64dcff', 495);
    burst(x, y, 22, GOLD, 430);
    feedback.flash = 0.53;
    focusShot(0.42, 0.28);
    let target = zones().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (Math.hypot(target.x - x, target.y - y) < 425) damage(target, 286, 'counter');
    juice(x, y, 17, 0.14, p.f, true);
    notice('IAI COUNTER', 0.92, '#a3f3ff');
    return;
  }
  let guard = p.action === 'tackle',
    dir = Math.sign(p.x - source) || -p.f;
  let loss = Math.round(n * (guard ? 0.18 : 1));
  p.hp = max(0, p.hp - loss);
  p.drain = 0.48;
  p.inv = guard ? 0.35 : 0.91;
  p.red = guard ? 0.08 : 0.38;
  if (!guard) {
    afflict(p, b, n, move);
    p.heavy = n >= 30;
    p.sheathed = false;
    act('hurt', p.heavy ? 0.82 : 0.41);
    p.vx = dir * (p.heavy ? 1050 : 520);
    p.vy = p.heavy ? -430 : -163;
    p.level = p.boost = 0;
    p.boostT = 0;
  }
  burst(p.x, p.y - 61, 18, guard ? WHITE : '#ff7550', 300);
  number('−' + loss, p.x, p.y - 104, '#ff8971', 31);
  juice(p.x, p.y - 63, guard ? 4 : 10, guard ? 0.035 : 0.072, dir, false);
  if (p.hp <= 0) {
    if (session.party) faint();
    if (!session.party || session.party.every(({ hunter }) => hunter.hp <= 0)) finish(false);
  }
}

// Attack timelines drive both telegraphs and active windows. A locked dive can be dodged after takeoff.

export { damage, strike, hurt };
