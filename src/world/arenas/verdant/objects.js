import { fallTiming } from '../../../content/maps/falling-objects.ts';
import { INK, c, end, grad, halo, layer, line, oval, path, poly, save } from '../../../core/canvas.js';
import { PI, TAU, clamp, min, seeded, sin, smooth } from '../../../core/math.ts';
import { activeEncounter, feedback, session, viewport } from '../../../game/state.js';
import { gem } from '../../../ui/primitives.js';
import { thicket } from './forest.js';

// Breakable basalt buttresses mark the two wall-slam boundaries.
let wallSurface, flowersNear;
function cliffArt() {
  if (!wallSurface)
    wallSurface = layer(
      430,
      530,
      () => {
        let R = seeded(5517);
        for (let i = 0; i < 11; i++) {
          let x = 15 + i * 32,
            y = i * 28 + R(-26, 11),
            w = R(46, 105),
            h = 525 - y;
          save(x, y);
          path('M-40 34L-14 5 34 -1 77 13 114 5 97 43 55 57 48 80 -7 111Z', '#485635');
          poly(
            [
              -w,
              24,
              -w * 0.7,
              4,
              7,
              -8,
              w * 0.6,
              9,
              w * 0.84,
              71,
              w * 0.68,
              89,
              w * 0.88,
              123,
              w * 0.6,
              146,
              w * 0.8,
              h,
              -w,
              h,
            ],
            grad(-w, 0, w, 0, '#102731', '#233c36', '#607662'),
            INK,
            3,
          );
          poly(
            [6, -5, 22, 21, 11, 68, 32, 92, 22, 131, 22, h, -w, h, -w, 22, -32, 13],
            grad(-w, 0, 28, 108, '#6c8156', '#285048', '#142a2d'),
          );
          for (let j = 0; j < 4; j++) {
            let Y = 45 + j * 60;
            poly(
              [-w, Y, 2, Y - 20, -16, Y + 18, 7, Y + 35, -45, Y + 41, -w, Y + 57],
              j % 2 ? '#0b1a2188' : '#455e4e93',
            );
            line([-w, Y + 3, -18, Y - 9, 3, Y - 21], '#91a88c60', 1.7);
          }
          for (let j = 0; j < 7; j++) {
            let u = R(12, w * 0.57),
              v = R(17, 268);
            poly(
              [u - 12, v, u + 23, v - 19, u + 18, v + 7, u, v + 18, u + 11, v + 37, u - 11, v + 60],
              j % 2 ? '#112326a6' : '#98b28255',
            );
          }
          line([-w * 0.6, 5, -8, -9, w * 0.6, 10, w * 0.84, 69], '#e2d88e', 3);
          for (let j = 0; j < 6; j++)
            oval(R(-43, 32), R(-9, 6), R(9, 34), R(4, 16), ['#456624', '#84ac31', '#aac848'][j % 3]);
          for (let j = 0; j < 3; j++) thicket(R(-37, 34), 6, R(0.36, 0.78), j + i);
          if (i === 9) {
            save(35, 72, 0.12);
            gem(0, 0, 28, '#112c32', '#ffc668');
            gem(0, 0, 14, '#abffeb');
            halo(0, 0, 54, '#41ffe7', 0.36);
            end();
          }
          end();
        }
      },
      1.1,
    );
  return wallSurface;
}
function walls(b) {
  const { left, right } = activeEncounter();
  for (let dir of [-1, 1]) {
    let X = dir > 0 ? right + 473 : left - 473;
    save(X, -488, 0, dir > 0 ? -1 : 1, 1);
    c.drawImage(cliffArt(), -34, 0, 430, 530);
    if (b.walls[dir] > 0) {
      save(347, 379, 0.19);
      for (let i = 0; i < 8; i++) {
        c.rotate(PI / 4);
        line([0, 0, 22, 11, 45, -5, 52, 0, 101, 11], INK, 4);
        line([0, 1, 22, 13, 44, -3], '#9f9c62', 1.8);
      }
      halo(0, 0, 89, '#ffa136', clamp(b.walls[dir] - 1));
      end();
    }
    end();
  }
}
function foliageBorder(menu) {
  if (!flowersNear) {
    let raw = layer(660, 275, () => {
      let R = seeded(863);
      for (let i = 0; i < 18; i++) {
        let x = i * 33,
          y = 95 + i * 9;
        save(x, y, R(-0.48, 0.48), R(0.59, 1.3));
        for (let j = 0; j < 4; j++) {
          save(0, 34, R(-1.32, 0.84));
          path(
            'M0 0Q-54 -56 12 -149Q30 -81 15 -58L13 -76 6 -53 15 -39Z',
            grad(0, -146, 0, 1, '#5db68a', '#0b594e', '#021f20'),
            INK,
            1.4,
          );
          line([1, -5, 1, -69, 11, -141], '#77a58187', 2);
          end();
        }
        if (i % 3 === 1) {
          for (let j = 0; j < 6; j++) {
            save(0, -40, (j * TAU) / 6);
            path(
              'M0 1C-17 -6 -14 -36 0 -34C18 -32 19 -7 0 1Z',
              grad(0, 0, 0, -32, '#e34c24', '#ff9374', '#ffd49d'),
            );
            end();
          }
          oval(0, -40, 9, 9, '#ffe061');
        }
        end();
      }
    });
    flowersNear = layer(660, 275, () => {
      c.filter = 'blur(3px)';
      c.drawImage(raw, 0, 0);
    });
  }
  for (let dir of [1, -1]) {
    let s = min(1, viewport.W / 1680, viewport.H / 1000);
    let t = sin(session.time * 1.26) * 0.018 + feedback.wind * 0.09;
    save(dir === 1 ? 0 : viewport.W, viewport.H, t * dir, dir * s, s);
    c.globalAlpha = menu ? 0.83 : 0.74;
    c.drawImage(
      flowersNear,
      -58 + (menu ? 0 : (viewport.cam.x - 1070) * 0.083 * dir),
      menu ? -170 : -159,
      660,
      275,
    );
    end();
  }
}

// A charge close to either boundary releases a one-use environmental trap.
// The mass follows a trajectory before checking for contact with the grounded boss.
function showHazards(hazards) {
  for (let t of hazards) {
    if (t.t >= fallTiming.duration) continue;
    if (t.t < 0) {
      save(t.x - 133 * t.sign, -343, 0, t.sign, 1);
      path(
        'M-630 -264Q-383 -211 -305 -246L-327 -222Q-41 -183 84 -167L54 -152 128 -146Q-14 -100 -140 -150L-122 -115Q-346 -183 -640 -112Z',
        '#17382d',
        '#0d2723',
        4,
      );
      path('M-360 -205Q-147 -188 69 -158Q-110 -156 -202 -178L-129 -151Z', '#34573a');
      path('M-131 -179L-79 -175 -34 -141 -57 -125 -118 -157Z', '#34553b');
      for (let j = 0; j < 6; j++) {
        save(-60 + j * 23, -151, 0, 1, j % 2 ? 1 : 0.76);
        line([0, 0, -6, 33, 2, 69], '#254832', 3.2);
        for (let i = 0; i < 6; i++) {
          save(-3, 11 * i, 0.32 + (i % 2 ? 0 : 1.9), 0.78 - 0.047 * i);
          path('M0 0Q13 -7 20 8L21 18 10 12Z', i % 2 ? '#4c8e46' : '#2a6741', '#1a4b36', 0.96);
          end();
        }
        end();
      }
      thicket(-63, -140, 0.76, 6);
      thicket(22, -158, 0.67, 1);
      for (let i of [-1, 1]) {
        let u = i * 42;
        line([u - 60, -620, u - 4, -251, u, -141, u, -90, u + 11, -38, 0, 7], '#153c29', 6);
        line([u - 58, -620, u - 2, -250, u + 1, -144, u + 3, -90, u + 12, -38, 0, 7], '#669437', 1.8);
      }
      for (let i of [-1, 1]) {
        let x = i * 42;
        line([x, -121, x - 6, -72, x + 6, 10, 6, 27], '#324d29', 6);
        line([x, -123, x - 5, -72, x + 7, 9], '#a7b958', 1.47);
      }
    } else {
      if (!t.hit) oval(t.x, 2, 185, 20, '#f4be665c', '#f8c257', 2.3);
      save(
        t.x - 133 * t.sign * (1 - smooth(t.t * 1.8)),
        t.y,
        min(t.t, fallTiming.descent) * (t.sign > 0 ? 5.5 : 1.68),
        t.sign,
        1,
      );
      c.globalAlpha = clamp((1.47 - t.t) * 2.25);
    }
    if (t.sign > 0) {
      path('M-71 -24L-48 -56 22 -61 60 -32 71 3 41 29 -16 36 -60 17Z', '#283d39', INK, 3);
      path('M-48 -55L23 -60 60 -32 70 2 22 26 -12 22 3 -7Z', '#526758');
      path('M-52 -49L-23 -65 45 -54 57 -37 23 -23 -8 -28Z', '#89976b');
      path(
        'M-41 -33L-11 -21 -2 6 16 26 -34 15 -13 6Z M46 -39L30 -21 38 -11 21 8 32 -10 23 -17Z',
        '#243530',
      );
    } else {
      save(2, -14, 0.47);
      path(
        'M-128 -22L-48 -29 -67 -62 -35 -28 67 -31 98 -47 87 -26 136 -23 131 18 28 28 -13 24 -42 44 -34 24 -110 22Z',
        '#613c23',
        INK,
        3,
      );
      path(
        'M-111 -16L-44 -25 -10 -12 28 -19 122 -19 36 -12 -49 -6Z M-101 1L35 3 106 -7 17 15Z',
        '#95663b',
      );
      oval(-119, 0, 14, 23, '#b58a55', INK, 3);
      oval(-119, 0, 7, 15, null, '#795431', 2);
      end();
    }
    thicket(6, -32, 0.71, 4);
    thicket(-46, -36, 0.48, 6);
    if (t.t < 0) {
      gem(0, -4, 13, '#0c4436', '#d8ff96');
      gem(0, -4, 6, '#bdff72');
      halo(0, -4, 31, '#98f18b', 0.48 + 0.2 * sin(session.time * 3));
    }
    end();
  }
}

export { foliageBorder, walls, showHazards };
