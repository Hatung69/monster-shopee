import type { Quest } from '../content/quests/definitions.ts';

export function unlocked(quest: Quest, clears: Record<string, number>) {
  return quest.requirements.every((id) => Object.hasOwn(clears, id) && clears[id] > 0);
}

// Evaluate the final state after the killing blow or capture has completed.
export function questFailure(
  quest: Quest | undefined,
  elapsed: number,
  faints: number,
  broken: Record<string, boolean>,
  captured = false,
) {
  if (!quest) return;
  if (quest.timeLimit !== undefined && elapsed >= quest.timeLimit) return 'Time expired';
  if (faints >= (quest.faintLimit ?? 1)) return 'Faint limit reached';
  const objective = quest.objective;
  if (objective.type === 'break' && !broken[objective.part]) return 'Missing break · ' + objective.part;
  if (objective.type === 'capture' && !captured) return 'Target must be captured';
}
