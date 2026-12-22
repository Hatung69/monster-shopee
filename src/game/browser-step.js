import { $ } from '../core/canvas.js';
import { cameraStep } from '../core/viewport.js';
import { panels } from '../ui/panels.js';
import { result } from '../ui/results.js';
import { syncWheel } from '../ui/wheel.js';
import { tick } from './simulation.js';
import { solo } from './solo.ts';
import { feedback, session, viewport } from './state.js';
import { updateWheel } from '../input/buffer.js';
import { syncPointer } from '../input/pointer.js';
import { applyOnlineView, onlineHunt } from '../online/client.js';
import { stepVillage } from './village.js';
import { refreshVillage } from '../ui/village.js';

function tickBrowser(dt) {
  syncPointer();
  if (onlineHunt()) {
    applyOnlineView(dt);
    if (session.mode === 'play' && !session.paused) updateWheel(dt);
    syncWheel();
    if (session.player && session.mode !== 'result') cameraStep(dt);
    syncPointer();
    return;
  }
  if (session.mode === 'village') {
    if (session.paused) return;
    session.time += dt;
    if (viewport.titlePage === 'village') {
      stepVillage(dt);
      refreshVillage();
    }
    return;
  }
  // Frame the arena behind the opening shutters without spending hunt time.
  if (viewport.huntIntro && session.mode === 'play') {
    cameraStep(0);
    return;
  }
  const previous = session.mode;
  const advanced = tick(dt);
  syncWheel();
  if (advanced > 0) cameraStep(advanced);
  syncPointer();
  if (session.mode === 'result' && previous !== 'result') {
    const report = solo.lastResult?.run === session.soloRun ? solo.lastResult : undefined;
    result(report ?? undefined);
  } else if (session.mode === 'ending' && !$('hud').hidden) panels();
}

export { tickBrowser };
