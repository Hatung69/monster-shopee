import { c, grad, save, end, oval, poly, path, line, halo } from '../core/canvas.js';
import { clamp, smooth } from '../core/math.ts';
import { drawImpact, drawWarning } from './dummy-impact.js';
import { drill } from '../content/training.ts';
import { groundShadow } from '../world/village/art.js';

const edge = '#26191a';
const iron = (r) => grad(-r, 0, r, 0, '#2c262c', '#746c6d', '#f4e5c3', '#8b8279', '#3d3434', '#9e8f7c');
const oak = (r) => grad(-r, 0, r, 0, '#5a2d1b', '#b8763c', '#f5c27b', '#a86130', '#582c1c');
const rim = '#ffd8959e';
function rivet(x, y, r = 4) {
  oval(x, y, r, r, '#3f3136', edge, 1.5);
  oval(x - 1, y - 1, r * 0.68, r * 0.66, '#d2c7ae');
  oval(x - 2, y - 2, r * 0.34, r * 0.34, '#fff6dc');
}
function band(w, y) {
  poly([-w, y - 9, 0, y - 4, w, y - 9, w, y + 6, 0, y + 12, -w, y + 6], iron(w), edge, 2.8);
  line([-w + 3, y - 7, 0, y - 2, w - 3, y - 7], '#fff2c885', 1.4);
  for (const i of [-1, 0, 1]) rivet(i * w * 0.72, y + 4 - Math.abs(i) * 3, 3.4);
}
function springCoil(x, y, u, v, coils = 5, r = 10) {
  save(x, y, Math.atan2(v - y, u - x));
  const len = Math.hypot(u - x, v - y);
  for (let i = 0; i < coils; i++) {
    const cx = ((i + 0.5) * len) / coils;
    oval(cx, 0, len / (coils * 1.9), r, null, edge, 4.4);
    oval(cx, 0, len / (coils * 1.9), r, null, '#8f8b92', 2.2);
    oval(cx - 1, -r * 0.35, len / (coils * 3.8), r * 0.25, '#fff0c888');
  }
  end();
}
function rod(x, y, u, v, w) {
  save(x, y, Math.atan2(y - v, x - u) - Math.PI / 2);
  const h = Math.hypot(u - x, v - y);
  poly([-w, 0, -w, -h, w, -h, w, 0], oak(w), edge, 2.8);
  line([-w * 0.55, -4, -w * 0.55, -h + 4], '#ffe3a862', 2.2);
  for (const j of [-0.25, 0.28, 0.65]) line([w * j, 0, w * j + 1, -h], '#54291d88', 1.5);
  band(w + 2, -13);
  band(w + 2, 12 - h);
  end();
}
function club(glow = 0) {
  path('M-9 32L-11 -46Q-29 -122 -21 -151Q-2 -170 22 -149L25 -121L10 -44L9 32Z', oak(26), edge, 3);
  path('M-16 -144Q-3 -160 14 -146Q2 -152 -13 -138Z', '#ffe3a488');
  for (const x of [-13, -5, 5, 13]) line([x, -148, x * 1.12, -113, x * 0.45, -55], '#5e2f2296', 2);
  for (const k of [-1, 1])
    for (const y of [-128, -96]) {
      poly(
        [k * 18, y - 9, k * 41, y - 6, k * 18, y + 9],
        grad(k * 18, y - 8, k * 40, y + 6, '#e6e2d8', '#8d8882', '#494246'),
        edge,
        2.1,
      );
      line([k * 20, y - 5, k * 37, y - 5], '#fff5d4', 1.4);
    }
  band(26, -122);
  band(17, -64);
  band(13, 27);
  for (let i = 0; i < 4; i++) oval(-2, -12 + i * 8, 18, 7, oak(17), edge, 2);
  oval(11, -8, 8, 15, '#b67444', edge, 2, -0.55);
  if (glow > 0.04) {
    halo(0, -118, 88, '#ff7d24', glow * 0.55);
    halo(0, -122, 42, '#ffe182', glow * 0.45);
  }
}

const ivory = () => grad(-15, 0, 13, 0, '#8d5d38', '#fff0c2', '#cf9c61');
function spike(x, y, r, scale = 1) {
  save(x, y, r, scale);
  path('M-11 2Q-11 -14 2 -32Q5 -16 11 2Q0 7 -11 2Z', ivory(), edge, 2.4);
  path('M-5 -2Q-4 -14 1 -26Q2 -14 0 -1Z', '#fff7dc88');
  end();
}
function maceSpike(size) {
  save(0, 0, 0, size);
  path(
    'M-10 1L-1 -25L10 1Q0 9 -10 1Z',
    grad(-9, 0, 9, 0, '#3d3b48', '#d8dbe3', '#7e8192', '#292633'),
    edge,
    2.6,
  );
  poly([-7, 0, -1, -22, 0, -2], '#fff4d1');
  poly([0, -2, -1, -22, 8, 0], '#535568');
  end();
}

function tailMace(point, joint) {
  save(point.x, point.y, Math.atan2(point.y - joint.y, point.x - joint.x));
  for (let i = -3; i <= 3; i++) {
    const a = (i * Math.PI) / 4;
    save(35 * Math.cos(a), 35 * Math.sin(a), a + Math.PI / 2);
    maceSpike(1);
    end();
  }
  const steel = c.createRadialGradient(-15, -20, 2, -4, -6, 49);
  steel.addColorStop(0, '#fff0c9');
  steel.addColorStop(0.16, '#acaeb8');
  steel.addColorStop(0.47, '#656579');
  steel.addColorStop(0.83, '#292838');
  steel.addColorStop(1, '#554044');
  oval(0, 0, 40, 40, steel, edge, 4);
  path('M-35 -14Q-21 -44 11 -35Q-13 -35 -35 -14Z', '#fff2c3');
  path('M-39 -10Q-2 -2 39 -10L39 6Q0 17 -39 6Z', iron(40), edge, 2.5);
  for (const x of [-31, -12, 12, 31]) rivet(x, 3 - Math.abs(x) * 0.11, 3.6);
  for (const [x, y, a] of [
    [-15, -17, -0.52],
    [19, -14, 0.65],
    [2, 20, 2.91],
  ]) {
    save(x, y, a);
    oval(0, 0, 10, 7, iron(10), edge, 2);
    maceSpike(0.78);
    end();
  }
  end();
}

function dummyShadow(x, points) {
  groundShadow(x + 15, 4, 202, 32, 0.59);
  for (const side of [-1, 1]) {
    groundShadow(x + side * 56, 0, 82, 16, 0.77);
    groundShadow(x + side * 56 - 8, 2, 60, 7, 0.67);
  }
  for (let i = 1; i < points.length; i += 2) {
    const p = points[i];
    const proximity = clamp(1 + (p.y + p.r) / 118);
    groundShadow(x + p.x, 2, 95, 15 + 10 * proximity, 0.09 + 0.42 * proximity);
  }
}

function tail(points) {
  for (let i = points.length - 2; i >= 0; i--) {
    const a = points[i],
      b = points[i + 1];
    save(a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x));
    const r = a.r;
    if (i === points.length - 2) {
      path('M-11 -24L29 -17V17L-11 24Z', iron(25), edge, 2.8);
      path(
        'M-8 -28H11V28H-8Z',
        grad(0, -28, 0, 28, '#4a4350', '#ffebb8', '#8d6040', '#312632'),
        edge,
        2.8,
      );
      rivet(2, -12, 4);
      rivet(2, 12, 4);
    } else {
      spike(14, -r + 3, 0.22 + i * 0.02, (r / 46) * (0.94 + (i % 2) * 0.1));
      // Rounded overlapping wooden armor plates with metallic joint collar and sunset rim light.
      const plate = new Path2D();
      plate.moveTo(-10, -r);
      plate.quadraticCurveTo(14, -r - 4, 36, -b.r - 1);
      plate.quadraticCurveTo(42, 0, 36, b.r + 1);
      plate.quadraticCurveTo(14, r + 4, -10, r);
      plate.quadraticCurveTo(-15, 0, -10, -r);
      plate.closePath();
      c.fillStyle = grad(0, -r, 0, r, '#ffd489', '#bc753a', '#7c4324', '#452417');
      c.fill(plate);
      c.strokeStyle = edge;
      c.lineWidth = 2.8;
      c.stroke(plate);
      // Warm rim-light along top ridge and subtle wood grain.
      line([-5, -r + 4, 14, -r + 2, 32, -b.r + 3], rim, 2.6);
      line([-2, -r * 0.36, 17, -r * 0.28, 29, -r * 0.38], '#5e2e168c', 1.6);
      line([-2, r * 0.36, 16, r * 0.42, 28, r * 0.3], '#3b1f1580', 1.6);
      if (i % 2 === 0) {
        line([28, -b.r + 2, 31, 0, 28, b.r - 2], '#2d2326', 5.4);
        line([28, -b.r + 3, 31, 0, 28, b.r - 3], '#c7b89c', 2);
      }
      if (i < 7) rivet(13, 3, 3.2);
    }
    end();
  }
  tailMace(points.at(-1), points.at(-2));
}
function leg(side) {
  save(56 * side, -39, 0, side, 1);
  oval(0, -23, 30, 44, oak(31), edge, 4, -0.2);
  band(30, 4);
  path('M-29 1Q-52 9 -46 33Q-8 43 46 34Q51 10 22 3Z', oak(47), edge, 4);
  for (const x of [-27, -2, 23]) {
    save(x, 17, 0, side, 1);
    oval(0, 2, 14, 12, oak(14), edge, 2.6);
    path('M-9 1Q-22 7 -24 23Q-6 15 9 15L10 4Q3 -3 -9 1Z', ivory(), edge, 2.7);
    line([-18, 16, -8, 6, 5, 4], '#fff2c2', 2);
    end();
  }
  rivet(0, -1);
  end();
}
function patch(x, y, angle) {
  save(x, y, angle);
  path('M-13 -17L13 -15L15 15L-14 16Z', '#a68c6b', edge, 2);
  for (const k of [-1, 1])
    for (const a of [-9, 0, 9]) {
      line([a - 1, k * 11, a + 2, k * 20], edge, 2.2);
      line([k * 9, a - 2, k * 18, a + 1], edge, 2.2);
    }
  end();
}
function belly() {
  path(
    'M-70 -75Q-118 -24 -91 50Q-66 111 8 99Q96 94 101 11Q111 -81 39 -102Q-25 -123 -70 -75Z',
    oak(103),
    edge,
    4,
  );
  // Warm sunset rim-light across upper barrel torso.
  path('M-64 -70Q-14 -108 42 -94Q-8 -96 -58 -61Z', rim);
  for (let i = -3; i <= 3; i++) {
    const x = i * 23;
    line([x * 0.8, -77, x * 1.2, -20, x * 1.24, 18, x * 0.89, 74], '#542c1bba', 2.5);
    line([x * 0.8 + 4, -76, x * 1.2 + 4, -20, x * 1.24 + 4, 18, x * 0.89 + 3, 73], '#ffdc965c', 2);
  }
  // Iron harness strap across torso for handcrafted construct depth.
  path('M-52 -92Q8 -44 82 26L71 42Q-2 -26 -64 -78Z', iron(80), edge, 2.4);
  for (const [rx, ry] of [
    [-40, -68],
    [12, -20],
    [60, 24],
  ])
    rivet(rx, ry, 3.6);
  save(-27, 11, 0, 0.9, 1);
  oval(0, 0, 62, 62, null, '#411f1488', 5);
  for (let i = 5; i > 0; i--) oval(0, 0, i * 11.7, i * 11.7, i % 2 ? '#be311a' : '#ffe3ad');
  for (const s of [-1, 1]) {
    line([s * 23, 0, s * 69, 0], '#be311a', 7);
    line([0, s * 23, 0, s * 66], '#be311a', 6);
  }
  line([-27, -66, -19, -28, -22, -23, -12, 26, -5, 53], '#51271476', 2);
  end();
  patch(38, -37, -0.35);
  patch(42, 47, 0.23);
  for (let i = 0; i < 5; i++) {
    const x = 77 - Math.abs(2 - i) * 3,
      y = i * 17 - 31;
    for (const s of [-1, 1]) line([x - 6, y - 5 * s, x + 7, y + 5 * s], edge, 3);
  }
}
function horn(x, y, k) {
  save(x, y, 0, k, 1);
  path(
    'M-8 -12Q23 -16 21 -57Q49 -23 23 5L3 17Z',
    grad(4, -45, 26, 9, '#fff0ce', '#ecc992', '#9e7148'),
    edge,
    3,
  );
  path('M5 -17Q19 -14 24 2M15 -25Q28 -24 34 -13M21 -39L31 -37', null, '#85542e', 2);
  save(0, 0, 1.08);
  band(18, 0);
  end();
  end();
}
function head(open, heat) {
  for (const k of [-1, 1]) spike(k * 56, -3, k * 1.1, 1.12);
  path('M-72 0Q-70 -75 0 -72Q74 -76 77 2Q82 69 4 76Q-81 77 -72 0Z', oak(77), edge, 4);
  for (let i = -2; i <= 2; i++) line([i * 19, -58, i * 28, -16, i * 26, 41], '#5a311a9c', 2);
  horn(-55, -36, -1);
  horn(57, -36, 1);
  path('M-74 5Q-31 22 46 4L49 37Q22 74 -44 56Q-74 47 -74 5Z', '#381719', edge, 3);
  oval(-16, 36, 35, 12, '#a53e36');
  for (let i = 0; i < 6; i++) spike(-64 + i * 19, 11 + 4 * Math.sin(i * 0.6), 3.12, i % 5 ? 0.58 : 0.91);
  save(48, 11, -0.07 - open * 0.29);
  for (let i = 0; i < 5; i++)
    spike(-110 + i * 22, 24 + 6 * Math.sin(i * 0.8), -0.13, i % 4 ? 0.48 : 0.87);
  path('M-124 12Q-83 44 -22 18L-8 -8Q13 -20 13 4Q9 50 -63 57Q-122 54 -124 12Z', oak(118), edge, 3);
  for (let i = 0; i < 5; i++)
    line([-106 + i * 18, 29, -102 + i * 19, 43 + 9 * Math.sin(i * 0.7)], '#69391e', 2);
  end();
  rivet(50, 14, 8);
  for (const k of [-1, 1]) {
    save(-17 + k * 32, -19, 0, k, 1);
    oval(0, 0, 18, 15, '#ffe2a4', edge, 3);
    oval(-3, -1, 7, 10, heat ? '#ff5411' : '#341c14');
    oval(-5, -4, 2, 3, '#fff9c6');
    path('M-19 -7L-8 -25L-2 -20L21 -28L26 -14L-15 2Z', oak(23), edge, 3);
    line([-10, -16, 18, -24], '#ffcd80', 2);
    end();
  }
  oval(-24, 2, 3, 4, edge);
  oval(-9, 2, 3, 4, edge);
  path('M-22 -54Q-16 -78 6 -91L12 -58L-10 -49Z', oak(20), edge, 3);
  if (heat) {
    halo(-45, 23, 85, '#ff5b09', heat);
    halo(-49, 23, 40, '#ffb207', heat);
    oval(-49, 23, 13 * heat, 12 * heat, '#fff9a2');
  }
}
function fireball(ball) {
  save(ball.x, ball.y, Math.atan2(ball.vy, ball.vx));
  const r = drill.fireRadius;

  const phase = ball.life * 16;
  halo(-20, 0, 116, '#ff4606', 0.66);
  for (let k = 0; k < 3; k++) {
    save(0, 0, Math.sin(phase + k) * 0.08, 1 - k * 0.19);
    path(
      'M15 -15Q-9 -38 -49 -23Q-73 -17 -106 -28Q-93 -9 -64 -7Q-108 4 -144 -5Q-105 20 -60 14L-84 28Q-39 18 -22 24Q16 35 22 0Z',
      grad(-120, 0, 12, 0, '#ff330000', ['#e6370b', '#ff9613', '#ffe844'][k], '#ffcf36'),
    );
    end();
  }
  for (let i = 0; i < 18; i++) {
    const u = (i * 0.623 + ball.life * 2) % 1;
    const x = -150 + u * 128,
      y = Math.sin(i * 77 + phase * 0.25) * (47 - u * 22);
    oval(x, y, 2 + 6 * u, 1.8 * u, '#ffd362');
  }
  halo(0, 0, 55, '#ffbf20', 0.84);
  oval(0, 0, r, r, '#ff8d0b', '#ff4922', 3);
  oval(2, 0, r * 0.82, r * 0.82, '#ffdb31');
  oval(6, -2, r * 0.57, r * 0.57, '#fffeca');
  end();
}
export function drawDummy(b, d, rig) {
  const t = d.clock;
  const clubTime = d.move === 'club' ? t : 0;
  const release = smooth((clubTime - drill.slam - 0.16) / 0.62);
  const swing = smooth((clubTime - drill.slam + 0.25) / 0.25) - release;
  const raised = smooth(clubTime / (drill.slam - 0.25)) - release;
  const windup = raised * (1 - swing);
  const heat =
    d.move === 'fire' ? smooth(t / drill.launch) * smooth((drill.launch + 0.28 - t) / 0.28) : 0;
  const fireRecoil =
    d.move === 'fire' && t >= drill.launch ? smooth(1 - (t - drill.launch) / 0.34) : 0;
  const torsoAngle = (rig.tilt ?? 0) + windup * 0.13 - swing * 0.11 + heat * 0.08 - fireRecoil * 0.12;
  const torsoDrop = swing * 8 + fireRecoil * 5 - windup * 5;

  dummyShadow(b.x, rig.tail);
  if (d.move === 'club' && t < drill.slam)
    drawWarning(b.x - drill.clubImpact, drill.clubRadius, t / drill.slam);
  save(b.x, 0);
  c.lineJoin = 'round';
  tail(rig.tail);
  leg(-1);
  leg(1);

  save(0, rig.cy + torsoDrop, torsoAngle);
  // Rotate a fixed-length forearm around the elbow. Keep the shoulder planted.
  const angle = -0.21 + 1.14 * raised - 1.4 * swing + (rig.recoil ?? 0) * 0.35;
  const handX = -130 - 68 * Math.cos(angle),
    handY = 2 - 68 * Math.sin(angle);
  rod(-68, -34, -130, 2, 22);
  rod(-130, 2, handX, handY, 20);
  rivet(-130, 2, 14);
  // Aim the lower spike at the warning center, including the body's breathing offset.
  const dx = -drill.clubImpact - handX,
    dy = -rig.cy - handY;
  const spikeX = -38 * 1.38,
    spikeY = -128 * 1.32;
  const contact = Math.atan2(dy, dx) - Math.atan2(spikeY, spikeX) - 2 * Math.PI;
  const scale = 1 + swing * (Math.hypot(dx, dy) / Math.hypot(spikeX, spikeY) - 1);
  // Motion smear arc during the fast downward club slam.
  if (d.move === 'club' && t > drill.slam - 0.22 && t < drill.slam + 0.12) {
    const smear = Math.sin(clamp((t - (drill.slam - 0.22)) / 0.34) * Math.PI);
    save(handX, handY);
    c.globalAlpha *= smear * 0.72;
    c.beginPath();
    c.arc(0, 0, 178, -2.55, -0.95);
    c.strokeStyle = grad(-170, -140, -120, 40, '#fff5c200', '#ffd06b', '#ff7b2400');
    c.lineWidth = 42 * smear;
    c.stroke();
    end();
  }
  save(handX, handY, -0.58 + 0.42 * raised + (contact + 0.16) * swing, 1.38 * scale, 1.32 * scale);
  club(windup * 0.85 + swing * 0.4);
  end();
  save(0, 0, -0.25, 1.09, 0.91);
  belly();
  end();
  const reach = Math.sin(rig.cy * 0.67) * 5 + (rig.recoil ?? 0) * 14;
  rod(72, -44, 102, 7, 25);
  rod(102, 7, 17 + reach, 42, 22);
  rivet(102, 7, 16);
  save(76, -44, 0.25);
  oval(0, 0, 34, 33, oak(34), edge, 4);
  spike(-6, -26, -0.25, 1.09);
  spike(23, -19, 0.55, 0.95);
  rivet(0, 0, 7);
  end();
  save(5 + reach, 44, 0.33);
  oval(0, 0, 38, 27, oak(38), edge, 3);
  for (const y of [-19, 1, 21]) {
    save(-21, y, y * 0.014);
    oval(0, 0, 18, 11, oak(18), edge, 2);
    path('M-10 -7Q-39 -9 -38 18Q-27 8 -8 8Q-3 2 -10 -7Z', ivory(), edge, 2.5);
    end();
  }
  end();
  // Coiled mechanical neck spring links torso and head, compressing during fire windup.
  const headX = rig.hx + heat * 12 - fireRecoil * 14;
  const headY = rig.hy - rig.cy + heat * 6;
  springCoil(-22, -62, headX + 26, headY + 34, 5, 11);
  save(headX, headY, -0.14 + (rig.headKick ?? 0) + heat * 0.18 - fireRecoil * 0.22);
  head(0.19 + heat * 0.85 + fireRecoil * 0.35, heat);
  end();
  if (heat > 0) {
    halo(-135 + heat * 10, -52 + heat * 4, 145, '#ff6c14', heat * 0.7);
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4 + t * 3.8,
        r = 12 + ((i * 0.61 + 1 - ((t * 1.4) % 1)) % 1) * 76;
      oval(-135 + Math.cos(a) * r, -52 + Math.sin(a) * r, heat * 3.4, heat * 2.2, '#ffe174');
    }
  }
  if (fireRecoil > 0.05) {
    save(-142, -52, 0, 0.45, 1);
    c.globalAlpha *= fireRecoil;
    oval(0, 0, 22 + (1 - fireRecoil) * 74, 22 + (1 - fireRecoil) * 74, null, '#ffdf88', 5 * fireRecoil);
    end();
  }
  if (b.blink > 0) {
    halo(-19, 0, 118, '#fff8da', 0.52);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + b.reaction * 9;
      const dist = 24 + (1 - clamp(b.blink * 5)) * 78;
      save(-16 + Math.cos(a) * dist, -12 + Math.sin(a) * dist, a);
      poly([-5, -2, 5, 0, -4, 3], i % 2 ? '#ffe39a' : '#c68346', edge, 1);
      end();
    }
  }
  end();
  end();
  for (const impact of d.impacts) drawImpact(impact);
  if (d.fireball) fireball(d.fireball);
}
