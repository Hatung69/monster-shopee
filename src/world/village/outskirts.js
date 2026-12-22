import { c, save, end, oval, poly, line, path, grad, rect, halo } from '../../core/canvas.js';
import { groundShadow, sprite, stoneBase } from './art.js';
import { embers, smoke } from './fire.js';

const ink = '#361e26';

// Co-op Gate: Ornate glowing golden-and-cyan arcane padlock seal + silky blue braziers!
export function gate(t, low, still) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.6);
  const floatY = still ? 0 : 4.2 * Math.sin(t * 1.9);

  save(155, 434 + floatY);
  // Multi-layered volumetric arcane cyan glow.
  halo(0, 0, 74 + 10 * pulse, '#1bc6ff', 0.28 + 0.1 * pulse);
  halo(0, 0, 44 + 5 * pulse, '#7cf7ff', 0.38 + 0.12 * pulse);

  // Outer rotating crystalline runic ring.
  save(0, 0, still ? 0 : t * 0.28);
  oval(0, 0, 38, 38, null, 'rgba(130, 248, 255, 0.55)', 1.5);
  oval(0, 0, 33, 33, 'rgba(12, 54, 82, 0.42)', 'rgba(186, 255, 255, 0.78)', 1.2);
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6);
    path('M0 34L2.8 39L0 44L-2.8 39Z', '#d6ffff', '#1d7e9e', 0.75);
  }
  end();

  // Inner counter-rotating arcane glyph ring.
  save(0, 0, still ? 0 : -t * 0.42);
  oval(0, 0, 26, 26, null, 'rgba(104, 240, 255, 0.45)', 1.1);
  for (let i = 0; i < 6; i++) {
    c.rotate(Math.PI / 3);
    oval(0, -26, 2.2, 2.2, '#e0ffff');
  }
  end();

  // Ornate sculpted golden-and-sapphire fantasy padlock!
  // Beveled golden shackle.
  path('M-10 -2V-11A10 10 0 0 1 10 -11V-2', null, '#381e14', 6.4);
  path(
    'M-10 -2V-11A10 10 0 0 1 10 -11V-2',
    null,
    grad(-10, -20, 10, -2, '#fff5b8', '#f0a932', '#9c561a'),
    3.8,
  );
  path('M-8 -4V-11A8 8 0 0 1 8 -11V-4', null, '#fffce0aa', 1.1);

  // Ornate crested lock body.
  path(
    'M-15 -3H15L17 12Q16 20 0 23Q-16 20 -17 12Z',
    grad(-16, -3, 16, 22, '#fff0a6', '#e09428', '#8a4618', '#c97822'),
    '#381c14',
    1.8,
  );
  // Recessed deep sapphire-cyan arcane core plate.
  path(
    'M-10.5 1H10.5L12 11Q11 16.5 0 18.5Q-11 16.5 -12 11Z',
    grad(0, 1, 0, 18, '#175275', '#0b2b44'),
    '#ffd978',
    1.1,
  );
  // Luminous glowing cyan keyhole rune!
  halo(0, 9, 14, '#6cf8ff', 0.65 + 0.25 * pulse);
  oval(0, 7.2, 3.6, 3.6, '#d8ffff', '#28a8cc', 0.8);
  poly([-2.2, 8.5, 2.2, 8.5, 3.4, 15.2, -3.4, 15.2], '#d8ffff');

  // Corner brass rivets on padlock frame.
  for (const [rx, ry] of [
    [-12.5, 0],
    [12.5, 0],
  ]) {
    oval(rx, ry, 1.8, 1.8, '#fff7c4', '#4a2414', 0.7);
  }

  // Drifting luminous cyan rune motes around the lock.
  if (!low && !still) {
    save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const a = t * 0.9 + i * 1.05;
      const rad = 28 + Math.sin(t * 2.2 + i * 2) * 8;
      const mx = Math.cos(a) * rad;
      const my = Math.sin(a) * rad;
      const s = 1.6 + 0.8 * Math.sin(t * 4 + i);
      oval(mx, my, s, s, '#ccffff');
    }
    end();
  }
  end();

  // Twin iron braziers with silky volumetric cyan arcane flames.
  for (const x of [51, 259]) {
    save(x, 526);
    groundShadow(2, 1, 28, 6);
    for (const side of [-1, 1]) line([side * 7, -15, side * 12, 0], ink, 3.8);
    path(
      'M-18 -24Q-14 1 0 -10Q14 1 18 -24Z',
      grad(-18, 0, 18, 0, '#2c3b5e', '#a4bad0', '#39374f', '#171829'),
      ink,
      1.6,
    );
    oval(0, -24, 18, 4, '#123c54', '#242338', 1.8);
    oval(0, -24, 15, 2.5, '#7cffff');
    halo(0, -16, 48, '#24adff', 0.45 + 0.1 * pulse);
    embers(0, -25, t + x, true, still ? 0 : low ? 6 : 14);
    end();
  }
}

// Fixed crossbar, wind-driven hem and a delayed ripple at each fork.
function campStandard(x, y, t, side, still) {
  const phase = t * 2.55 + side * 0.82;
  const gust = still ? 0 : 0.72 + 0.28 * Math.sin(t * 1.16);
  const drift = gust * (4 + 5.6 * Math.sin(phase - 1.5));
  const fold = gust * Math.sin(phase);
  const ripple = gust * Math.sin(phase - 2.7);
  save(x, y);
  groundShadow(1, 0, 14, 4);
  path('M-3 0L-2 -137H2L3 0Z', grad(-3, 0, 3, 0, '#69351e', '#edab54', '#6d361c'), ink, 1.1);
  stoneBase();
  save(0, -124);
  path('M0 -23L5 -12L0 -5L-5 -12Z', grad(-5, -15, 5, -15, '#ffcf63', '#fff4bc', '#a15621'), ink, 1.15);
  path('M0 -20V-8L3 -12Z', '#9b5322');
  line([-23, -4, 23, -4], ink, 5);
  line([-22, -4.5, 22, -4.5], '#c17933', 2.8);
  line([-20, -5, 20, -5], '#ffde80', 0.8);
  for (const s of [-1, 1]) {
    oval(23 * s, -4, 2.7, 3.4, grad(0, -8, 0, -1, '#ffefaf', '#e29830', '#874018'), ink, 0.9);
    for (const u of [6, 14]) {
      save(s * u, 0);
      path('M-2 3V-6Q0 -9 2 -6V3Z', grad(0, -7, 0, 3, '#ffe395', '#82421d', '#d89739'), ink, 0.8);
      end();
    }
  }
  // Trace the same curved silhouette for the outer braid and its inset lining.
  function cloth(inset, fill, border, weight) {
    const w = 17 - inset;
    c.beginPath();
    c.moveTo(-w, inset);
    c.lineTo(w, inset);
    c.bezierCurveTo(
      w + fold * 5,
      22,
      w + drift - 4 * ripple,
      45,
      w + drift,
      67 + 3 * ripple - 2 * inset,
    );
    c.lineTo(drift * 0.72, 51 - 1.4 * inset);
    c.lineTo(-w + drift, 67 - 3 * ripple - 2 * inset);
    c.bezierCurveTo(-w + drift - 4 * ripple, 45, -w + fold * 5, 22, -w, inset);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = border;
    c.lineWidth = weight;
    c.stroke();
  }
  cloth(0, grad(0, 0, 0, 67, '#ffe091', '#b16b28', '#ffe29b', '#bb6420'), ink, 1.25);
  cloth(
    2.2,
    grad(-16 + fold * 3, 0, 18 + fold * 3, 0, '#10342f', '#23766a', '#124845', '#092b32', '#28685c'),
    '#673517',
    0.8,
  );
  save(fold * 2 + drift * 0.24, 25 + fold, -0.065 * fold - 0.012 * drift);
  const gold = grad(0, -16, 0, 19, '#ffeb9e', '#e99a31', '#ffdf74');
  for (const s of [-1, 1]) {
    save(0, 0, 0, s, 1);
    path('M1 10L4 3Q13 1 11 -11L8 -5L6 -7L5 -13L4 -7L7 -2L4 0L2 -2L3 3Z', gold, '#492b16', 0.65);
    path('M9 8L2 15L2 18L10 10Z', gold);
    end();
  }
  path('M0 -9L2.7 -5L0 -1L-2.7 -5Z M0 7L3 11L0 16L-3 11Z', '#ffe691');
  end();
  for (const s of [-1, 1]) {
    save(s * 17 + drift, 67 + s * 3 * ripple, 0.2 * ripple + 0.1 * fold);
    oval(0, 0, 1.6, 1.6, '#fff3ac', ink, 0.75);
    path('M0 1L2.3 8L0 7L-2 9Z', '#d97626', ink, 0.6);
    end();
  }
  end();
  end();
}

// High-craft Training Dummy with woven burlap, wooden pauldrons, bullseye & rich arrow impact VFX!
function strawDummy(x, y, t, low, still) {
  const u = still ? 0.45 : (t * 0.56 + x * 0.29) % 1;
  const recoil = still ? 0 : Math.sin(u * 52) * Math.exp(-u * 9.5);
  save(x, y, 0.17 * recoil, 0.86);

  groundShadow(0, 1, 27, 5);
  // Pegged timber base & sturdy cross-post.
  poly([-11, 0, -7, -6, 7, -6, 11, 0], grad(-10, -6, 10, 0, '#b5743c', '#5e311a'), ink, 1.3);
  poly(
    [-3.4, -4, -3.4, -62, 3.4, -62, 3.4, -4],
    grad(-3, 0, 3, 0, '#dca058', '#874c27', '#542c1a'),
    ink,
    1.3,
  );
  poly([-22, -41, 22, -41, 22, -35.5, -22, -35.5], grad(0, -41, 0, -35, '#e3a860', '#7d4524'), ink, 1.3);

  // Wooden training pauldrons on both arm ends.
  for (const s of [-1, 1]) {
    oval(s * 17, -38.5, 6.2, 4.5, grad(s * 14, -42, s * 20, -35, '#e8b36a', '#8c5128'), ink, 1.2);
  }

  // Stitched burlap head with straw tuft on top & rope neck tie.
  for (let i = -2; i <= 2; i++) line([i * 2, -65, i * 3.5, -71], '#f0ca72', 1.6);
  oval(0, -56, 9.8, 10.6, grad(-6, -63, 7, -48, '#f7d894', '#cc9049', '#7d4c26'), ink, 1.45);
  // Stitched X-eyes for classic training mannequin charm.
  line([-4.5, -58, -1.5, -55], '#522c1b', 1.3);
  line([-1.5, -58, -4.5, -55], '#522c1b', 1.3);
  line([1.5, -58, 4.5, -55], '#522c1b', 1.3);
  line([4.5, -58, 1.5, -55], '#522c1b', 1.3);
  line([-5, -45.5, 5, -45.5], '#7a3d1c', 2.4);

  // Sculpted woven-straw torso + crossed leather harness.
  path(
    'M-13.5 -45L13.5 -45L10.5 -15L-10.5 -15Z',
    grad(-13, -45, 13, -15, '#f5d082', '#c88c44', '#7f4c24'),
    ink,
    1.5,
  );
  for (let i = -9; i <= 9; i += 4.5) line([i, -43, i * 0.78, -17], '#8c552655', 0.9);
  // Crossed leather belt straps.
  line([-12, -43, 9.5, -18], '#5e2e1d', 2.4);
  line([12, -43, -9.5, -18], '#5e2e1d', 2.4);
  poly([-11, -22, 11, -22, 11, -18.4, -11, -18.4], '#59301e', ink, 0.8);

  // Crisp painted archery bullseye shield mounted on chest.
  oval(0, -32, 9.5, 9.5, '#fff5cc', '#6b221a', 1.7);
  oval(0, -32, 6.4, 6.4, '#d93826');
  oval(0, -32, 3.2, 3.2, '#ffe78f');
  oval(0, -32, 1.2, 1.2, '#b82218');

  // Previously embedded vibrating arrow in shoulder.
  save(7, -41, -0.35 + recoil * 0.25);
  line([-22, 0, 0, 0], ink, 2.1);
  line([-22, 0, 0, 0], '#f2be63', 0.95);
  path('M-16 0L-23 -3.5L-21 0L-23 3.5Z', '#e8e0cc', ink, 0.7);
  end();

  // Incoming feathered arrow with luminous flight streak + dramatic impact VFX!
  const flying = u > 0.78;
  const flightU = flying ? (u - 0.78) / 0.22 : 1;
  const arrowX = flying ? (flightU - 1) * 85 : 0;
  const arrowY = flying ? -32 - Math.sin(flightU * Math.PI) * 24 : -32;
  const arrowAngle = flying ? -0.26 + flightU * 0.14 : -0.14 + recoil * 0.18;

  if (flying && !low) {
    // Silky luminous arrow flight trail streak.
    save(arrowX, arrowY, arrowAngle);
    const trail = grad(-45, 0, 0, 0, '#fff4b800', '#ffe88c88', '#ffffffcc');
    poly([-45, -2.2, 0, -1, 0, 1, -45, 2.2], trail);
    end();
  }

  save(arrowX, arrowY, arrowAngle);
  line([-38, 0, 0, 0], ink, 2.5);
  line([-38, 0, 0, 0], '#ffd670', 1.2);
  path('M-26 0L-39 -5.5L-36.5 0L-39 5.5Z', '#ed3e24', ink, 0.9);
  path('M-29 0L-36 -2.5L-35 0L-36 2.5Z', '#ffe280');

  // Impact shockwave ring + burst of golden straw wisps & wood-chip sparks!
  if (!still && u < 0.24) {
    const f = u / 0.24;
    halo(0, 0, 26 * (1 - f * 0.35), '#ffda66', 0.9 * (1 - f) ** 1.5);
    oval(0, 0, 6 + f * 24, 6 + f * 24, null, `rgba(255, 238, 158, ${0.85 * (1 - f)})`, 2.2 * (1 - f));
    if (!low) {
      for (let k = 0; k < 8; k++) {
        const a = -1.6 + k * 0.45;
        const dist = (14 + (k % 3) * 8) * f;
        const px = Math.cos(a) * dist;
        const py = Math.sin(a) * dist + f * f * 14;
        save(px, py, a + f * 3);
        c.globalAlpha = 1 - f;
        rect(-3.5, -0.9, 7, 1.8, k % 2 ? '#ffe57a' : '#d69842');
        end();
      }
    }
  }
  end();
  end();
}

export function training(t, low, still) {
  strawDummy(1706, 462, t, low, still);
  strawDummy(1753, 450, t, low, still);
}

// Rock the spit through a partial turn. The glaze, legs and crank share the same angle.
function roastPig(t, low, still) {
  const angle = still ? 0 : 0.85 * Math.sin(t * 1.45);
  const roll = Math.sin(angle);
  const depth = Math.cos(angle);
  save(-2, -44);
  line([-45, 0, 49, 0], ink, 4);
  line([-45, -0.5, 49, -0.5], '#dbbd83', 1.4);
  save(48, 0);
  line([0, 0, 4 * depth, 11 * roll], ink, 3.4);
  line([0, 0, 4 * depth, 11 * roll], '#c6955c', 1.5);
  oval(0, 0, 2.5, 2.5, '#b58148', ink, 1);
  save(4 * depth, 11 * roll);
  path('M0 -2L10 -2.5V2.5L0 2Z', grad(0, -2, 0, 2, '#ffd084', '#934120', '#65261b'), ink, 1);
  end();
  end();

  save(-23, -3 - 5 * roll, -0.24 * roll);
  const tail = 'M0 0C-8 1 -12 -6 -7 -8C-2 -10 -3 -4 -7 -4Q-12 -4 -12 -10';
  path(tail, null, ink, 3.4);
  path(tail, null, '#d86b26', 1.9);
  end();

  function trotter(x, side) {
    save(x, 7 * depth + side * 7 * roll, x < 0 ? -0.24 : 0.32, x < 0 ? 1 : -1, 1);
    path(
      'M-5 -4Q-8 5 -2 8L4 11L7 8L3 4Q5 -3 0 -6Z',
      grad(-3, -5, 1, 10, '#fd9c39', '#b43a0e', '#622016', '#ffa122'),
      ink,
      1,
    );
    path('M4 11L7 8L9 10L8 13L6.5 11.6L6 13Z', '#4e1914', ink, 0.6);
    path('M-4 3Q-4 7 3 8', null, '#ffb54b', 1);
    end();
  }
  for (const x of [-17, 9]) trotter(x, -1);

  const skin =
    'M-27 0C-28 -11 -19 -16 -10 -15C-2 -14 8 -15 15 -10Q22 -3 18 6Q14 14 5 13Q-3 12 -10 14C-20 16 -26 10 -27 0Z';
  path(
    skin,
    grad(0, -15, 0, 15, '#ffca63', '#ed701b', '#bb330d', '#762011', '#551710', '#ff9022'),
    ink,
    1.35,
  );
  path('M-25 -2Q-23 -15 -10 -13Q-18 -9 -15 -2Q-21 -6 -25 -2Z', '#ffb43088');
  path('M-26 2Q-21 14 -10 12Q-4 10 5 11Q12 11 15 8', null, '#ff9e29', 1.3);
  for (let i = 0; i < 4; i++) {
    save(-11 + i * 5.5, -4 + roll * 7, -0.08);
    path('M-3 -6Q1 -4 3 5Q0 0 -3 -6Z', '#7a210e');
    path('M-2 -4Q1 -1 2 4', null, '#ffb347', 0.8);
    end();
  }
  if (!low)
    for (let i = 0; i < 23; i++) {
      const x = -22 + ((i * 13) % 35),
        y = -6 + ((i * 7) % 13) + roll * 3;
      oval(x, y, 0.45 + (i % 3) * 0.16, 0.48, i % 3 ? '#7b210bb0' : '#ffcc6e');
    }
  path('M-23 -7Q-19 -13 -12 -12L-16 -10L-14 -10Q-19 -8 -23 -7Z', '#ffed96');
  for (let i = 0; i < 4; i++) oval(-9 + i * 5, -9 + roll * 2, 1.7, 0.82, '#fff3a1', null, 0, -0.21);
  for (const x of [-17, 9]) trotter(x, 1);
  save(20, -1 + roll * 1.8, 0.14 * roll);
  path('M1 -6Q0 -16 6 -13L5 -5Z', '#a32c0f', ink, 1);
  path(
    'M-9 1C-10 -10 -1 -13 5 -8Q8 -7 10 -3L15 -2L14 4L8 5L10 8Q5 13 -4 9Q-9 7 -9 1Z',
    grad(0, -10, 0, 11, '#ffb337', '#e35913', '#9b290c', '#ff8f24'),
    ink,
    1.15,
  );
  path('M-4 -3Q-11 -5 -11 -15Q-2 -13 0 -7Z', grad(-7, -14, -6, -4, '#ffb42a', '#a3310d'), ink, 1);
  path('M-8 -12Q-6 -7 -3 -6Q-3 -10 -8 -12Z', '#7e1c0e');
  path('M0 -3Q3 0 6 -3', null, ink, 1.1);
  path('M0 -5L4 -6M-6 4Q-5 7 0 7', null, '#ffbc55', 1.1);
  oval(13, 0, 3.6, 4.1, grad(12, -4, 14, 4, '#ffc153', '#ce4e19'), ink, 1);
  for (const x of [12, 14.6]) oval(x, 0, 0.75, 1.4, '#562119');
  path('M3 4Q8 6 12 4L10 8Q6 8 3 4Z', ink);
  save(12, 7);
  path(
    'M0 -4C7 -7 6 4 1 5Q-4 6 -5 0Q-5 -6 0 -4Z',
    grad(-2, -4, 0, 5, '#ff8960', '#ea1d0b', '#900e13', '#ff7821'),
    ink,
    0.9,
  );
  path('M0 -4Q2 -9 7 -6Q4 -3 0 -4Z', '#90af2c', ink, 0.6);
  oval(-2, -1.6, 1.2, 0.8, '#fff3bd');
  end();
  end();
  if (!still) {
    for (let i = 0; i < (low ? 1 : 3); i++) {
      const u = (t * 0.78 + i * 0.37) % 1;
      save(-13 + i * 10, 13 + u * u * 24, 0, 0.45 + 0.65 * Math.sin(u * Math.PI));
      path('M0 -4Q-3 1 0 2Q3 1 0 -4Z', '#ffc247', '#a14616', 0.44);
      oval(-0.4, 0, 0.45, 0.75, '#fffad4');
      end();
      if (!low && u > 0.82) halo(-13 + i * 10, 35, 9, '#ff9515', Math.sin((u - 0.82) * 17) * 0.6);
    }
  }
  end();
}

export function camp(t, low, still) {
  campStandard(1157, 483, t, -1, still);
  campStandard(1567, 483, t, 1, still);
  // Tuck picnic table, seated NPCs, and campfire slightly behind the main walkway so Hunter walks cleanly in front.
  save(0, -18);
  for (const x of [1168, 1235, 1312]) {
    groundShadow(x, 531, 46, 7);
  }
  save(1168, 530, 0.028 * Math.sin(t * 1.9));
  sprite('guest', -32, -80, 58, 81);
  end();
  save(1248, 531, 0.024 * Math.sin(t * 2.05 + 2));
  sprite('ranger', -29, -78, 59, 79);
  end();

  for (const x of [1189, 1221])
    poly(
      [x - 4, 498, x + 4, 498, x + 6, 531, x - 5, 531],
      grad(x - 5, 498, x + 5, 531, '#a65c32', '#61301e'),
      ink,
      1.4,
    );
  poly(
    [1179, 491, 1231, 491, 1239, 501, 1239, 507, 1173, 507, 1173, 501],
    grad(0, 491, 0, 507, '#fed07a', '#b86d37', '#562b24'),
    ink,
    1.5,
  );
  line([1174, 501, 1239, 501], '#ffd37d', 1.25);

  oval(1206, 496, 14, 4, '#d4a36e', ink, 1.1);
  oval(1204, 492, 10, 5, grad(1196, 488, 1212, 496, '#ee7832', '#9e3817'), ink, 1.1);
  oval(1203, 490, 5, 1.5, '#ffd06e');
  for (const x of [1186, 1224]) {
    oval(x + 4, 491, 4, 4, null, ink, 1.4);
    poly(
      [x - 5, 486, x + 5, 486, x + 4, 497, x - 4, 497],
      grad(x - 5, 486, x + 5, 497, '#c77438', '#783c1f'),
      ink,
      1.1,
    );
    oval(x, 486, 5, 2, '#fff5d4', ink, 0.9);
    if (!low) {
      for (let k = 0; k < 4; k++) {
        const u = (k / 4 + t * 0.55) % 1;
        oval(
          x + Math.sin(u * 6 + t) * 2.8,
          484 - u * 18,
          1.2 + u * 1.4,
          2 + u * 1.2,
          'rgba(255,252,226,' + 0.65 * Math.sin(u * Math.PI) + ')',
        );
      }
    }
  }
  if (!still && !low) smoke(1187, 487, t + 3, 5);

  // Stone-ringed campfire with volumetric flames + whole rotating Spit-Roast Pig!
  save(1316, 527);
  for (let i = 0; i < 11; i++) {
    const a = i * 0.57;
    oval(
      Math.sin(a) * 30,
      Math.cos(a) * 6.2,
      8.2,
      5,
      grad(0, -6, 0, 8, '#f8d294', '#7a5c4f', '#473334'),
      ink,
      1.2,
    );
  }
  for (const s of [-1, 1]) {
    line([s * 18, 4, -s * 17, -2], '#5e2e1b', 6.5);
    oval(s * 18, 4, 3, 3, '#eb9947', ink, 0.9);
    line([s * 40, 0, s * 32, -52], ink, 3.4);
    line([s * 40, 0, s * 32, -52], '#b36b36', 1.5);
    line([s * 35, -38, s * 42, -50], ink, 2.8);
  }
  save(0, 0, 0, 1, 0.72);
  c.globalAlpha = 0.78;
  embers(0, 0, t + 17, false, still ? 0 : low ? 6 : 18);
  end();
  if (!still) smoke(0, -40, t, low ? 5 : 11);
  roastPig(t, low, still);
  end();
  end();
}
