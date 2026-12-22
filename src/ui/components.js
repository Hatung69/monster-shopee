import { clamp } from '../core/math.ts';
import { itemIconSvg } from './item-icons.js';

const RARITY_LABELS = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Relic'];

export function rarityTier(rarity = 1) {
  return clamp(Math.round(Number(rarity) || 1), 1, 5);
}

export function rarityLabel(rarity = 1) {
  return RARITY_LABELS[rarityTier(rarity)] ?? 'Common';
}

export function createRarityTag(rarity = 1) {
  const tier = rarityTier(rarity);
  const el = document.createElement('span');
  el.className = `ui-rarity-tag rarity-${tier}`;
  el.textContent = `R${tier} ${rarityLabel(tier)}`;
  return el;
}

export function attachTooltip(host, text) {
  if (!text) return host;
  host.className = host.className ? host.className + ' ui-has-tooltip' : 'ui-has-tooltip';
  host.setAttribute('title', text);
  const tip = document.createElement('span');
  tip.className = 'ui-tooltip';
  tip.setAttribute('role', 'tooltip');
  tip.textContent = text;
  host.append(tip);
  return host;
}

export function createItemSlot({ name, icon = 'item', count, rarity = 1, detail = '', tooltip = '' }) {
  const tier = rarityTier(rarity);
  const slot = document.createElement('div');
  slot.className = `ui-item-slot rarity-${tier}`;

  const glyph = document.createElement('span');
  glyph.className = 'ui-item-slot__icon';
  glyph.innerHTML = itemIconSvg(icon, 32);
  slot.append(glyph);

  if (count !== undefined) {
    const badge = document.createElement('span');
    badge.className = 'ui-item-slot__count';
    badge.textContent = String(count);
    slot.append(badge);
  }

  const meta = document.createElement('div');
  meta.className = 'ui-item-slot__meta';
  const title = document.createElement('strong');
  title.textContent = name;
  meta.append(title);
  if (detail) {
    const sub = document.createElement('small');
    sub.textContent = detail;
    meta.append(sub);
  }
  slot.append(meta);
  if (tier > 1) slot.append(createRarityTag(tier));
  if (tooltip) attachTooltip(slot, tooltip);
  return slot;
}

export function createEquipmentSlot({
  slotLabel,
  name,
  rarity = 1,
  equipped = false,
  detail = '',
  tooltip = '',
}) {
  const tier = rarityTier(rarity);
  const el = document.createElement('div');
  el.className = `ui-equip-slot rarity-${tier}`;
  el.setAttribute('data-equipped', String(equipped));

  const badge = document.createElement('span');
  badge.className = 'ui-equip-slot__badge';
  badge.textContent = slotLabel.slice(0, 3).toUpperCase();
  el.append(badge);

  const meta = document.createElement('div');
  meta.className = 'ui-equip-slot__meta';
  const title = document.createElement('strong');
  title.textContent = name;
  meta.append(title);
  if (detail) {
    const sub = document.createElement('small');
    sub.textContent = detail;
    meta.append(sub);
  }
  el.append(meta);
  if (tier > 1) el.append(createRarityTag(tier));
  if (tooltip) attachTooltip(el, tooltip);
  return el;
}

export function diffStats(current, candidate) {
  const keys = [
    ['attack', 'ATK', ''],
    ['defense', 'DEF', ''],
    ['affinity', 'Affinity', '%'],
  ];
  const diffs = [];
  for (const [key, label, unit] of keys) {
    const before = current?.[key] ?? 0;
    const after = candidate?.[key] ?? 0;
    const delta = after - before;
    if (delta === 0 && before === 0 && after === 0) continue;
    diffs.push({ key, label, before, after, delta, unit });
  }
  return diffs;
}

export function createStatComparison(current, candidate) {
  const wrap = document.createElement('div');
  wrap.className = 'ui-stat-compare';
  for (const item of diffStats(current, candidate)) {
    const span = document.createElement('span');
    const cls = item.delta > 0 ? 'stat-up' : item.delta < 0 ? 'stat-down' : 'stat-same';
    span.className = `ui-stat-delta ${cls}`;
    const sign = item.delta > 0 ? '+' : '';
    span.textContent =
      item.delta === 0
        ? `${item.label} ${item.after}${item.unit}`
        : `${item.label} ${item.after}${item.unit} (${sign}${item.delta}${item.unit})`;
    wrap.append(span);
  }
  return wrap;
}

export function createSkillBadge({ name, active = true, detail = '' }) {
  const badge = document.createElement('span');
  badge.className = 'ui-skill-badge' + (active ? ' ui-skill-badge--active' : '');
  badge.textContent = (active ? '✓ ' : '') + name;
  if (detail) attachTooltip(badge, detail);
  return badge;
}

export function createProgressBar({ label, value, max, display = '' }) {
  const pct = max > 0 ? clamp(value / max) * 100 : 0;
  const wrap = document.createElement('div');
  wrap.className = 'ui-progress';

  const head = document.createElement('div');
  head.className = 'ui-progress__head';
  const left = document.createElement('span');
  left.textContent = label;
  const right = document.createElement('strong');
  right.textContent = display || `${value} / ${max}`;
  head.append(left, right);

  const track = document.createElement('div');
  track.className = 'ui-progress__track';
  const fill = document.createElement('i');
  fill.className = 'ui-progress__fill';
  fill.style.width = `${pct.toFixed(1)}%`;
  track.append(fill);

  wrap.append(head, track);
  return wrap;
}
