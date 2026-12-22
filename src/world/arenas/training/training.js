import { returnGate } from '../../../content/training.ts';
import { seeded } from '../../../core/math.ts';
import { liveGrassCluster, liveWildflower } from '../../village/land.js';
import { c, grad, save, end, oval, rect, poly, path, line, halo, layer } from '../../../core/canvas.js';
import { viewport, session } from '../../../game/state.js';
import { villageReturnGate } from '../../village.js';
import { sprite, paintCliffTerrain, paintRoadTerrain, groundShadow } from '../../village/art.js';
import { drawDummy } from '../../../bosses/dummy-art.js';

const ink = '#43271e';
let yard, woods;

function dusk() {
  const random = seeded(452);
  rect(0, 0, 2200, 810, grad(0, 0, 0, 690, '#3e3d6b', '#986071', '#ec945e', '#ffd69a', '#485942'));
  for (let i = 0; i < 12; i++) {
    const w = random(210, 520);
    save();
    c.globalAlpha = 0.2;
    sprite('cloud', random(-60, 2180), random(-50, 235), w, w * 0.44);
    end();
  }
  halo(780, 250, 340, '#ff9f3c', 0.58);
  halo(780, 250, 140, '#ffd985', 0.52);
  oval(780, 250, 40, 40, '#fff5be');
  // Soft distant foothill silhouettes keep the left village-gate horizon open and airy.
  path(
    'M-40 810V590Q260 515 580 568Q940 622 1320 520Q1720 420 2240 520V810Z',
    grad(0, 440, 0, 810, '#6a597088', '#3c4d49b8', '#223836d6'),
  );
  path(
    'M-40 810V655Q320 605 700 652Q1080 695 1480 605Q1860 528 2240 615V810Z',
    grad(0, 540, 0, 810, '#4658489c', '#264137c8', '#152d2ee0'),
  );
  // Sparse, varied-scale distant treeline kept mostly toward the mid-right, leaving the gate side open.
  const farGrove = /** @type {const} */ ([
    [680, 'fir', 235],
    [820, 'oak', 210],
    [1040, 'fir', 270],
    [1170, 'cherry', 225],
    [1310, 'oak', 310],
    [1470, 'fir', 255],
    [1620, 'oak', 340],
    [1760, 'cherry', 245],
    [1920, 'fir', 320],
    [2060, 'oak', 360],
  ]);
  for (const [x, kind, h] of farGrove) {
    save();
    c.globalAlpha = 0.72;
    sprite(kind, x - h * 0.55, 792 - h, h * 1.1, h);
    end();
  }
  rect(0, 0, 2200, 810, grad(0, 220, 0, 810, '#33224200', '#c97e5a38', '#122e339e'));
  for (let i = 0; i < 6; i++) {
    const x = 760 + i * 98;
    poly(
      [x, 145, x + 20, 145, x - 310, 808, x - 395, 808],
      grad(0, 145, 0, 808, '#fff2ae00', '#ffd88b22', '#ffda850c'),
    );
  }
  // Frame only the far-right edge with a dark canopy; leave the village gate side completely clear.
  save(2210, 0, 0, -1, 1);
  sprite('oak', -440, -280, 960, 980);
  end();
  rect(0, 0, 2200, 810, grad(0, 0, 0, 810, '#051f294d', '#22383a00', '#122e338c'));
}
function fence(x, endX, random) {
  for (; x < endX; x += 104) {
    const y = -52;
    groundShadow(x, y, 29, 7);
    for (const v of [-33, -69]) {
      save(x, y + v, random(-0.024, 0.024));
      path(
        'M0 -6Q46 -9 105 -6L105 8L38 6L0 8Z',
        grad(0, -7, 0, 8, '#e6b56b', '#926039', '#57342a'),
        ink,
        2,
      );
      line([5, -3, 31, -2, 51, -4, 94, -4], '#ffe79d88', 1.5);
      line([22, 2, 54, 0, 76, 2], '#5d351f', 1);
      oval(68, -1, 7, 2, null, '#563224', 1);
      end();
    }
    save(x, y, random(-0.045, 0.045));
    path(
      'M-10 1L-12 -89L-5 -96L8 -94L11 -86L9 1Z',
      grad(-11, 0, 11, 0, '#56291e', '#db9956', '#905537', '#4e3427'),
      ink,
      2.5,
    );
    for (const h of [-69, -33]) {
      for (let j = -1; j < 2; j++) line([-12, h + j * 4, 12, h + 4 + j * 4], '#c79659', 3);
      oval(0, h, 3, 3, '#6a5a4a', ink, 1.5);
    }
    line([-4, -87, -3, -74, -6, -53, -5, -12], '#512915aa', 1.3);
    end();
    liveGrassCluster(x, y + 5, 1.6, x, 0, true);
  }
}
function timber(x, y, u, v, w) {
  for (const [size, col] of [
    [w + 5, ink],
    [w, '#754129'],
    [w * 0.68, '#aa6b39'],
    [w * 0.27, '#e9ae62'],
  ]) {
    line([x, y, u, v], col, size);
  }
}
function target(x, y, r) {
  for (let i = 5; i > 0; i--)
    oval(x, y, (i * r) / 5, (i * r) / 5, i % 2 ? '#be4026' : '#ffeab8', i === 5 ? ink : null, 1.5);
}
function scenery() {
  save(450, 580);
  c.lineCap = 'round';
  rect(-450, -95, 3500, 650, '#68832c');
  paintRoadTerrain(-450, 3050, -107, 198);
  const cliff = layer(3500, 440, () => {
    paintCliffTerrain(0, 3500, 0, 440);
    c.globalCompositeOperation = 'destination-in';
    rect(0, 0, 3500, 440, grad(0, 0, 0, 25, '#fff0', '#fff'));
  });
  c.drawImage(cliff, -450, 53);
  const random = seeded(347);
  for (let i = 0; i < 640; i++) {
    const x = random(-450, 3050),
      y = 78 + 5 * Math.sin(x * 0.018) + random(-6, 7);
    liveGrassCluster(x, y, random(0.4, 1.15), i, 0, i % 3 === 0);
    if (i % 14 === 0) liveWildflower(x, y, 0.9, i % 28 ? '#ffbc3c' : '#ffedda', i, 0);
  }
  // Layered clusters of large and small trees with open breathing room; no trees behind the village gate.
  for (const [x, kind, h, yOff] of /** @type {const} */ ([
    // Cluster 1: behind supply tent / Timbermaw left
    [835, 'fir', 285, -62],
    [935, 'oak', 455, -52],
    [1045, 'cherry', 295, -42],
    // Cluster 2: behind Timbermaw tail / archery targets
    [1560, 'cherry', 440, -54],
    [1685, 'oak', 305, -44],
    [1460, 'cherry', 215, -40],
    // Cluster 3: right-end grove framing the far side of the yard
    [2340, 'fir', 370, -60],
    [2450, 'oak', 490, -52],
    [2245, 'cherry', 265, -42],
    [2760, 'oak', 410, -48],
    [2635, 'cherry', 235, -40],
  ])) {
    groundShadow(x, yOff + 6, h * 0.24, 10, 0.36);
    sprite(kind, x - h * 0.56, yOff - h, h * 1.12, h);
  }
  fence(-365, 154, random);
  fence(367, 2980, random);
  groundShadow(270, -23, 174, 28);
  save(returnGate.x, returnGate.y, 0, returnGate.scale);
  save(-1730, -507);
  villageReturnGate();
  end();
  end();
  groundShadow(605, -33, 229, 25);
  for (const x of [467, 731, 517]) timber(x, -42, x, -257, 10);
  path(
    'M414 -192L506 -275Q624 -246 738 -261L791 -196L766 -180L483 -179Z',
    grad(0, -265, 0, -180, '#fff8db', '#d3a663', '#fff1bf'),
    ink,
    3,
  );
  path('M414 -192L506 -275L484 -181Z', '#c39050', ink, 2);
  path(
    'M484 -193Q626 -179 791 -196L784 -164Q750 -153 721 -166Q683 -151 648 -163Q599 -149 572 -163Q514 -153 484 -166Z',
    grad(0, -194, 0, -156, '#976037', '#d5a467', '#ffe0a1'),
    ink,
    3,
  );
  for (const x of [504, 575, 648, 720, 782]) {
    const top = 506 + (x - 504) * 0.82;
    const y = -274 + 16 * Math.sin((x - 504) * 0.008);
    line([top, y, x, -190], '#83461f54', 3);
    line([top + 2, y, x + 3, -190], '#fff2bc91', 2);
  }
  line([494, -187, 567, -183, 651, -182, 719, -184, 782, -189], '#63332095', 2);
  line([478, -246, 387, -40], ink, 4);
  line([478, -246, 387, -40], '#d69d59', 2);
  line([503, -162, 503, -142], ink, 3);
  path('M492 -140L503 -148L514 -140L512 -119L503 -114L494 -119Z', '#693317', ink, 2);
  rect(496, -137, 14, 16, '#ffe48d');
  line([503, -137, 503, -121], ink, 2);
  halo(503, -129, 44, '#ffac30', 0.66);
  sprite('supplies', 477, -163, 155, 127);
  sprite('logs', 401, -112, 90, 78);
  for (const y of [-72, -131]) timber(645, y, 816, y, 9);
  for (const x of [657, 801]) timber(x, -39, x, -152, 11);
  for (let i = 0; i < 3; i++)
    sprite(['rackSword', 'rackCleaver', 'rackKnife'][i], 664 + i * 44, -162, 37, 112);
  for (const x of [1610, 1717, 1824]) {
    groundShadow(x, -29, 65, 13);
    for (const s of [-1, 1]) timber(x + s * 37, -32, x + s * 21, -108, 9);
    save(x, -99, 0.09);
    for (let i = -2; i <= 2; i++) {
      const a = i * 18;
      poly(
        [a - 9, -49, a + 9, -49, a + 9, 49, a - 9, 49],
        grad(a - 9, 0, a + 9, 0, '#f3c287', '#bc7a41', '#854826'),
        ink,
        1.7,
      );
    }
    target(0, 0, 36);
    end();
  }
  end();
}
function backdrop(sx, sy, z) {
  const { W, H, lowFX } = viewport,
    t = session.time;
  const h = sy + 95 * z,
    w = Math.max(W * 1.14, h * 2.5);
  c.drawImage(woods, (W - w) * 0.5 + (910 - viewport.cam.x) * z * 0.16, 0, w, h);
  rect(0, h, W, H, '#483722');
  save(sx, sy, 0, z);
  c.drawImage(yard, -450, -580, 3500, 1120);
  rect(
    -450,
    -570,
    3500,
    1040,
    grad(0, -570, 0, 320, '#08263300', '#341c292c', '#7f3e232b', '#172732a1'),
  );
  halo(658, -352, 331, '#ff9a4d', 0.18);
  for (let i = 0; i < (lowFX ? 21 : 48); i++) {
    const x = ((i * 461 + t * 12) % 2480) - 85,
      y = -90 - ((i * 197 + t * 17) % 480);
    const a = 0.45 + 0.38 * Math.sin(i * 2 + t * 2);
    halo(x, y, 8, '#ffbd46', a * 0.57);
    oval(x, y, 1.35, 1.35, '#fff6ac');
  }
  for (let i = 0; i < (lowFX ? 10 : 24); i++) {
    const u = (t * (0.045 + (i % 5) * 0.008) + i * 0.273) % 1;
    const x = 2480 - ((i * 317 + t * (28 + (i % 4) * 9)) % 2760) + Math.sin(t * 1.4 + i) * 28;
    const y = -520 + u * 540 + Math.sin(t * 2.1 + i * 2) * 12;
    save(x, y, t * 1.6 + i, 0.72 + (i % 3) * 0.22, 0.35 + 0.65 * Math.cos(t * 2.6 + i));
    c.globalAlpha = 0.72 * Math.sin(Math.PI * u);
    path('M-6 0Q-1 -5 6 -1Q4 5 -6 0Z', i % 3 ? '#ffb8c6' : '#ffe2e8');
    end();
  }
  for (const x of [1450, 1825]) {
    timber(x, -61, x, -308, 7);
    timber(x - 40, -297, x + 40, -297, 7);
    save(x, -295, Math.sin(t * 2 + x) * 0.038);
    path(
      'M-33 0H33V135L0 106L-33 135Z',
      grad(-34, 0, 34, 0, '#98202a', '#e24c32', '#8d1d1d'),
      '#ffc65e',
      3,
    );
    path('M0 18L22 50L0 85L-22 50Z M0 32L-12 50L0 70L12 50Z', '#ffe497');
    end();
  }
  end();
}
export const trainingView = {
  build() {
    woods ??= layer(2200, 810, dusk);
    yard ??= layer(3500, 1120, scenery, 1.3);
  },
  backdrop,
  dummy: drawDummy,
  foreground() {},
  overlay() {},
};
