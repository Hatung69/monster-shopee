import { c, grad, save, end, oval, poly, path, line, halo } from '../core/canvas.js';
import { clamp, smooth } from '../core/math.ts';
import { viewport } from '../game/state.js';

export function drawWarning(x, radius, progress) {
  save(x, 0);
  const pulse = smooth(progress);
  c.globalAlpha *= 0.58 + 0.42 * pulse;
  halo(0, 0, radius * 0.9, '#ff451c', 0.24 * pulse);
  oval(0, 0, radius, 21, grad(0, -21, 0, 21, '#ff3519a6', '#c7212440', '#f54526c8'), '#ff4326', 3.2);
  oval(0, 0, radius - 4, 18, null, '#ffe3be', 1.6);
  const closing = 1 - pulse * 0.88;
  oval(0, 0, radius * closing, 18 * closing, null, '#ffe09e', 2.4);
  for (const side of [-1, 1]) {
    save(0, 0, 0, side, 1);
    const a = 66 - pulse * 48;
    poly([a - 10, 0, a + 5, -7, a + 1, 0, a + 5, 7], '#fff2c4');
    end();
  }
  halo(0, 0, 42, '#ff4822', pulse * 0.95);
  end();
}

function puff(x, y, r, aspect, color, opacity) {
  save(x, y, 0, 1, aspect);
  c.globalAlpha *= opacity;
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, color);
  g.addColorStop(0.55, color + '92');
  g.addColorStop(1, color + '00');
  oval(0, 0, r, r, g);
  end();
}

function debris(age, fire) {
  const u = clamp(age / 0.84);
  const spread = 1 - (1 - u) ** 3;
  const strength = fire ? 0.64 : 1;
  const count = viewport.lowFX ? 6 : 12;
  for (const side of [-1, 1]) {
    save(0, 0, 0, side * strength, strength);
    for (let i = 0; i < count; i++) {
      const seed = Math.sin(i * 17.4 + side);
      const x = 9 + (34 + (131 * i) / count) * spread;
      const y = -5 - (31 + seed * 17) * u;
      puff(
        x,
        y,
        10 + (32 + seed * 10) * spread,
        0.38 + u * 0.63,
        i % 2 ? '#ffd697' : '#ae7548',
        0.72 * (1 - smooth(u)),
      );
      // Each stone follows a ballistic arc and a smaller rebound.
      const flight = 0.38 + seed * 0.13;
      const a = age / flight;
      if (a >= 1.38) continue;
      const h = a < 1 ? a * (1 - a) : (a - 1) * (1.38 - a);
      save(
        6 + ((i * 7) % 25) + (42 + ((i * 37) % 102)) * a,
        -h * flight * flight * 1020,
        i + age * (8 + seed * 6),
        0.75 + seed * 0.42,
      );
      c.globalAlpha *= smooth((1.38 - a) * 4);
      poly(
        [-6, 0, -2, -5, 5, -3, 6, 1, 1, 5, -5, 3],
        grad(0, -5, 0, 5, '#ffe7ac', '#b17b4b', '#68432d'),
        '#644027',
        1,
      );
      poly([-6, 0, -2, -5, 5, -3, 0, 0], '#ffe2a3');
      end();
    }
    end();
  }
}

function combustion(age, y, fade) {
  const flame = 1 - smooth(age / 0.78);
  const rise = smooth(age / 0.24);
  puff(0, 1, 78, 0.18, '#542718', fade * 0.86);
  if (!viewport.lowFX) {
    for (let i = 0; i < 5; i++)
      puff(
        Math.sin(i * 13 + age) * 36,
        y * 0.45 - age * (40 + i * 12),
        13 + age * 21,
        1.2,
        '#796055',
        rise * fade * 0.37,
      );
  }
  for (let i = -3; i <= 3; i++) {
    const s = Math.sin(13 * i + age * 12);
    halo(i * 13, s * 3 - 2, 11 + 5 * s, '#ff650b', fade * 0.7);
    oval(i * 13, s * 3 - 2, (2.6 + s) * fade, fade, '#ffb633');
  }
  if (!flame) return;
  puff(0, y, 24 + rise * 46, 0.85, '#ff8e23', 1 - rise);
  halo(0, y, 114, '#ff550c', flame * 0.91);
  halo(0, y, 62, '#ffec81', (1 - rise) * 0.95);
  for (let i = -4; i <= 4; i++) {
    const wav = Math.sin(age * 23 + i * 3.7);
    const height = (1 - Math.abs(i) * 0.13) * (1 + wav * 0.26) * flame;
    save(i * (7 + rise * 5), y * (1 - rise), wav * 0.2, 0.8 * flame, height);
    path(
      'M-16 0Q-25 -14 -9 -38L-10 -22Q4 -38 -6 -77Q20 -55 12 -28L19 -36Q26 -5 9 0Z',
      grad(0, 0, 0, -75, '#ffdb44', '#ff6e09', '#e93a0a00'),
    );
    path('M-7 0Q-14 -8 1 -39Q-1 -20 9 -15Q16 0 -7 0Z', grad(0, 0, 0, -39, '#fffad2', '#ffbe25'));
    end();
  }
}

export function drawImpact({ x, y, age, duration, kind }) {
  const fire = kind === 'fire';
  const fade = 1 - smooth(age / duration);
  const front = 1 - (1 - clamp(age / 0.34)) ** 3;
  save(x, 0);
  if (fire) combustion(age, y, fade);
  else {
    puff(0, 2, 102, 0.14, '#6e3822', fade * 0.65);
    // Glowing radial ground cracks from the heavy club impact.
    save(0, 2, 0, 1, 0.24);
    c.globalAlpha *= fade * 0.92;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.28;
      const len = (54 + (i % 2) * 32) * Math.min(1, front * 1.4);
      const midX = Math.cos(a + 0.12) * len * 0.52;
      const midY = Math.sin(a + 0.12) * len * 0.52;
      line([0, 0, midX, midY, Math.cos(a) * len, Math.sin(a) * len], '#2d1812', 5.5);
      line([0, 0, midX, midY, Math.cos(a) * len, Math.sin(a) * len], '#ffb85c', 2.1);
    }
    end();
    halo(0, -4, 92, '#ffd88a', 0.92 * (1 - front));
  }
  if (front < 1) {
    save(0, 0, 0, 1, 0.19);
    c.globalAlpha *= 1 - smooth(age / 0.34);
    c.lineCap = 'round';
    oval(0, 0, 22 + front * (fire ? 96 : 148), 22 + front * (fire ? 96 : 148), null, fire ? '#ff7c24' : '#ffd27a', 5 * (1 - front));
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      c.beginPath();
      c.arc(0, 0, 15 + front * (fire ? 76 : 120), a, a + 0.83);
      c.strokeStyle = fire ? '#ffb42e' : '#ffe8aa';
      c.lineWidth = 9 - 7 * front;
      c.stroke();
    }
    end();
  }
  if (age < 0.84) debris(age, fire);
  for (let i = 0; i < (viewport.lowFX ? 10 : 22); i++) {
    const u = age / ((fire ? 0.9 : 0.33) + 0.16 * Math.sin(i));
    if (u > 1) continue;
    const dx = Math.sin(i * 3.89) * u * 128;
    const dy = y - (48 + ((i * 41) % 87)) * u + (fire ? 14 : 115) * u * u;
    line([dx, dy, dx * 0.93, dy + (1 - u) * 8], i % 2 ? '#ff9c29' : '#fff0ac', (1 - u) * 3);
  }
  end();
}
