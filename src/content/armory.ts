import { validateWeapon } from './core/validation.ts';
import { ARMS, type WeaponId } from './weapons.ts';

import { registry, assertId } from './core/registry.ts';
import { baseStats, variants, starterEffects, type WeaponCard } from './weapons/equipment.ts';

export const weaponTypes = registry('weapon type', ARMS);
export type { WeaponCard } from './weapons/equipment.ts';
const categoryOrder: readonly WeaponId[] = ['great', 'long', 'dual', 'hammer', 'chargeBlade', 'bow'];

export function createArmory(extras = variants) {
  const cards: WeaponCard[] = ARMS.map((arm, slot) => ({
    ...arm,
    slot,
    type: arm.id,
    starterEffect: starterEffects[arm.id],
    stats: baseStats,
    rarity: 1,
    skills: [],
    appearance: { model: arm.id, icon: arm.id, effect: arm.id, hue: 0, grip: [0, 0], scale: 1 },
  }));
  for (const variant of extras) {
    const arm = cards.find(({ type }) => type === variant.type);
    if (!arm) throw new Error('Unknown weapon type: ' + variant.type);
    assertId('variant', variant.id);
    const id = 'variant-' + variant.id;
    if (cards.some((card) => card.id === id)) throw new Error('Duplicate variant: ' + variant.id);
    cards.push({
      ...arm,
      id,
      name: variant.name,
      starterEffect: undefined,
      description: variant.description,
      rarity: variant.rarity ?? arm.rarity,
      skills: variant.skills ?? arm.skills,
      element: variant.element,
      status: variant.status,
      color: variant.color ?? arm.color,
      stats: { ...arm.stats, ...variant.stats },
      appearance: { ...arm.appearance, ...variant.appearance },
    });
  }
  const categories = [
    { type: 'all', name: 'All', cards },
    ...categoryOrder.map((type) => {
      const group = cards.filter((card) => card.type === type);
      return { type, name: group[0].name, cards: group };
    }),
  ];
  cards.forEach(validateWeapon);
  const byId = registry('weapon', cards);
  // Solo hunters carry the prepared item IDs. Simulations and party members use base slots.
  function weaponCard(
    hunter: { weapon: number; weaponIds?: readonly string[]; weaponCards?: readonly WeaponCard[] },
    slot = hunter.weapon,
  ) {
    const id = hunter.weaponIds?.[slot];
    return hunter.weaponCards?.[slot] ?? (id ? byId.get(id) : cards[slot]);
  }
  return { cards: byId.all(), categories, weaponCard, byId };
}

export const armory = createArmory();
export const weaponCard = armory.weaponCard;
export const weapons = armory.byId;
