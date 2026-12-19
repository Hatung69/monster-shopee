import { defaultEncounterId, getEncounter } from '../content/encounters.ts';

function createControls() {
  return { keys: {}, pending: {}, wheelOpen: '', wheelHeld: '', wheelDelay: 0, wheelIndex: -1 };
}

function createMatchState() {
  return {
    session: {
      mode: 'title',
      time: 0,
      elapsed: 0,
      ls: false,
      paused: false,
      player: undefined,
      boss: undefined,
      rig: undefined,
      stats: undefined,
      finishTime: undefined,
      weapon: 0,
      encounterId: defaultEncounterId,
      partDebris: [],
      bolts: [],
      snare: null,
      party: null,
    },
    feedback: {
      shake: 0,
      hitstop: 0,
      flash: 0,
      flare: 0,
      impact: undefined,
      wave: undefined,
      punch: 0,
      lowFX: false,
      heat: 0,
      wind: 0,
      windX: 0,
      fx: [],
      scars: [],
      numbers: [],
      notices: [],
      focus: { time: 0, rate: 1 },
      hint: '',
      hintTime: 0,
      storm: 0,
      sunset: 0,
      hitCut: 0,
    },
    controls: createControls(),
  };
}

function withHunter(member, run) {
  if (!member) return run();
  const previous = session.player;
  const previousControls = controls;
  session.player = member.hunter;
  controls = member.controls;
  try {
    return run();
  } finally {
    session.player = previous;
    controls = previousControls;
  }
}

function hunterMember(id = session.player.id) {
  return session.party?.find((member) => member.hunter.id === id);
}

function activeEncounter() {
  return getEncounter(session.encounterId);
}

let { session, feedback, controls } = createMatchState();

// The existing systems use live bindings during each synchronous simulation call.
function withMatchState(state, run) {
  const previous = { session, feedback, controls };
  ({ session, feedback, controls } = state);
  try {
    return run();
  } finally {
    ({ session, feedback, controls } = previous);
  }
}

const viewport = {
  W: undefined,
  H: undefined,
  dpr: undefined,
  unit: undefined,
  BG: undefined,
  arena: undefined,
  cam: undefined,
  dirty: true,
  lowFX: false,
  last: 0,
  lastHUD: 0,
};

export {
  session,
  viewport,
  controls,
  feedback,
  createControls,
  createMatchState,
  withMatchState,
  withHunter,
  hunterMember,
  activeEncounter,
};
