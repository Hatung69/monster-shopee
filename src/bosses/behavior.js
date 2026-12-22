import { handlers, requireHooks } from '../core/handlers.js';
import { activeEncounter, session } from '../game/state.js';

// This layer can be called from combat without importing the attack implementations.
const actions = handlers('boss actions');
export function registerActions(id, entry) {
  requireHooks(id, entry, ['motion', 'resolve', 'cooldowns']);
  for (const hook of ['validate', 'onBreak', 'onDamage', 'onRoll', 'timers', 'initialize']) {
    if (entry[hook] !== undefined) requireHooks(id, entry, [hook]);
  }
  const moves = entry.moves ?? [];
  if (new Set(moves).size !== moves.length) throw new RangeError(id + ': duplicate attack');
  actions.register(id, entry);
}
export function bossActions(key = activeEncounter().profile.behavior) {
  return actions.get(key);
}
export function battleReactions() {
  return session.training ? undefined : bossActions();
}
export function checkBehavior(profile) {
  const handler = bossActions(profile.behavior);
  if (handler.models && !handler.models.includes(profile.model))
    throw new RangeError(profile.id + ': incompatible behavior and model');
  for (const move of [
    ...profile.attacks,
    ...Object.keys(profile.ailments),
    ...Object.keys(profile.attackElements ?? {}),
    ...(profile.stagger?.moves ?? []),
    ...Object.keys(profile.attackRules ?? {}),
  ]) {
    if (!handler.moves?.includes(move)) throw new RangeError(profile.id + ': unknown attack ' + move);
  }
  if (Object.keys(profile.attackRules ?? {}).length && !handler.validate)
    throw new RangeError(profile.id + ': unsupported attack rules');
  handler.validate?.(profile);
}
