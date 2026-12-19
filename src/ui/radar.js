import {
  GOLD,
  INK,
  UI_FONT,
  WHITE,
  c,
  end,
  grad,
  halo,
  label,
  layer,
  line,
  oval,
  path,
  poly,
  rect,
  save,
} from '../core/canvas.js';
import { PI, TAU, clamp, seeded, sin } from '../core/math.ts';
import { gem, hudText, panelCanvas } from './primitives.js';
import { session } from '../game/state.js';

let terrainMap;
function mapBase() {
  return layer(
    156,
    156,
    () => {
      save(78, 78);
      oval(0, 0, 71, 71, '#0c1f22', INK, 4);
      let r = seeded(136);
      save();
      c.beginPath();
      c.arc(0, 0, 62, 0, TAU);
      c.clip();
      rect(-64, -64, 128, 128, grad(0, -64, 0, 64, '#495d40', '#203a33', '#1b3d35'));
      for (let i = 0; i < 110; i++) {
        let x = r(-67, 66),
          y = r(-68, 65);
        oval(
          x,
          y,
          r(3, 24),
          r(4, 14),
          r() < 0.5 ? '#676b4185' : '#12372daf',
          '#a4ac5a68',
          0.8,
          r(-1, 1),
        );
      }
      path('M-36 -67Q-42 -45 -4 -29T4 2Q44 23 25 51L41 75', null, '#8bc9ba', 8);
      path('M-36 -67Q-42 -45 -4 -29T4 2Q44 23 25 51L41 75', null, '#3e8a94', 5);
      path(
        'M-67 -5L-40 -12 -22 -8 -5 -16 29 -9 62 -10 68 11 34 9 20 16 -32 14 -58 6Z',
        '#b59f60',
        '#e8d792',
        1.75,
      );
      path('M-67 -1L-37 -4 -20 3 3 -6 32 1 70 -3', null, '#faeac4', 2);
      for (let i = 0; i < 18; i++) {
        let x = r(-55, 55),
          y = (i % 2 ? 1 : -1) * r(24, 56);
        poly([x - 4, y + 3, x, y - 4, x + 5, y + 3], i % 2 ? '#459445' : '#748e42', '#133529', 1);
      }
      end();
      for (let j = 0; j < 60; j++) {
        save(0, 0, (j * PI) / 30);
        line([0, -69, 0, j % 5 ? -66 : -61], j % 5 ? '#b4a877' : '#ffefb7', j % 5 ? 1 : 2.3);
        end();
      }
      oval(0, 0, 72, 72, null, '#dfc591', 1.8);
      oval(0, 0, 63, 63, null, '#dbca99', 2.3);
      for (let j = 0; j < 4; j++) {
        save(0, 0, (j * PI) / 2);
        poly([-5, -70, 0, -78, 5, -70, 0, -65], j ? '#d1b878' : '#ff6849', INK, 1.4);
        end();
      }
      hudText('N', 0, -43, 14, WHITE, 'center');
      end();
    },
    2,
  );
}
// A tapered life meter separates current HP from delayed damage and the pulse trace.
function wyvernLife(b, x, y, width) {
  const hp = clamp(b.hp / b.max),
    lag = clamp(b.trail / b.max),
    edge = width * hp;
  const critical = hp <= 0.25;
  save(x, y);
  const rim = grad(0, -4, 0, 31, '#f4ce8f', '#967347', '#584228', '#d0ac70');
  poly([-9, -4, width - 3, -4, width + 10, 11, width - 3, 29, -10, 29], rim, INK, 2.6);
  poly([-4, 0, width - 5, 0, width + 5, 12, width - 5, 25, -4, 25], '#100e19', INK, 2);
  save();
  c.beginPath();
  c.rect(0, 3, width, 19);
  c.clip();
  rect(0, 3, width, 19, '#1b1627');
  rect(0, 3, width * lag, 19, '#cc8c3c');
  if (edge > 0) rect(0, 3, edge, 19, grad(0, 3, edge, 3, 'hsl(0, 100%, 50%)', 'hsl(294, 100%, 50%)'));
  for (let j = 1; j < 4; j++) {
    const tick = (width * j) / 4;
    line([tick, 3, tick, 22], '#1c142296', 1.5);
  }
  if (hp < 1 && hp > 0) rect(edge - 2, 3, 2.8, 19, '#fff2ff');
  end();
  gem(width + 3, 12, 6.5, critical ? '#ffc099' : '#dfb1ff');
  end();
}
function wyvernCrest(x, y, hot) {
  save(x, y);
  const scale = hot ? '#a451da' : '#742f9c';
  path(
    'M-18 -8 -26 -27 -8 -17 -3 -26 4 -13 17 -9 24 0 17 8 8 6 16 16 4 14 -3 22 -10 14 -24 16 -16 4 -26 0Z',
    scale,
    INK,
    3.5,
  );
  path('M-19 -21 -6 -12 0 0 -10 -6Z M-2 -19 3 -11 11 -8 6 -2Z', '#d591ff');
  path('M-23 12 -13 2 -20 -2 -7 -1 1 7 13 13 1 11 -3 17 -7 10Z', '#4c2869', INK, 1.9);
  path('M-7 -6 10 -2 4 3 -2 0Z', '#fff0ff', INK, 2.2);
  line([9, 5, 16, 6, 21, 2], INK, 2.6);
  line([-24, -25, -9, -15, -4, -23], GOLD, 2);
  if (hot) halo(2, -1, 17, '#b054ff', 0.55);
  end();
}
function sensorHud(b, p) {
  panelCanvas('sensor', 572, 176);
  if (!terrainMap) terrainMap = mapBase();
  const rage = b.rage,
    alert =
      rage || ['fire', 'fireRain', 'tail', 'dive', 'bite'].includes(b.move) || b.fireballs.length > 0,
    color = rage ? '#db9aff' : alert ? '#ffca59' : '#89dcdd';
  const hp = clamp(b.hp / b.max);
  path(
    'M81 31L167 13 534 14 563 31 556 123 539 157 428 157 251 163 107 152 85 130Z',
    grad(102, 13, 563, 153, '#081d1ceb', '#061711db', '#080e16bf'),
  );
  c.drawImage(terrainMap, 0, 6, 156, 156);
  const coord = (x) => 78 + clamp((x - 1070) / 970, -1, 1) * 53;
  if (session.snare) gem(coord(session.snare.x), 96, 6, '#bcff70');
  save(coord(b.x), 80 + b.y * 0.058);
  oval(
    0,
    0,
    12 + sin(session.time * 4) * 3,
    12 + sin(session.time * 4) * 3,
    '#ff392244',
    rage ? '#ff775e' : '#fff2be',
    1.2,
  );
  path('M0 9L-10 2 -15 -10 -4 -6 0 -11 4 -6 15 -10 10 2Z', '#f73927', '#35191b', 1.7);
  path('M-8 -3L-2 0 2 3Z M8 -3L2 0 2 3Z', WHITE);
  end();
  save(coord(p.x), 89, 0, p.f, 1);
  poly([-9, -8, 11, 0, -9, 8, -5, 0], '#baff72', '#081b20', 2.5);
  end();
  const status =
    b.move === 'pant'
      ? 'EXHAUSTED'
      : b.para > 0
        ? 'PARALYZED'
        : b.caught > 0
          ? 'TRAPPED'
          : b.move === 'down'
            ? 'TOPPLED'
            : b.poison > 0
              ? 'POISONED'
              : rage
                ? 'ENRAGED'
                : '';
  hudText('Cindercrest Wyvern', 166, 46, 27, '#fff5df', 'left', 4.2);
  label(
    (hp === 1 ? 100 : Math.min(99, Math.ceil(hp * 100))) + '%',
    542,
    46,
    28,
    hp < 0.25 ? '#ffb286' : WHITE,
    'right',
    '900 ',
    UI_FONT,
    4,
  );
  if (hp < 0.25) {
    save(463, 37);
    oval(0, 0, 10, 10, '#ffe7cb');
    rect(-6, 5, 12, 9, WHITE);
    oval(-4, 0, 3, 4, INK);
    oval(4, 0, 3, 4, INK);
    rect(-1, 8, 2, 6, INK);
    end();
  }
  wyvernLife(b, 175, 57, 365);
  wyvernCrest(160, 70, rage);
  const trace = [],
    width = status ? 265 : 369;
  for (let i = 0; i < width; i++) {
    const s = rage ? 45 : 89,
      t = (((i - session.elapsed * (rage ? 135 : 68)) % s) + s) % s;
    const v =
      t < 4
        ? -t * 0.85
        : t < 7
          ? -3.4 + (t - 4) * 5.7
          : t < 11
            ? 13.7 - (t - 7) * 5.7
            : t < 16
              ? -9.1 + (t - 11) * 1.82
              : sin(i * 0.17 + session.elapsed * 4) * 0.8;
    trace.push(166 + i, 101 + v * (rage ? 0.75 : alert ? 0.62 : 0.5));
  }
  c.shadowBlur = 7;
  c.shadowColor = color;
  line(trace, color, 2.2);
  c.shadowBlur = 0;
  if (status)
    label(
      status,
      536,
      106,
      15,
      status === 'ENRAGED' ? '#efc7ff' : '#fff2a4',
      'right',
      'bold ',
      UI_FONT,
      2.5,
    );
  for (let [i, k] of ['head', 'wings', 'tail'].entries()) {
    const broken = b.broken[k];
    const wear = clamp(b.partHP[k]);
    const accent = broken ? '#f49b89' : wear < 0.33 ? '#ffd08a' : '#d9b0ff';
    save(162 + i * 129, 115);
    poly(
      [8, 0, 113, 0, 122, 9, 122, 31, 112, 41, 0, 41, 0, 8],
      broken ? '#431f2ebd' : grad(0, 0, 0, 41, '#293c426e', '#141a2a8c'),
    );
    save(4, 2, 0, 1.14);
    if (broken) path('M10 4L24 4 19 9 23 13 12 23 14 15 8 11Z', accent, '#3f1429', 1.3);
    else if (i === 0)
      path('M7 5L14 9 19 7 27 3 24 13 18 21 11 17Z M11 11L16 13 11 14Z M19 13L24 10 23 14Z', accent);
    else if (i === 1) path('M6 20L12 8 29 3 23 10 18 10 23 13 14 15 17 18Z', accent);
    else path('M6 17Q16 20 19 10L15 8 28 4 25 16 22 13Q17 24 6 20Z', accent);
    end();
    label(k.toUpperCase(), 76, 22, 20, broken ? '#ffc6b4' : WHITE, 'center', 'bold ', UI_FONT, 2.5);
    rect(10, 28, 103, 7.5, '#100e19');
    if (broken) line([10, 32, 33, 32, 43, 29, 52, 35, 67, 30, 78, 33, 113, 33], '#a85059', 2.6);
    else {
      const width = 103 * wear;
      if (width > 0) rect(10, 28, width, 7.5, grad(10, 28, 10 + width, 28, '#0061ff', '#60efff'));
      for (let segment = 1; segment < 4; segment++)
        rect(10 + (103 / 4) * segment, 28, 1.4, 7.5, '#161325');
    }
    end();
  }
}

// Paint one high-resolution copy per tool for both the wheel and the small HUD.

export { sensorHud };
