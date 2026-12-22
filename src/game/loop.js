import { max, min, mix } from '../core/math.ts';
import { feedback, session, viewport } from './state.js';
import { resize } from '../core/viewport.js';
import { tickBrowser } from './browser-step.js';
import { $, c, main, setTarget } from '../core/canvas.js';
import { titleScene, villagePreviews } from '../scenes/title.js';
import { villageScene } from '../scenes/village.js';
import { battle } from '../scenes/battle.js';
import { onlineHunt } from '../online/client.js';

let frameLoad = 16,
  samples = 0,
  pendingResize = false;
let wasStreet = false;

function syncQualityStatus() {
  const status = $('effectsStatus');
  if (!status) return;
  const active = viewport.lowFX ? 'Reduced' : 'Full';
  status.textContent =
    viewport.quality === 'auto' ? `Auto active: ${active}` : `Active: ${active}`;
}

function resetQualityMonitor() {
  frameLoad = 16;
  samples = 0;
  pendingResize = false;
  syncQualityStatus();
}

function updateQuality(ms) {
  if (pendingResize && feedback.hitstop <= 0) {
    pendingResize = false;
    resize();
  }
  if (viewport.quality !== 'auto' || ms < 1 || document.hidden) return;
  frameLoad = mix(frameLoad, min(ms, 110), 0.085);
  if (++samples < (viewport.lowFX ? 240 : 30)) return;
  let change = viewport.lowFX ? frameLoad < 18.4 : frameLoad > 32;
  if (change) {
    viewport.lowFX = !viewport.lowFX;
    samples = 0;
    syncQualityStatus();
    if (feedback.hitstop > 0) pendingResize = true;
    else resize();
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
  if (
    !viewport.dirty &&
    (!onlineHunt() || session.mode === 'result') &&
    (session.paused || session.mode === 'result')
  ) {
    requestAnimationFrame(frame);
    return;
  }
  if (!session.paused && session.mode !== 'result') updateQuality(ms);
  viewport.dirty = false;
  // The online view samples its own clock. Replaying it within a slow paint cannot catch up.
  let steps = !onlineHunt() && ms > 50 && ms < 240 ? Math.ceil(ms / 39) : 1;
  for (let i = 0; i < steps; i++) tickBrowser(steps === 1 ? dt : (ms * 0.001) / steps);
  const inVillage = session.mode === 'village';
  if (inVillage !== wasStreet) {
    wasStreet = inVillage;
    resize();
  }
  setTarget(main);
  c.setTransform(viewport.dpr * viewport.unit, 0, 0, viewport.dpr * viewport.unit, 0, 0);
  c.lineJoin = 'round';
  c.imageSmoothingQuality = viewport.lowFX ? 'low' : 'high';
  if (inVillage) {
    villageScene();
    if (viewport.titlePage !== 'village') villagePreviews();
  } else if (session.mode === 'title') titleScene();
  else battle();
  schedule();
}

export { frame, resetQualityMonitor, syncQualityStatus, updateQuality };
