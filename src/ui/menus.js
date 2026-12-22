import { canLeaveTraining, toggleTraining } from '../game/training.js';
import { preparing, session, viewport } from '../game/state.js';
import { $ } from '../core/canvas.js';
import { bindLoadout, showEquipped, equipPreview, rotateWeapon } from './loadout.js';
import { backToBoard, openPage, tabs } from './navigation.js';
import { bindVillage, enterVillage, showSettings, showVillage, villageKey } from './village.js';
import { resize } from '../core/viewport.js';
import { icons } from './icons.js';
import { clearInput } from '../input/buffer.js';
import { panels } from './panels.js';
import { pageIndex, pages, selectPage } from './guide.js';
import { startPrepared, clearEncounter } from '../game/encounter.js';
import { unlocked } from '../game/quests.ts';
import { selectedQuest } from './quest-board.js';
import { prepareHunt, prepareQuest } from '../game/profile.ts';
import { solo } from '../game/solo.ts';
import { launchHunt } from './hunt-intro.js';
import { syncWheel } from './wheel.js';
import { leaveOnline, onlineRoom } from '../online/client.js';
import { resetQualityMonitor, syncQualityStatus } from '../game/loop.js';
import { loadGraphicsQuality, saveGraphicsQuality } from '../game/settings.ts';

function syncMenu() {
  showEquipped();
}

function menu() {
  if (viewport.huntIntro) return;
  clearEncounter();
  $('scene').setAttribute('aria-label', 'Monster Shopee');
  leaveOnline();
  syncWheel();
  openPage('home');
  syncMenu();
  panels();
  $('startGame').focus?.({ preventScroll: true });
}

function leaveHunt(returnStation = undefined) {
  if (onlineRoom()) return menu();
  if (!['play', 'result'].includes(session.mode) || viewport.huntIntro) return;
  if (session.paused) settingsDialog().close();
  enterVillage(() => {
    clearEncounter();
    syncWheel();
    syncMenu();
  }, returnStation);
}

function startGame() {
  if (preparing('home')) enterVillage();
}

function back() {
  if (backToBoard()) return;
  if (onlineRoom()) leaveOnline();
  if (session.mode === 'village') showVillage();
  else openPage('home');
}

const settingsDialog = () => /** @type {HTMLDialogElement} */ ($('vDialog'));

function openBook() {
  if (session.mode !== 'play') return pause();
  selectPage(pages[0]);
  panels(true);
}

function closeBook() {
  if (!session.paused) return;
  if (session.mode !== 'play') return pause();
  panels();
  showSettings();
}

function pause() {
  if (viewport.huntIntro || onlineRoom() || !['play', 'title', 'village'].includes(session.mode)) return;
  session.paused = !session.paused;
  clearInput();
  syncWheel();
  const bookOpen = session.paused && session.mode !== 'play';
  if (bookOpen) selectPage(pages[0]);
  panels(bookOpen);
  if (session.mode === 'play') {
    if (session.paused) showSettings();
    else if (settingsDialog().open) settingsDialog().close();
  }
  if (!session.paused && session.mode === 'village') showSettings();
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
  bindLoadout();
  icons();
  bindVillage(openBook, menu, () => {
    if (session.mode === 'play' && session.paused) pause();
  });
  bind('startGame', startGame);
  bind('back', back);
  bind('change', () => openPage('armory', true));
  bind('equip', equipPreview);
  tabs.forEach((page, i) => {
    const tab = $(page + 'Tab');
    tab.addEventListener('click', () => openPage(page));
    tab.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const next = tabs[(i + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      openPage(next);
      $(next + 'Tab').focus();
    });
  });
  const controls = /** @type {HTMLDialogElement} */ ($('controlPanel'));
  for (const id of ['controls', 'vControls']) {
    $(id).addEventListener('click', () => {
      controls.showModal();
      $('controlBody').scrollTop = 0;
    });
  }
  const preferences = /** @type {HTMLDialogElement} */ ($('preferences'));
  $('settings').addEventListener('click', () => {
    syncQualityStatus();
    preferences.showModal();
  });
  const modes = /** @type {const} */ (['auto', 'full', 'reduced']);
  viewport.quality = loadGraphicsQuality();
  viewport.lowFX = viewport.quality === 'reduced';
  resetQualityMonitor();
  for (const mode of modes) {
    $(mode).setAttribute('aria-pressed', String(mode === viewport.quality));
    $(mode).addEventListener('click', () => {
      viewport.quality = mode;
      viewport.lowFX = mode === 'reduced';
      saveGraphicsQuality(mode);
      resetQualityMonitor();
      for (const id of modes) $(id).setAttribute('aria-pressed', String(id === mode));
      resize();
    });
  }
  bind('start', startSolo);
  bind('again', startSolo);
  bind('menu', leaveHunt);
  for (const id of ['closeGuide', 'resumeHunt']) bind(id, closeBook);
  for (const move of ['club', 'fire']) {
    bind('dummy-' + move, () => {
      toggleTraining(move);
      panels();
    });
  }
  bind('trainingLeave', () => {
    if (canLeaveTraining()) leaveHunt('training');
  });
  bind('leave', leaveHunt);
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
  if (onlineRoom() || viewport.huntIntro || session.paused) return;
  const board = preparing('board');
  if (!board && session.mode !== 'result') return;
  const selected = board ? selectedQuest(session.encounterId) : undefined;
  if (selected && !unlocked(selected, solo.profile.clears)) return;
  const questId = board ? selected?.id : session.soloRun?.questId;
  const plan = questId
    ? prepareQuest(solo.profile, questId)
    : prepareHunt(solo.profile, session.encounterId);
  if (board) launchHunt(() => startPrepared(plan));
  else startPrepared(plan);
}

function handleMenu(e, k) {
  if (e.repeat && (k === 'enter' || k === ' ')) {
    e.preventDefault();
    return;
  }
  if (['preferences', 'controlPanel', 'shopDialog'].some((id) => /** @type {HTMLDialogElement} */ ($(id))?.open))
    return;
  if (settingsDialog().open && !session.paused) return;
  if (k === 'tab' && session.mode !== 'result') return;
  if ((k === 'enter' || k === ' ') && document.activeElement?.tagName === 'BUTTON') return;
  if (e.repeat && (!session.paused || !['w', 's'].includes(k))) return;
  if (session.paused) {
    if (k === 'escape' || k === 'enter') {
      if (settingsDialog().open) pause();
      else closeBook();
    } else if (k === 'backspace' && session.mode === 'play') leaveHunt();
    else if (settingsDialog().open) return;
    else if (k === 'a' || k === 'd') turnPage(k === 'a' ? -1 : 1);
    else if (k === 'w' || k === 's') $('bookBody').scrollTop += k === 'w' ? -65 : 65;
    else return;
  } else if (preparing('village')) return villageKey(e, k);
  else if (session.mode === 'title' || session.mode === 'village') {
    const page = viewport.titlePage;
    if (k === 'escape') {
      if (page === 'home') pause();
      else back();
    } else if (k === 'enter' && (page === 'home' || page === 'board')) {
      if (page === 'home') startGame();
      else startSolo();
    } else if ((k === 'a' || k === 'd') && page === 'armory') {
      rotateWeapon(k === 'a' ? -1 : 1);
      if (document.activeElement?.tagName === 'BUTTON') $('equip').focus();
    } else return;
  } else if (session.mode === 'result') {
    if (k === 'r' || k === 'enter') startSolo();
    else if (k === 'escape') leaveHunt();
    else return;
  } else return;
  e.preventDefault();
}

export { handleMenu, leaveHunt, pause, bindMenus, syncMenu, menu };
