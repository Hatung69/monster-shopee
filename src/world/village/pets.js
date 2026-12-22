import { groundShadow } from './art.js';
import { c, save, end, line, path, oval, grad, halo } from '../../core/canvas.js';
import { sin, PI } from '../../core/math.ts';

const ink = '#3c2023';

function sparkle(x, y, r, color, rot) {
  save(x, y, rot);
  path(
    `M0 ${-r}L${r * 0.25} ${-r * 0.25}L${r} 0L${r * 0.25} ${r * 0.25}L0 ${r}L${-r * 0.25} ${r * 0.25}L${-r} 0L${-r * 0.25} ${-r * 0.25}Z`,
    color,
  );
  end();
}

function heartEmote(x, y, t, alpha) {
  if (alpha <= 0.02) return;
  const bob = sin(t * 4.6) * 2.5;
  save(x, y + bob, sin(t * 3.1) * 0.08, 0.88 + 0.08 * sin(t * 6.2));
  c.globalAlpha *= alpha;
  halo(0, 0, 14, '#ff909e', 0.3);
  oval(0, 0, 9.2, 8.2, '#fff8e8ee', '#6e3424', 1.15);
  path(
    'M0 3.5C-4.3 0.7 -5.2 -2.4 -2.4 -3.5C-1 -4.1 0 -2.7 0 -1.7C0 -2.7 1 -4.1 2.4 -3.5C5.2 -2.4 4.3 0.7 0 3.5Z',
    '#f24b58',
  );
  sparkle(7.5, -6.5, 3.0, '#fff5a6', t * 2);
  end();
}

export function petStride(kind) {
  return kind === 'hen' ? 10.4 : kind === 'cat' ? 11.6 : 13.6;
}

// Natural quadruped walk kinematics: planted ground stance + smooth forward-reaching swing (no inverted crab bends!).
function smoothQuadLeg(
  hipX,
  hipY,
  step,
  phaseOffset,
  walking,
  far,
  isFront,
  furTop,
  furBot,
  pawCol,
  strideLen,
) {
  const phase = (((step + phaseOffset) % (PI * 2)) + PI * 2) % (PI * 2);
  let footX = hipX;
  let footY = -1.2;
  let bendX = hipX + (isFront ? 1.5 : -2.5);

  if (walking) {
    if (phase < PI) {
      // Stance phase: paw planted solidly on ground sweeping smoothly from front to back.
      const u = phase / PI;
      footX = hipX + strideLen * (1 - 2 * u);
      footY = -1.2;
      bendX = (hipX + footX) * 0.5 + (isFront ? 1.2 : -2.6);
    } else {
      // Swing phase: paw lifts gently and arcs smoothly forward.
      const u = (phase - PI) / PI;
      const ease = u * u * (3 - 2 * u);
      footX = hipX - strideLen + 2 * strideLen * ease;
      const lift = sin(u * PI) * 4.6;
      footY = -1.2 - lift;
      bendX = (hipX + footX) * 0.5 + (isFront ? 2.4 : -2.2);
    }
  }

  const midY = (hipY + footY) * 0.52;
  const rTop = isFront ? 3.8 : 4.5;
  const rBot = 2.0;

  // Single smooth tapered organic furry limb silhouette (no boxy segmented sticks!).
  c.beginPath();
  c.moveTo(hipX - rTop, hipY);
  c.quadraticCurveTo(bendX - rTop * 0.65, midY, footX - rBot, footY);
  c.lineTo(footX + rBot, footY);
  c.quadraticCurveTo(bendX + rTop * 0.65, midY, hipX + rTop, hipY);
  c.bezierCurveTo(hipX + rTop + 1, hipY - 4, hipX - rTop - 1, hipY - 4, hipX - rTop, hipY);
  c.closePath();
  c.fillStyle = grad(hipX, hipY, footX, footY, furTop, furBot);
  c.fill();
  c.lineWidth = 1.15;
  c.strokeStyle = ink;
  if (far) c.stroke();
  else {
    c.beginPath();
    c.moveTo(hipX - rTop, hipY - 0.6);
    c.quadraticCurveTo(bendX - rTop * 0.65, midY, footX - rBot, footY);
    c.moveTo(hipX + rTop, hipY + 0.7);
    c.quadraticCurveTo(bendX + rTop * 0.65, midY, footX + rBot, footY);
    c.stroke();
  }

  if (far) {
    c.fillStyle = 'rgba(38, 16, 24, 0.28)';
    c.fill();
  }

  if (!far) {
    save(hipX, hipY, 0, rTop / 4, 1);
    path('M-4 1Q-5 -4 -2 -5L-2 -3Q0 -5 3 -5L2 -3L4 -4L4 1Z', grad(0, -5, 0, 1, furTop + '33', furTop));
    end();
    line([hipX - 1.7, hipY - 3, hipX - 2, hipY - 1, hipX - 1, hipY - 1.5], '#fff2b377', 0.7);
    oval(footX, footY - 1.2, 1.85, 2.1, pawCol);
  }
  // Soft rounded paw pad.
  oval(footX + 1.2, footY + 0.4, 3.2, 2.0, pawCol, ink, 1.05);
  if (!far)
    for (const x of [1.4, 2.8])
      line([footX + x, footY + 1.9, footX + x + 0.1, footY + 0.8], '#a66040', 0.52);
  if (far) oval(footX + 1.2, footY + 0.4, 3.2, 2.0, 'rgba(38, 16, 24, 0.26)');
}

// 1. Refined Village Hen with natural avian walking gait, feathered drumstick thighs & flapping wing.
function drawHen(step, walking, t, nearHunter) {
  const blink = (t * 0.42) % 1 > 0.94;
  const bob = walking ? -Math.abs(sin(step)) * 1.9 : sin(t * 3.1) * 0.55;
  const peck = !walking ? Math.pow(Math.max(0, sin(t * 2.8)), 5) : 0;
  const flutter = walking
    ? sin(step * 2) * 0.28
    : nearHunter > 0.2
      ? sin(t * 14) * 0.22 * nearHunter
      : 0.04 * sin(t * 3);

  // Natural avian legs: slight backward hock bend, planted stance + lifted forward step.
  for (const side of [-1, 1]) {
    const phase = (((step + (side < 0 ? PI : 0)) % (PI * 2)) + PI * 2) % (PI * 2);
    let fx = side * 2.2;
    let fy = -1;
    if (walking) {
      if (phase < PI) {
        const u = phase / PI;
        fx = side * 1.5 + 5.2 * (1 - 2 * u);
      } else {
        const u = (phase - PI) / PI;
        const ease = u * u * (3 - 2 * u);
        fx = side * 1.5 - 5.2 + 10.4 * ease;
        fy = -1 - sin(u * PI) * 3.8;
      }
    }
    const hx = side * 2 - 1;
    const hy = -10.5 + bob;
    const hockX = (hx + fx) * 0.5 - 2.2;
    const hockY = (hy + fy) * 0.52;

    c.beginPath();
    c.moveTo(hx, hy);
    c.quadraticCurveTo(hockX, hockY, fx, fy);
    c.strokeStyle = ink;
    c.lineWidth = 3.0;
    c.stroke();
    c.strokeStyle = side < 0 ? '#c4751c' : '#ffad32';
    c.lineWidth = 1.6;
    c.stroke();

    // 3-toed foot cleanly flat on the ground.
    save(fx, fy, (fy + 1) * 0.12);
    for (const y of [-0.4, 1]) {
      line([-1.6, 0, 0, -0.5, 4, y], ink, 1.7);
      line([-1.6, 0, 0, -0.5, 4, y], side < 0 ? '#c4751c' : '#ffc049', 0.8);
    }
    end();
  }

  save(0, -13.5 + bob, peck * 0.68);
  save(-10, -3, -0.23 + 0.11 * sin(t * 4));
  path(
    'M2 1Q-10 2 -14 -8Q-11 -8 -9 -6Q-11 -11 -9 -13Q-2 -12 2 1Z',
    grad(-9, -12, 0, 1, '#346365', '#182936'),
    ink,
    1,
  );
  path('M-11 -6Q-7 -3 -4 -4M-6 -9L-3 -6', null, '#86b6a8', 0.75);
  end();
  save(-10, -2, -0.14 + sin(t * 5) * 0.07);
  path('M0 0Q-14 -4 -11 -14Q-4 -10 -1 -3Z', '#3b6469', ink, 1.15);
  path('M-1 -2Q-11 -11 -4 -17Q2 -11 2 -3Z', grad(-8, -15, 2, -2, '#fff9df', '#e5a44d'), ink, 1.15);
  end();

  path(
    'M-13 -1Q-12 -11 -1 -10Q9 -10 12 -2Q13 7 0 8Q-11 8 -13 -1Z',
    grad(-8, -11, 6, 9, '#fffce6', '#f7d58b', '#cf8638'),
    ink,
    1.3,
  );
  oval(3, -3, 7, 4.2, '#fffef088');

  const headBob = walking ? sin(step * 2) * 1.9 : 0;
  save(8 + headBob, -7 + peck * 2.3, peck * 0.46);
  path(
    'M-5 -2Q-8 4 -10 6L-7 5L-8 9L-4 7L-2 10L1 7L4 8L6 3Z',
    grad(0, 1, 0, 9, '#fffae0', '#e7a141'),
    ink,
    0.8,
  );
  path(
    'M-5 5Q-6 -7 1 -10Q9 -11 9 -3Q9 5 1 6Z',
    grad(-3, -10, 8, 5, '#fffbe4', '#f2c36b', '#d98f3f'),
    ink,
    1.25,
  );
  save(0, -9, 0.09 * sin(2 * step - 0.6) + 0.05 * sin(5 * t));
  c.translate(0, 9);
  path('M-2 -9Q-3 -15 1 -13Q4 -17 6 -12Q10 -13 8 -8Z', '#f23c26', ink, 1.05);
  path('M0 -11Q2 -14 4 -11M5 -10L7 -10', null, '#ff9861', 0.9);
  end();
  oval(7.5, -2.5, 1.9, 2.6, '#d9281e', ink, 0.85);
  path('M8.5 -6.5L14.2 -4.5L8.5 -2.8Z', '#ffbe2b', ink, 1.0);
  path('M8 -5L12 -4.5L9 -4', null, '#96411a', 0.6);
  path('M-2 1L0 4L2 2M-4 0L-3 2', null, '#b16a2a', 0.7);
  oval(6.9, -3.3, 0.55, 1, '#ff9465');
  if (blink) line([3.2, -6.2, 6.2, -6.2], ink, 1.25);
  else {
    oval(4.8, -6.2, 1.5, 1.7, ink);
    oval(5.2, -6.8, 0.5, 0.5, '#fff');
  }
  end();

  save(2, -3, flutter);
  path(
    'M4 0Q2 -7 -8 -4L-14 -1L-11 0L-13 2L-10 3L-10 5Q-2 9 4 2Z',
    grad(0, -5, 0, 6, '#fffee4', '#f8c65d', '#aa501d'),
    ink,
    1,
  );
  for (let i = 0; i < 3; i++) {
    save(-3 - i * 0.8, -2 + i * 2.45, -0.32 + i * 0.12);
    path('M4 -1Q0 -2 -6 0Q-4 3 2 1', grad(0, -1, 0, 2, '#fff7c6', '#d28a37'), '#ad6028', 0.52);
    end();
  }
  path('M4 0Q2 -5 -4 -3L-2 -1L-4 0L-1 1L-2 3Q3 4 4 0Z', '#fff3bd', '#c68e47', 0.6);
  end();
  end();
}

// 2. Refined Ginger Tabby Cat with organic tapered legs, smooth feline trot & soft fur shading.
function drawCat(step, walking, t, nearHunter) {
  const blink = (t * 0.35 + 0.4) % 1 > 0.94;
  const bob = walking ? -1.9 * sin(step) ** 2 : sin(t * 2.6) * 0.55;
  const fur = grad(0, -9, 0, 8, '#ffcf76', '#f29432', '#c2531d');

  // Far legs (diagonal trot gait: back-far + front-far offset by PI).
  smoothQuadLeg(-9.5, -11.5 + bob, step, PI, walking, true, false, '#df7c2c', '#f2a854', '#fff0cc', 5.8);
  smoothQuadLeg(8.5, -11.5 + bob, step, 0, walking, true, true, '#df7c2c', '#f2a854', '#fff0cc', 5.8);

  save(0, -14 + bob, walking ? sin(step * 2) * 0.04 : 0);
  // Tail joints trail the base and curl independently at the tip.
  save(-12, -2, 0.22 * sin(t * 3.4) + 0.3 * nearHunter);
  path('M1 2Q-12 2 -13 -12L-7 -12Q-6 -4 1 -4Z', '#f28829', ink, 1.1);
  path('M-12 -8L-7 -10L-7 -7L-11 -5Z M-10 -3L-6 -6L-4 -4L-7 -1Z', '#a5461d');
  save(-10, -10, sin(t * 4.5 - 0.9) * 0.43);
  path(
    'M-2.6 0Q-3 -9 -8 -8C-14 -6 -14 -14 -7 -14Q2 -14 2.7 0',
    grad(-6, -13, -3, 0, '#ffcd65', '#ec7e20'),
    ink,
    1.05,
  );
  path('M-3 -5L1 -7L2 -4L-3 -3Z M-6 -9L-4 -13L-1 -11L-4 -8Z', '#ae441a');
  path('M-8 -13C-13 -13 -14 -7 -8 -8Z', '#fff8db');
  end();
  end();
  path('M-15 0C-15 -11 -6 -8 1 -7L11 -8Q17 -5 13 4C9 9 2 5 -4 7Q-15 10 -15 0Z', fur, ink, 1.2);
  path('M-9 5Q-5 2 4 3L12 0L11 5Q5 6 -9 5Z', '#fff0c8');
  for (const x of [-10, -5, 0]) {
    save(x, -6.6);
    path('M-1.5 0Q-1 3 2 5Q1 2 1 0Z', '#9f411a');
    end();
  }
  path('M-11 -5Q-9 -7 -4 -6L-6 -5Z', '#ffe595');
  // Articulated head with twitching ears & collar bell.
  const headTilt = walking ? sin(step) * 0.05 : sin(t * 2.2) * 0.07;
  save(12.5, -6.8, headTilt);
  const earTwitch = Math.pow(Math.max(0, sin(t * 1.9)), 12) * 0.24;
  save(3, -6.5, earTwitch);
  path('M-4 0L-1 -8.5L4 -1Z', '#e07628', ink, 1.2);
  path('M-2 -1L-0.5 -5.8L2 -1Z', '#ffc0a8');
  end();
  save(-5, -5.8, -earTwitch * 0.6);
  path('M-4 0L-3 -8.5L3 -2Z', '#f2953a', ink, 1.2);
  path('M-2 -1.5L-2 -6L1 -2Z', '#ffc0a8');
  end();

  path('M-9 -1Q-9 -8 0 -8Q9 -8 10 0L11 3L9 3Q7 9 -2 8L-8 6L-6 5L-11 3L-9 2Z', fur, ink, 1.15);
  path('M-8 -2L-2 -1L-7 0M-8 1L-3 2L-7 3', '#a6491f');
  path('M-3 5Q2 4 3 1Q5 0 8 1L8 5Q4 9 -3 6Z', '#fff3d0');
  oval(5.0, 2.6, 4.6, 3.0, '#fff2d0');
  line([-2, -7.2, -1, -4.4], '#a3481e', 1.4);
  line([1, -7.5, 1.5, -4.4], '#a3481e', 1.4);
  if (blink) line([2.6, -1.2, 6.0, -1.2], ink, 1.3);
  else {
    oval(4.4, -1.4, 2.0, 2.4, '#ffce3b', ink, 0.85);
    oval(4.8, -1.4, 0.85, 1.7, ink);
    oval(5.1, -2.1, 0.6, 0.6, '#fff');
  }
  oval(8.4, 1.3, 1.3, 1.0, '#d95b58');
  path('M8 2Q7 5 4 3M8 2L9 3', null, '#803c27', 0.65);
  path('M4 2L-3 1M4 3L-4 4M4 4L-2 6', null, '#fff9dd', 0.54);
  line([8.4, 2.8, 13, 2.1], '#4a2b2288', 0.75);
  line([8.0, 3.6, 12.6, 4.4], '#4a2b2288', 0.75);

  line([-6, 7.0, 5.2, 8.0], '#227a7e', 3.0);
  line([-6, 6.4, 5.2, 7.4], '#58d4d4', 0.95);
  const bellSwing = walking ? sin(step * 2) * 1.2 : 0;
  oval(4.6 + bellSwing, 9.8, 2.4, 2.4, grad(3, 8, 6, 12, '#fff5a6', '#f2aa24'), ink, 0.85);
  oval(4.6 + bellSwing, 10.6, 0.55, 0.7, ink);
  if (walking && sin(step * 2) > 0.6) sparkle(6.2 + bellSwing, 8.6, 3.2, '#fffbd0', t * 3);
  end();
  end();

  // Near legs (clean diagonal trot offset).
  smoothQuadLeg(-7.2, -11.5 + bob, step, 0, walking, false, false, '#ee8834', '#f7b25c', '#fff0cc', 5.8);
  smoothQuadLeg(10.8, -11.5 + bob, step, PI, walking, false, true, '#ee8834', '#f7b25c', '#fff0cc', 5.8);

  if (nearHunter > 0.08) heartEmote(14, -36, t, nearHunter);
}

// 3. Refined Village Hound Dog with organic tapered legs, smooth bounding trot & wagging tail.
function drawDog(step, walking, t, nearHunter) {
  const blink = (t * 0.38 + 0.15) % 1 > 0.94;
  const bob = walking ? -2.5 * sin(step) ** 2 : sin(t * 3) * 0.65;
  const fur = grad(0, -9, 0, 8, '#f5ac56', '#ce6529', '#883419');

  // Far legs.
  smoothQuadLeg(-10.5, -13 + bob, step, PI, walking, true, false, '#bd6228', '#d9894c', '#fff0cb', 6.8);
  smoothQuadLeg(9.5, -13 + bob, step, 0, walking, true, true, '#bd6228', '#d9894c', '#fff0cb', 6.8);

  save(0, -16 + bob, walking ? sin(step * 2) * 0.05 : 0);
  const wag = sin(t * 9) * (0.3 + nearHunter * 0.48);
  save(-13, -2, wag);
  path(
    'M2 2Q-9 2 -13 -8L-11 -8L-15 -14L-12 -13L-12 -18Q-3 -17 -3 -9L-1 -10Q-2 -4 2 -3Z',
    grad(-10, -15, -6, 0, '#ffbb52', '#b5411a'),
    ink,
    1.1,
  );
  path('M-13 -13L-10 -12L-11 -17Q-6 -15 -5 -11L-8 -12L-7 -9Z', '#fff8d9');
  end();
  path('M-16 -1Q-16 -10 -5 -9L7 -8L14 -11L17 -1Q17 11 5 7Q0 5 -8 8Q-17 7 -16 -1Z', fur, ink, 1.3);
  path('M-13 -6Q-9 -10 -1 -8L7 -7Q1 -6 -3 -2L-4 -4L-9 -1Z', '#863019');
  path('M5 -7Q12 -12 17 -4L19 0L16 0L17 3L15 3L13 8Q3 9 -2 5L4 2L2 1L6 -1Z', '#fff0ca', '#943c20', 0.7);
  save(
    13,
    -8 + sin(t * 4) * 0.45,
    (walking ? sin(step) * 0.08 : sin(t * 3.5) * 0.07) - nearHunter * 0.22,
  );
  path('M-10 0Q-11 -10 0 -10Q9 -10 10 -1L10 5Q3 12 -7 7L-6 6L-10 5Z', fur, ink, 1.2);
  path('M6 -8Q10 -5 9 0L6 1Q9 -3 6 -8Z M-2 1L0 2L1 1Q1 5 7 6Q3 10 -5 6Z', '#fff1ce');
  path('M2 -5Q4 -8 6 -6L5 -5Z', '#ffedb8');
  oval(8.0, 2.3, 6.5, 4.2, '#ffefc8', ink, 1.15);
  save(9.4, 4, 0.11 * sin(t * 6), 1, 0.84 + 0.18 * sin(t * 11));
  path('M-2 0C-3 7 3 7 3 0Z', '#fb6b71', ink, 0.8);
  line([0, 1, 0, 3], '#c42d40', 0.6);
  end();
  path('M4 2Q6 5 12 3', null, ink, 0.82);
  for (const x of [8, 10]) oval(x, 1.6, 0.38, 0.38, '#935738');
  oval(13.4, 0.8, 2.2, 1.7, '#28181f');
  oval(13.0, 0.2, 0.65, 0.45, '#ffffffaa');
  if (blink) line([3.5, -2.1, 6.8, -2.1], ink, 1.4);
  else {
    oval(5.1, -2.1, 2.0, 2.4, ink);
    oval(5.6, -2.9, 0.7, 0.7, '#fff');
  }
  save(-3, -3.8, (walking ? sin(step * 2) * 0.18 : 0.055 * sin(t * 5)) - 0.1);
  path(
    'M-2 -3Q-9 -2 -9 8L-7 7L-7 11Q-3 13 1 9Q4 0 -2 -3Z',
    grad(-7, -3, 0, 9, '#af5228', '#68261c', '#451a1c'),
    ink,
    1.1,
  );
  path('M-7 4Q-5 -2 -2 -1L-4 2L-3 1L-4 5Z', '#d67939');
  end();

  line([-6.8, 7.4, 5.2, 9.0], '#c42b26', 3.2);
  line([-6.8, 6.8, 5.2, 8.4], '#ff7a66', 0.95);
  const bellSwing = walking ? sin(step * 2) * 1.4 : 0;
  oval(5.0 + bellSwing, 10.8, 2.6, 2.6, grad(3, 9, 7, 13, '#fff5a6', '#e89d20'), ink, 0.9);
  oval(5 + bellSwing, 11.6, 0.6, 0.8, ink);
  if (nearHunter > 0.1 || (walking && sin(step * 2) > 0.55))
    sparkle(7.0 + bellSwing, 9.6, 3.4, '#fffbd0', t * 3.5);
  end();
  end();

  // Near legs.
  smoothQuadLeg(-8.2, -13 + bob, step, 0, walking, false, false, '#cf6f30', '#e89d5a', '#fff0cb', 6.8);
  smoothQuadLeg(11.8, -13 + bob, step, PI, walking, false, true, '#cf6f30', '#e89d5a', '#fff0cb', 6.8);

  if (nearHunter > 0.08) heartEmote(15, -40, t, nearHunter);
}

export function pet(kind, step, walking, t, nearHunter = 0) {
  const bird = kind === 'hen';
  const rx = bird ? 13 : kind === 'cat' ? 16 : 19;
  // Soft directional cast shadow + tight contact shadow grounding every pet onto the street.
  groundShadow(4, 1.8, rx * 1.45, 6, 0.22);
  groundShadow(0, 0.8, rx, 4);
  if (bird) drawHen(step, walking, t, nearHunter);
  else if (kind === 'cat') drawCat(step, walking, t, nearHunter);
  else drawDog(step, walking, t, nearHunter);
}
