import { activeEncounter } from '../game/state.js';
import { bossModel } from '../bosses/registry.js';
export { localPoint } from '../bosses/point.js';
export function zones() {
  return bossModel().zones();
}

export function zoneFor(role, targets = zones()) {
  const key = activeEncounter().profile.roles[role] || 'body';
  return targets.find((zone) => zone.key === key) ?? targets.find((zone) => zone.key === 'body');
}

// Run at spawn and in content checks, not in the per-hit loop.
export function checkZones(profile, targets, broken = {}) {
  const sever = profile.roles.sever;
  const seen = new Set();
  for (const { key, x, y, r } of targets) {
    if (
      !Object.hasOwn(profile.multipliers, key) ||
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(r) ||
      r <= 0
    )
      throw new RangeError(profile.id + ': invalid hitbox ' + key);
    if (key === sever && broken[key]) throw new RangeError(profile.id + ': severed hitbox ' + key);
    seen.add(key);
  }
  for (const key of Object.keys(profile.multipliers)) {
    if (key === sever && broken[key]) continue;
    if (!seen.has(key)) throw new RangeError(profile.id + ': missing hitbox ' + key);
  }
}
