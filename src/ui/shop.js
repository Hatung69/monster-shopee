import { catalog } from '../content/catalog.ts';
import { $ } from '../core/canvas.js';
import { maxBuyQuantity, maxSellQuantity } from '../game/inventory.ts';
import { solo } from '../game/solo.ts';
import { itemIconSvg, uiIconSvg } from './item-icons.js';

const BUY_CATEGORIES = [
  { id: 'all', label: 'All', icon: 'all' },
  { id: 'healing', label: 'Healing', icon: 'healing' },
  { id: 'trap', label: 'Traps', icon: 'trap' },
  { id: 'buff', label: 'Buffs', icon: 'buff' },
  { id: 'utility', label: 'Utility', icon: 'utility' },
];

const SELL_CATEGORIES = [
  { id: 'all', label: 'All', icon: 'all' },
  { id: 'material', label: 'Materials', icon: 'material' },
  { id: 'healing', label: 'Healing', icon: 'healing' },
  { id: 'trap', label: 'Traps', icon: 'trap' },
  { id: 'buff', label: 'Buffs', icon: 'buff' },
  { id: 'utility', label: 'Utility', icon: 'utility' },
];

const CATEGORY_META = {
  healing: { label: 'Healing', icon: 'healing' },
  trap: { label: 'Traps', icon: 'trap' },
  buff: { label: 'Buffs', icon: 'buff' },
  utility: { label: 'Utility', icon: 'utility' },
  material: { label: 'Material', icon: 'material' },
};

const state = {
  tab: /** @type {'buy' | 'sell'} */ ('buy'),
  category: 'all',
  selectedId: '',
  quantity: 1,
  feedback: '',
};

let bound = false;
let onCloseCallback = null;

function dialog() {
  return /** @type {HTMLDialogElement | null} */ ($('shopDialog'));
}

function itemCategory(item) {
  if (item.shopCategory) return item.shopCategory;
  if (item.category === 'material') return 'material';
  if (item.category === 'trap') return 'trap';
  if (item.use?.effect?.type === 'heal') return 'healing';
  if (item.use?.effect?.type === 'buff') return 'buff';
  return 'utility';
}

function visibleItems(profile, tab = state.tab, category = state.category) {
  const list = [];
  for (const item of catalog.items.all()) {
    if (!item.stack || !item.trade) continue;
    const cat = itemCategory(item);
    if (tab === 'buy') {
      if (item.trade.buy === undefined) continue;
    } else {
      if (item.trade.sell === undefined) continue;
      if ((profile.box[item.id] ?? 0) <= 0) continue;
    }
    if (category !== 'all' && cat !== category) continue;
    list.push(item);
  }
  return list;
}

function pouchUsage(profile) {
  let filled = 0;
  let total = 0;
  for (const item of catalog.items.all()) {
    if (!item.use || !item.stack?.pouch) continue;
    total++;
    if ((profile.pouch[item.id] ?? 0) > 0) filled++;
  }
  return { filled, total };
}

function boxSellableCount(profile) {
  let types = 0;
  let totalQty = 0;
  for (const item of catalog.items.all()) {
    if (!item.stack || item.trade?.sell === undefined) continue;
    const n = profile.box[item.id] ?? 0;
    if (n > 0) {
      types++;
      totalQty += n;
    }
  }
  return { types, totalQty };
}

function maxQuantityFor(profile, item) {
  if (!item) return 0;
  return state.tab === 'buy' ? maxBuyQuantity(profile, item.id) : maxSellQuantity(profile, item.id);
}

function clampQuantity(profile, item) {
  const max = maxQuantityFor(profile, item);
  if (max <= 0) {
    state.quantity = 0;
    return 0;
  }
  state.quantity = Math.max(1, Math.min(state.quantity || 1, max));
  return max;
}

export function resetShopView() {
  state.tab = 'buy';
  state.category = 'all';
  state.selectedId = '';
  state.quantity = 1;
  state.feedback = '';
}

export function isShopOpen() {
  return !!dialog()?.open;
}

export function closeShop() {
  const el = dialog();
  if (el?.open) el.close();
  const cb = onCloseCallback;
  onCloseCallback = null;
  cb?.();
}

function triggerPop(id, cls) {
  const el = $(id);
  if (!el || !el.classList) return;
  el.classList.remove(cls);
  // Trigger reflow in real browser DOM so consecutive clicks replay cleanly.
  void el.offsetWidth;
  el.classList.add(cls);
}

function bindShopEvents() {
  if (bound) return;
  const el = dialog();
  if (!el) return;
  bound = true;

  $('shopTabBuy')?.addEventListener('click', () => {
    if (state.tab === 'buy') return;
    state.tab = 'buy';
    state.category = 'all';
    state.selectedId = '';
    state.quantity = 1;
    state.feedback = '';
    showShop();
  });

  $('shopTabSell')?.addEventListener('click', () => {
    if (state.tab === 'sell') return;
    state.tab = 'sell';
    state.category = 'all';
    state.selectedId = '';
    state.quantity = 1;
    state.feedback = '';
    showShop();
  });

  $('shopQtyMinus')?.addEventListener('click', () => {
    const p = solo.profile;
    const item = state.selectedId && catalog.items.has(state.selectedId) ? catalog.items.get(state.selectedId) : null;
    const max = maxQuantityFor(p, item);
    if (max <= 0) return;
    state.quantity = Math.max(1, state.quantity - 1);
    showShop();
  });

  $('shopQtyPlus')?.addEventListener('click', () => {
    const p = solo.profile;
    const item = state.selectedId && catalog.items.has(state.selectedId) ? catalog.items.get(state.selectedId) : null;
    const max = maxQuantityFor(p, item);
    if (max <= 0) return;
    state.quantity = Math.min(max, state.quantity + 1);
    showShop();
  });

  $('shopQtyMax')?.addEventListener('click', () => {
    const p = solo.profile;
    const item = state.selectedId && catalog.items.has(state.selectedId) ? catalog.items.get(state.selectedId) : null;
    const max = maxQuantityFor(p, item);
    if (max <= 0) return;
    state.quantity = max;
    showShop();
  });

  $('shopConfirm')?.addEventListener('click', () => {
    const p = solo.profile;
    const item = state.selectedId && catalog.items.has(state.selectedId) ? catalog.items.get(state.selectedId) : null;
    if (!item || state.quantity < 1) return;
    const qty = state.quantity;
    const unitPrice = state.tab === 'buy' ? item.trade?.buy ?? 0 : item.trade?.sell ?? 0;
    const beforePouch = p.pouch[item.id] ?? 0;
    const beforeBox = p.box[item.id] ?? 0;
    if (!solo.transact({ action: state.tab, id: item.id, quantity: qty })) return;
    if (state.tab === 'buy') {
      const toPouch = (p.pouch[item.id] ?? 0) - beforePouch;
      const toBox = (p.box[item.id] ?? 0) - beforeBox;
      const dest =
        toPouch > 0 && toBox > 0
          ? `${toPouch} to Pouch, ${toBox} to Box`
          : toPouch > 0
            ? 'added to Pouch'
            : 'stored in Box';
      state.feedback = `Bought ${qty}× ${item.name} (${dest})`;
    } else {
      state.feedback = `Sold ${qty}× ${item.name} (+${(qty * unitPrice).toLocaleString('en-US')} G)`;
    }
    state.quantity = 1;
    showShop();
    triggerPop('shopDetailArt', 'shop-pop');
    triggerPop('shopGoldWrap', 'shop-gold-pop');
  });

  for (const id of ['shopCloseEsc', 'shopCloseX']) {
    $(id)?.addEventListener('click', closeShop);
  }

  el.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeShop();
  });
}

export function showShop() {
  const el = dialog();
  if (!el) return;
  bindShopEvents();

  const p = solo.profile;
  el.setAttribute('data-tab', state.tab);

  const goldEl = $('shopGold');
  if (goldEl) goldEl.textContent = p.gold.toLocaleString('en-US') + ' G';

  const buyTab = $('shopTabBuy');
  const sellTab = $('shopTabSell');
  if (buyTab) {
    buyTab.setAttribute('aria-selected', String(state.tab === 'buy'));
    buyTab.className = 'shop-tab' + (state.tab === 'buy' ? ' active' : '');
  }
  if (sellTab) {
    sellTab.setAttribute('aria-selected', String(state.tab === 'sell'));
    sellTab.className = 'shop-tab' + (state.tab === 'sell' ? ' active' : '');
  }

  const headingEl = $('shopGridHeading');
  if (headingEl) headingEl.textContent = state.tab === 'buy' ? 'SUPPLIES' : 'ITEM BOX';

  // Render categories
  const catList = state.tab === 'buy' ? BUY_CATEGORIES : SELL_CATEGORIES;
  if (!catList.some((c) => c.id === state.category)) state.category = 'all';
  const catRoot = $('shopCategories');
  if (catRoot) {
    const nodes = catList.map((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `shopCat-${cat.id}`;
      btn.className = 'game-button game-button--secondary shop-cat-btn' + (state.category === cat.id ? ' active' : '');
      btn.setAttribute('aria-pressed', String(state.category === cat.id));
      btn.innerHTML = `<span class="shop-cat-icon">${uiIconSvg(cat.icon, 36)}</span><span class="shop-cat-label">${cat.label}</span>`;
      btn.addEventListener('click', () => {
        if (state.category === cat.id) return;
        state.category = cat.id;
        state.selectedId = '';
        state.quantity = 1;
        state.feedback = '';
        showShop();
      });
      return btn;
    });
    catRoot.replaceChildren(...nodes);
  }

  // Render capacity footer on left column
  const capEl = $('shopCapacity');
  if (capEl) {
    if (state.tab === 'buy') {
      const { filled, total } = pouchUsage(p);
      capEl.innerHTML = `${uiIconSvg('pouch', 32)}<span>POUCH: <strong>${filled}/${total}</strong></span>`;
    } else {
      const { types, totalQty } = boxSellableCount(p);
      capEl.innerHTML = `${uiIconSvg('pouch', 32)}<span>BOX: <strong>${types}</strong> (${totalQty})</span>`;
    }
  }

  // Render 3-column item grid
  const list = visibleItems(p, state.tab, state.category);
  if (!list.some((item) => item.id === state.selectedId)) {
    state.selectedId = list[0]?.id ?? '';
    state.quantity = 1;
  }

  const grid = $('shopGrid');
  if (grid) {
    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'shop-empty';
      empty.textContent =
        state.tab === 'sell'
          ? 'No items in your Item Box for this category.'
          : 'No items available in this category.';
      grid.replaceChildren(empty);
    } else {
      const cards = list.map((item) => {
        const selected = item.id === state.selectedId;
        const unitPrice = state.tab === 'buy' ? item.trade.buy : item.trade.sell;
        const stored = p.box[item.id] ?? 0;
        const packed = p.pouch[item.id] ?? 0;
        const owned = stored + packed;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = `shopItem-${item.id}`;
        btn.className = `shop-card rarity-${item.rarity ?? 1}` + (selected ? ' selected' : '');
        btn.setAttribute('aria-pressed', String(selected));
        const stockBadge =
          state.tab === 'sell' ? `<span class="shop-card__stock">×${stored}</span>` : '';
        btn.innerHTML = `
          ${stockBadge}
          <span class="shop-card__art">${itemIconSvg(item.icon, 74)}</span>
          <span class="shop-card__price">${unitPrice} G</span>
          <span class="shop-card__name">${item.name}</span>
        `;
        btn.addEventListener('click', () => {
          if (state.selectedId !== item.id) {
            state.selectedId = item.id;
            state.quantity = 1;
            state.feedback = '';
          }
          showShop();
          triggerPop('shopDetailArt', 'shop-pop');
        });
        return btn;
      });
      grid.replaceChildren(...cards);
    }
  }

  // Render right detail panel
  const selectedItem = list.find((item) => item.id === state.selectedId) ?? null;
  const max = clampQuantity(p, selectedItem);

  const detailPanel = $('shopDetailContent');
  const emptyDetail = $('shopDetailEmpty');
  if (detailPanel) detailPanel.hidden = !selectedItem;
  if (emptyDetail) emptyDetail.hidden = !!selectedItem;

  if (selectedItem) {
    const cat = itemCategory(selectedItem);
    const meta = CATEGORY_META[cat] ?? CATEGORY_META.utility;
    const stored = p.box[selectedItem.id] ?? 0;
    const packed = p.pouch[selectedItem.id] ?? 0;
    const owned = stored + packed;
    const unitPrice = state.tab === 'buy' ? selectedItem.trade.buy ?? 0 : selectedItem.trade.sell ?? 0;
    const totalPrice = unitPrice * state.quantity;

    const nameEl = $('shopDetailName');
    if (nameEl) nameEl.textContent = selectedItem.name.toUpperCase();

    const metaEl = $('shopDetailMeta');
    if (metaEl) {
      metaEl.innerHTML = `<span class="shop-detail__cat-icon">${uiIconSvg(meta.icon, 18)}</span><span>${meta.label} · ${state.tab === 'sell' ? 'In Box: ' + stored : 'Owned: ' + owned}</span>`;
    }

    const artEl = $('shopDetailArt');
    if (artEl) artEl.innerHTML = itemIconSvg(selectedItem.icon, 118);

    const priceEl = $('shopDetailPrice');
    if (priceEl) priceEl.textContent = `Price: ${unitPrice} G`;

    const stockEl = $('shopDetailStock');
    if (stockEl) {
      stockEl.textContent = selectedItem.stack?.pouch
        ? `Pouch: ${packed}/${selectedItem.stack.pouch} · Box: ${stored}`
        : `Box: ${stored}/${selectedItem.stack?.storage ?? 999}`;
    }

    const descEl = $('shopDetailDesc');
    if (descEl) {
      descEl.textContent =
        selectedItem.description ??
        (selectedItem.use ? `Cooldown ${selectedItem.use.cooldown}s` : 'Monster crafting material.');
    }

    const qtyEl = $('shopQty');
    if (qtyEl) qtyEl.textContent = String(state.quantity);

    const minusBtn = /** @type {HTMLButtonElement | null} */ ($('shopQtyMinus'));
    const plusBtn = /** @type {HTMLButtonElement | null} */ ($('shopQtyPlus'));
    const maxBtn = /** @type {HTMLButtonElement | null} */ ($('shopQtyMax'));
    const confirmBtn = /** @type {HTMLButtonElement | null} */ ($('shopConfirm'));

    if (minusBtn) minusBtn.disabled = max <= 0 || state.quantity <= 1;
    if (plusBtn) plusBtn.disabled = max <= 0 || state.quantity >= max;
    if (maxBtn) maxBtn.disabled = max <= 0 || state.quantity >= max;

    const totalEl = $('shopTotal');
    if (totalEl) totalEl.textContent = totalPrice.toLocaleString('en-US') + ' G';

    if (confirmBtn) {
      const label =
        state.tab === 'buy'
          ? max <= 0
            ? p.gold < unitPrice
              ? 'NOT ENOUGH GOLD'
              : 'STORAGE FULL'
            : 'BUY NOW'
          : max <= 0
            ? 'NONE IN BOX'
            : 'SELL NOW';
      confirmBtn.disabled = max <= 0 || state.quantity < 1;
      confirmBtn.className =
        'game-button game-button--primary shop-cta ' +
        (state.tab === 'buy' ? 'shop-cta--buy' : 'shop-cta--sell') +
        (label.length > 10 ? ' shop-cta--compact' : '');
      confirmBtn.innerHTML = `<span>${label}</span>`;
    }
  }

  const fbEl = $('shopFeedback');
  if (fbEl) {
    fbEl.textContent = state.feedback;
    fbEl.hidden = !state.feedback;
  }
}

export function openShop(onClose = null) {
  const el = dialog();
  if (!el) return;
  onCloseCallback = onClose;
  resetShopView();
  showShop();
  if (!el.open) el.showModal();
  ($('shopTabBuy') ?? $('shopCloseEsc'))?.focus?.({ preventScroll: true });
}
