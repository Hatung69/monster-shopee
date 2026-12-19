import { movement, charge } from '../content/balance.ts';
import { levelOf } from '../combat/rules.ts';
import { activeEncounter, controls, feedback, session } from '../game/state.js';
import { moveDir, primaryMoves } from '../input/buffer.js';
import { abs, clamp, max, min, mix, rnd } from '../core/math.ts';
import { utilities } from './equipment.js';
import { act, faint, roll, spend } from './actions.js';
import { release, special, startSlash, weaponStep } from '../combat/weapons.js';
import { burst, dust, flutterLeaves, ring, scar } from '../effects/feedback.js';
import { updateSprint } from './sprint.js';
import { GOLD } from '../core/colors.js';
import { strike } from '../combat/damage.js';

function hunterStep(dt) {
  const { left, right } = activeEncounter();
  let p = session.player,
    b = session.boss,
    dir = moveDir();
  if (session.party && p.hp <= 0) {
    if (p.action !== 'faint') faint();
    p.at = min(p.duration, p.at + dt);
    p.red = max(0, p.red - dt * 1.9);
    p.y = min(0, p.y + dt * 612);
    return;
  }
  for (let k of ['chain', 'inv', 'potCD', 'podCD', 'boostT', 'heal', 'red', 'drain', 'regen', 'glint'])
    p[k] = max(0, p[k] - dt);
  if (p.drain <= 0) p.trail = max(p.hp, p.trail - dt * 48);
  if (p.regen <= 0) p.st = min(100, p.st + dt * 27);
  p.moving = p.sprinting = false;
  p.at += dt;
  // Mirror the rig, movement and hit tests together, before a bow release or melee hit.
  const primary = primaryMoves.has(p.action),
    aiming = controls.keys.primary || controls.pending.primary || primary;
  if (dir && aiming) controls.keys.aim = dir;
  const aim = dir || (aiming && controls.keys.aim);
  if (primary) p.f = aim || (p.action === 'draw' && Math.sign(b.x - p.x)) || p.f;
  if (utilities(p, b, dt, dir)) {
    p.trace.length = 0;
    return;
  }
  let free = p.action === 'rest',
    canTurn = free || p.action === 'charge',
    canCancel = (p.action === 'slash' || p.action === 'spirit') && p.at > p.duration * 0.68;
  if (canTurn) p.f = aim || Math.sign(b.x - p.x) || p.f;
  if (
    controls.pending[' '] &&
    p.y === 0 &&
    (canTurn || canCancel || ['counter', 'drink', 'hone', 'guard', 'draw'].includes(p.action))
  ) {
    controls.pending[' '] = 0;
    roll(dir);
  } else if (controls.pending.secondary && (canTurn || canCancel)) {
    controls.pending.secondary = 0;
    special();
  } else if (free || canCancel) {
    if (
      controls.pending.w &&
      p.y === 0 &&
      !(p.weapon === 4 && (controls.pending.primary || controls.keys.primary)) &&
      spend(13)
    ) {
      controls.pending.w = 0;
      p.vy = -750;
      p.y = -1;
      dust(p.x, 9);
      act('rest', 1);
    }
    if (controls.pending.primary || (controls.keys.primary && (p.weapon !== 0 || p.boostT > 0))) {
      controls.pending.primary = 0;
      startSlash();
    }
  }
  let a = p.action,
    u = p.at / p.duration;
  // A Shift tap stows the weapon. Only held movement gets the sprint boost.
  if (a === 'rest' && (controls.keys.shift || controls.pending.shift)) {
    if (!p.sheathed) {
      p.sheathed = true;
      p.demon = false;
      p.glint = 0.11;
    }
    controls.pending.shift = 0;
  }
  if (a === 'rest' || a === 'charge') {
    const grounded = p.y === 0;
    const sprint =
      grounded &&
      a === 'rest' &&
      controls.keys.shift &&
      dir !== 0 &&
      p.x * dir < (dir === 1 ? right : -left);
    let speed = !grounded
      ? movement.airborne
      : a === 'charge'
        ? movement.charging
        : sprint
          ? movement.sprint
          : p.weapon === 2
            ? movement.dual
            : movement.run;
    let want = dir * speed;
    if ((p.run * dir < 0 || (!dir && abs(p.run) > 296)) && !p.skid) {
      dust(p.x, 5);
      p.skid = 0.22;
    }
    p.run = mix(p.run, want, 1 - Math.exp(-dt * (dir ? 21 : 16)));
    p.x += p.run * dt;
    p.moving = !!dir && grounded;
    p.sprinting = !!sprint && p.run * dir > 380;
  } else p.run = 0;
  updateSprint(p, dt);

  if (a === 'charge') {
    p.charge += dt;
    let old = p.level;
    p.level = levelOf(p.charge);
    if (old !== p.level) {
      burst(p.x, p.y - 77, 7 + p.level * 5, [GOLD, GOLD, '#ff5331', '#fff7ce'][p.level], 195);
      if (p.level === 3) {
        ring(p.x, p.y - 66, 119, '#fff69a', 0.3);
        feedback.fx.push({
          type: 'star',
          x: p.x,
          y: p.y - 67,
          life: 0.21,
          max: 0.21,
          size: 107,
          color: '#fff1a9',
        });
        feedback.shake = max(feedback.shake, 3);
      }
    }
    if (!controls.keys.primary || p.charge > charge.autoRelease) release();
  }
  weaponStep(p, a, u, dir, dt);
  if (a === 'roll' && p.at < dt * 1.5) flutterLeaves(p.x, 7, 132);
  if (a === 'roll') {
    p.x += p.rollF * (718 - 377 * u) * dt;
    if (rnd() < 0.55) dust(p.x, 2);
  }
  if (a === 'tackle') {
    p.x += p.f * 354 * dt;
    if (u > 0.38 && !p.struck) {
      strike(33, 84, 'tackle');
      p.struck = true;
    }
  }
  if (a === 'slash' || a === 'spirit') {
    let tcs = !p.ls && p.level === 3;
    if (tcs && u > 0.16 && !p.pre) {
      p.pre = true;
      strike(45, 132, 'opening');
    }
    if (u < 0.45) p.x += p.f * dt * (p.ls ? 167 : 120);
    if (u > (p.ls ? 0.29 : 0.38) && !p.struck) {
      p.struck = true;
      let amount =
        a === 'spirit'
          ? 107 + 26 * p.spirit
          : p.ls
            ? [0, 62, 72, 108][p.combo] * (1 + p.spirit * 0.14)
            : [100, 150, 236, 360][p.level];
      strike(amount, tcs ? 193 : p.ls ? 153 : 166, tcs ? 'true' : a);
    }
  }
  if (a === 'plunge') {
    p.x += dt * (dir * 200 + p.f * 90);
    if (!p.struck && u > 0.053) {
      p.struck = strike(p.ls ? 144 : 195, 144, 'plunge', true);
    }
  }
  if (a === 'hurt') {
    p.x += p.vx * dt;
    p.vx *= Math.exp(-dt * 7);
  }
  p.vy += dt * 1520;
  p.y += p.vy * dt;
  if (p.y >= 0) {
    if (p.vy > 260) dust(p.x, 9);
    p.vy = p.y = 0;
    if (a === 'plunge') {
      if (!p.struck) strike(p.ls ? 144 : 195, 153, 'plunge');
      scar(p.x, 60, false);
      feedback.shake = max(5, feedback.shake);
      act('rest', 1);
    }
  }
  if (u >= 1 && a === p.action && a !== 'charge' && a !== 'rest') {
    if (a === 'counter') {
      act('spirit', 0.49);
    } else {
      act('rest', 1);
      p.level = 0;
    }
  }
  p.x = clamp(p.x, left, right);
  for (let k in controls.pending) controls.pending[k] = max(0, controls.pending[k] - dt);
}

// Convert the mirrored rig to battlefield coordinates.

export { hunterStep };
