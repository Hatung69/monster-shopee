import { drill } from '../content/training.ts';
import { act, spend } from '../hunter/actions.js';
import { hammerHead, weaponGrip, motionState, sampleHunter } from '../hunter/motion.js';
import {
  burst,
  chargeBladeEffect,
  dualEffect,
  dust,
  greatSwordImpact,
  hammerImpact,
  juice,
  weaponScar,
  ring,
  spiritEffect,
  tell,
} from '../effects/feedback.js';
import {
  ARMS,
  ART_RECOVERY,
  artSeconds,
  bow,
  chargeBlade,
  dualBlades,
  greatSword,
  hammer,
  longSword,
  swings,
} from '../content/weapons.ts';
import { movement, hunterConditions } from '../content/balance.ts';
import { activeEncounter, feedback, hunterMember, session, withHunter } from '../game/state.js';
import { rockContact, rockFrame, rockProfiles } from './meteor.js';
import { bossModel } from '../bosses/registry.js';
import { shoot } from './bow.js';
import { abs, clamp, max, min, mix, rnd, smooth } from '../core/math.ts';
import { damage, strike } from './damage.js';
import { zones } from './zones.js';
import { isHeavy, levelOf, releaseLevel } from './rules.ts';

function sampleSpine(pts, t) {
  const scaled = clamp(t) * (pts.length - 1);
  const idx = min(pts.length - 2, Math.floor(scaled));
  const f = scaled - idx;
  return { x: mix(pts[idx].x, pts[idx + 1].x, f), y: mix(pts[idx].y, pts[idx + 1].y, f) };
}

function extraSlash(p) {
  if (p.weapon === 4) {
    p.level = 1;
    act('draw', 1.56);
    return true;
  }
  if (p.y < -2) return false;
  let w = p.weapon;
  if (w === 2) {
    p.combo = p.chain > 0 ? (p.combo % 4) + 1 : 1;
    p.chain = 0.94;
    const step = dualBlades.combo[p.combo - 1];
    act('twin', step.duration);
    if (p.combo === 3 || p.combo === 4) p.glint = max(p.glint, step.duration * 0.78);
    return true;
  }
  p.combo = p.chain > 0 ? (p.combo % 3) + 1 : 1;
  p.chain = w === 3 ? 1.21 : 0.98;
  if (w === 3) p.level = 0;
  act(
    w === 3 ? 'pound' : 'cbCombo',
    w === 3 ? hammer.combo[p.combo - 1].duration : chargeBlade.combo[p.combo - 1].duration,
  );
  return true;
}
function skill(p) {
  if (p.weapon === 2) {
    if (!spend(dualBlades.counter.stamina)) return;
    act('dbCounter', dualBlades.counter.duration);
    return;
  }
  if (p.weapon === 5) {
    act('guard', chargeBlade.guard.duration);
    return;
  }
  if (p.weapon === 3) {
    if (p.action === 'charge' || !spend(hammer.golf.stamina)) return;
    p.chain = p.combo = p.charge = p.level = 0;
    act('charge', hammer.golf.full);
    return;
  }
  if (spend(19)) act('fan', 0.6);
}
function unleash(p) {
  if (p.artCD > 0) return tell('Art ready in ' + artSeconds(p.artCD));
  if (p.ls && !p.spirit) return tell('Land three slashes to build Spirit');
  if (!spend(28)) return tell('Recover stamina');
  p.artCD = session.training ? 0 : ART_RECOVERY;
  p.sheathed = false;
  p.level = p.ls ? p.spirit : 3;
  p.f = Math.sign(session.boss.x - p.x) || p.f;
  const { activation, duration } = ARMS[p.weapon];
  act(activation, duration);
  if (p.weapon === 3) {
    p.oy = p.y;
    p.meteorTravel = clamp(abs(session.boss.x - p.x) - hammer.meteor.standOff, 0, hammer.meteor.advance);
    p.invSpan = p.inv = duration * hammer.meteor.hit + 0.08;
    p.chain = p.combo = 0;
    if (p.y === 0) dust(p.x, 14);
  } else if (p.ls) {
    if (p.y === 0) {
      p.vy = -793;
      p.y = -1;
    } else {
      // Keep the current height and add only enough lift to reach the dive phase.
      const ascent = duration * longSword.helm.dive;
      const launch = (-70 - p.y) / ascent - (movement.gravity * ascent) / 2;
      p.vy = min(p.vy, launch);
    }
    p.invSpan = p.inv = 0.47;
  }
  if (p.weapon === 2) {
    p.glint = duration;
    dualEffect('demonStart', p.x, p.y, p.f, { demon: true });
  } else if (p.weapon === 5) {
    p.glint = duration * 0.65;
    p.chain = p.combo = 0;
    chargeBladeEffect('morph', p.x + p.f * 18, p.y - 68, p.f);
    burst(p.x + p.f * 18, p.y - 68, 20, chargeBlade.palette.mid, 260);
  } else {
    p.glint = 0.34;
    burst(p.x, p.y - 51, 21, p.ls ? longSword.palette[p.level].mid : ARMS[p.weapon].color, 210);
  }
  tell(ARMS[p.weapon].art, 1.1);
}
function hammerStep(p, a, u, dir, dt) {
  const meteor = a === 'meteor';
  const golf = a === 'golf';
  const step = meteor ? hammer.meteor : golf ? hammer.golf : hammer.combo[p.combo - 1];
  if (meteor) {
    const { apex, hit, height } = hammer.meteor;
    // Two parabolas meet at rest at the apex, even when launched from a jump.
    const peak = min(-height, p.oy - 125);
    const old = p.y;
    p.y =
      u < apex
        ? mix(peak, p.oy, (1 - u / apex) ** 2)
        : peak * (1 - clamp((u - apex) / (hit - apex)) ** 2);
    if (u >= hit) p.y = p.vy = 0;
    else p.vy = (p.y - old) / max(dt, 1e-6);
  }
  if (p.struck) return;
  if (golf && p.y === 0 && u >= hammer.golf.takeoff && (p.at - dt) / p.duration < hammer.golf.takeoff) {
    // Kick off once as the maul clears the ground. Normal gravity handles the landing.
    p.vy = -hammer.golf.hopSpeed;
    dust(p.x, 8);
    const life = 0.47;
    feedback.fx.push({ type: 'hammer', move: 'scoop', x: p.x, y: 0, dir: p.f, life, max: life });
  }
  if (meteor || abs(p.x - session.boss.x) > 220 || dir) {
    const distance = meteor && dir !== p.f ? p.meteorTravel : step.advance;
    const progress = (t) => smooth(t / step.hit);
    const { left, right } = activeEncounter();
    p.x = clamp(p.x + p.f * distance * (progress(u) - progress(u - dt / p.duration)), left, right);
  }
  if (u < step.hit) return;
  p.struck = true;
  p.hits = 1;
  const counter = golf && p.pre;
  const power = golf
    ? hammer.golf.damage[p.level - 1] * (counter ? hammer.golf.counterScale : 1)
    : step.damage;
  const pose = sampleHunter(p, false, p.motion ?? motionState(p));
  const head = hammerHead(pose);
  const { left, right } = activeEncounter();
  const x = clamp(p.x + p.f * head.x, left, right);
  const y = golf ? p.y + head.y : 0;
  if (!golf) hammerImpact(x, y, p.f, meteor ? 'meteor' : 'slam', p.combo, false);
  if (meteor) session.eruptions.push({ x, dir: p.f, owner: p.id, age: 0, hits: 0 });
  const hit = strike(power, step.reach, counter ? 'golfCounter' : a, false, meteor);
  if (golf && hit) hammerImpact(x, y, p.f, 'lift', p.level, counter);
}

// Each rising rock or SAED lightning phial pillar can strike a single joint once.
function stepEruptions(dt) {
  const { rocks } = hammer.meteor;
  const { phials } = chargeBlade.saed;
  const { left, right } = activeEncounter();
  const { roles } = activeEncounter().profile;
  let rig, targets;
  for (const wave of session.eruptions) {
    const before = wave.age;
    wave.age += dt;
    if (wave.kind === 'saed') {
      for (let i = 0; i < phials.count; i++) {
        if (session.mode !== 'play') return;
        const bit = 1 << i;
        const trigger = i * phials.interval;
        if (wave.hits & bit || wave.age < trigger || before >= trigger + 0.25) continue;
        wave.hits |= bit;
        const px = clamp(wave.x + wave.dir * (52 + i * phials.spacing), left, right);
        chargeBladeEffect('saedPhial', px, 0, wave.dir, { index: i });
        weaponScar(px, 92 + i * 9);
        dust(px, 9);
        burst(px, -32, 16, i % 2 ? '#ff781c' : chargeBlade.palette.mid, 460);
        if (rig !== session.rig) {
          rig = session.rig;
          targets = zones();
        }
        let best = null;
        let bestDist = Infinity;
        for (const zone of targets) {
          const dx = abs(zone.x - px);
          const dy = zone.y;
          if (dx > phials.radius + zone.r || dy < -phials.height - zone.r || dy > 60 + zone.r) continue;
          const dist = dx - (zone.key === roles.head || zone.key === roles.rear ? 35 : 0);
          if (dist < bestDist) {
            best = zone;
            bestDist = dist;
          }
        }
        if (best) {
          withHunter(hunterMember(wave.owner), () =>
            damage(best, phials.damage, 'saedPhial', { x: px, y: -42 }),
          );
        }
      }
      continue;
    }
    for (const rock of rockProfiles) {
      if (session.mode !== 'play') return;
      const bit = 1 << rock.index;
      const peak = rock.delay + rocks.rise;
      if (wave.hits & bit || wave.age <= rock.delay || before >= peak) continue;
      const frame = rockFrame(rock, min(peak, wave.age));
      if (!frame) continue;
      const dir = rock.side * wave.dir;
      const x = wave.x + dir * rock.x;
      // Breaking a part can replace the rig between contacts between the same tick.
      if (rig !== session.rig) {
        rig = session.rig;
        targets = zones();
      }
      for (const zone of targets) {
        if (zone.y + zone.r < rock.y - frame.h || abs(zone.x - x) > rock.w * 1.16 + frame.tip + zone.r)
          continue;
        const point = rockContact(frame.outline, (zone.x - x) * dir, zone.y - rock.y, zone.r);
        if (!point) continue;
        wave.hits |= bit;
        const source = { x: x + dir * point.x, y: rock.y + point.y };
        withHunter(hunterMember(wave.owner), () =>
          damage(zone, rocks.damage + rock.i * rocks.damageStep, 'meteorRock', source),
        );
        break;
      }
    }
  }
  const rockLast = rocks.interval * rocks.pairs + rocks.rise;
  const saedLast = phials.interval * phials.count + 0.12;
  session.eruptions = session.eruptions.filter(
    (wave) => wave.age < (wave.kind === 'saed' ? saedLast : rockLast),
  );
}

function weaponStep(p, a, u, dir, dt) {
  if (a === 'pound' || a === 'golf' || a === 'meteor') return hammerStep(p, a, u, dir, dt);
  if (a === 'fan' || a === 'pierce') {
    if (!p.struck && u > bow.release[a]) {
      p.struck = true;
      shoot(p, a === 'fan' ? 'spread' : 'pierce', 3);
    }
    return;
  }
  if (a === 'twin') {
    const combo = clamp(p.combo || 1, 1, 4);
    const step = dualBlades.combo[combo - 1];
    if (abs(p.x - session.boss.x) > 195 || dir) {
      p.x += dt * p.f * step.advance * (u > 0.72 ? 0.28 : 1);
    }
    let i = p.hits || 0;
    while (i < step.hits.length && u >= step.hits[i].at) {
      const hit = step.hits[i];
      const fxX = p.x + p.f * (combo === 3 ? 0 : combo === 2 ? 36 : combo === 1 ? 48 : 54);
      const fxY = p.y - (combo === 1 ? 48 : combo === 2 ? 96 : combo === 3 ? 58 : 66);
      dualEffect('slash', fxX, fxY, p.f, {
        combo,
        hit: i,
        heavy: hit.heavy,
        demon: p.demon,
      });
      if (combo === 1 && i === 1) dust(p.x + p.f * 32, 4);
      if (hit.heavy) dust(p.x + p.f * 44, 9);
      strike(
        hit.damage * (p.demon ? 1.18 : 1),
        step.reach,
        hit.heavy ? 'twinHeavy' : 'twin',
        false,
        combo === 3,
      );
      p.hits = ++i;
    }
    return;
  }
  if (a === 'spine') {
    const { left, right } = activeEncounter();
    const { start, end: rideEnd, hits, damage: sliceDmg, finishDamage } = dualBlades.spine;
    const totalHits = session.training ? drill.spineHits : hits;
    const pts = bossModel().spineWaypoints(p.level === 2);
    if (u < start) {
      const k = 1 - Math.exp(-dt * 26);
      const entry = pts[0];
      p.x = clamp(mix(p.x, entry.x, k), left, right);
      p.y = min(-14, mix(p.y, entry.y + 42, k) - 24 * Math.sin(Math.PI * (u / start)) * dt * 12);
    } else if (u < rideEnd) {
      const rideT = clamp((u - start) / (rideEnd - start));
      const pos = sampleSpine(pts, smooth(rideT));
      const k = 1 - Math.exp(-dt * 36);
      p.x = clamp(mix(p.x, pos.x, k), left, right);
      p.y = min(-16, mix(p.y, pos.y + 42, k));
      let i = p.hits || 0;
      while (i < totalHits && u >= start + 0.02 + (i * (rideEnd - start - 0.03)) / totalHits) {
        const last = i === totalHits - 1;
        const ox = p.x,
          oy = p.y - 46;
        const target = zones().sort(
          (aZone, bZone) =>
            Math.hypot(aZone.x - ox, aZone.y - oy) - Math.hypot(bZone.x - ox, bZone.y - oy),
        )[0];
        const hit = target && Math.hypot(target.x - ox, target.y - oy) < 275;
        dualEffect('spinCut', ox + p.f * 14, oy, p.f, { index: i, heavy: last, demon: true });
        burst(ox, oy, last ? 18 : 7, dualBlades.palette.demon.mid, last ? 460 : 280);
        if (hit)
          damage(target, last ? finishDamage : sliceDmg, last ? 'counter' : 'spine', { x: ox, y: oy });
        p.hits = ++i;
      }
    } else {
      const landT = clamp((u - rideEnd) / (1 - rideEnd));
      p.x = clamp(p.x + p.f * 320 * dt * (1 - 0.45 * landT), left, right);
      p.y = landT >= 0.94 ? 0 : min(0, mix(p.y, 0, 1 - Math.exp(-dt * (10 + 24 * landT))));
      if (landT >= 0.94 && !p.struck) {
        p.struck = true;
        dust(p.x, 12);
      }
    }
    return;
  }
  if (a === 'dance') {
    const { flurryStart, flurryEnd, flurryHits, flurryDamage, finishAt, finishDamage, reach, advance } =
      dualBlades.dance;
    if (u < finishAt && (abs(p.x - session.boss.x) > 205 || dir)) {
      p.x += dt * p.f * advance * (u > flurryEnd ? 0.4 : 1);
    }
    let i = p.hits || 0;
    while (i < flurryHits && u >= flurryStart + (i * (flurryEnd - flurryStart)) / flurryHits) {
      p.combo = (i % 4) + 1;
      dualEffect('flurry', p.x, p.y - 62, p.f, {
        index: i,
        demon: true,
        seed: Math.floor(rnd(1, 100000)),
      });
      strike(flurryDamage, reach, 'arc', false, true);
      p.hits = ++i;
    }
    if (i === flurryHits && u >= finishAt) {
      p.combo = 4;
      dualEffect('xFinisher', p.x, p.y - 62, p.f, {
        demon: true,
        seed: Math.floor(rnd(1, 100000)),
      });
      burst(p.x, p.y - 62, 24, dualBlades.prism[0].mid, 520);
      dust(p.x, 14);
      strike(finishDamage, reach + 28, 'dance', false, true);
      p.hits = ++i;
    }
    return;
  }
  if (p.weapon === 5 && (a === 'cbCombo' || a === 'perfectCounter' || a === 'saed')) {
    const { left, right } = activeEncounter();
    if (a === 'cbCombo') {
      const combo = clamp(p.combo || 1, 1, 3);
      const step = chargeBlade.combo[combo - 1];
      if (u < 0.72 && (abs(p.x - session.boss.x) > 195 || dir)) {
        p.x = clamp(p.x + dt * p.f * step.advance * (u > step.hit ? 0.35 : 1), left, right);
      }
      if (!p.hits && u >= step.hit) {
        p.hits = 1;
        const thrust = combo === 3;
        const move = combo === 1 ? 'slash1' : combo === 2 ? 'slash2' : 'thrust';
        chargeBladeEffect(move, p.x + p.f * (thrust ? 26 : 16), p.y - (combo === 2 ? 72 : 60), p.f);
        if (thrust) {
          dust(p.x + p.f * 46, 11);
          burst(p.x + p.f * 52, p.y - 60, 14, chargeBlade.palette.mid, 380);
        } else {
          burst(p.x + p.f * 58, p.y - (combo === 2 ? 76 : 54), 10, chargeBlade.palette.mid, 320);
        }
        strike(step.damage, step.reach, thrust ? 'cbThrust' : 'cbSlash');
      }
      return;
    }
    if (a === 'perfectCounter') {
      // Perfect Guard reflects a 360-degree Aegis Dome Nova + homing counter-lightning onto the boss!
      if (!p.hits && u >= 0.04) {
        p.hits = 1;
        p.f = Math.sign(session.boss.x - p.x) || p.f;
        const { counterDamage, counterReach } = chargeBlade.guard;
        const ox = p.x + p.f * 18;
        const oy = p.y - 64;
        const nearest = zones().sort(
          (aZ, bZ) => Math.hypot(aZ.x - ox, aZ.y - oy) - Math.hypot(bZ.x - ox, bZ.y - oy),
        )[0];
        const canHit = nearest && Math.hypot(nearest.x - ox, nearest.y - oy) <= 640;
        const targetX = canHit
          ? (nearest.x - ox) * p.f
          : clamp(abs(session.boss.x - ox), 220, counterReach);
        const targetY = canHit ? nearest.y - oy : -18;
        chargeBladeEffect('perfectCounter', ox, oy, p.f, {
          reach: clamp(abs(targetX), 220, counterReach),
          targetX,
          targetY,
        });
        dust(p.x, 16);
        const hit = strike(counterDamage, counterReach, 'cbCounter', true, true);
        if (!hit && canHit) {
          damage(nearest, counterDamage, 'cbCounter', { x: ox, y: oy });
        } else if (!hit) {
          juice(ox, oy, chargeBlade.guard.counterShake * 0.7, 0.07, p.f, false);
        }
      }
      return;
    }
    if (a === 'saed') {
      const { saed } = chargeBlade;
      if (u < saed.hit && (abs(p.x - session.boss.x) > 210 || dir)) {
        const pace = u < saed.morphEnd ? 0.35 : 1;
        p.x = clamp(p.x + dt * p.f * saed.advance * pace, left, right);
      }
      if (!p.hits && u >= saed.hit) {
        p.hits = 1;
        const impact = clamp(p.x + p.f * saed.groundOffset, left, right);
        chargeBladeEffect('saedSlam', impact, 0, p.f);
        weaponScar(impact, 165);
        dust(impact, 22);
        burst(impact, -24, 24, chargeBlade.palette.mid, 520, 'shard');
        ring(impact, -8, 255, '#ffe262', 0.44, 0.22);
        juice(impact, -16, 16, 0.088, p.f, false);
        p.glint = 0.32;
        strike(saed.damage, saed.reach, 'saed');
        session.eruptions.push({ kind: 'saed', x: impact, dir: p.f, owner: p.id, age: 0, hits: 0 });
      }
      return;
    }
  }
  const data = swings[a];
  if (!data) return;
  let [count, first, amount, reach] = data,
    i = p.hits || 0;
  let vel =
    {
      helm: 236,
      judgment: 38,
    }[a] || 63;
  if (abs(p.x - session.boss.x) > 230 || dir) p.x += dt * p.f * vel * (u > 0.75 ? 0.36 : 1);
  if (a === 'helm' && u >= longSword.helm.dive && p.y < 0) {
    if (u - dt / p.duration < longSword.helm.dive) spiritEffect('dive', p.x, p.y, p.f, p.level);
    p.vy = max(p.vy, longSword.helm.diveSpeed, -p.y / (p.duration * longSword.helm.diveSpan));
  }
  while (i < count && u >= first + (i * (0.97 - first)) / count) {
    if (a === 'judgment') {
      const { left, right } = activeEncounter();
      const impact = clamp(p.x + p.f * greatSword.judgment.groundOffset, left, right);
      const pose = sampleHunter(p, false, p.motion ?? motionState(p));
      const grip = weaponGrip(pose);
      greatSwordImpact(impact, p.f, {
        x: (p.x - impact) * p.f + grip.x,
        y: p.y + grip.y,
        angle: pose.gun,
        radius: greatSword.bladeLength * pose.size * pose.bladeScale,
      });
      p.glint = 0.25;
    }
    let last = i === count - 1;
    strike(amount * (p.combo === 3 ? 1.36 : 1), reach, !last && isHeavy(a) ? 'arc' : a);
    p.hits = ++i;
  }
}

function startSlash() {
  let p = session.player;
  p.sheathed = false;
  if (p.weapon >= 2 && extraSlash(p)) return;
  if (p.y < -2) {
    act('plunge', 0.73);
    p.hits = 0;
    if (p.weapon === 0) {
      p.vy = 690;
      p.glint = 0.34;
      burst(p.x + p.f * 14, p.y - 78, 16, greatSword.chargeColors[1], 290);
    } else if (p.ls) {
      p.vy = 610;
      p.glint = 0.32;
      burst(p.x + p.f * 18, p.y - 68, 14, longSword.palette[p.spirit].mid, 260);
    } else if (p.weapon === 2) {
      p.vy = 540;
      p.glint = 0.44;
      burst(
        p.x,
        p.y - 54,
        16,
        p.demon ? dualBlades.palette.demon.mid : dualBlades.palette.normal.mid,
        280,
      );
    } else if (p.weapon === 3) {
      p.vy = 665;
      p.glint = 0.36;
      burst(p.x + p.f * 12, p.y - 72, 16, hammer.colors[0], 300);
    } else if (p.weapon === 5) {
      p.vy = 600;
      p.glint = 0.34;
      burst(p.x + p.f * 22, p.y - 54, 16, chargeBlade.palette.mid, 280);
    } else {
      p.vy = 620;
    }
    return;
  }
  if (!p.ls) {
    act('charge', 3);
    p.charge = p.boostT > 0 ? p.boost : 0;
    p.boost = p.boostT = 0;
    p.level = levelOf(p.charge);
  } else {
    p.combo = p.chain > 0 ? (p.combo % 3) + 1 : 1;
    p.chain = 0.97;
    act('slash', p.combo === 3 ? 0.46 : 0.327);
  }
}

function special() {
  let p = session.player;
  p.sheathed = false;
  if (p.weapon >= 2) {
    skill(p);
    return;
  }
  if (!spend(p.ls ? 18 : 14)) return;
  if (p.ls) {
    act('counter', 0.37);
  } else {
    p.boost = [0.24, 0.67, 1.16, 1.19][p.action === 'charge' ? p.level : 0];
    p.boostT = hunterConditions.boostDuration;
    act('tackle', 0.34);
    p.glint = 0.33;
    p.level = 0;
    dust(p.x, 7);
  }
}

function release() {
  let p = session.player;
  p.level = releaseLevel(p.charge);
  p.combo = 1;
  act('slash', greatSword.slash[p.level].duration);
}

export { unleash, special, startSlash, release, weaponStep, stepEruptions };
