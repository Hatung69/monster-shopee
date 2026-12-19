import {
  azureSword,
  crystalArrow,
  emberKatana,
  enamel,
  frostBow,
  greatCrystal,
  quiver,
  roseTalon,
  saya,
  smithy,
  violetMaul,
  wardShield,
} from './model.js';
import { c, end, halo, layer, line, path, poly, save } from '../core/canvas.js';
import { PI, clamp, cos, floor, max, min, sin } from '../core/math.ts';
import { session, viewport } from '../game/state.js';

// Pre-render only metal and soft color. Flicker, flares, string tension and
// lightning travel in local space every frame, including on a mirrored Hunter.
/** @type {Array<[draw:()=>void,x:number,y:number,width:number,height:number,tint:number,contour:string,glowWidth:number]>} */
const foundry = [
  [greatCrystal, -75, -70, 282, 140, 0, 'M31 -1L128 -1 161 -3', 39],
  [emberKatana, -77, -72, 289, 139, 1, 'M12 -1Q119 13 167 -17', 19],
  [roseTalon, -62, -65, 207, 125, 2, 'M12 1Q60 4 97 -16', 26],
  [violetMaul, -63, -104, 286, 208, 3, 'M116 -41L116 41', 66],
  [frostBow, -66, -134, 130, 268, 4, 'M12 -28L15 -24M12 28L15 24M-25 -87L-22 -80M-25 87L-22 80', 8],
  [azureSword, -64, -57, 223, 114, 5, 'M18 0L103 0', 25],
  [wardShield, -74, -74, 148, 148, 5, 'M0 -18L0 17', 60],
  [saya, -34, -34, 208, 68, 1, 'M11 0L125 -5', 8],
  [quiver, -70, -50, 150, 100, 4, 'M31 -12L31 12', 12],
  [crystalArrow, -18, -26, 150, 52, 4, 'M94 0L103 0', 10],
];
function metalLayer(i) {
  if (smithy[i]) return smithy[i];
  const [draw, x, y, w, h, tint, contour, width] = foundry[i],
    color = enamel[tint],
    res = 3;
  const skin = layer(
    w,
    h,
    () => {
      c.translate(-x, -y);
      c.lineJoin = 'round';
      c.lineCap = 'round';
      draw();
    },
    res,
  );
  const aura = layer(
    w,
    h,
    () => {
      c.translate(-x, -y);
      c.lineCap = 'round';
      // Cast from outside the tile, so the hard-edged source cannot
      // appear as a colored capsule past a sword tip or a hammer spike.
      c.translate(-2 * w, 0);
      c.shadowOffsetX = 4 * w;
      c.shadowColor = color;
      for (const [soft, sw, opacity] of [
        [33, 1.14, 0.86],
        [18, 1.05, 0.78],
        [9, 0.95, 0.75],
      ]) {
        c.shadowBlur = soft * 2;
        c.globalAlpha = opacity;
        path(contour, null, color, width * sw);
      }
    },
    2,
  );
  return (smithy[i] = { skin, aura, x, y, w, h, color });
}
function radiate(i, energy = 0, phase = 0) {
  let { aura, x, y, w, h } = metalLayer(i);
  save();
  c.globalAlpha *= min(0.99, 0.77 + energy * 0.19 + 0.09 * sin(3.7 * session.time + phase + i));
  c.drawImage(aura, x, y, w, h);
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= 0.41 + 0.21 * energy;
  c.drawImage(aura, x, y, w, h);
  end();
}
function solid(i) {
  const { skin, x, y, w, h } = metalLayer(i);
  c.drawImage(skin, x, y, w, h);
}
function gleam(x, y, r, tint, turn = 0) {
  save(x, y, turn, r * 0.1);
  halo(0, 0, 29, tint, 0.61);
  path('M0 -12L2 -2 8 0 2 2 0 12 -2 2 -8 0 -2 -2Z', '#fffffc');
  end();
}
function filament(x, y, u, v, k, hue, magnitude = 6) {
  const t = floor(session.time * 14) + k,
    dx = u - x,
    dy = v - y,
    l = max(0.01, Math.hypot(dx, dy)),
    p = [x, y];
  for (let i = 1; i <= 6; i++) {
    const f = i / 7,
      z = sin((t + 5) * 18.374 + i * 20.46) * magnitude * sin(f * PI);
    p.push(x + dx * f - (dy * z) / l, y + dy * f + (dx * z) / l);
  }
  p.push(u, v);
  line(p, hue + '58', 6.3);
  line(p, hue, 2.35);
  line(p, '#fffbe9', 1.04);
  line(
    [p[6], p[7], p[6] + dx * 0.11 + 3, p[7] + dy * 0.1 - 4, p[6] + dx * 0.36, p[7] + dy * 0.31 - 11],
    hue,
    1.24,
  );
}
function forgeFire(t, energy) {
  // Curl the flame along the cutting edge; keep the steel outline legible.
  for (let i = 0; i < 9; i++) {
    const f = (0.32 * t + i * 0.403) % 1,
      x = 14 + 148 * f,
      y = 3 - 23 * f ** 4,
      side = i % 3 === 1 ? 1 : -1;
    const k = (0.82 + 0.18 * sin(i * 2.12 + t * 10)) * sin(f * PI);
    save(
      x,
      y,
      Math.atan(-0.61 * f ** 3),
      (0.77 + 0.39 * energy) * k + 0.02,
      side * (0.83 + 0.31 * energy + 0.56 * sin(i * 9.27) ** 2) * k + 0.02,
    );
    path(
      'M-22 1C-15 4 -8 10 -14 15Q-7 16 -1 11C-1 23 15 20 19 37C31 21 12 21 22 13Q13 13 13 18Q4 8 28 2L6 0Z',
      '#ff331bcd',
    );
    path('M-13 4C-7 5 -4 11 2 9Q1 14 16 20L19 27Q22 22 15 17Q6 8 18 4L4 1Z', '#ff9715');
    path('M-5 4Q7 4 10 15L17 18Q10 15 10 8L15 3Z', '#fff7a4');
    end();
  }
}
function liveEdge(id, boost, phase, glow, iconMode) {
  const hue = metalLayer(id).color,
    t = (iconMode ? 0.52 : session.time) + phase,
    fast = t * 4.6 + id,
    crest = 0.5 + 0.5 * cos(fast),
    length = [168, 171, 106, 116, 92, 112, 0][id];
  save();
  c.lineCap = c.lineJoin = 'round';
  // Short, offset discharges avoid drawing an opaque sleeve over the artwork.
  if (id !== 1 && id !== 4) {
    const n = id === 3 ? 3 : 2;
    for (let j = 0; j < n; j++) {
      const sign = j === 0 ? -1 : 1,
        beat = t * (id === 2 ? 10 : 7.7) + 1.3 * j + id * 3.4;
      const f = 0.5 + 0.5 * sin(beat);
      save();
      c.globalAlpha *= iconMode ? 0.86 : min(1, 0.07 + 0.98 * f * f + 0.17 * boost);
      if (id === 3) {
        const a = beat * 0.22 + j * 2.094;
        filament(
          116 + 26 * cos(a),
          34 * sin(a),
          116 + 50 * cos(a + 0.94),
          61 * sin(a + 0.94),
          j,
          hue,
          5.1,
        );
      } else if (id === 6) {
        filament(sign * 9, -5, sign * 26, 11 + 9 * sin(beat), j, hue, 3.4);
      } else {
        const xx = length * (0.35 + 0.28 * j + 0.115 * cos(beat * 0.41)),
          ht = id === 0 ? 24 : 15;
        const y = id === 2 ? -15 * (xx / length) ** 3 : 0;
        filament(
          xx,
          y + sign * 0.42 * ht,
          xx + 21 + 18 * f,
          y + sign * (ht + 9 + 7 * f),
          j,
          hue,
          id === 0 ? 6 : 4.5,
        );
      }
      end();
    }
  }
  const count = iconMode ? 3 : viewport.lowFX ? 4 : 8;
  for (let j = 0; j < count; j++) {
    const f = (t * (0.51 + 0.12 * sin(j * 7)) + 0.618 * j) % 1,
      dir = j % 2 ? -1 : 1,
      k = sin(PI * f);
    let x = (0.15 + 0.78 * ((j * 0.368 + 0.3) % 1)) * length + f * 13,
      y = dir * (10 + f * 20);
    if (id === 0) y *= 1.26;
    if (id === 1) y -= 18 * (x / 170) ** 4;
    if (id === 2) y -= 17 * (x / 106) ** 3;
    if (id === 3 || id === 6) {
      const a = j * 2.4 + t * 0.52,
        r = (id === 3 ? 41 : 33) + 17 * f;
      x = length + cos(a) * r;
      y = sin(a) * r * 1.22;
    }
    if (id === 4) {
      x = -22 + dir * (6 + f * 24);
      y = -83 + ((j * 0.612 + f * 0.23) % 1) * 166;
    }
    save(x, y, t + j);
    c.globalAlpha *= k;
    let s = (1 + 0.52 * boost) * (0.74 + 0.5 * k);
    if (j % 4 === 0) gleam(0, 0, 2.9 * s, hue, 0.5);
    else {
      poly([0, -2.61 * s, 1.3 * s, 0, 0, 2.61 * s, -1.3 * s, 0], '#fffcee', hue, 0.9);
    }
    end();
  }
  if (id === 3 || id === 6) {
    halo(length, id === 3 ? 0 : -2, id === 3 ? 26 : 18, hue, 0.24 + 0.26 * crest);
    gleam(length - 3, -4, 3 + 3 * crest + 2 * boost, hue, t * 0.7);
  } else if (id !== 4) {
    let u = (t * 0.53 + 0.17 * id) % 1;
    let px = length * (0.22 + 0.76 * u),
      py =
        id === 1
          ? 3 - 23 * (px / length) ** 4
          : id === 2
            ? -18 * (px / length) ** 3
            : id === 0
              ? -5
              : -4;
    gleam(px, py, (1 + 6 * sin(u * PI) ** 3) * (1 + 0.28 * boost), hue, 0.34 * t);
  }
  if (glow && id !== 4) {
    halo(length, 0, 21 + 17 * boost, glow, 0.25 + 0.18 * crest);
    if (id === 0 || id === 1) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha *= 0.6 + 0.29 * crest;
      path(
        id === 0 ? 'M14 8L47 12 66 13 103 11 109 8 135 9 168 -3' : 'M8 10Q110 19 174 -26',
        null,
        glow,
        1.7 + boost * 1.5,
      );
    }
  }
  end();
}
function arrow(x, y, a, s, glowing) {
  save(x, y, a, s);
  radiate(9, glowing ? 0.85 : 0);
  solid(9);
  if (glowing) gleam(100, 0, 3.1 + sin(session.time * 9), '#46ebff');
  end();
}
function drawArm(
  id,
  glow = null,
  lv = 0,
  draw = 0,
  energy = 0,
  phase = 0,
  iconMode = false,
  stowed = false,
) {
  const power = clamp(energy + (glow ? 0.38 : 0) + lv * 0.12, 0, 1.45);
  radiate(id, power, phase);
  if (id === 1) forgeFire(iconMode ? 0.48 : session.time, power);
  if (id === 4) {
    save();
    const nock = -30 - 39 * draw;
    const cord = [-25, -85, nock, 0, -25, 85];
    line(cord, '#1adfff32', 12 + draw * 6);
    line(cord, '#09eaff59', 8 + draw * 4);
    line(cord, '#00bddd80', 5.1 + draw * 2);
    line(cord, '#0477a7', 2.65);
    line(cord, '#adffff', 1.5 + draw * 0.61);
    if (draw > 0.12) filament(-25, -85, nock, 0, 3, '#25eaff', 2.4);
    end();
    solid(4);
    if (!stowed) {
      arrow(nock, 0, 0, 0.99, true);
      if (draw > 0.04)
        halo(nock + 96, 0, 14 + 15 * draw, '#3dfbff', 0.34 + 0.22 * sin(session.time * 8));
    }
    for (const side of [-1, 1]) gleam(20, side * 23, 2.8 + power * 2.1, '#55faff');
  } else solid(id);
  liveEdge(id, power, phase, glow, iconMode);
}
function buckler(s = 1, energy = 0, iconMode = false) {
  save(0, 0, 0, s);
  radiate(6, energy);
  solid(6);
  liveEdge(6, energy, 1.2, null, iconMode);
  end();
}
function accessory(i, x, y, a, s, energy = 0) {
  save(x, y, a, s);
  radiate(i, energy);
  solid(i);
  end();
}
// Miniatures use the same art as the hunter rig, with matching off-hand gear.
function illustrate(i) {
  save();
  c.lineJoin = 'round';
  const pose = [
    [33, 67, -0.785, 0.471],
    [29, 69, -0.67, 0.465],
    [38, 65, -1.845, 0.554],
    [24, 76, -0.785, 0.46],
    [47, 47, -2.34, 0.45],
    [26, 67, -1.571, 0.513],
  ][i];
  if (i === 1) accessory(7, 86, 46, 2.365, 0.476);
  if (i === 2) {
    save(75, 61, -2.175, 0.542);
    drawArm(i, null, 0, 0, 0.49, 0.4, true);
    end();
  }
  save(...pose);
  drawArm(i, null, 0, 0, 0.46, 0, true);
  end();
  if (i === 4) accessory(8, 70, 69, -0.91, 0.52);
  if (i === 5) {
    save(69, 52);
    buckler(0.659, 0.44, true);
    end();
  }
  end();
}

export { arrow, illustrate, accessory, drawArm, buckler };
