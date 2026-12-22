import type { ElementId, StatusResistances, Resistances, ailmentStatus } from './elements.ts';

export interface PhaseRules {
  agitationEnergy: number;
  roarDuration: number;
  rageSpeed: number;
  rushSpeed: number;
  exhaustionEnergy: number;
  fatigueDuration: number;
  restDuration: number;
  retreatAt: number;
  retreatRange: number;
  retreatDuration: number;
}
export interface AttackRule {
  disabled?: boolean;
  durationScale?: number;
  cost?: number;
}

export interface BossProfile {
  id: string;
  name: string;
  stars: number;
  element?: ElementId;
  species?: string;
  resistances?: Resistances;
  partResistances?: Record<string, Resistances>;
  statusResistances?: StatusResistances;
  partStatusResistances?: Record<string, StatusResistances>;
  attackElements?: Record<string, Exclude<ElementId, 'none'>>;
  stagger?: {
    threshold: number;
    decay: number;
    duration: number;
    cooldown: number;
    moves: readonly string[];
  };
  weakParts?: readonly string[];
  rewardTableId?: string;
  model: string;
  view?: string;
  behavior: string;
  hp: number;
  resistance: number;
  attackSpeed: number;
  energy: number;
  phases?: Partial<PhaseRules>;
  agitatedAt?: number;
  enrageAt: number;
  finalRushAt: number;
  roarInterval: number;
  stunThreshold: number;
  stunIncrease: number;
  stunDecay: number;
  stunDuration: number;
  paralysis: {
    threshold: number;
    increase: number;
    decay: number;
    spread: number;
    sword: number;
    duration: number;
  };
  poison: {
    threshold: number;
    increase: number;
    decay: number;
    grace: number;
    duration: number;
    damage: number;
    interval: number;
  };
  wound: {
    body: number;
    other: number;
    duration: number;
    mounted: number;
    bodyBonus: number;
    bonus: number;
  };
  flash: { duration: number; knockdown: number };
  trapDuration: number;
  controlResistance: { flash: number; trap: number; minimum: number };
  multipliers: Record<string, number>;
  breakThreshold: Record<string, number>;
  toppleDuration: Record<string, number>;
  roles: { head: string; high: string; rear: string; sever: string };
  attacks: readonly string[];
  attackRules?: Record<string, AttackRule>;
  ailments: Record<string, keyof typeof ailmentStatus>;
}

export interface ArenaProfile {
  id: string;
  name: string;
  kind?: 'hunting' | 'training';
  biome?: string;
  landscape: string;
  environment: string;
  left: number;
  right: number;
  hunterSpawn: number;
  bossSpawn: number;
  partySpacing: number;
  cameraStart: number;
  cameraLeft: number;
  cameraRight: number;
  hazards: readonly { x: number; sign?: number; [key: string]: unknown }[];
}
