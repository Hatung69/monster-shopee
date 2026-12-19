import { projectiles } from '../combat/bow.js';
import { activeEncounter, feedback, session, hunterMember, withHunter } from '../game/state.js';
import { PI, TAU, abs, clamp, floor, max, min, mix, rnd, sin, smooth } from '../core/math.ts';
import { burst, dust, flutterLeaves, gust, notice, ring, scar, slam } from '../effects/feedback.js';
import { chooseMove, setMove, topple } from './brain.js';
import { skeleton } from './skeleton.js';
import { localPoint, zones } from '../combat/zones.js';
import { GOLD } from '../core/colors.js';
import { damage, hurt } from '../combat/damage.js';
import { environmentHit } from '../world/hazards.js';
import { encounter } from '../content/balance.ts';
import { phases } from './patterns.ts';

const diveLanding = (b) => {
  const { left, right } = activeEncounter();
  return clamp(b.target + b.f * 56, left + 129, right - 129);
};
const chargeDistance = (b) => clamp((b.from - b.target) * b.f + 182, 340, 1020);

function hitHunters(b, within, amount, source = b.x, move = b.move, once = false) {
  if (!session.party) {
    if ((!once || !b.done) && within(session.player)) {
      if (once) b.done = true;
      hurt(amount, source, move);
    }
    return;
  }
  const hit = b.hitHunters ?? (b.hitHunters = []);
  for (const member of session.party) {
    const p = member.hunter;
    if (session.mode !== 'play') break;
    if (p.hp <= 0 || (once && hit.includes(p.id)) || !within(p)) continue;
    if (once) hit.push(p.id);
    withHunter(member, () => hurt(amount, source, move));
  }
}

function behavior(b, p, dt) {
  projectiles(dt);
  if (session.mode !== 'play') return true;
  let a = b.move,
    u = clamp(b.t / b.d);
  for (let k of [-1, 1]) if (b.walls[k] > 1) b.walls[k] = max(1, b.walls[k] - dt * 2);
  b.tired = max(0, b.tired - dt);
  b.wingCD -= dt;
  b.para = max(0, (b.para || 0) - dt);
  b.ko = max(0, b.ko - 8 * dt);
  if (b.poison > 0) {
    b.poison -= dt;
    if (floor(session.time * 2) !== floor((session.time - dt) * 2)) {
      let n = min(22, b.hp - 1);
      b.hp -= n;
      session.stats.body += n;
      burst(b.x, b.y - 168, 6, '#bb62ff', 168);
    }
  }
  for (let k in b.wound) b.wound[k] = max(0, b.wound[k] - dt);
  let old = b.x;
  if (a === 'ram') {
    b.y = b.alt * (1 - smooth(u * 3));
    b.x = b.from + b.aimDir * b.dist * smooth(u);
    if (rnd() < dt * 19) dust(b.x, 7);
    if (u >= 0.97) {
      let wall = b.impactWall;
      if (wall) {
        b.walls[b.aimDir] = 2.2;
        burst(b.x + b.aimDir * 164, -144, 35, '#778462', 524, 'shard');
        flutterLeaves(b.x + b.aimDir * 122, 31, 426);
      }
      b.y = 0;
      topple(wall ? 3.91 : 1.43);
      session.rig = skeleton(b, session.time);
      let point = zones()[0];
      notice(wall ? 'WALL SLAM!' : 'FLINCH SHOT', 1.12, GOLD);
      slam(b.x + b.aimDir * 144, 244);
      withHunter(hunterMember(b.ramHunter), () => damage(point, wall ? 576 : 197, 'wall'));
      return true;
    }
  }
  if (a === 'buck') {
    b.y = b.alt * (1 - smooth(u * 4)) - 24 * abs(sin(u * PI * 5));
    b.x = b.from + 21 * sin(u * TAU * 3);
    if (p.action !== 'mount') {
      b.y = 0;
      setMove('wait', 0.58);
    }
  }
  if (a === 'retreat') {
    b.x += b.f * 206 * dt;
    if (u >= 0.98) setMove('pant', 2.18);
  }
  if (a === 'turn' && u > 0.5 && !b.done) {
    b.f *= -1;
    b.done = true;
  }
  if (a === 'stomp') {
    const { impact, range } = phases.stomp;
    b.y = -112 * smooth((u - 0.21) / 0.21) * (1 - smooth((u - 0.45) / (impact - 0.45)));
    if (u >= impact && !b.land) {
      b.land = true;
      slam(b.x, 186);
      ring(b.x, -7, 247, '#fff2ae', 0.28, 0.13);
      for (const side of [-1, 1]) burst(b.x + side * 102, -5, 9, '#ff874b', 389, 'shard');
      hitHunters(b, (h) => abs(h.x - b.x) < range && h.y > -75, 31);
    }
  }
  if (a === 'charge') {
    const { lock, dash, end } = phases.charge;
    if (u < lock)
      b.target = p.x + clamp(p.run * 0.18, -70, 70) + (b.rollHabit >= 3 ? b.rollDir * 141 : 0);
    b.x = b.from + b.f * (39 * smooth(u * 4) - chargeDistance(b) * smooth((u - dash) / (end - dash)));
    if (u >= dash && !b.land) {
      b.land = true;
      gust(b.x);
      dust(b.x + b.f * 116, 23);
      burst(b.x + b.f * 76, -14, 12, '#f99456', 394);
    }
    if (u > dash - 0.02 && u < end + 0.06) {
      if (rnd() < dt * (feedback.lowFX ? 16 : 29)) dust(b.x + b.f * 108, 5);
      hitHunters(b, (h) => {
        const v = (b.x - h.x) * b.f;
        return v > -65 && v < 305 && h.y > -135;
      }, 30, b.x, 'charge', true);
    }
  }
  if (!['buck', 'ram', 'down', 'dive', 'stomp'].includes(a) && b.y < 0) b.y = min(0, b.y + dt * 962);
  b.stride += (abs(old - b.x) + (a === 'walk' ? 205 * dt : 0)) * 0.024;
  b.limp = mix(b.limp, b.hp / b.max < 0.25 ? 1 : 0, dt * 3);
  environmentHit(b, dt);
  if (session.mode !== 'play') return true;
  if (
    session.snare &&
    b.y > -18 &&
    abs(session.snare.x - b.x) < 165 &&
    !['buck', 'ram', 'down'].includes(a)
  ) {
    const { x, hunterId } = session.snare;
    session.snare = null;
    b.trapX = x;
    b.caught = 3.5;
    burst(x, -22, 35, '#a9ff8f', 340);
    ring(x, -6, 273, '#baffaf', 0.53, 0.16);
    ring(x, -46, 152, '#6bffb9', 0.43, 0.6);
    topple(3.5);
    notice('VINE TRAP', 1.1, '#bcff89');
    withHunter(hunterMember(hunterId), () => damage(
      zones().find((z) => z.key === 'body'),
      166,
      'trap',
    ));
    return true;
  }
  b.caught = max(0, (b.caught || 0) - dt);
  return session.mode !== 'play' || a !== b.move;
}

function fireSpan() {
  let b = session.boss,
    { mouth } = session.rig,
    { active, end } = phases.fire,
    t = clamp((b.t / b.d - active) / (end - active)),
    m = localPoint(mouth.x, mouth.y);
  return { x: m.x, y: m.y, len: 140 + 740 * smooth(t * 2.45) * smooth((1.07 - t) * 3.2), f: -b.f };
}

function launchFireRain(b, p, before, u) {
  const { lock, launch, impact, stagger, range, spacing } = phases.fireRain;
  if (before < lock && u >= lock) {
    const target = p.x + clamp(p.run * 0.13, -85, 85);
    const count = b.rage ? 5 : 3;
    const width = (count - 1) * spacing;
    const arena = activeEncounter();
    const left = clamp(target - width * 0.5, arena.left + range, arena.right - range - width);
    const lockedAt = session.time - (b.t - b.d * lock);
    b.rainTargets = Array.from({ length: count }, (_, i) => left + i * spacing)
      .sort((a, b) => abs(a - target) - abs(b - target))
      .map((x, i) => ({ x, lockedAt, impactAt: lockedAt + b.d * (impact - lock + i * stagger) }));
  }
  if (before >= launch || u < launch) return;
  const mouth = session.rig.mouth;
  const { x, y } = localPoint(mouth.x, mouth.y);
  for (const [i, target] of b.rainTargets.entries()) {
    b.fireballs.push({
      ...target,
      fromX: x,
      fromY: y,
      launchedAt: session.time,
      lift: 317 + i * 32,
    });
  }
  b.fireballs.sort((a, b) => a.impactAt - b.impactAt);
  b.rainTargets.length = 0;
  ring(x, y, 101, '#ffb558', 0.3, 0.72);
  burst(x, y, 17, '#ff993c', 413);
  feedback.shake = max(feedback.shake, 6);
}

function landFireballs(b) {
  const { range, damage } = phases.fireRain;
  while (b.fireballs.length && session.time >= b.fireballs[0].impactAt) {
    const { x } = b.fireballs.shift();
    scar(x, range, true);
    ring(x, -5, range * 1.6, '#ff9045', 0.4, 0.18);
    dust(x, 11);
    burst(x, -11, 18, '#ff7127', 405, 'shard');
    feedback.shake = max(feedback.shake, 9);
    hitHunters(b, (h) => abs(h.x - x) < range && h.y > -104, damage, x, 'fireRain');
    if (session.mode !== 'play') return;
  }
}

function bossStep(dt) {
  const { left, right } = activeEncounter();
  let b = session.boss,
    p = session.player;
  const before = b.t / b.d;
  b.t += dt;
  b.blink -= dt;
  b.trail = max(b.hp, b.trail - dt * max(630, (b.trail - b.hp) * 1.4));
  b.roarCD -= dt;
  feedback.heat = mix(feedback.heat, b.rage ? 1 : 0, dt * 1.7);
  if (behavior(b, p, dt)) return;
  let u = clamp(b.t / b.d),
    name = b.move;
  if (name === 'walk') {
    b.x -= b.f * (b.hp < b.max * 0.25 ? 147 : 234) * dt;
    if (abs(b.x - p.x) < 341) b.t = b.d;
    if (rnd() < dt * 9) dust(b.x + rnd(-70, 70), 3);
  }
  if (name === 'bite')
    b.x = b.from - b.f * (smooth((u - phases.bite.lunge) / 0.18) * b.lunge - 40 * smooth(u * 3));
  if (name === 'dive') {
    const { lock, drop, impact } = phases.dive;
    if (u < lock) b.target = clamp(p.x + (b.rollHabit >= 3 ? b.rollDir * 93 : 0), left, right);
    let high = b.broken.wings ? 113 : 218;
    b.y = -high * smooth(u / 0.295) * (1 - smooth((u - drop) / (impact - drop)));
    let dest = diveLanding(b);
    b.x = mix(b.from, dest, smooth((u - 0.16) / 0.58));
    if (u < 0.36 && !b.done && u > 0.115) {
      gust(b.x);
      b.done = true;
      dust(b.x, 29);
    }
    if (before < drop && u >= drop) {
      gust(b.x);
      ring(b.x, b.y - 138, 184, '#ffa36b', 0.33, 0.33);
    }
  }
  if (name === 'down') {
    b.y = mix(b.alt, 0, smooth(b.t / 0.27));
    if (b.alt < 0 && b.y === 0 && !b.land) {
      b.land = true;
      slam(b.x, 146);
    }
  }
  b.x = clamp(b.x, left + 129, right - 129);
  session.rig = skeleton(b, session.time);
  landFireballs(b);
  if (session.mode !== 'play' || name !== b.move) return;
  if (name === 'fireRain') launchFireRain(b, p, before, u);
  const distance = (h) => (b.x - h.x) * b.f;
  if (name === 'bite') {
    const { active, end } = phases.bite;
    if (before < active && u >= active) {
      const { x, y } = localPoint(session.rig.mouth.x, session.rig.mouth.y);
      burst(x, y, 9, '#ffc979', 250);
    }
    if (u > active && u < end)
      hitHunters(b, (h) => distance(h) > 89 && distance(h) < 468 && h.y > -159, 24, b.x, 'bite', true);
  }
  if (name === 'tail') {
    // Only the retained tail length can cause a sweep hit.
    let range = b.broken.tail ? 154 : 366;
    if (u > phases.tail.active && u < phases.tail.end)
      hitHunters(b, (h) => abs(distance(h)) < range && h.y > -94, 28, b.x, 'tail', true);
    if (!b.land && u > phases.tail.impact && name === b.move) {
      b.land = true;
      let tx = session.rig.tail[session.rig.tail.length - 1];
      let q = localPoint(tx.x, tx.y);
      scar(q.x, 94, false);
      dust(q.x, 24);
      gust(q.x);
      ring(q.x, -7, b.broken.tail ? 111 : 206, '#ff9961', 0.36, 0.18);
      burst(q.x, -7, 13, '#f58a46', 339, 'shard');
      feedback.shake = max(feedback.shake, 8);
    }
  }
  if (name === 'fire' && u >= phases.fire.active && u < phases.fire.end) {
    let f = fireSpan();
    if (before < phases.fire.active) {
      gust(f.x);
      ring(f.x, f.y, 122, '#ff9037', 0.27, 0.63);
    }
    hitHunters(b, (h) => {
      const v = (h.x - f.x) * f.f;
      return v > -49 && v < f.len + 42 && h.y > -104;
    }, 19);
    if (session.mode !== 'play' || name !== b.move) return;
    b.scorch -= dt;
    if (b.scorch <= 0) {
      let x = f.x + f.len * f.f;
      scar(x, 132, true);
      b.scorch = 0.116;
      burst(x, -14, 9, '#ff6823', 137);
    }
  }
  if (name === 'roar' && u > phases.roar.impact && !b.done) {
    b.done = true;
    gust(b.x);
    let m = localPoint(session.rig.mouth.x, session.rig.mouth.y);
    feedback.wave = { x: m.x, y: m.y, t: 0 };
    ring(b.x, -4, 620, '#ff512d', 0.7, 0.16);
    ring(m.x, m.y, 266, '#ffb455', 0.37, 0.84);
    burst(m.x, m.y, 25, '#ff742f', 467);
    feedback.shake = 14;
    feedback.flare = 0.34;
    feedback.impact = { ...m, power: 15, dir: -b.f };
    hitHunters(b, (h) => abs(distance(h)) < 570, 9);
    if (session.mode === 'play') notice(b.finalRush ? 'LAST STAND' : 'ENRAGED', 1.21, '#ff9460');
  }
  if (name === 'dive' && u >= phases.dive.impact && !b.land) {
    b.land = true;
    slam(b.x, 235);
    ring(b.x, -24, 295, '#ff5631', 0.52, 0.24);
    burst(b.x, -32, 22, '#ff9d59', 512);
    hitHunters(b, (h) => abs(distance(h)) < phases.dive.range && h.y > -124, 36);
  }
  if (session.mode !== 'play' || name !== b.move) return;
  if (u >= 1 || b.t >= b.d) {
    if (['wait', 'walk', 'down', 'pant', 'turn', 'retreat'].includes(name)) chooseMove();
    else if (b.chain < 1 && name !== 'roar') {
      b.chain++;
      chooseMove();
    } else {
      b.chain = 0;
      setMove('wait', (b.rage ? 0.5 : 0.78) / encounter.attackSpeed);
    }
  }
}

// Impacts, persistent terrain damage and short-lived effects.

export { fireSpan, bossStep, diveLanding, chargeDistance };
