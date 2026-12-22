import { c, save, end, path, oval, line, rect, grad, poly, halo, label } from '../../core/canvas.js';
import { sprite, stoneBase } from './art.js';

const ink = '#361b1a';

// High-craft glass alchemical flask with sloshing glowing liquid, rising bubbles, cork & wax tie!
function potionFlask(x, y, color, bright, t, s, shape = 0, phase = 0) {
  const bob = Math.sin(t * 2.5 + phase) * 1.4;
  const tilt = Math.sin(t * 2.1 + phase) * 0.055;
  save(x, y + bob, tilt, s);

  // Soft colored alchemical inner aura.
  halo(0, -4, 15, bright, 0.22 + 0.08 * Math.sin(t * 4 + phase));

  // Glass bottle silhouette (round flask vs teardrop phial).
  const bodyPath =
    shape === 0
      ? 'M-3.2 -15H3.2V-10.5Q11.5 -5 8.2 1.2Q0 4.5 -8.2 1.2Q-11.5 -5 -3.2 -10.5Z'
      : 'M-2.8 -16H2.8V-10L8.8 0.5Q0 4.2 -8.8 0.5L-2.8 -10Z';

  // Glass interior tint.
  path(bodyPath, grad(-9, -12, 9, 3, '#e8fbff99', '#8cb5cc66', '#2a455f88', '#d6f0f588'), ink, 1.25);

  // Sloshing glowing alchemical liquid inside the flask!
  const slosh = Math.sin(t * 3.4 + phase) * 1.4;
  const liqPath =
    shape === 0
      ? `M-7.2 ${-5.5 + slosh}Q0 ${-3.8 - slosh * 0.6} 7.2 ${-5.5 - slosh}Q9.5 1.8 0 2.6Q-9.5 1.8 -7.2 ${-5.5 + slosh}Z`
      : `M-5.8 ${-4.5 + slosh}Q0 ${-3 - slosh * 0.5} 5.8 ${-4.5 - slosh}L7.6 0.4Q0 3.2 -7.6 0.4Z`;
  path(liqPath, grad(-7, -6, 7, 3, bright, color, '#1c1824aa'));
  // Meniscus glow line.
  line([-6.2, -5 + slosh * 0.8, 6.2, -5 - slosh * 0.8], '#ffffffaa', 0.95);

  // Tiny animated rising fizz bubbles inside the liquid!
  for (let b = 0; b < 2; b++) {
    const bu = (t * 0.75 + phase * 0.4 + b * 0.5) % 1;
    oval((b ? 2.4 : -2.6) + Math.sin(t * 5 + b) * 0.8, 1 - bu * 5.2, 0.95, 0.95, '#ffffffee');
  }

  // Cork stopper, gold neck ring & ribbon tag.
  poly(
    [-2.6, -18.2, 2.6, -18.2, 2.6, -14.6, -2.6, -14.6],
    grad(-2.5, -18, 2.5, -15, '#e8ab58', '#965a28'),
    ink,
    0.85,
  );
  poly([-4.2, -15.4, 4.2, -15.4, 3.8, -12.8, -3.8, -12.8], '#ffdf82', ink, 0.9);

  // Crisp glass specular highlights (curved left reflection + bottom rim glint).
  path('M-5.8 -8.2Q-7.8 -4 -5.5 -0.8', null, '#ffffffee', 1.4);
  oval(-3.8, -8.5, 1.1, 1.8, '#ffffffdd');
  oval(3.2, 0.4, 2.2, 0.85, '#fffed4aa');
  end();
}

// Ornate brass-and-stained-glass hanging shop lamp on both sides of the awning!
function shopLantern(x, y, t, side, low) {
  const sway = Math.sin(t * 1.85 + side * 1.4) * 0.085;
  const pulse = 0.86 + 0.14 * Math.sin(t * 5.6 + side);
  save(x, y, sway);
  // Forged chain links.
  line([0, 0, 0, 16], ink, 2.2);
  line([0, 0, 0, 16], '#c78f42', 1);
  // Brass dome cap.
  path('M-10 18Q0 10 10 18Z', grad(-9, 12, 9, 18, '#ffe28a', '#b56e28', '#5e321a'), ink, 1.3);
  oval(0, 13, 2.5, 2.5, '#ffd76b', ink, 0.9);
  // Hexagonal warm glowing glass body.
  const glowColor = side > 0 ? '#ffb538' : '#96f25c';
  const glassGrad =
    side > 0
      ? grad(-8, 18, 8, 38, '#fffce0', '#ffca42', '#e06618')
      : grad(-8, 18, 8, 38, '#f5ffd6', '#a8f542', '#35a638');
  path('M-8 18H8L10 28L7 38H-7L-10 28Z', glassGrad, ink, 1.35);
  // Decorative brass ribs & bottom finial.
  line([-3.2, 18, -2.5, 38], '#5e321899', 1.1);
  line([3.2, 18, 2.5, 38], '#5e321899', 1.1);
  poly([-7.5, 38, 7.5, 38, 4.5, 42, -4.5, 42], '#b56e28', ink, 1.1);
  path('M-2 42L0 47L2 42Z', '#ffd76b', ink, 0.9);
  // Soft pulsing volumetric lantern glow!
  halo(0, 28, low ? 24 : 42, glowColor, 0.45 * pulse);
  end();
}

export function shop(t, low, still, light) {
  // Lively wind chimes & golden bells dangling from the green-and-white canopy.
  for (const side of [-1, 1]) {
    save(448 + side * 93, 362, 0.13 * Math.sin(3.2 * t + side));
    line([0, 0, 0, 25], ink, 1.5);
    oval(0, 14, 4.4, 5.2, grad(-4, 10, 4, 18, '#fff29c', '#e89524'), ink, 1.15);
    save(0, 21, 0.22 * Math.sin(t * 3.8 + side));
    path('M-4.2 0H4.2V20L0 16.5L-4.2 20Z', '#b52824', ink, 1);
    path('M0 2.5L3 7.5L0 12.5L-3 7.5Z', '#ffe270');
    end();
    end();
  }

  // Rich alchemical potion collection across the 3 back shelves.
  const palette = [
    ['#54d63c', '#b4ff6e'],
    ['#26d0f2', '#9efaff'],
    ['#eb3452', '#ff94a8'],
    ['#f5a018', '#ffe478'],
    ['#a846f2', '#e4a6ff'],
  ];
  for (let row = 0; row < 3; row++) {
    const sy = 420 + row * 19.5;
    for (let i = 0; i < 5; i++) {
      const [col, br] = palette[(i + row * 2) % 5];
      potionFlask(410 + 18.5 * i, sy, col, br, still ? 0 : t, 0.62, (i + row) % 2, i * 1.3 + row * 2.1);
    }
  }

  // Cheerful lively Merchant breathing, bobbing & welcoming!
  const welcome = still ? 0 : Math.sin(t * 2.4) * 1.8 + light * Math.sin(t * 5.2) * 1.5;
  save(448, 473 + welcome * 0.5, still ? 0 : 0.032 * Math.sin(t * 1.9));
  sprite('merchant', -20, -57 + welcome * 0.3, 41, 60);
  end();

  // Countertop featured potions bubbling & lifting slightly when Hunter approaches!
  for (let i = 0; i < 3; i++) {
    const lift = still ? 0 : light * (4.5 + 2.2 * Math.sin(t * 3.4 + i * 1.1));
    const [c1, b1] = palette[i];
    const [c2, b2] = palette[(i + 2) % 5];
    potionFlask(388 + i * 17, 474 - lift, c1, b1, still ? 0 : t, 0.92, i % 2, i * 1.7);
    potionFlask(474 + i * 17, 474 - lift, c2, b2, still ? 0 : t, 0.94, (i + 1) % 2, i * 1.9 + 3);
  }

  // Ornate brass-and-glass glowing hanging shop lamps flanking both sides.
  for (const side of [-1, 1]) {
    shopLantern(448 + side * 86, 405, still ? 0 : t, side, low);
  }

  // Lively floating alchemical sparkles & fragrant potion mist rising above the counter!
  if (!low && !still) {
    for (let i = 0; i < 7; i++) {
      const u = (t * (0.34 + (i % 3) * 0.08) + i * 0.23) % 1;
      const sx = 385 + i * 21 + Math.sin(t * 1.8 + i * 2) * 5;
      const sy = 472 - u * 44;
      const a = Math.sin(u * Math.PI);
      save(sx, sy, t * 1.5 + i, a * 0.95);
      c.globalAlpha = a * 0.9;
      path('M0 -5.5L1.2 -1.2L5 0L1.2 1.2L0 5.5L-1.2 1.2L-5 0L-1.2 -1.2Z', i % 2 ? '#fffcc4' : '#aef8ff');
      end();
    }
  }
}

// High-craft aged Wanted Poster with smooth multi-point wind flutter, crisp monster art & wax seal!
function poster(x, y, size, seed, t, still) {
  const wind = still ? 0 : Math.sin(t * 2.5 + seed * 0.95) + 0.48 * Math.sin(t * 5.1 + seed * 1.7);
  const wave2 = still ? 0 : Math.cos(t * 3.8 + seed * 1.3);
  const dx = wind * 2.6;
  const curl = 2.2 + wind * 1.8 + wave2 * 0.8;

  save(x, y, Math.sin(seed * 19) * 0.13 + wind * 0.058, size);

  const height = 46 - curl * 0.5;
  save(1.4 + dx * 0.3, 2 + curl * 0.45);
  rect(-16, -2, 32, height, '#30120342');
  rect(-15, -1, 30, height - 2, '#39150555');
  end();
  sprite(seed % 3 ? 'wyvernPoster' : 'wolfPoster', -16, -3, 32, height);
  label('WANTED', 0, 10, 5.5, ink, 'center');
  // Embossed red wax guild seal with ribbon tails.
  poly([6, 36, 8, 42, 10, 36], '#9e1f19');
  oval(8, 35, 3.6, 3.6, grad(6, 33, 10, 37, '#e33b24', '#8f1a14'), '#ffdf85', 0.75);

  // Gleaming brass pin tack holding the top of the poster.
  oval(0, 0, 2.3, 2.3, grad(-1, -1, 2, 2, '#fff5a6', '#b86322'), ink, 0.7);
  oval(-0.5, -0.7, 0.85, 0.85, '#ffffffdd');
  end();
}

// Soft, gracefully draped warm terracotta-crimson Guild Banner (compact so the cherry tree behind shines through!).
function guildBanner(side, t, still) {
  save(694 + 136 * side, 524, 0, side, 1);

  // Proportionate timber-and-brass guild pole (compact height so cherry blossoms behind stay visible).
  line([0, 0, 0, -178], ink, 5.0);
  line([0, 0, 0, -178], grad(-2, 0, 2, 0, '#e8ad56', '#8f4d20'), 2.2);
  path(
    'M0 -195L6 -178L0 -170L-6 -178Z',
    grad(-5, -192, 5, -172, '#fff0a4', '#d98e2c', '#7d4018'),
    ink,
    1.35,
  );
  stoneBase();
  // Warm gilded crossbar with brass finials.
  line([-20, -170, 20, -170], ink, 4.6);
  line([-20, -171, 20, -171], '#f2c462', 2.0);
  for (const s of [-1, 1]) oval(s * 20, -170, 3.4, 3.4, '#f5d27a', ink, 1.0);

  // Soft, fluidly draped cloth (20 smooth segments, warm muted terracotta-crimson harmonizing with the clay roof!).
  save(0, -168);
  const segs = 20;
  const segH = 5.2;
  const baseHalfW = 16.5;
  const bend = (y) =>
    still
      ? y * 0.025 * side
      : side *
        (y * 0.068 * Math.sin(t * 2.1 - y * 0.042 + side * 0.45) +
          y * 0.022 * Math.sin(t * 4.2 - y * 0.08) +
          y * 0.018);

  for (let i = 0; i < segs; i++) {
    const u = i / segs;
    const y0 = i * segH;
    const y1 = y0 + segH + 0.6;
    const u0 = bend(y0);
    const u1 = bend(y1);
    // Gentle organic drapery pinch near top, softly flaring near bottom.
    const w0 = baseHalfW * (0.94 + 0.08 * Math.sin(u * Math.PI));
    const w1 = baseHalfW * (0.94 + 0.08 * Math.sin(((i + 1) / segs) * Math.PI));
    const tip = i === segs - 1 ? 15 : 0;

    // Soft warm roof-harmonized crimson tones with gentle fold highlights & deep wine valleys.
    const slope = (u1 - u0) * side;
    const fold = Math.max(-0.22, Math.min(0.24, slope * 0.16));
    const cLight = fold > 0 ? '#be3d2c' : '#a33026';
    const cDeep = fold > 0 ? '#8c2620' : '#731e1d';
    const fabric = grad(u0 - w0, 0, u0 + w0, 0, '#57181a', cLight, cDeep, '#4d1519');

    poly([u0 - w0, y0, u0 + w0, y0, u1 + w1, y1, u1, y1 + tip, u1 - w1, y1], fabric);

    // Subtle soft vertical drape fold crease inside the cloth.
    line([u0 - w0 * 0.25, y0, u1 - w1 * 0.25, y1], 'rgba(48, 10, 14, 0.22)', 1.4);
    line([u0 + w0 * 0.22, y0, u1 + w1 * 0.22, y1], 'rgba(255, 210, 152, 0.14)', 1.2);

    // Warm antiqued-gold woven trim.
    for (const d of [-1, 1]) {
      line([u0 + w0 * d, y0, u1 + w1 * d, y1], '#421a18', 1.3);
      line([u0 + (w0 - 2.6) * d, y0, u1 + (w1 - 2.6) * d, y1], '#e6b868', 1.5);
    }
    if (tip) {
      line([u1 - w1, y1, u1, y1 + tip, u1 + w1, y1], '#ecc474', 2.2);
      oval(u1, y1 + tip + 3.5, 2.6, 4.6, '#e6b65e', '#4d1f14', 0.9);
    }
  }

  // Softly shaded Guild Crest riding the mid-cloth drape.
  const crestY = 44;
  const crestX = bend(crestY);
  const crestTilt = still ? 0 : 0.08 * Math.cos(t * 2.1 - crestY * 0.042 + side * 0.45);
  save(crestX, crestY, crestTilt, 0.88);
  path(
    'M-13 -17L-2 -6L0 -14L2 -6L13 -17L9.5 1L4.5 9L0 18L-4.5 9L-9.5 1Z',
    grad(0, -16, 0, 18, '#fbe49c', '#de9f38', '#99551c'),
    '#521e14',
    1.0,
  );
  path('M-7 -5L0 2.5L7 -5L0 10.5Z', '#8a2220');
  end();
  end();
  end();
}

export function board(t, low, still, light) {
  for (const side of [-1, 1]) guildBanner(side, t, still);

  halo(694, 322, 52, '#ffbe32', 0.24 + 0.12 * Math.sin(t * 2));
  if (!low && !still) {
    for (let i = 0; i < 10; i++) {
      const u = (t * 0.26 + i * 0.371) % 1;
      save(694 + Math.cos(i * 2.4 + t * 0.36) * 126, 362 - u * 102, t + i, Math.sin(u * Math.PI) ** 3);
      path('M0 -6L1.2 -1.2L5.5 0L1.2 1.2L0 6L-1.2 1.2L-5.5 0L-1.2 -1.2Z', '#fffec4');
      end();
    }
  }

  // Stagger the pinned rows, with two fresh notices overlapping the older ones.
  for (const [x, y, s, k] of [
    [642, 387, 0.78, 1],
    [669, 384, 0.85, 3],
    [695, 386, 0.81, 2],
    [721, 385, 0.8, 4],
    [748, 388, 0.75, 6],
    [642, 430, 0.8, 9],
    [669, 435, 0.84, 5],
    [695, 431, 0.87, 7],
    [721, 434, 0.78, 12],
    [748, 429, 0.8, 8],
    [658, 404, 0.98, 10],
    [719, 407, 0.99, 15],
  ]) {
    poster(x, y, s, k, t, still);
  }

  // Warm swaying ceremonial guild lanterns flanking the board.
  for (const side of [-1, 1]) {
    save(694 + side * 108, 355, still ? 0 : (0.095 + light * 0.065) * Math.sin(t * 2.1 + side));
    line([0, 0, 0, 14], ink, 2);
    line([0, 38, 0, 52], '#9e2618', 2.4);
    oval(0, 44, 3.2, 3.2, '#ffd874', ink, 0.9);
    path('M-4.5 48L0 46L4.5 48L5.5 62L0 59L-4.5 62Z', '#b52420', ink, 0.85);
    path(
      'M-7.5 13Q-16 25 -7.5 38H7.5Q16 25 7.5 13Z',
      grad(-12, 0, 12, 0, '#c73e1a', '#ffe045', '#fff89c', '#bf1e16'),
      ink,
      1.5,
    );
    for (const y of [12, 38])
      poly([-7.5, y - 2, 7.5, y - 2, 6.5, y + 2.2, -6.5, y + 2.2], '#d48228', ink, 1.3);
    for (let i = 0; i < 4; i++) rect(-9.5, 17.5 + i * 5, 19, 0.85, '#a9431288');
    halo(0, 26, low ? 26 : 44, '#ffb22c', 0.6 + 0.09 * Math.sin(t * 6 + side));
    end();
  }
}
