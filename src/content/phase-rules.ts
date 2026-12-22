import type { PhaseRules } from './encounter-types.ts';

// Shared defaults for controllers that opt into the stamina and roar cycle.
export const defaultPhases: Readonly<PhaseRules> = Object.freeze({
  agitationEnergy: 16,
  roarDuration: 2.05,
  rageSpeed: 1.08,
  rushSpeed: 1.15,
  exhaustionEnergy: 8,
  fatigueDuration: 3.18,
  restDuration: 2.42,
  retreatAt: 0.26,
  retreatRange: 580,
  retreatDuration: 1.2,
});
export function phaseRules(overrides?: Partial<PhaseRules>) {
  return overrides ? { ...defaultPhases, ...overrides } : defaultPhases;
}
