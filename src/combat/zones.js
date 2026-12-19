import { session } from '../game/state.js';
import { mix } from '../core/math.ts';

function localPoint(x, y) {
  return { x: session.boss.x + x * session.boss.f, y: session.boss.y + y };
}

function zones() {
  let p = session.rig,
    A = [];
  function z(key, x, y, r) {
    A.push({ ...localPoint(x, y), key, r });
  }
  const cheek = p.headPoint(-39, 0);
  const brow = p.headPoint(5, -39);
  const snout = p.headPoint(-94, 4 + 15 * Math.sin(p.jaw));
  z('head', cheek.x, cheek.y, 60);
  z('head', brow.x, brow.y, 47);
  z('head', snout.x, snout.y, 30);
  for (let w of p.wings) {
    z('wings', w.elbow.x, w.elbow.y, 75);
    z('wings', w.wrist.x, w.wrist.y, 64);
    z('wings', w.base.x + 22, w.base.y - 24, 71);
    for (let i = 1; i < 5; i++)
      z('wings', mix(w.wrist.x, w.tips[i].x, 0.62), mix(w.wrist.y, w.tips[i].y, 0.62), 70);
    z('wings', mix(w.wrist.x, w.tips[0].x, 0.79), mix(w.wrist.y, w.tips[0].y, 0.79), 39);
  }
  for (let k = 1; k < p.tail.length; k++) {
    let a = p.tail[k];
    z(session.boss.broken.tail ? 'body' : 'tail', a.x, a.y, a.w + 29);
  }
  z('body', p.cx, p.cy, 104);
  z('body', p.cx - 123, p.cy - 6, 59);
  z('body', p.neck[3].x, p.neck[3].y, 48);
  z('body', 121, -73, 65);
  for (const leg of [p.legs.nearFore, p.legs.farFore]) {
    z('body', mix(leg.knee.x, leg.ankle.x, 0.46), mix(leg.knee.y, leg.ankle.y, 0.46), leg.far ? 44 : 52);
  }
  return A;
}

export { localPoint, zones };
