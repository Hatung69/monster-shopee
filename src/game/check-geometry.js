import { damagePart } from '../combat/parts.js';
import { resetHunt } from './hunt.js';
import { activeEncounter, createMatchState, withMatchState, session } from './state.js';
import { bossModel, rebuildRig } from '../bosses/registry.js';
import { zones, checkZones } from '../combat/zones.js';

// Exercise the real model in a private simulation. Never mutate a running hunt.
export function checkGeometry(encounterId, training = false) {
  return withMatchState(createMatchState(), () => {
    function verify() {
      const model = bossModel(),
        { profile } = activeEncounter();
      function point(p, name) {
        if (!Number.isFinite(p?.x) || !Number.isFinite(p?.y))
          throw new RangeError(profile.id + ': invalid ' + name);
      }

      rebuildRig();
      const discs = zones();
      checkZones(profile, discs, session.boss.broken);
      point(model.head(session.rig), 'head');
      if (!training) point(model.grip(session.rig), 'grip');
      for (const reverse of [false, true]) {
        const path = model.spineWaypoints(reverse);
        if (path.length < 2) throw new RangeError(profile.id + ': missing spine waypoints');
        for (const p of path) point(p, 'spine waypoint');
      }
      if (training) return;
      session.rig = structuredClone(model.serialize(session.rig));
      model.restore(session.rig);
      const restored = zones();
      checkZones(profile, restored, session.boss.broken);
      if (
        discs.length !== restored.length ||
        discs.some(({ key, x, y, r }, i) => {
          const next = restored[i];
          return key !== next.key || x !== next.x || y !== next.y || r !== next.r;
        })
      )
        throw new RangeError(profile.id + ': hitboxes changed after restore');
    }
    for (const facing of training ? [1] : [1, -1]) {
      resetHunt(null, encounterId, undefined, training);
      const { profile } = activeEncounter();
      session.boss.f = facing;
      verify();
      if (training) continue;
      // Use the same break hooks as combat. Detached zones must disappear after restore too.
      for (const [key, limit] of Object.entries(profile.breakThreshold)) {
        const point = zones().find((zone) => zone.key === key);
        damagePart(session.boss, key, limit * profile.resistance * 2, profile, point.x, point.y);
        if (!session.boss.broken[key]) throw new RangeError(profile.id + ': unable to break ' + key);
        verify();
      }
    }
  });
}
