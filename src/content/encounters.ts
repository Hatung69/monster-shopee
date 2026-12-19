export const defaultEncounterId = 'verdant-hollow';

const encounters = {
  [defaultEncounterId]: {
    id: defaultEncounterId,
    arena: 'verdant-hollow',
    boss: 'cindercrest-wyvern',
    left: 98,
    right: 2040,
    hunterSpawn: 596,
    partySpacing: 72,
    bossSpawn: 1190,
    cameraStart: 927,
    cameraLeft: 390,
    cameraRight: 1750,
  },
} as const;

export const encounterIds = Object.keys(encounters);

export function getEncounter(id: string = defaultEncounterId) {
  if (!Object.hasOwn(encounters, id)) throw new RangeError('Unknown encounter: ' + id);
  return encounters[id as keyof typeof encounters];
}
