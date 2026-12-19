import { session } from '../game/state.js';
import { $ } from '../core/canvas.js';

function panels() {
  const title = session.mode === 'title',
    live = session.mode === 'play';
  $('title').hidden = $('place').hidden = $('help').hidden = !title || session.paused;
  $('hud').hidden = !live || session.paused;
  $('manual').hidden = !session.paused;
  $('result').hidden = session.mode !== 'result';
  $('edges').hidden = session.paused || (!live && !title);
  $('guideTop').textContent = live ? session.party ? 'Hunt continues online' : 'Hunt paused' : 'Hunter’s field guide';
  $('resume').textContent = live ? 'Resume hunt' : 'Return';
  $('leave').hidden = !live;
  if (document.activeElement) /** @type {HTMLElement} */ (document.activeElement).blur();
}

export { panels };
