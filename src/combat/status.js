import { affinityFactor, elementDamage } from './attributes.ts';
import { combatTuning } from '../content/attributes.ts';
import { weaponCard } from '../content/armory.ts';
import { equipmentPower } from '../content/weapons/equipment.ts';
import { isHeavy } from './rules.ts';
import { ARMS, chargeBlade } from '../content/weapons.ts';
import { hunterConditions, weaponEdge } from '../content/balance.ts';
import { clamp, max, min, rnd } from '../core/math.ts';
import { burst, focusShot, gust, juice, notice, ring, tell } from '../effects/feedback.js';
import { woundPart } from './parts.js';
import { applyBuildup } from './buildup.js';
import { activeEncounter, feedback, session } from '../game/state.js';
import { act, spend } from '../hunter/actions.js';

function edge(p) {
  return p.sharps[p.weapon];
}
function tiers(p, id = p.weapon) {
  const value = p.sharps[id];
  return value > 72 ? 3 : value > 39 ? 2 : value > 14 ? 1 : 0;
}
function modifyHit(p, b, h, power, k) {
  return resolveHit(p, b, h, power, k).physical;
}
export function resolveHit(p, b, h, power, k) {
  let critical = 1,
    element = 0,
    blast = 0,
    elementColor = '';
  const encounter = activeEncounter().profile;
  const { wound } = encounter;
  let part = h.key,
    physical = !['bomb','wall', 'trap', 'toxin', 'ride', 'meteorRock'].includes(k);
  const id = ['shot', 'spread', 'pierce'].includes(k) ? 4 : p.weapon;
  let mod = physical ? combatTuning.sharpness[tiers(p, id)] : 1;
  if (p.ward > 0) mod *= combatTuning.ward;
  if (b.wound[part] > 0) mod *= part === 'body' ? wound.bodyBonus : wound.bonus;
  if (b.move === 'pant') mod *= combatTuning.exhausted;
  if (physical) {
    const card = weaponCard(p, id);
    const { stats } = card;
    critical = stats.affinity ? affinityFactor(stats.affinity, rnd()) : 1;
    element = elementDamage(card, encounter, part, k);
    if (element) elementColor = combatTuning.colors[card.element.type];
    if (b.move === 'down' && b.downCause === 'sleep') {
      mod *= combatTuning.wakeUp;
      b.downCause = '';
      b.t = b.d;
    }
    let attackBuff = 0;
    for (const [key, entry] of Object.entries(p.buffs ?? {})) {
      const kind = entry.stat ?? key.split(':')[0];
      if (kind === 'attack' && entry.seconds > 0) attackBuff += entry.amount ?? 0;
    }
    const attackMod =
      (1 + attackBuff) *
      Math.max(0.25, 1 - (p.debuffs?.attack?.amount ?? 0)) *
      (1 + (b.debuffs?.defense?.amount ?? 0));
    power = equipmentPower(power, stats) * attackMod;
    let old = p.sharps[id];
    const wear = ARMS[id].wear * weaponEdge.wearRate * (part === 'body' ? combatTuning.bodyWear : 1);
    // A piercing arrow spends coating once per body part; SAED phials don't drain sword sharpness.
    if (!h.coated && k !== 'saedPhial')
      p.sharps[id] = max(0, old - (wear * weaponEdge.max) / stats.sharpness);
    if (old > 14 && p.sharps[id] <= 14)
      tell(id === 4 ? 'T  ·  Recoat arrows' : 'T  ·  Sharpen weapon', 2.5);
    if (!session.training) blast = applyBuildup(p, b, id, k, part, power, encounter);
  }
  if (!session.training) woundPart(p, b, h, k, power, wound);
  if (isHeavy(k) && !h.cutIndex) {
    feedback.hitCut = 0.17;
    if (feedback.focus.time < 0.25) focusShot(k === 'wall' ? 0.47 : 0.26, 0.42);
    gust(h.x);
  }
  return { physical: power * mod * critical, critical, element, elementColor, blast };
}
function afflict(p, b, n, move) {
  const { ailments, roles } = activeEncounter().profile;
  const resistance = weaponCard(p).stats.statusResistances;
  const factor = (type) => 1 - (resistance?.[type] ?? 0);
  const effect = ailments[move];
  if (effect === 'burn' && factor('burn')) {
    p.burn = hunterConditions.burn.duration * factor('burn');
    tell(
      factor('burn') === 1 ? 'Burning   ·   Roll twice to clear' : 'Burning   ·   Roll to cool down',
      2,
    );
  }
  if (effect === 'venom' && factor('poison') && !b.broken[roles.sever] && b.rage) {
    p.poison = hunterConditions.poison.duration * factor('poison');
    tell('Poison   ·   Use Antidote (Tab)');
  }
  if (effect === 'dizzy') p.dizzy = hunterConditions.stun * factor('stun');
  if (effect === 'static') p.static = hunterConditions.paralysis * factor('paralysis');
  p.buildup += n * factor('stun');
  if (p.buildup > combatTuning.hunterStunThreshold) {
    p.buildup = 0;
    p.dizzy = hunterConditions.stun * factor('stun');
  }
}
function avoid(p, b, n, source) {
  if (p.action === 'mount' || p.action === 'hook') return true;
  const guard = chargeBlade.guard;
  const freshPerfectGuard = p.action === 'guard' && p.at < guard.perfectWindow && p.st >= guard.stamina;
  if (p.inv > 0 && !freshPerfectGuard) {
    if (p.action === 'roll' && !p.perfect && p.at < 0.185) {
      p.perfect = true;
      p.st = min(100, p.st + 23);
      p.invSpan = p.inv = 0.68;
      p.wardSpan = p.ward = 4;
      p.evades++;
      focusShot(0.48, 0.24);
      p.glint = 0.57;
      notice('PERFECT DODGE', 0.81, '#afffff', 'ATTACK UP');
      burst(p.x, p.y - 52, 28, '#83ffff', 273);
      ring(p.x, p.y - 48, 165, '#80ffff', 0.38);
    }
    return true;
  }
  if (p.action === 'guard') {
    const perfect = p.at < guard.perfectWindow && p.st >= guard.stamina;
    p.f = Math.sign(b.x - p.x) || p.f;
    if (perfect) {
      spend(guard.stamina);
      p.invSpan = p.inv = 0.64;
      p.glint = 0.58;
      ring(p.x + p.f * 42, p.y - 64, 136, '#66eeff', 0.36);
      burst(p.x + p.f * 44, p.y - 60, 34, '#ffe262', 380);
      notice('PERFECT GUARD', 1, '#ffe878', 'SHOCKWAVE COUNTER');
      act('perfectCounter', guard.counterDuration);
      p.wardSpan = p.ward = 3;
      focusShot(0.32, 0.28);
      return true;
    }
    // If stamina already crossed below the guard threshold while holding the shield,
    // the next incoming hit shatters the Hunter's guard and blows them back!
    if (p.st <= guard.breakThreshold) {
      p.st = 0;
      p.regen = 1.25;
      p.level = 0;
      ring(p.x + p.f * 38, p.y - 62, 168, '#ff6e36', 0.38);
      burst(p.x + p.f * 40, p.y - 62, 32, '#ff8e3c', 460, 'shard');
      notice('GUARD BREAK!', 1.05, '#ff7354', 'SHIELD SHATTERED');
      return false;
    }
    // Scale stamina drain to incoming hit weight (light hits drain less, heavy hits drain much more).
    const staminaScale = 1 - Math.min(0.8, Math.max(0, p.buffs?.stamina?.amount ?? 0));
    const cost = clamp(Math.round(guard.hitBase + n * guard.hitScale), guard.hitMin, guard.hitMax) * staminaScale;
    p.st = max(0, p.st - cost);
    p.regen = 0.68;
    const strained = p.st <= guard.breakThreshold;
    p.invSpan = p.inv = 0.28;
    p.glint = strained ? 0.45 : 0.32;
    ring(
      p.x + p.f * 42,
      p.y - 64,
      strained ? 114 : 86,
      strained ? '#ff7c36' : '#ffd94a',
      strained ? 0.3 : 0.24,
    );
    burst(
      p.x + p.f * 44,
      p.y - 60,
      strained ? 26 : 18,
      strained ? '#ff8b38' : '#ffe262',
      strained ? 330 : 250,
    );
    if (strained) tell('Guard strained  ·  Low stamina!', 1.15);
    p.x -= p.f * (18 + clamp(n * 0.45, 0, 26));
    juice(
      p.x,
      p.y - 57,
      clamp(4 + n * 0.14, 4, 10),
      clamp(0.036 + n * 0.0012, 0.036, 0.085),
      p.f,
      false,
    );
    return true;
  }
  return false;
}

export { edge, modifyHit, avoid, afflict, tiers };
