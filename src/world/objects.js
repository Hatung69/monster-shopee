import {
  GOLD,
  INK,
  WHITE,
  c,
  end,
  grad,
  halo,
  layer,
  line,
  oval,
  paint,
  path,
  poly,
  save,
} from '../core/canvas.js';
import { PI, TAU, clamp, cos, min, mix, seeded, sin, smooth } from '../core/math.ts';
import { feedback, session, viewport } from '../game/state.js';
import { grip } from '../hunter/equipment.js';
import { bowTarget } from '../combat/bow.js';
import { arrow } from '../weapons/glow.js';
import { gem } from '../ui/primitives.js';
import { thicket } from './forest.js';

let trapBush;
function trapLeaf(x, y, angle, size, fill, vein) {
  save(x, y, angle, size);
  path('M0 0Q7 -15 22 -12Q32 -18 46 -9Q45 2 30 8Q24 15 7 7Z', fill, '#172e22', 1.85);
  path('M1 0Q18 -5 44 -9Q33 -2 21 2Z', vein);
  end();
}

function makeTrapBush() {
  return layer(
    358,
    179,
    () => {
      save(179, 150);
      oval(0, 3, 162, 16, '#14231cab');
      path(
        'M-157 1L-149 -18 -163 -29 -141 -35 -150 -52 -126 -56 -130 -73 -105 -75 -110 -94 -88 -95 -79 -112 -62 -105 -47 -126 -29 -111 -14 -136 2 -123 21 -139 34 -124 62 -129 61 -108 89 -111 93 -91 117 -92 111 -71 137 -74 130 -58 156 -57 147 -40 167 -28 148 -19 159 -3 136 6 96 10 45 7 8 13 -34 10 -66 12 -109 7Z',
        grad(0, -132, 0, 12, '#8caa42', '#4f7535', '#20472d', '#183529'),
        '#152b20',
        3,
      );
      const rand = seeded(284);
      /** @type {[number, number, number, string[]][]} */
      const rows = [
        [-108, 55, 11, ['#8eae46', '#a9c65b', '#779b42']],
        [-83, 86, 16, ['#719940', '#88aa49', '#527939']],
        [-57, 112, 20, ['#608541', '#4c7338', '#769846']],
        [-33, 124, 20, ['#365e37', '#496f39', '#5d8440']],
      ];
      for (const [y, span, count, colors] of rows) {
        for (let i = 0; i < count; i++) {
          const x = (((i + 0.5) / count) * 2 - 1) * span;
          const angle = x < 0 ? rand(-3.19, -2.0) : rand(-1.15, 0.25);
          trapLeaf(
            x + rand(-7, 7),
            y + rand(-8, 8),
            angle,
            rand(0.52, 0.94),
            colors[i % 3],
            '#c1d36b4f',
          );
        }
      }
      const branch =
        'M-110 -34Q-80 -53 -15 -89L13 -104M-37 -73L-79 -99 -95 -120 -106 -124M38 -71Q72 -61 128 -37M23 -93L56 -104 76 -122 80 -137';
      path(branch, null, '#263425', 8);
      path(branch, null, '#836542', 4.3);
      for (const side of [-1, 1]) {
        save(side * 79, -33, 0, side, 1);
        path('M0 0Q34 -17 74 -61', null, '#172e25', 4.3);
        path('M0 0Q34 -17 74 -61', null, '#7b9c47', 1.7);
        for (let i = 0; i < 7; i++) {
          const x = i * 10.6;
          const y = -i * (4.2 + i * 0.7);
          const size = 0.66 - i * 0.046;
          trapLeaf(x, y, -1.72 + i * 0.1, size, '#6b934a', '#a4c95c');
          trapLeaf(x, y, -0.29 + i * 0.018, size, '#3f6c40', '#88af55');
        }
        end();
      }
      for (const [x, y, angle, color] of [
        [-75, -39, -2.24, '#557b3a'],
        [-51, -59, -2.0, '#759943'],
        [-31, -68, -1.42, '#92ae50'],
        [-16, -42, 2.2, '#628940'],
        [4, -59, 1.38, '#80a74f'],
        [14, -80, -1.04, '#99b852'],
        [25, -65, 0.22, '#779e47'],
        [41, -51, 0.77, '#598640'],
        [59, -40, 1.12, '#487742'],
        [72, -33, 1.44, '#365f3c'],
        [-75, -22, 2.52, '#365f3b'],
        [-44, -27, 1.87, '#4f783a'],
        [-16, -25, 1.63, '#3e6c3c'],
        [1, -28, 1.38, '#3e6c3c'],
      ])
        trapLeaf(x, y, angle, 0.83, color, '#b3cc7475');
      const cord = 'M-28 -4Q-19 10 -1 10Q23 13 42 -4Q29 -15 12 -5Q5 -1 13 4L37 7Q47 8 54 2';
      path(cord, null, '#27251b', 7);
      path(cord, null, '#af8a53', 4);
      path('M18 9L29 -9 37 -13 32 -3 24 13Z', '#c09658', '#523927', 2);
      end();
    },
    1.5,
  );
}

function trapArt(x, up, foreground = false) {
  save(x, 2);
  if (!foreground) {
    if (!trapBush) trapBush = makeTrapBush();
    save(0, 0, 0, up ? 0.75 : 1, up ? 0.58 : 1);
    c.transform(1, 0, sin(session.time * 2.1 + x) * 0.025, 1, 0, 0);
    c.drawImage(trapBush, -179, -150, 358, 179);
    end();
    if (up) oval(0, 2, 150, 22, '#6df99a23', '#acfec5a8', 2.7);
  }
  if (up) {
    for (let j = -3; j <= 3; j++) {
      if ((j % 2 === 0) !== foreground) continue;
      const root = j * 41;
      const bend = j * 11;
      const h = 153 + 48 * cos(j * 0.94) + 10 * sin(session.time * 8 + j);
      save(root, -3);
      const vine = new Path2D();
      vine.moveTo(0, 2);
      vine.bezierCurveTo(bend * 1.4, -h * 0.47, -bend * 0.88, -h * 0.61, -bend * 0.36, -h);
      paint(vine, null, '#0a2c25', 17);
      paint(vine, null, '#359961', 11);
      paint(vine, null, '#b4ff9d', 4);
      for (const t of [0.34, 0.62, 0.85]) {
        const px = sin(t * PI * 2) * bend * 0.5;
        const py = -t * h;
        poly(
          [px - 4, py + 9, px + 8, py - 15, px + 31, py - 21, px + 18, py + 1],
          '#8cdd61',
          '#164b33',
          2,
        );
        line([px, py + 4, px + 22, py - 14], '#e2ffa2', 1.6);
      }
      end();
    }
  }
  end();
}
function extras(p, b) {
  if (b.caught > 0) trapArt(b.trapX, true, true);
  let pt = grip();
  if (p.action === 'hook') {
    let x = p.x + p.f * 28,
      y = p.y - 76,
      k = clamp(p.at / 0.093);
    let X = mix(x, pt.x, k),
      Y = mix(y, pt.y, k),
      a = Math.atan2(Y - y, X - x);
    line([x, y, X, Y], INK, 6);
    line([x, y, X, Y], '#94fff9', 3);
    save(X, Y, a);
    path('M-36 -16L-13 -13 5 0 -17 14 -34 11 -18 5 -12 0Z', GOLD, INK, 2);
    end();
    halo(X, Y, 35, '#87ffff', 0.57);
  }
  if (p.action === 'draw') {
    save();
    c.setLineDash([5, 11]);
    let mark = bowTarget(p);
    line([p.x, p.y - 80, mark.x, mark.y], '#cdffefad', 2.5);
    end();
    halo(mark.x, mark.y, 42, '#3fffc4', 0.6);
    oval(mark.x, mark.y, 25 - p.level * 4, 25 - p.level * 4, null, WHITE, 2);
  }
  for (let v of session.bolts) {
    let f = v.kind === 'pierce';
    save(v.x, v.y, v.dir);
    arrow(-98, 0, 0, 0.93, true);
    halo(-6, 0, f ? 80 : 36, '#3defff', 0.48);
    poly([17, 0, -25, -6, -228, 0, -23, 5], f ? '#6ffff6b7' : '#eafffd88');
    end();
  }
  if (p.demon || p.ward > 0 || p.static > 0) {
    for (let j = 0; j < 8; j++) {
      let t = (session.time * 1.56 + j * 0.324) % 1,
        x = p.x + cos(session.time * 4 + j * 22) * 46,
        y = p.y - 128 * t;
      line([x, y, x + 6, y - 13, x + 2, y - 10, x + 8, y - 28], p.demon ? '#ff3772' : '#92faff', 2.6);
    }
  }
  if (p.action === 'stunned')
    for (let j = 0; j < 4; j++) {
      let a = session.time * 6 + j * 1.57;
      gem(p.x + 32 * cos(a), p.y - 144 + sin(a) * 7, 6, '#ffe25b');
    }
  if ((p.action === 'charge' && p.level === 3) || p.action === 'judgment') {
    for (let j = 0; j < 13; j++) {
      let u = (session.time * 1.31 + 0.231 * j) % 1,
        d = (1 - u) * 196 * (j % 2 ? -1 : 1);
      save(
        p.x + d,
        p.y - 6 - u * 66 + sin(PI * u) * 14,
        1.74 * sin(session.time + j),
        0.6 + 0.3 * sin(j),
      );
      poly([-12, 0, -1, -4, 8, 0, 2, 4], j % 2 ? '#daff58' : '#f4c369');
      end();
    }
    for (let j = 0; j < 15; j++) {
      let a = session.time * 0.92 + j * 2.4,
        k = (session.time * 1.62 + j * 0.377) % 1,
        l = k * 136;
      save(p.x, p.y - 69, a);
      poly([l, 1, l + 42, 0, l + 1, -2], '#fffbd9');
      end();
    }
  }
}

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
  for (let dir of [-1, 1]) {
    let X = dir > 0 ? 2513 : -375;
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
function showHazards(b) {
  for (let t of b.hazards) {
    if (t.t >= 1.48) continue;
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
        min(t.t, 0.63) * (t.sign > 0 ? 5.5 : 1.68),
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

export { foliageBorder, walls, showHazards, trapArt, extras };
