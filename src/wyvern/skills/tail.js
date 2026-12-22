import { sweepContact } from '../contact.js';
import { feedback, session } from '../../game/state.js';
import { max } from '../../core/math.ts';
import { burst, dust, gust, ring, scar } from '../../effects/feedback.js';
import { localPoint } from '../../bosses/point.js';
import { phases } from '../patterns.ts';
import { hitHunters } from '../../bosses/controller.js';

export const tail = {
  impact(b, p, u, before, dt, previous) {
    if (u > phases.tail.active && u < phases.tail.end)
      hitHunters(
        b,
        (h) => sweepContact(b, session.rig, h, before >= phases.tail.active ? previous : null),
        b.broken.tail ? 20 : 28,
        b.x,
        'tail',
        true,
      );
    if (!b.land && u > phases.tail.impact && 'tail' === b.move) {
      b.land = true;
      const toxic = b.rage && !b.broken.tail;
      let tx = session.rig.tail[session.rig.tail.length - 1];
      let q = localPoint(tx.x, tx.y);
      scar(q.x, 94, false);
      dust(q.x, 24);
      gust(q.x);
      ring(q.x, -7, b.broken.tail ? 111 : 206, toxic ? '#c85bff' : '#ff9961', 0.36, 0.18);
      burst(q.x, -7, 13, toxic ? '#b445ff' : '#f58a46', 339, toxic ? 'drop' : 'shard');
      if (toxic) burst(q.x, -16, 10, '#e5a8ff', 240, 'drop');
      feedback.shake = max(feedback.shake, 8);
    }
  },
};
