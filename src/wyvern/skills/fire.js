import { breathContact } from '../contact.js';
import { session } from '../../game/state.js';
import { clamp, smooth } from '../../core/math.ts';
import { burst, gust, ring, scar } from '../../effects/feedback.js';
import { localPoint } from '../../bosses/point.js';
import { phases } from '../patterns.ts';
import { hitHunters } from '../../bosses/controller.js';
export function fireSpan() {
  let b = session.boss,
    { mouth } = session.rig,
    { active, end } = phases.fire,
    t = clamp((b.t / b.d - active) / (end - active)),
    m = localPoint(mouth.x, mouth.y);
  return { x: m.x, y: m.y, len: 140 + 740 * smooth(t * 2.45) * smooth((1.07 - t) * 3.2), f: -b.f };
}

export const fire = {
  impact(b, p, u, before, dt) {
    if (u >= phases.fire.active && u < phases.fire.end) {
      let f = fireSpan();
      if (before < phases.fire.active) {
        gust(f.x);
        ring(f.x, f.y, 134, '#ff9037', 0.27, 0.63);
        if (b.rage) ring(f.x, f.y, 162, '#b84dff', 0.32, 0.58);
      }
      hitHunters(b, (h) => breathContact(f, h), 19);
      if (session.mode !== 'play' || 'fire' !== b.move) return;
      b.scorch -= dt;
      if (b.scorch <= 0) {
        let x = f.x + f.len * f.f;
        scar(x, 132, true);
        b.scorch = 0.116;
        burst(x, -14, 10, '#ff6823', 155);
        if (b.rage) burst(x, -26, 7, '#b445ff', 185);
      }
    }
  },
};
