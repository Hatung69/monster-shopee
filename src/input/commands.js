import { controls, session } from '../game/state.js';
import { ARMS } from '../content/weapons.ts';
import { max } from '../core/math.ts';
import { tell } from '../effects/feedback.js';
import { equip } from '../hunter/actions.js';
import { closeWheel, holdWheel, moveDir, primaryMoves } from './buffer.js';
import { use } from '../hunter/equipment.js';

const itemCommands = ['q', 'e', 'g', 't'];

function press(k) {
  if (session.paused || session.mode !== 'play' || (session.party && session.player.hp <= 0)) return;
  if (k === 'tab' || k === 'x') {
    holdWheel(k);
    return;
  }
  if (controls.wheelHeld) {
    if (!itemCommands.includes(k)) return;
    closeWheel();
  }
  if (['q', 'e', 'r', 't', 'f', 'g'].includes(k)) {
    use(k);
    return;
  }
  if (k === 'primary' && !controls.keys.primary) controls.keys.aim = moveDir();
  if (k === 'a' || k === 'd') {
    controls.keys.lastDir = k === 'a' ? -1 : 1;
    if (controls.keys.primary || controls.pending.primary || primaryMoves.has(session.player.action))
      controls.keys.aim = controls.keys.lastDir;
  }
  controls.keys[k] = true;
  controls.pending[k] = 0.23;
}
function selectWheelSlot(i) {
  const slots = controls.wheelOpen === 'x' ? ARMS : itemCommands;
  if (controls.wheelOpen && Number.isInteger(i) && i >= -1 && i < slots.length) controls.wheelIndex = i;
}

function release(k) {
  controls.keys[k] = false;
  if (controls.wheelHeld !== k) return;
  const open = controls.wheelOpen;
  const i = controls.wheelIndex;
  closeWheel();
  if (open) chooseWheelSlot(open, i);
}

function syncSteering({ a, d, shift, lastDir }) {
  if (session.player.hp <= 0) return;
  Object.assign(controls.keys, { a, d, shift, lastDir });
  const direction = moveDir();
  if (
    direction &&
    (controls.keys.primary || controls.pending.primary || primaryMoves.has(session.player.action))
  )
    controls.keys.aim = direction;
}

function chooseWheelSlot(open, i) {
  if (!Number.isInteger(i) || i < 0 || session.paused || session.mode !== 'play') return;
  if (session.party && session.player.hp <= 0) return;
  if (open === 'tab') {
    if (itemCommands[i]) use(itemCommands[i]);
    return;
  }
  if (open !== 'x' || !ARMS[i]) return;
  const p = session.player;
  if (i === p.weapon) {
    p.queueTime = 0;
    return;
  }
  if (['hook', 'mount'].includes(p.action)) return tell('Dismount to change weapons');
  if (p.y !== 0 || !['rest', 'charge', 'draw'].includes(p.action)) {
    p.queue = i;
    p.queueTime = max(0.9, p.duration - p.at + 1.25);
    tell('Next  ·  ' + ARMS[i].name);
    return;
  }
  equip(p, i);
}

export { press, release, syncSteering, itemCommands, selectWheelSlot, chooseWheelSlot };
