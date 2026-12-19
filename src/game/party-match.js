import { seeded, withRandom } from '../core/math.ts';
import { clearInput } from '../input/buffer.js';
import { press, release, syncSteering, chooseWheelSlot } from '../input/commands.js';
import { headTransform } from '../wyvern/skeleton.js';
import { resetHunt } from './hunt.js';
import { MATCH_STEP } from './match.js';
import { tick } from './simulation.js';
import { createMatchState, withHunter, withMatchState } from './state.js';

const PARTY_LIMIT = 4;
const CHECKPOINT_VERSION = 1;

function createPartyMatch(roster, seed, saved = null, encounterId) {
  if (
    !roster?.length ||
    roster.length > PARTY_LIMIT ||
    new Set(roster.map(({ id }) => id)).size !== roster.length
  )
    throw new RangeError('A party needs one to four distinct hunters');
  const state = createMatchState();
  const random = seeded(saved?.random ?? seed);
  const run = (fn) => withMatchState(state, () => withRandom(random, fn));
  const { session, feedback } = state;
  let frame = 0;
  if (saved) {
    if (saved.version !== CHECKPOINT_VERSION) throw new Error('Unsupported match checkpoint');
    const { world, effects } = structuredClone(saved);
    Object.assign(session, world);
    Object.assign(feedback, effects);
    session.player = session.party[0].hunter;
    const rig = session.rig;
    rig.headPoint = headTransform(rig.hx, rig.hy, rig.ang);
    for (const bolt of session.bolts) bolt.hits = new Set(bolt.hits);
    frame = saved.frame;
  } else run(() => resetHunt(roster, encounterId));

  function input(id, event) {
    const member = session.party.find(({ hunter }) => hunter.id === id);
    if (!member || session.mode !== 'play') return;
    run(() =>
      withHunter(member, () => {
        if (event.kind === 'clear') clearInput();
        else if (event.kind === 'steering') syncSteering(event.state);
        else if (event.kind === 'wheel') chooseWheelSlot(event.key, event.slot);
        else if (event.kind === 'up') release(event.key);
        else if (event.kind === 'down') press(event.key);
      }),
    );
  }

  function snapshot(includeInput = false) {
    const { mode, time, elapsed, boss, stats, snare, partDebris, finishTime, bolts } = session;
    const {
      shake,
      punch,
      impact,
      hitCut,
      flash,
      flare,
      heat,
      wind,
      storm,
      sunset,
      focus,
      wave,
      numbers,
      notices,
      hint,
      hintTime,
    } = feedback;
    return {
      frame,
      encounterId: session.encounterId,
      mode,
      time,
      elapsed,
      boss,
      stats,
      snare,
      partDebris,
      finishTime,
      aimY: session.rig.aimY,
      bolts: bolts.map(({ x, y, dir, kind, lv }) => ({ x, y, dir, kind, lv })),
      hunters: session.party.map(({ hunter, controls: input }) => {
        const { motion, trace, ...pose } = hunter;
        return {
          ...pose,
          aimUp: !!input.keys.w,
          aimDown: !!input.keys.s,
          ...(includeInput ? { input: { keys: { ...input.keys }, pending: { ...input.pending } } } : {}),
        };
      }),
      effects: {
        shake,
        punch,
        impact,
        hitCut,
        flash,
        flare,
        heat,
        wind,
        storm,
        sunset,
        focus,
        wave,
        numbers: numbers.slice(-12),
        notices,
        hint,
        hintTime,
        scars: feedback.scars.slice(-16),
        fx: feedback.fx
          .filter(({ type }) => ['slash', 'contact', 'ring', 'cross', 'star'].includes(type))
          .slice(-18),
      },
    };
  }

  function checkpoint() {
    const { player, rig, bolts, ...world } = session;
    const { headPoint, ...rigData } = rig;
    return structuredClone({
      version: CHECKPOINT_VERSION,
      frame,
      random: random.state(),
      effects: feedback,
      world: { ...world, rig: rigData, bolts: bolts.map((bolt) => ({ ...bolt, hits: [...bolt.hits] })) },
    });
  }

  return {
    input,
    checkpoint,
    snapshot,
    step() {
      if (session.mode === 'result') return;
      run(() => tick(MATCH_STEP));
      frame++;
    },
  };
}

export { createPartyMatch, PARTY_LIMIT };
