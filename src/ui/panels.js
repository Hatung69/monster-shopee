import { session, viewport } from '../game/state.js';
import { $ } from '../core/canvas.js';

function panels(bookOpen = false) {
  const street = session.mode === 'village' && viewport.titlePage === 'village',
    title = session.mode === 'title' || (session.mode === 'village' && !street),
    live = session.mode === 'play';
  $('village').hidden = !street || session.paused;
  $('resultExit').textContent = session.party ? 'Title screen' : 'Return to Village';
  $('title').hidden = !title || session.paused;
  $('title').setAttribute('data-backdrop', session.mode === 'village' ? 'village' : 'title');
  $('hud').hidden = !live || session.paused;
  $('manual').hidden = !bookOpen;
  $('vGuide').hidden = live;
  $('result').hidden = session.mode !== 'result';
  $('huntPaused').hidden = !live;
  const training = !!session.training;
  $('dummyMode').hidden = !training;
  for (const move of ['club', 'fire'])
    $('dummy-' + move).setAttribute('aria-pressed', String(!!session.training?.[move]));
  $('hook').hidden = $('trap').hidden = training;
  $('weaponKey').hidden = !training;
  $('gear').setAttribute('aria-label', training ? 'Weapon wheel (X)' : 'Equipped weapon');
  $('sensor').hidden = training;
  $('practiceStats').hidden = !training;
  $('leave').textContent = training ? 'Leave Training' : 'End Hunt';
  $('leave').hidden = !live;
  $('vExit').hidden = live;
  if (document.activeElement) /** @type {HTMLElement} */ (document.activeElement).blur();
}

export { panels };
