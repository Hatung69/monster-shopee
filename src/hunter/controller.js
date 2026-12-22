import { movement, charge } from '../content/balance.ts';
import { levelOf } from '../combat/rules.ts';
import { activeEncounter, controls, feedback, session } from '../game/state.js';
import { moveDir, primaryMoves } from '../input/buffer.js';
import { abs, clamp, max, min, mix, rnd, smooth } from '../core/math.ts';
import { tryArt, utilities } from './equipment.js';
import { bowReady, pointBow } from '../combat/bow.js';
import { act, faint, roll, spend } from './actions.js';
import { release, special, startSlash, weaponStep } from '../combat/weapons.js';
import {
  burst,
  chargeBladeEffect,
  dualEffect,
  dust,
  flutterLeaves,
  greatSwordPlunge,
  hammerImpact,
  juice,
  weaponScar,
  spiritEffect,
} from '../effects/feedback.js';
import { updateSprint } from './sprint.js';
import { greatSwordTip, longSwordBlade, motionState, sampleHunter } from './motion.js';
import { strike } from '../combat/damage.js';
import { chargeBlade, dualBlades, greatSword, hammer, longSword } from '../content/weapons.ts';

function jump(p) {
  if (!controls.pending.w || p.y !== 0 || !spend(13)) return;
  controls.pending.w = 0;
  p.vy = -750;
  p.y = -1;
  dust(p.x, 9);
  if (p.action !== 'draw') act('rest', 1);
}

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
  const stRegenBase = p.action === 'guard' && p.weapon === 5 ? chargeBlade.guard.holdRegen : 27;
  const stRegen = stRegenBase * (1 + (p.buffs?.stamina?.regenBonus ?? 0));
  if (p.regen <= 0) p.st = min(100, p.st + dt * stRegen);
  p.moving = p.sprinting = false;
  p.at += dt;
  // Mirror the rig, movement and hit tests together, before a bow release or melee hit.
  const primary = primaryMoves.has(p.action),
    aiming = controls.keys.primary || controls.pending.primary || primary;
  if (dir && aiming) controls.keys.aim = dir;
  const aim = dir || (aiming && controls.keys.aim);
  const mouseBow = p.weapon === 4 && controls.keys.aimPoint;
  if (primary && !mouseBow) p.f = aim || (p.action === 'draw' && Math.sign(b.x - p.x)) || p.f;
  if (utilities(p, b, dt, dir)) {
    p.trace.length = 0;
    return;
  }
  if (controls.pending.r) tryArt(p);
  let free = p.action === 'rest',
    canTurn = free || p.action === 'charge',
    canCancel =
      ['slash', 'spirit', 'iai', 'twin', 'pound', 'golf'].includes(p.action) && p.at > p.duration * 0.68;
  if (canTurn && !(mouseBow && bowReady(p))) p.f = aim || Math.sign(b.x - p.x) || p.f;
  if (
    controls.pending[' '] &&
    p.y === 0 &&
    (canTurn ||
      canCancel ||
      ['counter', 'dbCounter', 'drink', 'hone', 'guard', 'draw'].includes(p.action))
  ) {
    controls.pending[' '] = 0;
    roll(dir);
  } else if (mouseBow && p.action === 'draw') {
    jump(p);
  } else if (controls.pending.secondary && (canTurn || canCancel)) {
    controls.pending.secondary = 0;
    special();
  } else if (free || canCancel) {
    if (!(p.weapon === 4 && !mouseBow && (controls.pending.primary || controls.keys.primary))) jump(p);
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

  if (a === 'charge' && p.weapon === 3) {
    const { second, full, duration } = hammer.golf;
    p.charge = min(full, p.charge + dt);
    p.level = p.charge >= full ? 3 : p.charge >= second ? 2 : 1;
    if (!controls.keys.secondary) act('golf', duration);
  } else if (a === 'charge') {
    p.charge += dt;
    let old = p.level;
    p.level = levelOf(p.charge);
    if (old !== p.level) {
      const color = greatSword.chargeColors[p.level];
      burst(p.x, p.y - 77, 7 + p.level * 5, color, 140 + p.level * 46);
      if (p.level === 3) feedback.shake = max(feedback.shake, 3);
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
    if (u >= greatSword.tackle.hit && !p.struck) {
      strike(greatSword.tackle.damage, greatSword.tackle.reach, 'tackle');
      p.struck = true;
    }
  }
  if (a === 'iai') {
    const dash = (at) => smooth(at / (p.duration * longSword.iai.dashEnd));
    p.x += p.f * longSword.iai.dashDistance * (dash(p.at) - dash(p.at - dt));
  }
  if (a === 'slash' || a === 'spirit') {
    const charged = p.weapon === 0 ? greatSword.slash[p.level] : null;
    const full = charged && p.level === 3;
    if (full && u >= greatSword.opening.hit && !p.pre) {
      p.pre = true;
      strike(greatSword.opening.damage, greatSword.opening.reach, 'opening');
    }
    if (u < 0.45) p.x += p.f * dt * (p.ls ? 167 : 120);
    if (u >= (charged?.hit ?? longSword.roundslash.hit) && !p.struck) {
      p.struck = true;
      let amount =
        a === 'spirit'
          ? 107 + 26 * p.spirit
          : p.ls
            ? [0, 62, 72, 108][p.combo] * (1 + p.spirit * 0.14)
            : (charged?.damage ?? greatSword.slash[0].damage);
      if (charged && p.level > 0) {
        const tip = greatSwordTip(sampleHunter(p, false, p.motion ?? motionState(p)));
        const life = 0.86;
        feedback.fx.push({
          type: 'chargeImpact',
          x: clamp(p.x + tip.x * p.f, left, right),
          y: 0,
          level: p.level,
          life,
          max: life,
        });
      }
      const previousSpirit = p.spirit;
      const blade = p.ls ? longSwordBlade(sampleHunter(p, false, p.motion ?? motionState(p))) : null;
      strike(amount, charged?.reach ?? 153, full ? 'true' : a);
      if (blade) {
        const levelUp = p.spirit > previousSpirit;
        const wide = p.combo === 3 || a === 'spirit' || levelUp;
        const tipX = p.x + p.f * blade.x;
        const tipY = p.y + blade.y;
        spiritEffect('round', p.x, p.y - 64, p.f, p.spirit, { wide, levelUp, tipX, tipY });
        burst(tipX, tipY, wide ? 20 : 12, longSword.palette[p.spirit].mid, wide ? 425 : 330);
      }
    }
  }
  if (a === 'plunge') {
    const drift =
      p.weapon === 2 ? 155 : p.weapon === 5 ? 135 : p.ls ? 130 : p.weapon === 3 ? 115 : 95;
    p.x += dt * (dir * 200 + p.f * drift);
    if (!p.pre && u >= 0.045) {
      p.pre = true;
      if (p.weapon === 0) {
        const tip = greatSwordTip(sampleHunter(p, false, p.motion ?? motionState(p)));
        greatSwordPlunge('plungeAir', p.x + p.f * tip.x, p.y + tip.y, p.f);
      } else if (p.ls) {
        const blade = longSwordBlade(sampleHunter(p, false, p.motion ?? motionState(p)));
        spiritEffect('plungeAir', p.x + p.f * blade.x, p.y + blade.y, p.f, p.spirit);
      } else if (p.weapon === 2) dualEffect('plungeAir', p.x + p.f * 14, p.y - 46, p.f, { demon: p.demon });
      else if (p.weapon === 3) hammerImpact(p.x + p.f * 26, p.y - 48, p.f, 'plungeAir', 3, false);
      else if (p.weapon === 5) chargeBladeEffect('plungeAir', p.x + p.f * 26, p.y - 28, p.f);
    }
    if (p.weapon === 2) {
      // Dual Blades spiral drill: up to 3 rapid multi-hits on the way down.
      let i = p.hits || 0;
      const { hits, damage: dmg, reach } = dualBlades.plunge;
      while (i < hits && u >= 0.04 + i * 0.072) {
        dualEffect('spinCut', p.x + p.f * 12, p.y - 46, p.f, {
          index: i,
          heavy: i === hits - 1,
          demon: p.demon,
        });
        if (strike(dmg * (p.demon ? 1.15 : 1), reach, 'plunge', true)) p.struck = true;
        p.hits = ++i;
      }
    } else if (!p.struck && u > 0.053) {
      const plungeCfg =
        p.weapon === 0
          ? greatSword.plunge
          : p.ls
            ? longSword.plunge
            : p.weapon === 3
              ? hammer.plunge
              : p.weapon === 5
                ? chargeBlade.plunge
                : { damage: 195, reach: 144 };
      p.struck = strike(plungeCfg.damage, plungeCfg.reach, 'plunge', true);
    }
  }
  if (a === 'hurt') {
    p.x += p.vx * dt;
    p.vx *= Math.exp(-dt * 7);
  }
  if (a !== 'spine' && a !== 'meteor') {
    p.vy += dt * movement.gravity;
    const airborne = p.y < 0;
    p.y += p.vy * dt;
    if (p.y >= 0) {
      if (p.vy > 260) dust(p.x, 9);
      p.vy = p.y = 0;
      if (a === 'helm' && airborne) {
        const blade = longSwordBlade(sampleHunter(p, false, p.motion ?? motionState(p)));
        const x = clamp(p.x + p.f * blade.x, left, right);
        spiritEffect('helm', x, 0, p.f, p.level);
        weaponScar(x, 112);
        dust(x, 20);
        burst(x, -9, 27, longSword.palette[p.level].mid, 510, 'shard');
        juice(x, -16, 17, 0, p.f, false);
      }
      if (a === 'plunge') {
        if (!p.struck) {
          const plungeCfg =
            p.weapon === 0
              ? greatSword.plunge
              : p.ls
                ? longSword.plunge
                : p.weapon === 2
                  ? { damage: dualBlades.plunge.landDamage, reach: dualBlades.plunge.reach }
                  : p.weapon === 3
                    ? hammer.plunge
                    : p.weapon === 5
                      ? chargeBlade.plunge
                      : { damage: 195, reach: 153 };
          strike(plungeCfg.damage, plungeCfg.reach, 'plunge');
        }
        if (p.weapon === 0) {
          const tip = greatSwordTip(sampleHunter(p, false, p.motion ?? motionState(p)));
          const x = clamp(p.x + p.f * tip.x, left, right);
          greatSwordPlunge('plungeLand', x, 0, p.f);
          weaponScar(x, 118);
          dust(x, 16);
          burst(x, -16, 20, greatSword.chargeColors[1], 460, 'shard');
          juice(x, -16, 13, 0.062, p.f, false);
        } else if (p.ls) {
          const blade = longSwordBlade(sampleHunter(p, false, p.motion ?? motionState(p)));
          const x = clamp(p.x + p.f * blade.x, left, right);
          spiritEffect('plunge', x, 0, p.f, p.spirit);
          weaponScar(x, 82);
          dust(x, 10);
          burst(x, -10, 16, longSword.palette[p.spirit].mid, 380);
          juice(x, -12, 9, 0.032, p.f, false);
        } else if (p.weapon === 2) {
          const x = clamp(p.x + p.f * 26, left, right);
          dualEffect('plungeLand', x, 0, p.f, { demon: p.demon });
          weaponScar(x, 84);
          dust(x, 12);
          burst(x, -14, 16, p.demon ? dualBlades.palette.demon.mid : dualBlades.palette.normal.mid, 390);
          juice(x, -12, 8, 0.035, p.f, false, dualBlades.feel.shakeScale);
        } else if (p.weapon === 3) {
          const x = clamp(p.x + p.f * hammer.plunge.groundOffset, left, right);
          hammerImpact(x, 0, p.f, 'plungeLand', 3, false);
          weaponScar(x, 128);
          dust(x, 20);
          burst(x, -18, 22, hammer.colors[0], 500, 'shard');
          juice(x, -18, 15, 0.072, p.f, false);
        } else if (p.weapon === 5) {
          const x = clamp(p.x + p.f * chargeBlade.plunge.groundOffset, left, right);
          chargeBladeEffect('plungeLand', x, 0, p.f);
          weaponScar(x, 122);
          dust(x, 14);
          burst(x, -16, 18, '#ff781c', 450, 'shard');
          juice(x, -14, 12, 0.052, p.f, false);
        } else {
          weaponScar(p.x, 60);
          feedback.shake = max(5, feedback.shake);
        }
        act('rest', 1);
      }
    }
  }
  if (u >= 1 && a === p.action && a !== 'charge' && a !== 'rest') {
    if (a === 'counter') {
      act('spirit', 0.49);
    } else if (a === 'perfectCounter' && p.weapon === 5 && controls.keys.secondary) {
      // Keep the shield raised in continuous hold-guard when the player keeps holding RMB.
      act('guard', chargeBlade.guard.duration);
      p.at = chargeBlade.guard.perfectWindow + 0.08;
    } else {
      if (a === 'spine') p.y = p.vy = 0;
      act('rest', 1);
      p.level = 0;
    }
  }
  p.x = clamp(p.x, left, right);
  if (mouseBow && bowReady(p)) pointBow(p, mouseBow);
  else if (p.weapon !== 4 || !['fan', 'pierce', 'loose'].includes(p.action)) p.aimAngle = null;
  for (let k in controls.pending) controls.pending[k] = max(0, controls.pending[k] - dt);
}

// Convert the mirrored rig to battlefield coordinates.

export { hunterStep };
