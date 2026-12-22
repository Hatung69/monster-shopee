import { customIcon, paintWeapon } from './appearance.js';
import {
  chargeSword,
  chargeAxe,
  crystalArrow,
  emberKatana,
  enamel,
  frostBow,
  greatCrystal,
  greatEdge,
  greatRune,
  quiver,
  roseTalon,
  saya,
  smithy,
  violetMaul,
  chargeShield,
} from './model.js';
import { c, end, grad, halo, layer, line, oval, path, poly, save } from '../core/canvas.js';
import { PI, clamp, cos, floor, max, min, sin } from '../core/math.ts';
import { session, viewport } from '../game/state.js';
import { bow, dualBlades, greatSword, hammer } from '../content/weapons.ts';

// Pre-render only metal and soft color. Flicker, flares, string tension and
// lightning travel in local space every frame, including on a mirrored Hunter.
/** @type {Array<[draw:()=>void,x:number,y:number,width:number,height:number,tint:number,contour:string,glowWidth:number]>} */
const foundry = [
  [
    greatCrystal,
    -75,
    -70,
    337,
    140,
    0,
    `M31 -1L${128 * greatSword.bladeScale} -1 ${161 * greatSword.bladeScale} -3`,
    32,
  ],
  [emberKatana, -77, -72, 289, 139, 1, 'M12 -1Q119 13 167 -17', 19],
  [roseTalon, -62, -65, 207, 125, 2, 'M12 1Q53 5 82 -7', 19],
  [violetMaul, -74, -142, 330, 284, 3, '', 0],
  [frostBow, -66, -134, 130, 268, 4, 'M12 -28L15 -24M12 28L15 24M-25 -87L-22 -80M-25 87L-22 80', 8],
  [chargeSword, -64, -46, 212, 92, 5, 'M14 0L116 0', 22],
  [chargeShield, -88, -96, 176, 192, 5, 'M0 -34L0 34', 68],
  [saya, -34, -34, 208, 68, 1, 'M11 0L125 -5', 8],
  [quiver, -70, -50, 150, 100, 4, 'M31 -12L31 12', 12],
  [() => crystalArrow(1), -18, -26, 150, 52, 4, '', 0],
  [() => crystalArrow(2), -18, -26, 150, 52, 4, '', 0],
  [() => crystalArrow(3), -18, -26, 150, 52, 4, '', 0],
  [chargeAxe, -68, -124, 314, 248, 5, 'M118 -72L168 0 118 72', 36],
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
      if (i >= 9 && i <= 11) {
        halo(100, 0, 25, '#5fd8ff', 0.69);
        halo(10, 0, 22, '#7fdaff', 0.46);
        return;
      }
      if (draw === violetMaul) {
        // Diffuse light from both faces, fading to transparent before the tile boundary.
        for (const side of [-1, 1]) {
          save(hammer.head, side * 56, 0, 1.35, 1);
          const bloom = c.createRadialGradient(0, 0, 0, 0, 0, 78);
          bloom.addColorStop(0, '#dfa7ffa6');
          bloom.addColorStop(0.44, '#b952ff69');
          bloom.addColorStop(0.75, '#8735ef24');
          bloom.addColorStop(1, '#6920da00');
          oval(0, 0, 78, 78, bloom);
          end();
        }
        return;
      }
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
  if (i === 2) c.globalAlpha *= 0.72;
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

function venomCoat(phase, iconMode, stowed) {
  const t = (iconMode ? 0.55 : session.time) + phase;
  const low = viewport.lowFX;
  save();
  c.lineCap = c.lineJoin = 'round';
  // Glossy toxic-violet venom glaze clinging along the curved edge of Rose Talon.
  const ridge = 'M18 7Q53 8 78 -2';
  c.globalAlpha *= stowed ? 0.46 : 0.8;
  path(ridge, null, '#2e0b44', 3.5);
  path(ridge, null, '#a335ff', 2.2);
  path(ridge, null, '#e5b8ff', 0.85);
  const count = iconMode ? 3 : low || stowed ? 2 : 4;
  for (let i = 0; i < count; i++) {
    const f = 0.17 + i * (0.5 / Math.max(1, count - 1));
    const x = 18 + f * 82;
    const y = 7.5 - 19 * f ** 2.3;
    const swell = 0.65 + 0.35 * sin(t * 4.4 + i * 1.9);
    const r = (1.7 + (i % 2) * 0.65) * swell;
    oval(x, y + 1.5, r * 1.25, r, '#9e32ff', '#28093c', 1.2);
    oval(x - r * 0.3, y + 1.1, r * 0.45, r * 0.38, i % 2 ? '#e6ff7a' : '#f4d4ff');
    if (iconMode && i > 0) {
      const drop = 5 + i * 3;
      line([x, y + 2, x, y + drop], '#a335ff', 1.6);
      oval(x, y + drop + 2, 1.9, 2.7, '#b54dff', '#28093c', 1);
    }
  }
  end();
}

function darkAura(power, phase) {
  const time = session.time + phase;
  const count = viewport.lowFX ? 3 : 5;
  // Violet rims catch the light on slow wisps of soot outside the black edge.
  for (let i = 0; i < count; i++) {
    const t = (time * (0.63 + i * 0.055) + i * 0.381) % 1;
    const fade = sin(PI * t);
    const x = 38 + (greatSword.bladeLength - 64) * ((i * 0.381 + t * 0.25) % 1);
    const side = i % 2 ? -1 : 1;
    const width = (51 + 18 * power + i * 3) * (0.72 + fade * 0.28);
    const height = 18 + 23 * t + 7 * power;
    const curl = sin(time * 3 + i * 2.4) * width * 0.19;
    save(x, 0, 0, 1, side);
    c.globalAlpha *= fade * 0.86;
    c.beginPath();
    c.moveTo(-width * 0.65, 7);
    c.bezierCurveTo(-width * 0.2, -4, -width * 0.44 + curl, height, width * 0.63 + curl, height);
    c.bezierCurveTo(width * 0.25 + curl, height * 0.66, width * 0.67, height * 0.28, width, 10);
    c.quadraticCurveTo(width * 0.1, height * 0.44, -width * 0.65, 7);
    c.fillStyle = grad(
      -width * 0.65,
      6,
      width * 0.63 + curl,
      height,
      '#20112d00',
      '#190e26e8',
      '#54287caf',
      '#974bdf00',
    );
    c.fill();
    c.beginPath();
    c.moveTo(-width * 0.22, height * 0.46);
    c.quadraticCurveTo(-width * 0.02 + curl, height * 0.93, width * 0.63 + curl, height);
    c.strokeStyle = grad(
      -width * 0.22,
      10,
      width * 0.63 + curl,
      height,
      '#a15be600',
      '#c190efb9',
      '#b474ff00',
    );
    c.lineWidth = 1.5;
    c.stroke();
    end();
  }
}

function maulEye(level, time) {
  const k = clamp(level / 3);
  const pulse = 0.5 + 0.5 * sin(time * 9);
  const tint = level > 2 ? '#ff194e' : level > 1 ? '#ffb420' : level > 0 ? '#ffedf9' : '#b941ff';
  const flash = sin(PI * (level - floor(level)));
  save(hammer.head, 0);
  halo(0, 0, 40 + 24 * k, tint, 0.21 + 0.34 * k + 0.42 * flash);
  oval(0, 0, 14.9, 14.9, '#230d37');
  save(0, 0, 0, 1, 0.72 + 0.26 * k + 0.02 * pulse);
  const iris = c.createRadialGradient(0, 0, 1, 0, 0, 15);
  iris.addColorStop(0, '#ffffff');
  iris.addColorStop(0.45, k > 0.7 ? '#ffdc99' : '#f471ff');
  iris.addColorStop(0.77, tint);
  iris.addColorStop(1, '#63138c');
  oval(0, 0, 14.7, 14.7, iris);
  for (let i = 0; i < 16; i++) {
    save(0, 0, (i * PI) / 8);
    poly([6, 0, 11 + 2 * sin(17 * i), -1, 9, 1.7], '#fff8ff77');
    end();
  }
  halo(0, 0, 20, '#fff2cc', 0.22 + k * 0.5 + 0.17 * pulse);
  path('M-13 0Q0 -8 13 0Q0 8 -13 0Z', '#170720', '#fff3fc', 1.15);
  oval(-6, -6, 2.4 + k, 2.4 + k, '#ffffff');
  oval(-9, 0, 1.1, 1.1, '#fff7ff');
  end();
  if (level > 0) {
    const r = 15 + 13 * k + 28 * flash;
    save();
    c.globalAlpha *= 0.28 * k + 0.52 * flash;
    poly([-r, -5, -7, -6, 0, -7, 7, -6, r, -5, 0, -4], '#fff5ca');
    end();
    gleam(-6, -6, 2 + 3 * k + 3 * flash, '#fff2d8', time * 0.48);
  }
  end();
}

function liveEdge(id, boost, phase, glow, iconMode) {
  const hue = id === 0 && glow ? glow : metalLayer(id).color,
    t = (iconMode ? 0.52 : session.time) + phase,
    fast = t * 4.6 + id,
    crest = 0.5 + 0.5 * cos(fast),
    length = [greatSword.bladeLength, 171, 106, hammer.head, 92, 112, 0][id];
  save();
  c.lineCap = c.lineJoin = 'round';
  if (id === 0) c.globalAlpha *= iconMode ? 0.24 : min(1, 0.25 + boost);
  // Short, offset discharges avoid drawing an opaque sleeve over the artwork.
  if (id === 2) c.globalAlpha *= 0.74;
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
          length + 60 * cos(a),
          60 * sin(a),
          length + 70 * cos(a + 0.72),
          67 * sin(a + 0.72),
          j,
          hue,
          5.1,
        );
      } else if (id === 6) {
        filament(sign * 9, -5, sign * 26, 11 + 9 * sin(beat), j, hue, 3.4);
      } else {
        const xx = length * (0.35 + 0.28 * j + 0.115 * cos(beat * 0.41)),
          ht = id === 0 ? 9 + 10 * boost : 15;
        const y = id === 2 ? -15 * (xx / length) ** 3 : 0;
        filament(
          xx,
          y + sign * 0.42 * ht,
          xx + 21 + 18 * f,
          y + sign * (ht + 9 + 7 * f),
          j,
          hue,
          id === 0 ? 2.2 + boost * 2 : 4.5,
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
    if (id === 0) y *= 0.32 + boost * 0.45;
    if (id === 1) y -= 18 * (x / 170) ** 4;
    if (id === 2) {
      x *= 0.78;
      y -= 17 * (x / 106) ** 3;
    }
    if (id === 3 || id === 6) {
      const a = j * 2.4 + t * 0.52,
        r = (id === 3 ? 52 : 33) + 17 * f;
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
  if (id === 6) {
    halo(length, -2, 18, hue, 0.24 + 0.26 * crest);
    gleam(length - 3, -4, 3 + 3 * crest + 2 * boost, hue, t * 0.7);
  } else if (id !== 4 && id !== 3) {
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
  if (glow && id !== 4 && id !== 3 && id !== 2) {
    halo(length, 0, 21 + 17 * boost, glow, 0.25 + 0.18 * crest);
    if (id === 0 || id === 1) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha *= 0.6 + 0.29 * crest;
      path(id === 0 ? greatRune : 'M8 10Q110 19 174 -26', null, glow, 1.7 + boost * 1.5);
    }
  }
  end();
}
function arrow(x, y, a, s, glowing, level = 1) {
  save(x, y, a, s);
  const tile = 8 + clamp(level, 1, 3);
  radiate(tile, glowing ? 0.85 : 0);
  if (glowing) {
    const tail = level === 3 ? 49 : 34;
    poly([-tail, 0, -4, -4, 8, 0, -4, 4], grad(-tail, 0, 2, 0, '#73deff00', '#6acfff73', '#dfffffdd'));
  }
  if (glowing && level >= 2) {
    save(0, 0, 0, 0.45);
    filament(-47, 0, 62, 0, 3, '#8aefff', 11);
    filament(62, 0, 153, 0, 7, '#62dbff', 15);
    end();
  }
  solid(tile);
  if (glowing) {
    gleam(107, 0, 1.9 + 0.7 * sin(session.time * 9), '#46ebff');
    if (level >= 2) {
      const phase = session.time * 8;
      for (const pos of level === 3 ? [19, 54, 66] : [23]) {
        const r = 9 + sin(phase + pos) * 1.8;
        oval(pos, 0, 2.5, r, null, '#5fdfff69', 1.7, 0.09);
        oval(pos, 0, 2.5, r, null, '#ecffffdd', 0.61, 0.09);
      }
    }
  }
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
  nocked = true,
) {
  const power = clamp(energy + (glow ? 0.38 : 0) + lv * 0.12, 0, 1.45);
  const tier =
    id !== 0 || !glow
      ? -1
      : glow === greatSword.quickSlashColor
        ? 0
        : greatSword.chargeColors.indexOf(glow, 1);
  if (id === 2) save(0, 0, 0, 1, dualBlades.thickness);
  if (tier < 0) radiate(id, power, phase);
  if (id === 0 && !iconMode && !stowed && power > 0) darkAura(power, phase);
  if (id === 0 && glow && !iconMode) {
    halo(78, 0, 47 + lv * 7, glow, 0.52);
    halo(171, 0, 39 + lv * 6, glow, 0.46);
    if (tier >= 0) halo(greatSword.bladeLength - 6, -3, 37 + lv * 4, glow, 0.52);
  }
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
    if (!stowed && nocked) {
      const scale = draw > 0 ? bow.arrowScale[lv] : 0.99;
      arrow(nock, 0, 0, scale, true, draw > 0 ? lv : 1);
    }
    for (const side of [-1, 1]) gleam(20, side * 23, 2.8 + power * 2.1, '#55faff');
  } else solid(id);
  if (id === 3) maulEye(iconMode ? 0 : lv, iconMode ? 0 : session.time);
  if (id === 2) venomCoat(phase, iconMode, stowed);
  if (tier >= 0) {
    const { core, outer } = greatSword.chargeVfx[tier];
    save();
    c.globalCompositeOperation = 'lighter';
    c.lineJoin = 'round';
    c.globalAlpha *= 0.74 + 0.17 * sin(session.time * 25);
    if (!viewport.lowFX) {
      c.shadowColor = outer;
      c.shadowBlur = 14 + tier * 6;
    }
    path(greatEdge, null, glow, 3.3 + tier);
    c.shadowBlur = 0;
    path(greatEdge, null, core, 1.65 + tier * 0.32);
    end();
  }
  liveEdge(id, power, phase, glow, iconMode);
  if (id === 2) end();
}
function drawChargeShield(s = 1, energy = 0, iconMode = false) {
  save(0, 0, 0, s * 0.72);
  radiate(6, energy);
  solid(6);
  liveEdge(6, energy + 0.25, 1.2, null, iconMode);
  if (!viewport.lowFX || iconMode) {
    const t = iconMode ? 0.65 : session.time;
    save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha *= iconMode ? 0.88 : 0.65 + 0.28 * sin(t * 14);
    // Crisp white-gold lightning radiating from the central diamond core across both serrated wings.
    filament(-48, -32, 0, -2, 3, '#ffe872', 5.2);
    filament(48, -32, 0, -2, 5, '#ffe872', 5.2);
    filament(-46, 36, 0, -2, 6, '#ffd248', 4.4);
    filament(46, 36, 0, -2, 8, '#ffd248', 4.4);
    filament(0, -2, 0, 62, 7, '#ffdc58', 4.6);
    gleam(0, -2, 3.6 + 1.6 * sin(t * 12), '#fff29c', t * 0.8);
    end();
  }
  end();
}
function drawChargeAxe(energy = 0.85, phase = 0) {
  radiate(12, energy, phase);
  solid(12);
  const t = session.time + phase;
  save();
  c.globalCompositeOperation = 'lighter';
  halo(148, 0, 74 + 14 * sin(t * 18), '#ffcf38', 0.48 + 0.24 * energy);
  for (const s of [-1, 1]) {
    // Crackling lightning leaping across the unfolded serrated battle-axe blades & angled phials.
    filament(92, s * 64, 198, s * 86, s > 0 ? 2 : 6, '#ffea74', 6.8);
    filament(148, 0, 152, s * 102, s > 0 ? 4 : 8, '#ffc436', 5.8);
    filament(148, 0, 174, s * 36, s > 0 ? 5 : 9, '#fff29c', 3.8);
  }
  filament(148, 0, 228, 0, 9, '#fff6b2', 4.4);
  gleam(148, 0, 5.2 + 2.2 * sin(t * 15), '#ffe668', t * 1.4);
  end();
}
function accessory(i, x, y, a, s, energy = 0) {
  save(x, y, a, s);
  radiate(i, energy);
  solid(i);
  end();
}
// Miniatures use the same art as the hunter rig, with matching off-hand gear.
function equippedArm(card, ...args) {
  if (card) paintWeapon(card, drawArm, args);
  else drawArm(...args);
}
function illustrate(i, card = undefined) {
  if (customIcon(card)) return;
  save();
  c.lineJoin = 'round';
  const pose = [
    [28, 73, -0.785, 0.405],
    [64, 29, 2.49, 0.46],
    [29, 64, -0.75, 0.62],
    [26, 74, -0.785, 0.397],
    [46, 46, -2.38, 0.47],
    [21, 71, -1.24, 0.47],
  ][i];
  // Pair the katana and saya tip-down, and mirror the rear talon across the tile.
  if (i === 1) accessory(7, 86, 38, 2.375, 0.494);
  if (i === 2) {
    save(100, 0, 0, -1, 1);
    save(...pose);
    equippedArm(card, i, null, 0, 0, 0.49, 0.4, true);
    end();
    end();
  }
  save(...pose);
  equippedArm(card, i, null, 0, 0, 0.46, 0, true);
  end();
  if (i === 4) accessory(8, 71, 69, -0.82, 0.55);
  if (i === 5) {
    save(65, 56, 0.11);
    drawChargeShield(0.68, 0.42, true);
    end();
  }
  end();
}

export { arrow, equippedArm, illustrate, accessory, drawArm, drawChargeShield, drawChargeAxe };
