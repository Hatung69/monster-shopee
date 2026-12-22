import { showGear, showSmithy } from './gear.js';
import { showArmory, showEquipped } from './loadout.js';
import { session } from '../game/state.js';
import { equippedWeapon } from '../game/profile.ts';
import { $ } from '../core/canvas.js';
import { catalog } from '../content/catalog.ts';
import { solo } from '../game/solo.ts';
import { previewTransaction } from '../game/inventory.ts';
import { createItemSlot } from './components.js';

function text(tag, label) {
  const el = document.createElement(tag);
  el.textContent = label;
  return el;
}

export function showTrade(station, focusId = '') {
  const panel = $('vTrade');
  panel.hidden = !['smithy', 'pouch', 'gear'].includes(station);
  if (panel.hidden) return;
  panel.setAttribute('data-station', station);
  const scroll = focusId && !focusId.startsWith('loadSet-') ? panel.scrollTop : 0;
  const p = solo.profile;
  const balance = text('strong', p.gold.toLocaleString('en-US') + ' G');
  balance.setAttribute('aria-live', 'polite');
  panel.replaceChildren(balance);
  function row(title, detail) {
    const line = document.createElement('div');
    const info = document.createElement('div');
    info.append(text('strong', title), text('small', detail));
    line.append(info);
    panel.append(line);
    return line;
  }
  function button(line, action, id, label) {
    const request = { action, id };
    const el = document.createElement('button');
    el.id = action + '-' + id;
    el.className = 'game-button game-button--quaternary';
    el.textContent = label;
    el.disabled = !previewTransaction(p, request);
    el.addEventListener('click', () => {
      if (!solo.transact(request)) return;
      if (action === 'loadSet') {
        session.weapon = equippedWeapon(p).slot;
        session.ls = session.weapon === 1;
        showEquipped();
        showArmory();
      }
      showTrade(station, el.id);
    });
    line.append(el);
  }
  const view = { p, panel, balance, text, row, button };
  if (station === 'smithy') showSmithy(view);
  else if (station === 'gear') showGear(view);
  else {
    for (const item of catalog.items.all()) {
      const { id, name, trade, stack } = item;
      if (!stack) continue;
      const stored = p.box[id] ?? 0,
        packed = p.pouch[id] ?? 0;
      if (station === 'shop') {
        if (trade?.buy === undefined && (!stored || trade?.sell === undefined)) continue;
        const detail = 'Box   ' + stored + ' / ' + stack.storage;
        const line = row(name, detail);
        line.replaceChildren(
          createItemSlot({
            name,
            icon: item.icon,
            count: stored,
            rarity: item.rarity ?? 1,
            detail,
            tooltip: item.use ? `Cooldown ${item.use.cooldown}s` : 'Crafting material',
          }),
        );
        if (trade.buy !== undefined) button(line, 'buy', id, 'Buy   ' + trade.buy + ' G');
        if (trade.sell !== undefined) button(line, 'sell', id, 'Sell   ' + trade.sell + ' G');
      } else {
        const detail =
          'Box   ' +
          stored +
          (stack.pouch ? '     ·     Pouch   ' + packed + ' / ' + stack.pouch : '     ·     Material');
        const line = row(name, detail);
        line.replaceChildren(
          createItemSlot({
            name,
            icon: item.icon,
            count: stack.pouch ? packed : stored,
            rarity: item.rarity ?? 1,
            detail,
            tooltip: item.use ? `Pouch max ${stack.pouch} · CD ${item.use.cooldown}s` : 'Crafting material',
          }),
        );
        if (stack.pouch) {
          button(line, 'store', id, 'Store');
          button(line, 'pack', id, 'Pack');
        }
      }
    }
  }
  panel.scrollTop = scroll;
  if (focusId.startsWith('loadSet-')) $('vDismiss').focus();
  else if (focusId) $(focusId)?.focus?.({ preventScroll: true });
}
