import { feedback, session } from '../../game/state.js';
import { max, min } from '../../core/math.ts';
import { burst, dust, flutterLeaves, gust, ring } from '../../effects/feedback.js';
import { phases } from '../patterns.ts';
import { hitHunters } from '../../bosses/controller.js';

export const wingBlast = {
  impact(b, p, u, before, dt) {
    const { blast, range } = phases.wingBlast;
    if (u >= blast && !b.land) {
      b.land = true;
      const inCone = (h) => {
        const d = (b.x - h.x) * b.f;
        return d > -65 && d < range && h.y > -240;
      };
      gust(b.x);
      flutterLeaves(b.x - b.f * 180, 34, 640);
      dust(b.x - b.f * 95, 28);
      burst(b.x - b.f * 125, -72, 24, '#ffb55c', 590, 'shard');
      ring(b.x - b.f * 100, -84, 310, '#fff2c4', 0.36, 0.56);
      feedback.shake = max(feedback.shake, 11);

      hitHunters(b, inCone, 22, b.x, 'wingBlast', true);
      if (session.mode !== 'play') return;

      // Amplify wind pushback for Hunters hit or blocking inside the gale cone.
      const targets = session.party ? session.party.map((m) => m.hunter) : [session.player];
      for (const h of targets) {
        if (h.hp <= 0 || !inCone(h)) continue;
        if (h.action === 'hurt') {
          h.vx = -b.f * 1080;
          h.vy = min(h.vy, -255);
        } else if (h.action === 'guard') {
          h.x -= b.f * 84;
        }
      }
    }
  },
};
