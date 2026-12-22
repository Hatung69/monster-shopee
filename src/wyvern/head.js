import { INK, WHITE, c, end, grad, halo, line, oval, paint, path, poly, save } from '../core/canvas.js';
import { clamp, sin } from '../core/math.ts';
import { session } from '../game/state.js';
import { bloom } from './flames.js';
import { noseMount, headScaleMounts, hornMounts, lostHeadScale } from './skeleton.js';

export function horn() {
  path('M-27 -4Q-11 -30 14 -31Q61 -36 71 -99Q84 -67 70 -38Q62 -17 37 -8L24 6 2 13Z', '#17121d', INK, 3);
  path('M-21 -8Q-10 -23 14 -29Q58 -32 70 -92Q68 -42 40 -29L8 -16 -2 2Z', '#66505c');
  path('M-16 -11L-2 -22 17 -26Q49 -29 62 -62L47 -34 24 -23 14 -23 -3 -17Z', '#d89635');
  path('M62 -68L71 -98Q80 -68 68 -43L68 -60 60 -46 54 -44Z', '#ffcb43');
  path('M65 -68L71 -95 72 -76 69 -80Z', '#ffefaa');
  path('M-19 -1L-1 -11 18 -15 34 -25 45 -25 63 -44 54 -25 36 -16 21 -4 -1 6Z', '#2d2133');
  path(
    'M-5 -22Q7 -15 2 4M14 -28Q27 -20 20 0M33 -32Q45 -26 42 -13M49 -44L57 -40 57 -30',
    null,
    '#251426',
    2.6,
  );
  path('M-3 -23L6 -18 6 -12 M17 -28L25 -22 25 -17 M34 -33L43 -29 45 -24', null, '#ffca86', 1.5);
  path(
    'M14 -29L21 -31 29 -20 23 -3 17 2 23 -18Z',
    grad(18, -28, 25, -4, '#ffb10d', '#fff495', '#be6011', '#ffbd31'),
    '#301624',
    1.2,
  );
  path('M5 0L17 -9 13 -4 30 -14 20 -4Z', '#ff6927');
}

export function cheekScale(index, hit, broken) {
  if (broken) {
    const tip = 30 + (index % 2) * 12;
    poly(
      [-17, -1, 5, -21, 21, -13, tip, -20, tip - 5, -9, tip + 3, -5, 21, 1, 9, 8, -4, 18],
      '#682435',
      INK,
      2.5,
    );
    path('M-12 -1L4 -18 12 -10 20 -12 18 -4 6 0 -1 11Z', '#ae4441');
    line([5, -21, 12, -10, 8, -5, 19, 0, 14, 6], '#291225', 2.8);
    line([19, -13, 28, -16, 25, -9], '#df8e78', 2.2);
    return;
  }
  path(
    'M-17 -1L4 -21Q31 -12 72 -34Q52 -9 31 -3L15 1 -4 18Z',
    hit ? WHITE : index % 2 ? '#241724' : '#211c27',
    INK,
    2.5,
  );
  path('M-15 -2L4 -19Q33 -14 68 -31L33 -13 9 -11Z', hit ? WHITE : '#554348');
  path('M-7 3L12 -7 34 -9 53 -19 36 -6 13 0 -3 15Z', '#20111e');
  path('M-7 -10L4 -19 26 -17 5 -15Z M34 -17L68 -31 45 -17Z', '#c1997d');
  path('M-8 3L10 -8 4 -2Z M17 -10L32 -12 25 -9Z', '#af6a52');
}

// Local origin is the fracture line on the bridge of the snout.
export function noseHorn(heat = 0, fury = false) {
  if (heat) {
    const spread = fury ? 1.24 : 1;
    bloom(-13, -34, 79 * spread, 116 * spread, -0.27, 0.52 + heat * 0.27, true);
    bloom(-17, -45, 36, 87, -0.17, 0.47 + heat * 0.19, true);
  }
  path(
    'M-15 3 Q-29 -24 -24 -51 L-19 -79 Q-14 -45 20 -8 L8 -4 2 -10 -3 -3Z',
    grad(-25, -24, 12, -36, '#bf6713', '#ffed83', '#ffbc2c', '#a7490b'),
    INK,
    3,
  );
  path(
    'M-14 0 Q-26 -29 -19 -70 L-12 -29 -3 -4Z',
    grad(-19, -68, -10, 0, '#fffde1', '#fff4a1', '#ffd151'),
  );
  path('M-19 -68 Q-15 -44 17 -9 L8 -6 -10 -27Z', '#ffdf44');
  path('M-12 -26 L3 -12 -3 -5Z M-19 -18 L-8 -9 -16 -10Z', '#bd580d');
  path('M-21 -43 L-19 -69 -16 -40 -17 -21Z', WHITE);
  if (heat) {
    const y = -48 + 7 * sin(session.time * 2.7);
    bloom(-19, y, 15, 48, -0.1, 0.64 + heat * 0.16, true);
    bloom(-19, y, fury ? 37 : 23, 4, 0.17, 0.45 + 0.12 * sin(session.time * 4), true);
  }
}

function fang(x, y, size, inverted = false) {
  save(x, y, 0, size, inverted ? -size : size);
  path('M-5 -2L6 -2Q6 9 1 17Q-1 7 -5 -2Z', '#ddaa76', '#301323', 1.35);
  path('M-4 0L2 1 1 13Z', '#fff6c4');
  path('M-3 -1L4 -1 3 2 -3 1Z', '#ae6244');
  end();
}

// Frontal key pose bridges the two profile views during a planted turn.
export function frontFace(p, b, hit, heat) {
  const broken = b.broken.head;
  for (const side of [-1, 1]) {
    save(0, 0, 0, side, 1);
    if (!broken) {
      save(31, -33, 0.03, 0.71, 0.9);
      horn();
      end();
    }
    for (let i = 0; i < 3; i++) {
      save(46, -22 + i * 15, 0.15 * i, 0.8);
      cheekScale(i, hit, broken);
      end();
    }
    end();
  }
  path(
    'M-67 -22L-48 -53 0 -71 48 -53 67 -22 46 21 29 43 0 52 -29 43 -46 21Z',
    hit ? WHITE : '#201927',
    INK,
    4,
  );
  path('M-39 5L0 1 39 5 29 34 0 43 -29 34Z', '#861c22', INK, 3);
  for (let i = -3; i <= 3; i++) fang(10 * i, 12 - 2 * Math.abs(i), Math.abs(i) === 3 ? 1.16 : 0.68);
  for (const side of [-1, 1]) {
    save(0, 0, 0, side, 1);
    path('M1 -60L57 -54 83 -69 56 -28 17 -16Z', '#4b3941', INK, 3);
    path('M8 -49L48 -42 76 -62 50 -35Z', '#c6885a');
    path('M13 -22L58 -34 38 -9 22 -10Z', '#ff6613', INK, 3);
    path('M17 -21L52 -29 34 -13 23 -14Z', '#fff790');
    path('M32 -24L38 -26 34 -14Z', INK);
    bloom(33, -20, 36, 23, 0, heat, true);
    path('M34 -2L61 -20 47 10 32 24Z', '#541725', INK, 2);
    end();
  }
  path('M0 -39L17 -17 39 -4 33 12 0 18 -33 12 -39 -4 -17 -17Z', '#47333a', INK, 3);
  path('M-31 -1L-16 3 -19 8 -27 5Z M31 -1L16 3 19 8 27 5Z', INK);
  save(-97 * (1 - p.front), -21, 0.236 * p.front);
  if (!broken) noseHorn(heat, b.rage);
  else path('M-17 4L-11 -11 0 -5 12 -15 17 6Z', '#a45136', INK, 3);
  end();
}

export function face(p, b, hit, heat) {
  const broken = b.broken.head;
  const live = b.move !== 'dead';
  const jaw = p.jaw;
  // Anchor the corners to the same hinge as the lower jaw.
  if (jaw > 0.08) {
    const tx = -10 - 63 * Math.cos(jaw),
      ty = 9 + 63 * sin(jaw);
    const throat = new Path2D();
    throat.moveTo(-83, -2);
    throat.lineTo(-12, -5);
    throat.quadraticCurveTo(21, 12, -16, 25);
    throat.lineTo(tx, ty);
    throat.quadraticCurveTo(-33, 14 + 10 * jaw, -83, -2);
    throat.closePath();
    paint(throat, grad(-74, 0, -14, 24, '#300e20', '#731125', '#ef4116'), INK, 2);
    save(-10, 9, -jaw * 0.78);
    path('M0 1Q-18 -9 -37 -3Q-56 3 -70 -5Q-50 10 -23 9L0 11Z', '#d33943', '#6f1931', 1.7);
    path('M-59 0Q-47 4 -30 -2L-19 0 -38 3Z', '#ff8e68');
    if (live) {
      halo(-26, 0, 38, '#ff4505', heat * 0.72);
      if (jaw > 0.34) {
        save(-26, -6, 0.14, 1.22, clamp((jaw - 0.34) * 2.2));
        c.globalAlpha *= heat;
        path('M16 -20L1 -10 -14 -17 -9 -6 -36 -4 -23 1 -42 5 -19 9 -27 14 1 12 13 16Z', '#ff5610');
        path('M10 -11L-2 -4 -16 -9 -11 -2 -27 3 -7 4 -14 9 8 6Z', '#ffcd28');
        path('M6 -6L-15 2 4 3Z', '#fff4a1');
        end();
      }
    }
    end();
  }
  save(-10, 9, -jaw);
  path(
    'M6 -9Q-24 -1 -72 -1L-103 -9 -95 8 -74 19 -52 20 -36 30 -19 26 4 34 24 10Z',
    hit ? WHITE : '#560c20',
    INK,
    3,
  );
  path('M-98 -5L-64 4 -18 3 3 -2 -20 18 -48 12 -76 13Z', '#e4753f');
  path('M-91 4L-73 10 -49 10 -28 14 -43 18 -73 16Z', '#ffbd74');
  path('M-87 13L-67 19 -44 16 -23 24 -36 27 -32 34 -52 21 -58 28 -69 20Z', '#371726', INK, 1.5);
  path('M-99 -5L-83 2 -88 6Z M-59 6L-40 7 -49 10Z', '#ffe0a0');
  for (let j = 0; j < 7; j++) fang(-88 + j * 10, 1, j === 1 ? 0.85 : 0.49 + (j % 3) * 0.06, true);
  if (broken) path('M-94 1L-79 4 -71 1 -54 5 -43 0 -28 4 -18 1 -30 11 -55 13 -70 9 -90 10Z', '#8a1631');
  end();

  for (let j = hornMounts.length - 1; j >= 0; j--) {
    const m = hornMounts[j];
    save(m.x, m.y, m.angle, m.scale);
    if (!broken) horn();
    else {
      path('M-22 3L-8 -17 22 -28 15 -13 29 -16 21 3 10 17Z', '#410f1e', INK, 3);
      path('M-11 -15L22 -28 15 -13 28 -16 12 -3 3 -13Z', '#d67958');
    }
    end();
  }
  path(
    'M-115 -11L-102 -24 -79 -24 -67 -39 -51 -43 -44 -52 -14 -54 10 -39 43 -21 51 -5 27 19 16 33 -11 20 -33 8 -60 4 -92 6 -105 14 -114 6Z',
    hit ? WHITE : grad(-34, -53, -24, 19, '#645259', '#30242c', '#15111b', '#391629'),
    INK,
    3.2,
  );
  path('M-107 3Q-70 -6 -32 2L-18 11 -41 7 -74 7 -101 9Z', '#441124');
  for (let j = 0; j < 7; j++)
    fang(-96 + j * 10.6, 4, j === 1 ? 1.27 : j === 5 ? 1.03 : 0.61 + (j % 3) * 0.08);
  path(
    'M-114 -10L-104 -33 -96 -23 -84 -29 -80 -41 -62 -35 -50 -46 -26 -43 -54 -30 -80 -18 -96 -15 -106 6Z',
    hit ? WHITE : '#42343c',
    '#3d1421',
    2,
  );
  path('M-111 -10L-104 -30 -97 -21 -82 -27 -79 -38 -64 -34 -78 -33 -87 -21 -104 -17Z', '#c29c7e');
  path(
    'M-114 -9L-102 -15 -88 -11 -73 -16 -65 -8 -48 -3 -22 -9 -15 7 -39 3 -62 0 -96 4 -106 14 -114 5Z',
    '#241923',
    INK,
    1.7,
  );
  path('M-112 -7L-98 -16 -87 -12 -73 -16 -62 -7 -45 -3 -25 -7 -36 0 -76 -4 -103 1Z', '#5d4849');
  path(
    'M-112 -6L-104 -15 -92 -14 -105 -10Z M-89 -11L-73 -15 -63 -8 -76 -11Z M-61 -6L-49 -4 -58 -3Z',
    '#ffb95c',
  );
  path('M-107 -5Q-105 -15 -94 -10L-99 -5Z M-113 1L-103 2 -106 10Z', '#241325');
  path('M-104 -6L-96 -10 -99 -6Z', '#ff8b29');
  save(noseMount.x, noseMount.y);
  path('M-17 6L-16 -6 -7 -4 2 -12 8 -6 19 -9 27 0 3 6Z', '#9e4918', INK, 2.3);
  path('M-16 -5L-7 -4 2 -11 8 -6 18 -8 5 0 -10 1Z', broken ? '#ffc960' : '#ffdf69');
  if (!broken) noseHorn(heat, b.rage);
  else path('M-12 -2L-2 -5 1 -8 6 -4 13 -5 3 -1 4 4Z', '#52232a');
  end();
  path('M-72 -24L-50 -39 -23 -45 5 -29 -15 -7 -35 -4 -55 -11Z', '#521426');
  path('M-64 -22L-35 -33 -9 -32 -23 -14 -43 -9 -55 -15Z', '#180f1e');
  if (live) {
    halo(-36, -20, 34, '#ff4500', 0.32 + heat * 0.43);
    halo(-70, 6, 24, '#ff6610', heat * 0.34);
  }
  if ((!b.rage && sin(session.time * 1.34) > 0.996) || !live) {
    path('M-58 -21L-19 -29 -31 -16 -44 -13Z', '#85212c', INK, 2);
  } else {
    path('M-58 -21Q-39 -21 -18 -31L-28 -16 -42 -12Z', '#ff6812');
    path('M-53 -20L-24 -26 -31 -17 -42 -14Z', '#ffed60');
    const gaze = p.title ? 0 : clamp(((session.player.x - b.x) * b.f - p.hx) * 0.018, -4, 4);
    save(-37 + gaze, -20, -0.12);
    path('M0 -5Q4 -2 0 6Q-4 0 0 -5Z', '#210d1c');
    oval(-2, -1.5, 1.55, 1.3, WHITE);
    end();
    path('M-49 -13L-40 -10 -27 -14 -39 -7Z', '#ff933a');
  }
  path(
    'M-73 -23L-55 -44 -38 -55 -17 -51 18 -68 4 -45 -21 -29 -49 -23 -42 -30Z',
    hit ? WHITE : '#211b26',
    INK,
    2.6,
  );
  path('M-69 -26L-54 -43 -37 -53 -16 -48 15 -65 -8 -42 -32 -42Z', hit ? WHITE : '#504049');
  path('M-59 -37L-37 -54 -16 -50 14 -64 -12 -45 -36 -50Z', '#cda582');
  path('M-47 -31L-33 -39 -14 -39 7 -53 -21 -30 -51 -24Z', '#1b0e19');
  path('M-55 -30L-34 -38 -25 -37 -40 -34Z M-38 -26L-16 -35 -20 -30Z', '#ff8229');
  path(
    'M-82 -25L-69 -37 -59 -37 -64 -30 -75 -25Z M-25 -5L-10 -16 -7 -9 -17 0Z',
    '#f46531',
    '#722028',
    1.2,
  );
  for (const [j, m] of headScaleMounts.entries()) {
    save(m.x, m.y, m.angle, m.scale);
    if (broken && j === lostHeadScale)
      path('M-15 1L4 -18 11 -8 20 -12 17 -1 8 5 -3 12Z', '#5d1e39', INK, 2.8);
    else cheekScale(j, hit, broken);
    end();
  }
  if (b.rage && !broken && live) {
    const overdrive = !!b.finalRush;
    halo(-36, -21, overdrive ? 54 : 41, overdrive ? '#ff9e18' : '#ff5104', (overdrive ? 0.44 : 0.31) + 0.09 * sin(session.time * 6));
    const flicker = sin(session.time * (overdrive ? 17 : 13));
    save(-28, -24, -0.28 + 0.04 * flicker, (overdrive ? 1.36 : 1) + 0.12 * flicker, overdrive ? 1.18 : 1);
    path(
      'M-7 2 Q12 -10 34 -6 L27 -3 Q53 -1 74 -15 Q48 5 16 1 L22 4Z',
      overdrive
        ? grad(0, 0, 76, 0, '#ffffff', '#ffea70', '#ff6409', '#ff280013')
        : grad(0, 0, 72, 0, '#ffff9a', '#ffb709', '#ff4104', '#ff280013'),
    );
    path('M-3 0 Q13 -5 32 -3 L11 0Z', overdrive ? '#ffffff' : '#fffddb');
    end();
    path('M-31 -26L-7 -37 -13 -31Z', overdrive ? '#ffffff' : '#fff285');
  }
  if (!broken) {
    save();
    c.globalAlpha *= heat;
    path(
      'M-12 -22L-5 -32 11 -32 -4 -27Z M-13 -7L-4 -15 12 -16 -2 -11Z M-11 5L2 -3 15 -3 0 1Z',
      '#ff8318',
    );
    path('M-9 -22L-4 -29 5 -30Z M-9 -8L-3 -13 5 -14Z', '#ffe15e');
    end();
  }
}
