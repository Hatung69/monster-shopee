import { getEncounter } from '../content/encounters.ts';
import type { Attack, Fireball, FireRainTarget } from './patterns.ts';
import { createBossState } from '../game/boss-state.ts';
export function createWyvern(x = getEncounter().bossSpawn, profile = getEncounter().profile) {
  return {
    ...createBossState(x, profile),
    novaQueued: false,
    rollHabit: 0,
    rollDir: 1,
    rollHabitDecay: 0,
    lunge: 171,
    gaitWeight: 0,
    gallop: 0,
    wingCD: 0,
    novaCD: 0,
    novaDamage: 0,
    novaThreshold: 950,
    blendFrom: null as Record<string, number> | null,
    blendSpan: 0.12,
    comboQueue: [] as Attack[],
    rainTargets: [] as FireRainTarget[],
    fireballs: [] as Fireball[],
    flameZones: [] as {
      x: number;
      radius: number;
      life: number;
      max: number;
      rage: boolean;
      tick: number;
    }[],
    magmaVents: [] as {
      x: number;
      radius: number;
      warnAt: number;
      eruptAt: number;
      endAt: number;
      erupted: boolean;
      rage: boolean;
    }[],
    history: [] as Attack[],
  };
}
