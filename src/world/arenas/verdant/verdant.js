import { trapArt } from '../../shared/trap.js';
import { hudText } from '../../../ui/primitives.js';
import { viewport } from '../../../game/state.js';
import { floor, sin, seeded, PI, TAU } from '../../../core/math.ts';
import {
  INK,
  WHITE,
  c,
  end,
  grad,
  layer,
  line,
  oval,
  path,
  poly,
  rect,
  save,
} from '../../../core/canvas.js';
import { makeWorld, getForestLayers, background, banner, bones, grass, thicket } from './forest.js';
import { foliageBorder, walls } from './objects.js';
import { embers, fallingPetals, stream, vignette } from '../../shared/atmosphere.js';
import { forestTitle, preview, thumbnail } from './forest-title.js';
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

function backdrop(sx, sy, z, b) {
  background(viewport.cam.x - 1000, false);
  // Fill the lower frame in tall windows and extend the cliff beyond the walkable arena.
  rect(0, sy, viewport.W, viewport.H - sy, grad(0, sy, 0, viewport.H, '#2d2a2e', '#06121e', '#061018'));
  save(sx, sy, 0, z);
  const { ground } = getForestLayers();
  let first = floor((55 - sx / z) / 2250),
    last = floor((55 + (viewport.W - sx) / z) / 2250);
  for (let j = first; j <= last; j++) c.drawImage(ground, j * 2250 - 55, -52, 2250, 420);
  walls(b);

  banner(39, -8, 1.13, 1);
  banner(2110, -4, 1.13, -1);
  banner(-78, -5, 0.83, 1);
  banner(2225, -6, 0.8, -1);
  const low = viewport.lowFX;
  const grassCount = low ? 15 : 45;
  for (let i = 0; i < grassCount; i++) {
    let x = sin(439 * i) * 1090 + 1050;
    grass(x, 3, 0.3 + 0.19 * sin(i * 12.82));
  }
  const thicketCount = low ? 7 : 20;
  for (let i = 0; i < thicketCount; i++) {
    let x = sin(i * 178) * 1070 + 1043;
    thicket(x, 6, 0.35 + 0.18 * sin(i), i);
  }
  bones(361, -1, 1.1);
  bones(1647, 0, 0.74);
  bones(1985, -4, 0.97);
  stream(z);

  end();
}
function foreground() {
  const low = viewport.lowFX;
  const edgeGrass = low ? 10 : 28;
  for (let i = 0; i < edgeGrass; i++) {
    let x = i % 2 ? 2230 - i * 9 : -119 + i * 10;
    grass(x, 53, 0.7 + 0.36 * sin(i * 6.04));
  }
  const nearGrass = low ? 9 : 27;
  for (let i = 0; i < nearGrass; i++) {
    let x = sin(i * 614) * 1190 + 1091,
      y = 89 + 37 * sin(i * 53);
    grass(x, y, 0.46 + 0.39 * (1 + sin(i * 36.1)) * 0.5, true);
    if (!low && i % 3) thicket(x, y + 24, 0.38 + 0.17 * (1 + sin(i)), i);
    if (!low) oval(x, y + 1, 29, 4, '#142f209d');
  }
}
function overlay() {
  if (!viewport.lowFX) foliageBorder(false);
  fallingPetals(false);
  if (!viewport.lowFX) vignette();
  embers(false);
}
export const forestView = {
  build: makeWorld,
  title: forestTitle,
  preview,
  thumbnail,
  mapBase,
  backdrop,
  foreground,
  overlay,
  trapArt,
};
