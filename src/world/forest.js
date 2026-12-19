import { PI, TAU, abs, clamp, cos, floor, max, min, pow, seeded, sin } from '../core/math.ts';
import {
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
  paths,
  poly,
  rect,
  save,
  setTarget,
} from '../core/canvas.js';
import { feedback, session, viewport } from '../game/state.js';
import { sunForest } from './atmosphere.js';

function makeWorld() {
  const r = seeded(19998),
    sunX = 1070;
  // Irregular, overlapping brush clusters build sunlit leaf canopies at three depths.
  function foliage(x, y, w, h, shades, detail = 1) {
    const base = shades[0];
    oval(x, y, w * 0.85, h * 0.64, base);
    for (let i = 0; i < 22 * detail; i++) {
      let q = r(0, TAU),
        a = cos(q) * w * 0.75,
        b = sin(q) * h * 0.62;
      oval(
        x + a,
        y + b,
        w * r(0.13, 0.32),
        h * r(0.16, 0.4),
        shades[b > 0 ? 0 : 1],
        null,
        1,
        r(-0.5, 0.5),
      );
    }
    for (let i = 0; i < 48 * detail; i++) {
      let a = r(-1, 1),
        b = -Math.sqrt(max(0, 1 - a * a)) * 0.62 + r(-0.38, 0.68);
      let px = x + a * w * 0.94,
        py = y + b * h,
        k = r(0.022, 0.105) * w;
      let col = shades[b < -0.66 ? 3 : b < -0.32 ? 2 : 1];
      if (i % 4 === 1) oval(px, py, k * 1.83, k * 0.91, col, null, 1, r(-0.45, 0.45));
      for (let j = 0; j < (detail > 0.7 ? 4 : 2); j++) {
        let u = px + r(-1, 1) * k,
          v = py + r(-0.7, 0.6) * k;
        poly([u, v, u + k * 0.35, v - k * 0.34, u + k * 0.78, v - k * 0.38, u + k * 0.43, v], col);
      }
    }
  }
  function waterfall(x, y, w, h) {
    save(x, y);
    let edge = [];
    for (let i = 0; i < w; i += 2) edge.push(i, r(-4, 5));
    poly(
      [...edge, w * 1.25, h, -w * 0.28, h],
      grad(0, 0, 0, h, '#fffee1', '#b8fafd', '#57dbdc', '#f0fff1'),
    );
    for (let i = 0; i < 35; i++) {
      let x = r(0, w),
        p = r(0, h),
        width = r(0.6, 5);
      poly(
        [x, 0, x + width, 0, x + width * 0.24, p, x + (x - w * 0.5) * 0.44, h],
        r() < 0.5 ? '#129fb539' : '#fffffda6',
      );
    }
    halo(w / 2, h, w * 2, '#c1f9e8', 0.31);
    end();
  }
  function tree(x, y, h, w, col, leaves) {
    let sl = r(-0.11, 0.11);
    save(x, y, -sl);
    poly(
      [
        -w * 1.7,
        0,
        -w * 0.71,
        -h * 0.4,
        -w * 0.7,
        -h * 0.8,
        0,
        -h,
        w * 0.7,
        -h * 0.5,
        w * 0.9,
        -h * 0.22,
        w * 1.9,
        2,
      ],
      col,
    );
    for (let i = 0; i < 6; i++) {
      let a = (i % 2 ? 1 : -1) * r(0.18, 0.35) * h,
        b = r(0.55, 0.88) * h;
      poly(
        [
          -7,
          -b + h * 0.2,
          a * 0.34,
          -b + 0.047 * h,
          a,
          -b - 0.018 * h,
          a * 0.44,
          -b + 0.12 * h,
          3,
          -b + h * 0.25,
        ],
        col,
      );
      foliage(a, -b, h * r(0.17, 0.32), h * 0.11, leaves, 0.48);
    }
    foliage(0, -h, h * 0.37, h * 0.17, leaves, 0.85);
    end();
  }
  const clouds = ['#a6e0ec', '#d8f5ef', '#f6fbdd', '#fffde0'];
  const pale = ['#5da7ad', '#73bdb5', '#9bdbbc', '#c0edcf'];
  const mist = ['#286c78', '#438e87', '#63a781', '#98d379'];
  const mid = ['#0a4843', '#196052', '#338252', '#78b956'];
  const deep = ['#062c2b', '#084036', '#145334', '#2c783e'];
  let sky = layer(1800, 1000, () => {
    rect(0, 0, 1800, 1000, grad(0, 0, 0, 938, '#39aed6', '#74d6e7', '#daf3cf', '#fff6a9', '#66bda1'));
    let g = c.createRadialGradient(sunX, 335, 0, sunX, 335, 604);
    ['#fffed0', '#fffddebc', '#fffcaa00'].forEach((k, i) => g.addColorStop(i * 0.5, k));
    rect(0, 0, 1800, 1000, g);
    for (let i = 0; i < 16; i++) foliage(r(120, 1800), r(100, 368), r(56, 260), r(24, 90), clouds, 0.63);
    for (let i = 0; i < 100; i++) {
      let x = r(100, 1600),
        y = r(34, 394);
      poly([x, y, x + 53, y - 2, x + r(117, 319), y - 2, x + 77, y + 1], '#fffddf44');
    }
    halo(sunX, 305, 234, '#fff0ad', 0.49);
    oval(sunX, 305, 67, 67, '#ffffe4');
  });
  function crag(x, y, w, height, colors, plants, detail) {
    let p = new Path2D();
    p.moveTo(x - w * 0.8, y + height);
    for (let i = 0; i <= 40; i++) {
      let a = i / 40,
        px = x - w * 0.5 + w * a,
        py = y + Math.pow(abs(a - 0.5) * 2, 4) * 42 + r(-13, 12);
      p.lineTo(px, py);
    }
    p.lineTo(x + w * 0.58, y + height * 0.44);
    p.lineTo(x + w * 0.88, y + height);
    p.closePath();
    paint(p, grad(x, y, x + w * 0.35, y + height, ...colors));
    save();
    c.clip(p);
    for (let i = 0; i < 140; i++) {
      let q = r(-w * 0.66, w * 0.66),
        a = x + q,
        b = y + r(-30, height * 0.79),
        v = r(18, height * 0.76),
        u = r(0.02, 0.15) * w;
      poly(
        [a, b, a + u, b - 12, a + u * 0.74, b + v * 0.6, a + u * 0.13, b + v, a - 5, b + v * 0.56],
        i % 3 ? '#0c425922' : '#f5ffd231',
      );
    }
    end();
    for (let i = 0; i < 18; i++) {
      let a = r(-0.43, 0.43) * w,
        h = r(0.11, 0.35) * w;
      if (i % 5 === 0) tree(x + a, y + 7, h, w * 0.015, colors[0], plants);
      foliage(x + a, y + r(-8, 22), r(0.08, 0.19) * w, r(0.05, 0.14) * w, plants, detail);
    }
    for (let j = 0; j < 14; j++) {
      let a = r(-0.49, 0.5) * w,
        dh = r(26, 174),
        u = r(3, 12);
      poly([x + a - u, y + 16, x + a + u, y + 8, x + a, y + dh], plants[j % 2]);
      for (let i = 0; i < 6; i++)
        oval(x + a + r(-6, 6), y + r(14, dh), r(2, 8), r(3, 16), plants[j % 3]);
    }
  }
  let far = layer(1800, 1000, () => {
    for (let i = 0; i < 18; i++) {
      let x = i * 119 - 110,
        y = 288 + 89 * sin(i * 3.8) + 116 * cos(i * 1.28);
      crag(x, clamp(y, 137, 370), r(112, 249), 804, ['#77b4b7', '#a5d7be', '#f4f5cf'], pale, 0.32);
    }
    rect(0, 115, 1800, 885, grad(0, 100, 0, 640, '#ffffe300', '#dbffe8ac', '#fcffd7'));
    for (let [x, y, w] of [
      [160, 193, 287],
      [350, 297, 246],
      [545, 361, 177],
      [721, 245, 163],
      [796, 403, 248],
      [1003, 537, 222],
      [1231, 393, 243],
      [1446, 235, 229],
      [1752, 240, 421],
    ]) {
      crag(x, y, w, 767, ['#468c93', '#589999', '#d1e6b2'], mist, 0.48);
    }
    waterfall(752, 398, 56, 336);
    waterfall(831, 416, 23, 301);
    waterfall(1202, 398, 83, 345);
    rect(0, 235, 1800, 765, grad(0, 235, 0, 763, '#ccfae500', '#cdffdbc5', '#89d3ba'));
  });
  let wood = layer(1800, 1000, () => {
    for (let i = 0; i < 34; i++) {
      let x = i * 57,
        y = 764 - 150 * pow(sin(i * 0.22 - 0.74), 4);
      tree(x, y + 66, r(88, 244), 16, '#286458', mist);
    }
    for (let i = 0; i < 29; i++) {
      let x = i * 67,
        y = 696 + 77 * sin(i * 0.63);
      foliage(x, y, r(89, 167), r(59, 115), mid, 0.66);
    }
    crag(645, 401, 226, 536, ['#204e51', '#34594e', '#538e68'], mid, 0.8);
    crag(1495, 492, 289, 441, ['#164e47', '#315551', '#59986c'], mid, 0.8);
    waterfall(673, 407, 51, 340);
    waterfall(731, 431, 14, 333);
    waterfall(1373, 510, 52, 282);
    for (let i = 0; i < 23; i++) {
      let x = i * 86,
        y = 793 + 41 * sin(i * 1.3);
      foliage(x, y, 127, 63, mid, 0.67);
    }
    rect(0, 435, 1800, 550, grad(0, 435, 0, 845, '#b1ffe400', '#96ecd82e', '#c4f8c6ad'));
    // Arching roots and irregular bark planes frame the valley.
    function oldTree(px, py, scale, side) {
      save(px, py, 0, scale * side, scale);
      const trunk =
        'M-209 14Q-113 -160 -99 -375Q-103 -569 -253 -782L28 -966Q123 -625 99 -478Q112 -425 159 -458Q320 -634 484 -603Q294 -564 205 -394Q78 -272 100 -199Q137 -65 317 -27L238 0 401 53 98 82 9 22 -77 100 -352 96Z';
      path(trunk, grad(-168, -291, 113, -348, '#091f27', '#142f32', '#3e4332', '#4a462e', '#705638'));
      save();
      c.clip(paths.get(trunk));
      for (let i = 0; i < 113; i++) {
        let x = r(-137, 155),
          y = r(-870, 28),
          h = r(31, 335);
        let a = new Path2D();
        a.moveTo(x, y);
        a.bezierCurveTo(x + 46, y + 78, x - 52, y + h * 0.6, x + 1, y + h);
        a.quadraticCurveTo(x - 32, y + h * 0.58, x, y);
        paint(a, i % 4 ? '#0c2d2980' : '#b2ae503f');
      }
      end();
      path(
        'M87 -586Q115 -530 88 -455Q147 -392 260 -546Q205 -448 154 -424L107 -399 97 -265 119 -201 67 -282 76 -374 58 -333 50 -477Z',
        '#449140',
      );
      path('M85 -510Q101 -410 127 -455L111 -374 86 -408 74 -363Z', '#a8be43');
      for (let i = 0; i < 25; i++) {
        let x = r(39, 394),
          y = -388 - x * 0.58 + r(-39, 29);
        foliage(x, y, r(49, 103), r(22, 53), i % 3 ? deep : mid, 0.94);
      }
      for (let i = 0; i < 12; i++) foliage(r(47, 271), r(-82, 31), r(52, 153), r(35, 82), mid, 0.81);
      for (let i = 0; i < 28; i++) {
        let x = r(91, 389),
          y = -388 - x * 0.56,
          len = r(20, 333);
        vine(x, y, len, r(1.3, 5), r, deep);
      }
      end();
    }
    oldTree(266, 774, 1.19, 1);
    oldTree(1793, 757, 1.05, -1);
    for (let j = 0; j < 55; j++) {
      let x = j * 36,
        y = 835 - 177 * pow(abs(x - 948) / 992, 1.7);
      foliage(x, y, r(55, 140), r(55, 128), j % 2 ? mid : deep, 0.59);
    }
  });
  let canopy = layer(1800, 1000, () => {
    path('M-50 375Q124 223 342 156Q447 103 525 -34H-50Z', '#102e27');
    for (let i = 0; i < 40; i++) {
      let x = i * 48,
        y = 40 - 223 * sin(i * 0.086) + 82 * sin(i * 0.18 + 0.65);
      if (i > 17 && i < 28) continue;
      foliage(x, y, r(139, 274), r(75, 169), i % 2 ? deep : mid, 1.32);
      if (i % 2 === 0) vine(x + 8, y + 33, r(122, 409), r(2, 6), r, deep);
    }
    for (let i = 0; i < 4; i++) {
      let a = new Path2D(),
        x = 215 + i * 108;
      a.moveTo(x, -22);
      a.quadraticCurveTo(x + 193, 331 - i * 60, x + 401, -53);
      paint(a, null, '#0d422f', 5 - i);
    }
    for (let i = 0; i < 22; i++) foliage(i * 41, r(-67, 76), r(53, 133), r(61, 110), deep, 0.93);
    for (let j = 0; j < 22; j++) fern(r(-46, 658), r(-83, 8), r(51, 139), PI + r(-0.64, 0.38), true);
  });
  let rays = layer(1800, 1000, () => {
    for (let i = 0; i < 27; i++) {
      let x = r(684, 1711),
        w = r(2, 52);
      poly(
        [x, 0, x + w, 0, x - 484 + w * 2, 933, x - 541, 933],
        grad(0, 0, 0, 932, '#fffde400', '#ffffb92b', '#defcbe00'),
      );
    }
  });
  let ground = layer(2250, 420, () => stoneShelf(2250, 46, 420, 935, 0));
  let ledge = layer(1100, 720, () => stoneShelf(1100, 65, 720, 718, 1));
  let rock = layer(1250, 580, () => stoneShelf(1250, 60, 580, 126, 2));
  const tufts = Array.from({ length: 12 }, (_, i) =>
    layer(
      160,
      92,
      () => {
        save(78, 89);
        drawTuft(i * 34567 + 1, i >= 6);
        end();
      },
      1.5,
    ),
  );
  const ferns = Array.from({ length: 7 }, (_, i) =>
    layer(
      260,
      176,
      () => {
        let q = seeded(i * 251 + 13);
        save(130, 167);
        for (let j = 0; j < 10; j++) fern(0, 0, q(62, 127), q(-1.16, 1.16), i % 2 === 0);
        if (i % 3 !== 2) flowers(0, -20, i % 2 ? 6 : 3, q);
        end();
      },
      1.3,
    ),
  );
  viewport.BG = { sky, far, wood, canopy, rays, ground, ledge, rock, tufts, ferns };
}
function vine(x, y, len, width, r, pal) {
  let prev = [x, y];
  for (let j = 0; j < 17; j++) {
    let u = j / 16,
      pt = [x + sin(u * 6 + x) * 8, y + u * len];
    line([...prev, ...pt], pal[0], width * (1 - u * 0.68));
    prev = pt;
    if (r() < 0.5) continue;
    save(pt[0], pt[1], r(-0.23, 0.23), j % 2 ? 1 : -1, 1);
    path('M0 0Q18 -9 18 18Q4 14 0 0Z', pal[j % 4]);
    end();
  }
}
function fern(x, y, length, angle, dark = false) {
  save(x, y, angle, length / 104);
  let shades = dark
    ? ['#092c26', '#0e4935', '#17623c', '#439248']
    : ['#146342', '#368746', '#65b345', '#b3da48'];
  path('M1 1Q-9 -60 20 -99', null, shades[2], 2);
  for (let i = 0; i < 11; i++) {
    let u = i / 11,
      w = (0.55 + 0.85 * sin(PI * u)) * (1 - u * 0.8);
    for (let d of [-1, 1]) {
      save(u * u * 23 - u * 8, -8 - 81 * u + d * 2, 0.16 + u * 0.32, d * w, w);
      path('M-2 0Q4 -15 24 -21Q16 -2 -2 0Z', shades[(i % 2) + 1]);
      path('M-2 0Q12 -6 24 -21Q11 -4 5 -2Z', shades[3]);
      end();
    }
  }
  end();
}
function flowers(x, y, n, r) {
  for (let i = 0; i < n; i++) {
    let dx = r(-71, 71),
      dy = r(-96, 2);
    line([x, y, x + dx, y + dy], '#8cac35', 2);
    save(x + dx, y + dy, r(-0.6, 0.6), r(0.45, 1.1));
    for (let j = 0; j < 5; j++) {
      c.rotate(TAU / 5);
      oval(0, -7, 4, 7, i % 3 ? '#ff582b' : '#ffdf5b');
      oval(0, -10, 3, 4, i % 3 ? '#ff9064' : WHITE);
    }
    oval(0, 0, 4, 4, '#fff6a2');
    end();
  }
}
function thicket(x, y, size, idx) {
  const k = feedback.wind * clamp(1 - abs(x - feedback.windX) / 1490) * Math.sign(x - feedback.windX);
  save(x, y, 0, size);
  c.transform(1, 0, -0.67 * k + 0.05 * sin(session.time * 1.9 + x), 1 - abs(k) * 0.38, 0, 0);
  c.drawImage(viewport.BG.ferns[idx % 7], -130, -167, 260, 176);
  end();
}

function stoneShelf(width, y, h, seed, edge) {
  let r = seeded(seed),
    p = new Path2D(),
    profile = [];
  for (let x = 0; x <= width + 20; x += r(8, 26)) {
    let d = edge === 1 ? max(0, 210 - x) * 1.98 : edge === 2 ? max(0, x - 1020) * 1.97 : 0;
    let v = y + d * (0.85 + 0.15 * sin(x * 0.08)) + r(-8, 6) + sin(0.037 * x) * 4;
    if (!x) p.moveTo(x, v);
    else p.lineTo(x, v);
    profile.push(x, v);
  }
  p.lineTo(width, h);
  p.lineTo(0, h);
  p.closePath();
  paint(p, grad(0, 0, 0, h, '#485837', '#183937', '#081f21'));
  save();
  c.clip(p);
  for (let row = 0; row < 6; row++) {
    let x = -r(0, 150);
    while (x < width) {
      let u = x + r(55, 230),
        v = y + row * 72 + r(-25, 15),
        k = u - r(13, 50),
        z = v + r(57, 148);
      poly(
        [x - 12, v, x + 27, v - 14, u - 5, v - 6, u + 16, v + 41, k, z, x + 37, z - 12, x - 10, v + 57],
        grad(x, v, u, z, row === 0 ? '#617541' : '#34514a', '#153836', '#0b2627'),
        '#112b27',
        3,
      );
      poly(
        [x, v + 4, x + 40, v - 16, u, v - 8, k, v + 9, x + 31, v + 12],
        row === 0 ? '#819947' : '#65946978',
      );
      poly([x + 37, v + 15, k, v + 11, x + 35, v + 26, x, v + 55], '#0b131d90');
      line([u, v + 4, u - 28, v + 43, u - 26, v + 51, k, z], '#0e1922', 3);
      for (let i = 0; i < 9; i++) {
        let a = r(x, u),
          b = r(v, v + 60);
        poly(
          [a, b, a + r(6, 44), b - 6, a + r(-8, 16), b + r(1, 7)],
          r() < 0.4 ? '#d0fd792d' : '#00051e55',
        );
      }
      x = u;
    }
  }
  rect(0, y + 10, width, h, grad(0, y + 10, 0, y + 240, '#020b1700', '#062c1e77', '#041e1bec'));
  rect(0, 0, width, y + 28, grad(0, y - 13, 0, y + 30, '#63982e', '#b0d63a', '#537331'));
  for (let i = 0; i < 670; i++) {
    let x = r(0, width),
      v = r(y - 14, y + 48),
      w = r(2, 75);
    poly(
      [x, v, x + w, v - 5, x + w * 0.86, v + 2, x - 6, v + r(1, 6)],
      r() < 0.55 ? '#39612195' : '#f8ff8b91',
    );
  }
  for (let i = 0; i < 35; i++) {
    let x = r(0, width);
    line([x, y - 6, x + 37, y + 10, x + 20, y + 17, x + 68, y + 29, x + 79, y + 52], '#28462787', 2);
  }
  end();
  line(profile, '#e1ef78', 2.4);
  for (let i = 0; i < 170; i++) {
    let x = r(0, width);
    if ((edge === 1 && x < 205) || (edge === 2 && x > 1010)) continue;
    let v = r(y - 2, y + 41),
      w = r(1, 18);
    poly(
      [x - w, v, x - w * 0.6, v - w * 0.41, x + w * 0.2, v - w * 0.47, x + w, v + 1, x, v + 3],
      '#2f4322',
    );
    line([x - w, v, x - w * 0.6, v - w * 0.41, x + w * 0.2, v - w * 0.47], '#b4dc45', 1.4);
  }
}

function grass(x, y, size, dark = false) {
  let push = feedback.wind * clamp(1 - abs(x - feedback.windX) / 1200) * Math.sign(x - feedback.windX);
  let sway =
    sin(session.time * 2.3 + x) * 0.12 + sin(session.time * 4 + x * 0.17) * 0.09 + 0.15 + push * 1.4;
  let tuft = viewport.BG.tufts[(abs(floor(x * 13 + y)) % 6) + (dark ? 6 : 0)];
  save(x, y, 0, size);
  c.transform(1, 0, -sway, 1 / (1 + abs(push)), 0, 0);
  c.drawImage(tuft, -78, -89, 160, 92);
  end();
}

function drawTuft(seed, dark) {
  let r = seeded(seed);
  for (let i = 0; i < 27; i++) {
    let a = r(-36, 36),
      h = r(13, 56) * (1 - (0.47 * abs(a)) / 36),
      q = a + r(-8, 13) + a * 0.27,
      b = -h,
      w = r(1, 5);
    let color = dark
      ? ['#051e23', '#083824', '#276324', '#0b2f26'][i % 4]
      : ['#2a7d28', '#65ac30', '#bfe549', '#195d29', '#92cb26'][i % 5];
    poly(
      [a - w, 0, a + (q - a) * 0.34 - w, b * 0.6, q, b, a + (q - a) * 0.44, b * 0.6, a + w * 0.5, 0],
      color,
    );
    if (i % 6 === 1) {
      let dx = (q - a) * 0.3;
      poly(
        [q, b, q + dx * 0.42 - 2, b - 6, q + dx, b - 15, q + dx * 0.54 + 2, b - 8],
        dark ? '#66aa37' : '#fbfb91',
      );
    }
  }
}

function banner(x, y, s, side) {
  let windStrength = feedback.wind * Math.sign(x - feedback.windX) * side;
  save(x, y, side * 0.06, s * side, s);
  rect(-4, -298, 8, 312, '#201922');
  rect(-4, -298, 2, 311, '#d58c48');
  poly([-9, -288, 0, -318, 10, -288, 0, -279], '#34282a', '#f0a14a', 1.8);
  for (let j = 0; j < 5; j++) rect(-6, -269 + j * 4, 12, 2, '#b57541');
  let flag = (t, v) => [
    t * (134 + windStrength * 54),
    -279 +
      v * (91 - 28 * t) +
      sin(t * 7 - session.time * 3) * t * 12 +
      35 * t +
      sin(t * 14 - session.time * 5) * 5 * t -
      66 * windStrength * t,
  ];
  function strip(l, h, color) {
    let a = [];
    for (let i = 0; i <= 25; i++) a.push(...flag(i / 25, l));
    a.push(...flag(0.78, h * 0.55), ...flag(1.05, h * 0.71), ...flag(0.89, h * 0.83));
    for (let i = 25; i >= 0; i--) a.push(...flag(i / 25, h));
    poly(a, color);
  }
  strip(0, 1, grad(0, -280, 114, -160, '#500f19', '#b22b1e', '#db491c', '#601320'));
  strip(0.06, 0.085, '#ffbd64a6');
  strip(0.9, 0.92, '#ffbd64a6');
  save(44, -221, 0, 0.57);
  poly([-29, -36, 0, -11, 29, -36, 21, -6, 0, 28, -19, -6, 0, 9], '#edac65');
  poly([0, -32, 9, -17, 0, 0, -9, -17], '#edac65');
  end();
  end();
}

function bones(x, y, s) {
  save(x, y, -0.08, s);
  for (let i = 0; i < 5; i++) {
    save(i * 11, -1, 0.12 * i, 1 - i * 0.07);
    path('M0 0Q-12 -16 6 -28Q-4 -12 7 1Z', '#b8996d', INK, 1);
    end();
  }
  path('M-27 0L-38 -8 -34 -21 -19 -27 -32 -50 -9 -26 11 -20 19 -9 16 1Z', '#d2ad78', INK, 2);
  path('M-28 -12L-14 -20 -11 -11 -21 -6Z M-3 -12L10 -9 3 -5Z', '#352628');
  end();
}
// The menu reuses a flattened panorama. During a hunt each forest plane scrolls independently.
let titleBackdrop = null,
  stillForest = null;
function background(offset, menu) {
  const h = viewport.H,
    w = viewport.W,
    x = 0;
  function planes() {
    c.drawImage(viewport.BG.sky, x, 0, w, h);
    c.drawImage(viewport.BG.far, x - w * 0.055 - offset * 0.051, 0, w * 1.11, h);
    c.drawImage(viewport.BG.wood, x - w * 0.09 - offset * 0.143, 0, w * 1.18, h);
    c.drawImage(viewport.BG.rays, x, 0, w, h);
    c.drawImage(viewport.BG.canopy, x - w * 0.12 - offset * 0.21, 0, w * 1.24, h);
  }
  if (menu) {
    if (!titleBackdrop || titleBackdrop.w !== viewport.W || titleBackdrop.h !== viewport.H)
      titleBackdrop = {
        w: viewport.W,
        h: viewport.H,
        surface: layer(
          viewport.W,
          viewport.H,
          planes,
          min(1.5, viewport.unit * viewport.dpr, 2450 / max(viewport.W, viewport.H)),
        ),
      };
    c.drawImage(titleBackdrop.surface, 0, 0, viewport.W, viewport.H);
  } else {
    // Cache the panorama while the camera settles, with independent spray and foliage.
    const ratio = min(1.25, viewport.unit * viewport.dpr, 1920 / max(viewport.W, viewport.H));
    if (
      !stillForest ||
      stillForest.w !== viewport.W ||
      stillForest.h !== viewport.H ||
      stillForest.r !== ratio
    )
      stillForest = {
        w: viewport.W,
        h: viewport.H,
        r: ratio,
        t: session.time,
        x: offset,
        surface: layer(viewport.W, viewport.H, planes, ratio),
      };
    const delta = abs(offset - stillForest.x);
    if (
      delta > 3 &&
      abs(viewport.cam.x - (session.player.x + session.boss.x) * 0.5 - 72 * session.boss.f) > 8
    )
      planes();
    else {
      if (delta > 2.6) {
        let old = c;
        setTarget(stillForest.surface.getContext('2d'));
        planes();
        setTarget(old);
        stillForest.x = offset;
      }
      c.drawImage(stillForest.surface, 0, 0, viewport.W, viewport.H);
    }
  }
  // Raindrop streaks and spray give the distant falls a current.
  save(x - w * 0.09 - offset * 0.143, 0, 0, (w * 1.18) / 1800, h / 1000);
  for (let [x, y, a] of [
    [673, 407, 51],
    [731, 431, 14],
    [1373, 510, 52],
  ]) {
    for (let j = 0; j < 19; j++) {
      let u = (session.time * (0.56 + (j % 5) * 0.055) + j * 0.742) % 1,
        px = x + (0.47 + 0.42 * sin(j * 365)) * a;
      c.globalAlpha = sin(PI * u) * 0.68;
      rect(px, y + u * 251, 1 + (j % 3), 8 + (j % 4) * 9, '#e8ffff');
    }
  }
  end();
  sunForest(x, w, h, offset, menu);
  if (feedback.heat > 0.001) {
    save();
    c.globalAlpha = feedback.heat * 0.79;
    rect(0, 0, viewport.W, viewport.H, grad(0, 0, 0, h, '#24132e', '#721640b1', '#fc41389c', '#40172e'));
    end();
  }
  for (let i = 0; i < 10; i++) {
    let u = ((i * 135.3 + session.time * (14 + (i % 4) * 5)) % (w * 1.1)) + x - w * 0.05 - offset * 0.09;
    let v = h * (0.25 + 0.087 * sin(i * 45) + 0.17 * sin(i * 0.6)) + sin(i + session.time) * 6;
    save(u, v, 0.1 * sin(session.time + i), 0.44 + (i % 5) * 0.18);
    let a = sin(session.time * 4 + i) * 9;
    poly([-8, -1, -18, -5 + a, -7, -2, 0, 2, 12, -4, 17, -7 + a, 10, -5, 0, 0], '#204949d9');
    end();
  }
}

export { thicket, background, grass, banner, bones, makeWorld };
