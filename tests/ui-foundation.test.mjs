import './support/setup.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  rarityTier,
  rarityLabel,
  createRarityTag,
  attachTooltip,
  createItemSlot,
  createEquipmentSlot,
  diffStats,
  createStatComparison,
  createSkillBadge,
  createProgressBar,
} from '../src/ui/components.js';

test('Rarity helpers clamp tiers and format labels cleanly', () => {
  assert.equal(rarityTier(0), 1);
  assert.equal(rarityTier(3), 3);
  assert.equal(rarityTier(9), 5);
  assert.equal(rarityLabel(1), 'Common');
  assert.equal(rarityLabel(3), 'Rare');
  assert.equal(rarityLabel(5), 'Relic');
  const tag = createRarityTag(4);
  assert.ok(tag.className.includes('rarity-4'));
  assert.equal(tag.textContent, 'R4 Epic');
});

test('Stat comparison computes positive, negative and neutral deltas', () => {
  const diffs = diffStats(
    { attack: 100, defense: 20, affinity: 10 },
    { attack: 115, defense: 15, affinity: 10 },
  );
  assert.equal(diffs.length, 3);
  assert.equal(diffs[0].delta, 15);
  assert.equal(diffs[1].delta, -5);
  assert.equal(diffs[2].delta, 0);

  const el = createStatComparison(
    { attack: 100, defense: 20 },
    { attack: 115, defense: 15 },
  );
  assert.equal(el.children.length, 2);
  assert.ok(el.children[0].className.includes('stat-up'));
  assert.ok(el.children[1].className.includes('stat-down'));
});

test('Item Slot, Equipment Slot, Skill Badge, Tooltip and Progress Bar render expected structure', () => {
  const item = createItemSlot({
    name: 'Fire Bomb',
    icon: 'bomb',
    count: 3,
    rarity: 3,
    detail: 'Box 3 / 99',
    tooltip: 'Explodes on impact',
  });
  assert.ok(item.className.includes('ui-item-slot'));
  assert.ok(item.className.includes('rarity-3'));
  assert.ok(item.className.includes('ui-has-tooltip'));

  const equip = createEquipmentSlot({
    slotLabel: 'head',
    name: 'Cinder Helm',
    rarity: 2,
    equipped: true,
    detail: 'DEF +12',
  });
  assert.equal(equip.getAttribute('data-equipped'), 'true');
  assert.ok(equip.className.includes('ui-equip-slot'));

  const skill = createSkillBadge({ name: 'Fireproof', active: true, detail: 'Fire RES +20%' });
  assert.ok(skill.className.includes('ui-skill-badge--active'));
  assert.ok(skill.textContent.includes('Fireproof'));

  const host = document.createElement('div');
  attachTooltip(host, 'Helpful tip');
  assert.equal(host.getAttribute('title'), 'Helpful tip');

  const bar = createProgressBar({ label: 'Mastery', value: 2, max: 4 });
  assert.ok(bar.className.includes('ui-progress'));
  assert.equal(bar.children[1].children[0].style.width, '50.0%');
});
