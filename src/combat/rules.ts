import { breakThreshold, charge, encounter, hitstop, multipliers } from '../content/balance.ts';
import type { Breakable, Zone } from '../content/balance.ts';
import type { Point } from '../core/math.ts';

export interface HitZone extends Point {
  key: Zone;
  r: number;
}
export interface Sweep extends Point {
  direction: number;
  reach: number;
  airborne: boolean;
  canReachWings: boolean;
  guided: boolean;
}

// All positions are in world coordinates. A deliberate turn may exclude
// targets behind the player, even if a large hitbox overlaps both sides.
export function selectTarget(zones: readonly HitZone[], sweep: Sweep): HitZone | null {
  const { x, y, direction, reach, airborne, canReachWings, guided } = sweep;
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
    if (zone.key === 'wings' && !canReachWings) continue;
    const distance = Math.hypot(dx - reach * 0.46, dy * (airborne ? 0.78 : 0.97)) - zone.r;
    if (distance > reach * 0.63) continue;
    const preference =
      zone.key === 'head' || zone.key === 'tail' ? 76 : zone.key === 'wings' && airborne ? 112 : 0;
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
export function partWear(zone: Breakable, damage: number) {
  return damage / (breakThreshold[zone] * encounter.resistance);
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
export function actualDamage(zone: Zone, power: number, remainingHp: number) {
  return Math.min(remainingHp, Math.round(power * multipliers[zone]));
}
export function isHeavy(action: string) {
  return ['true', 'counter', 'meteor', 'rush', 'helm', 'wall', 'ride', 'pierce', 'judgment'].includes(
    action,
  );
}
