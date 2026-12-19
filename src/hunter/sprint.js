import { abs, clamp, rnd } from '../core/math.ts';
import { LEFT, RIGHT } from '../content/balance.ts';
import { dust, flutterLeaves } from '../effects/feedback.js';
import { feedback } from '../game/state.js';

function updateSprint(p, dt) {
  for (let v of p.trace) v.age += dt;
  while (p.trace.length && p.trace[0].age > 0.22) p.trace.shift();
  if (!p.sprinting) return;
  let last = p.trace[p.trace.length - 1],
    x = clamp(p.x, LEFT, RIGHT);
  if (!last || last.dir !== p.f) {
    p.trace.length = 0;
    flutterLeaves(x, 6, 163);
    dust(x, 5);
  }
  if (!last || last.dir !== p.f || abs(x - last.x) > 6)
    p.trace.push({ x, dir: p.f, age: 0, step: p.stepPhase });
}
function footfallFX(x, facing) {
  for (let i = 0; i < (feedback.lowFX ? 3 : 6); i++) {
    let d = rnd(0.16, 0.38);
    feedback.fx.push({
      type: i < 2 ? 'leaf' : 'dust',
      x: x - facing * rnd(1, 8),
      y: -4,
      vx: -facing * rnd(174, 436),
      vy: rnd(-157, -45),
      life: d,
      max: d,
      size: i < 2 ? rnd(6, 11) : rnd(7, 18),
      angle: rnd(-2, 2),
      color: i === 0 ? '#d7ff49' : i === 1 ? '#ffd678' : '#ffe5ac',
    });
  }
}

export { footfallFX, updateSprint };
