import { combatTuning as tuning, equipmentSkills, type ArmorPiece } from '../content/attributes.ts';
import type { Protection, StatusId } from '../content/elements.ts';
import type { WeaponCard, WeaponStats } from '../content/weapons/equipment.ts';
import type { BossProfile } from '../content/encounter-types.ts';

export function equippedStats(
  weapon: WeaponCard,
  armor: readonly ArmorPiece[] = [],
  skills = equipmentSkills,
  setSkills: readonly string[] = [],
) {
  if (!weapon.skills.length && !armor.length && !setSkills.length) return weapon;
  const stats = { ...weapon.stats };
  const ids = [...weapon.skills, ...setSkills, ...armor.flatMap((piece) => piece.skills)];
  const bonuses = [...armor.map((piece) => piece.bonus), ...ids.map((id) => skills.get(id).bonus)];
  for (const bonus of bonuses) {
    stats.attack += bonus.attack ?? 0;
    stats.defense += bonus.defense ?? 0;
    stats.affinity += bonus.affinity ?? 0;
  }
  for (const key of ['resistances', 'statusResistances'] as const) {
    const total: Record<string, number> = {};
    for (const source of [weapon.stats, ...bonuses] as Protection[]) {
      for (const [id, n] of Object.entries(source[key] ?? {})) total[id] = (total[id] ?? 0) + n;
    }
    for (const id in total) total[id] = Math.min(1, Math.max(-1, total[id]));
    if (Object.keys(total).length) stats[key] = Object.freeze(total);
  }
  stats.affinity = Math.max(-100, Math.min(100, stats.affinity));
  return Object.freeze({ ...weapon, stats: Object.freeze(stats) });
}

export function mitigatedDamage(power: number, defense: number) {
  return power * (tuning.defenseBase / (tuning.defenseBase + defense));
}

export function affinityFactor(affinity: number, roll: number) {
  if (!affinity || roll * 100 >= Math.abs(affinity)) return 1;
  return affinity > 0 ? tuning.critical : tuning.negativeCritical;
}

export function incomingDamage(
  power: number,
  stats: WeaponStats,
  profile: BossProfile,
  move: string,
  reduction = 1,
) {
  const element = profile.attackElements?.[move];
  const resistance = element ? (stats.resistances?.[element] ?? 0) : 0;
  return Math.round(mitigatedDamage(power, stats.defense) * (1 - resistance) * reduction);
}

export function statusFactor(profile: BossProfile, part: string, status: StatusId) {
  return (
    1 - (profile.partStatusResistances?.[part]?.[status] ?? profile.statusResistances?.[status] ?? 0)
  );
}

export function weakPoint(profile: BossProfile, part: string, wounded: boolean) {
  return (
    wounded ||
    (profile.weakParts?.includes(part) ?? (part === profile.roles.head || part === profile.roles.rear))
  );
}

// Part resistance overrides the monster's default for that element only.
export function elementDamage(card: WeaponCard, target: BossProfile, part: string, move: string) {
  const element = card.element;
  if (!element || element.type === 'none' || !element.power) return 0;
  const resist =
    target.partResistances?.[part]?.[element.type] ?? target.resistances?.[element.type] ?? 0;
  const scale = tuning.moves[move] ?? tuning.elementScale[card.type];
  return element.power * scale * (1 - resist);
}
