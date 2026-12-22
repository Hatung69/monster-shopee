import { seeded, withRandom } from '../core/math.ts';
import { aimAt, clearInput } from '../input/buffer.js';
import { press, release, syncSteering, chooseWheelSlot } from '../input/commands.js';
import { bossModel } from '../bosses/registry.js';
import { checkZones, zones } from '../combat/zones.js';
import { activeEncounter } from './state.js';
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
    // Version 1 saves used to store arena hazards on the monster.
    session.hazards = world.hazards ?? world.boss.hazards ?? [];
    delete session.boss.hazards;
    session.boss.stagger ??= 0;
    session.boss.staggerCooldown ??= 0;
    Object.assign(feedback, effects);
    session.player = session.party[0].hunter;
    const rig = session.rig;
    run(() => {
      bossModel().restore(rig);
      checkZones(activeEncounter().profile, zones(), session.boss.broken);
    });
    for (const bolt of session.bolts) bolt.hits = new Set(bolt.hits);
    frame = saved.frame;
  } else run(() => resetHunt(roster, encounterId));

  function input(id, event) {
    const member = session.party.find(({ hunter }) => hunter.id === id);
    if (!member || session.mode !== 'play') return;
    run(() =>
      withHunter(member, () => {
        if (event.kind === 'clear') clearInput();
        else if (event.kind === 'aim') aimAt(event.x, event.y);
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
      iaiCut,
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
      hazards: session.hazards,
      mode,
      time,
      elapsed,
      boss,
      stats,
      snare,
      partDebris,
      finishTime,
      aimY: session.rig.aimY,
      bolts: bolts.map(({ x, y, dir, kind, lv, life }) => ({ x, y, dir, kind, lv, life })),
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
        iaiCut: iaiCut && { ...iaiCut },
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
          .filter(({ type }) =>
            [
              'slash',
              'contact',
              'ring',
              'cross',
              'star',
              'greatImpact',
              'terrainImpact',
              'hammer',
              'bow',
              'mount',
              'chargeImpact',
              'longSword',
              'dualBlades',
              'chargeBlade',
            ].includes(type),
          )
          .slice(-18),
      },
    };
  }

  function checkpoint() {
    const { player, rig, bolts, ...world } = session;
    const rigData = run(() => bossModel().serialize(rig));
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
