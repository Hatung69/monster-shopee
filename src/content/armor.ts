import type { ArmorPiece } from './attributes.ts';
export const armorSlots = ['head', 'chest', 'arms', 'waist', 'legs'] as const;
export interface ArmorDefinition extends ArmorPiece {
  name: string;
  set: string;
  tier: number;
  parent?: string;
}
export interface ArmorSet {
  id: string;
  name: string;
  bonuses: readonly { pieces: number; skill: string }[];
}
export const armorSets: readonly ArmorSet[] = [
  {
    id: 'cindercrest',
    name: 'Cindercrest',
    bonuses: [
      { pieces: 2, skill: 'ember-ward' },
      { pieces: 5, skill: 'wyvern-heart' },
    ],
  },
];
const names = { head: 'Helm', chest: 'Mail', arms: 'Braces', waist: 'Coil', legs: 'Greaves' };
export const armorPieces: readonly ArmorDefinition[] = armorSlots.flatMap((slot) => {
  const base: ArmorDefinition = {
    id: 'cinder-' + slot,
    name: 'Cinder ' + names[slot],
    slot,
    set: 'cindercrest',
    tier: 1,
    bonus: { defense: 4 },
    skills: slot === 'head' ? ['keen-eye'] : slot === 'chest' ? ['fireguard'] : [],
  };
  return [
    base,
    {
      ...base,
      id: base.id + '-ii',
      name: base.name + ' II',
      tier: 2,
      parent: base.id,
      bonus: { defense: 7 },
    },
  ];
});
export const progression = { loadoutSlots: 3, clearsPerRank: 3, clearsPerMastery: 5 } as const;
