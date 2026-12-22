import { $, c, icon, layer } from '../core/canvas.js';
import { categoryGlyph, weaponBadge } from './armory-art.js';
import { armory } from '../content/armory.ts';
import { equipWeapon, equippedWeapon } from '../game/profile.ts';
import { solo } from '../game/solo.ts';
import { preparing, session, viewport } from '../game/state.js';
import { illustrate } from '../weapons/glow.js';

const { cards, categories } = armory;
let category = 0;
let preview = equippedWeapon(solo.profile);

function previewWeapon(arm) {
  preview = arm;
  viewport.previewWeapon = arm.slot;
  viewport.previewWeaponIds[arm.slot] = arm.id;
  $('armName').textContent = arm.name;
  $('primaryMove').textContent = arm.primary;
  $('secondaryMove').textContent = arm.secondary;
  $('artMove').textContent = arm.art;
  cards.forEach(({ id }) => {
    $(id).setAttribute('aria-pressed', String(id === arm.id));
  });
  const grid = $('weapons');
  if (grid.scrollHeight > grid.clientHeight) {
    const button = $(arm.id);
    grid.scrollTop = button.offsetTop - (grid.clientHeight - button.offsetHeight) / 2;
  }
}

function showEquipped() {
  const equipped = equippedWeapon(solo.profile);
  $('weaponName').textContent = equipped.name;
  cards.forEach(({ id }) => {
    $(id).setAttribute('aria-current', String(id === equipped.id));
  });
  const art = /** @type {HTMLCanvasElement} */ ($(equipped.id).firstElementChild);
  icon('equippedIcon', () => c.drawImage(art, 0, 0, 100, 100));
}

function equipPreview() {
  if (!preparing('armory')) return;
  const equipped = equipWeapon(solo.profile, preview.id);
  solo.persist();
  session.weapon = equipped.slot;
  session.ls = session.weapon === 1;
  showEquipped();
}

function filterWeapons(key) {
  category = key;
  const available = ownedCards();
  const equipped = equippedWeapon(solo.profile);
  categories.forEach((_, i) => $('category' + i).setAttribute('aria-pressed', String(i === key)));
  cards.forEach((card) => {
    $(card.id).hidden = !available.includes(card);
  });
  $('weapons').setAttribute('data-count', String(available.length));
  $('weapons').setAttribute('data-scroll', String(available.length > 6));
  previewWeapon(
    available.includes(preview) ? preview : available.includes(equipped) ? equipped : available[0],
  );
}

function ownedCards() {
  return categories[category].cards.filter(({ id }) => solo.profile.ownedWeapons.includes(id));
}

function rotateWeapon(delta) {
  const available = ownedCards();
  const current = available.indexOf(preview);
  previewWeapon(available[(current + delta + available.length) % available.length]);
}

function bindLoadout() {
  categories.forEach(({ name, type }, i) => {
    const button = document.createElement('button');
    button.id = 'category' + i;
    button.className = 'frame-tile';
    button.setAttribute('data-type', type);
    const canvas = layer(64, 64, () => categoryGlyph(type), 3);
    canvas.setAttribute('aria-hidden', 'true');
    button.append(canvas, name, document.createElement('i'));
    button.addEventListener('click', () => filterWeapons(i));
    $('filters').append(button);
  });
  cards.forEach((arm) => {
    const button = document.createElement('button');
    button.id = arm.id;
    button.className = 'game-frame pick';
    button.style.setProperty('--element', arm.color);
    button.setAttribute('aria-label', arm.name);
    const canvas = layer(100, 100, () => illustrate(arm.slot, arm), 4);
    canvas.setAttribute('aria-hidden', 'true');
    const badge = layer(52, 52, () => weaponBadge(arm.type, arm.color), 3);
    badge.className = 'weapon-badge';
    badge.setAttribute('aria-hidden', 'true');
    const banner = document.createElement('strong');
    banner.className = 'frame-ribbon';
    banner.textContent = arm.name;
    const art = document.createElement('span');
    art.textContent = arm.art;
    const gem = document.createElement('i');
    gem.className = 'frame-gem';
    const sash = document.createElement('b');
    sash.textContent = 'Equipped';
    const tip = document.createElement('small');
    tip.textContent = arm.tip;
    button.append(canvas, badge, banner, art, gem, sash, tip);
    button.addEventListener('click', (event) => {
      previewWeapon(arm);
      if (event?.detail) button.blur();
    });
    $('weapons').append(button);
  });
}

function showArmory() {
  preview = equippedWeapon(solo.profile);
  filterWeapons(0);
}

export { bindLoadout, showEquipped, equipPreview, rotateWeapon, showArmory };
