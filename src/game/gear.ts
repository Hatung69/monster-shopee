import { catalog } from '../content/catalog.ts';
import { progression } from '../content/armor.ts';
import type { WeaponId } from '../content/weapons.ts';
type GearOwner = GearState & {
  primary: WeaponId;
  equipped: Record<WeaponId, string>;
  ownedWeapons: string[];
};

type ArmorSlots = Record<string, string>;
export interface GearState {
  ownedArmor: string[];
  armor: ArmorSlots;
  loadouts: Record<string, { weapon: string; armor: ArmorSlots }>;
  mastery: Record<string, number>;
}

export function validSlot(key: string) {
  const n = Number(key);
  return Number.isInteger(n) && n >= 1 && n <= progression.loadoutSlots && String(n) === key;
}
export function armorSetup(profile: Pick<GearState, 'ownedArmor' | 'armor'>) {
  const pieces = Object.entries(profile.armor).map(([slot, id]) => {
    const item = catalog.armor.get(id);
    if (item.slot !== slot || !profile.ownedArmor.includes(id))
      throw new RangeError('Invalid armor slot: ' + slot);
    return item;
  });
  const sets = catalog.sets
    .all()
    .map((set) => ({ ...set, count: pieces.filter((item) => item.set === set.id).length }));
  const setSkills = sets.flatMap((set) =>
    set.bonuses.filter((b) => b.pieces <= set.count).map((b) => b.skill),
  );
  return { pieces, sets, setSkills };
}

export function gearChange(p: GearOwner, action: string, id: string) {
  if (action === 'wear' || action === 'remove') {
    if (!p.ownedArmor.includes(id)) return null;
    const { slot } = catalog.armor.get(id);
    const armor = { ...p.armor };
    if (action === 'wear') {
      if (armor[slot] === id) return null;
      armor[slot] = id;
    } else {
      if (armor[slot] !== id) return null;
      delete armor[slot];
    }
    return { armor };
  }
  if (!validSlot(id)) return null;
  if (action === 'saveSet')
    return {
      loadouts: { ...p.loadouts, [id]: { weapon: p.equipped[p.primary], armor: { ...p.armor } } },
    };
  const set = p.loadouts[id];
  if (action !== 'loadSet' || !set || !p.ownedWeapons.includes(set.weapon)) return null;
  armorSetup({ ...p, armor: set.armor });
  const primary = catalog.weapons.get(set.weapon).type;
  return { armor: { ...set.armor }, primary, equipped: { ...p.equipped, [primary]: set.weapon } };
}
export function hunterRank(p: { clears: Record<string, number> }) {
  return 1 + Math.floor(Object.values(p.clears).reduce((a, b) => a + b, 0) / progression.clearsPerRank);
}
export function masteryLevel(p: GearState, type: string) {
  return 1 + Math.floor((p.mastery[type] ?? 0) / progression.clearsPerMastery);
}
