import {
  $,
  GOLD,
  INK,
  WHITE,
  c,
  end,
  grad,
  halo,
  icon,
  label,
  line,
  oval,
  path,
  poly,
  rect,
  save,
} from '../core/canvas.js';
import { PI, TAU } from '../core/math.ts';
import { gem, hudText, panelCanvas } from './primitives.js';

function drawSupplyGlyphs() {
  const rim = '#10211f',
    sand = '#ffcd5a';
  // Two bold silhouettes, legible on both the wheel and the small HUD.
  icon('flashGlyph', () => {
    save(50, 50);
    for (let i = 0; i < 4; i++) {
      save(0, 0, (i * PI) / 2);
      poly([-6, -32, 0, -48, 6, -32], sand, rim, 3);
      end();
    }
    oval(0, 0, 30, 30, '#ffbf34', rim, 5);
    oval(0, 0, 24, 24, '#df781e', '#ffe587', 3);
    path('M0 -26 7 -8 26 0 7 7 0 26 -7 7 -26 0 -7 -8Z', '#fffbd8', '#ffc849', 2.4);
    end();
  });
  icon('stoneGlyph', () => {
    path('M6 51 62 23 94 38 94 58 38 87 6 72Z', '#22535d', rim, 6);
    path('M6 51 62 23 94 38 38 66Z', '#83dbd0', rim, 4);
    path('M9 56 35 69 35 82 9 70Z', '#e3a044');
    line([40, 68, 40, 83], rim, 4);
    line([18, 51, 62, 29, 76, 36], '#d5fff1', 4);
    path('M28 10 33 24 47 29 33 34 28 48 23 34 9 29 23 24Z', '#fff5ad', rim, 3.5);
  });
}

function supplies(p) {
  panelCanvas('items', 256, 132);
  for (let i of [0, 1]) {
    let count = i ? p.pods : p.potions,
      cd = i ? p.podCD : p.potCD,
      shade = i ? '#ffd05d' : '#86ef90';
    save(64 + 128 * i, 60);
    poly(
      [-61, 36, 0, 29, 60, 37, 58, 67, -61, 67],
      grad(-61, 0, 61, 0, '#05150f00', '#081713d9', '#0a201ff2', '#081713d9', '#05150f00'),
    );
    if (!count) c.globalAlpha = 0.6;
    save(0, -7, PI / 4);
    for (let [r, bg] of /** @type {const} */ ([
      [36, INK],
      [34, '#af9056'],
      [32, '#071b1a'],
      [29, '#f4d486'],
      [28, '#112927'],
    ]))
      rect(-r, -r, r * 2, r * 2, bg);
    end();
    save(0, -7);
    halo(0, 0, 32, i ? '#ff9a12' : '#47fe67', 0.38);
    if (!i) {
      path('M-9 -19H9V-8L19 2 18 15 8 21H-8L-18 15 -19 2 -9 -8Z', '#57bf68', '#0b1416', 2.5);
      path('M-16 2Q-10 -2 0 2T16 1L14 13 6 17H-9L-15 13Z', '#107850');
      path('M-9 -9L-17 3 -14 12 -10 2Z', '#c7ffd6');
      rect(-11, -22, 22, 8, '#e5b157');
      rect(-12, -15, 24, 4, '#793519');
      rect(-8, 5, 16, 5, WHITE);
      rect(-2.5, 0, 5, 15, WHITE);
    } else {
      c.drawImage(/** @type {HTMLCanvasElement} */ ($('flashGlyph')), -28, -28, 56, 56);
    }
    if (cd > 0) {
      oval(0, 0, 28, 28, '#011016c9');
      c.beginPath();
      c.arc(0, 0, 28, -PI / 2, -PI / 2 + (TAU * cd) / (i ? 5 : 2.7));
      c.strokeStyle = shade;
      c.lineWidth = 3;
      c.stroke();
      hudText(Math.ceil(cd), 0, 7, 21, WHITE, 'center');
    }
    end();
    gem(-31, -31, 11, '#13261e');
    label(i ? 'E' : 'Q', -31, -25, 15, WHITE, 'center');
    oval(30, 11, 14, 14, '#081f1a', GOLD, 1.5);
    hudText(count, 30, 17, 17, count ? WHITE : '#ff8a69', 'center');
    hudText(i ? 'Flash Pod' : 'Mega Potion', 0, 58, 17, WHITE, 'center');
    end();
  }
}

export { supplies, drawSupplyGlyphs };
