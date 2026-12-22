import { hunterAction } from '../content/hunter-actions.ts';
import { potion, flashPod, trap, stone, recoat } from '../content/items/definitions.ts';
import { periodicTicks, resistedDuration } from '../combat/buildup.js';
import { hunterConditions, supplies, weaponEdge } from '../content/balance.ts';
import { bow, chargeBlade, dualBlades, swings } from '../content/weapons.ts';
import { bossModel } from '../bosses/registry.js';
import { zones } from '../combat/zones.js';
import { activeEncounter, controls, feedback, session } from '../game/state.js';
import { PI, abs, clamp, floor, max, min, mix, sin, smooth } from '../core/math.ts';
import { MAX_HP } from '../content/balance.ts';
import { act, equip, spend } from './actions.js';
import { setMove, topple } from '../bosses/moves.js';
import {
  burst,
  crescent,
  focusShot,
  juice,
  mountImpact,
  notice,
  number,
  ring,
  tell,
} from '../effects/feedback.js';
import { GOLD } from '../core/colors.js';
import { damage } from '../combat/damage.js';
import { shoot } from '../combat/bow.js';
import { unleash } from '../combat/weapons.js';
import { edge } from '../combat/status.js';

function grip() {
  return bossModel().grip(session.rig);
}
function releaseGrip(p) {
  const { left, right } = activeEncounter();
  p.vy = -362;
  p.invSpan = p.inv = 0.72;
  p.y = min(p.y, -104);
  p.x = clamp(p.x - p.f * 62, left, right);
  act(hunterAction.rest, 1);
  controls.keys.primary = false;
}
function rideStep(p, b, dir) {
  const pt = grip();
  if (p.action === hunterAction.hook) {
    let t = smooth((p.at / p.duration - 0.19) / 0.81);
    p.x = mix(p.ox, pt.x, t);
    p.y = mix(p.oy, pt.y, t) - 63 * sin(t * PI);
    if (t >= 1) {
      act(hunterAction.mount, p.vault ? 3.9 : 3.1);
      p.rides++;
      p.f = -b.f;
      setMove('buck', p.duration + 0.28);
      p.swat = 0;
      focusShot(0.24, 0.51);
      mountImpact(pt.x, pt.y, p.f, 0);
      burst(pt.x, pt.y, 18, GOLD, 210);
    }
    return;
  }
  if (b.move !== 'buck') {
    releaseGrip(p);
    return;
  }
  p.x = pt.x;
  p.y = pt.y;
  p.f = -b.f;
  p.invSpan = p.inv = 0.39;
  if (controls.pending[' ']) {
    controls.pending[' '] = 0;
    releaseGrip(p);
    return;
  }
  if (controls.pending.secondary) {
    controls.pending.secondary = 0;
    const arena = activeEncounter();
    let aim = dir || (b.x < (arena.left + arena.right) / 2 ? -1 : 1);
    b.f = -aim;
    b.aimDir = aim;
    const { left, right } = activeEncounter();
    b.wall = aim === 1 ? right - 129 : left + 129;
    b.impactWall = abs(b.wall - b.x) <= 985;
    b.dist = min(985, abs(b.wall - b.x));
    b.ramHunter = p.id;
    p.f = aim;
    setMove('ram', 0.48 + b.dist / 1560);
    releaseGrip(p);
    return;
  }
  if ((controls.pending.primary || controls.keys.primary) && p.swat <= 0) {
    p.swat = 0.34;
    p.mountHits++;
    controls.pending.primary = 0;
    const { roles, wound } = activeEncounter().profile;
    const targets = zones();
    let h = targets.find((a) => a.key === (dir === b.f ? roles.high : roles.head)) ?? targets[0];
    const beat = p.mountHits;
    crescent(
      pt.x,
      pt.y - 30,
      p.f,
      96 + 16 * beat,
      beat === 3 ? '#ff993f' : '#fff1aa',
      beat === 2 ? -0.74 : 0.98,
      beat === 3,
    );
    if (p.mountHits >= 3) {
      b.woundSpan[h.key] = b.wound[h.key] = wound.mounted;
      p.wounds++;
      topple(2.65);
      damage(h, 337, 'ride');
      releaseGrip(p);
    } else damage(h, 112, 'grip');
    if (b.move !== 'buck' && p.action === hunterAction.mount) releaseGrip(p);
  } else if (p.at >= p.duration) {
    releaseGrip(p);
  }
}
function utilities(p, b, dt, dir) {
  for (let k of ['hookCD', 'artCD', 'skid', 'swat', 'queueTime', 'drinkT'])
    p[k] = max(0, (p[k] || 0) - dt);
  p.ward = p.ward - dt < 1e-9 ? 0 : p.ward - dt;
  p.buildup = max(0, p.buildup - dt * 2.4);
  feedback.hintTime -= dt;
  for (const key of ['burn', 'poison']) {
    if (!p[key]) continue;
    const rule = hunterConditions[key];
    const ticks = periodicTicks(p, key, dt, rule.interval);
    if (ticks) {
      p.hp = max(1, p.hp - rule.damage * ticks);
      burst(p.x, p.y - 54, 5, rule.color, 95);
    }
  }
  if (p.recovery > 0 && p.hp > 0) {
    const rule = hunterConditions.recovery;
    const ticks = periodicTicks(p, 'recovery', dt, rule.interval);
    const amount = min(rule.amount * ticks, MAX_HP - p.hp);
    if (amount > 0) {
      p.hp += amount;
      p.trail = max(p.trail, p.hp);
      number('+' + amount, p.x, p.y - 105, '#93ffbd', 22);
    }
  }
  // Start the full lock after knockback. Keep the timers aligned with the action.
  if (p.action === hunterAction.stunned) {
    p.dizzy = p.dizzy - dt < 1e-9 ? 0 : p.dizzy - dt;
    p.static = p.static - dt < 1e-9 ? 0 : p.static - dt;
  }

  if (p.action === hunterAction.mount || p.action === hunterAction.hook) {
    rideStep(p, b, dir);
    return true;
  }
  if (p.demon) {
    p.regen = 0.64;
    const drainScale = 1 - Math.min(0.8, Math.max(0, p.buffs?.stamina?.amount ?? 0));
    p.st = max(0, p.st - dt * 10 * drainScale);
    if (!p.st) p.demon = false;
  }
  if (p.action === hunterAction.rest && p.queueTime > 0 && p.y === 0) equip(p, p.queue);
  if ((p.dizzy || p.static) && p.action === hunterAction.rest && p.y === 0) {
    act(hunterAction.stunned, max(p.dizzy, p.static));
  }
  if (p.action === hunterAction.drink && p.at > 0.49 && !p.struck) {
    p.struck = true;
    p.potions--;
    let n = min(supplies.heal, MAX_HP - p.hp);
    p.hp += n;
    p.trail = max(p.trail, p.hp);
    p.heal = 0.85;
    p.recovery = hunterConditions.recovery.duration;
    p.recoveryClock = 0;
    burst(p.x, p.y - 50, 42, '#74ffb3', 210, 'heal');
    ring(p.x, p.y - 49, 115, '#66ffb1', 0.57);
    number('+' + n, p.x, p.y - 95, '#93ffbd', 32);
  }
  if (p.action === hunterAction.hone) {
    if (floor(p.at * 14) !== floor((p.at - dt) * 14))
      burst(p.x + p.f * (38 + 27 * sin(p.at * 14)), -43, 5, '#ffb841', 140);
    if (p.at > 1.18 && !p.struck) {
      p.struck = true;
      p.sharps[p.weapon] = weaponEdge.max;
      p.glint = 0.38;
      ring(p.x, -49, 81, '#93f9ff', 0.34);
      tell(p.weapon === 4 ? 'Coating restored' : 'Sharpness restored');
    }
  }
  if (p.action === hunterAction.set && p.at > 0.42 && !p.struck) {
    p.struck = true;
    if (session.snare) return tell('Trap already set');
    session.snare = {
      x: p.x,
      lit: 0,
      hunterId: p.id,
      kind: trap.use.effect.kind ?? 'vine',
      duration: trap.use.effect.duration,
      damage: trap.use.effect.damage,
    };
    p.traps--;
    burst(p.x, 0, 18, '#bbff64', 124);
    ring(p.x, -8, 146, '#c9ffb8', 0.39, 0.19);
  }
  if (p.action === hunterAction.draw) {
    p.level = p.at >= bow.fullDraw ? 3 : p.at >= bow.secondDraw ? 2 : 1;
    p.x += dir * dt * bow.strafe;
    p.moving = !!dir && p.y === 0;
    if (controls.keys.primary === undefined) {
      // Focus loss or pause cleared the input without an intentional release.
      p.level = 0;
      act(hunterAction.rest, 1);
    } else if (!controls.keys.primary || (!controls.keys.aimPoint && p.at > 1.29)) {
      shoot(p, 'shot', p.level);
      act('loose', 0.35);
    } else if (controls.keys.aimPoint) p.at = min(p.at, bow.fullDraw);
  }
  if (p.action === hunterAction.guard) {
    if (controls.keys.secondary) {
      // Allow holding Right Click continuously to Guard incoming attacks while stamina holds.
      p.at = min(p.at, chargeBlade.guard.perfectWindow + 0.3);
    } else if (p.at >= chargeBlade.guard.perfectWindow) {
      act(hunterAction.rest, 1);
    }
  }
  return false;
}

const artFollowThrough = new Set([
  'slash',
  'spirit',
  'iai',
  'loose',
  'cbCombo',
  'pound',
  'perfectCounter',
  'twin',
  'golf',
  'fan',
]);

function tryArt(p) {
  const a = p.action;
  const air = p.y < 0;
  let ready = a === 'rest' || (air && (a === 'draw' || a === 'charge'));
  if (air && a === 'plunge') ready = p.struck || p.at >= 0.13;
  if (artFollowThrough.has(a) && p.at >= p.duration * 0.62) {
    const hits =
      a === 'twin' ? dualBlades.combo[clamp(p.combo || 1, 1, 4) - 1].hits.length : (swings[a]?.[0] ?? 0);
    ready = a === 'fan' ? p.struck : p.hits >= hits;
  }
  if (!ready) return false;
  controls.pending.r = 0;
  unleash(p);
  return true;
}

function use(k) {
  if (session.training && ['e', 'f', 'g'].includes(k))
    return tell('Unavailable against a training dummy');
  let p = session.player,
    b = session.boss;
  if (p.action === hunterAction.hurt || p.hp <= 0 || p.action === hunterAction.stunned) return;
  if (['mount', 'hook'].includes(p.action)) return;

  if (k === 'f' && (p.action === hunterAction.rest || p.action === hunterAction.charge || p.action === hunterAction.draw)) {
    if (session.party?.some(({ hunter }) => hunter !== p && ['hook', 'mount'].includes(hunter.action)))
      return tell('A teammate is grappling');
    let anchor = grip(),
      d = Math.hypot(p.x - anchor.x, p.y - anchor.y),
      jump = p.y < -68 && d < 241;
    if ((!jump || p.hookCD > 10) && p.hookCD > 0) return tell('Hook cooling down');
    if (d > 837) return tell('Move closer to grapple');
    if (!spend(jump ? 12 : 23)) return tell('Recover stamina');
    controls.pending = {};
    p.ox = p.x;
    p.oy = p.y;
    p.level = 0;
    p.sheathed = false;
    p.f = Math.sign(anchor.x - p.x) || p.f;
    p.invSpan = p.inv = 0.64;
    p.vy = 0;
    p.vault = jump;
    p.hookCD = jump ? 11 : 14;
    p.mountHits = p.swat = 0;
    act(hunterAction.hook, jump ? 0.19 : 0.49);
    ring(p.x, p.y - 67, 46, '#91fff4', 0.25);
    return;
  }
  if (k === 'r') {
    if (!tryArt(p) && (artFollowThrough.has(p.action) || (p.y < 0 && p.action === hunterAction.plunge)))
      controls.pending.r = 0.23;
    return;
  }
  if (k === 't' && p.action === hunterAction.rest && p.y === 0) {
    if (edge(p) >= weaponEdge.max) return tell(p.weapon === 4 ? 'Coating full' : 'Blade ready');
    act(hunterAction.hone, (p.weapon === 4 ? recoat : stone).use.duration);
    p.sheathed = false;
    return;
  }
  if (k === 'g' && p.y === 0 && p.action === hunterAction.rest) {
    if (!p.traps || session.snare) return tell(session.snare ? 'Trap already set' : 'No traps left');
    act(hunterAction.set, trap.use.duration);
    return;
  }
  if (
    k === 'q' &&
    p.potions > 0 &&
    p.potCD <= 0 &&
    p.hp < MAX_HP &&
    ['rest', 'charge', 'draw'].includes(p.action)
  ) {
    p.level = 0;
    p.potCD = potion.use.cooldown;
    act(hunterAction.drink, potion.use.duration);
    return;
  }

  if (k === 'e' && p.pods > 0 && p.podCD <= 0) {
    p.pods--;
    p.podCD = flashPod.use.cooldown;
    let pt = bossModel().head(session.rig);
    feedback.flash = 0.84;
    juice(pt.x, pt.y, 12, 0.115, 1, true);
    burst(pt.x, pt.y, 52, '#fff9ac', 500);
    ring(pt.x, pt.y, 430, '#fffde5', 0.44);
    feedback.fx.push({
      type: 'star',
      x: pt.x,
      y: pt.y,
      life: 0.46,
      max: 0.46,
      size: 218,
      color: '#fffad2',
    });
    const { attacks, flash } = activeEncounter().profile;
    const big = attacks.includes(b.move);
    const duration = resistedDuration(
      b,
      'flash',
      big ? flash.knockdown : flash.duration,
      activeEncounter().profile,
    );
    topple(duration, 'flash');
    notice(big ? 'FLASH KNOCKDOWN' : 'BLINDED', 1.06, '#fff2ae');
  }
}

export { use, grip, utilities, tryArt };
