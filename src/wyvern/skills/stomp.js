import { abs, clamp, smooth } from '../../core/math.ts';
import { terrainImpact, burst, ring, slam } from '../../effects/feedback.js';

import { phases } from '../patterns.ts';
import { hitHunters } from '../../bosses/controller.js';

export const stomp = {
  motion(b, p, dt, u) {
    const { impact, range } = phases.stomp;
    b.y = -112 * smooth((u - 0.21) / 0.21) * (1 - clamp((u - 0.45) / (impact - 0.45)) ** 2);
    if (u >= impact && !b.land) {
      b.land = true;
      slam(b.x, 186);
      terrainImpact('stomp', b.x, range);
      ring(b.x, -7, 247, '#fff27a', 0.3, 0.14);
      ring(b.x, -10, 178, '#8cf4ff', 0.24, 0.18);
      for (const side of [-1, 1]) {
        burst(b.x + side * 102, -5, 9, '#ffd845', 389, 'shard');
        burst(b.x + side * 124, -14, 7, '#fff7a8', 430);
      }
      hitHunters(b, (h) => abs(h.x - b.x) < range && h.y > -75, 31);
    }
  },
};
