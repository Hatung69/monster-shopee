import { feedback, session } from '../../game/state.js';
import { abs } from '../../core/math.ts';
import { burst, gust, notice, ring, dust } from '../../effects/feedback.js';
import { localPoint } from '../../bosses/point.js';
import { phases } from '../patterns.ts';
import { hitHunters } from '../../bosses/controller.js';

export const roar = {
  impact(b, p, u, before, dt) {
    const distance = (h) => (b.x - h.x) * b.f;
    if (u > phases.roar.impact && !b.done) {
      b.done = true;
      gust(b.x);
      let m = localPoint(session.rig.mouth.x, session.rig.mouth.y);
      feedback.wave = { x: m.x, y: m.y, t: 0 };
      ring(b.x, -4, 620, '#ff512d', 0.7, 0.16);
      ring(m.x, m.y, 266, '#ffb455', 0.37, 0.84);
      burst(m.x, m.y, 25, '#ff742f', 467);
      for (const side of [-1, 1]) dust(b.x + side * 163, 12);
      feedback.shake = 14;
      feedback.flare = 0.34;
      feedback.impact = { ...m, power: 15, dir: -b.f };
      hitHunters(b, (h) => abs(distance(h)) < 570, 9);
      if (session.mode === 'play') notice(b.finalRush ? 'LAST STAND' : 'ENRAGED', 1.21, '#ff9460');
    }
  },
};
