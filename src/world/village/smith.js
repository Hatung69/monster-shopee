import { c, save, end, path, grad, halo, oval, line, along } from '../../core/canvas.js';
import { hinge, rangeEase } from '../../core/math.ts';
import { groundShadow, sprite } from './art.js';
import { smoke, embers } from './fire.js';

const ink = '#391b19';
const strike = { x: 895, y: 500 };
const waist = { x: 943, y: 494 };
const jaws = { x: 915, y: 502 };

export function hammerPose(t) {
  const phase = (t * 0.78) % 1;
  const recoil = Math.sin(Math.PI * rangeEase(phase, 0.024, 0.17));
  // Brief contact before the wrist rebounds, then accelerate into the next blow.
  const fall = Math.max(0, (phase - 0.74) / 0.26);
  const lift = rangeEase(phase, 0.17, 0.72) * (1 - rangeEase(fall * fall, 0, 1)) + 0.08 * recoil;
  const bend = 1 - lift;
  const lean = -0.21 * bend;
  // Both sleeve sockets rotate with the apron around the planted waist.
  const socket = (x, y) => ({
    x: waist.x + x * Math.cos(lean) - y * Math.sin(lean),
    y: waist.y + x * Math.sin(lean) + y * Math.cos(lean),
  });
  const shoulder = socket(-17, -24);
  const hand = {
    x: strike.x + 25 - 8 * lift - 10 * Math.sin(lift * Math.PI),
    y: strike.y - 8 - 42 * lift,
  };
  const elbow = hinge(shoulder, hand, 18, 17, 1);
  // The hot end stays on the anvil. The handles give slightly at impact.
  const angle = -0.3 - 0.09 * lift + 0.035 * recoil;
  const grip = { x: jaws.x + 32 * Math.cos(angle), y: jaws.y + 32 * Math.sin(angle) };
  const tongShoulder = socket(16, -21);
  return {
    phase,
    lift,
    swing: 0.88 * lift,
    lean,
    shoulder,
    elbow,
    hand,
    angle,
    grip,
    tongShoulder,
    tongElbow: hinge(tongShoulder, grip, 19, 21, 1),
  };
}

// Sleeve and cuff overlap the elbow. The glove closes over the tool in a later pass.
function arm(shoulder, elbow, hand) {
  along(shoulder, elbow, (length) => {
    c.rotate(-Math.PI / 2);
    sprite('sleeve', -8.7, -8, 17.4, length + 12.5);
  });
  along(elbow, hand, (length) => {
    c.rotate(-Math.PI / 2);
    sprite('bracer', -6.1, -1.8, 12.2, length - 1.6);
  });
}

function glove() {
  save(0, 0, -0.28, -1, 1);
  sprite('glove', -7.8, -7.3, 15.3, 14.6);
  end();
}

function hotSteel(pulse, flash) {
  save(strike.x, strike.y);
  groundShadow(2, 34, 37, 7);
  sprite('anvil', -35, 2, 58, 34);
  // Firelight travels down the bevel, fading before the cool iron waist.
  save();
  c.globalAlpha = 0.48 + pulse * 0.25;
  path('M-15 3L17 3L22 4L17 5L-16 5Z', grad(-15, 2, 22, 4, '#ffd28722', '#ffb341', '#fff5c5'));
  path('M20 5Q9 9 8 15Q8 18 12 20Q6 19 6 14Q7 9 20 5Z', grad(9, 6, 6, 19, '#ffc04a', '#ff531100'));
  end();
  path(
    'M-19 2L-14 .1L11 0L18 .4L21 1L21 3.7L10 4L-16 3.7Z',
    grad(-19, 0, 21, 0, '#ff9320', '#fff5ad', '#ffffdb', '#ffb51e', '#ba381c', '#58302a'),
    '#ac2c12',
    0.8,
  );
  path('M-18 2L-6 2.3L10 1.8L19 1.9L20 3.6L-15 3.7Z', grad(0, 1.7, 0, 4, '#ff933355', '#cd2b0d'));
  path('M-18 2L-13 1L8 .6L15 1.5L3 2.1L-9 2.5Z', '#fffde1');
  line([-15, 3.6, -7, 3.8, 4, 3.6, 13, 4], '#ff5a0f', 0.8);
  for (let i = 0; i < 12; i++) {
    const x = ((i * 13) % 29) - 13,
      y = 1 + (i % 4) * 0.64;
    line([x, y, x + 0.65 + (i % 2), y - 0.18], i % 3 ? '#ff761477' : '#913317aa', 0.36);
  }
  halo(0, 2, 26 + flash * 12, '#ff7512', 0.31 + pulse * 0.08);
  halo(14, 8, 18, '#ff8014', 0.18 + pulse * 0.09);
  end();
}

function tongs(angle) {
  save(jaws.x, jaws.y, angle);
  for (const side of [-1, 1]) {
    save(0, 0, 0, 1, side);
    path(
      'M-3 .9L.6 1.4L6 -.9Q16 -2.6 39 -3.6L41 -2.2Q19 -1.3 7 1L2 3.4L-3 2.6Z',
      grad(-2, 0, 35, 0, '#ffab35', '#71312a', '#8a7771', '#343044'),
      ink,
      0.7,
    );
    line([8, -0.8, 21, -2, 39, -3.2], '#ffc676', 0.47);
    end();
  }
  oval(7, 0, 2.6, 2.6, grad(6, -2, 9, 2, '#ffe087', '#65301b'), ink, 0.7);
  oval(7, 0, 1.35, 1.35, '#4f2924');
  oval(6.7, -0.38, 0.94, 0.8, '#d69d67');
  line([6, -0.4, 7.1, -0.9], '#ffecb0', 0.39);
  end();
}

function impactVFX(phase, low) {
  if (phase > 0.42) return;
  save(strike.x, strike.y);
  const f = phase / 0.42;
  const inv = 1 - f;

  halo(0, 0, 39, '#ff8014', 0.32 * inv * inv);
  halo(0, 0, 10, '#fff5ba', 0.51 * inv ** 3);
  save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = Math.min(1, f * 9) * inv;
  const count = low ? 12 : 28;
  for (let i = 0; i < count; i++) {
    const angle = ((i * 73) % 100) / 100;
    const dx = Math.cos(angle * Math.PI * 1.18 - 0.1) * (28 + (i % 5) * 9) * (i % 2 ? 1 : -1);
    const dy = 26 + (i % 6) * 12;
    const x = dx * f;
    const y = -dy * f + 72 * f * f;
    if (y > 6) continue;
    const vy = 144 * f - dy;
    const tail = Math.hypot(dx, vy) * Math.min(f, 0.064);
    save(x, y, Math.atan2(vy, dx), tail, 0.38 + inv * 0.42);
    path('M0 0Q0 1 -1 0Q0 -1 0 0', i % 4 ? '#ffab27' : '#ffffc9');
    end();
    oval(x, y, 0.48, 0.45, '#fff7c5');
  }
  end();
  end();
}

const blades = [
  { name: 'rackSword', x: 838, w: 14, h: 48 },
  { name: 'rackKnife', x: 854, w: 10, h: 36 },
  { name: 'rackCleaver', x: 870, w: 12, h: 41 },
];

// Damped swing from the same contact clock as the sparks. Each blade hangs by its ring.
export function rackSwing(phase, index) {
  return Math.sin(phase * (31 + index * 5)) * 0.088 * Math.exp(-phase * 6.2) * (1 - phase) ** 2;
}

function weaponRack(phase, still) {
  // Keep the entire rack to the left of the hammer's lowest arc.
  save(-12, 445);
  for (const x of [831, 877]) {
    save(x, 0);
    path('M-2.8 -3H2.8L3.2 53H-3.2Z', grad(-3, 0, 3, 0, '#582412', '#bc7640', '#6c381c'), ink, 1);
    line([-1, 7, -1, 44], '#f6be6877', 0.7);
    for (const y of [9, 43]) {
      line([-3.3, y, 3.3, y], ink, 4.2);
      line([-3, y, 3, y], '#ab733f', 2.6);
      oval(0, y, 0.8, 0.8, '#fff1ae');
    }
    end();
  }
  path('M827 49H881L884 55H824Z', grad(0, 49, 0, 55, '#d49142', '#88431e', '#411f16'), ink, 1);
  line([828, 50, 880, 50], '#faca73', 0.7);
  path(
    'M828 -4L832 -7H877L880 -4V2L877 5H831L828 2Z',
    grad(0, -7, 0, 5, '#e8aa5a', '#85431e', '#482318'),
    ink,
    1.25,
  );
  line([831, -4, 852, -4.6, 877, -4], '#ffd79488', 0.85);
  line([830, 2, 863, 1, 879, 2], '#33151b', 1);
  for (const x of [832, 876]) {
    save(x, 0);
    path('M-2 -6H2V5H-2Z', grad(-2, 0, 2, 0, '#533126', '#e8bb70', '#784023'), ink, 0.75);
    oval(0, -1, 1, 1, '#ffd98d', ink, 0.65);
    end();
  }
  blades.forEach(({ name, x, w, h }, i) => {
    save(x, 0, still ? 0 : rackSwing(phase, i));
    sprite(name, -w / 2, -2.1, w, h);
    oval(0, 0, 1.15, 1.15, '#95603b', ink, 0.7);
    oval(-0.3, -0.35, 0.48, 0.48, '#ffecaf');
    end();
  });
  end();
}

function blacksmith(t, low, still, pulse) {
  save();
  const { phase, lift, swing, lean, shoulder, elbow, hand, angle, tongShoulder, tongElbow, grip } =
    hammerPose(t);
  weaponRack(phase, still);
  const bend = 1 - lift;
  const flash = still ? 0 : Math.max(0, 1 - phase / 0.22) ** 2;
  groundShadow(949, 531, 46, 8, 0.22);
  groundShadow(943, 530, 33, 6);
  sprite('workBoots', 914, 490, 55, 42);
  save(waist.x, waist.y, lean);
  sprite('apron', -23, -33, 46, 55);
  halo(17, -4, 24, '#ff7c18', 0.14 + 0.09 * pulse);
  end();
  arm(shoulder, elbow, hand);
  arm(tongShoulder, tongElbow, grip);
  halo(tongElbow.x + 4, tongElbow.y - 5, 18, '#ff992b', 0.19 + 0.12 * pulse);
  save(941 - 7 * bend, 462 + 6 * bend, -0.18 * bend);
  sprite('smith', -24, -39, 47, 55);
  end();

  hotSteel(pulse, flash);
  tongs(angle);
  save(grip.x, grip.y, angle);
  glove();
  end();
  // Fingers and haft are one painted piece, pivoted at the grip, with the striking face at (-25, 8).
  save(hand.x, hand.y, swing);
  sprite('hammerGrip', -29.8, -10.35, 39.2, 18.8);
  end();
  halo(924, 498, 27, '#ff6a10', 0.11 + 0.23 * flash);
  if (!still) impactVFX(phase, low);
  end();
}

export function forge(t, low, still) {
  if (!still) smoke(1037, 325, t, low ? 8 : 16, '#fff3de');
  const hearthPulse = 0.5 + 0.5 * Math.sin(t * 7.2);
  halo(1024, 504, 84 + 10 * hearthPulse, '#ff5c12', 0.48 + 0.14 * hearthPulse);
  save(1024, 505, 0, 1.32, 1.2);
  embers(0, 0, t, false, still ? 0 : low ? 8 : 20);
  end();

  halo(856, 451, 32, '#ffb830', 0.48 + 0.12 * Math.sin(t * 6));
  blacksmith(still ? 0.6 : t, low, still, hearthPulse);
}
