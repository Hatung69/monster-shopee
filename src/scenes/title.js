import { background, grass, thicket } from '../world/forest.js';
import { session, viewport } from '../game/state.js';
import { clamp, min, sin } from '../core/math.ts';
import { c, end, grad, oval, rect, save } from '../core/canvas.js';
import { skeleton } from '../wyvern/skeleton.js';
import { monster } from '../wyvern/draw.js';
import { hunter } from '../hunter/draw.js';
import { foliageBorder } from '../world/objects.js';
import { embers, fallingPetals, vignette } from '../world/atmosphere.js';

function titleScene() {
  background(0, true);
  let X = viewport.W * 0.789,
    Y = viewport.H * 0.701,
    s = min(viewport.W / 1390, viewport.H / 839);

  // Separate the rack, the longest blade and the wyvern at laptop aspect ratios.
  const margin = clamp((1.97 - viewport.W / viewport.H) * 4);
  X += s * 39 * margin;
  let px = viewport.W * 0.518 + s * 19 * margin,
    py = viewport.H * 0.848,
    ps = s * 1.47;
  save(X, Y, 0, s);
  c.drawImage(viewport.BG.ledge, -421, -62, 1100, 720);
  for (let i = 0; i < 9; i++) thicket(97 + i * 38, 14, 0.8 + 0.27 * sin(i), i);
  for (let i = 0; i < 22; i++) grass(-169 + i * 27, 9, 0.58 + sin(i) * 0.25);
  let dummy = { move: 'idle', d: 1, t: 0, broken: {}, blink: 0, partHP: { tail: 1 } };
  let p = skeleton(dummy, session.time, true);
  oval(0, 0, 178, 14, '#091b17c9');
  monster(p, dummy);
  for (let i = 0; i < 7; i++) thicket(122 + i * 42, 56, 0.55 + 0.24 * sin(i), i + 2);
  thicket(-171, 51, 0.43, 1);
  end();
  save(px, py, 0, ps);
  c.drawImage(viewport.BG.rock, -931, -51, 1250, 580);
  for (let j = 0; j < 40; j++) if (j < 31 || j > 37) grass(-622 + 18 * j, 9, 0.52 + sin(j * 4) * 0.28);
  oval(0, 4, 45, 6, '#0d111cbe');
  save(-3, 0, 0, 1.065);
  hunter(
    {
      action: 'rest',
      at: 0,
      duration: 1,
      ls: session.ls,
      spirit: 0,
      y: 0,
      inv: 0,
      level: 0,
      weapon: session.weapon,
    },
    true,
  );
  end();
  for (let j = 0; j < 9; j++) thicket(-679 + j * 65, 57, 1 + sin(5 * j) * 0.36, j);
  thicket(61, 41, 0.43, 4);
  thicket(82, 96, 0.57, 1);
  thicket(-42, 73, 0.46, 2);
  end();
  {
    let g = c.createLinearGradient(0, 0, viewport.W * 0.579, viewport.H * 0.079);
    ['#031c19ca', '#041d16bd', '#072b1bc4', '#06291494', '#03322316', '#03352200'].forEach((v, i) =>
      g.addColorStop(i / 5, v),
    );
    rect(0, 0, viewport.W, viewport.H, g);
    rect(
      0,
      viewport.H * 0.836,
      viewport.W,
      viewport.H * 0.164,
      grad(0, viewport.H * 0.836, 0, viewport.H, '#021d1200', '#02170dbb'),
    );
    for (let j = 0; j < 10; j++) thicket(j * 123 - 45, viewport.H + 74, 1.16 + sin(j * 8) * 0.54, j);
  }
  for (let j = 0; j < 8; j++)
    thicket(viewport.W - j * 77, viewport.H + 60, 1.15 + sin(j * 3.91) * 0.52, j + 2);
  foliageBorder(true);
  fallingPetals(true);
  vignette();
  embers(true);
}

export { titleScene };
