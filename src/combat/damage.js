import { hunterAction } from '../content/hunter-actions.ts';
import { weaponCard } from '../content/armory.ts';
import { incomingDamage, weakPoint } from './attributes.ts';
import { drill } from '../content/training.ts';
import { MAX_HP } from '../content/balance.ts';
import { damagePart, staggerOnHit } from './parts.js';
import {
  selectTarget,
  actualDamage,
  chargeDamageReduction,
  hitContact,
  hitWeight,
  isHeavy,
} from './rules.ts';
import { activeEncounter, controls, feedback, session } from '../game/state.js';
import { afflict, avoid, resolveHit } from './status.js';
import {
  ARMS,
  bow,
  chargeBlade,
  dualBlades,
  greatSword,
  hammer,
  longSword,
} from '../content/weapons.ts';
import { hammerHead, motionState, sampleHunter } from '../hunter/motion.js';
import { zones } from './zones.js';
import { primaryMoves } from '../input/buffer.js';
import {
  burst,
  crescent,
  dualEffect,
  dust,
  flutterLeaves,
  focusShot,
  hammerImpact,
  mountImpact,
  juice,
  weaponScar,
  notice,
  number,
  ring,
  spiritEffect,
} from '../effects/feedback.js';
import { clamp, max, min, mix } from '../core/math.ts';
import { finish } from '../game/finish.js';
import { WHITE } from '../core/colors.js';
import { bossModel } from '../bosses/registry.js';
import { bossActions } from '../bosses/behavior.js';

import { act, faint, reviveHunter } from '../hunter/actions.js';
import { recordDamage, recordDamageTaken } from '../game/diagnostics.ts';

// Test the sweep against individual joint discs. A plunge prioritizes a raised wing over armor.
function strike(power, reach, kind, quietMiss = false, omni = false) {
  let p = session.player,
    x = p.x,
    y = p.y - 67,
    d = p.f,
    air = kind === 'plunge',
    counter = kind === 'counter',
    heavy = isHeavy(kind);
  let tint =
    p.weapon >= 2
      ? ARMS[p.weapon].color
      : counter
        ? '#69dcff'
        : p.ls
          ? ['#b9ebff', '#f5feff', '#ffe261', '#ff4b31'][p.spirit]
          : greatSword.chargeColors[p.level];
  const allZones = zones();
  const sweep = {
    x,
    y,
    direction: d,
    reach,
    airborne: air,
    roles: activeEncounter().profile.roles,
    weakParts: activeEncounter().profile.weakParts,
    guided: !omni && !!controls.keys.aim && primaryMoves.has(p.action),
    canReachWings: p.y <= -35 || !!session.rig.fall,
  };
  let hit = selectTarget(allZones, sweep);
  if (!hit && omni) hit = selectTarget(allZones, { ...sweep, direction: -d });
  if (!hit && quietMiss) return false;
  const greatSwordSlash =
    p.weapon === 0 && ['slash', 'true', 'opening', 'judgment', 'plunge'].includes(kind);
  const spiritSlash =
    p.ls && (kind === 'slash' || kind === 'spirit' || kind === 'plunge' || p.action === hunterAction.helm);
  const dualSlash =
    p.weapon === 2 && ['twin', 'twinHeavy', 'dance', 'spine', 'arc', 'plunge'].includes(kind);
  const hammerHit =
    p.weapon === 3 && ['pound', 'golf', 'golfCounter', 'meteor', 'plunge'].includes(kind);
  const chargeHit =
    p.weapon === 5 && ['cbSlash', 'cbThrust', 'cbCounter', 'saed', 'saedPhial', 'plunge'].includes(kind);
  if (kind !== 'tackle' && !greatSwordSlash && !spiritSlash && !dualSlash && !hammerHit && !chargeHit)
    crescent(
      x,
      y,
      d,
      reach,
      tint,
      air ? 1.04 : kind === 'opening' ? -0.83 : p.combo === 2 ? -0.72 : 0.09,
      heavy,
    );
  if (!hit) return false;
  damage(hit, power, kind, { x, y });
  return true;
}

function damage(hit, power, kind, source = { x: session.player.x, y: session.player.y - 67 }) {
  let p = session.player,
    b = session.boss,
    k = hit.key,
    profile = activeEncounter().profile,
    weak = !!session.training || weakPoint(profile, k, b.wound[k] > 0),
    heavy = isHeavy(kind) && !hit.cutIndex;
  if (b.hp <= 0) return;
  const resolved = resolveHit(p, b, hit, power, kind);
  const amount = actualDamage(
    k,
    resolved.physical,
    b.hp,
    profile.multipliers,
    resolved.element + resolved.blast,
  );
  const impact = hitWeight(amount);
  b.hp -= amount;
  session.stats[k] += amount;
  recordDamage(session.diagnostics, {
    amount,
    part: k,
    kind,
    physical: resolved.physical,
    element: resolved.element,
    blast: resolved.blast,
    critical: resolved.critical,
    elapsed: session.elapsed,
  });
  b.blink = mix(0.07, 0.118, impact.weight);
  b.part = k;
  b.reaction = 0.24;
  b.force = impact.weight;
  b.impactX = (hit.x - b.x) * b.f;
  b.impactY = hit.y - b.y;
  const { x, y } = hitContact(hit, source);
  if (kind === 'grip' || kind === 'ride') mountImpact(x, y, p.f, p.mountHits);
  let color = weak ? '#ffad33' : k === 'body' ? '#d5dce6' : '#ffdb87';
  if (resolved.elementColor) burst(x, y, 8, resolved.elementColor, 230);
  if (resolved.critical !== 1) {
    color = resolved.critical > 1 ? '#fff898' : '#c6afd8';
    ring(x, y, 44, color, 0.19);
  }
  number(amount, x, y - 14, color, mix(24, 61, impact.weight), weak || impact.weight > 0.56);
  if (kind === 'pierce') burst(x, y, 6, '#87fcff', 380);
  else burst(x, y, Math.round(mix(9, 46, impact.weight)), color, mix(260, 670, impact.weight));
  const spark = mix(0.18, 0.34, impact.weight);
  if (kind !== 'pierce')
    feedback.fx.push({
      type: 'contact',
      x,
      y,
      life: spark,
      max: spark,
      angle: Math.atan2(y - source.y, x - source.x),
      color: impact.weight > 0.54 ? '#ff9b43' : p.ls ? '#74e2ff' : '#ffb028',
      size: mix(42, 178, impact.weight),
    });
  if (heavy) {
    if (kind === 'true') {
      const { left, right } = activeEncounter();
      let tip = clamp(p.x + 150 * p.f, left, right);
      weaponScar(tip, 145);
      burst(tip, -14, 25, '#ffe892', 496, 'shard');
      dust(tip, 19);
    }
    flutterLeaves(x, 17, 323);
  }
  if (impact.weight > 0.45) ring(x, y, mix(88, 243, impact.weight), '#fff4bb', 0.31, 0.61);
  const roundslash = p.ls && (kind === 'slash' || kind === 'spirit');
  const dualHit =
    p.weapon === 2 && ['twin', 'twinHeavy', 'dance', 'spine', 'arc', 'counter', 'plunge'].includes(kind);
  const shakeScale = roundslash
    ? longSword.roundslash.shakeScale
    : dualHit
      ? heavy
        ? dualBlades.feel.heavyShakeScale
        : dualBlades.feel.shakeScale
      : 1;
  const stopScale =
    kind === 'judgment'
      ? greatSword.judgment.stopScale
      : kind === 'golfCounter'
        ? hammer.golf.counterStopScale
        : kind === 'pound' && p.action === 'pound' && p.weapon === 3
          ? hammer.combo[p.combo - 1].stop
          : dualHit
            ? heavy
              ? dualBlades.feel.heavyStopScale
              : dualBlades.feel.stopScale
            : 1;
  if (kind === 'spread') {
    juice(x, y, impact.shake, impact.stop * bow.spreadStopScale, p.f, false, 0.68);
  } else if (kind === 'pierce' && hit.cutIndex) {
    // A slow frame can cross two cuts. Preserve both beats on the solo clock.
    const stop = bow.piercer.stop + (session.party ? 0 : feedback.hitstop);
    juice(x, y, impact.shake, stop, p.f, false, 0.42);
  } else if (kind === 'meteorRock') {
    // Accumulate short stops for simultaneous contacts without slowing the shared party clock.
    const stop = hammer.meteor.rocks.stop + (session.party ? 0 : feedback.hitstop);
    juice(x, y, impact.shake, stop, Math.sign(x - source.x) || p.f, false, 0.62);
  } else if (kind === 'saedPhial') {
    const stop = chargeBlade.saed.phials.stop + (session.party ? 0 : feedback.hitstop);
    juice(x, y, impact.shake, stop, p.f, false, 0.72);
  } else if (kind === 'cbCounter') {
    juice(x, y, chargeBlade.guard.counterShake, chargeBlade.guard.counterStop, p.f, true, 1);
  } else juice(x, y, impact.shake, impact.stop * stopScale, p.f, impact.weight > 0.57, shakeScale);
  const buildsSpirit =
    p.ls &&
    !(kind === 'arc' && p.action === hunterAction.helm) &&
    !['shot', 'pierce', 'spread', 'counter', 'helm', 'bomb','trap', 'wall', 'ride', 'meteorRock'].includes(
      kind,
    );
  if (buildsSpirit) {
    p.spiritHits++;
    if (p.spiritHits >= 3) {
      p.spiritHits = 0;
      p.spirit = min(3, p.spirit + 1);
      if (!roundslash) burst(p.x, p.y - 70, 16, '#fff4c4', 180);
    }
  }
  if (session.training) {
    session.training.damageTotal += amount;
    session.training.damageIdle = 0;
    session.training.damageFlash = 0.45;
    b.hp = b.max;
    return;
  }
  damagePart(b, k, amount, profile, x, y);
  if (b.hp <= 0) {
    finish(true);
    return;
  }
  const sequence = b.moveSequence;
  bossActions().onDamage?.(b, p, hit, amount);
  if (sequence === b.moveSequence) staggerOnHit(b, amount, profile.stagger);
}

// Test the moving maul against the same active attack volume used for Hunter damage.
function golfClash(p, within, source) {
  if (
    p.action !== 'golf' ||
    p.struck ||
    p.pre ||
    p.inv > 0 ||
    p.at < p.duration * hammer.golf.sweepStart
  )
    return false;
  if ((source - p.x) * p.f < 0) return false;
  const head = hammerHead(sampleHunter(p, false, p.motion ?? motionState(p)));
  const x = p.x + p.f * head.x;
  const y = p.y + head.y;
  // Attack volumes expect the bottom edge of the target. Include both sides of the head.
  const box = hammer.golf.counterBox;
  for (const offset of [0, -box.x, box.x]) {
    if (!within({ x: x + offset, y: y + box.y })) continue;
    p.pre = true;
    p.invSpan = p.inv = 0.5;
    p.glint = 0.35;
    hammerImpact(x + offset, y, p.f, 'clash', p.level, true);
    notice('HAMMER COUNTER', 0.85, '#ffed99');
    return true;
  }
  return false;
}

function hurt(n, source, move = session.boss.move) {
  let p = session.player,
    b = session.boss;
  if (session.mode !== 'play' || (session.party && p.hp <= 0) || avoid(p, b, n, source)) return;
  if (p.action === 'dbCounter') {
    const path = bossModel().spineWaypoints(false),
      headPt = path[0],
      tailPt = path.at(-1);
    const fromHead = Math.abs(p.x - headPt.x) <= Math.abs(p.x - tailPt.x);
    const startPt = fromHead ? headPt : tailPt;
    const endPt = fromHead ? tailPt : headPt;
    p.level = fromHead ? 1 : 2;
    p.f = Math.sign(endPt.x - startPt.x) || Math.sign(b.x - p.x) || p.f;
    p.invSpan = p.inv = dualBlades.spine.duration + 0.22;
    p.glint = dualBlades.spine.duration;
    p.vx = 0;
    p.vy = 0;
    act('spine', dualBlades.spine.duration);
    const cx = p.x + p.f * 24,
      cy = p.y - 62;
    dualEffect('counter', cx, cy, p.f, { demon: true });
    burst(cx, cy, 24, dualBlades.palette.demon.mid, 520);
    focusShot(0.28, 0.44);
    juice(cx, cy, dualBlades.feel.counterShake, dualBlades.feel.counterStop, p.f, true);
    notice('HEAVENLY BLADE DANCE', 0.96, dualBlades.palette.normal.core);
    return;
  }
  if (p.action === 'counter') {
    p.spirit = min(3, p.spirit + 1);
    p.spiritHits = 0;
    p.invSpan = p.inv = 1.03;
    p.glint = longSword.iai.duration;
    p.f = Math.sign(b.x - p.x) || p.f;
    act('iai', longSword.iai.duration);
    let x = p.x + p.f * 55,
      y = p.y - 68;
    const target = zones().sort(
      (a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y),
    )[0];
    const hit = target && Math.hypot(target.x - x, target.y - y) < 425;
    const cut = hit ? hitContact(target, { x, y }) : { x: x + p.f * 82, y };
    feedback.iaiCut = { x: cut.x, y: cut.y, life: longSword.iai.screenCutTime };
    spiritEffect('iai', x, y, p.f, p.spirit, { cutX: cut.x, cutY: cut.y });
    burst(cut.x, cut.y, 26, longSword.palette[p.spirit].mid, 585);
    focusShot(0.42, 0.38);
    if (hit) damage(target, 286, 'counter');
    juice(x, y, 17, 0.14, p.f, true);
    notice('IAI SPIRIT SLASH', 0.92, longSword.palette[p.spirit].core);
    return;
  }
  const guardBreak = p.action === hunterAction.guard;
  const tackle = p.action === 'tackle';
  const armor = chargeDamageReduction(p);
  const braced = !guardBreak && (tackle || armor > 0);
  const dir = Math.sign(p.x - source) || -p.f;
  let defenseBuff = 0;
  for (const [key, entry] of Object.entries(p.buffs ?? {})) {
    const kind = entry.stat ?? key.split(':')[0];
    if (kind === 'defense' && entry.seconds > 0) defenseBuff += entry.amount ?? 0;
  }
  const incomingMod =
    Math.max(0.25, 1 - defenseBuff) *
    (1 + (p.debuffs?.defense?.amount ?? 0)) *
    Math.max(0.25, 1 - (b.debuffs?.attack?.amount ?? 0));
  const loss = incomingDamage(
    n * incomingMod,
    weaponCard(p).stats,
    activeEncounter().profile,
    move,
    guardBreak ? chargeBlade.guard.breakDamageScale : tackle ? 0.18 : 1 - armor,
  );
  if (!loss) return;
  recordDamageTaken(session.diagnostics, loss);
  p.hp = max(0, p.hp - loss);
  p.drain = 0.48;
  p.invSpan = p.inv = tackle ? 0.35 : braced ? 0.24 : 0.91;
  p.red = braced ? 0.08 : 0.38;
  if (!tackle) afflict(p, b, braced ? loss : n, move);
  if (!braced) {
    p.heavy = guardBreak || n >= 30;
    p.sheathed = false;
    act(hunterAction.hurt, guardBreak ? 0.88 : p.heavy ? 0.82 : 0.41);
    p.vx = dir * (guardBreak ? 980 : p.heavy ? 1050 : 520);
    p.vy = guardBreak ? -340 : p.heavy ? -430 : -163;
    p.level = p.boost = 0;
    p.boostT = 0;
  }
  const color = guardBreak ? '#ff8b38' : armor > 0 ? '#ffe2ac' : tackle ? WHITE : '#ff7550';
  if (armor > 0 && !guardBreak) ring(p.x, p.y - 57, 72, color, 0.2, 0.75);
  burst(p.x, p.y - 61, guardBreak ? 26 : 18, color, guardBreak ? 420 : 300);
  number('−' + loss, p.x, p.y - 104, '#ff8971', 31);
  const cameraScale = session.training && move === 'club' ? drill.clubCameraScale : 1;
  juice(
    p.x,
    p.y - 63,
    (guardBreak ? 14 : braced ? 4 : 10) * cameraScale,
    guardBreak ? 0.11 : braced ? 0.035 : 0.072,
    dir,
    guardBreak,
  );
  if (p.hp <= 0) {
    if (session.training) {
      p.hp = p.trail = MAX_HP;
      p.inv = p.invSpan = 2;
      return;
    }
    const quest = session.soloRun?.quest;
    if (quest) session.faints++;
    if (quest && session.faints < (quest.faintLimit ?? 1)) {
      reviveHunter(p, activeEncounter().hunterSpawn);
      number('FAINTED', p.x, -120, '#ffcf80', 30);
      return;
    }
    if (session.party) faint();
    if (!session.party || session.party.every(({ hunter }) => hunter.hp <= 0)) finish(false);
  }
}

// Attack timelines drive both telegraphs and active windows. A locked dive can be dodged after takeoff.

export { damage, strike, hurt, golfClash };
