import {
  along,
  INK,
  WHITE,
  c,
  end,
  grad,
  halo,
  line,
  oval,
  paint,
  path,
  poly,
  save,
} from '../core/canvas.js';
import { clamp, mix, sin } from '../core/math.ts';
import { session, viewport } from '../game/state.js';

// The bevel and the shadow under the lip give each overlapping plate a consistent light source.
import { blaze } from './flames.js';

export function scute(x, y, angle, s, hit, shade = false, heat = 0, nova = 0) {
  save(x, y, angle, s);
  path(
    'M-23 -7L-12 -21 -3 -24Q16 -15 39 -29Q34 -15 24 -7L29 -5 13 5 3 17 -14 11Z',
    hit ? WHITE : shade ? '#15121e' : '#211b27',
    '#100d15',
    2.4,
  );
  path(
    'M-21 -8L-11 -20 -3 -23Q15 -14 37 -27L22 -12 5 -8 -5 -12Z',
    hit ? WHITE : shade ? '#403039' : '#544347',
  );
  path(
    'M-15 7L-6 -6 8 -2 23 -11 18 -5 26 -5 11 3 3 15Z',
    hit ? '#ffdbac' : shade ? '#120e18' : '#100e18',
  );
  path(
    'M-18 -12L-10 -21 -3 -24Q15 -16 38 -28Q16 -13 -4 -20Z M-12 -12L-6 -17 3 -14 -7 -15Z',
    shade ? '#98615d' : '#c59977',
  );
  if (!shade && !hit) {
    path('M-17 -12L-10 -20 -4 -23 4 -21 -5 -21Z M20 -21L36 -27 26 -21Z', '#ffe3ab');
  }
  path('M-13 9L-2 10 7 6 3 15Z M15 -15L28 -21 19 -14Z', '#36112899');
  if (heat > 0 || nova > 0) {
    c.globalAlpha *= clamp(heat + nova);
    path('M-13 9L-2 11 13 4 3 14Z M21 -6L33 -14 27 -7Z', nova > 0.35 ? '#fff8d4' : '#ff531b');
    path('M-5 12L5 10 1 13Z', nova > 0.2 || heat > 0.9 ? '#ffffff' : '#fff28a');
    if (heat > 0.6 || nova > 0.2) {
      // Glowing magma seams between overlapping armor plates — white-hot during Cinder Nova.
      line(
        [-13, 9, -2, 11, 13, 4],
        nova > 0.35 ? '#ffffff' : heat > 0.9 ? '#ffea80' : '#ff7b24',
        nova > 0.35 ? 2.6 : heat > 0.9 ? 2.1 : 1.5,
      );
    }
  }
  end();
}

export function spike(x, y, s, angle, far = false) {
  save(x, y, angle, s);
  path('M-17 6Q-17 -13 -2 -23Q20 -38 22 -62Q31 -29 14 -7L8 6Z', far ? '#18131d' : '#16111f', INK, 2.5);
  path('M-15 0Q-9 -19 3 -24Q18 -36 22 -61Q24 -29 6 -16L-2 -4Z', far ? '#514053' : '#524055');
  path('M-10 -11Q13 -31 19 -46L13 -29 1 -18Z', far ? '#ab5556' : '#ff9164');
  path('M8 -30Q21 -44 22 -62L24 -43 19 -33 19 -40Z', far ? '#cb8060' : '#ffd559');
  path('M-17 4L-10 -9 -1 -12 7 -19 4 -10 16 -19 10 2Z', far ? '#632037' : '#311b29', '#351426', 1.6);
  path('M-14 -4L-5 -12 4 -15 -6 -8Z', '#fcb035');
  if (!far) {
    path('M-6 -18L5 -26 15 -22 22 -24 15 -17 6 -22Z', '#f4a426');
    path('M-4 -18L5 -26 13 -23 6 -24Z', '#fff498');
  }
  end();
}

export function torso(p, hit, heat, nova = 0) {
  const { cx: x, cy: y } = p;
  save(x, y, 0.055 * p.walk, 1, 1 - p.fall * 0.18 + 0.034 * sin(session.time * 2.4));
  for (let i = 0; i < 7; i++)
    spike(-79 + i * 28, -55 - 20 * sin(i * 0.58), 1.16 - i * 0.078, 0.25 + i * 0.08);
  path(
    'M-134 -6Q-128 -65 -68 -78Q-2 -98 74 -57Q114 -45 125 21L84 57Q32 74 9 81Q-62 109 -115 55Z',
    hit ? WHITE : grad(-22, -77, 10, 90, '#9b2939', '#581628', '#592338', '#110f18'),
    INK,
    3.8,
  );
  path(
    'M-115 -21Q-83 -79 -23 -56L-8 -18 -53 34 -97 33Z M60 -35Q103 -39 113 15L59 44 17 37Z',
    '#ff603427',
  );
  path('M-110 11Q-69 42 -31 33L-6 11Q43 31 90 -2L73 52Q12 57 -18 84Q-89 93 -110 11Z', '#1c101b');
  for (let i = 4; i >= 0; i--) {
    save(-64 + i * 29, 53 - 3 * i * i * 0.83, -0.29, 1 - i * 0.054);
    path('M-24 -26L8 -31 31 -13 16 21 -8 29 -26 19 -15 5Z', hit ? WHITE : '#62212c', '#170e1a', 2.3);
    path('M-18 -19L14 -24 27 -13 2 10 -21 14 -9 4Z', '#bc572c');
    path('M-21 17L4 12 21 -2 11 17 -9 24Z', '#633040');
    path('M-20 12L-6 6 9 3 -4 11Z', '#ffc06b');
    end();
  }
  for (let j = 2; j >= 0; j--)
    for (let i = 4; i >= 0; i--) {
      const lift = sin(i * 0.74);
      scute(
        -94 + i * 41 + j * 8,
        -40 - 10 * lift + j * 32 + i * 2,
        0.03 + i * 0.08 - j * 0.07,
        1.21 - j * 0.08,
        hit,
        j === 2,
        heat,
        nova,
      );
    }
  end();
}

export function neck(p, hit, heat, nova = 0) {
  const neck = p.neck;
  // A continuous throat behind the collars prevents daylight between moving joints.
  const top = [],
    lower = [];
  for (const a of neck) {
    top.push(a.x, a.y - a.w * 0.82);
    lower.unshift(a.x, a.y + a.w * 0.93);
  }
  poly([...top, ...lower], hit ? WHITE : '#532033', INK, 3);
  for (let i = 0; i < 6; i++) {
    const a = neck[i];
    const k = a.w / 59;
    save(a.x, a.y, 0.08 * sin(i * 0.78 + session.time * 1.9), k);
    spike(0, -37, 1.42 - i * 0.085, 0.36 + i * 0.037);
    path('M-30 -16L16 -19 27 28 14 48 24 60 -6 56 -28 40Z', hit ? WHITE : '#ad513b', '#301322', 2);
    path('M-25 15L21 16 17 30 -3 44 -25 37Z', '#c26228');
    path('M-22 37L0 41 19 28 13 43 3 49Z', '#ffce51');
    path('M-34 -35L-6 -52 29 -31 36 4 -2 35 -33 22Z', hit ? WHITE : '#430c20');
    scute(-6, 14, 0.18, 1.02, hit, true, heat, nova);
    scute(-9, -11, 0.07, 1.15, hit, false, heat, nova);
    scute(-5, -38, 0.05, 1.08, hit, false, heat, nova);
    save();
    c.globalAlpha *= clamp(heat + nova);
    path('M-29 4L-8 10 16 2 -2 15 -13 14Z M-23 -23L-8 -18 10 -21 -11 -14Z', nova > 0.35 ? '#fff6cc' : '#ff5510');
    path('M-21 8L-7 11 5 8 -7 14Z', nova > 0.2 || heat > 0.9 ? '#ffffff' : '#fff490');
    if (!viewport.lowFX)
      halo(
        -9,
        9,
        nova > 0.35 ? 36 : heat > 0.9 ? 31 : 23,
        nova > 0.35 ? '#fff8cc' : heat > 0.9 ? '#ff8b1c' : '#ff4a0c',
        (nova > 0.35 ? 0.56 : heat > 0.9 ? 0.44 : 0.33) * clamp(heat + nova),
      );
    end();
    end();
  }
}

export function tailLinks(points, scar, hit, heat = 0, nova = 0) {
  for (let i = points.length - 1; i >= 1; i--) {
    const a = points[i - 1],
      b = points[i],
      w = a.w,
      n = b.w;
    along(a, b, (l) => {
      poly(
        [-9, -w * 0.86, l + 7, -n, l + 9, n * 0.84, l * 0.38, w * 0.91, -8, w],
        hit ? WHITE : '#251423',
        INK,
        2.7,
      );
      poly(
        [-7, w * 0.37, l + 8, n * 0.13, l + 8, n * 0.81, l * 0.34, w * 0.9, -7, w],
        hit ? WHITE : '#110e19',
      );
      for (let j = 1; j >= 0; j--) {
        const r = mix(w, n, j * 0.48);
        save(l * j * 0.48, 0, 0, l / 72, r / 45);
        path('M-8 17L31 9 43 22 32 33 -4 42Z', '#5b1928', '#251321', 1.7);
        path('M-5 22L27 14 39 21 21 22 -1 32Z', '#8b3035');
        end();
      }
      spike(l * 0.34, -w * 0.69, 0.35 + w * 0.014, 0.36);
      for (let j = 1; j >= 0; j--) {
        const r = mix(w, n, j * 0.5);
        save(j * l * 0.48, -r * 0.19, 0, l / 70, r / 40);
        path(
          'M-14 -7L-6 -35 16 -37 49 -46 39 -25 51 -21 20 5 3 22 -8 12Z',
          hit ? WHITE : '#211c29',
          INK,
          2.4,
        );
        path('M-10 -17L-5 -34 15 -36 48 -45 27 -26 4 -28Z', hit ? WHITE : '#514148');
        path('M-6 10L16 -10 43 -20 14 7 3 19Z', '#260e1c');
        path('M-6 -31L14 -34 45 -43 23 -33 1 -30Z M-3 -19L8 -25 19 -23 7 -21Z', '#b58a74');
        path('M-2 19L17 3 42 -9 23 11 12 18Z', '#100c16');
        if (heat || nova > 0) {
          save();
          c.globalAlpha *= clamp(heat + nova);
          path('M-4 13L5 16 26 1 5 22Z', nova > 0.35 ? '#fff7cc' : '#ff5314');
          path('M1 16L7 16 15 12 5 19Z', nova > 0.25 ? '#ffffff' : '#ffd05c');
          end();
        }
        end();
      }
      if (n >= 10) {
        save(l, 0, 0, 0.5 + n / 92, 0.32 + n / 65);
        path('M-27 -11L-4 -21 22 -20 10 -11 19 -9 -6 10 -22 19 -13 4Z', hit ? WHITE : '#291b28', INK, 2);
        path('M-23 -11L-5 -20 20 -20 -4 -10 -14 -8Z', hit ? WHITE : '#584049');
        path('M-22 -12L-4 -19 10 -19 -7 -16Z', '#ffd957');
        path('M-12 4L11 -9 -6 7 -19 15Z', '#100e18');
        if (heat > 0) {
          c.globalAlpha *= heat;
          path('M-17 16L-2 8 15 -4 5 10 -5 13Z', '#ff6a1b');
          path('M-5 11L9 4 3 10Z', '#ffdb80');
        }
        end();
      }
      if (scar)
        line(
          [l * 0.14, -w * 0.51, l * 0.39, -w * 0.02, l * 0.32, w * 0.36, l * 0.62, w * 0.62],
          '#ffbc4f',
          2,
        );
      if (n < 10) {
        save(l - 5, 0);
        path(
          'M-31 1L-19 -23 11 -42 10 -26 34 -29 25 -15 75 -4 32 12 39 21 8 16 -10 30 -10 15Z',
          '#1b1222',
          INK,
          3,
        );
        path('M-23 -4L7 -37 5 -17 32 -27 18 -9 70 -4 11 0 -6 23 -5 8Z', '#970b20');
        path('M-20 -6L8 -39 1 -20 -9 -12 6 -14 30 -25 14 -10 -2 -2Z', '#ffcc50');
        path('M-20 -1L5 -8 65 -4 11 2 -6 18Z', '#0f0e19');
        path('M-9 -2L10 -6 65 -4 13 -2 3 4Z', '#ffae47');
        path('M-2 -4L9 -5 41 -4 8 -3Z', WHITE);
        end();
      }
    });
  }
}
export function leg({ shoulder: a, knee: k, ankle: h, foot, far, front }, air, hit, heat, fury = false) {
  function muscle(a, b, w, n) {
    along(a, b, (l) => {
      const p = new Path2D();
      p.moveTo(-w * 0.64, 0);
      p.bezierCurveTo(-w * 0.44, -w * 1.39, l * 0.71, -w * 1.14, l + n * 0.64, -n * 0.48);
      p.quadraticCurveTo(l + n * 0.89, n * 0.69, l * 0.69, n * 0.9);
      p.bezierCurveTo(l * 0.41, w * 1.12, -w * 0.45, w * 1.15, -w * 0.64, 0);
      p.closePath();
      paint(
        p,
        hit ? WHITE : far ? '#251725' : grad(0, -w, 0, w, '#a43844', '#651528', '#2d0e20', '#110f19'),
        INK,
        3,
      );
      if (!hit) {
        save();
        c.clip(p);
        c.scale(l / 100, w / 50);
        path('M-20 -22Q18 -65 78 -29L100 -13 68 -20Q10 -27 -20 6Z', far ? '#72313b' : '#b91d2d');
        path('M-16 16Q27 34 80 -6L98 0Q70 2 64 19Q23 46 -16 36Z', far ? '#17131d' : '#210e1b');
        path('M-4 11Q21 -11 66 -11L36 -6 13 7Z M58 15L89 -6 73 10Z', far ? '#914346' : '#f76a40');
        path('M4 -26Q35 -48 71 -28L44 -31 31 -24Z', far ? '#924344' : '#f94a38');
        end();
      }
    });
  }
  const compression = clamp((a.y + 115) / 60);
  muscle(a, k, (far ? 53 : front ? 62 : 66) * (1 - 0.23 * compression), 38);
  muscle(k, h, (far ? 36 : front ? 46 : 43) * (1 - 0.18 * compression), 24);
  muscle(h, { x: foot.x, y: foot.y - 14 }, front ? 29 : 26, 14);
  if (!far) {
    for (let j = 2; j >= 0; j--) {
      const v = 0.26 + j * 0.24;
      scute(mix(k.x, h.x, v), mix(k.y, h.y, v) - 2, 0.56, 0.93 - j * 0.09, hit, j === 2, heat * 0.7);
    }
    scute(a.x + 12, a.y - 20, 0.18, 1.26, hit, true, heat);
    scute(a.x - 4, a.y - 36, 0.04, 1.31, hit, false, heat);
  }
  if (!far) {
    save(a.x, a.y, front ? -0.19 : 0.19, front ? 1 : 0.94);
    path('M-38 -2Q-17 -29 31 -31L48 -12Q11 -16 -12 11L-29 26Z', '#3a101f', '#351226', 2);
    path('M-37 -3Q-20 -24 31 -29L-3 -15 -26 4Z', '#7f2030');
    path('M-26 -8L-8 -19 11 -22 -8 -16Z', '#f9b739');
    path('M-20 28Q-8 1 25 -5L12 0 -6 16Z M-3 29Q10 7 28 6L21 14Z', '#4b1428');
    path('M-14 19L-8 7 16 -3 -2 8Z M8 21L14 12 23 9Z', '#ff7738');
    if (heat) {
      c.globalAlpha *= heat;
      path('M-30 6L-14 -8 14 -20 -10 -4 -28 13Z', '#ff5815');
      path('M-23 3L-13 -6 5 -14 -8 -6Z', '#ffe480');
      halo(-11, -3, 28, '#ff4810', 0.42);
    }
    end();
  }
  if (heat && (!far || fury))
    blaze(k.x - 12, k.y - 16, far ? 0.4 : 0.59, front ? 1.7 : 5.1, heat, 0.22, fury);
  save(k.x, k.y, -0.32, far ? 0.79 : front ? 1.05 : 1.08);
  path(
    'M-38 2Q-35 -32 -8 -42L24 -44 18 -31 42 -28 28 1 11 22 -11 29Z',
    hit ? WHITE : far ? '#87461e' : '#a84d0a',
    INK,
    3,
  );
  path(
    'M-36 1L-29 -23 -8 -40 22 -43 9 -25 37 -26 5 -9 -15 -12Z',
    grad(-24, -38, 15, -8, far ? '#d78925' : '#fffcb0', '#ffbd21', far ? '#884523' : '#df700d'),
  );
  path('M-29 -18L-9 -40 19 -42 -6 -34Z M-34 -4L-9 -24 -11 -15Z', far ? '#ffdc69' : '#ffffeb');
  path('M-34 5L-9 13 12 3 35 -20 27 1 10 21 -11 26Z', '#17101c');
  path('M-30 3L-9 10 16 -3 -5 16Z', far ? '#f68b17' : '#ffbe1f');
  path('M-5 -5L14 -17 7 -9Z M-19 1L-11 -7 -5 -5Z', '#8f370d');
  if (heat) {
    halo(-13, -19, far ? 32 : 52, '#ff8c00', (far ? 0.3 : 0.56) + 0.22 * heat);
    path('M-31 -6L-7 -35 10 -39 -8 -29Z M-14 10L10 1 -6 12Z', '#fffacf');
    if (fury) halo(-9, -16, 80, '#ff5100', 0.42);
  }
  end();
  save(
    foot.x,
    foot.y - 1,
    foot.roll - 0.48 * air + 0.07 * sin(session.time * 5) * air,
    front ? 1.11 : 1,
    1,
  );
  path(
    'M-39 0L-28 -20 -14 -29 7 -48 30 -38 24 -20 33 -6 22 4Z',
    hit ? WHITE : far ? '#302031' : '#321023',
    INK,
    3,
  );
  for (let j = 2; j >= 0; j--) {
    save(4 + j * 4, -15 - j * 10, -0.09, 1 - j * 0.09);
    path('M-24 -5L-13 -14 12 -15 24 -6 14 3 -5 6 -20 2Z', far ? '#442337' : '#8e3036', INK, 2);
    path('M-23 -5L-14 -13 12 -14 20 -8 3 -10 -9 -6Z', far ? '#97504a' : '#f47d46');
    end();
  }
  for (let i = 0; i < 3; i++) {
    save(-30 + i * 18, -10 + i * 1.2, 0.1 - i * 0.1, 1.1 - i * 0.06);
    path('M-9 -9Q0 -23 13 -14L20 -4 16 6 -3 7Z', far ? '#512639' : '#9e3430', INK, 2);
    path('M-7 -10L3 -16 10 -13 16 -6 3 -10Z', far ? '#99554d' : '#ff9751');
    path('M9 -9Q-13 -16 -29 15Q-11 6 2 8L12 1Z', far ? '#986446' : '#d49650', INK, 2.4);
    path('M-26 12Q-14 -8 4 -9L-3 0 -15 5Z', far ? '#dfad73' : '#fff1bc');
    path('M-19 9L-1 1 9 -6 9 0 1 6Z', far ? '#572c32' : '#935238');
    path('M-23 10Q-15 -2 0 -7L-11 -1Z', far ? '#ffcd87' : WHITE);
    end();
  }
  end();
}
