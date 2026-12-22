import { c, end, save } from '../core/canvas.js';

// Custom painters work in the same grip space as the original weapon.
// An icon painter works in the Armory tile's 100 x 100 coordinate system.
const painters = { model: new Map(), icon: new Map(), effect: new Map() };
export function registerWeaponPainter(kind, id, type, paint) {
  const table = painters[kind];
  if (!table || table.has(id) || id === type || typeof paint !== 'function')
    throw new RangeError('Invalid or duplicate weapon painter: ' + id);
  table.set(id, { type, paint });
}
export function validateAppearance(card) {
  for (const kind of Object.keys(painters)) {
    const id = card.appearance[kind];
    if (id !== card.type && painters[kind].get(id)?.type !== card.type)
      throw new RangeError(card.id + ': unknown ' + kind + ' ' + id);
  }
}

export function customIcon(card) {
  if (!card || card.appearance.icon === card.type) return false;
  save();
  painters.icon.get(card.appearance.icon).paint(card);
  end();
  return true;
}

export function paintWeapon(card, base, args) {
  const { model, effect, hue, scale, grip } = card.appearance;
  if (model === card.type && effect === card.type && !hue && scale === 1 && !grip[0] && !grip[1])
    return base(...args);
  save();
  c.scale(scale, scale);
  c.translate(-grip[0], -grip[1]);
  if (hue) c.filter = 'hue-rotate(' + hue + 'deg)';
  if (model === card.type) base(...args);
  else painters.model.get(model).paint(card, ...args);
  if (effect !== card.type) painters.effect.get(effect).paint(card, ...args);
  end();
}
