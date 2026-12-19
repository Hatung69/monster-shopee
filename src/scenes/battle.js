import { charge } from '../content/balance.ts';
import { feedback, session, viewport } from '../game/state.js';
import { abs, clamp, cos, floor, min, pow, sin } from '../core/math.ts';
import { background, banner, bones, grass, thicket } from '../world/forest.js';
import {
  GOLD,
  INK,
  UI_FONT,
  WHITE,
  c,
  end,
  grad,
  halo,
  label,
  oval,
  poly,
  rect,
  save,
} from '../core/canvas.js';
import { extras, foliageBorder, showHazards, trapArt, walls } from '../world/objects.js';
import {
  embers,
  fallingPetals,
  groundPulse,
  projectedShadows,
  stream,
  vignette,
} from '../world/atmosphere.js';
import { damageText, drawEffects, drawScars } from '../effects/draw.js';
import { drawPartDebris, monster } from '../wyvern/draw.js';
import { warnings } from '../effects/warnings.js';
import { localPoint } from '../combat/zones.js';
import { drawSprint, hunter } from '../hunter/draw.js';
import { drawHUD } from '../ui/hud.js';
import { PARTY_COLORS } from '../core/colors.js';

function battle() {
  let p = session.player,
    b = session.boss,
    z = viewport.cam.base * (viewport.cam.z + feedback.punch),
    sx =
      viewport.W * 0.5 -
      viewport.cam.x * z +
      feedback.shake * (0.75 * sin(session.time * 134) + 0.32 * feedback.impact.dir),
    sy = viewport.cam.gy + feedback.shake * 0.49 * cos(session.time * 183);
  background(viewport.cam.x - 1000, false);
  // Fill the lower frame in tall windows and extend the cliff beyond the walkable arena.
  rect(0, sy, viewport.W, viewport.H - sy, grad(0, sy, 0, viewport.H, '#2d2a2e', '#06121e', '#061018'));
  save(sx, sy, 0, z);
  let first = floor((55 - sx / z) / 2250),
    last = floor((55 + (viewport.W - sx) / z) / 2250);
  for (let j = first; j <= last; j++) c.drawImage(viewport.BG.ground, j * 2250 - 55, -52, 2250, 420);
  walls(b);
  showHazards(b);
  banner(39, -8, 1.13, 1);
  banner(2110, -4, 1.13, -1);
  banner(-78, -5, 0.83, 1);
  banner(2225, -6, 0.8, -1);
  for (let i = 0; i < 45; i++) {
    let x = sin(439 * i) * 1090 + 1050;
    grass(x, 3, 0.3 + 0.19 * sin(i * 12.82));
  }
  for (let i = 0; i < 20; i++) {
    let x = sin(i * 178) * 1070 + 1043;
    thicket(x, 6, 0.35 + 0.18 * sin(i), i);
  }
  bones(361, -1, 1.1);
  bones(1647, 0, 0.74);
  bones(1985, -4, 0.97);
  stream(z);
  projectedShadows(p, b, z);
  if (session.snare) trapArt(session.snare.x, false);
  if (b.caught > 0) trapArt(b.trapX, true);
  groundPulse(p, b);
  drawScars();
  drawPartDebris(session.partDebris);
  oval(b.x, 6, 184 + b.y * 0.32, 17, '#090e18ae');
  oval(p.x, 4, 36 + p.y * 0.05, 7, '#050e19a9');
  warnings(true);
  let recoil = clamp(b.blink / 0.118);
  save(b.x + b.f * recoil * 6, b.y, 0, b.f, 1);
  monster(session.rig, b);
  end();
  warnings(false);
  if (b.move === 'down') {
    for (let i = 0; i < 3; i++) {
      let a = session.time * 4 + i * 2.094,
        pt = localPoint(session.rig.hx + 66 * cos(a), session.rig.hy - 86 + sin(a) * 10);
      save(pt.x, pt.y, a);
      poly([0, -12, 4, -3, 10, 0, 4, 4, 0, 12, -4, 4, -10, 0, -4, -4], GOLD, INK, 1.5);
      end();
    }
  }
  if (p.sprinting || p.trace.length) drawSprint(p);
  if ((p.action === 'roll' || p.glint > 0) && p.motion) {
    const past = p.motion.after;
    for (let i = min(viewport.lowFX ? 1 : 3, past.length) - 1; i >= 0; i--) {
      const pose = past[i];
      save(pose.x, pose.y, 0, pose.f, 1);
      c.globalAlpha = 0.165 - 0.046 * i;
      hunter(p, false, pose.pose);
      end();
    }
  }
  if (p.action === 'charge') {
    const glow = ['#60fff5', '#ffa716', '#ff4713', '#fff0a9'][p.level];
    save(p.x, p.y - 63);
    for (let j = 0; j < 18; j++) {
      let f = (session.time * 1.69 + j * 0.178) % 1,
        a = j * 35.1 + session.time * (j % 2 ? 1 : -1),
        len = 114 * f;
      save(cos(a) * len, sin(a) * len, a);
      c.globalAlpha = (1 - f) * (0.42 + 0.19 * p.level);
      poly([-6, 0, 12, -2, 26, 0, 4, 2], glow);
      end();
    }
    oval(0, 63, 39 + 14 * p.level, 8 + 3 * p.level, null, glow, 1 + p.level * 0.65);
    end();
  }
  if (p.action === 'charge' && p.charge > charge.warning)
    halo(p.x, p.y - 72, 114, '#ff380d', 0.65 + 0.32 * sin(session.time * 31));
  if (p.heal > 0) halo(p.x, p.y - 55, 99, '#18ed84', p.heal);
  if (p.action === 'charge' && p.level === 3) {
    halo(p.x, p.y - 62, 123, '#ffc539', 0.55);
    for (let i = 0; i < 20; i++) {
      let t = (session.time * 1.82 + i * 0.131) % 1;
      oval(p.x + sin(i * 326) * 57, p.y - t * 145, 1.8, 5, '#fff8a8');
    }
  }
  if (session.party) {
    for (const { hunter: peer } of session.party) {
      if (peer === p) continue;
      oval(peer.x, 4, 36 + peer.y * 0.05, 7, '#050e19a9');
      save(peer.x, peer.y, 0, peer.f, 1);
      c.globalAlpha = peer.action === 'faint' ? 1 - 0.35 * clamp(peer.at / peer.duration) : 1;
      hunter(peer);
      end();
      label(
        peer.hp <= 0 ? 'DOWN' : 'P' + (peer.id + 1),
        peer.x,
        peer.y - 147,
        20,
        PARTY_COLORS[peer.id],
        'center',
        'bold ',
        UI_FONT,
        3,
      );
    }
  }
  save(p.x, p.y, 0, p.f, 1);
  if (p.inv > 0.3 && p.action === 'hurt' && p.hp > 0)
    c.globalAlpha = 0.84 + 0.14 * sin(session.time * 32);
  hunter(p);
  end();
  extras(p, b);
  drawEffects();
  for (let i = 0; i < 28; i++) {
    let x = i % 2 ? 2230 - i * 9 : -119 + i * 10;
    grass(x, 53, 0.7 + 0.36 * sin(i * 6.04));
  }
  for (let i = 0; i < 27; i++) {
    let x = sin(i * 614) * 1190 + 1091,
      y = 89 + 37 * sin(i * 53);
    grass(x, y, 0.46 + 0.39 * (1 + sin(i * 36.1)) * 0.5, true);
    if (i % 3) thicket(x, y + 24, 0.38 + 0.17 * (1 + sin(i)), i);
    oval(x, y + 1, 29, 4, '#142f209d');
  }

  damageText();
  end();
  foliageBorder(false);
  fallingPetals(false);
  vignette();
  embers(false);
  if (feedback.flare > 0) {
    let x = sx + feedback.impact.x * z,
      y = sy + feedback.impact.y * z;
    save(x, y);
    c.globalAlpha = clamp(feedback.flare * 3);
    for (let i = 0; i < 53; i++) {
      let a = i * 2.4;
      save(0, 0, a);
      let l = 89 + abs(sin(73 * i)) * 333;
      poly([l, 0, l * 2.2, 2, l * 4, 13], i % 4 ? '#fff0b87a' : '#060b1775');
      end();
    }
    end();
  }
  if (feedback.focus.time > 0 || feedback.hitCut > 0) {
    let a = clamp(feedback.focus.time * 3 + feedback.hitCut * 4);
    save();
    c.globalAlpha = 0.69 * a;
    rect(
      0,
      0,
      viewport.W,
      viewport.H * 0.051,
      grad(0, 0, 0, viewport.H * 0.051, '#001016', '#02101500'),
    );
    rect(
      0,
      viewport.H * 0.944,
      viewport.W,
      viewport.H * 0.056,
      grad(0, viewport.H * 0.944, 0, viewport.H, '#02101500', '#001016'),
    );
    if (feedback.hitCut > 0.085) {
      let x = sx + feedback.impact.x * z,
        y = sy + feedback.impact.y * z;
      let g = c.createRadialGradient(x, y, 11, x, y, viewport.W * 0.68);
      g.addColorStop(0, '#fff1aa');
      g.addColorStop(0.12, '#ffd96011');
      g.addColorStop(0.61, '#140d21a1');
      g.addColorStop(1, '#04131fef');
      rect(0, 0, viewport.W, viewport.H, g);
    }
    end();
  }
  if (session.mode === 'ending' && b.hp <= 0) {
    const fade = clamp(2.18 - session.finishTime);
    save();
    c.globalAlpha = fade;
    rect(0, 0, viewport.W, viewport.H * 0.061, '#061117');
    rect(0, viewport.H * 0.939, viewport.W, viewport.H * 0.061, '#061117');
    for (let j = 0; j < 56; j++) {
      let y = (j * 0.753 + session.time * 0.38) % 1;
      oval(
        viewport.W * (0.5 + 0.51 * sin(j * 61)),
        (1 - y) * viewport.H,
        1.4 + (j % 3),
        2.2 + (j % 3),
        '#ffdc74',
      );
    }
    end();
  }
  if (feedback.flash > 0) {
    save();
    c.globalAlpha = feedback.flash;
    rect(0, 0, viewport.W, viewport.H, '#fff9df');
    end();
  }
  if (p.red > 0) {
    save();
    c.globalAlpha = p.red * 2;
    let g = c.createRadialGradient(
      viewport.W / 2,
      viewport.H / 2,
      80,
      viewport.W / 2,
      viewport.H / 2,
      viewport.W * 0.62,
    );
    g.addColorStop(0, '#ef240000');
    g.addColorStop(1, '#d32410');
    rect(0, 0, viewport.W, viewport.H, g);
    end();
  }
  for (let i = 0; i < feedback.notices.length; i++) {
    let v = feedback.notices[i],
      s = min(1, viewport.W / 960);
    save(viewport.W / 2, viewport.H * 0.21 + i * 76, 0, s * (1 + pow(1 - clamp(v.t * 5), 2) * 0.51));
    c.globalAlpha = clamp((v.d - v.t) * 4);
    rect(-338, -46, 676, 78, grad(-338, 0, 338, 0, '#07121a00', '#07121aee', '#07121a00'));
    label(v.text, 0, 7, 43, v.color, 'center', '400 ', '"Cherry Bomb One",sans-serif', 6);
    if (v.sub) label(v.sub, 0, 31, 16, WHITE, 'center', 'bold ', UI_FONT, 3);
    end();
  }
  if (
    session.mode === 'play' &&
    (!viewport.lastHUD ||
      viewport.lastHUD > session.time ||
      session.time - viewport.lastHUD > (viewport.lowFX ? 0.077 : 0.041))
  ) {
    drawHUD();
    viewport.lastHUD = session.time;
  }
}

// The hunter and sensor panels render separately from the shaking camera.

export { battle };
