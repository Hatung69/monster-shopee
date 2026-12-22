import { validateMap, validateMonster } from './core/validation.ts';
import { registry, assertId, freezeData } from './core/registry.ts';
import type { BossProfile, ArenaProfile } from './encounter-types.ts';
export type { BossProfile, ArenaProfile } from './encounter-types.ts';
import { cindercrest } from './cindercrest.ts';
import { verdant } from './verdant.ts';

export const monsters = registry<BossProfile>('monster', [cindercrest]);
export const maps = registry<ArenaProfile>('map', [verdant]);
const registeredIds: string[] = [];
export const encounterIds: readonly string[] = registeredIds;
const encounters = new Map<
  string,
  ArenaProfile & { arena: string; boss: string; bossName: string; profile: BossProfile }
>();
export const defaultEncounterId = 'verdant-hollow';

// Only authored pairs are selectable. The server validates their IDs at startup.
export function registerEncounter(id: string, map: ArenaProfile, profile: BossProfile) {
  assertId('encounter', id);
  if (map.kind === 'training') throw new RangeError('Training cannot be a hunt');
  if (encounters.has(id)) throw new RangeError('Duplicate encounter: ' + id);
  validateMap(map);
  validateMonster(profile);
  registeredIds.push(id);
  encounters.set(
    id,
    freezeData({ ...map, id, arena: map.id, boss: profile.id, bossName: profile.name, profile }),
  );
}
export const huntPairs = registry('encounter', [
  { id: defaultEncounterId, arena: 'verdant-hollow', boss: 'cindercrest-wyvern' },
]);
for (const pair of huntPairs.all())
  registerEncounter(pair.id, maps.get(pair.arena), monsters.get(pair.boss));

export function getEncounter(id: string = defaultEncounterId) {
  const pair = encounters.get(id);
  if (!pair) throw new RangeError('Unknown encounter: ' + id);
  return pair;
}
