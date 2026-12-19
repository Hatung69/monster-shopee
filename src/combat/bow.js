import { zones } from './zones.js';
import { controls, session, hunterMember, withHunter } from '../game/state.js';
import { ring } from '../effects/feedback.js';
import { abs, cos, sin } from '../core/math.ts';
import { damage } from './damage.js';

// Reticle and arrow use the same forward-facing target.
function bowTarget(p) {
  const candidates = zones().filter((z) => (z.x - p.x) * p.f > 0);
  const key = controls.keys.w
    ? 'wings'
    : controls.keys.s
      ? 'tail'
      : (session.boss.x - p.x) * session.boss.f <= -40
        ? 'tail'
        : 'head';
  return (
    candidates.find((z) => z.key === key) ||
    candidates.find((z) => z.key === 'body') || { x: p.x + p.f * 650, y: p.y - 92 }
  );
}
function shoot(p, kind, level) {
  let mark = bowTarget(p);
  let a = Math.atan2(mark.y - p.y + 80, mark.x - p.x),
    pow = kind === 'pierce' ? 166 : kind === 'spread' ? 48 : [64, 104, 164, 258][level];
  for (let i = kind === 'spread' ? -2 : 0; i <= (kind === 'spread' ? 2 : 0); i++) {
    let dir = a + i * 0.081;
    session.bolts.push({
      x: p.x,
      y: p.y - 80,
      dir,
      kind,
      lv: level,
      life: 1.11,
      power: pow,
      hits: new Set(),
      target: mark.key,
      from: p.x,
      aim: mark,
      hunterId: p.id,
    });
  }
  p.x -= p.f * (level * 5 + 5);
  p.glint = 0.11;
  ring(p.x + p.f * 65, p.y - 80, 64, '#69fff5', 0.19);
}
// Sweep the full projectile path, prioritizing the aimed part through an overlapping wing.
function projectiles(dt) {
  for (let v of session.bolts) {
    let len = dt * 1470,
      dx = cos(v.dir),
      dy = sin(v.dir);
    v.life -= dt;
    let hits = [];
    for (let a of zones()) {
      let x = a.x - v.x,
        y = a.y - v.y,
        dist = x * dx + y * dy,
        off = abs(x * dy - y * dx);
      if (dist < -12 || dist > len + a.r * 0.73 || off > a.r * 0.81 || v.hits.has(a.key)) continue;
      if (
        v.kind === 'shot' &&
        v.aim.key &&
        v.target !== a.key &&
        Math.hypot(v.aim.x - v.x, v.aim.y - v.y) > 66
      )
        continue;
      if (a.key === 'wings' && v.target !== 'wings' && v.kind !== 'pierce') continue;
      hits.push({ ...a, score: dist + (a.key === v.target ? -120 : 0) });
    }
    for (let h of hits.sort((a, b) => a.score - b.score)) {
      if (v.hits.has(h.key)) continue;
      v.hits.add(h.key);
      withHunter(hunterMember(v.hunterId), () =>
        damage(h, v.power * (abs(v.x - v.from) > 975 ? 0.71 : 1), v.kind, { x: v.x, y: v.y }),
      );
      if (v.kind !== 'pierce') {
        v.life = 0;
        break;
      }
    }
    v.x += dx * len;
    v.y += dy * len;
  }
  session.bolts = session.bolts.filter((v) => v.life > 0);
}

export { shoot, bowTarget, projectiles };
