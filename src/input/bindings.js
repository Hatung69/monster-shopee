import { handleMenu, pause } from '../ui/menus.js';
import { controls, session, viewport } from '../game/state.js';
import { clearInput, closeWheel, holdWheel } from './buffer.js';
import { itemCommands, press, release } from './commands.js';
import { pointWheel, syncWheel } from '../ui/wheel.js';
import { canvas } from '../core/canvas.js';
import { resize } from '../core/viewport.js';
import { clearOnlineInput, onlineHunt, sendInput } from '../online/client.js';

const playKeys = new Set(['a', 'd', 's', 'w', ' ', 'shift', 't', 'q', 'e', 'tab', 'r', 'x', 'g', 'f']);
function keyOf(e) {
  const k = e.key.toLowerCase();
  return k === 'spacebar' || k === 'space' ? ' ' : k;
}
function down(k) {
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
  if (k === 'a' || k === 'd') controls.keys.lastDir = k === 'a' ? -1 : 1;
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
function bindInput() {
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey) return;
    const k = keyOf(e);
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
    if (!playKeys.has(k)) return;
    e.preventDefault();
    if (!e.repeat) down(k);
    syncWheel();
  });
  addEventListener('keyup', (e) => {
    const k = keyOf(e);
    if (!playKeys.has(k)) return;
    up(k);
    syncWheel();
  });
  addEventListener('mousemove', pointWheel);
  addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0 && e.button !== 2) return;
    e.preventDefault();
    if (!controls.wheelHeld && !session.paused && session.mode === 'play')
      down(e.button === 2 ? 'secondary' : 'primary');
  });
  addEventListener('mouseup', (e) => {
    if (e.button === 0) up('primary');
    if (e.button === 2) up('secondary');
  });
  addEventListener('blur', () => {
    if (onlineHunt()) clearOnlineInput();
    else clearInput();
    syncWheel();
    if (session.mode === 'play' && !session.paused) pause();
  });
  addEventListener('resize', () => {
    closeWheel();
    syncWheel();
    resize();
  });

  addEventListener('visibilitychange', () => {
    viewport.last = 0;
    if (document.hidden && session.mode === 'play' && !session.paused) pause();
  });
}

export { bindInput };
