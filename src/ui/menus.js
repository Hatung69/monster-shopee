import { feedback, session } from '../game/state.js';
import { $ } from '../core/canvas.js';
import { ARMS } from '../content/weapons.ts';
import { icons } from './icons.js';
import { clearInput } from '../input/buffer.js';
import { panels } from './panels.js';
import { pageIndex, pages, selectPage } from './guide.js';
import { start } from '../game/encounter.js';
import { syncWheel } from './wheel.js';
import { clearOnlineInput, leaveOnline, onlineHunt, onlineRoom } from '../online/client.js';

function syncMenu() {
  session.ls = session.weapon === 1;
  $('weaponName').textContent = ARMS[session.weapon].name;
  for (const [i, arm] of ARMS.entries())
    $(arm.id).setAttribute('aria-current', String(session.weapon === i));
  icons();
}

function menu() {
  leaveOnline();
  feedback.storm = feedback.sunset = 0;
  session.mode = 'title';
  session.paused = false;
  feedback.heat = feedback.wind = 0;
  clearInput();
  syncWheel();
  syncMenu();
  panels();
}

function pause() {
  if (session.mode !== 'play' && session.mode !== 'title') return;
  session.paused = !session.paused;
  if (onlineHunt()) clearOnlineInput();
  else clearInput();
  syncWheel();
  if (session.paused) selectPage('basics');
  panels();
}

function rotateWeapon(delta) {
  session.weapon = (session.weapon + delta + ARMS.length) % ARMS.length;
  syncMenu();
}
function turnPage(delta) {
  selectPage(pages[(pageIndex + delta + pages.length) % pages.length]);
}
function bindMenus() {
  function bind(id, fn) {
    const el = $(id);
    el.addEventListener('click', () => {
      el.blur();
      fn();
    });
  }
  ARMS.forEach((arm, i) =>
    bind(arm.id, () => {
      session.weapon = i;
      syncMenu();
    }),
  );
  bind('prev', () => rotateWeapon(-1));
  bind('next', () => rotateWeapon(1));
  bind('start', startSolo);
  bind('again', startSolo);
  bind('menu', menu);
  for (const id of ['controls', 'closeGuide', 'resumeHunt']) bind(id, pause);
  bind('leave', menu);
  bind('prevPage', () => turnPage(-1));
  bind('nextPage', () => turnPage(1));
  for (const tab of $('guideTabs').querySelectorAll('[data-page]')) {
    tab.addEventListener('click', () => {
      /** @type {HTMLElement} */ (tab).blur();
      selectPage(tab.getAttribute('data-page'));
    });
  }
}

function startSolo() {
  if (!onlineRoom()) start();
}

function handleMenu(e, k) {
  if (k === 'tab' && session.mode !== 'result') return;
  if ((k === 'enter' || k === ' ') && document.activeElement?.tagName === 'BUTTON') return;
  if (e.repeat && (!session.paused || !['w', 's'].includes(k))) return;
  if (session.paused) {
    if (k === 'escape' || k === 'enter') pause();
    else if (k === 'backspace') menu();
    else if (k === 'a' || k === 'd') turnPage(k === 'a' ? -1 : 1);
    else if (k === 'w' || k === 's') $('manual').firstElementChild.scrollTop += k === 'w' ? -65 : 65;
    else return;
  } else if (session.mode === 'title') {
    if (k === 'enter') startSolo();
    else if (k === 'escape') pause();
    else if (k === 'a' || k === 'd') rotateWeapon(k === 'a' ? -1 : 1);
    else return;
  } else if (session.mode === 'result') {
    if (k === 'r' || k === 'enter') startSolo();
    else if (k === 'escape') menu();
    else return;
  } else return;
  e.preventDefault();
}

export { handleMenu, pause, bindMenus, syncMenu, menu };
