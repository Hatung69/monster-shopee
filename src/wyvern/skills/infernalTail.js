import { sweepContact } from '../contact.js';
import { activeEncounter, feedback, session } from '../../game/state.js';
import { abs, clamp, max } from '../../core/math.ts';
import { burst, dust, gust, ring, scar } from '../../effects/feedback.js';
import { localPoint } from '../../bosses/point.js';
import { phases } from '../patterns.ts';
import { hitHunters } from '../../bosses/controller.js';

export function stepFlameZones(b, dt) {
  if (!b.flameZones?.length) return;
  for (let i = b.flameZones.length - 1; i >= 0; i--) {
    const z = b.flameZones[i];
    z.life -= dt;
    if (z.life <= 0) {
      b.flameZones.splice(i, 1);
      continue;
    }
    z.tick -= dt;
    if (z.tick <= 0) {
      z.tick = 0.55;
      hitHunters(b, (h) => abs(h.x - z.x) < z.radius && h.y > -58, 10, z.x, 'infernalTail');
      if (session.mode !== 'play') return;
    }
  }
}

export const infernalTail = {
  impact(b, p, u, before, dt, previous) {
    const { active, impact, end, range } = phases.infernalTail;
    if (u > active && u < end) {
      hitHunters(
        b,
        (h) =>
          sweepContact(b, session.rig, h, before >= active ? previous : null) ||
          (abs(h.x - b.x) < range && h.y > -128),
        34,
        b.x,
        'infernalTail',
        true,
      );
      if (session.mode !== 'play' || b.move !== 'infernalTail') return;
    }
    if (!b.land && u >= impact && b.move === 'infernalTail') {
      b.land = true;
      const arena = activeEncounter();
      const tip = session.rig.tail[session.rig.tail.length - 1];
      const q = localPoint(tip.x, tip.y);
      scar(q.x, 145, true);
      dust(q.x, 28);
      gust(q.x);
      ring(q.x, -8, 285, b.rage ? '#c45cff' : '#ff7b24', 0.44, 0.2);
      burst(q.x, -12, 24, '#ff6a1c', 420, 'shard');
      if (b.rage) burst(q.x, -22, 16, '#b84dff', 360);
      feedback.shake = max(feedback.shake, 11);

      // Leave persistent burning fire trails across the swept arc for 4.5 seconds.
      const seen = new Set();
      for (const offset of [-360, -180, 0, 180, 360]) {
        const x = Math.round(clamp(b.x + offset, arena.left + 84, arena.right - 84));
        if (seen.has(x)) continue;
        seen.add(x);
        scar(x, 86, true);
        b.flameZones.push({ x, radius: 74, life: 4.5, max: 4.5, rage: !!b.rage, tick: 0.28 });
      }
      // Cap total concurrent zones so back-to-back sweeps never clutter the arena.
      while (b.flameZones.length > 8) b.flameZones.shift();
    }
  },
};
