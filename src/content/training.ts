import type { BossProfile, ArenaProfile } from './encounter-types.ts';
import { monsterConditions } from './monsters/conditions.ts';

// Practice is local and deliberately absent from the quest and room catalogs.
export const trainingArea: ArenaProfile & {
  kind: 'training';
  arena: string;
  boss: string;
  bossName: string;
  profile: BossProfile;
} = {
  id: 'training',
  kind: 'training' as const,
  arena: 'training',
  name: 'Training Area',
  landscape: 'training',
  biome: 'forest',
  environment: 'none',
  left: 250,
  right: 2160,
  hunterSpawn: 775,
  bossSpawn: 1150,
  partySpacing: 0,
  cameraStart: 910,
  cameraLeft: 820,
  cameraRight: 1580,
  hazards: [],
  boss: 'dummy',
  bossName: 'Timbermaw',
  profile: {
    ...monsterConditions,
    stars: 1,
    hp: 23700,
    resistance: 1,
    attackSpeed: 1,
    energy: 1,
    enrageAt: 0,
    finalRushAt: 0,
    roarInterval: 0,
    toppleDuration: {},
    id: 'dummy',
    name: 'Timbermaw',
    model: 'dummy',
    behavior: 'training',
    attacks: [],
    ailments: {},
    breakThreshold: {},
    roles: { head: 'head', high: '', rear: '', sever: '' },
    multipliers: { body: 1.65, head: 2 },
  },
};
export const returnGate = { x: 269, y: -18, scale: 1.29, promptY: -250, limit: 365 };
export const drill = {
  launch: 0.78,
  fireSpeed: 600,
  fireRadius: 22,
  slam: 0.94,
  cycle: 2.1,
  spineHits: 12,
  clubImpact: 331,
  clubRadius: 121,
  fireDamage: 24,
  clubDamage: 40,
  clubCameraScale: 0.35,
};
