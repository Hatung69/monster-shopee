import { getEncounter } from './encounters.ts';

// Distances are world units, durations are seconds. Player movement and the
// animation clock share the run speed to keep each foot planted.
export const LEFT = getEncounter().left,
  RIGHT = getEncounter().right,
  MAX_HP = 160;
export const movement = { run: 337, dual: 388, sprint: 665, airborne: 324, charging: 103 } as const;
export const faintDuration = 0.92;
export const charge = {
  first: 0.21,
  second: 0.64,
  full: 1.14,
  warning: 1.49,
  over: 1.63,
  autoRelease: 1.78,
} as const;
export const hitstop = { base: 0.035, scale: 0.154, break: 0.14 } as const;
export const weaponEdge = { max: 100, wearRate: 0.62 } as const;
export const supplies = { potions: 3, flashPods: 2, traps: 2, heal: 87 } as const;
export const encounter = {
  hp: 23700,
  resistance: 1.22,
  attackSpeed: 1.63,
  energy: 136,
  enrageAt: 0.5,
  finalRushAt: 0.1,
  roarInterval: 29,
} as const;

export type Zone = 'head' | 'wings' | 'tail' | 'body';
export type Breakable = Exclude<Zone, 'body'>;
export const multipliers: Record<Zone, number> = { head: 1.52, wings: 1.09, tail: 1.35, body: 0.64 };
export const breakThreshold: Record<Breakable, number> = { head: 3000, wings: 1680, tail: 2300 };
export const toppleDuration: Record<Breakable, number> = { head: 2.95, wings: 2.36, tail: 1.57 };
