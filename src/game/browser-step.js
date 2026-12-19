import { $ } from '../core/canvas.js';
import { cameraStep } from '../core/viewport.js';
import { panels } from '../ui/panels.js';
import { result } from '../ui/results.js';
import { syncWheel } from '../ui/wheel.js';
import { tick } from './simulation.js';
import { feedback, session, viewport } from './state.js';
import { updateWheel } from '../input/buffer.js';
import { applyOnlineView, onlineHunt } from '../online/client.js';

function tickBrowser(dt) {
  if (onlineHunt()) {
    applyOnlineView(dt);
    if (session.mode === 'play' && !session.paused) updateWheel(dt);
    syncWheel();
    if (session.player && session.mode !== 'result') cameraStep(dt);
    return;
  }
  const previous = session.mode;
  feedback.lowFX = viewport.lowFX;
  const advanced = tick(dt);
  syncWheel();
  if (advanced > 0) cameraStep(advanced);
  if (session.mode === 'result' && previous !== 'result') result();
  else if (session.mode === 'ending' && !$('hud').hidden) panels();
}

export { tickBrowser };
