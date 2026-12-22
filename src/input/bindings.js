import { canLeaveTraining } from '../game/training.js';
import { handleMenu, menu, pause, leaveHunt } from '../ui/menus.js';
import { skipHuntIntro } from '../ui/hunt-intro.js';
import { skipVillageTransition, villageClick } from '../ui/village.js';
import { stopWalking, walking } from '../game/village.js';
import { controls, session, viewport } from '../game/state.js';
import { clearInput, closeWheel, holdWheel } from './buffer.js';
import { itemCommands, press, release } from './commands.js';
import { pointWheel, syncWheel } from '../ui/wheel.js';
import { canvas } from '../core/canvas.js';
import { resize } from '../core/viewport.js';
import { syncPointer, trackPointer } from './pointer.js';
import { clearOnlineInput, onlineHunt, sendInput } from '../online/client.js';

const playKeys = new Set(['a', 'd', 's', 'w', ' ', 'shift', 't', 'q', 'e', 'tab', 'r', 'x', 'g', 'f']);
function keyOf(e) {
  const k = e.key.toLowerCase();
  return k === 'spacebar' || k === 'space' ? ' ' : k;
}
function down(k) {
  if (k === 'f' && canLeaveTraining()) return leaveHunt('training');
  if (k === 'r') syncPointer(true);
  if (!onlineHunt()) return press(k);
  if (session.player.hp <= 0) return;
  if (k === 'tab' || k === 'x') {
    holdWheel(k);
    return;
  }
  if (controls.wheelHeld) {
    if (!itemCommands.includes(k)) return;
    closeWheel();
  }
  controls.keys[k] = true;
  sendInput({ kind: 'down', key: k });
}
function up(k) {
  if (!onlineHunt()) return release(k);
  if (k === 'x' || k === 'tab') {
    if (controls.wheelHeld === k) {
      if (controls.wheelOpen === k && controls.wheelIndex >= 0)
        sendInput({ kind: 'wheel', key: k, slot: controls.wheelIndex });
      closeWheel();
    }
    return;
  }
  controls.keys[k] = false;
  if (!session.paused && session.mode === 'play') sendInput({ kind: 'up', key: k });
}

function clearFocusInput() {
  stopWalking();
  if (onlineHunt()) clearOnlineInput();
  else clearInput();
  syncWheel();
}

function bindInput() {
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey) return;
    const k = keyOf(e);
    if (viewport.villageTransition) {
      e.preventDefault();
      if (!e.repeat && ['enter', ' ', 'escape'].includes(k)) skipVillageTransition();
      return;
    }
    if (viewport.huntIntro) {
      e.preventDefault();
      if (!e.repeat && ['enter', ' ', 'escape'].includes(k)) skipHuntIntro();
      return;
    }
    if (k === 'backspace' && onlineHunt()) {
      e.preventDefault();
      if (!e.repeat) menu();
      return;
    }
    if (session.mode !== 'play' || session.paused) {
      handleMenu(e, k);
      return;
    }
    if (k === 'escape') {
      e.preventDefault();
      if (!e.repeat) {
        if (controls.wheelHeld) closeWheel();
        else pause();
        syncWheel();
      }
      return;
    }
    if (k === 'f3' || k === 'f4') {
      e.preventDefault();
      if (!e.repeat) {
        if (k === 'f3') viewport.debug.hitboxes = !viewport.debug.hitboxes;
        else viewport.debug.ai = !viewport.debug.ai;
      }
      return;
    }
    if (!playKeys.has(k)) return;
    e.preventDefault();
    if (!e.repeat) down(k);
    syncWheel();
  });
  addEventListener('keyup', (e) => {
    const k = keyOf(e);
    if (session.mode === 'village') {
      if (Object.hasOwn(walking, k)) walking[k] = false;
      return;
    }
    if (!playKeys.has(k)) return;
    up(k);
    syncWheel();
  });
  addEventListener('mousemove', (e) => {
    pointWheel(e);
    trackPointer(e);
  });
  addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousedown', (e) => {
    if (viewport.huntIntro || viewport.villageTransition) return;
    if (session.mode === 'village') return villageClick(e);
    if (e.button !== 0 && e.button !== 2) return;
    e.preventDefault();
    trackPointer(e, true);
    if (!controls.wheelHeld && !session.paused && session.mode === 'play')
      down(e.button === 2 ? 'secondary' : 'primary');
  });
  addEventListener('mouseup', (e) => {
    if (session.mode === 'village') return;
    if (e.button === 0 && controls.keys.primary) trackPointer(e, true);
    if (e.button === 0) up('primary');
    if (e.button === 2) up('secondary');
  });
  addEventListener('blur', clearFocusInput);
  addEventListener('resize', () => {
    closeWheel();
    syncWheel();
    resize();
  });

  document.addEventListener('visibilitychange', () => {
    viewport.last = 0;
    if (document.hidden) clearFocusInput();
  });
}

export { bindInput };
