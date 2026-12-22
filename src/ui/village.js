import { showTrade } from './trade.js';
import { isShopOpen, openShop } from './shop.js';
import { startTraining } from '../game/encounter.js';
import { $, canvas } from '../core/canvas.js';
import { preparing, viewport } from '../game/state.js';
import {
  arrive,
  currentView,
  stopWalking,
  walkToStation,
  village,
  walking,
  hovered,
  pointAtVillage,
} from '../game/village.js';
import { villageMap } from '../content/village.ts';
import { villageReady } from '../world/village/art.js';
import { warmRoadCache } from '../world/village/land.js';
import { pointerInVillage } from '../village/camera.ts';
import { stationHit } from '../village/model.ts';
import { clearInput } from '../input/buffer.js';
import { canAnimate, stopMenuMotion } from './menu-motion.js';
import { panels } from './panels.js';
import { openPage } from './navigation.js';

const dialog = () => /** @type {HTMLDialogElement} */ ($('vDialog'));
const preferences = () => /** @type {HTMLDialogElement} */ ($('preferences'));
let finishTransition;
let opener;
let onResume = () => {};

function onStreet() {
  return preparing('village') && !dialog().open && !preferences().open && !isShopOpen();
}

export function skipVillageTransition() {
  finishTransition?.();
}

function transition(switchScene) {
  stopMenuMotion();
  if (!canAnimate()) return switchScene();
  const cover = $('vCurtain');
  cover.hidden = false;
  viewport.villageTransition = true;
  let animation = cover.animate([{ opacity: 0 }, { opacity: 1 }], 160);
  let changed = false;
  function enter() {
    if (changed) return;
    changed = true;
    switchScene();
  }
  animation.onfinish = () => {
    enter();
    animation = cover.animate([{ opacity: 1 }, { opacity: 0 }], 220);
    animation.onfinish = finishTransition;
  };
  finishTransition = () => {
    finishTransition = undefined;
    animation.onfinish = null;
    animation.cancel();
    enter();
    cover.hidden = true;
    viewport.villageTransition = false;
    viewport.last = 0;
  };
}

export function showVillage(fresh = false, hint = false, returnStation = undefined) {
  stopMenuMotion();
  clearInput();
  warmRoadCache();
  arrive(fresh, returnStation);
  $('home').hidden = $('lobby').hidden = true;
  $('scene').setAttribute('aria-label', 'Hunter Village');
  $('vHint').hidden = !hint;
  if (fresh) opener = undefined;
  panels();
  refreshVillage();
  (opener ?? $('village')).focus?.({ preventScroll: true });
  opener = undefined;
}

export function enterVillage(cleanup = () => {}, returnStation = undefined) {
  if (viewport.villageTransition) return;
  const firstVisit = preparing('home');
  function enter() {
    cleanup();
    showVillage(true, firstVisit, returnStation);
  }
  const ready = villageReady();
  if (ready === true) return transition(enter);
  viewport.villageTransition = true;
  $('home').inert = true;
  ready.then((ok) => {
    $('home').inert = false;
    viewport.villageTransition = false;
    $('vError').hidden = ok;
    if (ok) transition(enter);
    else $('startGame').focus();
  });
}

function showDialog(station = null) {
  if (preparing('village')) stopWalking();
  $('vHeading').textContent = station?.name ?? 'Settings';
  $('vOptions').hidden = $('vResume').hidden = !!station;
  $('vDescription').hidden = $('vClose').hidden = !station;
  $('vDescription').textContent = station?.description ?? '';
  showTrade(station?.id);
  dialog().showModal();
}

let previousStation, lastHover;
export function refreshVillage() {
  const { nearby, destination, x, autoWalk } = village;
  const prompt = $('vInteract');
  if (lastHover !== hovered) {
    lastHover = hovered;
    canvas.setAttribute('data-station', hovered?.id ?? '');
  }
  if (nearby !== previousStation) {
    previousStation = nearby;
    prompt.hidden = !nearby;
    if (nearby) {
      prompt.setAttribute('aria-label', nearby.action + ' · ' + nearby.name);
      $('vAction').textContent = nearby.action;
    }
  }
  if (nearby) {
    const { left, span } = currentView();
    const [signX, signY] = nearby.sign;
    const peak = signY - villageMap.signPeak * nearby.scale;
    prompt.style.left = ((100 * (signX - left)) / span).toFixed(3) + '%';
    prompt.style.top = ((100 * (peak - 7)) / villageMap.height).toFixed(3) + '%';
  }

  const direction = $('vDirection');
  direction.hidden = !destination;
  if (destination) {
    const dx = destination.x - x;
    const prefix = autoWalk ? 'Heading to' : dx < 0 ? 'A ←' : 'D →';
    const text = prefix + '  ' + destination.name;
    if (direction.textContent !== text) direction.textContent = text;
  }
  if (!$('vHint').hidden && (destination || village.time > 8 || Math.abs(x - villageMap.spawn) > 110))
    $('vHint').hidden = true;
}

function service(page, source) {
  if (!onStreet()) return;
  opener = source;
  village.destination = undefined;
  village.autoWalk = false;
  openPage(page);
}

function interact(source = $('village')) {
  if (!onStreet() || !village.nearby) return;
  const station = village.nearby;
  village.destination = undefined;
  village.autoWalk = false;
  if (station.id === 'board') service('board', source);
  else if (station.id === 'camp') service('armory', source);
  else if (station.id === 'shop') {
    stopWalking();
    openShop(onResume);
  } else if (station.id === 'training') {
    stopWalking();
    transition(startTraining);
  } else showDialog(station);
}

export function villageKey(e, k) {
  if (!onStreet()) return;
  if (Object.hasOwn(walking, k)) {
    if (!e.repeat) {
      walking[k] = true;
      if (k === 'a' || k === 'd') village.autoWalk = false;
    }
  } else if (k === 'f') interact();
  else if (k === 'escape') showDialog();
  else return;
  e.preventDefault();
}

export function villageClick(e) {
  if (!onStreet() || e.button !== 0) return;
  const p = pointerInVillage(currentView(), canvas.getBoundingClientRect(), e.clientX, e.clientY);
  const station = stationHit(p.x, p.y);
  if (station && station === village.nearby) interact();
  else walkToStation(station);
}

export function bindVillage(openBook, exit, resume) {
  onResume = resume;
  canvas.addEventListener('mousemove', (event) => {
    if (!onStreet()) return;
    const rect = canvas.getBoundingClientRect();
    pointAtVillage({
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    });
  });
  canvas.addEventListener('mouseleave', () => pointAtVillage(null));
  $('gearBox').addEventListener('click', () => {
    if (preparing('armory'))
      showDialog({
        id: 'gear',
        name: 'Armor & Loadouts',
        description: 'Equip armor or recall a saved weapon and armor set.',
      });
  });
  $('itemBox').addEventListener('click', () => {
    if (preparing('armory'))
      showDialog({
        id: 'pouch',
        name: 'Item Box & Pouch',
        description: 'Free supplies are used first. Only packed extras are spent.',
      });
  });
  $('vBoard').addEventListener('click', () => service('board', $('vBoard')));
  $('vArmory').addEventListener('click', () => service('armory', $('vArmory')));
  $('vInteract').addEventListener('click', () => interact($('vInteract')));
  $('vMenu').addEventListener('click', () => showDialog());
  function dismiss() {
    dialog().close();
    resume();
  }
  for (const id of ['vResume', 'vClose', 'vDismiss']) $(id).addEventListener('click', dismiss);
  dialog().addEventListener('cancel', (event) => {
    event.preventDefault();
    dismiss();
  });
  $('vSettings').addEventListener('click', () => preferences().showModal());
  $('vBook').addEventListener('click', () => {
    dialog().close();
    openBook();
  });
  $('vExit').addEventListener('click', () => {
    dialog().close();
    transition(exit);
  });
}

export function showSettings() {
  showDialog();
}
