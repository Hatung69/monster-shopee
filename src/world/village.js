import {
  c,
  save,
  end,
  oval,
  path,
  poly,
  grad,
  halo,
  DISPLAY_FONT,
  label,
  line,
  rect,
} from '../core/canvas.js';
import { stations, villageMap } from '../content/village.ts';
import { solo } from '../game/solo.ts';
import { facade, sprite, groundShadow, stoneBase } from './village/art.js';
import { sky } from './village/sky.js';
import { trees, landscape } from './village/land.js';
import { shop, board } from './village/market.js';
import { forge } from './village/smith.js';
import { gate, camp, training } from './village/outskirts.js';

const ink = '#33191b';

const buildings = {
  gate: { bounds: [23, 289, 264, 238], width: 158, animate: gate },
  shop: { bounds: [339, 348, 218, 183], width: 118, animate: shop },
  board: { bounds: [570, 276, 248, 258], width: 178, animate: board },
  smithy: { bounds: [824, 325, 268, 204], width: 134, animate: forge },
  camp: { bounds: [1264, 295, 295, 234], width: 130, animate: camp },
  training: { bounds: [1606, 258, 248, 249], width: 144, animate: training },
};

function softShadow(x, y, rx, ry) {
  groundShadow(x + rx * 0.2, y + 1, rx * 1.4, ry * 1.6, 0.24);
  groundShadow(x, y, rx, ry, 0.42);
}

// Warm wrought-iron village street lantern connecting the stations along the promenade.
function lanternPost(x, y, t, low, phase) {
  save(x, y);
  softShadow(0, 1, 18, 4.4);
  poly(
    [-4, 0, -2.5, -104, 2.5, -104, 4, 0],
    grad(-4, 0, 4, 0, '#9a653d', '#4f322a', '#2b1c20'),
    ink,
    1.3,
  );
  stoneBase();
  path('M0 -102Q16 -113 23 -96', null, '#382a34', 3.4);
  path('M0 -102Q16 -113 23 -96', null, '#b39582', 1.15);
  save(23, -96, Math.sin(t * 2.0 + phase) * 0.085);
  line([0, 0, 0, 8], ink, 1.5);
  sprite('lamp', -11, 1, 22, 22);
  const pulse = 0.85 + 0.15 * Math.sin(t * 5.2 + phase);
  halo(0, 15, low ? 24 : 42, '#ffbe3d', 0.44 * pulse);
  end();
  if (!low) {
    save(21, 3, 0, 1, 0.22);
    halo(0, 0, 62, '#ffd466', 0.24);
    end();
  }
  end();
}

// Festive guild bunting draped between the central plaza stations.
export function bunting(x1, y1, x2, y2, t) {
  const colors = ['#d93c26', '#f2b83b', '#2e8259', '#e8682c', '#3b79a8'];
  const count = Math.max(5, Math.floor(Math.abs(x2 - x1) / 26));
  const sag = 24;
  c.beginPath();
  c.moveTo(x1, y1);
  c.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag, x2, y2);
  c.strokeStyle = '#5c3420';
  c.lineWidth = 1.6;
  c.stroke();

  for (let i = 1; i < count; i++) {
    const u = i / count;
    const inv = 1 - u;
    const px = inv * inv * x1 + 2 * inv * u * ((x1 + x2) / 2) + u * u * x2;
    const py = inv * inv * y1 + 2 * inv * u * ((y1 + y2) / 2 + sag) + u * u * y2;
    const sway = Math.sin(t * 3.1 + i * 0.9) * 0.14;
    save(px, py, sway);
    poly([-6.5, 0, 6.5, 0, 0, 15], colors[i % colors.length], '#45221b', 0.9);
    line([-4.5, 2.2, 4.5, 2.2], '#ffe59c88', 0.9);
    end();
  }
}

// Animated spinning wet grindstone wheel in timber water trough beside Smithy!
function grindstoneWheel(x, y, t, low) {
  save(x, y);
  softShadow(2, 1.5, 32, 6.0);
  // Timber A-frame legs & iron axle bracket.
  poly([-20, 0, -14, -25, -8, -25, -13, 0], grad(-18, -24, -8, 0, '#b5723c', '#5e321c'), ink, 1.3);
  poly([20, 0, 14, -25, 8, -25, 13, 0], grad(8, -24, 18, 0, '#a66432', '#522b19'), ink, 1.3);

  // Spinning wet stone wheel with radial wear grain.
  save(0, -24, -t * 1.45);
  oval(0, 0, 15, 15, grad(-12, -12, 12, 12, '#f8dbab', '#a99987', '#594641'), ink, 1.5);
  for (let i = 0; i < 45; i++) {
    const a = i * 2.4,
      radius = 5 + ((i * 7.31) % 9);
    save(Math.cos(a) * radius, Math.sin(a) * radius, a);
    oval(0, 0, 0.32, 0.45 + (i % 3) * 0.4, i % 3 ? '#4f352944' : '#ffefc999');
    end();
  }
  oval(0, 0, 13, 13, null, '#fff6ce99', 0.7);
  oval(0, 0, 4.2, 4.2, '#4a3d42', ink, 1.2);
  oval(0, 0, 1.6, 1.6, '#d6b478');
  end();

  // Wooden water trough cradling the lower stone + shimmering water surface.
  poly(
    [-19, -15, 19, -15, 16, -4, -16, -4],
    grad(-18, -15, 18, -4, '#c77f42', '#7a4224', '#4d2618'),
    ink,
    1.35,
  );
  line([-16, -13, 16, -13], '#7de0f5aa', 2);

  // Tiny sparkling water droplets & mist lifting off the spinning stone.
  if (!low) {
    for (let i = 0; i < 4; i++) {
      const u = (t * 1.6 + i * 0.27) % 1;
      const dx = 11 + u * 12;
      const dy = -26 - u * 10 + u * u * 16;
      c.globalAlpha = 0.75 * (1 - u);
      oval(dx, dy, 1.3, 1.3, '#d6fbff');
    }
    c.globalAlpha = 1;
  }
  end();
}

// Environmental storytelling vignettes connecting stations into a bustling hunter base.
function streetProps(view, t, low) {
  const y = villageMap.groundY - 12;

  // 1. Directional village signpost (Gate <-> Shop)
  if (345 > view.left - 70 && 345 < view.left + view.span + 70) {
    save(345, y);
    softShadow(2, 1, 18, 4.0);
    sprite('arrows', -25, -64, 50, 65);
    end();
  }

  // 2. Upgraded provision crates, banded barrel & sack beside Shop
  if (670 > view.left - 80 && 670 < view.left + view.span + 80) {
    softShadow(670, y, 39, 7);
    sprite('supplies', 635, y - 54, 70, 57);
  }

  // 3. Hunter's Trophy Rack beside Hunt Board (glows when wins > 0)
  if (1094 > view.left - 70 && 1094 < view.left + view.span + 70) {
    const wins = solo.profile.hunts.won;
    save(1094, y);
    softShadow(2, 1.5, 28, 5.5);
    sprite('catBoard', -22, -54, 44, 55);
    if (wins > 0 && !low) halo(0, -37, 26, '#ffba38', 0.35 + 0.1 * Math.sin(t * 3.5));
    end();
  }

  // 4. Upgraded animated spinning wet grindstone beside Smithy
  if (1154 > view.left - 70 && 1154 < view.left + view.span + 70) {
    grindstoneWheel(1154, y, t, low);
  }

  // 5. Stacked Firewood Logs (Smithy <-> Campsite)
  if (1446 > view.left - 70 && 1446 < view.left + view.span + 70) {
    save(1446, y);
    softShadow(2, 1.5, 28, 5.2);
    sprite('logs', -21, -34, 42, 36);
    end();
  }

  // 6. Warm street lanterns spaced cleanly between stations.
  for (const [lx, phase] of [
    [372, 0.4],
    [712, 1.6],
    [1118, 2.7],
    [1472, 3.9],
    [1922, 5.1],
  ]) {
    if (lx > view.left - 80 && lx < view.left + view.span + 80) {
      lanternPost(lx, y + 2, t, low, phase);
    }
  }

  // 7. Festive bunting over the central market & guild plaza.
  if (720 > view.left - 180 && 540 < view.left + view.span + 180) {
    bunting(605, 305, 745, 286, t);
  }
  if (1220 > view.left - 180 && 1000 < view.left + view.span + 180) {
    bunting(1045, 286, 1185, 315, t);
  }
}

// The board is raised behind the roof ridge. The camp plaque hangs from the spear collars.
function supports(station, width) {
  const [x, y] = station.localSign;
  save(x, y);
  for (const side of [-1, 1]) {
    const u = side * width * 0.24;
    const bottom = station.id === 'board' ? 90 : 28;
    save(u, 0);
    rect(-4, 10, 8, bottom - 10, grad(-4, 0, 4, 0, '#4e2616', '#ae5d28', '#693419'));
    line([-4, 10, -4, bottom, 4, bottom, 4, 10], ink, 1.2);
    line([-2, 19, -2, bottom - 3], '#ffc67599', 0.8);
    if (bottom > 28) {
      save(0, 0, 0, side, 1);
      path('M-22 15L-14 15L0 35L0 44Z', grad(0, 20, 0, 42, '#d48a41', '#663018'), ink, 1.2);
      for (const v of [22, 39]) {
        rect(-5, v, 10, 4, grad(-5, 0, 5, 0, '#693e25', '#ffcf6a', '#7e3a1b'));
        line([-5, v + 4, 5, v + 4], ink, 1);
      }
      end();
    }
    end();
  }
  end();
}

export function villageReturnGate() {
  const gate = buildings.training;
  const station = stations.find((s) => s.id === 'training');
  sprite('training', ...gate.bounds);
  sign({ ...station, name: 'Village' }, gate.width, 0, 0);
}

function sign(station, width, light, t) {
  const [x, y] = station.localSign;
  const half = width / 2;
  const open = station.active;
  const h = 18;

  save(x, y);
  if (station.id === 'training') {
    // Hang the sign from two hemp loops wrapped over the crossbar.
    for (const side of [-1, 1]) {
      save(side * 49, 0, 0, side, 1);
      for (let i = -1; i <= 1; i++) {
        const u = i * 3.3;
        line([u + 1, -80, u - 1, -45], ink, 4.4);
        line([u + 1, -80, u - 1, -45], '#c7843c', 2.8);
        line([u + 0.4, -80, u - 1.6, -45], '#ffe197', 1);
      }
      line([0, -47, 0, -12], ink, 5.4);
      line([0, -47, 0, -12], '#b57031', 3.4);
      for (let v = -47; v < -12; v += 3) line([-1.6, v, 1.6, v + 1.7], '#ffe19a', 1.2);
      end();
    }
  }
  if (station.id === 'camp') {
    const sway = Math.sin(t * 1.7) * 1.25;
    for (const side of [-1, 1]) {
      const anchor = 30 * side;
      save(anchor, -38, -side * 0.86);
      oval(0, 0, 5.8, 2.8, '#975427', ink, 1);
      line([-4, -0.7, 3, -0.7], '#ffe296', 1.3);
      end();
      for (let i = 0; i < 6; i++) {
        const x = anchor + ((side * 6 + sway) * i) / 5;
        const y = -37 + i * 4.15;
        const w = i % 2 ? 0.95 : 2.15;
        oval(x, y, w, 3.1, null, ink, 2.4);
        oval(x, y, w, 3.1, null, '#ce9d57', 1.1);
        oval(x - w, y - 1, 0.6, 1, '#fff5bb');
      }
    }
    c.translate(sway, 0);
  }
  if (light) halo(0, 0, half * 1.32, open ? '#ffe074' : '#e6c88a', light * (open ? 0.42 : 0.24));

  sprite('plaque', -half, -22, width, 46);
  if (station.id === 'camp') {
    for (const side of [-1, 1]) {
      oval(side * 36, -12, 2.5, 2.5, '#8f5c31', ink, 1);
      line([side * 36, -19, side * 36, -12], ink, 2.9);
      line([side * 36, -19, side * 36, -12], '#ffe7a0', 1.2);
    }
  }
  if (station.id === 'training') {
    for (const side of [-1, 1]) {
      save(side * 49, -11);
      oval(0, 0, 3.4, 3.4, '#4a2214', '#f3b851', 1.1);
      line([0, -9, 0, 0], ink, 5);
      line([0, -9, 0, 0], '#de9f58', 3.3);
      for (const y of [-8, -5, -2]) line([-1.3, y, 1.2, y + 1], '#fff0ad', 0.85);
      end();
    }
  }
  label(
    station.name.toUpperCase(),
    0,
    3.8,
    16,
    light ? '#fffee2' : open ? '#ffefc4' : '#f2dfba',
    'center',
    '400 ',
    DISPLAY_FONT,
    2.2,
  );

  if (light && open) {
    save(half - 14, -h + 6, t * 1.4);
    c.globalAlpha = light;
    path('M0 -7.5L1.6 -1.6L7.5 0L1.6 1.6L0 7.5L-1.6 1.6L-7.5 0L-1.6 -1.6Z', '#fffde0');
    end();
  }
  end();
}

// The overlook uses the street models without interaction signs or selection outlines.
export function landmark(id, cx, foot, scale, t, low, still) {
  const {
    bounds: [x, y, w, h],
    animate,
  } = buildings[id];
  save(cx, foot, 0, scale);
  save(-x - w / 2, -y - h);
  groundShadow(x + w / 2, y + h, w * 0.72, 23, 0.62);
  facade(id, x, y, w, h, 0);
  animate(t, low, still, 0);
  end();
  end();
}

export function paintStreet(view, time, low, still, highlights) {
  const t = still ? 0 : time;
  sky(view, t, low);
  trees(view, t);
  landscape(view, t);
  streetProps(view, t, low);

  for (const station of stations) {
    const { id, area } = station;
    if (area[2] + 80 < view.left || area[0] - 60 > view.left + view.span) continue;
    const { bounds, width, animate } = buildings[id];
    const [x, y, w, h] = bounds;
    save(station.x, station.y, 0, station.scale);
    save(-station.pivot[0], -station.pivot[1]);
    const light = still ? highlights.get(id) : highlights.get(id) * (0.92 + 0.08 * Math.cos(t * 4));

    groundShadow(x + w * 0.59, y + h + 3, w * 0.7, 23, 0.25);
    groundShadow(x + w * 0.5, y + h - 2, w * 0.57, 13, 0.5);
    save(x + w * 0.5, y + h - 2, 0, 1, 0.19);
    if (light)
      halo(
        0,
        28,
        w * 0.62,
        station.active ? '#ffd23e' : '#e8cb7d',
        light * (station.active ? 0.85 : 0.52),
      );
    end();
    if (id !== 'camp' && id !== 'training') supports(station, width);
    facade(id, x, y, w, h, light);
    animate(t, low, still, light);
    sign(station, width, light, t);
    end();
    end();
  }
}
