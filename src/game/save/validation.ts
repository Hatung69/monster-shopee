import { armorSetup, validSlot } from '../gear.ts';
import { catalog } from '../../content/catalog.ts';

import { ARMS } from '../../content/weapons.ts';
import { createHunterProfile, type HunterProfile } from '../profile.ts';

const validCount = (n: number) => Number.isSafeInteger(n) && n >= 0;
function requireValid(value: unknown): asserts value {
  if (!value) throw new Error('Invalid hunter save');
}
function counters(source: Record<string, number>, limit: (id: string) => number) {
  requireValid(source && typeof source === 'object' && !Array.isArray(source));
  for (const [id, n] of Object.entries(source)) requireValid(validCount(n) && n <= limit(id));
  return { ...source };
}
export function validateProfile(p: HunterProfile): HunterProfile {
  const result = createHunterProfile();
  requireValid(
    validCount(p.gold) && Array.isArray(p.ownedWeapons) && ARMS.some((a) => a.id === p.primary),
  );
  const owned = new Set(p.ownedWeapons);
  requireValid(
    owned.size === p.ownedWeapons.length && p.ownedWeapons.every((id) => catalog.weapons.has(id)),
  );
  for (const arm of ARMS) {
    const id = p.equipped[arm.id];
    requireValid(owned.has(arm.id) && owned.has(id) && catalog.weapons.get(id).type === arm.id);
    result.equipped[arm.id] = id;
  }
  for (const key of Object.keys(result.hunts) as (keyof HunterProfile['hunts'])[]) {
    requireValid(validCount(p.hunts[key]));
    result.hunts[key] = p.hunts[key];
  }
  result.primary = p.primary;
  result.ownedWeapons = [...owned];
  result.gold = p.gold;
  result.box = counters(p.box, (id) => catalog.items.get(id).stack?.storage ?? Number.MAX_SAFE_INTEGER);
  result.pouch = counters(p.pouch, (id) =>
    catalog.items.get(id).use ? (catalog.items.get(id).stack?.pouch ?? -1) : -1,
  );
  result.clears = counters(p.clears, (id) => (catalog.quests.has(id) ? p.hunts.won : -1));
  requireValid(Object.values(result.clears).reduce((a,b)=>a+b,0)<=p.hunts.won);
  if (p.bestTimesMs !== undefined)
    result.bestTimesMs = counters(p.bestTimesMs, (id) =>
      Object.hasOwn(result.clears, id) && result.clears[id] > 0 ? Number.MAX_SAFE_INTEGER : -1,
    );
  if (p.ownedArmor !== undefined) {
    requireValid(
      Array.isArray(p.ownedArmor) &&
        new Set(p.ownedArmor).size === p.ownedArmor.length &&
        p.ownedArmor.every((id) => catalog.armor.has(id)),
    );
    result.ownedArmor = [...p.ownedArmor];
  }
  function validArmor(value: HunterProfile['armor']) {
    requireValid(value && typeof value === 'object' && !Array.isArray(value));
    armorSetup({ ...result, armor: value });
    return { ...value };
  }
  if (p.armor !== undefined) result.armor = validArmor(p.armor);
  if (p.mastery !== undefined) {
    result.mastery = counters(p.mastery, (id) => (ARMS.some((a) => a.id === id) ? p.hunts.won : -1));
    requireValid(Object.values(result.mastery).reduce((a, b) => a + b, 0) <= p.hunts.won);
  }
  if (p.loadouts !== undefined) {
    requireValid(p.loadouts && typeof p.loadouts === 'object' && !Array.isArray(p.loadouts));
    for (const [key, loadout] of Object.entries(p.loadouts)) {
      requireValid(validSlot(key) && owned.has(loadout.weapon));
      result.loadouts[key] = { weapon: loadout.weapon, armor: validArmor(loadout.armor) };
    }
  }
  return result;
}
