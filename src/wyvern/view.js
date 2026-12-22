import { session, viewport } from '../game/state.js';
import { c, save, end, halo, line, oval, poly, rect } from '../core/canvas.js';
import { clamp, windowEase } from '../core/math.ts';
import { phases } from './patterns.ts';
import { localPoint } from '../bosses/point.js';
import { skeleton } from './skeleton.js';
import { monster, drawPartDebris } from './draw.js';
import { warnings } from '../effects/warnings.js';
function titleBoss(poseTime = session.time) {
  let dummy = { move: 'idle', d: 1, t: 0, broken: {}, blink: 0, partHP: { tail: 1 } };
  let p = skeleton(dummy, poseTime, true);
  oval(0, 0, 178, 14, '#091b17c9');
  monster(p, dummy);
}
function shadow(p, b, flatten, shade) {
  for (let i = 1; i < session.rig.tail.length; i++) {
    let a = session.rig.tail[i],
      r = session.rig.tail[i - 1];
    line(
      [...flatten(b.x + a.x * b.f, a.y + b.y), ...flatten(b.x + r.x * b.f, r.y + b.y)],
      '#08181f',
      a.w * 0.33,
    );
  }
  shade(b.x, b.y + session.rig.cy, 158, 13);
  shade(b.x + b.f * session.rig.hx, b.y + session.rig.hy, 72, 8);
  for (const { foot } of Object.values(session.rig.legs)) {
    const contact = Math.max(0.25, 1 + (foot.y + 8) / 60);
    shade(b.x + (foot.x - 8) * b.f, b.y, 44 * contact, 6 * contact);
  }
  shade(p.x, p.y - 72, 42, 9);
  c.globalAlpha = 0.19;
  for (let g of session.rig.wings) {
    let pts = [];
    for (let a of [g.base, g.wrist, ...g.tips]) pts.push(...flatten(b.x + a.x * b.f, b.y + a.y));
    poly(pts, '#07151c');
  }
}
function glow(b) {
  if (b.move === 'fire' || b.rage) {
    let m = localPoint(session.rig.hx - 70, session.rig.hy + 25);
    halo(m.x, m.y, 171, '#ff4d13', b.move === 'fire' ? 0.51 : 0.19);
    save(m.x, 2, 0, 1, 0.21);
    halo(0, 0, 245, '#ff651d', 0.53);
    end();
  }
}
function backdropOverlay(sx, sy, z, b) {
  if (b.move !== 'cinderNova') return;
  // Darken the ambient sky around the boss during Cinder Nova so the white-hot core glows dramatically.
  const u = clamp(b.t / b.d);
  const eclipse = windowEase(
    u,
    0.04,
    phases.cinderNova.detonate - 0.03,
    phases.cinderNova.detonate + 0.06,
    0.98,
  );
  if (eclipse <= 0.01) return;
  const cx = sx + (b.x + (session.rig.cx - 18) * b.f) * z;
  const cy = sy + (b.y + session.rig.cy) * z;
  save();
  c.globalAlpha = eclipse;
  const g = c.createRadialGradient(cx, cy, 70 * z, cx, cy, viewport.W * 0.78);
  g.addColorStop(0, 'rgba(24, 8, 36, 0.28)');
  g.addColorStop(0.45, 'rgba(12, 4, 22, 0.62)');
  g.addColorStop(1, 'rgba(5, 2, 12, 0.84)');
  rect(0, 0, viewport.W, viewport.H, g);
  end();
}
export const wyvernView = {
  titleBoss,
  monster,
  drawPartDebris,
  warnings,
  shadow,
  glow,
  backdropOverlay,
};
