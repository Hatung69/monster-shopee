import { clamp } from '../core/math.ts';
import { MATCH_STEP } from '../game/match.js';

const stepMs = MATCH_STEP * 1000;
const bufferFrames = 3;
const maxCatchUpRate = 1.35;
const resyncFrames = 18;
const resumeMs = 200;

function createSnapshotPlayback() {
  let frame;
  let lastSample;

  function sample(first, latest, received, now) {
    const age = Math.max(0, now - received) / stepMs;
    const goal = clamp(latest - bufferFrames + age, first, latest);
    const elapsed = now - lastSample;

    if (frame === undefined || elapsed >= resumeMs || goal - frame >= resyncFrames) {
      frame = goal;
    } else {
      // Recover from a late snapshot over several paints instead of skipping ahead in one.
      const advance = (Math.max(0, elapsed) / stepMs) * maxCatchUpRate;
      frame = Math.max(first, frame, Math.min(goal, frame + advance));
    }
    lastSample = now;
    return frame;
  }

  return { sample };
}

export { createSnapshotPlayback };
