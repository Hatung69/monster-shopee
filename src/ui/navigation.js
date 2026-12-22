import { $ } from '../core/canvas.js';
import { session, viewport } from '../game/state.js';
import { showEncounter } from './hunter-board.js';
import { showArmory } from './loadout.js';
import { changeMenu, stopMenuMotion, canAnimate } from './menu-motion.js';
import { panels } from './panels.js';
import { stopWalking } from '../game/village.js';

export const tabs = ['board', 'armory', 'coop'];
let fromBoard = false;
let boardScroll;

export function backToBoard() {
  if (!fromBoard || viewport.titlePage !== 'armory') return false;
  openPage('board');
  $('change').focus?.({ preventScroll: true });
  return true;
}

export function openPage(page, viaChange = false) {
  if (
    !['title', 'village'].includes(session.mode) ||
    session.paused ||
    viewport.huntIntro ||
    (viewport.villageTransition && page !== 'home')
  )
    return;
  if (page === viewport.titlePage || (page !== 'home' && !tabs.includes(page))) return;
  const previous = viewport.titlePage;
  const returning = fromBoard && previous === 'armory' && page === 'board';
  fromBoard = viaChange && previous === 'board' && page === 'armory';
  if (fromBoard) boardScroll = ['mapList', 'bossList'].map((id) => $(id).scrollTop);
  function show() {
    if (page === 'home') viewport.titleSince = session.time;
    viewport.titlePage = page;
    $('title').setAttribute('data-page', page);
    $('lobby').scrollTop = 0;
    $('home').hidden = page !== 'home';
    $('lobby').hidden = page === 'home';
    for (const id of tabs) {
      $(id).hidden = page !== id;
      $(id + 'Tab').setAttribute('aria-selected', String(page === id));
      $(id + 'Tab').tabIndex = page === id ? 0 : -1;
    }
    if (page === 'board') {
      showEncounter();
      if (returning) ['mapList', 'bossList'].forEach((id, i) => ($(id).scrollTop = boardScroll[i]));
    }
    if (page === 'armory') showArmory();
  }
  if (previous === 'village') {
    stopWalking();
    stopMenuMotion();
    show();
    panels();
    if (page !== 'home') {
      if (canAnimate())
        $('lobby').animate(
          [
            { opacity: 0, translate: '0 2%' },
            { opacity: 1, translate: '0 0' },
          ],
          180,
        );
      $(page).focus?.({ preventScroll: true });
    }
  } else changeMenu(previous, page, show);
}
