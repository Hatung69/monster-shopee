import { feedback, session, createControls } from './state.js';
import { focusShot } from '../effects/feedback.js';
import { clearInput } from '../input/buffer.js';
import { createHunter, createWyvern } from './actors.ts';
import { motionState } from '../hunter/motion.js';
import { skeleton } from '../wyvern/skeleton.js';

function resetHunt(roster = null) {
  clearInput();
  focusShot(0, 1);
  session.paused = false;
  session.mode = 'play';
  session.elapsed = 0;
  session.finishTime = 0;
  session.bolts = [];
  session.snare = null;
  session.partDebris = [];
  session.stats = { head: 0, wings: 0, tail: 0, body: 0 };
  Object.assign(feedback, {
    fx: [],
    scars: [],
    notices: [],
    numbers: [],
    shake: 0,
    hitstop: 0,
    flash: 0,
    flare: 0,
    wind: 0,
    heat: 0,
    punch: 0,
    storm: 0,
    sunset: 0,
    hitCut: 0,
    hintTime: 0,
    wave: null,
    impact: { x: 0, y: 0, power: 0, dir: 1 },
  });
  session.party = roster?.map(({ id, weapon }, i) => {
    const hunter = Object.assign(createHunter(weapon), { id, x: 596 - i * 72 });
    return { hunter: Object.assign(hunter, { motion: motionState(hunter) }), controls: createControls() };
  }) ?? null;
  session.player = session.party?.[0].hunter ?? createHunter(session.weapon);
  session.boss = createWyvern();
  session.player.motion = motionState(session.player);
  session.rig = skeleton(session.boss, session.time);
}

export { resetHunt };
