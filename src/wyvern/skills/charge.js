import { rushContact } from '../contact.js';
import { session } from '../../game/state.js';
import { clamp, smooth } from '../../core/math.ts';
import { burst, dust, gust } from '../../effects/feedback.js';

import { phases } from '../patterns.ts';
import { hitHunters } from '../../bosses/controller.js';
export const chargeDistance = (b) => clamp((b.from - b.target) * b.f + 182, 340, 1020);

export const chargeSkid = (distance) => Math.min(62, distance * 0.11);
export const charge = {
  motion(b, p, dt, u) {
    const { lock, dash, end } = phases.charge;
    if (u < lock)
      b.target = p.x + clamp(p.run * 0.18, -70, 70) + (b.rollHabit >= 3 ? b.rollDir * 141 : 0);
    // Reserve the end of the travel for a non-damaging skid.
    const distance = chargeDistance(b);
    const skid = chargeSkid(distance);
    b.x =
      b.from +
      b.f *
        (39 * smooth(u * 4) -
          (distance - skid) * smooth((u - dash) / (end - dash)) -
          skid * smooth((u - end) / 0.15));
    if (u >= dash && !b.land) {
      b.land = true;
      gust(b.x);
      dust(b.x + b.f * 116, 23);
      burst(b.x + b.f * 76, -14, 12, '#f99456', 394);
    }
  },
  impact(b, p, u, before, dt) {
    if (before < phases.charge.end && u >= phases.charge.end) {
      dust(b.x - 104 * b.f, 22);
      dust(b.x - 168 * b.f, 14);
      burst(b.x - 148 * b.f, -8, 14, '#ffd984', 320, 'shard');
    } else if (u >= phases.charge.end && u < 0.94 && before < 0.85 && u >= 0.85) {
      dust(b.x - 122 * b.f, 12);
      burst(b.x - 134 * b.f, -6, 7, '#c7a480', 220, 'shard');
    }
    if (u >= phases.charge.dash && u < phases.charge.end) {
      hitHunters(b, (h) => rushContact(b, session.rig, h), 30, b.x, 'charge', true);
    }
  },
};
