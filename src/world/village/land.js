import { c, layer, save, end, rect, line, poly, oval, grad, path } from '../../core/canvas.js';
import { PI, seeded, sin, cos } from '../../core/math.ts';
import { villageMap as map, stations } from '../../content/village.ts';
import { groundShadow, sprite, spriteCrop, paintRoadTerrain, paintCliffTerrain } from './art.js';

const edge = 260;
const groundY = map.groundY;
const cliffLipY = groundY + 26;
let roadCache, fernSprites, canopyCache, sails;
const mill = { x: 535, base: 400, scale: 1.58 };

// Smooth breeze wave traveling continuously from left to right across the elevated meadow.
function windWave(x, t) {
  return sin(t * 2.15 - x * 0.011) * 0.14 + sin(t * 3.6 - x * 0.023 + 1.4) * 0.065 + 0.07;
}

// Hand-crafted illustrated grass clusters with delicate dark outlines & warm golden-olive transition at the stone edge!
export function liveGrassCluster(x, y, scale, seed, t, dark) {
  const w = windWave(x, t);
  const count = dark ? 6 : 7;
  save(x, y, 0, scale);
  // Warm soft grounding shadow tucked beneath the clump.
  groundShadow(2, 2.5, 20, 6, dark ? 0.3 : 0.2);
  for (let i = 0; i < count; i++) {
    const u = (i / (count - 1)) * 2 - 1;
    const base = u * 13 + sin(seed * 3.1 + i * 2.1) * 3.5;
    // Varied organic height profile (short side shoots, taller curving center blades).
    const h = (9 + ((seed * 17 + i * 29) % 15)) * (1 - Math.abs(u) * 0.42);
    const lean = u * 8 + sin(seed + i * 2.7) * 4 + w * 23 * (0.72 + (i % 3) * 0.14);
    const ctrlX = base + lean * 0.45;
    const ctrlY = -h * 0.68;
    const tipX = base + lean;
    const tipY = -h + Math.abs(lean) * 0.18;
    const bw = 2.0 + (i % 2) * 0.65;
    const back = i % 3 === 0;
    // Warm golden-olive base blending harmoniously with the yellow cobblestone street!
    const g = dark
      ? grad(base, 2, tipX, tipY, '#0d2b24', back ? '#1a472e' : '#2a6334', back ? '#3b7336' : '#6fa842')
      : grad(
          base,
          2,
          tipX,
          tipY,
          back ? '#4f6928' : '#738c2e',
          back ? '#5c8a2c' : '#8eb838',
          back ? '#94bd3c' : '#d9eb6a',
        );
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(base - bw, 2);
    c.quadraticCurveTo(ctrlX - bw * 0.45, ctrlY, tipX, tipY);
    c.quadraticCurveTo(ctrlX + bw * 0.38, ctrlY, base + bw, 2);
    c.closePath();
    c.fill();
    // Subtle dark cartoon outline matching the characters & buildings!
    c.lineWidth = 0.58;
    c.strokeStyle = dark ? '#0b221e99' : '#43541950';
    c.stroke();
  }
  end();
}

// Softly nodding wildflower cluster with delicate curved stems & layered blossoms.
export function liveWildflower(x, y, scale, color, phase, t) {
  const sway = windWave(x, t) * 1.1 + sin(t * 2.9 + phase) * 0.04;
  save(x, y);
  for (let k = 0; k < 2; k++) {
    const ox = k ? 5.5 * scale : -3 * scale;
    const h = (k ? 11 : 15) * scale;
    const tipX = ox + sway * 19 * scale;
    const tipY = -h;
    c.beginPath();
    c.moveTo(ox, 1);
    c.quadraticCurveTo(ox + sway * 7 * scale, -h * 0.55, tipX, tipY);
    c.strokeStyle = '#336220';
    c.lineWidth = 1.2 * scale;
    c.stroke();

    save(tipX, tipY, sway * 0.65, scale * (k ? 0.78 : 0.96));
    for (let i = 0; i < 5; i++) {
      c.rotate((PI * 2) / 5);
      oval(0, -2.3, 1.6, 2.4, color);
    }
    oval(0, 0, 1.4, 1.4, '#ffba2e');
    end();
  }
  end();
}

export function drawFernFrond(x, y, length, angle, dark) {
  save(x, y, angle, length / 104);
  const shades = dark
    ? ['#092c26', '#0e4935', '#17623c', '#439248']
    : ['#146342', '#368746', '#65b345', '#b8e04d'];
  path('M1 1Q-9 -60 20 -99', null, shades[2], 2);
  for (let i = 0; i < 10; i++) {
    const u = i / 10;
    const w = (0.55 + 0.85 * sin(PI * u)) * (1 - u * 0.8);
    for (const d of [-1, 1]) {
      save(u * u * 23 - u * 8, -8 - 81 * u + d * 2, 0.16 + u * 0.32, d * w, w);
      path('M-2 0Q4 -15 24 -21Q16 -2 -2 0Z', shades[(i % 2) + 1]);
      path('M-2 0Q12 -6 24 -21Q11 -4 5 -2Z', shades[3]);
      end();
    }
  }
  end();
}

function ensureCanopySprite() {
  if (canopyCache) return canopyCache;
  canopyCache = layer(
    460,
    260,
    () => {
      spriteCrop('oak', 0, 0, 1, 0.54, 0, 0, 460, 260);
      // Softly feather the bottom crop edge so leaf clusters end organically (no straight horizontal line!).
      c.globalCompositeOperation = 'destination-in';
      const g = c.createLinearGradient(0, 0, 0, 260);
      g.addColorStop(0, 'rgba(255, 255, 255, 1)');
      g.addColorStop(0.68, 'rgba(255, 255, 255, 1)');
      g.addColorStop(0.88, 'rgba(255, 255, 255, 0.45)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      rect(0, 0, 460, 260, g);
    },
    1,
  );
  return canopyCache;
}
function ensureFoliageSprites() {
  if (fernSprites) return;
  fernSprites = Array.from({ length: 5 }, (_, i) =>
    layer(
      210,
      142,
      () => {
        const q = seeded(i * 251 + 19);
        save(105, 134);
        for (let j = 0; j < 7; j++) drawFernFrond(0, 0, q(54, 108), q(-1.12, 1.12), i % 2 === 0);
        end();
      },
      1.3,
    ),
  );
}

function fence(random) {
  const y = groundY - 82;
  // Soft continuous grounding shadow strip beneath the fence rails & posts.
  for (let x = -edge; x < map.width + edge; x += 42) {
    if ((x > 90 && x < 310) || (x > 730 && x < 1060) || (x > 1975 && x < 2215)) continue;
    groundShadow(x + 18, y + 3, 35, 7, 0.2);
    groundShadow(x + 4, y + 2, 14, 4, 0.27);
  }
  for (let x = -edge; x < map.width + edge; x += 42) {
    if ((x > 90 && x < 310) || (x > 730 && x < 1060) || (x > 1975 && x < 2215)) continue;
    railFence(x, y, 1, random);
  }
}

export function railFence(start, y, count, random) {
  for (let i = 0; i < count; i++) {
    const x = start + i * 42;
    for (const h of [15, 31]) {
      rect(x, y - h, 44, 6.5, grad(0, y - h, 0, y - h + 6.5, '#f2bd66', '#9b6036', '#5e3b2d'));
      line([x + 6, y - h + 3, x + 19, y - h + 2.2, x + 33, y - h + 3], '#63371c80', 0.65);
      line([x, y - h + 6.5, x + 44, y - h + 6.5], '#462a1d', 1.15);
    }
    save(x, y, random(-0.045, 0.045));
    poly(
      [-4.8, 0, -4.8, -41, 0, -46, 4.8, -41, 4.8, 0],
      grad(-5, 0, 5, 0, '#f9c670', '#b2703a', '#5f3425'),
      '#4f2e1a',
      1.3,
    );
    for (const h of [12, 28]) oval(0, -h, 1.5, 1.5, '#4c2e1f', '#efb969', 0.55);
    end();
  }
}

function footbridge(x, y, random) {
  save(x, y);
  poly([-64, 0, -24, -84, 21, -84, 63, 0], '#472619');
  for (let i = 0; i < 13; i++) {
    const v = i / 13;
    const z = -(1 - (1 - v) ** 1.65) * 84;
    const w = 64 + z * 0.48;
    const h = 84 * ((1 - v) ** 1.65 - ((12 - i) / 13) ** 1.65);
    poly(
      [-w, z, -w + h * 0.48, z - h + 0.6, w - h * 0.48, z - h + 0.6, w, z],
      grad(0, z - h, 0, z, '#ffda8d', '#bd7f3f', '#7e4d2c'),
      '#61361c',
      0.55,
    );
    if (i < 7) line([-w * 0.68, z - h * 0.55, w * random(0, 0.8), z - h * 0.52], '#803f1d88', 0.45);
  }
  for (const side of [-1, 1]) {
    save(0, 0, 0, side, 1);
    for (let i = 0; i < 5; i++) {
      const a = i / 4;
      const w = 65 - 42 * a;
      const z = -84 * a;
      const ht = 36 - 20 * a;
      poly(
        [w - 2.8, z, w - 2.8, z - ht, w + 2.8, z - ht, w + 2.8, z],
        grad(w - 3, 0, w + 3, 0, '#efb667', '#925326', '#60321d'),
        '#432115',
        1,
      );
      oval(w, z - ht, 2.8, 1.2, '#f6c483', '#5d2f20', 0.6);
      if (i < 4) {
        c.beginPath();
        c.moveTo(w, z - ht + 4);
        c.quadraticCurveTo(w - 7, z - ht + 7, w - 11, z - ht - 12);
        c.lineWidth = 1.9;
        c.strokeStyle = '#6d381d';
        c.stroke();
      }
    }
    end();
  }
  end();
}

function elevatedStoneCliff(startX, width, lipY, bottomY) {
  // Blend just the upper foliage into the paving. Keep the ivy and rock face intact.
  const top = lipY - 14;
  const height = bottomY - top;
  const cliff = layer(
    width,
    height,
    () => {
      paintCliffTerrain(0, width, 0, height);
      c.globalCompositeOperation = 'destination-in';
      rect(0, 0, width, height, grad(0, 4, 0, 16, '#fff0', '#ffffff18', '#ffffffbc', '#fff'));
      c.globalCompositeOperation = 'source-over';
    },
    2,
  );
  c.drawImage(cliff, startX, top, width, height);
  rect(
    startX,
    lipY + 16,
    width,
    bottomY - lipY - 16,
    grad(0, lipY + 16, 0, bottomY, '#081c1800', '#081c1840', '#05121499'),
  );
}

export function warmRoadCache() {
  ensureFoliageSprites();
  const top = 310;
  const w = map.width + 2 * edge;
  const h = map.height - top;
  if (roadCache) return;
  roadCache = layer(
    w,
    h,
    () => {
      save(edge, -top);
      const random = seeded(51);

      paintRoadTerrain(-edge, map.width + edge, groundY - 118, 224);

      c.globalCompositeOperation = 'destination-in';
      rect(-edge, top, w, h, grad(0, 344, 0, 376, '#fff0', '#fff'));
      c.globalCompositeOperation = 'source-over';

      rect(
        -edge,
        groundY - 96,
        w,
        142,
        grad(0, groundY - 96, 0, groundY + 46, '#23441b28', '#fff0b810', '#ffe7a014', '#1d371936'),
      );

      elevatedStoneCliff(-edge, w, cliffLipY, map.height + 6);
      fence(random);

      for (const s of stations) {
        if (s.id === 'gate' || s.id === 'training') footbridge(s.x, s.y, random);
      }
      end();
    },
    2,
  );
}

export function landscape(view, t) {
  warmRoadCache();
  const top = 310;
  const w = map.width + 2 * edge;
  const h = map.height - top;
  c.drawImage(roadCache, -edge, top, w, h);

  // Irregular organic grass & wildflower pockets along the rear verge (no rigid straight-line repetition!).
  const rearClusters = [
    -180, -95, 25, 88, 325, 392, 650, 718, 1085, 1142, 1435, 1492, 1895, 1955, 2245, 2320,
  ];
  for (let i = 0; i < rearClusters.length; i++) {
    const x = rearClusters[i];
    if (x + 55 < view.left || x - 55 > view.left + view.span) continue;
    const yOff = ((i * 7) % 9) - 4;
    liveGrassCluster(x, groundY - 75 + yOff, 0.68 + (i % 3) * 0.14, i * 13 + 11, t, false);
    if (i % 2 === 0) {
      liveWildflower(
        x + 14,
        groundY - 74 + yOff,
        0.76 + (i % 3) * 0.12,
        i % 4 === 0 ? '#fffce0' : '#ff9b54',
        i * 1.7,
        t,
      );
    }
  }
}

const orchard = /** @type {const} */ ([
  ['fir', -105, 452, 275],
  ['oak', 38, 444, 205],
  ['fir', 330, 442, 165],
  ['oak', 410, 448, 192],
  ['cherry', 688, 444, 212],
  ['fir', 1058, 442, 158],
  ['cherry', 1126, 444, 206],
  ['oak', 1465, 446, 204],
  ['fir', 1595, 442, 174],
  ['cherry', 1882, 443, 224],
  ['oak', 1978, 446, 250],
  ['fir', 2240, 450, 278],
]);

export function trees(view, t) {
  const travel = view.left + view.span / 2 - map.camera;
  const far = travel * 0.4;
  // Ground all distant cottages and the windmill solidly onto the rolling green hillside (no floating!).
  save(far, -18);
  // Scale the tower and sails about the same footing on the hillside.
  save(mill.x, mill.base, 0, mill.scale);
  groundShadow(0, -8, 49, 10, 0.32);
  sprite('mill', -51, -158, 102, 158);
  end();
  for (const [kind, x, y, w, h] of /** @type {const} */ ([
    ['house', 270, 326, 114, 95],
    ['house', 540, 322, 120, 95],
    ['house', 1055, 294, 154, 132],
    ['house', 1208, 332, 100, 88],
    ['house', 1545, 292, 158, 142],
  ])) {
    // Soft meadow shadow anchoring each distant house onto the hillside.
    groundShadow(x + w * 0.5, y + h - 8, w * 0.6, 10, 0.32);
    sprite(kind, x, y, w, h);
  }
  windmillSails(mill.x, mill.base, mill.scale, t);
  end();

  save(travel * 0.21, 0);
  for (const [kind, x, y, size] of orchard) {
    if (
      x + size * 0.56 + travel * 0.21 < view.left ||
      x - size * 0.56 + travel * 0.21 > view.left + view.span
    )
      continue;
    save(x, y - 78, sin(t * 1.1 + x) * 0.011);
    sprite(kind, -size * 0.5, -size, size, size);
    end();
  }
  end();
}

export function canopyShade(view, t) {
  const spots = [95, 680, 1110, 1475, 1915, 2225];
  for (const anchor of spots) {
    if (anchor + 140 < view.left || anchor - 140 > view.left + view.span) continue;
    const sway = sin(t * 0.9 + anchor * 0.02) * 8;
    save(anchor + sway, groundY + 4, 0, 1, 0.22);
    const shade = c.createRadialGradient(0, 0, 10, 0, 0, 115);
    shade.addColorStop(0, '#12313b22');
    shade.addColorStop(0.65, '#12313b12');
    shade.addColorStop(1, '#12313b00');
    oval(0, 0, 115, 115, shade);
    end();
  }
}

// Lush animated cliff foliage + majestic towering framing trees ONLY at the start & end of the village!
export function foreground(view, t, low = false) {
  ensureFoliageSprites();

  // 1. Irregular organic grass, fern & wildflower pockets along the cliff lip (natural gaps, varied heights — NO straight line!).
  const lipClusters = [
    [-210, 4, 0.92, 1],
    [-125, -2, 0.72, 0],
    [-45, 7, 1.05, 1],
    [62, 1, 0.8, 0],
    [155, 6, 0.95, 1],
    [278, -3, 0.68, 0],
    [365, 5, 1.02, 1],
    [488, 2, 0.76, 0],
    [595, 8, 0.94, 1],
    [720, -2, 0.72, 0],
    [835, 5, 0.98, 1],
    [965, 2, 0.74, 0],
    [1078, 7, 1.04, 1],
    [1205, -2, 0.7, 0],
    [1315, 6, 0.92, 1],
    [1442, 1, 0.78, 0],
    [1560, 7, 1.0, 1],
    [1685, -3, 0.72, 0],
    [1798, 5, 0.95, 1],
    [1925, 2, 0.76, 0],
    [2038, 7, 1.02, 1],
    [2160, -1, 0.74, 0],
    [2268, 6, 0.96, 1],
    [2385, 3, 0.88, 1],
  ];
  for (let i = 0; i < lipClusters.length; i++) {
    if (low && i % 2 === 1) continue;
    const [x, yOff, sc, hasFern] = lipClusters[i];
    if (x + 75 < view.left || x - 75 > view.left + view.span) continue;
    const sway = windWave(x, t);
    liveGrassCluster(x, cliffLipY + 3 + yOff, sc, i * 11 + 3, t, false);
    if (!low && i % 2 === 0) {
      liveWildflower(
        x + 13,
        cliffLipY + 1 + yOff * 0.8,
        0.76 + (i % 3) * 0.14,
        i % 6 === 0 ? '#fff6b8' : i % 6 === 2 ? '#ff8854' : '#b8ecff',
        i * 2.3,
        t,
      );
    }
    if (hasFern) {
      const fScale = 0.28 + ((i * 11) % 4) * 0.035;
      save(x + 16, cliffLipY + 13 + yOff, 0, fScale);
      c.transform(1, 0, -sway * 1.0, 1, 0, 0);
      c.drawImage(fernSprites[i % 5], -105, -134, 210, 142);
      end();
    }
  }

  // 2. Irregular clustered foreground silhouette foliage along the bottom edge (natural varied pockets).
  const dx = (map.camera - view.left - view.span * 0.5) * 0.08;
  const bottomClusters = [
    -190, -75, 45, 195, 315, 470, 625, 765, 920, 1065, 1225, 1375, 1530, 1680, 1840, 1990, 2145, 2295,
    2415,
  ];
  for (let i = 0; i < bottomClusters.length; i++) {
    if (low && i % 2 === 1) continue;
    const x = bottomClusters[i] + dx;
    if (x + 110 < view.left || x - 110 > view.left + view.span) continue;
    const y = 605 + ((i * 13) % 14);
    const sway = windWave(x, t) * 1.0;
    liveGrassCluster(x, y, 0.95 + (i % 4) * 0.16, i * 19 + 5, t, true);
    if (i % 2 === 0) {
      save(x + 22, y + 10, 0, 0.36 + (i % 3) * 0.07);
      c.transform(1, 0, -sway, 1, 0, 0);
      c.drawImage(fernSprites[i % 5], -105, -134, 210, 142);
      end();
    }
  }

  // 3. Majestic framing oaks ONLY at the far left & far right ends of the village:
  // full trunks stand cleanly outside the street, while ONLY the leafy canopy (cropped top 54%, no trunk/roots!)
  // arches grandly across the upper corners!
  const endTrunks = [
    { x: -215, y: groundY + 115, w: 540, h: 820, flip: 1, phase: 0.2 },
    { x: map.width + 215, y: groundY + 115, w: 540, h: 820, flip: -1, phase: 3.9 },
  ];
  for (const tree of endTrunks) {
    const px = tree.x + dx * 0.55;
    if (px + tree.w * 0.58 < view.left || px - tree.w * 0.58 > view.left + view.span) continue;
    save(px, tree.y, sin(t * 0.7 + tree.phase) * 0.01, tree.flip, 1);
    sprite('oak', -tree.w * 0.5, -tree.h, tree.w, tree.h);
    end();
  }
  const canopy = ensureCanopySprite();
  const endCanopies = [
    { x: -20, y: 185, w: 460, h: 260, flip: 1, phase: 1.4 },
    { x: 135, y: 132, w: 380, h: 215, flip: -1, phase: 2.3 },
    { x: map.width + 20, y: 185, w: 460, h: 260, flip: -1, phase: 2.8 },
    { x: map.width - 135, y: 132, w: 380, h: 215, flip: 1, phase: 4.1 },
  ];
  for (const bough of endCanopies) {
    const px = bough.x + dx * 0.6;
    if (px + bough.w * 0.55 < view.left || px - bough.w * 0.55 > view.left + view.span) continue;
    save(px, bough.y, sin(t * 0.78 + bough.phase) * 0.014, bough.flip, 1);
    c.drawImage(canopy, -bough.w * 0.5, -bough.h, bough.w, bough.h);
    end();
  }
}

export function windmillSails(x, y, scale, t) {
  // Build the four fabric panels once. Only the rotor transform changes per frame.
  sails ??= layer(
    136,
    136,
    () => {
      save(68, 68);
      for (let i = 0; i < 4; i++) {
        c.rotate(PI / 2);
        path(
          'M13 2L13 -4Q35 -4 63 -9L63 4Z',
          grad(0, -9, 0, 4, '#ffedc1', '#fff5d7', '#dfb678'),
          '#60361e',
          1,
        );
        line([1, 2, 65, 4], '#572b18', 3.2);
        line([1, 1, 65, 3], '#cd8644', 1.1);
        for (let j = 13; j <= 63; j += 10) {
          const y = -4 - 0.002 * (j - 13) ** 2;
          line([j, 3, j, y], '#824421', 1.15);
          line([j + 1, 2, j + 1, y + 1], '#ffd997', 0.55);
        }
      }
      oval(0, 0, 6.5, 6.5, grad(-5, -5, 4, 6, '#ffdc80', '#ad6027', '#542b1e'), '#512a1d', 1);
      oval(0, 0, 3.6, 3.6, '#754022', '#ffd68a', 0.85);
      oval(-0.4, -0.4, 1.6, 1.6, '#ecd59b');
      end();
    },
    3,
  );
  save(x, y - 106 * scale, t * 0.45, scale);
  c.drawImage(sails, -68, -68, 136, 136);
  end();
}
