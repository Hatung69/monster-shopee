import { baseStats } from './weapons/equipment.ts';
import { getEncounter } from './encounters.ts';

// Distances are world units, durations are seconds. Player movement and the
// animation clock share the run speed to keep each foot planted.
export const LEFT = getEncounter().left,
  RIGHT = getEncounter().right,
  MAX_HP = 160;
export const movement = {
  run: 337,
  dual: 388,
  sprint: 665,
  airborne: 324,
  charging: 103,
  gravity: 1520,
} as const;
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
// Hunter saves and the HUD store edge as a percentage of this capacity.
export const weaponEdge = { max: 100, capacity: baseStats.sharpness, wearRate: 0.5 } as const;
export { supplies } from './items/index.ts';
// Compatibility defaults for standalone rules and tools.
export { encounter, multipliers, breakThreshold, toppleDuration } from './cindercrest.ts';
export type Zone = string;
export type Breakable = string;

export const hunterConditions = {
  burn: { duration: 10, interval: 0.625, damage: 2, color: '#ff7734' },
  poison: { duration: 15, interval: 0.625, damage: 1, color: '#d795ff' },
  boostDuration: 1.22,
  stun: 1,
  recovery: { duration: 5, interval: 1, amount: 2 },
  paralysis: 0.83,
} as const;
