import { c, save, end, path, oval, grad, along } from '../../core/canvas.js';
import { hinge, clamp, sin, cos } from '../../core/math.ts';
import { solo } from '../../game/solo.ts';
import { groundAt } from '../../village/model.ts';
import { groundShadow, sprite, spriteCrop } from './art.js';
import { pet, petStride } from './pets.js';

const ink = '#321c22';

// Non-overlapping NPC strolls behind the Hunter's walkway, and pets along distinct front street zones.
const routes = [
  // Static Guild Hunters beside Hunt Board (standing cleanly behind the walkway plane)
  { kind: 'huntress', from: 774, to: 774, offset: -11, speed: 0, phase: 2, size: 0.92, idleFace: 1 },
  { kind: 'warrior', from: 1018, to: 1018, offset: -12, speed: 0, phase: 0, size: 0.89, idleFace: -1 },
  // Walking village locals along the rear promenade (never blocking or ghosting over the player)
  { kind: 'farmer', from: 295, to: 1175, offset: -7, speed: 46, phase: 5, size: 0.88 },
  { kind: 'angler', from: 1090, to: 1945, offset: -5, speed: 52, phase: 14, size: 0.89 },
  { kind: 'huntress', from: 1360, to: 2150, offset: -9, speed: 68, phase: 9, size: 0.93 },
  // Village pets in separate non-overlapping street territories along the front cobblestone edge
  { kind: 'hen', from: 325, to: 645, offset: 11, speed: 54, phase: 1.2, size: 0.92 },
  { kind: 'cat', from: 985, to: 1465, offset: 12, speed: 84, phase: 3.4, size: 0.92 },
  { kind: 'hen', from: 1495, to: 1785, offset: 11, speed: 48, phase: 6.1, size: 0.88 },
  { kind: 'dog', from: 1805, to: 2165, offset: 13, speed: 98, phase: 4.5, size: 0.96 },
];

// The stance foot travels back exactly as fast as the route advances.
const stride = 11;
function footKinematics(step, side, walking) {
  if (!walking) {
    return { x: side * 6.6, y: 0, pitch: 0 };
  }
  const phase = (((step + (side < 0 ? Math.PI : 0)) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

  if (phase < Math.PI) {
    // Keep the sole level during ground contact.
    const u = phase / Math.PI;
    const x = stride * (1 - 2 * u);
    return { x, y: 0, pitch: 0 };
  }
  // Swing: knee lifts forward, foot clears cobblestones smoothly, then reaches for landing.
  const u = (phase - Math.PI) / Math.PI;
  const smooth = u * u * (3 - 2 * u);
  const x = -stride + 2 * stride * smooth;
  const lift = Math.pow(sin(u * Math.PI), 1.15) * 6;
  const pitch = (0.35 - u * 0.6) * sin(u * Math.PI);
  return { x, y: -lift, pitch };
}

export function legPose(step, side, walking, bob) {
  const hip = { x: side * (walking ? 0.6 : 5), y: -26 + bob };
  const foot = footKinematics(step, side, walking);
  const ankle = { x: foot.x, y: foot.y - 5.8 };
  const knee = hinge(hip, ankle, 12.2, 11.8, 1);
  return { hip, knee, ankle, pitch: foot.pitch };
}

function drawLeg(kind, side, step, walking, bob) {
  const { hip, knee, ankle, pitch } = legPose(step, side, walking, bob);
  const boot = kind + 'Boot';
  // The cuff follows the shin. The toe rolls independently around the ankle.
  along(hip, knee, (d) => {
    c.rotate(-Math.PI / 2);
    sprite(kind + 'Leg', -8, -5, 16, d + 10);
  });
  along(knee, ankle, (d) => {
    c.rotate(-Math.PI / 2);
    spriteCrop(boot, 0, 0, 0.72, 0.62, -6, -1.6, 12, d + 3);
  });
  save(ankle.x, ankle.y, pitch);
  spriteCrop(boot, 0, 0.42, 1, 0.58, -6, -4, 17, 10.1);
  end();
}

// Smooth curved bamboo fishing rod anchored directly into the Angler's hands (no gap!).
function catchOfDay(t) {
  save(13, -36, sin(t * 2.6) * 0.04);
  // Continuous arched bamboo rod starting right inside his hands at y = +25 up to tip (39, -60).
  c.beginPath();
  c.moveTo(-2, 25);
  c.bezierCurveTo(0, -4, 12, -48, 39, -60);
  c.strokeStyle = ink;
  c.lineWidth = 3.4;
  c.stroke();
  c.strokeStyle = grad(-2, 25, 39, -60, '#965624', '#e8ac56', '#ffe49e');
  c.lineWidth = 1.7;
  c.stroke();

  // Gentle swaying fishing line & shimmering watercolor fish.
  save(39, -60, 0.14 + 0.1 * sin(t * 3.0));
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(2.5 * sin(t * 2.5), 26, 0, 52);
  c.strokeStyle = '#6e584a99';
  c.lineWidth = 0.85;
  c.stroke();
  save(0, 52, 0.11 * sin(t * 3.6));
  path(
    'M0 0Q9.5 5 1 17.5L5.5 23L0 21L-5 23L-1 17.5Q-9.5 6 0 0',
    grad(-5, 0, 5, 18, '#286c8c', '#74dce0', '#fffcd4'),
    '#2a2228',
    1.05,
  );
  oval(1, 5, 1, 1, ink);
  end();
  end();
  end();
}

function person(kind, step, walking, t) {
  const bob = walking ? -Math.abs(sin(step)) * 2.6 : -2.8 + sin(t * 2.1) * 0.47;

  if (kind === 'warrior' || kind === 'huntress') {
    const sway = walking ? 0.13 + 0.08 * cos(step) : 0.035 * sin(t * 2);
    save(-8, -36 + bob, sway);
    path(
      'M-6 -1L6 1Q4 15 8 26Q-1 30 -8 27L-16 28Q-12 21 -6 -1Z',
      grad(-14, 8, 7, 13, '#7f1721', '#d4492e', '#7d1820', '#451625'),
      ink,
      0.9,
    );
    path('M-10 24L-4 6L-5 24L-8 26Z', '#78202a');
    path('M-11 22Q-6 9 -4 5L-8 21Z', '#ffb56288');
    path('M-14 25Q-8 23 -3 25L5 24', null, '#ffe28c', 1.2);
    end();
  }

  // Articulated far leg, then near leg.
  drawLeg(kind, -1, step, walking, bob);
  drawLeg(kind, 1, step, walking, bob);

  // Overlap the tops of the trousers with the illustrated belt.
  save(0, -28 + bob, walking ? 0.035 * cos(step) : 0.02 * sin(t * 1.6));
  const width = kind === 'angler' ? 44 : 50;
  sprite(kind, kind === 'warrior' ? -25 : -29, -59, width, 63);
  if (kind === 'angler') catchOfDay(t);
  if (kind === 'warrior') {
    save(17, -13, 0.14 * sin(t * 2));
    sprite('wyvernPoster', -6, -7, 23, 26);
    oval(-3, 9, 4, 4, '#625670', ink, 1.15);
    end();
  }
  end();
}

function barkLine(id) {
  const outcome = solo.lastResult?.outcome;
  if (id === 'warrior') {
    if (outcome === 'won') return 'Magnificent hunt! Cindercrest fell!';
    if (outcome === 'lost' || outcome === 'abandoned') return 'Sharpen up and strike back, Hunter.';
    return 'Cindercrest prowls Verdant Hollow.';
  }
  if (id === 'huntress') {
    if (outcome === 'won') return 'The whole guild is cheering for you!';
    if (outcome === 'lost' || outcome === 'abandoned') return 'Rest by the camp and check your gear.';
    return 'Check the Hunt Board when ready!';
  }
  if (id === 'shop') {
    if (outcome === 'won') return 'A victor’s tonic is on the house!';
    return 'Fresh Mega Potions brewing soon!';
  }
  if (id === 'smithy') {
    if (outcome === 'won') return 'Bring those Wyvern scales to my forge!';
    return 'Finest blades in the valley — soon!';
  }
  return '';
}

export function streetLife(view, time, hunter, front, low) {
  let activeBark = null;

  for (const route of routes) {
    const { kind, from, to, offset, speed, phase, size, idleFace } = route;
    const isFront = offset > 0;
    if (isFront !== front) continue;

    const t = time + phase;
    const length = to - from;
    const leg = length / (speed || 1) + 2.6;
    const cycle = t % (2 * leg);
    const moveFacing = speed ? (cycle < leg ? 1 : -1) : (idleFace ?? 1);
    const distance = Math.min(length, (cycle % leg) * speed);
    const x = moveFacing === 1 ? from + distance : to - distance;
    if (x < view.left - 90 || x > view.left + view.span + 90) continue;

    const animal = kind === 'hen' || kind === 'dog' || kind === 'cat';
    const distToHunter = Math.abs(hunter.x - x);
    const nearFactor = clamp(1 - (distToHunter - 32) / 68, 0, 1);

    // Static NPCs turn gently toward the Hunter when close.
    const facing = !speed && distToHunter < 115 ? (hunter.x >= x ? 1 : -1) : moveFacing;
    const walking = speed > 0 && distance < length;
    const step = (distance * Math.PI) / (size * (animal ? petStride(kind) : stride * 2));
    const y = groundAt(x, offset);

    save(x, y, 0, size * facing, size);
    if (!animal) {
      // Soft directional cast shadow + warm contact shadow grounding every NPC onto the cobblestones.
      groundShadow(5 * facing, 1.4, 31, 7, 0.22);
      groundShadow(0, 0.4, 21, 4.6);
    }
    if (walking && !low && speed > 62) {
      const u = (distance / 28) % 1;
      oval(-10 - 18 * u, -4 * u, 3.5 + 7 * u, 1.8 + 2.8 * u, 'rgba(255,232,184,' + 0.36 * (1 - u) + ')');
    }
    if (animal) pet(kind, step, walking, t, nearFactor);
    else person(kind, step, walking, t);
    end();

    if (!speed && nearFactor > 0.15 && (!activeBark || distToHunter < activeBark.dist)) {
      activeBark = { x, y: y - 94, text: barkLine(kind), alpha: nearFactor, dist: distToHunter };
    }
  }

  // Also check proximity barks for Merchant (Shop) and Blacksmith (Smithy) on the back pass.
  if (!front) {
    const stationsNpc = [
      { id: 'shop', x: 520, y: groundAt(520, -138) },
      { id: 'smithy', x: 1280, y: groundAt(1280, -118) },
    ];
    for (const npc of stationsNpc) {
      const d = Math.abs(hunter.x - npc.x);
      const a = clamp(1 - (d - 42) / 62, 0, 1);
      if (a > 0.15 && (!activeBark || d < activeBark.dist)) {
        activeBark = { x: npc.x, y: npc.y, text: barkLine(npc.id), alpha: a, dist: d };
      }
    }
    if (activeBark && activeBark.x > view.left - 80 && activeBark.x < view.left + view.span + 80) {
      return activeBark;
    }
  }
}
