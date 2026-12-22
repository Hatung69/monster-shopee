import { seeded, withRandom } from '../core/math.ts';
import { aimAt, clearInput } from '../input/buffer.js';
import { press, release, selectWheelSlot } from '../input/commands.js';
import { resetHunt } from './hunt.js';
import { tick } from './simulation.js';
import { createMatchState, withMatchState } from './state.js';

const MATCH_STEP = 1 / 60;

/** @param {{ seed?: number, weapon?: number, encounterId?: string }} [options] */
function createMatch({ seed = 1, weapon = 0, encounterId } = {}) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError('Seed must be an unsigned 32-bit integer');
  let state;
  let random;
  const run = (fn) => withMatchState(state, () => withRandom(random, fn));

  function restart() {
    state = createMatchState();
    state.session.weapon = weapon;
    random = seeded(seed);
    run(() => resetHunt(null, encounterId));
  }

  function snapshot() {
    const { session, controls, feedback } = state;
    const { player, boss } = session;
    return {
      mode: session.mode,
      encounterId: session.encounterId,
      paused: session.paused,
      time: session.time,
      elapsed: session.elapsed,
      hitstop: feedback.hitstop,
      wheel: controls.wheelOpen,
      hunter: {
        x: player.x,
        y: player.y,
        facing: player.f,
        hp: player.hp,
        weapon: player.weapon,
        action: player.action,
      },
      boss: {
        x: boss.x,
        y: boss.y,
        facing: boss.f,
        hp: boss.hp,
        maxHp: boss.max,
        move: boss.move,
        broken: { ...boss.broken },
        partHp: { ...boss.partHP },
      },
      damage: { ...session.stats },
    };
  }

  restart();
  return {
    step: () => {
      run(() => tick(MATCH_STEP));
    },
    press: (command) => run(() => press(command)),
    aimAt: (x, y) =>
      run(() => {
        if (!state.session.paused) aimAt(x, y);
      }),
    release: (command) => run(() => release(command)),
    selectWheelSlot: (slot) => run(() => selectWheelSlot(slot)),
    setPaused(paused) {
      if (state.session.mode !== 'play' || state.session.paused === paused) return;
      state.session.paused = paused;
      run(clearInput);
    },
    restart,
    snapshot,
  };
}

export { createMatch, MATCH_STEP };
