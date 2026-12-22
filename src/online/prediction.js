import { getEncounter } from '../content/encounters.ts';
import { clamp, mix, withRandom } from '../core/math.ts';
import { MATCH_STEP } from '../game/match.js';
import { createMatchState, withMatchState } from '../game/state.js';
import { aimAt, clearInput, moveDir } from '../input/buffer.js';
import { press, release } from '../input/commands.js';
import { hunterStep } from '../hunter/controller.js';
import { bossModel } from '../bosses/registry.js';

const stepMs = MATCH_STEP * 1000;
const maxReplayMs = 22 * stepMs;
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
  let simulation;
  let commands = [];
  let lead = 32;
  let offset = { x: 0, y: 0, at: 0 };
  let displayed;

  function enqueue(command, seq, at) {
    if (command.kind !== 'clear' && command.kind !== 'aim' && !predictedKeys.has(command.key)) return;
    commands.push({ command, seq, at });
    if (commands.length > 128) {
      commands.shift();
      if (simulation) simulation.next = Math.max(0, simulation.next - 1);
    }
  }

  function startProjection(now) {
    const { view, hunter, at } = base;
    const state = createMatchState();
    const { input, ...authoritative } = hunter;
    const player = { ...authoritative, sharps: hunter.sharps.slice(), trace: [] };
    Object.assign(state.session, {
      mode: 'play',
      encounterId: getEncounter(view.encounterId).id,
      time: view.time,
      player,
      boss: structuredClone(view.boss),
      rig: bossModel(getEncounter(view.encounterId)).skeleton(view.boss, view.time, false, view.aimY),
      stats: { ...view.stats },
      snare: view.snare,
    });
    Object.assign(state.controls.keys, input?.keys);
    Object.assign(state.controls.pending, input?.pending);
    const firstPending = commands.findIndex((command) => now - command.at <= inputTimeoutMs);
    const start = Math.min(
      at - lead,
      Math.max(at - maxReplayMs, (commands[firstPending]?.at ?? at) - stepMs),
    );
    return {
      state,
      player,
      at: start,
      next: firstPending < 0 ? commands.length : firstPending,
      previous: player,
    };
  }

  function project(now) {
    const { view, hunter, at } = base;
    if (!canPredict(view, hunter) || now - at > 400) return hunter;
    // Rebase on a snapshot, then run only the new fixed steps between renders.
    const sim = (simulation ??= startProjection(now));
    const { player, state } = sim;
    const inputDirection = withMatchState(state, () =>
      withRandom(
        () => 0.5,
        () => {
          while (sim.at < now && state.session.mode === 'play') {
            sim.at += stepMs;
            while (sim.next < commands.length && commands[sim.next].at <= sim.at) {
              const { command } = commands[sim.next++];
              if (command.kind === 'clear') clearInput();
              else if (command.kind === 'aim') aimAt(command.x, command.y);
              else if (command.kind === 'down') press(command.key);
              else if (command.kind === 'up') release(command.key);
            }
            sim.previous = { x: player.x, y: player.y, action: player.action, at: player.at };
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
    const progress = clamp(1 + (now - sim.at) / stepMs);
    return {
      ...hunter,
      x: mix(sim.previous.x, x, progress),
      y: mix(sim.previous.y, y, progress),
      f,
      at: sim.previous.action === action ? mix(sim.previous.at, phase, progress) : phase,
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
      aimAngle: player.aimAngle,
      struck: player.struck,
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
    const { left, right } = getEncounter(base.view.encounterId);
    return { ...pose, x: clamp(x, left, right), y: Math.min(0, pose.y + offset.y * gain) };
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
    if (view.mode !== 'play' || hunter.hp <= 0) commands = [];
    base = { view, hunter, at };
    simulation = undefined;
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
