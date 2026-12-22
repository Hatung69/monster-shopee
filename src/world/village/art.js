import { c, layer, save, end, rect } from '../../core/canvas.js';

let sources, loading, images;
const rims = new Map();
// These sheets contain small articulated parts. Filter them once at load time,
// keeping enough pixels for the largest village viewport.
const actorSheets = new Set(['locals', 'folk', 'villageGear', 'forgeArm', 'forgeKit', 'smithTools']);
const actorScale = 1 / 3;

export function preloadVillage(urls) {
  sources = urls;
  const entries = Object.entries(urls).map(async ([key, url]) => {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (actorSheets.has(key)) {
      const atlas = layer(
        image.width,
        image.height,
        () => {
          c.imageSmoothingQuality = 'high';
          c.drawImage(image, 0, 0);
        },
        actorScale,
      );
      return [key, atlas];
    }
    return [key, image];
  });
  loading = Promise.all(entries).then(
    (items) => {
      images = Object.fromEntries(items);
      rims.clear();
      return true;
    },
    () => false,
  );
  return loading;
}

export function hasVillageArt() {
  return !!images;
}

export function landscapeTile(name, x, y, w, h) {
  const img = images?.[name];
  if (img) c.drawImage(img, x, y, w, h);
}

export function villageReady() {
  if (!sources || images) return true;
  return loading.then((ok) => ok || preloadVillage(sources));
}

// Atlas frames stay at their original pixel resolution. All pivots use street units.
/** @type {Record<string, [string, number, number, number, number]>} */
const frames = {
  farmer: ['locals', 0, 0, 560, 690],
  angler: ['locals', 560, 0, 498, 690],
  huntress: ['locals', 1070, 0, 547, 690],
  warrior: ['locals', 1626, 0, 546, 690],
  gate: ['guild', 0, 0, 689, 704],
  shop: ['guild', 695, 72, 702, 632],
  board: ['guild', 1415, 0, 683, 700],
  smithy: ['craft', 0, 111, 689, 563],
  camp: ['craft', 695, 70, 710, 605],
  training: ['trainingGate', 0, 0, 840, 600],
  oak: ['grove', 0, 0, 511, 506],
  cherry: ['grove', 514, 0, 509, 505],
  fir: ['grove', 1026, 0, 510, 502],
  mill: ['grove', 0, 511, 495, 513],
  cloud: ['grove', 502, 537, 523, 421],
  house: ['grove', 1028, 520, 508, 493],
  smith: ['folk', 0, 20, 574, 703],
  apron: ['forgeKit', 92, 6, 453, 597],
  workBoots: ['forgeKit', 665, 94, 548, 507],
  anvil: ['forgeKit', 8, 688, 573, 500],
  hammerGrip: ['smithTools', 0, 180, 1036, 570],
  rackSword: ['smithTools', 1041, 6, 255, 866],
  rackKnife: ['smithTools', 1302, 46, 170, 656],
  rackCleaver: ['smithTools', 1526, 44, 241, 768],
  plaque: ['streetKit', 0, 0, 1254, 297],
  arrows: ['streetKit', 2, 298, 367, 470],
  supplies: ['streetKit', 371, 357, 489, 401],
  catBoard: ['streetKit', 889, 325, 364, 442],
  lamp: ['streetKit', 23, 787, 254, 232],
  plinth: ['streetKit', 6, 1018, 281, 217],
  wyvernPoster: ['streetKit', 298, 803, 302, 433],
  wolfPoster: ['streetKit', 618, 804, 301, 432],
  logs: ['streetKit', 925, 920, 324, 289],
  farmerLeg: ['villageGear', 53, 28, 333, 390],
  farmerBoot: ['villageGear', 48, 509, 345, 333],
  anglerLeg: ['villageGear', 494, 26, 339, 391],
  anglerBoot: ['villageGear', 492, 508, 356, 334],
  huntressLeg: ['villageGear', 943, 27, 317, 394],
  huntressBoot: ['villageGear', 937, 519, 357, 323],
  warriorLeg: ['villageGear', 1389, 24, 300, 398],
  warriorBoot: ['villageGear', 1376, 519, 361, 323],
  sleeve: ['forgeArm', 108, 0, 462, 724],
  bracer: ['forgeArm', 818, 9, 522, 715],
  glove: ['forgeArm', 1576, 102, 530, 528],
  merchant: ['folk', 579, 0, 461, 710],
  guest: ['folk', 1095, 0, 512, 724],
  ranger: ['folk', 1640, 0, 532, 724],
};

// Convert source rectangles once. Destination sizes and animation pivots stay in street units.
for (const [name, [sheet, x, y, w, h]] of Object.entries(frames)) {
  if (actorSheets.has(sheet)) {
    frames[name] = [sheet, x * actorScale, y * actorScale, w * actorScale, h * actorScale];
  }
}

export function sprite(name, x, y, w, h) {
  if (!images || !frames[name]) return;
  const [sheet, sx, sy, sw, sh] = frames[name];
  if (!images[sheet]) return;
  c.drawImage(images[sheet], sx, sy, sw, sh, x, y, w, h);
}

// Draw a sub-region (e.g. leafy canopy only, excluding trunk/roots) of a sprite frame.
export function spriteCrop(name, fx, fy, fw, fh, x, y, w, h) {
  if (!images || !frames[name]) return;
  const [sheet, sx, sy, sw, sh] = frames[name];
  if (!images[sheet]) return;
  c.drawImage(images[sheet], sx + sw * fx, sy + sh * fy, sw * fw, sh * fh, x, y, w, h);
}

// Tile horizontal terrain textures cleanly without vertical shearing or mirror seams.
function drawTiled(img, startX, endX, y, drawW, drawH, sy = 0, sh = img.height, overlap = 56) {
  const step = drawW - overlap;
  // Softly fade the left overlap edge of each subsequent tile with ONE destination-in gradient pass.
  const fade = layer(
    drawW,
    drawH,
    () => {
      c.drawImage(img, 0, sy, img.width, sh, 0, 0, drawW, drawH);
      c.globalCompositeOperation = 'destination-in';
      const g = c.createLinearGradient(0, 0, drawW, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(Math.min(0.45, overlap / drawW), 'rgba(255,255,255,1)');
      g.addColorStop(1, 'rgba(255,255,255,1)');
      rect(0, 0, drawW, drawH, g);
    },
    2,
  );
  let first = true;
  for (let x = startX; x < endX; x += step) {
    if (first) {
      c.drawImage(img, 0, sy, img.width, sh, x, y, drawW, drawH);
      first = false;
    } else {
      c.drawImage(fade, x, y, drawW, drawH);
    }
  }
}

export function paintRoadTerrain(startX, endX, y, height) {
  if (!images?.road) return;
  const img = images.road;
  const drawW = Math.round((img.width / img.height) * height);
  drawTiled(img, startX, endX, y, drawW, height, 0, img.height, 64);
}

export function paintCliffTerrain(startX, endX, y, height) {
  if (!images?.cliff) return;
  const img = images.cliff;
  const drawW = Math.round((img.width / img.height) * height);
  drawTiled(img, startX, endX, y, drawW, height, 0, img.height, 64);
}

export function valley(x, y, w, h) {
  if (images?.valley) c.drawImage(images.valley, x, y, w, h);
}

// Bake the luminous silhouette once, including the openings in the arches.
function outline(id, w, h) {
  const pad = 18;
  const rim = layer(
    w + 2 * pad,
    h + 2 * pad,
    () => {
      c.shadowColor = '#ffab21';
      c.shadowBlur = 24;
      sprite(id, pad, pad, w, h);
      c.shadowColor = '#ffe775';
      c.shadowBlur = 6;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        sprite(id, pad + Math.cos(a) * 2, pad + Math.sin(a) * 2, w, h);
      }
      c.shadowBlur = 0;
      c.shadowColor = 'transparent';
      c.globalCompositeOperation = 'source-in';
      rect(0, 0, w + 2 * pad, h + 2 * pad, '#fff07a');
      c.globalCompositeOperation = 'destination-out';
      sprite(id, pad, pad, w, h);
    },
    2,
  );
  rims.set(id, rim);
  return rim;
}

export function facade(id, x, y, w, h, light) {
  if (light && images) {
    save();
    c.globalAlpha = light;
    c.drawImage(rims.get(id) ?? outline(id, w, h), x - 18, y - 18, w + 36, h + 36);
    end();
  }
  sprite(id, x, y, w, h);
  if (light) {
    save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = light * 0.13;
    sprite(id, x, y, w, h);
    end();
  }
}

// Scale the gradient itself so both axes fade completely before the edge.
export function groundShadow(x, y, rx, ry, opacity = 0.4) {
  save(x, y, 0, rx, ry);
  c.globalAlpha *= opacity;
  const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  shade.addColorStop(0, '#30171b');
  shade.addColorStop(0.44, '#341a1ba6');
  shade.addColorStop(0.76, '#43241d42');
  shade.addColorStop(1, '#43241d00');
  rect(-1, -1, 2, 2, shade);
  end();
}

export function stoneBase() {
  groundShadow(1, 1, 14, 4);
  sprite('plinth', -9, -11, 18, 14);
}
