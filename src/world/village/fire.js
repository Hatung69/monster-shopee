import { c, save, end, halo, grad, oval } from '../../core/canvas.js';

// Silky-smooth volumetric fire (warm hearth/forge or luminous cyan arcane flame).
export function embers(x, y, t, cold, count) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 6.8 + x * 0.08);
  const shimmer = 0.5 + 0.5 * Math.sin(t * 13.4 + x * 0.17);

  // Soft multi-layer volumetric light bloom.
  halo(x, y - 10, 48 + 8 * pulse, cold ? '#1ec8ff' : '#ff7e12', 0.36 + 0.1 * pulse);
  halo(x, y - 14, 28 + 4 * shimmer, cold ? '#7ef4ff' : '#ffc43b', 0.42 + 0.08 * shimmer);

  save(x, y);
  c.globalCompositeOperation = 'lighter';

  // Outer silky flame body (soft radial-feathered organic teardrops).
  const outerTongues = 5;
  for (let i = 0; i < outerTongues; i++) {
    const spread = (i - (outerTongues - 1) / 2) * 5.2;
    const phase = t * (4.8 + (i % 3) * 0.85) + i * 1.67;
    const h = 24 + (2 - Math.abs(i - 2)) * 7.5 + Math.sin(phase) * 5.5;
    const tipX = spread * 0.65 + Math.sin(phase * 0.72) * 5.8 + Math.cos(t * 3.1 + i) * 2.2;
    const w = 9.5 + (2 - Math.abs(i - 2)) * 2.4;

    const g = c.createRadialGradient(spread * 0.4, -h * 0.28, 1.5, tipX * 0.5, -h * 0.45, h * 0.92);
    if (cold) {
      g.addColorStop(0, 'rgba(220, 255, 255, 0.85)');
      g.addColorStop(0.32, 'rgba(72, 235, 255, 0.68)');
      g.addColorStop(0.7, 'rgba(18, 132, 255, 0.34)');
      g.addColorStop(1, 'rgba(12, 84, 220, 0)');
    } else {
      g.addColorStop(0, 'rgba(255, 253, 214, 0.88)');
      g.addColorStop(0.3, 'rgba(255, 192, 48, 0.72)');
      g.addColorStop(0.68, 'rgba(255, 78, 14, 0.36)');
      g.addColorStop(1, 'rgba(220, 32, 8, 0)');
    }
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(spread - w, 2);
    c.bezierCurveTo(spread - w * 1.15, -h * 0.42, tipX - w * 0.35, -h * 0.78, tipX, -h);
    c.bezierCurveTo(tipX + w * 0.42, -h * 0.74, spread + w * 1.15, -h * 0.42, spread + w, 2);
    c.quadraticCurveTo(spread, 6, spread - w, 2);
    c.fill();
  }

  // Luminous incandescent inner core tongues.
  for (let i = -1; i <= 1; i++) {
    const base = i * 4.5;
    const phase = t * 6.2 + i * 2.3;
    const h = 18 - Math.abs(i) * 4 + Math.sin(phase) * 4;
    const tipX = base * 0.5 + Math.sin(phase * 0.8) * 3.2;
    c.fillStyle = grad(
      0,
      2,
      0,
      -h,
      cold ? 'rgba(245, 255, 255, 0.95)' : 'rgba(255, 255, 232, 0.95)',
      cold ? 'rgba(120, 248, 255, 0.65)' : 'rgba(255, 226, 108, 0.65)',
      cold ? 'rgba(30, 190, 255, 0)' : 'rgba(255, 120, 20, 0)',
    );
    c.beginPath();
    c.moveTo(base - 5.2, 1);
    c.bezierCurveTo(base - 6.5, -h * 0.48, tipX - 2.2, -h * 0.8, tipX, -h);
    c.bezierCurveTo(tipX + 2.6, -h * 0.78, base + 6.5, -h * 0.45, base + 5.2, 1);
    c.fill();
  }
  end();

  // Rising glowing ember sparks with soft halos.
  if (count > 0) {
    save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i++) {
      const u = (t * (0.38 + (i % 3) * 0.13) + i * 0.317) % 1;
      const fade = Math.sin(u * Math.PI);
      const dx = 11 * Math.sin(37 * i + u * 4.8) + u * u * 14;
      const dy = -4 - u * (42 + (i % 4) * 8);
      c.globalAlpha = fade * 0.9;
      const r = (1.6 - u * 0.85) * (i % 3 === 0 ? 1.35 : 1);
      if (i % 3 === 0) halo(x + dx, y + dy, r * 5.2, cold ? '#4cf0ff' : '#ffaa28', 0.38 * fade);
      oval(x + dx, y + dy, r, r * 1.35, cold ? '#dcffff' : '#fff8c4');
    }
    end();
  }
}

export function smoke(x, y, t, count, tint = '#fff7e8') {
  save(x, y);
  for (let i = 0; i < count; i++) {
    const u = (t * 0.19 + i / count) % 1;
    const easeIn = Math.min(1, u * 4.5);
    c.globalAlpha = 0.32 * easeIn * (1 - u) ** 1.4;
    const r = 9 + u * 26;
    const dx = u * u * 54 + Math.sin(t * 1.05 + u * 6.5 + i * 1.3) * (5 + u * 6);
    const dy = -u * 116;
    const puff = c.createRadialGradient(dx, dy, 0, dx, dy, r);
    puff.addColorStop(0, tint);
    puff.addColorStop(0.52, tint + '88');
    puff.addColorStop(1, tint + '00');
    oval(dx, dy, r * 1.15, r * 0.86, puff);
  }
  end();
}
