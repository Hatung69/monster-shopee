import { c, end, grad, layer, oval, save } from '../core/canvas.js';
import { PI, cos, sin } from '../core/math.ts';
import { session, viewport } from '../game/state.js';

// Two cached light profiles. Screen blending keeps overlapping plumes from clipping.
const lights = new Map();
export function bloom(x, y, rx, ry, angle, strength, gold = false) {
  if (strength <= 0) return;
  if (!lights.has(gold)) {
    lights.set(
      gold,
      layer(256, 256, () => {
        const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
        // A narrow hot core and a broad, faint scattering tail.
        for (let i = 0; i <= 32; i++) {
          const r = i / 32;
          const a = 0.6 * Math.exp(-23 * r * r) + 0.4 * Math.exp(-5.8 * r * r);
          const green = gold ? 216 - 118 * r : 110 - 94 * r;
          g.addColorStop(r, `rgba(255,${Math.round(green)},${gold ? 51 : 8},${a})`);
        }
        c.fillStyle = g;
        c.fillRect(0, 0, 256, 256);
      }),
    );
  }
  save(x, y, angle);
  c.globalAlpha *= strength;
  c.globalCompositeOperation = 'screen';
  c.drawImage(lights.get(gold), -rx, -ry, rx * 2, ry * 2);
  end();
}

// Bend the tip later than the base so each ripple travels up the flame.
function tongue(x, width, height, phase, wind, fill) {
  const bend = width * (0.59 * sin(phase) + 0.27 * sin(phase * 1.87));
  const curl = width * (0.81 * sin(phase - 1.6) + 0.39 * cos(phase * 1.32));
  const tip = x + height * wind + width * (sin(phase - 2.85) + 0.51 * cos(phase * 1.81));
  const neck = x + height * wind * 0.53 + curl;
  const belly = x + bend + height * wind * 0.18;
  c.beginPath();
  c.moveTo(x - width, 0);
  c.bezierCurveTo(
    belly - width * 1.5,
    -height * 0.26,
    neck - width * 0.32,
    -height * 0.39,
    neck - width * 0.4,
    -height * 0.58,
  );
  c.quadraticCurveTo(neck - width * 0.6, -height * 0.76, tip, -height);
  c.bezierCurveTo(
    tip - width * 0.45,
    -height * 0.8,
    neck + width * 0.72,
    -height * 0.69,
    neck + width * 0.48,
    -height * 0.51,
  );
  c.bezierCurveTo(belly + width * 0.85, -height * 0.27, x + width * 1.28, -height * 0.28, x + width, 0);
  c.quadraticCurveTo(x, height * 0.13, x - width, 0);
  c.fillStyle = fill;
  c.fill();
}

// Locations are in the left-facing rig. Flames rise vertically even as bones rotate.
export function blaze(x, y, size, seed, heat, wind = 0.31, fury = false, overdrive = false) {
  if (heat <= 0) return;
  const t = session.time;
  const phase = t * (overdrive ? 9.2 : 7.1 + 0.85 * sin(seed)) + seed;
  const h =
    79 +
    50 * heat +
    (fury ? 44 : 0) +
    (overdrive ? 26 : 0) +
    11 * sin(phase * 0.73) +
    6 * cos(phase * 1.37);
  save(x, y, 0, size * (overdrive ? 1.82 : fury ? 1.66 : 1.23), size * (overdrive ? 1.08 : 1));
  c.globalAlpha *= Math.min(1, heat * 3);
  const tilt = Math.atan(wind + 0.065 * sin(phase));
  const cx = wind * h * 0.39 + 4 * sin(phase - 0.75);
  bloom(cx, -h * 0.39, 108, h * 1.19, tilt, (0.73 + heat * 0.24) * (overdrive ? 1.15 : 1));
  if (!viewport.lowFX || fury)
    bloom(wind * h * 0.72 + 7 * sin(phase - 2.1), -h * 0.72, 53, h * 0.74, tilt, 0.51 + heat * 0.18, overdrive);
  for (const i of [-1, 1, 0]) {
    const length = i ? h * (0.53 + 0.13 * sin(phase + i * 2.4)) : h;
    const outer = overdrive
      ? grad(0, 2, 0, -length, '#ff3a0ce0', '#ff7b18e0', '#ffc433b8', '#ff641509')
      : grad(0, 2, 0, -length, '#d62c11cd', '#ff530cdd', '#ff861aaf', '#ff531509');
    const core = overdrive
      ? grad(0, 1, 0, -length * 0.84, '#ffffff', '#fffbe0', '#ffd44de0', '#ff9b1c1f')
      : grad(0, 1, 0, -length * 0.78, '#fffad2', '#ffed65', '#ffb42cd9', '#ff93191c');
    const w = i ? 8 : 13;
    const drift = wind + i * 0.15;
    const p = phase + 2.1 * i;
    if (!i && !viewport.lowFX)
      tongue(
        0,
        w * 1.47,
        length * 1.04,
        p,
        drift,
        grad(0, 0, 0, -h, '#ff580a58', '#ff6d122c', '#ff700000'),
      );
    tongue(i * 12, w, length, p, drift, outer);
    tongue(i * 12, w * 0.68, length * 0.77, p + 0.47, drift, core);
  }
  tongue(0, overdrive ? 7.5 : 6, h * (overdrive ? 0.44 : 0.33 + 0.09 * sin(phase)), phase + 1, wind, overdrive ? '#ffffff' : '#ffffbd');
  bloom(cx * 0.7, -h * 0.29, 52, h * 0.75, tilt, overdrive ? 1 : 0.88, true);
  if (!viewport.lowFX) {
    for (let j = 0; j < (overdrive ? 6 : fury ? 4 : 2); j++) {
      const u = (t * (1.47 + j * 0.19) + seed * 0.723 + j * j * 0.137 + j * 0.21) % 1;
      const r = (1.62 + 0.55 * cos(seed + j * 3.7)) * sin(PI * u);
      oval(
        14 - j * 11 + wind * h * u + sin(phase - u * 4 + j * 2.3) * 12,
        -h * (0.62 + u * 0.72),
        r,
        2.3 * r,
        overdrive && j % 2 === 0 ? '#fff6bd' : '#ffd64e',
        null,
        1,
        wind,
      );
    }
  }
  end();
}
