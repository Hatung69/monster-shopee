import { max, min, mix } from '../core/math.ts';
import { session, viewport } from './state.js';
import { resize } from '../core/viewport.js';
import { tickBrowser } from './browser-step.js';
import { c, main, setTarget } from '../core/canvas.js';
import { titleScene } from '../scenes/title.js';
import { battle } from '../scenes/battle.js';
import { onlineHunt } from '../online/client.js';

let frameLoad = 16,
  samples = 0;
function updateQuality(ms) {
  if (ms < 1 || document.hidden) return;
  frameLoad = mix(frameLoad, min(ms, 110), 0.085);
  if (++samples < (viewport.lowFX ? 240 : 36)) return;
  let change = viewport.lowFX ? frameLoad < 18.4 : frameLoad > 38;
  if (change) {
    viewport.lowFX = !viewport.lowFX;
    samples = 0;
    resize();
  }
}
// A few embedded browsers throttle animation callbacks on visible canvas pages.
// A single pending timer advances the clock there. Only one frame source wins.
let rescue = 0,
  rafId = 0,
  lateFrames = 0;
function schedule() {
  rafId = requestAnimationFrame(frame);
  if (!session.paused && !document.hidden && session.mode !== 'result') {
    rescue = setTimeout(
      () => {
        cancelAnimationFrame(rafId);
        lateFrames = 12;
        if (document.hidden) {
          rafId = requestAnimationFrame(frame);
          return;
        }
        frame(performance.now(), true);
      },
      lateFrames > 0 ? max(10, 33 - (performance.now() - viewport.last)) : 82,
    );
  }
}
function frame(now, fromTimer = false) {
  clearTimeout(rescue);
  if (!fromTimer) {
    lateFrames = max(0, lateFrames - 1);
    now = performance.now();
  }

  let ms = viewport.last ? now - viewport.last : 16;
  viewport.last = now;
  let dt = ms * 0.001;
  dt = Math.min(dt, 0.05);
  if (!viewport.dirty && (!onlineHunt() || session.mode === 'result') && (session.paused || session.mode === 'result')) {
    requestAnimationFrame(frame);
    return;
  }
  if (!session.paused && session.mode !== 'result') updateQuality(ms);
  viewport.dirty = false;
  // The online view samples its own clock. Replaying it within a slow paint cannot catch up.
  let steps = !onlineHunt() && ms > 50 && ms < 240 ? Math.ceil(ms / 39) : 1;
  for (let i = 0; i < steps; i++) tickBrowser(steps === 1 ? dt : (ms * 0.001) / steps);
  setTarget(main);
  c.setTransform(viewport.dpr * viewport.unit, 0, 0, viewport.dpr * viewport.unit, 0, 0);
  c.lineJoin = 'round';
  if (session.mode === 'title') titleScene();
  else battle();
  schedule();
}

export { frame };
