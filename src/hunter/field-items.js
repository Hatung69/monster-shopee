import { items } from '../content/items/index.ts';
import { MAX_HP } from '../content/balance.ts';
import { hunterAction } from '../content/hunter-actions.ts';
import { damage } from '../combat/damage.js';
import { zones } from '../combat/zones.js';
import { burst, notice, number, ring, tell } from '../effects/feedback.js';
import { finish } from '../game/finish.js';
import { session } from '../game/state.js';

export const CAPTURE_HP_RATIO = 0.25;
export const CAPTURE_TRANQ_THRESHOLD = 2;

export function buffTotal(p, stat) {
  if (!p?.buffs) return 0;
  let total = 0;
  for (const [key, entry] of Object.entries(p.buffs)) {
    const kind = entry.stat ?? key.split(':')[0];
    if (kind === stat && entry.seconds > 0) total += entry.amount ?? 0;
  }
  return total;
}

export function buffRegenBonus(p, stat) {
  if (!p?.buffs) return 0;
  let total = 0;
  for (const [key, entry] of Object.entries(p.buffs)) {
    const kind = entry.stat ?? key.split(':')[0];
    if (kind === stat && entry.seconds > 0) total += entry.regenBonus ?? 0;
  }
  return total;
}

export function tryCapture(b = session.boss) {
  if (!b || session.mode !== 'play' || session.training) return false;
  if (b.hp <= 0 || b.hp / b.max > CAPTURE_HP_RATIO) return false;
  if (!(b.caught > 0) || (b.tranq || 0) < CAPTURE_TRANQ_THRESHOLD) return false;
  session.captured = true;
  burst(b.x, b.y - 90, 48, '#ffb2f0', 360);
  ring(b.x, b.y - 60, 240, '#a6f4ff', 0.55);
  notice('MONSTER CAPTURED!', 1.5, '#9bf7ff', 'QUEST COMPLETE');
  finish(true, true);
  return true;
}

/**
 * Extensible Item Effect Registry.
 * New item effects can be registered without modifying core input, wheel, or pouch code.
 */
export const fieldEffects = {
  heal(p, e) {
    if (p.hp >= MAX_HP) return false;
    const amount = e.full ? MAX_HP - p.hp : Math.min(e.amount, MAX_HP - p.hp);
    if (amount <= 0) return false;
    p.hp += amount;
    p.trail = Math.max(p.trail, p.hp);
    p.heal = 0.95;
    burst(p.x, p.y - 54, 46, e.full ? '#ffe57a' : '#74ffb3', 235, 'heal');
    ring(p.x, p.y - 50, 128, e.full ? '#fff19c' : '#66ffb1', 0.52);
    number('+' + amount, p.x, p.y - 98, e.full ? '#fff49e' : '#93ffbd', 34);
    return true;
  },
  snare(p, e) {
    if (session.training) {
      tell('Unavailable against a training dummy');
      return false;
    }
    if (session.snare) {
      tell('Trap already set');
      return false;
    }
    const kind = e.kind ?? 'vine';
    session.snare = {
      x: p.x,
      lit: 0,
      hunterId: p.id,
      kind,
      duration: e.duration,
      damage: e.damage,
    };
    const isShock = kind === 'shock';
    burst(p.x, 0, 22, isShock ? '#ffe85c' : '#bbff64', 145);
    ring(p.x, -8, 152, isShock ? '#fff29c' : '#c9ffb8', 0.4, 0.2);
    return true;
  },
  buff(p, e) {
    const key = e.group ? `${e.stat}:${e.group}` : e.stat;
    if (p.buffs[key]) return false;
    p.buffs[key] = {
      stat: e.stat,
      group: e.group,
      seconds: e.seconds,
      duration: e.seconds,
      amount: e.amount,
      regenBonus: e.regenBonus ?? 0,
    };
    const color =
      e.stat === 'attack' ? (e.group === 'drug' ? '#ff4d4d' : '#ff8654') : e.stat === 'stamina' ? '#ffd754' : '#76eeff';
    ring(p.x, p.y - 60, 96, color, 0.44);
    burst(p.x, p.y - 58, 16, color, 175);
    return true;
  },
  debuff(p, e) {
    const target = e.target === 'boss' ? session.boss : p;
    if (!target) return false;
    if (!target.debuffs) target.debuffs = {};
    if (target.debuffs[e.stat]) return false;
    target.debuffs[e.stat] = { seconds: e.seconds, duration: e.seconds, amount: e.amount };
    const x = e.target === 'boss' ? target.x : p.x;
    const y = e.target === 'boss' ? target.y - 80 : p.y - 60;
    ring(x, y, e.target === 'boss' ? 140 : 92, '#c87eff', 0.44);
    burst(x, y, 20, '#d89bff', 220);
    if (e.target === 'boss') {
      notice(e.stat === 'defense' ? 'ARMOR SUNDERED' : 'WEAKENED', 0.9, '#dfb2ff');
    }
    return true;
  },
  cleanse(p) {
    const hasDebuff = p.debuffs && Object.keys(p.debuffs).length > 0;
    if (!p.burn && !p.poison && !p.buildup && !hasDebuff) return false;
    p.burn = p.burnClock = p.poison = p.poisonClock = p.buildup = 0;
    if (p.debuffs) p.debuffs = {};
    burst(p.x, p.y - 45, 24, '#85ffce', 145, 'heal');
    return true;
  },
  explode(p, e) {
    if (p.bomb) return false;
    p.bomb = { x: p.x, y: p.y - 64, f: p.f, age: 0, power: e.power, radius: e.radius };
    return true;
  },
  tranq(p, e) {
    if (session.training) {
      tell('Unavailable against a training dummy');
      return false;
    }
    const b = session.boss;
    const at = { x: p.x + p.f * 78, y: p.y - 42 };
    burst(at.x, at.y, 28, '#f8a5e8', 210);
    ring(at.x, at.y, e.radius * 0.72, '#eab0ff', 0.42);
    if (!b || b.hp <= 0) return true;
    const inRange =
      Math.hypot(b.x - at.x, b.y - 60 - at.y) <= e.radius + 90 ||
      zones().some((hit) => Math.hypot(hit.x - at.x, hit.y - at.y) - hit.r <= e.radius);
    if (inRange) {
      b.tranq = (b.tranq || 0) + e.power;
      b.tranqTimer = e.duration;
      burst(b.x, b.y - 75, 18, '#ffb8f0', 180);
      if (!tryCapture(b)) {
        if (b.tranq >= CAPTURE_TRANQ_THRESHOLD) {
          tell(
            b.hp / b.max <= CAPTURE_HP_RATIO
              ? 'Tranq ready · Lure into a trap!'
              : 'Tranq applied · Weaken monster below 25% HP',
          );
        } else {
          tell(`Tranq mist (${b.tranq}/${CAPTURE_TRANQ_THRESHOLD})`);
        }
      }
    }
    return true;
  },
};

export function registerItemEffect(type, handler) {
  if (!type || typeof handler !== 'function') throw new TypeError('Invalid item effect handler');
  fieldEffects[type] = handler;
}

export function hasItemEffect(type) {
  return Object.hasOwn(fieldEffects, type);
}

export function getItemEffect(type) {
  return hasItemEffect(type) ? fieldEffects[type] : undefined;
}

export function useFieldItem(p, id) {
  if (!Object.hasOwn(p.items, id) || !p.items[id]) return tell('Pouch empty');
  if (p.itemCooldowns[id] > 0) return tell('Item cooling down');
  if (p.action !== hunterAction.rest || p.hp <= 0 || p.y !== 0)
    return tell('Wait until grounded and ready');
  const item = items.get(id),
    use = item.use;
  const handler = use ? getItemEffect(use.effect.type) : undefined;
  if (!use || !handler?.(p, use.effect)) return tell('No effect');
  p.items[id]--;
  p.itemCooldowns[id] = use.cooldown;
  tell(item.name);
}

export function bombPoint(b) {
  const t = Math.min(1, b.age / 0.48);
  return { x: b.x + b.f * 260 * t, y: b.y * (1 - t) - 320 * t * (1 - t) };
}

function tickTimedEffects(map, dt) {
  if (!map) return;
  for (const key in map) {
    if ((map[key].seconds -= dt) <= 0) delete map[key];
  }
}

export function tickItems(p, dt, boss = session.boss) {
  for (const id in p.itemCooldowns) p.itemCooldowns[id] = Math.max(0, p.itemCooldowns[id] - dt);
  tickTimedEffects(p.buffs, dt);
  tickTimedEffects(p.debuffs, dt);
  if (boss?.debuffs) tickTimedEffects(boss.debuffs, dt);
  const b = p.bomb;
  if (!b) return;
  b.age += dt;
  if (b.age < 0.48) return;
  p.bomb = null;
  const at = bombPoint(b);
  burst(at.x, at.y - 12, 44, '#ffa53c', 340);
  ring(at.x, at.y, b.radius, '#ffe197', 0.32);
  // Only the nearest overlapping part receives damage.
  let best = b.radius,
    target;
  for (const hit of zones()) {
    const distance = Math.hypot(hit.x - at.x, hit.y - at.y) - hit.r;
    if (distance <= best) {
      best = distance;
      target = hit;
    }
  }
  if (target) damage(target, b.power, 'bomb', at);
}
