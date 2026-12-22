import {rebuildRig} from '../bosses/registry.js';
import { clamp } from '../core/math.ts';
import { projectiles } from '../combat/bow.js';
import { controls, session } from './state.js';
import { tickDiagnostics } from './diagnostics.ts';
import { drill, returnGate } from '../content/training.ts';
import { hitHunters } from '../bosses/controller.js';
import { burst, juice } from '../effects/feedback.js';

export function canLeaveTraining() {
  return (
    !!session.training &&
    session.mode === 'play' &&
    !session.paused &&
    !controls.wheelHeld &&
    session.player.x <= returnGate.limit
  );
}

export function toggleTraining(move) {
  const state = session.training;
  if (!state) return;
  state[move] = !state[move];
  state.move = state.fire ? 'fire' : state.club ? 'club' : null;
  state.clock = 0;
  if (!state.fire) state.fireball = null;
  rebuildRig();
}

function impact(d, x) {
  d.impacts.push({ kind: 'club', x, y: 0, age: 0, duration: 0.84 });
  burst(x, -8, 9, '#ffcf7a', 238);
  juice(x, -15, 15 * drill.clubCameraScale, 0.085, 1, false);
}

function advanceFireball(d, b, dt) {
  const ball = d.fireball;
  if (!ball) return;
  const dx = ball.vx * dt,
    dy = ball.vy * dt;
  // Sweep between frames so fast shots cannot skip a hunter.
  function touches(point) {
    const rx = point.x - ball.x,
      ry = point.y - 62 - ball.y;
    const t = clamp((rx * dx + ry * dy) / (dx * dx + dy * dy || 1));
    return Math.hypot(rx - t * dx, ry - t * dy) <= drill.fireRadius + 32;
  }
  const hit = touches(session.player);
  if (hit) hitHunters(b, touches, drill.fireDamage, b.x, 'fireball');
  ball.x += dx;
  ball.y += dy;
  if (hit || ball.y >= -drill.fireRadius || ball.x < 0 || ball.x > 2600 || (ball.life -= dt) <= 0) {
    d.impacts.push({ kind: 'fire', x: ball.x, y: Math.min(-12, ball.y), age: 0, duration: 1.45 });
    burst(ball.x, ball.y, 14, '#ff9f32', 265);
    d.fireball = null;
  }
}
export function stepTraining(dt) {
  projectiles(dt);
  const { player: p, boss: b, training: d } = session;
  b.blink = Math.max(0, b.blink - dt);
  b.reaction = Math.max(0, b.reaction - dt);
  tickDiagnostics(session.diagnostics, dt, true);
  if (d.damageFlash > 0) d.damageFlash = Math.max(0, d.damageFlash - dt);
  if (d.damageTotal > 0) {
    d.damageIdle += dt;
    if (d.damageIdle >= 4) {
      d.damageTotal = 0;
      d.damageIdle = 0;
      d.damageFlash = 0;
    }
  }
  rebuildRig();
  for (let i = d.impacts.length - 1; i >= 0; i--) {
    const v = d.impacts[i];
    if ((v.age += dt) >= v.duration) d.impacts.splice(i, 1);
  }
  if (!d.move) return;
  advanceFireball(d, b, dt);
  const before = d.clock;
  d.clock += dt;
  const crossed = (t) => before < t && d.clock >= t;
  if (d.move === 'fire' && crossed(drill.launch)) {
    const { x, y } = session.rig.mouth;
    // Keep the back of the dummy safe even when the hunter crosses the muzzle.
    const angle = p.x < x ? Math.atan2(p.y - 62 - y, Math.min(-55, p.x - x)) : Math.PI - 0.32;
    d.fireball = {
      x,
      y,
      vx: Math.cos(angle) * drill.fireSpeed,
      vy: Math.sin(angle) * drill.fireSpeed,
      life: 2.8,
    };
    burst(x, y, 18, '#ffb323', 260);
  }
  if (d.move === 'club' && crossed(drill.slam)) {
    const x = b.x - drill.clubImpact;
    impact(d, x);
    hitHunters(
      b,
      (point) => Math.abs(point.x - x) <= drill.clubRadius && point.y > -85,
      drill.clubDamage,
      b.x,
      'club',
    );
  }
  if (d.clock >= drill.cycle) {
    d.clock -= drill.cycle;
    if (d.fire && d.club) d.move = d.move === 'fire' ? 'club' : 'fire';
  }
}
