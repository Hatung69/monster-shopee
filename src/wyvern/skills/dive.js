import { activeEncounter } from '../../game/state.js';
import { abs, clamp, mix, smooth } from '../../core/math.ts';
import { terrainImpact, burst, dust, gust, ring, slam } from '../../effects/feedback.js';

import { phases } from '../patterns.ts';
import { hitHunters } from '../../bosses/controller.js';
export const diveLanding = (b) => {
  const { left, right } = activeEncounter();
  return clamp(b.target + b.f * 56, left + 129, right - 129);
};

export const diveRange = (b) => (b.broken.wings ? 195 : phases.dive.range);

export const dive = {
  pose(b, p, u, before, left, right) {
    const { lock, drop, impact } = phases.dive;
    if (u < lock) b.target = clamp(p.x + (b.rollHabit >= 3 ? b.rollDir * 93 : 0), left, right);
    let high = b.broken.wings ? 113 : 218;
    b.y = -high * smooth((u - 0.08) / 0.23) * (1 - clamp((u - drop) / (impact - drop)) ** 2);
    let dest = diveLanding(b);
    b.x = mix(b.from, dest, smooth((u - 0.16) / (impact - 0.16)));
    if (u < 0.36 && !b.done && u > 0.115) {
      gust(b.x);
      b.done = true;
      dust(b.x, 29);
    }
    if (before < drop && u >= drop) {
      gust(b.x);
      ring(b.x, b.y - 138, 184, '#ffa36b', 0.33, 0.33);
    }
  },
  impact(b, p, u, before, dt) {
    const distance = (h) => (b.x - h.x) * b.f;
    if (u >= phases.dive.impact && !b.land) {
      b.land = true;
      const radius = diveRange(b);
      slam(b.x, b.broken.wings ? 175 : 235);
      terrainImpact('dive', b.x, radius);
      ring(b.x, -24, b.broken.wings ? 225 : 295, '#ff5631', 0.52, 0.24);
      burst(b.x, -32, b.broken.wings ? 16 : 22, '#ff9d59', 512);
      hitHunters(b, (h) => abs(distance(h)) < radius && h.y > -124, b.broken.wings ? 28 : 36);
      // A wing-broken low dive ends the combo so the Hunter gets a clear punish opening.
      if (b.broken.wings) b.chain = 2;
    }
  },
};
