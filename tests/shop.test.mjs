import './support/setup.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { maxBuyQuantity, maxSellQuantity } from '../src/game/inventory.ts';
import { createHunterProfile } from '../src/game/profile.ts';
import { solo } from '../src/game/solo.ts';
import { openShop, closeShop, isShopOpen, resetShopView, showShop } from '../src/ui/shop.js';

function click(id) {
  const el = document.getElementById(id);
  assert.ok(el, 'Missing element #' + id);
  el.handlers?.click?.({ preventDefault() {} });
}

test('maxBuyQuantity and maxSellQuantity respect gold, pouch + box capacity, and box stock', () => {
  const p = createHunterProfile();
  p.gold = 100;
  // Mega Potion costs 40G -> max 2 affordable
  assert.equal(maxBuyQuantity(p, 'mega-potion'), 2);
  p.gold = 999999;
  // Max capacity is pouch (5) + box (99) = 104
  assert.equal(maxBuyQuantity(p, 'mega-potion'), 104);
  p.pouch['mega-potion'] = 5;
  p.box['mega-potion'] = 98;
  assert.equal(maxBuyQuantity(p, 'mega-potion'), 1);

  // Materials cannot be bought, only sold from box
  assert.equal(maxBuyQuantity(p, 'cinder-scale'), 0);
  assert.equal(maxSellQuantity(p, 'cinder-scale'), 0);
  p.box['cinder-scale'] = 7;
  assert.equal(maxSellQuantity(p, 'cinder-scale'), 7);
});

test('2-tab Shop UI supports Buy (with categories & stepper) and Sell (including Monster Materials)', () => {
  // Prepare solo profile with gold and monster materials in box
  Object.assign(solo.profile, createHunterProfile());
  solo.profile.gold = 500;
  solo.profile.box['cinder-scale'] = 3;
  solo.profile.box['cinder-wing'] = 1;

  let closed = false;
  openShop(() => {
    closed = true;
  });
  assert.equal(isShopOpen(), true);
  assert.equal(document.getElementById('shopGold').textContent, '500 G');
  assert.equal(document.getElementById('shopGridHeading').textContent, 'SUPPLIES');

  // Filter by Healing -> should show Mega Potion & Max Potion
  click('shopCat-healing');
  const healingIds = document.getElementById('shopGrid').children.map((c) => c.id);
  assert.deepEqual(healingIds, ['shopItem-mega-potion', 'shopItem-max-potion']);

  // Select Max Potion (180G, pouch cap 2), increase qty to 2 (360G) and buy
  click('shopItem-max-potion');
  assert.equal(document.getElementById('shopDetailName').textContent, 'MAX POTION');
  click('shopQtyPlus');
  assert.equal(document.getElementById('shopQty').textContent, '2');
  assert.equal(document.getElementById('shopTotal').textContent, '360 G');
  click('shopConfirm');
  assert.equal(solo.profile.gold, 140);
  assert.equal(solo.profile.pouch['max-potion'], 2);
  assert.equal(solo.profile.box['max-potion'] ?? 0, 0);

  // Filter by Traps -> Vine Trap & Shock Trap
  click('shopCat-trap');
  const trapIds = document.getElementById('shopGrid').children.map((c) => c.id);
  assert.deepEqual(trapIds, ['shopItem-vine-trap', 'shopItem-shock-trap']);

  // Switch to SELL tab -> shows Item Box items including Monster Materials
  click('shopTabSell');
  assert.equal(document.getElementById('shopGridHeading').textContent, 'ITEM BOX');
  click('shopCat-material');
  const matIds = document.getElementById('shopGrid').children.map((c) => c.id);
  assert.deepEqual(matIds, ['shopItem-cinder-scale', 'shopItem-cinder-wing']);

  // Sell MAX Cinder Scales (3 × 60G = 180G)
  click('shopItem-cinder-scale');
  click('shopQtyMax');
  assert.equal(document.getElementById('shopQty').textContent, '3');
  assert.equal(document.getElementById('shopTotal').textContent, '180 G');
  click('shopConfirm');
  assert.equal(solo.profile.gold, 320);
  assert.equal(solo.profile.box['cinder-scale'], 0);

  // Close shop cleanly
  closeShop();
  assert.equal(isShopOpen(), false);
  assert.equal(closed, true);
  resetShopView();
  showShop();
});
