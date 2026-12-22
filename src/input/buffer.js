import { controls, session } from '../game/state.js';

function closeWheel() {
  controls.wheelHeld = controls.wheelOpen = '';
  controls.wheelDelay = 0;
  controls.wheelIndex = -1;
}
function holdWheel(k) {
  if (k === 'x' && !session.training) return;
  if (k === controls.wheelHeld) return;
  closeWheel();
  controls.wheelHeld = k;
  controls.wheelDelay = 0.115;
}
function updateWheel(dt) {
  if (!controls.wheelHeld || controls.wheelOpen) return;
  controls.wheelDelay -= dt;
  if (controls.wheelDelay <= 0) controls.wheelOpen = controls.wheelHeld;
}
function clearInput() {
  closeWheel();
  controls.pointer = null;
  controls.keys = {};
  controls.pending = {};
}

function aimAt(x, y) {
  if (!controls.wheelHeld && Number.isFinite(x) && Number.isFinite(y)) controls.keys.aimPoint = { x, y };
}

// A short tap during hitstop still steers this attack. The newest held direction wins.
const primaryMoves = new Set([
  'charge',
  'draw',
  'slash',
  'pound',
  'golf',
  'cbCombo',
  'twin',
  'plunge',
  'loose',
]);
function moveDir() {
  return controls.keys.a && controls.keys.d
    ? controls.keys.lastDir
    : controls.keys.a
      ? -1
      : controls.keys.d
        ? 1
        : 0;
}

export { aimAt, closeWheel, clearInput, holdWheel, updateWheel, moveDir, primaryMoves };
