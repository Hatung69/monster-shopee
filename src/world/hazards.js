import { abs, clamp, pow } from '../core/math.ts';
import { flutterLeaves, gust, notice, slam } from '../effects/feedback.js';
import { topple } from '../wyvern/brain.js';
import { zones } from '../combat/zones.js';
import { damage } from '../combat/damage.js';

function environmentHit(b, dt) {
  for (let t of b.hazards) {
    if (
      t.t < 0 &&
      b.move === 'charge' &&
      b.t / b.d > 0.51 &&
      b.t / b.d < 0.73 &&
      abs(b.x - t.x) < 235 &&
      b.f === t.sign
    ) {
      t.t = 0;
      t.y = -343;
      t.hit = false;
      gust(t.x);
      flutterLeaves(t.x, 17, 332);
    }
    if (t.t < 0 || t.t >= 1.48) continue;
    t.t += dt;
    t.y = -343 + 312 * pow(clamp(t.t / 0.63), 2);
    if (t.t >= 0.61 && !t.hit) {
      t.hit = true;
      slam(t.x, 156);
      flutterLeaves(t.x, 19, 218);
      if (abs(b.x - t.x) < 311 && b.y > -49 && b.move !== 'buck') {
        topple(2.4);
        notice(t.sign > 0 ? 'ROCKFALL!' : 'TIMBER!', 1.16, '#daffa3');
        let a = zones().find((q) => q.key === 'body');
        damage(a, 476, 'trap');
      }
    }
  }
}

export { environmentHit };
