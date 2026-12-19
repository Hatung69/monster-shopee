import { INK, WHITE, c, end, grad, halo, line, oval, paint, path, poly, save } from '../core/canvas.js';
import { PI, TAU, angleMix, clamp, floor, max, min, mix, seeded, sin, smooth } from '../core/math.ts';
import { session, viewport } from '../game/state.js';
import { headScaleMounts, hornMounts, lostHeadScale } from './skeleton.js';

const VIOLET = '#bd75ff';
const LILAC = '#e8c9ff';
const ARC = '#60efff';

function woundArt(g, b) {
  let anchors = {
    head: [g.hx - 32, g.hy - 2],
    body: [g.cx - 15, g.cy + 14],
    wings: [g.wings.at(-1).elbow.x, g.wings.at(-1).elbow.y],
    tail: [g.tail[2].x, g.tail[2].y],
  };
  for (let k in anchors) {
    if (b.stain[k] < 282) continue;
    let active = b.wound[k] > 0;
    save(...anchors[k], 0.24 * sin(g.cx * 0.02), k === 'head' ? 0.71 : 1);
    if (active) halo(0, 0, 55, '#ff3b12', 0.57 + 0.22 * sin(session.time * 9));
    for (let i = -1; i < 2; i++) {
      save(i * 10, i * 4);
      path('M-12 26L-7 5 -6 8 7 -16 13 -20 4 0 3 -4Z', '#421a25', '#471626', 2.1);
      line([-10, 17, 1, -3, 9, -15], active ? '#ffcf71' : '#d35239', 2.2);
      end();
    }
    end();
  }
  if (b.para > 0)
    for (let j = 0; j < 6; j++) {
      let u = session.time * 18 + (j * TAU) / 6;
      save(g.cx, g.cy, u);
      line([0, 61, 27, 102, 19, 113, 56, 149, 33, 145, 61, 177], '#8bfaff', 3);
      end();
    }
}
function flareMane(g, b) {
  let n = g.neck;
  for (let i = 0; i < 5; i++) {
    let z = n[i],
      r = ((i === 4 ? 0.76 : 1) * z.w) / 59;
    save(z.x + 2, z.y - z.w * 0.62, 0.32 + 0.035 * i, r);
    const l = sin(session.time * 3 + i) * 3;
    for (let j = 0; j < 2; j++) {
      save(4 + j * 10, -7 - j * 13, 0.32 * j + 0.07 * sin(session.time * 3.3 - i), 0.89 - 0.24 * j);
      path(
        'M-11 -4Q-11 -26 10 -34L28 -54Q29 -38 19 -31L37 -39Q34 -13 15 -7L11 4Z',
        b.rage ? '#aa4fff' : '#542977',
        INK,
        2.2,
      );
      path('M-9 -6Q-3 -29 11 -33L28 -53 14 -21 4 -18 3 -11Z', b.rage ? LILAC : VIOLET);
      line([-8, -10, 0, -24, 11, -32, 26, -49], LILAC, 1.45);
      path('M6 -2L35 -36 27 -19 15 -10Z', '#36162b');
      end();
    }
    if (b.rage) {
      halo(4, -21, 72, '#a84aff', 0.63);
    }
    end();
  }
}

// Hand-drawn heraldry and weapon icons.
function along(a, b, fn) {
  let dx = b.x - a.x,
    dy = b.y - a.y;
  save(a.x, a.y, Math.atan2(dy, dx));
  fn(Math.hypot(dx, dy));
  end();
}

function rim() {
  return VIOLET;
}

function plating() {
  return '#8a76a8';
}

function bone(a, b, w, n, far = false) {
  along(a, b, (l) => {
    poly(
      [-w * 0.4, 0, 0, -w, l, -n, l + n * 0.45, 0, l, n, 0, w],
      far ? '#202433' : '#29303e',
      INK,
      3.2,
    );
    poly([0, w, l, n, l, -n * 0.24, l * 0.51, n * 0.22, 0, 0], far ? '#151924' : '#131c29');
    poly([-2, -w, l + 3, -n, l * 0.42, -n * 0.46, l * 0.16, -w * 0.27], far ? '#544448' : plating());
    line([0, -w, l * 0.66, -mix(w, n, 0.66), l, -n], far ? '#9360bb' : rim(), 1.8);
  });
}

function wing(z, broken, hit) {
  let { base: a, elbow: e, wrist: w, tips: T, far } = z;
  let g = c.createLinearGradient(w.x, w.y, w.x + (far ? -105 : 145), a.y);
  [
    far ? '#841831' : '#75172a',
    far ? '#ae2a30' : '#e92f1b',
    far ? '#ff7636' : '#aa5bd3',
    far ? '#ac2d31' : '#c32426',
    '#38182a',
  ].forEach((h, i) => g.addColorStop(i / 4, h));
  for (let i = 0; i < T.length; i++) {
    let p = T[i],
      q = T[i + 1] || { x: a.x + 61, y: a.y + 45 },
      v = new Path2D();
    v.moveTo(w.x, w.y);
    v.lineTo(mix(w.x, p.x, 0.56), mix(w.y, p.y, 0.56) - (i === 0 ? 27 : 19));
    v.lineTo(p.x, p.y);
    let mx = (p.x + q.x) / 2 + (far ? 23 : -31),
      my = (p.y + q.y) / 2 - 49;
    if (i === 4) {
      mx = (p.x + q.x) * 0.5;
      my = p.y - 56;
    }
    if (broken) {
      v.lineTo(mix(p.x, w.x, 0.28), mix(p.y, w.y, 0.28));
      v.lineTo(mix(mx, w.x, 0.7), mix(my, w.y, 0.7));
      v.lineTo(mix(mx, q.x, 0.59), mix(my, q.y, 0.59));
      v.lineTo(mix(q.x, w.x, 0.49), mix(q.y, w.y, 0.49));
      v.lineTo(q.x, q.y);
    } else v.quadraticCurveTo(mx, my, q.x, q.y);
    if (i !== 4) v.lineTo(mix(w.x, q.x, 0.56), mix(w.y, q.y, 0.56) - 19);
    v.lineTo(w.x, w.y);
    v.closePath();
    paint(v, hit ? '#ffefc3' : g, INK, 3);
    save();
    c.clip(v);
    // Backlit translucent sail with forked veins and a soft moving sun patch.
    let vein = mix(0.42, 0.67, 0.5 + 0.5 * sin(session.time * 0.88 + i));
    if (!far && !viewport.lowFX) halo(mix(p.x, w.x, vein), mix(p.y, w.y, vein), 134, '#ad4dff', 0.24);
    for (let j = 0; j < (viewport.lowFX ? 2 : 6); j++) {
      let u = (j + 0.7) / 7,
        s = 0.64 + 0.17 * sin(j * 81 + i),
        x = mix(w.x, mix(p.x, q.x, u), s),
        y = mix(w.y, mix(p.y, q.y, u), s);
      let ex = mix(p.x, q.x, u + 0.06),
        ey = mix(p.y, q.y, u + 0.06);
      line([x, y, mix(x, ex, 0.54), mix(y, ey, 0.54) - 5, ex, ey], '#4c16395f', 1.17);
      line([mix(x, ex, 0.54), mix(y, ey, 0.54) - 5, ex + 11, ey - 8], '#ffb32c58', 0.9);
    }
    for (let j = 1; j < (viewport.lowFX ? 4 : 9); j++) {
      let f = j / 9,
        x = mix(p.x, q.x, f),
        y = mix(p.y, q.y, f);
      poly([w.x, w.y, x, y, mix(x, q.x, 0.12), mix(y, q.y, 0.12)], j % 2 ? '#41142237' : '#ffbd501f');
      if (j % 3 === 0)
        line(
          [x, y, mix(x, w.x, 0.27) - 7, mix(y, w.y, 0.27), mix(x, w.x, 0.59), mix(y, w.y, 0.59)],
          '#41192370',
          1.5,
        );
    }
    // Ocelli in the membranes stretch with their two supporting wing fingers.
    if (!broken) {
      let ex = mix(w.x, (p.x + q.x) * 0.5, 0.65),
        ey = mix(w.y, (p.y + q.y) * 0.5, 0.65) - 8;
      let theta = Math.atan2(ey - w.y, ex - w.x);
      let len = Math.hypot(ex - w.x, ey - w.y),
        sw = far ? 0.72 : 1;
      save(ex, ey, theta, sw, sw);
      let k = clamp(len / (far ? 126 : 155), 0.4, 1.33);
      c.scale(k, 1);
      path('M-78 0Q-16 -10 17 -32L4 -19 55 -13 34 -4 67 5 7 11 21 25Q-19 8 -78 0Z', '#63172dbd');
      path('M-48 0Q-12 -8 13 -17L32 -4 20 0 36 6 1 14Z', LILAC);
      path('M-30 0Q-6 -7 6 -10L20 -2 10 9Z', '#301e34');
      path('M-12 0L6 -5 12 -1 2 4Z', VIOLET);
      for (let j = 0; j < 4; j++) oval(-41 - j * 9, -7 + j * 0.75, 2.7, 1.5, VIOLET);
      end();
    }
    if (broken || i === 2) {
      for (let j = 1; j < 4; j++) {
        let x = mix(mx, w.x, j * 0.081),
          y = mix(my, w.y, j * 0.081);
        poly([x - 6, y - 9, x + 9, y - 1, x + 7, y + 10, x - 2, y], broken ? '#271824' : '#69222a99');
      }
    }
    end();
  }
  for (let i = 4; i >= 0; i--) {
    let p = T[i],
      f = far ? -1 : 1;
    let mid = { x: mix(w.x, p.x, 0.56), y: mix(w.y, p.y, 0.56) - (i === 0 ? 27 : 19) };
    bone(w, mid, i === 0 ? 17 : 8, i === 0 ? 12 : 4, far);
    bone(mid, p, i === 0 ? 12 : 5, 1, far);
    if (i === 0) {
      along(w, mid, (l) => {
        poly([0, -11, l, -8, l, 4, 13, 3], far ? '#882231' : '#bd241e');
        line([0, -10, l, -9], rim(), 2.3);
      });
    }
    if (!i) poly([mid.x - 5, mid.y - 7, mid.x + 19 * f, mid.y - 24, mid.x + 10 * f, mid.y - 4], INK);
    if (i === 0)
      for (let j = 0; j < 5; j++) {
        let x = mix(w.x, mid.x, 0.14 + j * 0.16),
          y = mix(w.y, mid.y, 0.14 + j * 0.16);
        poly([x - 9 * f, y - 7, x + 11 * f, y - 24 + j * 2, x + 12 * f, y - 8], '#ab1f27', INK, 2);
      }
  }
  let m = { x: a.x + 65, y: a.y + 48 };
  poly([a.x, a.y, e.x, e.y, w.x, w.y, m.x, m.y], g, INK, 3);
  bone(a, e, 31, 24, far);
  bone(e, w, 24, 16, far);
  along(e, w, (l) => {
    poly([-6, -13, l, -11, l, 3, l * 0.72, 9, l * 0.4, 5, 0, 17], far ? '#84232e' : '#c72b28', INK, 2);
    poly([-4, -11, l, -9, l * 0.67, -6, l * 0.28, 2], VIOLET);
  });
  along(e, w, (l) => {
    for (let j = 0; j < 5; j++) {
      let x = l * (0.09 + j * 0.18),
        v = 21 - j * 1.5;
      poly(
        [x - 9, -v, x + 7, -v - 4, x + 24, -v + 1, x + 8, -v * 0.46, x - 9, -v * 0.1],
        far ? '#692032' : '#ca342a',
        INK,
        1.4,
      );
      line([x - 7, -v, x + 6, -v - 4, x + 21, -v + 1], rim(), 1.25);
      line([x - 1, 3, x + 18, -6, x + 11, 2], far ? '#212535' : '#202437', 1.38);
    }
  });
  save(w.x, w.y, 0, far ? -1 : 1, 1);
  path('M-16 18L-21 -1 -12 -29 13 -50 6 -28 8 -11 35 -29 27 -8 12 8 8 22Z', '#731b27', INK, 3);
  path('M-19 0L-12 -29 13 -50 -5 -22 -5 -5 7 -13 1 1Z', VIOLET);
  path('M-13 -28L13 -50 -1 -34Z M17 -16L35 -29 29 -19Z', LILAC);
  end();
}

// The Cindercrest's folded armor overlaps like pine scales. The bright seam lights up in rage.
function scute(x, y, angle, s, hit, shade = false) {
  save(x, y, angle, s);
  path(
    'M-23 -8L-6 -23Q4 -17 17 -18L39 -29Q34 -7 22 -1L28 6 9 6 4 16 -15 10Z',
    hit ? WHITE : shade ? '#691b2b' : VIOLET,
    '#30141e',
    2,
  );
  path('M-21 -8L-6 -23 13 -18 38 -28 23 -12 3 -10 -7 -14Z', hit ? WHITE : shade ? '#83325e' : '#a55192');
  path('M-15 4L0 -5 20 -9 36 -24 24 -2 15 2 5 2 2 13Z', hit ? '#f0eece' : shade ? '#341828' : '#851627');
  path('M-18 -10L-6 -23 13 -18 3 -18 -7 -19Z M19 -19L38 -28 30 -21Z', LILAC);
  path('M-6 -8L3 -12 10 -8 -1 -6Z', shade ? '#bb4c36' : '#ff8749');
  end();
}
function spike(x, y, s, angle, far = false) {
  save(x, y, angle, s);
  path('M-18 6Q-14 -15 1 -22Q19 -33 20 -63Q35 -35 19 -8L10 7Z', far ? '#3a1c2c' : VIOLET, INK, 2.6);
  path('M-16 4Q-14 -15 1 -22Q19 -33 20 -63Q24 -31 11 -17L5 -9Z', VIOLET);
  path('M-12 -5Q-6 -19 4 -26L15 -43 9 -27 -2 -18Z', rim());
  path('M13 -37L20 -63 25 -45 21 -28 19 -39Z', VIOLET);
  line([14, -36, 20, -59, 21, -42], '#ffe08b', 1.5);
  end();
}
function tailLinks(points, scar, hit) {
  for (let i = points.length - 1; i >= 1; i--) {
    let a = points[i - 1],
      b = points[i],
      w = a.w,
      n = b.w;
    along(a, b, (l) => {
      poly(
        [-6, -w * 0.83, l + 7, -n, l + 10, n * 0.73, l * 0.45, w * 0.75, -9, w],
        hit ? WHITE : '#5b2732',
        INK,
        3,
      );
      poly(
        [-8, w * 0.4, l + 7, n * 0.09, l + 9, n * 0.83, l * 0.3, w * 0.88, -5, w],
        hit ? WHITE : '#301f2e',
      );
      poly(
        [-6, w * 0.52, l * 0.38, w * 0.49, l * 0.63, w * 0.41, l * 0.48, w * 0.79, 0, w * 0.94],
        hit ? WHITE : '#a66445',
        INK,
        1.4,
      );
      spike(l * 0.44, -w * 0.62, 0.34 + w * 0.011, 0.33);
      for (let j = 1; j >= 0; j--) {
        let k = 1 - j * 0.22;
        save(j * l * 0.48, -w * 0.08, 0, l / 80, ((w + n) * k) / 83);
        path(
          'M-13 -25L-4 -46 28 -40 53 -49 39 -25 54 -23 20 1 7 15 -6 6Z',
          hit ? WHITE : '#bf2927',
          '#291522',
          2.2,
        );
        path('M-6 -32L-2 -45 28 -39 52 -47 34 -32 9 -34Z', VIOLET);
        path('M-7 -12L12 -27 27 -20 39 -20 16 2 7 12Z', hit ? WHITE : '#861624');
        line([-2, -45, 27, -40, 50, -47], rim(), 1.7);
        end();
      }
      if (scar)
        line(
          [l * 0.14, -w * 0.51, l * 0.39, -w * 0.02, l * 0.32, w * 0.36, l * 0.62, w * 0.62],
          '#ffbc4f',
          3,
        );
      if (n < 10) {
        save(l - 5, 0);
        path(
          'M-31 1L-19 -23 11 -42 10 -26 34 -29 25 -15 75 -4 32 12 39 21 8 16 -10 30 -10 15Z',
          '#752338',
          INK,
          3,
        );
        path('M-18 -13L9 -39 7 -20 32 -28 18 -8 71 -4 23 3 -9 25 -5 8Z', VIOLET);
        path('M6 -35L-2 -8 17 -13 67 -5 16 -4 -7 17 -2 0 -12 -11Z', rim());
        end();
      }
    });
  }
}
function leg({ shoulder: a, knee: k, ankle: h, foot, far, front }, air, hit) {
  function muscle(a, b, w, n) {
    along(a, b, (l) => {
      let p = new Path2D();
      p.moveTo(-w * 0.54, 0);
      p.bezierCurveTo(-w * 0.32, -w * 1.47, l * 0.75, -w * 0.97, l + n * 0.68, -n * 0.45);
      p.lineTo(l + n * 0.74, n * 0.66);
      p.quadraticCurveTo(l * 0.22, w * 1.33, -w * 0.54, w * 0.52);
      p.closePath();
      paint(
        p,
        hit ? WHITE : far ? '#42212c' : grad(0, -w, 0, w, '#ce3322', '#87313b', '#411e2d', '#201b2b'),
        INK,
        3.5,
      );
      for (let i = 0; i < 3; i++) {
        let f = i / 3;
        poly(
          [l * f, -w * 0.9, l * f + l * 0.39, -w * 0.5, l * f + 4, -w * 0.18],
          far ? '#784037' : '#b8362e',
        );
      }
      if (front && !far && !hit) {
        poly(
          [l * 0.07, -w * 0.35, l * 0.53, -w * 0.7, l * 0.94, -n * 0.42, l * 0.55, -w * 0.29],
          '#e86f594f',
        );
        line([l * 0.14, w * 0.53, l * 0.54, w * 0.27, l * 0.81, n * 0.43], '#43182b', 3.5);
      }
    });
  }
  muscle(a, k, front ? (far ? 49 : 59) : 56, front ? 35 : 36);
  muscle(k, h, front ? (far ? 36 : 44) : 37, front ? 25 : 18);
  muscle(h, foot, front ? 28 : 23, front ? 21 : 18);
  if (!far)
    for (let j = 1; j <= 3; j++) {
      let v = j * 0.226;
      scute(
        mix(k.x, h.x, v),
        mix(k.y, h.y, v) - 4,
        -0.16,
        (front ? 0.91 : 0.78) - j * 0.043,
        hit,
        j === 1,
      );
    }
  if (!far)
    for (let j = 0; j < 3; j++)
      scute(
        mix(a.x, k.x, 0.18 + j * 0.3),
        mix(a.y, k.y, 0.21 + j * 0.32),
        -0.55,
        front ? 1.01 : 0.88,
        hit,
        j === 1,
      );
  save(k.x, k.y, -0.24, front && !far ? 1.19 : 1);
  path(
    'M-34 11L-30 -20 -9 -40 25 -48 18 -28 38 -32 24 -1 14 18 -9 24Z',
    far ? '#421e2a' : hit ? WHITE : '#651c2c',
    INK,
    3,
  );
  path('M-32 3L-30 -18 -10 -38 25 -47 -5 -19 -10 0Z', far ? '#8b4436' : VIOLET);
  path('M-22 -9L-7 -31 13 -38 -3 -25Z', LILAC);
  path('M-29 9L-12 11 11 0 30 -22 14 12 -10 24Z', '#301b2a');
  end();
  save(
    foot.x,
    foot.y,
    -0.48 * air + 0.07 * sin(session.time * 5) * clamp(-foot.y / 45),
    front ? 1.15 : 1,
    1,
  );
  for (let j = 0; j < 3; j++) {
    save(2 + j * 2, -13 - j * 10, -0.15, 1 - j * 0.1);
    path('M-22 0L-20 -13 10 -16 23 -7 17 4 -14 9Z', hit ? WHITE : far ? '#32202c' : '#733136', INK, 2);
    path('M-20 -9L-17 -15 9 -17 22 -7 9 -12Z', far ? '#733234' : '#d65d38');
    end();
  }
  path('M-40 0L-31 -17 -16 -22 10 -24 29 -8 25 4Z', hit ? WHITE : far ? '#241925' : '#552934', INK, 3);
  for (let i = 0; i < 3; i++) {
    save(-27 + i * 17, -9 + i * 1.6, 0.12 - i * 0.14, 1.14 - i * 0.07);
    path(
      'M7 -9Q-18 -12 -25 14Q-9 8 2 7L13 1Z',
      far ? '#855446' : grad(-4, -9, 0, 12, '#714b47', '#d3a969', '#fff4bd'),
      INK,
      2.25,
    );
    path('M-22 11Q-18 -6 3 -9L-9 -2Z', far ? '#b59569' : '#fff3ca');
    end();
  }
  end();
}
function horn() {
  path('M-29 -4Q-3 -28 18 -27Q63 -35 68 -92Q88 -59 65 -26L52 -4 22 13Z', '#361a2b', INK, 3.3);
  path('M-25 -4Q-9 -24 18 -27Q63 -35 68 -92Q77 -39 35 -15L13 -4Z', VIOLET);
  path('M18 -27Q65 -38 68 -92Q70 -51 49 -32L33 -24Z', VIOLET);
  path('M56 -41Q73 -68 68 -92Q79 -66 68 -42L64 -53Z', LILAC);
  path('M4 -23L13 -13 5 0M28 -27L37 -17 29 -5M42 -34L51 -25 45 -12', null, '#4d1621', 2.1);
}

function cheekScale(index, hit, broken) {
  if (broken) {
    const tip = 30 + (index % 2) * 12;
    poly(
      [-17, -1, 5, -21, 21, -13, tip, -20, tip - 5, -9, tip + 3, -5, 21, 1, 9, 8, -4, 18],
      '#682435',
      INK,
      2.5,
    );
    path('M-12 -1L4 -18 12 -10 20 -12 18 -4 6 0 -1 11Z', '#aa527e');
    line([5, -21, 12, -10, 8, -5, 19, 0, 14, 6], '#291225', 2.8);
    line([19, -13, 28, -16, 25, -9], '#df8eab', 2.2);
    return;
  }
  path(
    'M-17 -1L5 -21 33 -18 73 -32 48 -9 26 1 9 8 -4 18Z',
    hit ? WHITE : index % 2 ? '#a71f23' : '#e53620',
    INK,
    2.2,
  );
  path('M-15 -1L4 -20 32 -18 73 -32 31 -11 8 -12Z', VIOLET);
  path('M-8 3L23 -6 69 -29 42 -7 14 4 4 15Z', hit ? WHITE : '#791829');
  path('M7 -16L24 -15 7 -12 2 -5Z M36 -16L71 -30 46 -16Z', LILAC);
}

function drawPartDebris(parts) {
  for (const q of parts) {
    const wingPart = q.kind === 'wing';
    const tailPart = q.kind === 'tail';
    const headScale = q.kind === 'headScale';
    const settle = q.landed ? 1 : q.vy > 0 ? smooth((q.y + 161) / 116) : 0;
    const angle = tailPart ? q.r : angleMix(q.r, wingPart ? 0 : headScale ? 0.15 : 0.95, settle);
    const scale = tailPart ? 1 : wingPart ? mix(1, 0.82, settle) : q.scale;
    const depth = wingPart ? mix(1, 0.24, settle) : scale;
    oval(q.x + (tailPart ? 82 * q.f : 0), 5, wingPart ? 188 : tailPart ? 105 : 30, 8, '#11101d77');
    save(q.x, q.y, angle * q.f, q.f * scale, depth);
    if (tailPart) tailLinks(q.points, true, false);
    else if (wingPart) wing(q.model, false, false);
    else if (headScale) {
      cheekScale(lostHeadScale, false, false);
      path('M-15 1L-4 -13 1 -4 12 -2 7 7 -4 16Z', '#a43e55', INK, 1.8);
    } else {
      horn();
      path('M-27 -4L-5 -15 1 -8 13 -9 9 2 21 11Z', '#914132', INK, 2);
    }
    end();
  }
}

function skull(p, b, hit) {
  let recoil = b.part === 'head' ? clamp(b.blink / 0.118) : 0;
  save(p.hx + 9 * recoil, p.hy - 8 * recoil, p.ang + recoil * 0.08, 1.12);
  let broken = b.broken.head;
  // The mouth opens about a rear hinge. Tongue and fire sit behind both rows of teeth.
  if (p.jaw > 0.12) poly([-92, 1, -17, 0, 13, 8, -22, 22, -68, 8 + 53 * sin(p.jaw)], '#57111d', INK, 2);
  save(-10, 9, -p.jaw);
  path(
    'M6 -9Q-24 -1 -72 -1L-104 -10 -91 9 -67 21 -48 21 -37 32 -19 26 4 34 24 10Z',
    hit ? WHITE : '#782134',
    INK,
    3,
  );
  path('M-99 -6L-69 5 -24 10 -4 -4 -21 21 -51 15 -74 14Z', '#d7955c');
  path('M-92 -3L-58 2 -19 4 -37 9 -65 5Z', '#fff5b9');
  for (let j = 0; j < 7; j++) {
    let x = -93 + j * 10;
    poly([x, 1, x + 1, -(j % 3 ? 8 : 15), x + 8, 2], '#fff2c2', '#391726', 1.1);
  }
  if (broken) {
    path('M-94 1L-79 4 -71 1 -54 5 -43 0 -28 4 -18 1 -30 11 -55 13 -70 9 -90 10Z', '#8a1631');
    line([-87, 4, -71, 6, -62, 10, -47, 5, -37, 8, -24, 4], '#e6526c', 2.6);
  }
  path('M-84 10L-66 17 -38 17 -16 25 -34 27 -30 38 -50 21 -55 29 -69 19Z', '#2c1b28');
  end();
  if (p.jaw > 0.23) {
    save(-18, 8, -p.jaw * 0.72);
    path('M4 0Q-13 -13 -36 -6Q-55 -2 -70 -10Q-60 6 -29 9L-5 7Z', '#c73749', '#511723', 1.5);
    line([-56, -3, -34, -5, -9, 1], '#fe916b', 1.4);
    end();
    if (!broken && (b.move === 'pant' || p.jaw > 0.43)) {
      let i = (session.time * 1.1) % 1;
      let dy = 40 + sin(p.jaw) * 45;
      line([-72, 4, -70, 8 + dy * 0.54, -66, dy - 9], '#fffdd18a', 1.3);
      oval(-64, dy + i * i * 33, 1.8, 3.7, '#ffefc5ad');
    }
  }
  if (p.jaw > 0.23) halo(-38, 17, 44, '#ff4710', 0.71);
  for (const mount of hornMounts) {
    save(mount.x, mount.y, mount.angle, mount.scale);
    if (!broken) horn();
    else {
      path('M-22 3L-8 -17 22 -28 15 -13 29 -16 21 3 10 17Z', '#682434', INK, 4);
      path('M-11 -15L22 -28 15 -13 28 -16 12 -3 3 -13Z', VIOLET);
    }
    end();
  }
  path(
    'M-114 -11Q-98 -24 -79 -22L-67 -39 -52 -42 -46 -51 -14 -54 10 -39 43 -21 51 -5 27 19 16 33 -11 20 -33 8 -60 4 -92 6 -105 14Z',
    hit ? WHITE : grad(0, -51, 0, 18, '#ff5c38', '#ca231e', '#8d1824', '#431c2f'),
    INK,
    3.6,
  );
  for (let j = 0; j < 7; j++) {
    let x = -98 + j * 10;
    poly([x, 3, x + 4, j === 1 || j === 5 ? 23 : 13, x + 10, 3], '#ffecbf', '#321324', 1.1);
  }
  path(
    'M-111 -11L-104 -32 -97 -23 -80 -29 -79 -39 -63 -34 -51 -46 -26 -43 -54 -30 -80 -18 -93 -15 -107 6Z',
    hit ? WHITE : '#fc5c2c',
    '#521321',
    1.5,
  );
  path('M-112 -8L-105 -32 -96 -23 -80 -29 -79 -39 -61 -36 -70 -31 -92 -20 -103 -20Z', VIOLET);
  path('M-113 -9L-105 -4 -91 -7 -79 1 -103 4 -107 16 -114 9Z', '#542533', INK, 1.6);
  path('M-104 -12L-90 -16 -98 -8Z M-66 -22L-26 -35 -8 -26 -28 -11 -48 -11Z', INK);
  path('M-56 -21Q-39 -18 -19 -29L-31 -15 -42 -13Z', '#ff900f');
  path('M-54 -20L-27 -24 -39 -15Z', '#fffb9b');
  let focusX = p.title ? -3 : clamp(((session.player.x - b.x) * b.f - p.hx) * 0.023, -6, 7);
  oval(-37 + focusX, -20, 2.45, 5.2, '#391a16');
  oval(-38 + focusX, -21.5, 1.2, 1.5, WHITE);
  if ((!b.rage && sin(session.time * 1.34) > 0.993) || (b.move === 'dead' && p.fall > 0.66))
    path('M-59 -24L-15 -29 -33 -9 -55 -14Z', '#74172c', INK, 2);
  path(
    'M-70 -25L-50 -46 -35 -53 -15 -50 15 -63 -1 -39 -21 -29 -49 -24 -38 -30Z',
    hit ? WHITE : '#b82120',
    INK,
    2.3,
  );
  path('M-67 -28L-50 -45 -35 -53 -15 -50 14 -62 -12 -41 -33 -44Z', VIOLET);
  path('M-55 -41L-36 -53 -14 -51 12 -60 -13 -47 -35 -49Z', LILAC);
  for (const [j, mount] of headScaleMounts.entries()) {
    save(mount.x, mount.y, mount.angle, mount.scale);
    if (broken && j === lostHeadScale)
      path('M-15 1L4 -18 11 -8 20 -12 17 -1 8 5 -3 12Z', '#5d1e39', INK, 2.8);
    else cheekScale(j, hit, broken);
    end();
  }
  path(
    'M-94 -3L-80 -11 -69 -13 -71 -7 -80 -4Z M-66 -16L-53 -11 -58 -7 -71 -10Z M-49 -8L-24 -11 -28 -4Z',
    '#ec7441',
  );
  if (broken) path('M-5 -39L-14 -30 -5 -25 -11 -14 3 -9', null, LILAC, 2);
  for (let j = 0; j < 4; j++) {
    save(-81 + j * 9, -16 - j * 2, 0.14, 0.58);
    path('M-7 -3L1 -10 9 -9 11 -6 0 0Z', '#fc6037', '#601926', 1);
    line([-6, -4, 1, -9, 7, -9], LILAC, 1.4);
    end();
  }
  path('M-110 -8Q-104 -21 -84 -19L-98 -16 -94 -10 -104 -10Z', VIOLET);
  path('M-105 -8L-99 -12 -94 -11 -101 -6Z', '#291225');
  halo(-36, -21, 19, '#ff540a', 0.57);
  if (b.rage && b.hp > 0 && !broken) {
    halo(-37, -20, 54, '#a34aff', 0.7 + 0.17 * p.roar);
    path('M-60 -20Q-37 -23 -8 -33L-25 -16 -39 -12 -49 -15Z', VIOLET);
    path('M-55 -20L-23 -28 -38 -16 -46 -16Z', LILAC);
    oval(-36 + focusX * 0.4, -20, 1.5, 4.2, '#38131a', null, 1, 0.3);
    line([-52, -15, -43, -6, -54, -3, -65, -8], VIOLET, 2);
    if (!viewport.lowFX) {
      const drift = sin(session.time * 6.3) * 8;
      poly([-32, -19, 19, -38 + drift, 57, -39 + drift, 14, -29, -29, -16], '#b66cff80');
    }
  }
  if (broken) {
    path('M-56 -20L-43 -26 -31 -22 -19 -26 -28 -14 -43 -11 -51 -14Z', '#4f142c', INK, 2);
    line([-49, -24, -40, -16, -44, -8, -41, 3, -48, 20], '#850c31', 8);
    line([-48, -23, -42, -16, -46, -8, -43, 2, -48, 17], '#f04460', 3.3);
    const jawDrop = 26 + 31 * sin(p.jaw);
    path('M-96 4L-83 5 -72 3 -64 7 -49 5 -39 8 -56 13 -69 11 -73 18 -78 11 -89 14Z', '#a72b48');
    for (let i = 0; i < (viewport.lowFX ? 4 : 6); i++) {
      const t = (session.time * (1.3 + 0.19 * i) + i * 0.385) % 1;
      const x = i === 0 ? -48 : -98 + (i % 4) * 13;
      const y = (i === 0 ? 19 : 13) + (jawDrop + i * 4) * t * t;
      oval(x - t * 4, y, 2.2 - t, 3 + t * 3, i % 2 ? '#b12043' : '#eb4c67');
    }
  }
  end();
}

function lightning(p, rage, front) {
  const wing = p.wings.at(-1);
  const tail = p.tail.at(-1);
  const anchors = front
    ? [
        [p.neck[3], wing.elbow],
        [wing.wrist, wing.tips[2]],
        [p.tail[1], tail],
      ]
    : [
        [p.wings[0].tips[0], p.wings[0].elbow],
        [wing.wrist, wing.tips[0]],
        [wing.base, tail],
      ];
  save();
  if (!front && (rage || !viewport.lowFX))
    halo(p.cx, p.cy - 16, rage ? 286 : 218, ARC, rage ? 0.35 : 0.19);
  const time = session.time;
  for (const [i, [a, b]] of anchors.entries()) {
    const phase = time * (rage ? 3.6 : 2.65) + i * 0.39 + (front ? 0.31 : 0);
    const cycle = phase - floor(phase);
    if (cycle >= 0.69 || (viewport.lowFX && i === 2)) continue;
    const noise = seeded(floor(phase) * 93 + i * 181 + (front ? 251 : 0));
    const alpha = sin((cycle / 0.69) * PI) * (rage ? 1 : 0.79);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const span = max(1, Math.hypot(dx, dy));
    const pts = [a.x, a.y];
    const deflection = min(59, span * 0.29);
    for (let j = 1; j < 7; j++) {
      const u = (j + noise(-0.35, 0.35)) / 7;
      const jag = noise(-deflection, deflection) * sin(u * PI);
      pts.push(mix(a.x, b.x, u) + (dy / span) * jag, min(-8, mix(a.y, b.y, u) - (dx / span) * jag));
    }
    pts.push(b.x, b.y);
    c.globalAlpha = alpha;
    line(pts, '#16475d', 12);
    line(pts, ARC, rage ? 8 : 6);
    line(pts, '#e2fdff', rage ? 3.4 : 2.4);
    if (!viewport.lowFX) {
      const fork = [
        pts[6],
        pts[7],
        pts[8] - dy * 0.21,
        min(-8, pts[9] + dx * 0.13),
        pts[10] - dy * 0.4,
        min(-8, pts[11] + dx * 0.27),
      ];
      line(fork, ARC, 4);
      line(fork, '#e2fdff', 1.45);
    }
  }
  end();
}

function monster(p, b) {
  let { cx: x, cy: y, walk, fall, air } = p,
    hit = (key) => b.blink > 0 && b.part === key;
  if (b.move !== 'dead') lightning(p, b.rage, false);
  wing(p.wings[0], b.broken.wings, hit('wings'));
  leg(p.legs.farHind, air, hit('body'));
  leg(p.legs.farFore, air, hit('body'));
  tailLinks(p.tail, b.partHP.tail < 0.55, hit('tail'));
  if (b.broken.tail) {
    let tip = p.tail[3];
    oval(tip.x, tip.y, 11, 23, '#98281c', INK, 2);
    oval(tip.x, tip.y, 5, 14, LILAC);
  }
  save(x, y, 0.06 * walk, 1, 1 + 0.051 * sin(session.time * 2.4));
  path(
    'M-116 -8Q-82 -97 24 -75L95 -43 123 22 68 49Q-42 99 -103 38Z',
    hit('body') ? WHITE : grad(0, -70, 0, 69, '#c7281e', '#7b202b', '#1e2030'),
    INK,
    4,
  );
  for (let i = 0; i < 8; i++)
    spike(-86 + i * 26, -42 - 22 * sin(i * 0.5), 1.38 - i * 0.086, 0.29 + i * 0.07);
  for (let j = 2; j >= 0; j--)
    for (let i = 5; i >= 0; i--)
      scute(-91 + i * 29, -27 + sin(i * 0.63) * -12 + j * 28 + 0.7 * i, 0.2, 0.99, hit('body'), j === 2);
  end();
  leg(p.legs.nearHind, air, hit('body'));
  let N = p.neck;
  for (let i = 0; i < 6; i++) {
    let a = N[i],
      q = N[i + 1],
      w = a.w;
    along(a, q, (l) => {
      poly([0, -w * 0.9, l, -q.w, l, q.w, 0, w], hit('body') ? WHITE : '#671d2d', INK, 2);
      poly([-1, -w, l + 5, -q.w, l + 6, -q.w * 0.41, -1, -w * 0.32], hit('body') ? WHITE : '#ba7bc6');
    });
    spike(a.x - 12, a.y - w * 0.72, 1.23 - i * 0.079, 0.43 + 0.035 * i);
    let k = w / 59;
    save(a.x, a.y, 0.15 * sin(i * 0.78 + session.time * 1.9), k);
    path('M-28 14L16 16 25 27 17 49 23 61 -6 55 -26 38Z', hit('body') ? WHITE : '#c47a49', INK, 1.9);
    path('M-24 32L10 32 18 46 6 43 -9 45Z', '#c899ee');
    path('M-30 -43L0 -54 33 -35 32 19 -1 33 -33 25Z', hit('body') ? WHITE : '#9c2028');
    scute(-11, 12, 0.28, 1.07, hit('body'), true);
    scute(-5, -7, 0.11, 1.11, hit('body'));
    scute(-12, -36, 0.08, 1.19, hit('body'));
    path('M-19 -9L-8 -4 14 -8 -1 0Z', b.rage ? LILAC : VIOLET);
    end();
  }
  flareMane(p, b);
  leg(p.legs.nearFore, air, hit('body'));
  if (p.wings[1]) wing(p.wings[1], false, hit('wings'));
  else {
    save(x + 21, y - 42, -0.32);
    path('M-25 14L-34 -4 -19 -30 -9 -20 5 -35 10 -22 31 -26 24 -3 13 15Z', '#571d2c', INK, 3);
    path('M-20 -24L-9 -16 4 -28 12 -16 26 -20 19 -7 7 -10 -2 2 -12 -4Z', '#ff8651');
    end();
  }
  for (let j = 0; j < 3; j++) scute(x + 27 - j * 21, y - 57 + j * 24, -0.42, 1.1, hit('wings'), j === 2);
  if (!p.title && b.hp > 0) {
    save(x - 28, y + 10);
    const pulse = (b.rage ? 0.82 : 0.51) + 0.11 * sin(session.time * 5) + 0.07 * p.roar;
    c.globalAlpha = pulse;
    halo(0, 0, 126, '#963cff', b.rage ? 0.7 : 0.37);
    path(
      'M-80 -29L-55 -14 -37 -18 -17 6 -1 -2 18 18 45 7 73 20 M-17 6L-27 25 -12 45 M18 18L19 36 9 53',
      null,
      '#43154e',
      11,
    );
    path(
      'M-80 -29L-55 -14 -37 -18 -17 6 -1 -2 18 18 45 7 73 20 M-17 6L-27 25 -12 45 M18 18L19 36 9 53',
      null,
      VIOLET,
      4,
    );
    path('M-55 -14L-37 -18 -17 6 -1 -2 18 18 45 7 M-17 6L-27 25', null, LILAC, 1.5);
    end();
  }
  skull(p, b, hit('head'));
  if (!p.title) woundArt(p, b);
  if (b.move !== 'dead') lightning(p, b.rage, true);
}

export { along, drawPartDebris, monster };
