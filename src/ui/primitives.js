import { $, UI_FONT, WHITE, c, end, label, poly, rect, save, setTarget } from '../core/canvas.js';
import { PI } from '../core/math.ts';

const POP = '"Cherry Bomb One",' + UI_FONT;
/** @param {CanvasTextAlign} [align] */
function hudText(t, x, y, size, col = WHITE, align = 'left', stroke = 3) {
  label(t, x, y, size, col, align, '400 ', POP, stroke);
}
function panelCanvas(id, width, height) {
  let a = /** @type {HTMLCanvasElement} */ ($(id).firstElementChild);
  setTarget(a.getContext('2d'));
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.clearRect(0, 0, width, height);
  c.lineJoin = 'round';
}
function gem(x, y, r, col, border = '#ffdd8b') {
  save(x, y, PI / 4);
  rect(-r - 2, -r - 2, 2 * r + 4, 2 * r + 4, '#0c201e');
  rect(-r, -r, r * 2, r * 2, border);
  rect(-r + 1.7, -r + 1.7, r * 2 - 3.4, r * 2 - 3.4, col);
  poly([1 - r, 1 - r, r - 1, 1 - r, 1 - r, r - 1], '#fffac433');
  end();
}

export { gem, panelCanvas, hudText };
