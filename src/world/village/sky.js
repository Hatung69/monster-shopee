import { c, save, end, oval, line, path, grad, rect, halo, layer } from '../../core/canvas.js';
import { villageMap as map } from '../../content/village.ts';
import { valley, sprite } from './art.js';

let beamCache;
// Pre-baked Gaussian-like volumetric sunbeam faded smoothly to 0 on ALL 4 edges (zero hard stripes!).
function sunbeamSprite() {
  if (beamCache) return beamCache;
  beamCache = layer(
    180,
    560,
    () => {
      // Horizontal Gaussian bell-curve fade across the beam width.
      const hg = c.createLinearGradient(0, 0, 180, 0);
      hg.addColorStop(0, 'rgba(255, 250, 214, 0)');
      hg.addColorStop(0.22, 'rgba(255, 248, 206, 0.22)');
      hg.addColorStop(0.5, 'rgba(255, 253, 224, 0.72)');
      hg.addColorStop(0.78, 'rgba(255, 248, 206, 0.22)');
      hg.addColorStop(1, 'rgba(255, 250, 214, 0)');
      rect(0, 0, 180, 560, hg);

      // Vertical top-and-bottom feather fade via single destination-in pass.
      c.globalCompositeOperation = 'destination-in';
      const vg = c.createLinearGradient(0, 0, 0, 560);
      vg.addColorStop(0, 'rgba(255, 255, 255, 0)');
      vg.addColorStop(0.14, 'rgba(255, 255, 255, 0.92)');
      vg.addColorStop(0.58, 'rgba(255, 255, 255, 0.55)');
      vg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      rect(0, 0, 180, 560, vg);
    },
    1,
  );
  return beamCache;
}

export function birds(t, view) {
  for (let i = 0; i < 8; i++) {
    const x = ((t * 28 + 860) % 2740) - 180 + i * 19;
    const y = 112 + Math.abs(i - 3.5) * 7.5 + Math.sin(t * 0.85 + i) * 5.5;
    if (x < view.left - 14 || x > view.left + view.span + 14) continue;
    save(x, y, Math.sin(t * 0.9 + i) * 0.1, 0.78 + (i % 3) * 0.12);
    oval(0, 0, 2, 1, '#2b445e');
    for (const side of [-1, 1]) {
      save(0, 0, 0, side, Math.sin(t * 5.5 + i * 1.1) * 0.88 + 0.12);
      path('M0 0 Q3 -6 9 -4 Q4 -4 0 2Z', '#2d4560');
      end();
    }
    end();
  }
}

export function sky(view, t, low) {
  const { left, span } = view;
  const center = left + span * 0.5;
  const width = Math.max(1330, span + 0.32 * Math.max(0, map.width - span));
  const offset = (map.width - width) / 2 + (center - map.width / 2) * 0.68;
  rect(left - 2, 0, span + 4, 618, grad(0, 0, 0, 460, '#0f6aef', '#4cbaf7', '#c8f8ff', '#7bb645'));
  valley(offset, 0, width, 497);

  // Ultra-subtle distant horizon air glow (preserves crisp sky & mountains without heavy milky washout).
  rect(
    left - 2,
    210,
    span + 4,
    265,
    grad(0, 210, 0, 475, 'rgba(255, 248, 230, 0)', 'rgba(255, 245, 220, 0.08)', 'rgba(255, 238, 205, 0.12)'),
  );

  const sunX = center - 275 - (center - map.camera) * 0.08;
  const sunY = 90;
  halo(sunX, sunY, 225, '#ffdc78', 0.34);
  halo(sunX, sunY, 118, '#fff2a4', 0.4);
  halo(sunX, sunY, 46, '#ffffd0', 0.7);
  oval(sunX, sunY, 18, 18, '#fffff4');

  for (let i = 0; i < (low ? 5 : 10); i++) {
    const u = ((i * 587 + 481 + t * (2.6 + (i % 4) * 0.9)) % 2920) - 505;
    const w = 182 + (i % 4) * 56;
    const cy = 28 + ((i * 89) % 132);
    if (u > left + span || u + w < left) continue;
    save();
    c.globalAlpha = 0.82;
    sprite('cloud', u, cy, w, w * (i % 2 ? 0.39 : 0.45));
    end();
  }

  if (!low) birds(t, view);
}

function butterfly(t, x, y, primary, accent, phase, low) {
  const a = t * 0.88 + phase;
  const bx = x + 42 * Math.sin(a) + 9 * Math.sin(t * 2.6 + phase);
  const by = y + 20 * Math.cos(a * 1.55) + 4.5 * Math.sin(t * 4.8);
  const flap = 0.42 + 0.56 * Math.abs(Math.sin(t * 9.5 + phase));

  if (!low) {
    save();
    c.globalCompositeOperation = 'lighter';
    for (let k = 1; k <= 3; k++) {
      const pa = a - k * 0.14;
      const px = x + 42 * Math.sin(pa) + 9 * Math.sin(t * 2.6 + phase - k * 0.2);
      const py = y + 20 * Math.cos(pa * 1.55) + 4.5 * Math.sin(t * 4.8 - k * 0.3);
      c.globalAlpha = 0.42 * (1 - k * 0.26);
      oval(px, py, 1.4, 1.4, '#fff7c4');
    }
    end();
  }

  save(bx, by, Math.cos(a) * 0.42);
  if (!low) halo(0, 0, 14, primary, 0.22);
  for (const side of [-1, 1]) {
    save(0, 0, 0, side * flap, 1);
    path('M0 0Q5 -9.5 10 -6.5Q11 -1.5 5.5 0.5C11 6.5 2 8.5 0 1.5Z', grad(0, -8, 10, 6, accent, primary), '#3b1e36', 0.85);
    oval(6.2, -3.2, 1.5, 1.0, '#fffce0');
    end();
  }
  line([0, -2.2, 0, 3.4], '#301e2d', 1.2);
  end();
}

export function sunlight(view, t, low) {
  const center = view.left + view.span / 2;
  const sun = center - 275 - (center - map.camera) * 0.08;

  // 1. Butter-smooth Gaussian-feathered volumetric sunbeams (ZERO hard stripes!).
  if (!low) {
    const beam = sunbeamSprite();
    save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const originX = sun + (i - 1.4) * 150 + Math.sin(t * 0.22 + i * 1.4) * 24;
      const angle = -0.34 - i * 0.03 + Math.sin(t * 0.28 + i) * 0.014;
      const bw = 135 + (i % 3) * 58;
      c.globalAlpha = 0.14 + 0.05 * Math.sin(t * 0.62 + i * 1.7);
      save(originX, -30, angle);
      c.drawImage(beam, -bw * 0.5, 0, bw, 610);
      end();
    }
    end();
  }

  // 2. Graceful translucent wind gusts carrying cherry petals & sunlit leaves.
  if (!low) {
    for (let i = 0; i < 9; i++) {
      const u = (t * 0.21 + i * 0.37) % 1;
      const x = ((i * 683) % map.width) + u * 500 - 250;
      if (x < view.left - 180 || x > view.left + view.span + 180) continue;
      const y = 185 + ((i * 79) % 275) + Math.sin(u * 6.5 + i) * 16;
      const alpha = Math.sin(u * Math.PI) ** 2.2;
      save(x, y, 0.08 * Math.sin(u * 8), 0.6 + u * 0.72);
      c.globalAlpha = 0.4 * alpha;
      path(
        'M-118 4Q-74 -6 -28 2C44 15 26 -16 12 -4C-3 10 54 11 84 1Q112 -9 132 -3',
        null,
        grad(-112, 0, 128, 0, '#ffffef00', '#fffef0', '#fffee000'),
        1.3,
      );
      c.globalAlpha = 0.22 * alpha;
      path(
        'M-95 14Q-48 8 -10 12C32 18 46 2 88 8Q108 11 124 7',
        null,
        grad(-95, 0, 124, 0, '#ffffef00', '#fffad8', '#fffee000'),
        0.9,
      );
      for (let k = 0; k < 4; k++) {
        const v = t * 3.1 + k * 2.1 + i;
        oval(k * 28 - 44, Math.sin(v) * 12, 4.6, 1.8, k % 2 ? '#ffadc4' : '#b7e644', '#fff8d4', 0.35, v);
      }
      end();
    }
  }

  // 3. Vibrant glowing butterflies fluttering around flowerbeds & stations.
  const butterflySpecs = /** @type {const} */ ([
    [325, 428, '#ffc82e', '#fff6a6'],
    [655, 412, '#5cebff', '#d6ffff'],
    [885, 398, '#ff94b2', '#ffe0eb'],
    [1105, 430, '#ffc82e', '#fff6a6'],
    [1445, 418, '#5cebff', '#d6ffff'],
    [1725, 405, '#ffb44a', '#fff4b8'],
    [1945, 426, '#ff94b2', '#ffe0eb'],
    [2145, 414, '#5cebff', '#d6ffff'],
  ]);
  const bCount = low ? 1 : butterflySpecs.length;
  for (let i = 0; i < bCount; i++) {
    const [bx, by, col, acc] = butterflySpecs[i];
    if (bx > view.left - 65 && bx < view.left + view.span + 65) {
      butterfly(t, bx, by, col, acc, i * 4.3, low);
    }
  }

  // 4. Twinkling glowing star-motes & drifting cherry petals/leaves.
  const count = low ? 18 : 165;
  for (let i = 0; i < count; i++) {
    const u = (t * (0.044 + (i % 5) * 0.006) + i * 0.719) % 1;
    const x = (i * 349 + u * 185 + Math.sin(t * 1.45 + i) * 12) % map.width;
    if (x < view.left - 12 || x > view.left + view.span + 12) continue;
    const kind = i % 5;
    const y = (kind < 3 ? 525 - u * 285 : 75 + u * 465) + Math.sin(i * 2.1 + t * 1.9) * 6;
    const fade = Math.sin(Math.PI * u);

    if (kind < 3) {
      const twinkle = 0.45 + 0.55 * Math.sin(t * (3.6 + (i % 4)) + i * 2.7) ** 2;
      const a = fade * twinkle;
      if (a < 0.06) continue;
      save(x, y, t * 0.6 + i);
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = a * 0.92;
      const r = kind === 0 ? 4.4 : 2.6;
      const glowCol = kind === 0 ? '#ffe878' : kind === 1 ? '#b8fff2' : '#fff6b0';
      if (!low) halo(0, 0, r * 3.4, glowCol, 0.5 * a);
      if (kind === 0) {
        path(`M0 ${-r}L${r * 0.22} ${-r * 0.22}L${r} 0L${r * 0.22} ${r * 0.22}L0 ${r}L${-r * 0.22} ${r * 0.22}L${-r} 0L${-r * 0.22} ${-r * 0.22}Z`, '#fffff0');
      } else {
        oval(0, 0, r * 0.55, r * 0.55, '#fffff2');
      }
      end();
    } else {
      save(x, y, i + t * 1.9);
      c.globalAlpha = fade * 0.88;
      const flip = 0.35 + 0.65 * Math.abs(Math.sin(i + t * 3.2));
      if (kind === 3) {
        oval(0, 0, 1.8 * flip + 0.8, 4.2, '#ffb0c8', '#fff2cc', 0.35);
      } else {
        path('M-5 0Q0 -3.2 5 0Q0 3.2 -5 0Z', '#b8e33e', '#588a22', 0.4);
      }
      end();
    }
  }

  // 5. Subtle warm atmospheric vignette framing the elevated scene.
  if (low) return;
  save();
  const r = Math.hypot(view.span, map.height) * 0.54;
  const g = c.createRadialGradient(center, map.height * 0.46, r * 0.46, center, map.height * 0.46, r);
  g.addColorStop(0, '#0c1d2200');
  g.addColorStop(0.78, '#0c1d2212');
  g.addColorStop(1, '#08141c50');
  rect(view.left - 2, 0, view.span + 4, map.height + 2, g);
  end();
}
