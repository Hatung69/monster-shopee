import { activeEncounter, feedback, session } from '../../game/state.js';
import { abs, clamp, max, smooth } from '../../core/math.ts';
import { burst, dust, ring, scar, slam, terrainImpact } from '../../effects/feedback.js';
import { phases } from '../patterns.ts';
import { hitHunters } from '../../bosses/controller.js';

export function stepMagmaVents(b) {
  if (!b.magmaVents?.length) return;
  for (let i = b.magmaVents.length - 1; i >= 0; i--) {
    const v = b.magmaVents[i];
    if (!v.erupted && session.time >= v.eruptAt) {
      v.erupted = true;
      scar(v.x, v.radius * 1.35, true);
      terrainImpact('fireRain', v.x, v.radius * 1.45, v.rage);
      ring(v.x, -8, v.radius * 2.15, v.rage ? '#c05cff' : '#ff8c32', 0.44, 0.22);
      dust(v.x, 14);
      burst(v.x, -36, 22, '#ff7324', 520, 'shard');
      if (v.rage) burst(v.x, -52, 14, '#bd54ff', 440);
      feedback.shake = max(feedback.shake, 10);
      hitHunters(b, (h) => abs(h.x - v.x) < v.radius && h.y > -310, 30, v.x, 'magmaEruption');
      if (session.mode !== 'play') return;
    }
    if (session.time >= v.endAt) b.magmaVents.splice(i, 1);
  }
}

export const magmaEruption = {
  motion(b, p, dt, u) {
    const { lift, slam: impact } = phases.magmaEruption;
    b.y = -46 * smooth(u / lift) * (1 - clamp((u - lift) / (impact - lift)) ** 2);
  },
  impact(b, p, u, before, dt) {
    const { slam: impact, range } = phases.magmaEruption;
    if (u >= impact && !b.land) {
      b.land = true;
      const arena = activeEncounter();
      slam(b.x, 205);
      terrainImpact('stomp', b.x, range, b.rage);
      ring(b.x, -6, 260, '#ff7828', 0.36, 0.16);
      burst(b.x, -12, 20, '#ff6820', 460, 'shard');
      feedback.shake = max(feedback.shake, 13);
      hitHunters(b, (h) => abs(h.x - b.x) < range && h.y > -78, 22, b.x, 'magmaEruption');
      if (session.mode !== 'play') return;

      // Radiate magma fissure vents symmetrically to both sides, erupting sequentially.
      const offsets = b.rage ? [185, 355, 525, 695] : [195, 380, 565];
      const placed = new Set();
      for (const [rank, dist] of offsets.entries()) {
        for (const side of [-1, 1]) {
          const x = Math.round(clamp(b.x + side * dist, arena.left + 84, arena.right - 84));
          if (placed.has(x)) continue;
          placed.add(x);
          const eruptAt = session.time + 0.56 + rank * 0.24;
          b.magmaVents.push({
            x,
            radius: 68,
            warnAt: session.time,
            eruptAt,
            endAt: eruptAt + 0.44,
            erupted: false,
            rage: !!b.rage,
          });
        }
      }
    }
  },
};
