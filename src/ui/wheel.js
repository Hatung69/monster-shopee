import { items, quickItems, quickItem } from '../content/items/index.ts';
import { itemIconSvg } from './item-icons.js';
import { controls, session } from '../game/state.js';
import { $ } from '../core/canvas.js';
import { ARMS } from '../content/weapons.ts';
import { weaponCard } from '../content/armory.ts';
import { edge } from '../combat/status.js';
import { wheelCommands, selectWheelSlot } from '../input/commands.js';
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
      label = weaponCard(p, i).name;
      info = (p.weapon === i ? 'Equipped · ' : '') + Math.ceil(p.sharps[i]) + '%';
    } else {
      if(i>=quickItems.length){
 const id=wheelCommands()[i];
 label=items.get(id).name;
 info=p.itemCooldowns[id]>0?Math.ceil(p.itemCooldowns[id])+'s':p.items[id]+' left';
 }else{
 label = quickItem(i, p.weapon === 4).name;
      info = [
        p.potCD > 0 ? Math.ceil(p.potCD) + 's' : p.potions + ' left',
        p.podCD > 0 ? Math.ceil(p.podCD) + 's' : p.pods + ' left',
        session.snare ? 'Deployed' : p.traps + ' left',
        Math.ceil(edge(p)) + '%',
      ][i];
      }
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
        const art = /** @type {HTMLCanvasElement} */ (
          $(weaponCard(session.player, i).id).firstElementChild
        );
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.drawImage(art, 0, 0, cv.width, cv.height);
        el.classList.toggle('current', i === session.player.weapon);
      });
  } else {
    const root = $('itemSlots'),
      commands = wheelCommands();
    root.querySelectorAll('.field-slot').forEach((node) => node.remove());
    root.setAttribute('data-density', commands.length >= 10 ? 'dense' : commands.length >= 7 ? 'compact' : 'normal');
    for (const id of commands.slice(quickItems.length)) {
      const item = items.get(id),
        slot = document.createElement('div'),
        icon = document.createElement('i');
      slot.className = 'slot field-slot';
      icon.className = 'field-icon ' + item.icon;
      icon.innerHTML = itemIconSvg(item.icon, 48);
      slot.append(icon, document.createElement('span'));
      root.append(slot);
    }
    const radius = commands.length >= 10 ? 39 : commands.length >= 7 ? 36.5 : 34;
    root.querySelectorAll('.slot').forEach((el, i) => {
      const theta = (TAU * i) / commands.length;
      const slot = /** @type {HTMLElement} */ (el);
      slot.style.left = 50 + radius * Math.sin(theta) + '%';
      slot.style.top = 50 - radius * Math.cos(theta) + '%';
      if (i >= quickItems.length) {
        const id = commands[i];
        el.querySelector('span').textContent = items.get(id).name + ' ×' + session.player.items[id];
        return;
      }
      el.querySelector('span').textContent = [
        'Potion ×' + session.player.potions,
        'Flash ×' + session.player.pods,
        'Trap ×' + session.player.traps,
        quickItem(i, session.player.weapon === 4).name,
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
    n = controls.wheelOpen === 'x' ? ARMS.length : wheelCommands().length;
  const i = Math.hypot(dx, dy) < r.r * 0.36 ? -1 : (Math.round((Math.atan2(dx, -dy) * n) / TAU) + n) % n;
  if (i === controls.wheelIndex) return;
  selectWheelSlot(i);
  showChoice(i);
}

export { pointWheel, syncWheel };
