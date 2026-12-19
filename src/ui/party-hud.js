import { MAX_HP } from '../content/balance.ts';
import { ARMS } from '../content/weapons.ts';
import { $, c, end, grad, label, poly, rect, save, setTarget, UI_FONT } from '../core/canvas.js';
import { PARTY_COLORS } from '../core/colors.js';
import { gem, panelCanvas } from './primitives.js';

let lastRows = '';

function updatePartyHud(hunters, localId, online) {
  const peers = hunters.filter(({ id }) => id !== localId);
  const panel = $('partyHud');
  panel.hidden = !peers.length;
  const names = peers.map(({ id, hp, weapon }) => {
    const status = hp <= 0 ? 'Down' : online.includes(id) ? '' : 'Offline';
    return { id, hp, weapon, status, name: 'P' + (id + 1) };
  });
  const description = names
    .map(
      ({ name, hp, weapon, status }) =>
        `${name}, ${ARMS[weapon].name}, ${hp} of ${MAX_HP} HP${status ? ', ' + status : ''}`,
    )
    .join(' · ');
  if (description === lastRows) return;
  lastRows = description;
  if (!peers.length) return;
  panel.setAttribute('aria-label', 'Party health. ' + description);

  const previous = c;
  panelCanvas('partyHud', 380, 127);
  for (const [index, { id, hp, weapon, status, name }] of names.entries()) {
    save(0, index * 43);
    const color = PARTY_COLORS[id];
    poly(
      [0, 8, 11, 1, 360, 1, 376, 18, 361, 39, 12, 39, 0, 32],
      grad(0, 0, 380, 0, '#091e1ceb', '#091e1cdb', '#10201b94'),
    );
    gem(21, 20, 8.7, status === 'Down' ? '#a03b40' : '#133332', color);
    label(name, 21, 25, 12, '#fff5db', 'center', '700 ', UI_FONT, 2.5);
    c.drawImage(/** @type {HTMLCanvasElement} */ ($(ARMS[weapon].id).firstElementChild), 40, 2, 33, 33);
    label(ARMS[weapon].name, 76, 17, 16, '#fff5dc', 'left', '700 ', UI_FONT, 2.5);
    label(
      status || `${hp} / ${MAX_HP}`,
      342,
      17,
      15,
      hp < 40 ? '#ffaca5' : '#d9ebdb',
      'right',
      '700 ',
      UI_FONT,
      2.5,
    );
    poly([73, 23, 346, 23, 340, 34, 73, 34], '#080d13', '#698176', 1);
    save();
    c.beginPath();
    c.rect(75, 24, (268 * hp) / MAX_HP, 9);
    c.clip();
    poly([75, 24, 344, 24, 339, 33, 75, 33], grad(0, 24, 0, 33, color, hp < 40 ? '#f06a52' : '#38986c'));
    rect(76, 24, 267, 1, '#ffffff85');
    end();
    end();
  }
  setTarget(previous);
}

export { updatePartyHud };
