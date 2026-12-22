import type { WeaponDefinition, WeaponId } from '../weapons.ts';
import type { ElementId, StatusId, Protection } from '../elements.ts';

export interface WeaponStats extends Protection {
  attack: number;
  affinity: number;
  defense: number;
  sharpness: number;
}
export interface Appearance {
  model: string;
  icon: string;
  effect: string;
  hue: number;
  grip: readonly [number, number];
  scale: number;
}
export interface WeaponVariant {
  id: string;
  name: string;
  type: WeaponId;
  color?: `#${string}`;
  description?: string;
  rarity?: number;
  stats?: Partial<WeaponStats>;
  element?: { type: ElementId; power: number };
  status?: { type: StatusId; power: number };
  appearance?: Partial<Appearance>;
  skills?: readonly string[];
}
export interface OwnedWeapon {
  instanceId: string;
  weaponId: string;
  upgradeLevel: number;
}

// Attack 100 preserves authored move power. Capacity is measured in edge units.
export const baseStats: WeaponStats = { attack: 100, affinity: 0, defense: 0, sharpness: 150 };
export function equipmentPower(power: number, stats: WeaponStats) {
  return power * (stats.attack / baseStats.attack);
}
export const variants: readonly WeaponVariant[] = [
  {
    id: 'cinder',
    name: 'Cinder Fang',
    type: 'great',
    rarity: 2,
    stats: { attack: 110 },
    appearance: { hue: 85 },
    color: '#ff793e',
  },
  {
    id: 'cinder-ii',
    name: 'Cinder Fang II',
    type: 'great',
    rarity: 3,
    stats: { attack: 115 },
    element: { type: 'fire', power: 12 },
    appearance: { hue: 85 },
    color: '#ff793e',
  },
];

// Innate buildup belongs to the starter item. Variants opt in with their own status.
export const starterEffects: Partial<Record<WeaponId, 'venom' | 'shockBlade' | 'shockSpread'>> = {
  dual: 'venom',
  chargeBlade: 'shockBlade',
  bow: 'shockSpread',
};
export interface WeaponCard extends WeaponDefinition {
  starterEffect?: (typeof starterEffects)[WeaponId];
  slot: number;
  type: WeaponId;
  rarity: number;
  description?: string;
  stats: WeaponStats;
  appearance: Appearance;
  element?: WeaponVariant['element'];
  status?: WeaponVariant['status'];
  skills: readonly string[];
}
