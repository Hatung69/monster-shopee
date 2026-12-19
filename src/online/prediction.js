import { LEFT, RIGHT } from '../content/balance.ts';
import { clamp, withRandom } from '../core/math.ts';
import { MATCH_STEP } from '../game/match.js';
import { createMatchState, withMatchState } from '../game/state.js';
import { clearInput, moveDir } from '../input/buffer.js';
import { press, release } from '../input/commands.js';
import { hunterStep } from '../hunter/controller.js';
import { skeleton } from '../wyvern/skeleton.js';

const stepMs = MATCH_STEP * 1000;
const maxSteps = 22;
const inputTimeoutMs = 525;
const predictedKeys = new Set([
  'a',
  'd',
  'w',
  's',
  ' ',
  'shift',
  'primary',
  'secondary',
  'r',
  'q',
  'g',
  't',
]);
const forcedActions = new Set(['hurt', 'stunned', 'hook', 'mount']);

function canPredict(view, hunter) {
  return view.mode === 'play' && hunter.hp > 0 && !forcedActions.has(hunter.action);
}

function createHunterPrediction() {
  let base;
  let commands = [];
  let lead = 32;
  let offset = { x: 0, y: 0, at: 0 };
  let displayed;

  function enqueue(command, seq, at) {
    if (command.kind !== 'clear' && !predictedKeys.has(command.key)) return;
    commands.push({ command, seq, at });
    if (commands.length > 128) commands.shift();
  }

  function project(now) {
    const { view, hunter, rig, at } = base;
    if (!canPredict(view, hunter) || now - at > 400) return hunter;
    const waiting = commands.filter(({ at }) => now - at <= inputTimeoutMs);
    const startOfInput = waiting.length ? now - waiting[0].at : 0;
    const steps = clamp(Math.ceil(Math.max(now - at + lead, startOfInput) / stepMs), 0, maxSteps);
    if (!steps) return hunter;

    // Reuse the Hunter rules in an isolated copy. Only pose and motion leave it.
    const state = createMatchState();
    const { input, ...authoritative } = hunter;
    const player = { ...authoritative, sharps: hunter.sharps.slice(), trace: [] };
    Object.assign(state.session, {
      mode: 'play',
      time: view.time,
      player,
      boss: structuredClone(view.boss),
      rig,
      stats: { ...view.stats },
      snare: view.snare,
    });
    Object.assign(state.controls.keys, input?.keys);
    Object.assign(state.controls.pending, input?.pending);
    let next = 0;
    const inputDirection = withMatchState(state, () =>
      withRandom(
        () => 0.5,
        () => {
          for (let i = 0; i < steps && state.session.mode === 'play'; i++) {
            const tickAt = now - (steps - 1 - i) * stepMs;
            while (next < waiting.length && waiting[next].at <= tickAt) {
              const { command } = waiting[next++];
              if (command.kind === 'clear') clearInput();
              else if (command.kind === 'down') press(command.key);
              else if (command.kind === 'up') release(command.key);
            }
            state.session.time += MATCH_STEP;
            hunterStep(MATCH_STEP);
          }
          return moveDir();
        },
      ),
    );
    const {
      x,
      y,
      f,
      at: phase,
      duration,
      action,
      level,
      charge,
      moving,
      sprinting,
      sheathed,
      demon,
      glint,
      heavy,
      rollF,
      run,
      vy,
      vx,
      trace,
    } = player;
    return {
      ...hunter,
      x,
      y,
      f,
      at: phase,
      duration,
      action,
      level,
      charge,
      moving,
      sprinting,
      sheathed,
      demon,
      glint,
      heavy,
      rollF,
      run,
      vy,
      vx,
      trace,
      inputDirection,
      aimUp: !!state.controls.keys.w,
      aimDown: !!state.controls.keys.s,
    };
  }

  function display(pose, now) {
    const gain = Math.exp(-(now - offset.at) / 72);
    const direction = pose.y === 0 && pose.moving ? pose.inputDirection : 0;
    let x = pose.x + offset.x * gain;
    if (direction && displayed?.direction === direction && pose.run * direction >= 0) {
      // Pay back small corrections while continuing in the held direction.
      const dt = clamp((now - displayed.at) / 1000, 0, 0.05);
      const forward = clamp((pose.x - displayed.rawX) * direction, 0, Math.abs(pose.run) * dt);
      const boundary = displayed.x + forward * direction * 0.35;
      x = direction > 0 ? Math.max(x, boundary) : Math.min(x, boundary);
    }
    return { ...pose, x: clamp(x, LEFT, RIGHT), y: Math.min(0, pose.y + offset.y * gain) };
  }

  function sample(now) {
    if (!base) return null;
    const pose = project(now);
    const shown = display(pose, now);
    const direction = pose.y === 0 && pose.moving ? pose.inputDirection : 0;
    displayed = { x: shown.x, rawX: pose.x, at: now, direction };
    return shown;
  }

  function receive(view, hunter, at, ack) {
    if (!hunter) return;
    const previous =
      base &&
      canPredict(base.view, base.hunter) &&
      canPredict(view, hunter) &&
      base.hunter.hp === hunter.hp &&
      at - base.at <= 400
        ? display(project(at), at)
        : null;
    if (ack !== undefined) {
      let confirmed = 0;
      while (confirmed < commands.length && commands[confirmed].seq <= ack) confirmed++;
      const latest = commands[confirmed - 1];
      if (latest) {
        lead = 0.75 * lead + 0.25 * clamp((at - latest.at - 35) * 0.5, 0, 165);
        commands.splice(0, confirmed);
      }
    }
    if (!canPredict(view, hunter)) commands = [];
    base = { view, hunter, rig: skeleton(view.boss, view.time, false, view.aimY), at };
    if (!previous) {
      offset = { x: 0, y: 0, at };
      displayed = undefined;
      return;
    }
    const corrected = project(at);
    const dx = previous.x - corrected.x;
    const dy = previous.y - corrected.y;
    if (Math.hypot(dx, dy) < 130) {
      offset = { x: dx, y: dy, at };
    } else {
      offset = { x: 0, y: 0, at };
      displayed = undefined;
    }
  }

  return { enqueue, receive, sample };
}

export { createHunterPrediction };
