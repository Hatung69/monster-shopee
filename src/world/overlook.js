import { c, save, end, grad, halo, oval, path, rect, layer } from '../core/canvas.js';
import { session, viewport } from '../game/state.js';
import { kitLink, wear } from '../hunter/armor.js';
import { huntScarf } from '../hunter/draw.js';
import { drawArm } from '../weapons/glow.js';
import { bunting, landmark } from './village.js';
import { sprite, groundShadow, valley, hasVillageArt } from './village/art.js';
import { birds } from './village/sky.js';
import { windmillSails } from './village/land.js';
import { outcrop, hillsideFlowers, villageTrails } from './overlook-terrain.js';

const { sin, cos } = Math;
let meadow, ledge;

function plant(name, x, y, w, h) {
  groundShadow(x, y - 4, w * 0.62, w * 0.09, 0.46);
  sprite(name, x - w / 2, y - h, w, h);
}

function hillside() {
  // Crop the grassy foothills into successive terraces below the alpine skyline.
  for (const [y, d] of /** @type {const} */ ([
    [408, 'M0 492 Q350 465 610 557 Q920 412 1180 427 Q1440 379 1600 436V960H0Z'],
    [486, 'M0 531 Q416 464 774 555 Q1204 452 1600 564V960H0Z'],
    [586, 'M0 661 Q461 545 727 623 Q1240 536 1600 663V960H0Z'],
    [689, 'M0 730 Q387 672 777 775 Q1262 609 1600 705V960H0Z'],
  ])) {
    save();
    c.clip(new Path2D(d));
    valley(-50, y - 1350, 1710, 1640);
    rect(0, y - 40, 1600, 470, grad(0, y, 0, y + 240, '#ffe89924', '#5347162b'));
    end();
  }
  villageTrails();
  for (const [name, x, y, w, h] of /** @type {const} */ ([
    ['fir', 1505, 474, 225, 208],
    ['cherry', 1415, 440, 157, 155],
    ['house', 1360, 446, 123, 105],
    ['mill', 1255, 443, 86, 132],
    ['house', 1173, 463, 102, 81],
    ['fir', 1053, 495, 156, 125],
    ['house', 992, 500, 80, 66],
    ['cherry', 1590, 517, 226, 218],
    ['house', 1510, 540, 189, 148],
    ['oak', 850, 538, 185, 148],
    ['house', 790, 532, 91, 77],
    ['cherry', 554, 550, 206, 193],
    ['house', 440, 560, 140, 117],
    ['fir', 317, 582, 192, 189],
    ['oak', 50, 617, 315, 308],
    ['oak', 1640, 696, 238, 236],
    ['cherry', 615, 751, 162, 135],
    ['fir', 654, 831, 236, 234],
    ['oak', 1615, 910, 260, 230],
    ['oak', 492, 952, 458, 343],
  ]))
    plant(name, x, y, w, h);
  rect(0, 260, 1600, 480, grad(0, 260, 0, 740, '#ffecbc00', '#ffe4a331', '#fff4c900'));
}

function sentinel(t, still) {
  const breath = sin(t * 2.3);
  groundShadow(-14, 0, 63, 11, 0.66);
  for (const side of [-1, 1]) {
    const knee = { x: side * 17, y: -34 },
      foot = { x: side * 20, y: -10 };
    kitLink('thigh', { x: side * 10, y: -57 }, knee, 0.25);
    kitLink('shin', knee, foot, 0.242);
    wear('knee', knee.x, knee.y, side * 0.09, 0.21);
    wear('boot', foot.x, foot.y, 0, side < 0 ? 0.19 : 0.235, 0.235);
  }
  save(0, -58 + breath * 0.62, 0.028);
  wear('tails', 0, 0, 0.045 * sin(t * 2));
  wear('chest', 0, 0, 0, -0.254, 0.25);
  wear('belt', 0, 0, 0, -0.25, 0.25);
  save(15, -1, -0.13 + 0.052 * sin(t * 2.3));
  wear('flask', 0, 0, 0, 0.284);
  halo(0, 12, 12, '#a8ff35', 0.24 + 0.09 * sin(t * 4));
  for (let i = 0; i < 3; i++)
    oval(2.7 * cos(t * 2 + i * 2), 12 + 4 * sin(i * 3 + t * 1.7), 0.56, 0.62, '#fffde4');
  end();
  const grip = { x: 42, y: -25 + breath * 0.6 },
    elbow = { x: 28, y: -9 };
  kitLink('sleeve', { x: 15, y: -32 }, elbow);
  kitLink('bracer', elbow, grip);
  wear('pauldron', 16, -33, 0.12);
  kitLink('sleeve', { x: -17, y: -31 }, { x: -27, y: -10 });
  kitLink('bracer', { x: -27, y: -10 }, { x: -27, y: 9 });
  wear('gauntlet', -27, 10, 0, 0.22);
  wear('skull', -20, -33, -0.24, 0.245);
  wear('collar', 0, 0);
  save(2, -65 + breath * 0.38, 0.09 + 0.026 * sin(t * 1.2));
  wear('plume', -3, -19, 0.06 * sin(4 * t), 0.266);
  wear('mask', 0, 0, 0, 0.269);
  halo(16, 5, 10, '#34f4ff', 0.32);
  end();
  huntScarf({ scarf: 0.52 }, true, 0, 0.13 * sin(t), t);
  save(grip.x, grip.y, Math.PI + 0.283 + 0.012 * breath, 0.697, 0.635);
  drawArm(0, null, 0, 0, still ? 0 : 0.14 + 0.08 * sin(t * 2), 0, still, true);
  end();
  wear('gauntlet', grip.x, grip.y, -2.46, 0.235);
  end();
}

// Banked side view. The far wing passes behind the neck and the wrist
// trails the shoulder on each downstroke.
function drawWing(beat, far) {
  const bone = far ? '#384867' : '#162d4b';
  const lift = sin(beat);
  save(-10, -5, far ? -0.41 - 0.29 * lift : 0.19 + 0.4 * lift, far ? -0.67 : 1, 1);
  const wrist = sin(beat - 0.83);
  const tip = -66 + 17 * wrist;
  const wing = new Path2D();
  wing.moveTo(-6, 6);
  wing.quadraticCurveTo(1, -14, 7, -20);
  wing.lineTo(34, -52);
  wing.lineTo(35, -62);
  wing.lineTo(39, -55);
  wing.quadraticCurveTo(62, -66, 99, tip);
  wing.quadraticCurveTo(73, tip + 7, 73, -38 + 8 * wrist);
  wing.quadraticCurveTo(51, -36, 53, -19 + 4 * wrist);
  wing.quadraticCurveTo(34, -24, 33, -7);
  wing.quadraticCurveTo(19, -13, 15, 7);
  wing.closePath();
  c.fillStyle = far ? '#465578' : grad(34, -64, 17, 1, '#4d496d', '#753e59', '#293552');
  c.fill(wing);
  c.strokeStyle = bone;
  c.lineWidth = 1.7;
  c.stroke(wing);
  save();
  c.clip(wing);
  path('M-5 8L4 -20L37 -55L76 -67L39 -49L12 -16L6 7Z', bone);
  for (const [x, y] of [
    [74, -36 + 8 * wrist],
    [54, -17 + 4 * wrist],
    [34, -6],
  ]) {
    c.beginPath();
    c.moveTo(38, -52);
    c.quadraticCurveTo((x + 35) / 2, y - 14, x, y);
    c.stroke();
  }
  path('M5 -18L37 -54L40 -54L10 -18Z', far ? '#798498' : '#dd9266');
  end();
  end();
}
function flight(t, width) {
  const beat = t * 2.65 + 0.6 * sin(t * 2.65);
  const scale = 1.02 + 0.09 * cos(t * 0.45);
  save(
    800 + width / 2 + 190 - ((t * 48 + 560) % (width + 380)),
    135 + 10 * sin(t * 0.45) - 4 * cos(beat),
    -0.065 + 0.08 * sin(t * 0.72),
    scale,
  );
  const ink = '#1a2d49';
  drawWing(beat, true);
  // A tapering tail with a moving spade and two swept-back talons.
  save(14, 5, 0.12 * sin(t * 2));
  path('M-4 -8Q15 -5 33 6Q62 23 80 7L74 5L94 -2L85 13L84 9Q60 28 27 12L-6 6Z', '#314363', ink, 1.6);
  path('M20 1L30 -1L28 5L41 4L39 9L51 9L49 13Z', ink);
  end();
  for (const i of [-1, 1]) {
    save(8 + i * 8, 8, 0.18 * i + 0.1 * sin(t * 2 + i));
    path('M-5 -2Q-9 5 -4 11L3 16L-1 21L5 20L5 25L11 22L9 15L3 9L6 4L5 -2Z', ink);
    end();
  }
  path(
    'M-61 6L-55 -1L-52 -7L-57 -18L-47 -9L-32 -17L-38 -9L-22 -17L-25 -10L-12 -15L-14 -10Q1 -16 17 -5L32 6L19 11Q-4 18 -16 8Q-31 -3 -42 3L-49 8L-59 11L-55 7Z',
    '#2a405f',
    ink,
    2,
  );
  path('M-58 -16L-49 -6L-33 -16L-47 -3L-54 0Z M-42 0L-28 -9L-31 -4L-18 -7L-29 1Z', '#955562');
  path('M-18 3Q-2 11 16 6Q2 15 -9 10Z', '#596581');
  path('M-56 1L-48 -3L-51 1Z', '#ffbf5a');
  drawWing(beat, false);
  end();
}

export function overlook(still) {
  const { W, H, lowFX } = viewport;
  const t = still ? 0 : session.time - viewport.titleSince;
  const ready = hasVillageArt();

  const scale = Math.min(W / 1600, H / 900);
  const height = H / scale,
    width = W / scale;
  const base = height - 900;
  save(W / 2 - 800 * scale, 0, 0, scale);
  rect(
    800 - width / 2,
    0,
    width,
    height,
    grad(0, 0, 0, height, '#308de2', '#ffefba', '#85a540', '#27411b'),
  );
  const skyWidth = Math.max(width, height * 1.35);
  valley(800 - skyWidth / 2, 0, skyWidth, height);
  rect(800 - width / 2, 0, width, height, grad(0, 0, 0, height, '#ffdc9b38', '#fff4c82a', '#4b622b00'));
  for (let i = 0; i < 6; i++) {
    const x = [-112, 306, 774, 930, 1537, 1882][i] + 45 * sin(t * 0.085 + i * 3);
    sprite('cloud', x - 190, base * 0.13 + 28 + (i % 3) * 53, 440 - i * 29, 217 - i * 15);
  }
  halo(155, 106, 395, '#ffdd84', 0.38);
  halo(155, 106, 107, '#fffaad', 0.33);
  oval(155, 106, 35, 35, '#fffef3');
  birds(t, { left: 800 - width / 2, span: width });
  flight(t, width);
  const rise = base * 0.72;
  save(800 - width / 2, rise, 0, width / 1600, 1 + Math.min(0.18, base / 2600));
  if (ready) {
    meadow ??= layer(
      1600,
      710,
      () => {
        c.translate(0, -240);
        hillside();
      },
      1.35,
    );
    c.drawImage(meadow, 0, 240, 1600, 710);
    windmillSails(1255, 443, 0.835, t + 1);
    bunting(761, 539, 849, 515, t);
    bunting(961, 515, 1029, 479, t);
    bunting(1160, 479, 1285, 545, t);
    landmark('gate', 715, 618, 0.46, t, lowFX, still);
    landmark('shop', 905, 598, 0.57, t, lowFX, still);
    landmark('board', 1094, 619, 0.7, t, lowFX, still);
    landmark('smithy', 1320, 646, 0.75, t, lowFX, still);
    landmark('camp', 1404, 850, 0.92, t, lowFX, still);
  }
  end();
  const zoom = Math.min(1.15, width / 1600 + base / 5000);
  save(800 - width / 2, rise + Math.min(100, base * 0.1) - (zoom - 1) * 845, 0, zoom);
  if (ready) {
    ledge ??= layer(605, 310, outcrop, 1.5);
    c.drawImage(ledge, -5, 619, 605, 310);
    save(-5, 619);
    hillsideFlowers(t);
    end();
  }
  save(293, 813, 0, 2.53);
  sentinel(t, still);
  end();
  end();
  const shade = Math.max(179, height - rise - 880);
  if (base > 200) {
    const lip = rise + Math.min(100, base * 0.1) + 879;
    rect(
      800 - width / 2,
      lip - 110,
      width,
      height - lip + 110,
      grad(0, lip - 110, 0, lip, '#202f2000', '#233625'),
    );
  }
  rect(
    800 - width / 2,
    height - shade,
    width,
    shade,
    grad(0, height - shade, 0, height, '#13112600', '#14152964'),
  );
  for (let i = 0; i < (lowFX ? 19 : 55); i++) {
    const x = 800 - width / 2 + ((i * 671 + t * (29 + (i % 7) * 6)) % (width + 50)) - 25;
    const y = ((i * 157 + t * (16 + (i % 5) * 3)) % (height + 70)) - 35 + 18 * sin(t + i);
    save(x, y, t * 1.8 + i, 0.52 + (i % 4) * 0.23, cos(i + 3 * t));
    path('M-7 0Q-2 -6 5 -2Q8 4 -7 0Z', i % 3 ? '#fff8c3db' : '#ffb3b2');
    end();
  }
  end();
}
