import { controls, session } from '../game/state.js';
import { $ } from '../core/canvas.js';
import { ARMS } from '../content/weapons.ts';
import { edge } from '../combat/status.js';
import { itemCommands, selectWheelSlot } from '../input/commands.js';
import { TAU } from '../core/math.ts';

let shownWheel = '';
let wheelOrigin;

function showChoice(i) {
  const isWeapon = controls.wheelOpen === 'x',
    p = session.player;
  const list = $(isWeapon ? 'weaponSlots' : 'itemSlots').querySelectorAll('.slot');
  let label = isWeapon ? 'Weapons' : 'Items',
    info = 'Aim and release';
  if (i >= 0) {
    if (isWeapon) {
      label = ARMS[i].name;
      info = (p.weapon === i ? 'Equipped · ' : '') + Math.ceil(p.sharps[i]) + '%';
    } else {
      label = ['Mega Potion', 'Flash Pod', 'Vine trap', p.weapon === 4 ? 'Coat arrows' : 'Sharpen'][i];
      info = [
        p.potCD > 0 ? Math.ceil(p.potCD) + 's' : p.potions + ' left',
        p.podCD > 0 ? Math.ceil(p.podCD) + 's' : p.pods + ' left',
        session.snare ? 'Deployed' : p.traps + ' left',
        Math.ceil(edge(p)) + '%',
      ][i];
    }
  }
  $('wheelMode').textContent =
    i < 0 ? (isWeapon ? 'HOLD X' : 'HOLD TAB') : isWeapon ? 'RELEASE X' : 'RELEASE TAB';
  $('wheelName').textContent = label;
  $('wheelInfo').textContent = info;
  list.forEach((el, j) => el.classList.toggle('active', j === i));
}
function syncWheel() {
  const k = controls.wheelOpen;
  if (k === shownWheel) return;
  shownWheel = k;
  $('shade').hidden = !k;
  if (!k) {
    wheelOrigin = undefined;
    return;
  }
  const isWeapon = k === 'x';

  $('wheel').setAttribute('aria-label', isWeapon ? 'Weapon wheel' : 'Item wheel');
  $('weaponSlots').hidden = !isWeapon;
  $('itemSlots').hidden = isWeapon;
  if (isWeapon) {
    $('weaponSlots')
      .querySelectorAll('.slot')
      .forEach((el, i) => {
        let cv = /** @type {HTMLCanvasElement} */ (el.firstElementChild),
          ctx = cv.getContext('2d');
        ctx.clearRect(0, 0, 204, 204);
        ctx.drawImage(/** @type {HTMLCanvasElement} */ ($(ARMS[i].id).firstElementChild), 0, 0);
        el.classList.toggle('current', i === session.player.weapon);
      });
  } else {
    $('itemSlots')
      .querySelectorAll('.slot')
      .forEach((el, i) => {
        el.querySelector('span').textContent = [
          'Potion ×' + session.player.potions,
          'Flash ×' + session.player.pods,
          'Trap ×' + session.player.traps,
          session.player.weapon === 4 ? 'Coat arrows' : 'Sharpen',
        ][i];
      });
  }
  showChoice(controls.wheelIndex);
  const r = $('wheel').getBoundingClientRect();
  wheelOrigin = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
}
function pointWheel(e) {
  if (!controls.wheelOpen || !wheelOrigin) return;
  let r = wheelOrigin,
    dx = e.clientX - r.x,
    dy = e.clientY - r.y,
    n = controls.wheelOpen === 'x' ? ARMS.length : itemCommands.length;
  const i =
    Math.hypot(dx, dy) < r.r * 0.36 ? -1 : (Math.round((Math.atan2(dx, -dy) * n) / TAU) + n) % n;
  if (i === controls.wheelIndex) return;
  selectWheelSlot(i);
  showChoice(i);
}

export { pointWheel, syncWheel };
