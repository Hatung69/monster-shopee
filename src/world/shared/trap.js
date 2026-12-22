import { c, end, grad, halo, layer, oval, path, save } from '../../core/canvas.js';
import { clamp, sin, smooth } from '../../core/math.ts';
import { session, viewport } from '../../game/state.js';

const ink = '#26151a';

function leaves(x, y, angle, size) {
  save(x, y, angle, size);
  halo(6, -8, 24, '#83ff35', 0.31);
  path('M0 1Q3 -15 23 -12Q18 2 0 1M0 1Q-7 -8 -4 -19Q9 -12 0 1', '#5aaa31', '#142e24', 2);
  path('M0 1Q4 -12 22 -12L12 -8Z M0 0L-4 -18Q5 -11 0 0', '#d1f95d');
  path('M-4 6Q2 -3 14 -8', null, '#ccdc79', 1.4);
  end();
}

// Light the cached foliage in place, with different phases along each root.
function leafLight(x, y) {
  const glow = 0.56 + 0.32 * sin(session.time * 3.8 + x * 0.37 + y);
  halo(x, y, 28, '#8aff21', glow);
  if (!viewport.lowFX) halo(x + 3, y - 3, 10, '#e4ff71', glow);
}

// Twisted hemp with a dark silhouette and short diagonal fibres.
function rope(curve) {
  save();
  c.lineCap = 'round';
  path(curve, null, ink, 8);
  path(curve, null, '#aa6737', 5);
  c.setLineDash([2, 4]);
  path(curve, null, '#fcd98b', 3.7);
  end();
}

function binding(x, y, angle) {
  save(x, y, angle);
  for (let i = 0; i < 3; i++) {
    save(i * 5, 0);
    path('M-3 -10Q0 -11 3 -7L1 9Q-3 12 -5 8Z', '#b97237', ink, 1.6);
    path('M-3 -8L1 -7 -2 4Z', '#ffe7a1');
    end();
  }
  rope('M-6 5Q3 1 13 -6');
  end();
}

// Local coordinates run from the anchor at the ground to the far side of the ribs.
function root() {
  const bark = grad(0, 0, 0, -160, '#482326', '#8d4829', '#a35e35', '#5f3428');
  path(
    'M-157 6Q-137 -5 -142 -32Q-140 -52 -157 -69Q-136 -62 -129 -40Q-126 -70 -101 -78Q-116 -65 -116 -46Q-88 -63 -38 -60L-48 -73L-23 -62C26 -67 45 -113 85 -121Q108 -126 119 -144Q117 -127 108 -122Q141 -122 137 -148Q152 -118 110 -109Q82 -105 71 -94L91 -96Q63 -83 52 -67C24 -39 -1 -41 -45 -41Q-97 -42 -111 -18L-84 -10Q-119 -13 -123 5Z',
    bark,
    ink,
    3.3,
  );
  path(
    'M-151 3Q-127 -8 -134 -40Q-128 -32 -129 -25Q-107 -55 -63 -51C22 -42 27 -85 66 -106Q36 -83 28 -67Q62 -101 101 -110Q74 -103 59 -81C11 -24 -54 -61 -98 -37Q-128 -23 -130 2Z',
    '#462225',
  );
  path(
    'M-128 -29Q-122 -58 -73 -58C-5 -50 12 -73 52 -102Q12 -68 -5 -62Q-25 -53 -69 -54Q-105 -53 -128 -29M45 -86Q78 -118 104 -119L81 -111Z M-140 -48L-135 -24 -139 -30Z',
    '#dd9650',
  );
  path(
    'M-111 -38Q-78 -58 -36 -49M-15 -48Q12 -52 30 -68M-115 -45L-108 -49M70 -103L87 -110',
    null,
    '#e9a962',
    1.7,
  );
  path(
    'M-94 -55Q-74 -70 -89 -86Q-111 -94 -98 -111Q-101 -97 -84 -91Q-62 -76 -83 -55M-60 -44Q-42 -22 -17 -37Q-40 -14 -68 -43',
    '#985531',
    ink,
    2,
  );
  leaves(-88, -87, -0.7, 0.85);
  leaves(92, -117, -0.13, 0.77);
  leaves(-116, -47, -1.8, 0.95);
  leaves(-88, -86, -2.12, 0.77);
  leaves(90, -116, -1.12, 0.91);
  leaves(37, -73, -0.54, 0.69);
  leaves(-34, -58, 0.12, 0.82);
  binding(-102, -44, -0.44);
}

function ground() {
  oval(0, 3, 163, 21, '#141417ad');
  rope('M-137 -5C-125 -37 133 -37 140 -4C143 23 -131 25 -137 -5Z');
  rope('M-126 -2Q-34 -22 104 10M-103 9Q30 -20 132 -5');
  for (const side of [-1, 1]) {
    save(0, 0, 0, side, 1);
    path(
      'M-172 7Q-141 0 -157 -33L-141 -25Q-148 -46 -133 -57Q-141 -30 -121 -19L-111 -36Q-113 -6 -70 1Q-101 11 -132 2Z',
      '#75402a',
      ink,
      3,
    );
    path('M-151 -25L-136 -13 -136 -32Q-125 -8 -94 0L-120 -3 -144 1Z', '#c57a3f');
    path(
      'M-168 -3Q-135 5 -116 -15Q-94 -43 -70 -24Q-92 -32 -107 -12Q-131 15 -168 -3Z',
      '#9a532e',
      ink,
      2.5,
    );
    binding(-136, -9, -0.19);
    leaves(-134, -33, 0.15, 1.15);
    leaves(-101, -22, -0.32, 0.9);
    leaves(-132, -34, -1.32, 1.12);
    leaves(-111, -14, -1.64, 0.81);
    leaves(-78, -7, 0.06, 0.95);
    leaves(-61, -9, -0.85, 0.7);
    leaves(-151, -14, -0.77, 0.74);
    leaves(-154, -8, -1.85, 0.77);
    end();
  }
  rope('M-126 3Q-95 26 -16 16Q43 6 119 7');
  binding(-7, 15, 0);
}

function wrap() {
  path(
    'M-144 3Q-122 -49 -68 -38C9 -20 83 -41 87 -116L94 -98Q115 -124 104 -150Q131 -117 94 -78Q106 -76 129 -96Q118 -72 86 -67C61 -17 0 -14 -62 -28Q-97 -38 -117 0Z',
    '#79381e',
    ink,
    3,
  );
  path(
    'M-135 -4Q-116 -45 -67 -36C11 -19 69 -41 86 -91Q61 -12 -70 -33Q-105 -38 -135 -4M92 -86Q117 -115 110 -136Q123 -112 92 -86',
    '#e7a156',
  );
  path(
    'M-119 -9Q-104 -34 -73 -30Q-108 -36 -119 -9M34 -30Q67 -43 81 -68L80 -60Q60 -35 34 -30',
    '#422028',
  );
  leaves(98, -79, -0.87, 0.88);
  leaves(-104, -31, -0.35, 0.94);
  leaves(55, -40, 0.34, 0.77);
  leaves(99, -77, 0.22, 0.79);
  leaves(-104, -32, -1.15, 0.66);
}

function shockBase(x) {
  save(x, 2);
  const pulse = 0.58 + 0.36 * sin(session.time * 11);
  oval(0, 3, 142, 18, '#131624b0');
  path('M-108 -10L-42 -22H42L108 -10L78 14H-78Z', '#3b4a54', ink, 3);
  path('M-86 -7L-34 -16H34L86 -7L62 9H-62Z', '#1b2630', '#ffd859', 2);
  for (const sx of [-72, 0, 72]) {
    halo(sx, -6, 28, '#ffe64d', pulse * 0.75);
    oval(sx, -6, 9, 5, '#fff6a6', ink, 1.8);
  }
  path('M-72 -6L-30 -16L0 -4L34 -15L72 -6', null, '#fff8a8', 3);
  if (!viewport.lowFX) path('M-56 3L-16 -10L18 2L56 -9', null, '#ffd23f', 2);
  end();
}

function shockArcs(x, foreground) {
  const b = session.boss;
  const release = smooth(b.caught / 0.2);
  const t = session.time * 18;
  const anchor = x + (b.x - x) * 0.52;
  save(anchor, 0);
  c.globalAlpha *= release;
  const count = viewport.lowFX ? 2 : foreground ? 4 : 3;
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const h = 88 + (i * 34) + 18 * sin(t + i * 2.1);
    const sx = side * (62 + i * 16);
    const midX = side * (24 + 28 * sin(t * 1.3 + i * 3));
    const topX = side * (10 + 36 * sin(t * 0.9 + i * 5));
    const bolt = `M${sx} -4L${midX} ${-h * 0.52}L${topX} ${-h}`;
    halo(topX, -h, 24, '#ffe142', 0.45);
    path(bolt, null, '#ffae1a', 6.5);
    path(bolt, null, '#fff9c4', 2.8);
  }
  end();
}

let base, coil, lower;
export function trapArt(x, up, foreground = false) {
  const kind = up ? session.boss.trapKind : session.snare?.kind;
  if (kind === 'shock') {
    if (!foreground) shockBase(x);
    if (up) shockArcs(x, foreground);
    return;
  }
  if (!foreground) {
    base ??= layer(
      360,
      114,
      () => {
        save(180, 80);
        ground();
        end();
      },
      2,
    );
    save(x, 2);
    c.drawImage(base, -180, -80, 360, 114);
    for (const side of [-1, 1]) {
      leafLight(side * 134, -44);
      leafLight(side * 99, -31);
      leafLight(side * 64, -17);
    }
    end();
  }
  if (!up) return;
  const b = session.boss;
  const elapsed = (b.trapSpan || b.d) - b.caught;
  const release = smooth(b.caught / 0.2);
  const height = clamp(-(session.rig.cy + b.y) / 80, 0.86, 1.55);
  coil ??= layer(
    340,
    190,
    () => {
      save(175, 170);
      root();
      end();
    },
    2,
  );
  const anchor = x + (b.x - x) * 0.58;
  for (const side of [-1, 1]) {
    const rise = smooth((elapsed - (side > 0 ? 0.066 : 0)) / 0.28);
    if (!rise) continue;
    const direction = side * b.f;
    const stretch = (side > 0 ? 1.12 : 0.8) * (foreground ? 1 : 1.26);
    const pull = sin(elapsed * 5 + side) * 0.025 + 0.11 * sin(rise * Math.PI);
    save(anchor, 1, 0, direction, stretch * height * rise * (1 + pull) * release);
    c.globalAlpha *= release * rise;
    // Keep the foot planted as the upper coils reach a displaced target.
    c.transform(1, 0, ((anchor - b.x) * direction) / 123, 1, 0, 0);
    c.drawImage(coil, -175, -170, 340, 190);
    if (foreground) {
      leafLight(-88, -100);
      leafLight(99, -127);
      leafLight(-28, -65);
    }
    end();
  }
  if (foreground) {
    lower ??= layer(
      340,
      190,
      () => {
        save(175, 170);
        wrap();
        end();
      },
      2,
    );
    const rise = smooth((elapsed - 0.11) / 0.32);
    save(anchor, 2, 0, b.f, height * rise * release);
    c.globalAlpha *= rise * release;
    c.drawImage(lower, -175, -170, 340, 190);
    leafLight(107, -88);
    leafLight(-97, -41);
    leafLight(66, -44);
    end();
  }
}
