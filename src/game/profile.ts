import { unlocked } from './quests.ts';
import { armorSetup, type GearState } from './gear.ts';
import { equippedStats } from '../combat/attributes.ts';
import { startingGold, provisionIds, fieldPouch } from '../content/items/index.ts';
import { catalog } from '../content/catalog.ts';
import { armory, type WeaponCard } from '../content/armory.ts';
import { ARMS, type WeaponId } from '../content/weapons.ts';
import { supplies } from '../content/balance.ts';
import { getEncounter } from '../content/encounters.ts';

// Store stable IDs across hunts. Numeric slots belong to the combat engine.
export interface HunterProfile extends GearState {
  gold: number;
  box: Record<string, number>;
  pouch: Record<string, number>;
  bestTimesMs: Record<string, number>;
  clears: Record<string, number>;
  ownedWeapons: string[];
  primary: WeaponId;
  equipped: Record<WeaponId, string>;
  hunts: { won: number; lost: number; abandoned: number };
}

export function createHunterProfile(): HunterProfile {
  return {
    gold: startingGold,
    ownedArmor: [],
    armor: {},
    loadouts: {},
    mastery: {},
    box: {},
    pouch: {},
    clears: {},
    bestTimesMs: {},
    ownedWeapons: ARMS.map(({ id }) => id),
    primary: 'great',
    equipped: Object.fromEntries(ARMS.map(({ id }) => [id, id])) as Record<WeaponId, string>,
    hunts: { won: 0, lost: 0, abandoned: 0 },
  };
}

function ownedCard(profile: HunterProfile, id: string, cards: readonly WeaponCard[]) {
  const card = cards.find((item) => item.id === id);
  if (!card || !profile.ownedWeapons.includes(id)) throw new RangeError('Unavailable weapon: ' + id);
  return card;
}

export function equipWeapon(profile: HunterProfile, id: string, cards = armory.cards) {
  const card = ownedCard(profile, id, cards);
  profile.equipped[card.type] = card.id;
  profile.primary = card.type;
  return card;
}

export function equippedWeapon(profile: HunterProfile, type = profile.primary, cards = armory.cards) {
  const card = ownedCard(profile, profile.equipped[type], cards);
  if (card.type !== type) throw new RangeError('Wrong weapon type: ' + type);
  return card;
}

export type Provisions = { potions: number; flashPods: number; traps: number };

// Capture the selection before the intro. Issued supplies are replenished for each hunt.
export function prepareHunt(
  profile: HunterProfile,
  encounterId: string,
  cards = armory.cards,
  questId?: string,
) {
  const quest = questId === undefined ? undefined : catalog.quests.get(questId);
  if (quest && !unlocked(quest, profile.clears)) throw new RangeError('Locked quest: ' + questId);
  if (quest && quest.encounterId !== encounterId) throw new RangeError('Mismatched quest: ' + questId);
  const encounter = getEncounter(encounterId);
  const { pieces, setSkills } = armorSetup(profile);
  const weapons = ARMS.map(({ id }) =>
    equippedStats(equippedWeapon(profile, id, cards), pieces, catalog.skills, setSkills),
  );
  const provisions: Provisions = { potions: 0, flashPods: 0, traps: 0 };
  for (const key of Object.keys(provisionIds) as (keyof Provisions)[]) {
    provisions[key] = supplies[key] + (profile.pouch[provisionIds[key]] ?? 0);
  }
  return Object.freeze({
    encounterId: encounter.id,
    questId,
    quest,
    weapon: equippedWeapon(profile, profile.primary, cards).slot,
    armorIds: Object.freeze(pieces.map((item) => item.id)),
    weaponCards: Object.freeze(weapons),
    weaponIds: Object.freeze(weapons.map(({ id }) => id)),
    packed:Object.freeze(fieldPouch(profile.pouch)),
    provisions: Object.freeze(provisions),
  });
}

export type HuntPlan = ReturnType<typeof prepareHunt>;

export function prepareQuest(profile: HunterProfile, questId: string) {
  const quest = catalog.quests.get(questId);
  return prepareHunt(profile, quest.encounterId, armory.cards, quest.id);
}
