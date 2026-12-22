import { statusFactor } from './attributes.ts';
import { weaponCard } from '../content/armory.ts';
import { combatTuning, extraConditions } from '../content/attributes.ts';
import { session } from '../game/state.js';
import { recordDamage } from '../game/diagnostics.ts';
import { topple } from '../bosses/moves.js';
import { burst, notice } from '../effects/feedback.js';
import { max, min, floor } from '../core/math.ts';
import { chargeBlade, hammer } from '../content/weapons.ts';
function starterShock(effect, k, rules) {
  if (effect === 'shockSpread') return k === 'spread' ? rules.spread : 0;
  if (effect !== 'shockBlade') return 0;
  switch (k) {
    case 'saed':
      return chargeBlade.saed.slamPara;
    case 'saedPhial':
      return chargeBlade.saed.phials.para;
    case 'cbCounter':
      return chargeBlade.guard.counterPara;
    case 'cbThrust':
      return combatTuning.thrustShock;
    case 'plunge':
      return chargeBlade.plunge.para;
    default:
      return rules.sword;
  }
}

// Returns flat blast damage so the primary hit can cap and account for it once.
export function applyBuildup(p, b, id, k, part, power, encounter) {
  const card = weaponCard(p, id);
  const effect = card.starterEffect;
  const status = card.status;
  const amount = (type) => (status?.type === type ? status.power : 0);
  const susceptibility = (type) => statusFactor(encounter, part, type);
  let stun = amount('stun');
  if (
    card.type === 'hammer' ||
    k === 'cbThrust' ||
    (card.type === 'chargeBlade' && k === 'plunge') ||
    k === 'tackle'
  ) {
    const scale =
      k === 'golfCounter'
        ? hammer.golf.counterStunScale
        : k === 'golf'
          ? hammer.golf.stunScale
          : card.type === 'hammer' && k === 'plunge'
            ? hammer.plunge.stunScale
            : 1;
    stun += (part === encounter.roles.head ? 1 : 0.29) * power * scale;
  }
  if (b.move !== 'down' && stun) {
    b.ko += stun * susceptibility('stun');
    const threshold = b.koThreshold ?? encounter.stunThreshold;
    if (b.ko >= threshold) {
      b.ko = 0;
      b.koThreshold = threshold + encounter.stunIncrease;
      topple(encounter.stunDuration, 'stun');
      notice('STUN!', 1.07, '#ffee91');
    }
  }
  const venom =
    (effect === 'venom'
      ? p.demon
        ? combatTuning.venom.demon
        : combatTuning.venom.base
      : amount('poison')) * susceptibility('poison');
  if (venom > 0 && !(b.poison > 0)) {
    const rules = encounter.poison;
    b.venomThreshold ??= rules.threshold;
    b.venomGrace = rules.grace;
    b.venom += venom;
    if (b.venom >= b.venomThreshold) {
      b.venom = 0;
      b.venomThreshold += rules.increase;
      b.poisonClock = 0;
      b.poison = rules.duration;
      notice('POISON', 0.8, '#dda4ff');
    }
  }
  const shock =
    (starterShock(effect, k, encounter.paralysis) + amount('paralysis')) * susceptibility('paralysis');
  if (shock > 0 && b.move !== 'down' && !b.para) {
    const rules = encounter.paralysis;
    const threshold = b.shockThreshold ?? rules.threshold;
    b.shock += shock;
    if (b.shock >= threshold) {
      b.shock = 0;
      b.shockThreshold = threshold + rules.increase;
      b.para = rules.duration;
      topple(rules.duration, 'paralysis');
      notice('PARALYSIS', 1, '#ffe78c');
    }
  }
  if (!status || !Object.hasOwn(extraConditions, status.type)) return 0;
  const type = status.type,
    rules = extraConditions[type];
  if (b[type] > 0 || (type === 'sleep' && b.move === 'down')) return 0;
  b.buildup ??= {};
  b.thresholds ??= {};
  const threshold = b.thresholds[type] ?? rules.threshold;
  b.buildup[type] = (b.buildup[type] ?? 0) + status.power * susceptibility(type);
  if (b.buildup[type] < threshold) return 0;
  b.buildup[type] = 0;
  b.thresholds[type] = threshold + rules.increase;
  notice(type.toUpperCase(), 0.9, rules.color);
  burst(b.x, b.y - 140, 18, rules.color, 220);
  if (type === 'blast') return rules.damage;
  if (type === 'sleep') topple(rules.duration, 'sleep');
  else {
    b[type] = rules.duration;
    b[type + 'Clock'] = 0;
  }
  return 0;
}

function tickDamage(b, key, rules, color, dt) {
  if (!(b[key] > 0)) return;
  const ticks = periodicTicks(b, key, dt, rules.interval);
  if (!ticks) return;
  // Periodic damage cannot land the killing blow.
  const n = max(0, min(ticks * rules.damage, b.hp - 1));
  b.hp -= n;
  session.stats.body += n;
  recordDamage(session.diagnostics, {
    amount: n,
    part: 'body',
    kind: key,
    elapsed: session.elapsed,
    isDot: true,
  });
  burst(b.x, b.y - 168, 6, color, 168);
}
export function tickConditions(b, dt, encounter) {
  if (encounter.stagger) {
    b.staggerCooldown = max(0, b.staggerCooldown - dt);
    b.stagger = max(0, b.stagger - encounter.stagger.decay * dt);
  }
  b.para = max(0, (b.para || 0) - dt);
  b.shock = max(0, b.shock - encounter.paralysis.decay * dt);
  b.ko = max(0, b.ko - encounter.stunDecay * dt);
  if (b.tranqTimer > 0) {
    b.tranqTimer = max(0, b.tranqTimer - dt);
    if (!b.tranqTimer) b.tranq = 0;
  }
  const rules = encounter.poison;
  const decayTime = max(0, dt - (b.venomGrace || 0));
  b.venomGrace = max(0, (b.venomGrace || 0) - dt);
  b.venom = max(0, b.venom - rules.decay * decayTime);
  tickDamage(b, 'poison', rules, '#bb62ff', dt);
  for (const type in b.buildup)
    b.buildup[type] = max(0, b.buildup[type] - extraConditions[type].decay * dt);
  tickDamage(b, 'burn', extraConditions.burn, extraConditions.burn.color, dt);
  tickDamage(b, 'bleed', extraConditions.bleed, extraConditions.bleed.color, dt);
  for (let k in b.wound) b.wound[k] = max(0, b.wound[k] - dt);
}

// Each affliction owns its tick phase, including the last tick at expiry.
export function periodicTicks(actor, key, dt, interval) {
  const clock = key + 'Clock';
  const elapsed = (actor[clock] || 0) + min(dt, actor[key]);
  const ticks = floor((elapsed + 1e-9) / interval);
  actor[key] = actor[key] - dt < 1e-9 ? 0 : actor[key] - dt;
  actor[clock] = actor[key] ? max(0, elapsed - ticks * interval) : 0;
  return ticks;
}

export function resistedDuration(b, kind, base, profile) {
  const key = kind + 'Count';
  const count = b[key] || 0;
  const rules = profile.controlResistance;
  b[key] = count + 1;
  return base * max(rules.minimum, 1 - count * rules[kind]);
}
