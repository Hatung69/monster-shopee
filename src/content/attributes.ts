import { registry } from './core/registry.ts';
import type { WeaponId } from './weapons.ts';
import type { ElementId, Protection } from './elements.ts';

// Shared inputs for passive equipment skills and future armor pieces.
export interface StatBonus extends Protection {
  attack?: number;
  defense?: number;
  affinity?: number;
}
export interface EquipmentSkill {
  name?: string;
  id: string;
  bonus: StatBonus;
}
export interface ArmorPiece {
  id: string;
  slot: 'head' | 'chest' | 'arms' | 'waist' | 'legs';
  bonus: StatBonus;
  skills: readonly string[];
}
export const equipmentSkills = registry<EquipmentSkill>('skill', [
  { id: 'keen-eye', name: 'Keen Eye', bonus: { affinity: 5 } },
  { id: 'fireguard', name: 'Fire Guard', bonus: { resistances: { fire: 0.15 } } },
  { id: 'ember-ward', name: 'Ember Ward', bonus: { statusResistances: { burn: 0.5 } } },
  { id: 'wyvern-heart', name: 'Wyvern Heart', bonus: { attack: 5, defense: 5 } },
]);
export const combatTuning = {
  venom: { base: 9, demon: 14 },
  thrustShock: 18,
  sharpness: [0.62, 0.85, 1, 1.1],
  ward: 1.25,
  exhausted: 1.14,
  bodyWear: 1.35,
  hunterStunThreshold: 80,
  critical: 1.25,
  negativeCritical: 0.75,
  defenseBase: 100,
  wakeUp: 2,
  elementScale: { great: 1, long: 0.8, dual: 0.35, hammer: 1, bow: 0.55, chargeBlade: 0.75 } as Record<
    WeaponId,
    number
  >,
  moves: {
    dance: 0.25,
    spine: 0.25,
    spread: 0.22,
    pierce: 0.25,
    saedPhial: 0.3,
    judgment: 1.3,
    tackle: 0,
  } as Record<string, number>,
  colors: {
    none: '',
    fire: '#ff8635',
    water: '#53d7fc',
    ice: '#a1faff',
    thunder: '#fff060',
    dragon: '#dc77ff',
  } as Record<ElementId, string>,
} as const;
export const extraConditions = {
  burn: {
    threshold: 100,
    increase: 40,
    decay: 3,
    duration: 6,
    interval: 0.5,
    damage: 16,
    color: '#ff7736',
  },
  bleed: {
    threshold: 110,
    increase: 40,
    decay: 3,
    duration: 8,
    interval: 1,
    damage: 32,
    color: '#ff5555',
  },
  blast: { threshold: 120, increase: 50, decay: 4, damage: 180, color: '#ffba48' },
  sleep: { threshold: 150, increase: 75, decay: 4, duration: 5, color: '#a6b6ff' },
} as const;
