import { GOLD, end, grad, icon, path, save } from '../core/canvas.js';
import { ARMS } from '../content/weapons.ts';
import { illustrate } from '../weapons/glow.js';

function crest() {
  save(50, 17);
  const gold = grad(0, -16, 0, 16, '#fffdd5', '#ffc333', '#ca6117', '#ffcc52');
  for (let side of [1, -1]) {
    save(0, 0, 0, side, 1);
    path('M5 13Q22 -8 48 -6L33 1 43 2 29 8 34 9 16 15Z', '#2c8551', '#102d22', 1.35);
    path('M7 14Q15 -2 45 -5Q17 2 7 14Z', '#bfe548');
    path('M6 8L23 -11 29 -14 29 -6 12 12Z', '#8fb8ad', '#102c21', 1.7);
    path('M9 9L26 -10 28 -13 27 -6 11 10Z', '#f8ffe6');
    path('M4 3L12 -2 19 -14 19 -5 15 4 12 9Z', gold, '#291913', 1.5);
    path('M6 0Q10 -8 9 -13Q17 -6 13 1Z', '#ff6b24', '#35201a', 1.5);
    end();
  }
  path('M-16 -1L-8 -6 0 -13 7 -6 16 -1 12 9 6 14 0 11 -6 14 -13 9Z', '#ee5328', '#321b11', 1.4);
  path('M-15 -2L-9 -6 0 -13 9 -6 15 -2 5 -4 0 -7 -5 -4Z', '#ffca48');
  path('M-12 1L-3 4 -1 9 -10 6Z M12 1L3 4 1 9 10 6Z', '#1e261b');
  path('M-9 3L-4 5 -2 8Z M9 3L4 5 2 8Z', '#ffffb9');
  path('M0 -8L3 -4 0 1 -3 -4Z', '#ffd745', '#652911', 1);
  end();
}
function icons() {
  icon('crest', crest);
  ARMS.forEach((item, i) => icon(item.id, () => illustrate(i)));
  icon('arch', () => {
    path('M51 5L78 12 91 39 76 73 50 95 24 73 9 39 22 12Z', '#532d74', '#bd8bef', 3);
    path('M64 11L32 53 51 53 37 86 75 38 56 38Z', '#eed3ff', '#af5dff', 3);
  });
  icon('place', () => {
    path('M50 104Q13 70 13 45A37 37 0 1 1 87 45Q87 70 50 104Z', '#12392e', GOLD, 5);
    path('M33 65Q14 29 73 19Q81 75 40 68L58 35Z', '#c2e56d');
    path('M30 81L56 39 37 81Z', GOLD);
  });
}

// A handful of large, seeded ink washes and cut-rock layers keep the scenery stable between frames.

export { icons };
