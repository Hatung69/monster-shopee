import { jawContact } from '../contact.js';
import { session } from '../../game/state.js';
import { smooth } from '../../core/math.ts';
import { burst } from '../../effects/feedback.js';
import { localPoint } from '../../bosses/point.js';
import { phases } from '../patterns.ts';
import { hitHunters } from '../../bosses/controller.js';

export const bite = {
  pose(b, p, u, before, left, right) {
    b.x = b.from - b.f * (smooth((u - phases.bite.lunge) / 0.18) * b.lunge - 40 * smooth(u * 3));
  },
  impact(b, p, u, before, dt) {
    const { active, end } = phases.bite;
    if (before < active && u >= active) {
      const { x, y } = localPoint(session.rig.mouth.x, session.rig.mouth.y);
      burst(x, y, 13, '#ffc979', 250);
    }
    if (before < active + 0.061 && u >= active + 0.061) {
      const q = session.rig.jaws.upper;
      const m = localPoint(q.x, q.y);
      burst(m.x, m.y, 7, '#cef4ff', 185, 'drop');
    }
    if (u > active && u < end)
      hitHunters(b, (h) => jawContact(b, session.rig, h), 24, b.x, 'bite', true);
  },
};
