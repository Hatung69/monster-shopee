import { c, save, end, grad, rect, layer } from '../core/canvas.js';
import { seeded } from '../core/math.ts';
import { groundShadow, landscapeTile } from './village/art.js';
import { drawFernFrond, liveGrassCluster, liveWildflower, railFence } from './village/land.js';

const { sin, cos } = Math;

// Keep irregular soft edges in the cached texture, outside the live animation pass.
function featherMask(shape, feather) {
  const mask = new Path2D(shape);
  c.fillStyle = c.strokeStyle = '#fff';
  c.lineJoin = 'round';
  for (let i = 6; i > 0; i--) {
    c.globalAlpha = (7 - i) * 0.046;
    c.lineWidth = (feather * i) / 3;
    c.stroke(mask);
  }
  c.globalAlpha = 1;
  c.fill(mask);
}

function blendTile(shape, feather, name, x, y, w, h) {
  featherMask(shape, feather);
  c.globalCompositeOperation = 'source-in';
  landscapeTile(name, x, y, w, h);
  c.globalCompositeOperation = 'source-over';
}

function wildPatch(x, y, size, seed) {
  const rand = seeded(seed + 735);
  groundShadow(x, y, 29 * size, 6 * size, 0.31);
  for (let i = 0; i < 5; i++) {
    const dx = rand(-15, 15) * size;
    liveGrassCluster(x + dx, y + rand(-4, 3) * size, rand(0.42, 0.92) * size, seed + i, 0, false);
  }
  const petals = ['#fff8d3', '#ffe66a', '#ff995f', '#ffe2d0'];
  for (let i = 0; i < 3; i++)
    liveWildflower(
      x + rand(-14, 14) * size,
      y + rand(-3, 2) * size,
      size * rand(0.58, 1.1),
      petals[(seed + i) % 4],
      seed + i,
      0,
    );
}

// One continuous cobbled surface joins the mill, plaza and campsite.
export function villageTrails() {
  const r = seeded(591);
  const tracks = layer(
    1120,
    540,
    () => {
      c.translate(-480, -410);
      featherMask(
        'M1252 438Q1219 458 1184 452Q1232 471 1259 460C1225 513 1458 526 1125 587Q1000 594 952 578Q894 558 820 598L695 604Q677 629 744 633Q829 611 882 623Q945 611 1023 632Q1096 665 1052 713Q1004 780 540 965H833Q1057 845 1117 783Q1144 864 1324 858L1478 865Q1574 838 1515 779Q1350 756 1303 784Q1224 800 1161 747Q1200 690 1159 651Q1235 666 1383 647Q1407 622 1324 606L1218 608Q1335 575 1353 541Q1445 558 1519 522Q1435 544 1345 523Q1263 495 1273 457L1363 444Q1243 451 1283 430Z',
        16,
      );
      c.globalCompositeOperation = 'source-atop';
      // Scale the existing village cobbles down to the distant houses.
      const cobbles = layer(440, 74, () => landscapeTile('road', 0, -91, 440, 195), 2);
      for (let row = 0, y = 421; y < 950; row++) {
        const w = 254 + row * 32,
          h = (w * 74) / 440;
        for (let x = 410 - (row % 2) * w * 0.5; x < 1600; x += w)
          c.drawImage(cobbles, x, y, w + 1, h + 1);
        y += h;
      }
      rect(0, 370, 1600, 590, grad(0, 440, 0, 930, '#ece393c4', '#ffdf9b61', '#fff5b324'));
    },
    1.2,
  );
  c.drawImage(tracks, 480, 410, 1120, 540);
  for (const [x, y, n, s, a] of [
    [644, 600, 9, 0.54, -0.1],
    [961, 589, 5, 0.49, -0.05],
    [1170, 620, 6, 0.55, 0.09],
    [1424, 645, 10, 0.6, -0.19],
    [1169, 856, 6, 0.78, 0.24],
    [1443, 883, 6, 0.83, -0.24],
  ]) {
    save(x, y, a, s);
    railFence(0, 0, n, r);
    end();
  }
  for (const [x, y, w] of [
    [715, 616, 62],
    [905, 598, 78],
    [1094, 620, 96],
    [1320, 646, 105],
    [1404, 846, 151],
    [1230, 829, 89],
  ]) {
    groundShadow(x + w * 0.27, y - 4, w * 1.48, w * 0.24, 0.43);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        wildPatch(x + side * (w + r(-2, 38)), y + r(-12, 12), r(0.28, 0.62), Math.floor(r(0, 400)));
    }
  }
  for (const [x, y] of [
    [626, 605],
    [776, 605],
    [834, 592],
    [980, 597],
    [1191, 626],
    [1438, 649],
    [1173, 864],
    [1480, 883],
    [1508, 876],
  ]) {
    wildPatch(x, y, 0.7, x);
  }
  for (let i = 0; i < 88; i++) {
    const x = r(635, 1590),
      y = r(470, 915);
    if ((x > 795 && x < 1190 && y > 570) || (x > 1200 && y > 750)) continue;
    wildPatch(x, y, r(0.12, 0.45), i);
  }
}

const ridge = (x) => 258 - 0.118 * x + 6 * sin(x * 0.028) + 3 * sin(x * 0.082);
const crest = (x) => 69 + sin(x * 0.031) * 6 + sin(x * 0.009) * 14 + Math.max(0, x - 394) ** 2 * 0.004;

export function outcrop() {
  const r = seeded(873);
  // Vary the height of the ivy along the rock face so it hangs over the lip.
  save();
  c.clip(
    new Path2D('M0 214L477 175L511 158L526 173L527 195L539 210L536 221L553 258L552 275L568 325H0Z'),
  );
  for (let x = 0; x < 570; x += 6) {
    save();
    c.beginPath();
    c.rect(x, 105, 7, 220);
    c.clip();
    landscapeTile('cliff', -4, ridge(x) - 45, 710, 360);
    end();
  }
  end();
  let contour = 'M-10 55';
  for (let x = 0; x <= 522; x += 6) contour += 'L' + x + ' ' + (crest(x) + r(-3, 3));
  for (let x = 522; x >= 0; x -= 6) contour += 'L' + x + ' ' + (ridge(x) + r(-4, 4));
  const turf = layer(
    605,
    310,
    () => blendTile(contour + 'L-10 260Z', 6, 'road', -50, 30, 980, 660),
    1.65,
  );
  c.drawImage(turf, 0, 0, 605, 310);
  const paving = layer(
    605,
    310,
    () =>
      blendTile(
        'M-32 177Q63 192 93 172T208 161Q274 146 357 164L413 170Q463 181 427 193L367 199Q336 221 258 214L186 223L120 215Q34 251 -34 235Z',
        22,
        'road',
        -10,
        5,
        640,
        317,
      ),
    1.7,
  );
  c.drawImage(paving, 0, 0, 605, 310);
  save(0, 92, -0.08, 1.26);
  railFence(-25, 0, 4, r);
  end();
  for (let x = 0; x < 521; x += r(4, 10)) {
    liveGrassCluster(x, crest(x) + r(2, 9), r(0.48, 1.16), x, 0, false);
    liveGrassCluster(x, ridge(x) + r(0, 8), r(0.43, 1.02), x + 3, 0, x % 7 < 2);
  }
  for (let i = 0; i < 46; i++) {
    const x = r(8, 495);
    if (x > 158 && x < 394) continue;
    wildPatch(x, crest(x) + r(12, 45), r(0.47, 1), i);
  }
  for (const x of [8, 48, 77, 136, 418, 454, 485, 509]) {
    const y = ridge(x) + 2;
    wildPatch(x, y, 0.86, Math.floor(x));
    for (let i = 0; i < 4; i++) drawFernFrond(x, y, r(22, 50), r(-1.4, 0.94), i === 0);
  }
}

export function hillsideFlowers(t) {
  for (const x of [27, 50, 98, 122, 416, 458, 480]) {
    const y = crest(x) + 42;
    liveWildflower(x, y, 1.24 + 0.31 * cos(x), x % 3 ? '#fff6ad' : '#ff8c67', x, t);
    liveGrassCluster(x, y + 3, 0.72, x, t, false);
  }
}
