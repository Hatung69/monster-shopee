import { assertId } from '../content/core/registry.ts';
import { clamp } from '../core/math.ts';
import { session } from '../game/state.js';
import { rebuildRig } from './registry.js';
import { requireHooks } from '../core/handlers.js';

// Pose, rebuild the rig, then test impact exactly once in the simulation step.
// Active hazards may outlive an attack. Stop the old move as soon as it is interrupted.
export function attackPatterns(skills, options) {
  requireHooks('attack patterns', options, ['recover']);
  const moves = Object.keys(skills);
  const persistent = options.persistent ?? [];
  if (!Array.isArray(persistent) || persistent.some((update) => typeof update !== 'function'))
    throw new RangeError('Invalid persistent attack');
  for (const hook of ['beforeMotion', 'afterMotion', 'beforePose', 'afterPose', 'afterRig']) {
    if (options[hook] !== undefined) requireHooks('attack patterns', options, [hook]);
  }
  for (const id of moves) {
    assertId('attack', id);
    const skill = skills[id];
    for (const hook of ['motion', 'pose', 'impact', 'onDamage'])
      if (skill?.[hook] !== undefined) requireHooks(id, skill, [hook]);
    if (!['motion', 'pose', 'impact', 'onDamage'].some((key) => typeof skill?.[key] === 'function'))
      throw new RangeError('Empty attack: ' + id);
  }
  return {
    moves: Object.freeze(moves),
    initialize: options.initialize,
    onBreak: options.onBreak,
    models: options.models,
    timers: options.timers,
    cooldowns: options.cooldowns ?? (() => {}),
    onRoll: options.onRoll,
    validate: options.validate,
    onDamage(b, p, hit, amount) {
      skills[b.move]?.onDamage?.(b, p, hit, amount);
    },
    motion(b, p, dt, name, u, oldX) {
      const sequence = b.moveSequence;
      options.beforeMotion?.(b, p, dt, name, u, oldX);
      if (name !== b.move || sequence !== b.moveSequence) return;
      skills[name]?.motion?.(b, p, dt, u);
      if (name !== b.move || sequence !== b.moveSequence) return;
      options.afterMotion?.(b, p, dt, name, u);
    },
    resolve(b, p, dt, before, left, right, oldX) {
      const name = b.move,
        u = clamp(b.t / b.d);
      const previous = session.rig,
        sequence = b.moveSequence;
      const interrupted = () =>
        session.mode !== 'play' || b.move !== name || sequence !== b.moveSequence;
      options.beforePose?.(b, p, name, dt);
      if (interrupted()) return;
      skills[name]?.pose?.(b, p, u, before, left, right);
      if (interrupted()) return;
      options.afterPose?.(b, name, dt, left, right, oldX);
      if (interrupted()) return;
      rebuildRig();
      options.afterRig?.(b, name, previous, before, u);
      for (const update of persistent) {
        if (interrupted()) return;
        update(b, dt);
      }
      if (interrupted()) return;
      skills[name]?.impact?.(b, p, u, before, dt, previous);
      if (!interrupted() && b.t >= b.d) options.recover(b, p, name);
    },
  };
}
