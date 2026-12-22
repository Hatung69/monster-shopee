import { canvas } from '../core/canvas.js';
import { bowSight } from '../combat/bow.js';
import { battleTransform } from '../core/viewport.js';
import { controls, session, viewport } from '../game/state.js';
import { onlineHunt, sendInput } from '../online/client.js';
import { aimAt } from './buffer.js';

function active() {
  return (
    session.mode === 'play' &&
    !session.paused &&
    !controls.wheelHeld &&
    session.player?.weapon === 4 &&
    session.player.hp > 0
  );
}

function trackPointer({ clientX, clientY }, immediate = false) {
  if (!active() || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return;
  const pointer = (controls.pointer ??= {});
  pointer.x = clientX;
  pointer.y = clientY;
  if (immediate) syncPointer(true);
}

// Reproject stationary cursors as the camera moves. Send the exact release point
// before button events, coalescing intermediate motion into at most 25 updates/s.
function syncPointer(immediate = false) {
  const pointer = controls.pointer;
  const cursor = pointer && active() && bowSight(session.player) ? 'none' : '';
  if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
  if (!pointer || !active()) return;
  const rect = canvas.getBoundingClientRect();
  const { sx, sy, z } = battleTransform();
  if (!rect.width || !rect.height || !(z > 0)) return;
  const x = (((pointer.x - (rect.left ?? 0)) * viewport.W) / rect.width - sx) / z;
  const y = (((pointer.y - (rect.top ?? 0)) * viewport.H) / rect.height - sy) / z;
  aimAt(x, y);
  if (!onlineHunt()) return;
  const now = performance.now();
  if (!immediate && (now - pointer.sent < 40 || Math.hypot(x - pointer.lastX, y - pointer.lastY) < 1))
    return;
  sendInput({ kind: 'aim', x, y });
  Object.assign(pointer, { sent: now, lastX: x, lastY: y });
}

export { trackPointer, syncPointer };
