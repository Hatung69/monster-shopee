import { GOLD, INK, end, halo, line, path, save } from '../core/canvas.js';
import { clamp, cos, mix } from '../core/math.ts';
import { session } from '../game/state.js';
import { grip } from '../hunter/equipment.js';

export function drawHunterExtras(p) {
  if (p.action === 'hook') {
    const pt = grip();
    const x = p.x + p.f * 28,
      y = p.y - 76,
      k = clamp(p.at / 0.093);
    const X = mix(x, pt.x, k),
      Y = mix(y, pt.y, k),
      a = Math.atan2(Y - y, X - x);
    line([x, y, X, Y], INK, 6);
    line([x, y, X, Y], '#94fff9', 3);
    save(X, Y, a);
    path('M-36 -16L-13 -13 5 0 -17 14 -34 11 -18 5 -12 0Z', GOLD, INK, 2);
    end();
    halo(X, Y, 35, '#87ffff', 0.57);
  }
  if (p.demon && p.hp > 0) {
    for (let j = 0; j < 8; j++) {
      const t = (session.time * 1.56 + j * 0.324) % 1,
        x = p.x + cos(session.time * 4 + j * 22) * 46,
        y = p.y - 128 * t;
      line([x, y, x + 6, y - 13, x + 2, y - 10, x + 8, y - 28], '#ff3772', 2.6);
    }
  }
}
