import {tickItems} from '../hunter/field-items.js';
import { finish } from './finish.js';
import { stepTraining } from './training.js';
import { controls, feedback, session, withHunter } from './state.js';
import { max, min, mix, smooth } from '../core/math.ts';
import { updateWheel } from '../input/buffer.js';
import { hunterStep } from '../hunter/controller.js';
import { stepEruptions } from '../combat/weapons.js';
import { chooseTarget } from '../bosses/targeting.js';
import { bossStep } from '../bosses/actions.js';
import { rebuildRig } from '../bosses/registry.js';
import { animateHunter } from '../hunter/motion.js';
import { updateEffects, weatherStep } from '../effects/feedback.js';

// Return the animation delta for consumers such as the browser camera.
function tick(dt) {
  if (session.paused || session.mode === 'result' || session.mode === 'village') return 0;
  if (session.mode === 'title') {
    session.time += dt;
    return 0;
  }
  feedback.flash = max(0, feedback.flash - dt * 2.48);
  feedback.shake = max(0, feedback.shake - dt * 53);
  feedback.flare = max(0, feedback.flare - dt);
  feedback.punch = max(0, feedback.punch - dt * 0.16);
  // The screen cut fades during the counter's hitstop, alongside camera feedback.
  if (feedback.iaiCut && (feedback.iaiCut.life -= dt) <= 0) feedback.iaiCut = null;
  const party = session.party;
  if (session.mode === 'play' && !party) updateWheel(dt);
  if (feedback.hitstop > 0) {
    feedback.hitstop = max(0, feedback.hitstop - dt);
    if (!party) return 0;
  }
  let raw = dt;
  feedback.hitCut = max(0, feedback.hitCut - dt);
  weatherStep();
  if (!party && controls.wheelOpen) dt *= 0.085;
  if (feedback.focus.time > 0) {
    feedback.focus.time = max(0, feedback.focus.time - raw);
    if (!party) dt *= mix(1, feedback.focus.rate, smooth(feedback.focus.time * 6));
  }
  session.time += dt;
  if (session.mode === 'play') {
    session.elapsed += !party && controls.wheelOpen ? dt : raw;
    const limit = session.soloRun?.quest?.timeLimit;
    if (limit !== undefined && session.elapsed >= limit) {
      session.elapsed = limit;
      finish(false);
    } else if (party) {
      for (const member of party) {
        if (session.mode !== 'play') break;
        withHunter(member, () => hunterStep(dt));
      }
    } else {
      tickItems(session.player, dt, session.boss);
      if (session.mode === 'play') hunterStep(dt);
    }
    if (session.mode === 'play') {
      if (session.training) stepTraining(dt);
      else {
        const target = chooseTarget(party, session.boss);
        withHunter(target, () => bossStep(dt));
      }
      if (session.mode === 'play' && session.eruptions.length) stepEruptions(dt);
    }
  } else {
    session.finishTime -= raw;
    session.boss.t += dt;
    session.boss.blink -= dt;
    session.boss.y = min(0, session.boss.y + dt * 704);
    rebuildRig();
    if (!party) session.player.y = min(0, session.player.y + dt * 612);
    if (session.finishTime <= 0) session.mode = 'result';
  }
  if (party) {
    for (const member of party)
      withHunter(member, () => {
        if (session.mode !== 'play') {
          if (session.player.hp <= 0) hunterStep(dt);
          else session.player.y = min(0, session.player.y + dt * 612);
        }
        animateHunter(session.player, dt);
      });
  } else animateHunter(session.player, dt);
  updateEffects(dt);
  return dt;
}

export { tick };
