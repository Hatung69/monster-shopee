import { end, grad, icon, path, save } from '../core/canvas.js';
function crest() {
  save(50, 17);
  const gold = grad(0, -16, 0, 16, '#fffdd5', '#ffc333', '#ca6117', '#ffcc52');
  for (let side of [1, -1]) {
    save(0, 0, 0, side, 1);
    path('M3 15L21 6H33L38 9 44 9 48 14Z', gold, '#321810', 1.5);
    path('M4 15L24 9H32L38 12 44 12 45 15Z', '#192631');
    path('M14 12L33 -7 43 -10 39 0 19 15Z', '#6eb6c9', '#0e2430', 1.7);
    path('M15 12L33 -7 43 -10 36 -3Z', '#e7ffff');
    path('M20 12L36 -3 43 -10 39 0Z', '#276787');
    path('M15 12L36 -3 33 -4Z', '#8cf6ff');
    path('M20 1L27 7 30 14 24 11 19 6Z', gold, '#3c2010', 1);
    path('M4 -5L11 -10 10 -16Q19 -10 16 0L19 -4Q21 4 11 10L7 14Z', gold, '#321911', 1.5);
    path('M9 6L12 -3 12 -12Q18 -4 12 4L18 0Q15 6 10 8Z', '#c93b14');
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
}

export { icons };
