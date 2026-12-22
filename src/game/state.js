import { trainingArea } from '../content/training.ts';
import { defaultEncounterId, getEncounter } from '../content/encounters.ts';
import { createDiagnostics } from './diagnostics.ts';

function createControls() {
  return {
    keys: {},
    pending: {},
    pointer: null,
    wheelOpen: '',
    wheelHeld: '',
    wheelDelay: 0,
    wheelIndex: -1,
  };
}

function createMatchState() {
  return {
    session: {
      mode: 'title',
      training: null,
      soloRun: null,
      faints: 0,
      captured: false,
      outcome: null,
      time: 0,
      elapsed: 0,
      ls: false,
      paused: false,
      player: undefined,
      boss: undefined,
      rig: undefined,
      stats: undefined,
      diagnostics: createDiagnostics(),
      finishTime: undefined,
      weapon: 0,
      encounterId: defaultEncounterId,
      partDebris: [],
      bolts: [],
      eruptions: [],
      hazards: [],
      snare: null,
      party: null,
    },
    feedback: {
      shake: 0,
      hitstop: 0,
      flash: 0,
      flare: 0,
      iaiCut: null,
      impact: { x: 0, y: 0, power: 0, dir: 1 },
      wave: undefined,
      punch: 0,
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
  return session.training ? trainingArea : getEncounter(session.encounterId);
}

let { session, feedback, controls } = createMatchState();

// Reuse the live bindings. Only the animation clock and display quality span scenes.
function resetMatchState(encounterId, weapon) {
  const fresh = createMatchState();
  Object.assign(session, fresh.session, { time: session.time, encounterId, weapon, ls: weapon === 1 });
  Object.assign(feedback, fresh.feedback);
  Object.assign(controls, fresh.controls);
}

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
  titlePage: 'home',
  previewWeapon: 0,
  previewWeaponIds: [],
  titleSince: 0,
  huntIntro: false,
  villageTransition: false,
  quality: 'auto',
  W: undefined,
  H: undefined,
  dpr: undefined,
  unit: undefined,
  arena: undefined,
  cam: undefined,
  dirty: true,
  lowFX: false,
  last: 0,
  lastHUD: 0,
  debug: { hitboxes: false, ai: false },
};

export function preparing(page) {
  return (
    (session.mode === 'title' || session.mode === 'village') &&
    viewport.titlePage === page &&
    !session.paused &&
    !viewport.huntIntro &&
    !viewport.villageTransition
  );
}

export {
  session,
  viewport,
  controls,
  feedback,
  createControls,
  createMatchState,
  resetMatchState,
  withMatchState,
  withHunter,
  hunterMember,
  activeEncounter,
};
