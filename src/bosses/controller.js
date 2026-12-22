import { resistedDuration, tickConditions } from '../combat/buildup.js';
import { projectiles } from '../combat/bow.js';
import { activeEncounter, feedback, session, hunterMember, withHunter } from '../game/state.js';
import { PI, TAU, abs, clamp, max, mix, rnd, sin, smooth } from '../core/math.ts';
import { burst, dust, flutterLeaves, notice, ring, slam } from '../effects/feedback.js';
import { setMove, topple } from './moves.js';
import { rebuildRig } from './registry.js';
import { zoneFor } from '../combat/zones.js';
import { GOLD } from '../core/colors.js';
import { damage, golfClash, hurt } from '../combat/damage.js';
import { finish } from '../game/finish.js';
import { environmentHit } from '../world/shared/hazards.js';

function hitHunters(b, within, amount, source = b.x, move = b.move, once = false) {
  if (!session.party) {
    if (once && b.done) return;
    const blocked = golfClash(session.player, within, source);
    if (!blocked && !within(session.player)) return;
    if (once) b.done = true;
    if (!blocked) hurt(amount, source, move);
    return;
  }
  const hit = b.hitHunters ?? (b.hitHunters = []);
  for (const member of session.party) {
    const p = member.hunter;
    if (session.mode !== 'play') break;
    if (p.hp <= 0 || (once && hit.includes(p.id))) continue;
    const blocked = golfClash(p, within, source);
    if (!blocked && !within(p)) continue;
    if (once) hit.push(p.id);
    if (!blocked) withHunter(member, () => hurt(amount, source, move));
  }
}

function behavior(b, p, dt, actions) {
  const encounter = activeEncounter().profile;
  projectiles(dt);
  if (session.mode !== 'play') return true;
  const sequence = b.moveSequence;
  let a = b.move,
    u = clamp(b.t / b.d);
  for (let k of [-1, 1]) if (b.walls[k] > 1) b.walls[k] = max(1, b.walls[k] - dt * 2);
  b.tired = max(0, b.tired - dt);
  actions.cooldowns(b, dt);
  tickConditions(b, dt, encounter);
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
      rebuildRig();
      const point = zoneFor('head');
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
  actions.motion(b, p, dt, a, u, old);
  if (session.mode !== 'play' || sequence !== b.moveSequence) return true;
  environmentHit(b, dt, session.hazards, activeEncounter().environment);
  if (session.mode !== 'play' || sequence !== b.moveSequence) return true;
  if (
    session.snare &&
    b.y > -18 &&
    abs(session.snare.x - b.x) < 165 &&
    !['buck', 'ram', 'down'].includes(a)
  ) {
    const { x, hunterId, kind = 'vine', duration, damage: trapDmg } = session.snare;
    session.snare = null;
    const isShock = kind === 'shock';
    b.trapX = x;
    b.trapKind = kind;
    b.caught = b.trapSpan = resistedDuration(b, 'trap', duration ?? encounter.trapDuration, encounter);
    burst(x, -22, 35, isShock ? '#ffe959' : '#a9ff8f', 340);
    ring(x, -6, 273, isShock ? '#fff59c' : '#baffaf', 0.53, 0.16);
    ring(x, -46, 152, isShock ? '#ffd43b' : '#6bffb9', 0.43, 0.6);
    topple(b.caught, 'trap');
    notice(isShock ? 'SHOCK TRAP' : 'VINE TRAP', 1.1, isShock ? '#ffe86b' : '#bcff89');
    withHunter(hunterMember(hunterId), () => damage(zoneFor('body'), trapDmg ?? 166, 'trap'));
    if (session.mode === 'play' && !session.training && b.hp > 0 && b.hp / b.max <= 0.25 && (b.tranq || 0) >= 2) {
      session.captured = true;
      notice('MONSTER CAPTURED!', 1.5, '#9bf7ff', 'QUEST COMPLETE');
      finish(true, true);
    }
    return true;
  }
  if (
    !session.training &&
    b.caught > 0 &&
    b.hp > 0 &&
    b.hp / b.max <= 0.25 &&
    (b.tranq || 0) >= 2
  ) {
    session.captured = true;
    notice('MONSTER CAPTURED!', 1.5, '#9bf7ff', 'QUEST COMPLETE');
    finish(true, true);
    return true;
  }
  b.caught = max(0, (b.caught || 0) - dt);
  if (!b.caught) b.trapKind = '';
  return session.mode !== 'play' || a !== b.move;
}

export function updateBoss(dt, actions) {
  const { left, right } = activeEncounter();
  let b = session.boss,
    p = session.player;
  const before = b.t / b.d;
  const oldX = b.x;
  b.t += dt;
  actions.timers?.(b, dt);
  b.blink -= dt;
  b.reaction = max(0, (b.reaction ?? 0) - dt);
  b.trail = max(b.hp, b.trail - dt * max(630, (b.trail - b.hp) * 1.4));
  feedback.heat = mix(feedback.heat, b.rage ? 1 : 0, dt * 1.7);
  if (behavior(b, p, dt, actions)) return;
  actions.resolve(b, p, dt, before, left, right, oldX);
}
export { hitHunters };
