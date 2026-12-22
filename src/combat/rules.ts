import { breakThreshold, charge, encounter, hitstop, multipliers } from '../content/balance.ts';
import { chargeBlade, dualBlades, greatSword } from '../content/weapons.ts';
import type { Point } from '../core/math.ts';

export interface HitZone extends Point {
  key: string;
  r: number;
}
export interface Sweep extends Point {
  direction: number;
  reach: number;
  airborne: boolean;
  canReachWings: boolean;
  guided: boolean;
  weakParts?: readonly string[];
  roles?: { head: string; rear: string; high: string };
}

// All positions are in world coordinates. A deliberate turn may exclude
// targets behind the player, even if a large hitbox overlaps both sides.
export function selectTarget(zones: readonly HitZone[], sweep: Sweep): HitZone | null {
  const { x, y, direction, reach, airborne, canReachWings, guided } = sweep;
  const roles = sweep.roles ?? { head: 'head', rear: 'tail', high: 'wings' };
  let hit: HitZone | null = null,
    best = Infinity;
  for (const zone of zones) {
    const dx = (zone.x - x) * direction,
      dy = zone.y - y;
    if (dx < 0 && guided) continue;
    if (
      dx < -zone.r - 31 ||
      dx > reach + zone.r ||
      dy < -(airborne ? 118 : 103) - zone.r ||
      dy > 99 + zone.r
    )
      continue;
    if (zone.key === roles.high && !canReachWings) continue;
    const distance = Math.hypot(dx - reach * 0.46, dy * (airborne ? 0.78 : 0.97)) - zone.r;
    if (distance > reach * 0.63) continue;
    const preference =
      (sweep.weakParts?.includes(zone.key) ?? (zone.key === roles.head || zone.key === roles.rear))
        ? 76
        : zone.key === roles.high && airborne
          ? 112
          : 0;
    const score = distance - preference;
    if (score < best) {
      hit = zone;
      best = score;
    }
  }
  return hit;
}

export function levelOf(t: number): 0 | 1 | 2 | 3 {
  return t >= charge.full ? 3 : t >= charge.second ? 2 : t >= charge.first ? 1 : 0;
}
export const releaseLevel = (t: number) => (t > charge.over ? 2 : levelOf(t));

export function chargeDamageReduction(h: {
  weapon: number;
  hp: number;
  action: string;
  charge: number;
  level: number;
  at: number;
  duration: number;
}) {
  if (h.hp <= 0) return 0;
  if (h.weapon === 2 && h.action === 'dance' && h.at < h.duration * dualBlades.dance.armorEnd) {
    return dualBlades.dance.armor;
  }
  if (h.weapon === 5 && h.action === 'saed' && h.at < h.duration * chargeBlade.saed.armorEnd) {
    return chargeBlade.saed.armor;
  }
  if (h.weapon !== 0) return 0;
  if (h.action === 'charge') return greatSword.chargeArmor[releaseLevel(h.charge)];
  if (h.action === 'judgment' && h.at < h.duration * greatSword.judgment.hit) {
    return greatSword.chargeArmor[3];
  }
  const swing = greatSword.slash[h.level];
  if (h.action === 'slash' && swing && h.at < h.duration * swing.hit) {
    return greatSword.chargeArmor[h.level];
  }
  return 0;
}

export function partWear(
  zone: string,
  damage: number,
  profile: { breakThreshold: Record<string, number>; resistance: number } = {
    breakThreshold,
    resistance: encounter.resistance,
  },
) {
  return damage / (profile.breakThreshold[zone] * profile.resistance);
}
// Contact is placed on the near side of the selected armor disc.
export function hitContact(zone: HitZone, source: Point): Point {
  const dx = source.x - zone.x;
  const dy = source.y - zone.y;
  const reach = Math.min(1, (zone.r * 0.76) / Math.max(1, Math.hypot(dx, dy)));
  return { x: zone.x + dx * reach, y: zone.y + dy * reach };
}
export function hitWeight(damage: number) {
  const weight = damage / (damage + 410);
  return { weight, stop: hitstop.base + hitstop.scale * weight, shake: 5 + 25 * weight };
}
// Capping the killing blow keeps the result screen's totals exact.
export function actualDamage(
  zone: string,
  power: number,
  remainingHp: number,
  factors: Record<string, number> = multipliers,
  bonus = 0,
) {
  return Math.min(remainingHp, Math.round(power * factors[zone] + bonus));
}
export function isHeavy(action: string) {
  return [
    'true',
    'counter',
    'meteor',
    'golfCounter',
    'saed',
    'cbCounter',
    'cbThrust',
    'helm',
    'wall',
    'ride',
    'pierce',
    'judgment',
    'dance',
    'twinHeavy',
  ].includes(action);
}
