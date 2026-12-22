import { attacks } from './patterns.ts';
import { activeEncounter, session } from '../game/state.js';
import { abs, clamp, max, min, mix, smooth } from '../core/math.ts';
import { dust, notice, slam } from '../effects/feedback.js';
import { chooseMove, setMove } from './brain.js';
import { advanceStride } from './gait.js';
import { attackPatterns } from '../bosses/patterns.js';

import { bite } from './skills/bite.js';
import { tail } from './skills/tail.js';
import { dive, diveLanding, diveRange } from './skills/dive.js';
import { fire, fireSpan } from './skills/fire.js';
import { fireRain, landFireballs } from './skills/fireRain.js';
import { stomp } from './skills/stomp.js';
import { charge, chargeDistance, chargeSkid } from './skills/charge.js';
import { roar } from './skills/roar.js';
import { wingBlast } from './skills/wingBlast.js';
import { infernalTail, stepFlameZones } from './skills/infernalTail.js';
import { magmaEruption, stepMagmaVents } from './skills/magmaEruption.js';
import { cinderNova } from './skills/cinderNova.js';
const skills = {
  bite,
  tail,
  dive,
  fire,
  fireRain,
  stomp,
  charge,
  roar,
  wingBlast,
  infernalTail,
  magmaEruption,
  cinderNova,
};
const walking = new Set(['walk', 'retreat', 'ram', 'charge', 'bite']);
export const wyvernActions = attackPatterns(skills, {
  models: ['wyvern'],
  onBreak(b, part) {
    // Drop impossible follow-ups immediately, including those queued before the break.
    const blocked = part === 'wings' ? 'wingBlast' : part === 'tail' ? 'infernalTail' : null;
    if (blocked && b.comboQueue) b.comboQueue = b.comboQueue.filter((move) => move !== blocked);
  },
  persistent: [landFireballs, stepFlameZones, stepMagmaVents],
  validate(profile) {
    for (const [name, rule] of Object.entries(profile.attackRules ?? {})) {
      if (!Object.hasOwn(attacks, name) || (name === 'bite' && rule.disabled))
        throw new RangeError(profile.id + ': invalid wyvern attack rule ' + name);
    }
    for (const name of Object.keys(attacks))
      if (!skills[name]) throw new RangeError(profile.id + ': missing skill ' + name);
  },
  beforeMotion(b, p, dt, a, u) {
    if (a === 'retreat') {
      b.x += b.f * (b.rage ? 260 : 235) * dt;
      if (u >= 0.98) setMove('pant', 2.18);
    }
    if (a === 'turn' && u > 0.5 && !b.done) {
      b.f *= -1;
      b.done = true;
    }
  },
  afterMotion(b, p, dt, a) {
    if (!['buck', 'ram', 'down', 'dive', 'stomp', 'magmaEruption'].includes(a) && b.y < 0)
      b.y = min(0, b.y + dt * 962);
    b.limp = mix(b.limp, b.hp / b.max < 0.25 ? 1 : 0, dt * 3);
  },
  beforePose(b, p, name, dt) {
    if (name === 'walk') {
      const walkSpeed = b.hp < b.max * 0.25 ? (b.rage ? 210 : 185) : b.rage ? 320 : 275;
      b.x -= b.f * walkSpeed * dt;
      if (abs(b.x - p.x) < 341) b.t = b.d;
    }
  },
  afterPose(b, name, dt, left, right, oldX) {
    if (name === 'down') {
      b.y = mix(b.alt, 0, smooth(b.t / 0.27));
      if (b.alt < 0 && b.y === 0 && !b.land) {
        b.land = true;
        slam(b.x, 146);
      }
    }
    b.x = clamp(b.x, left + 129, right - 129);

    advanceStride(b, walking.has(name) ? b.x - oldX : 0, dt);
  },
  afterRig(b, name, previous, before, u) {
    const stepping = walking.has(name);
    if (previous && stepping && b.y === 0) {
      for (const [key, leg] of Object.entries(session.rig.legs)) {
        const ground = leg.front && leg.far ? -9 : -8;
        if (previous.legs[key].foot.y < ground - 0.001 && leg.foot.y >= ground - 0.001)
          dust(b.x + b.f * (leg.foot.x - 15), name === 'charge' ? 5 : 2);
      }
    }
    if (name === 'turn' && before < 0.5 && u >= 0.5) dust(b.x, 9);
  },
  recover(b, p, name) {
    const encounter = activeEncounter().profile;
    if (name === 'cinderNova') {
      // Prolonged exhaustion after unleashing Cinder Nova rewards surviving Hunters.
      b.chain = 0;
      b.energy = encounter.energy;
      b.tired = 5.4;
      if (b.comboQueue) b.comboQueue.length = 0;
      setMove('pant', 4.2);
      notice('EXHAUSTED', 1.35, '#99fff2');
      return;
    }
    const maxChain = b.finalRush ? 2 : b.rage && b.energy > 34 ? 2 : 1;
    if (['wait', 'walk', 'down', 'pant', 'turn', 'retreat'].includes(name)) chooseMove();
    else if (name === 'roar' && b.novaQueued) chooseMove();
    else if (b.chain < maxChain && name !== 'roar') {
      b.chain++;
      chooseMove();
    } else {
      b.chain = 0;
      if (b.comboQueue) b.comboQueue.length = 0;
      const pause = b.finalRush ? 0.24 : b.rage ? 0.34 : b.aggressive ? 0.5 : 0.62;
      setMove('wait', pause / encounter.attackSpeed);
    }
  },
  onRoll(b, p) {
    b.rollHabit = p.rollF === b.rollDir ? min(4, (b.rollHabit || 0) + 1) : 1;
    b.rollDir = p.rollF;
    b.rollHabitDecay = 5;
  },

  timers(b, dt) {
    b.roarCD -= dt;
    if (b.rollHabit > 0) {
      b.rollHabitDecay = max(0, (b.rollHabitDecay ?? 0) - dt);
      if (b.rollHabitDecay <= 0) {
        b.rollHabit = max(0, b.rollHabit - 1);
        b.rollHabitDecay = b.rollHabit > 0 ? 2.2 : 0;
      }
    }
  },
  cooldowns(b, dt) {
    b.wingCD -= dt;
    b.novaCD = max(0, (b.novaCD ?? 0) - dt);
  },
});
export { fireSpan, diveLanding, diveRange, chargeDistance, chargeSkid };
