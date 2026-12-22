import { gearChange } from './gear.ts';
import { catalog } from '../content/catalog.ts';
import { provisionIds, supplies } from '../content/items/index.ts';
import type { HunterProfile, Provisions, HuntPlan } from './profile.ts';

export type Transaction = {
  action: 'buy' | 'sell' | 'pack' | 'store' | 'forge' | 'wear' | 'remove' | 'saveSet' | 'loadSet';
  id: string;
  quantity?: number;
};

export function maxBuyQuantity(profile: HunterProfile, id: string): number {
  if (!catalog.items.has(id)) return 0;
  const item = catalog.items.get(id);
  const { trade, stack } = item;
  if (!stack || trade?.buy === undefined) return 0;
  const stored = profile.box[id] ?? 0;
  const held = profile.pouch[id] ?? 0;
  const pouchSpace = item.use && stack.pouch ? Math.max(0, stack.pouch - held) : 0;
  const boxSpace = Math.max(0, stack.storage - stored);
  const capacity = pouchSpace + boxSpace;
  if (capacity <= 0) return 0;
  if (trade.buy === 0) return capacity;
  return Math.min(capacity, Math.floor(profile.gold / trade.buy));
}

export function maxSellQuantity(profile: HunterProfile, id: string): number {
  if (!catalog.items.has(id)) return 0;
  const { trade, stack } = catalog.items.get(id);
  if (!stack || trade?.sell === undefined) return 0;
  return Math.max(0, profile.box[id] ?? 0);
}

// Validate on a copy. The UI and the committed transaction use the same rules.
export function previewTransaction(profile: HunterProfile, { action, id, quantity = 1 }: Transaction) {
  if (['wear', 'remove', 'saveSet', 'loadSet'].includes(action)) return gearChange(profile, action, id);
  const ownedArmor = [...profile.ownedArmor];
  const box = { ...profile.box },
    pouch = { ...profile.pouch };
  let gold = profile.gold;
  const ownedWeapons = [...profile.ownedWeapons];
  if (action === 'forge') {
    const recipe = catalog.recipes.get(id);
    const owned = recipe.output.type === 'armor' ? ownedArmor : ownedWeapons;
    if (
      recipe.output.type === 'item' ||
      (recipe.upgradeFrom && !owned.includes(recipe.upgradeFrom)) ||
      owned.includes(recipe.output.id) ||
      gold < recipe.cost
    )
      return null;
    for (const part of recipe.materials) {
      if ((box[part.id] ?? 0) < part.quantity) return null;
      box[part.id] -= part.quantity;
    }
    gold -= recipe.cost;
    owned.push(recipe.output.id);
  } else {
    if (!Number.isSafeInteger(quantity) || quantity < 1) return null;
    const item = catalog.items.get(id);
    const { trade, stack } = item;
    if (!stack) return null;
    const held = pouch[id] ?? 0,
      stored = box[id] ?? 0;
    switch (action) {
      case 'buy': {
        if (trade?.buy === undefined) return null;
        const cost = trade.buy * quantity;
        if (!Number.isSafeInteger(cost) || gold < cost) return null;
        const pouchSpace = item.use && stack.pouch ? Math.max(0, stack.pouch - held) : 0;
        const toPouch = Math.min(quantity, pouchSpace);
        const toBox = quantity - toPouch;
        if (stored + toBox > stack.storage) return null;
        gold -= cost;
        if (toPouch > 0) pouch[id] = held + toPouch;
        if (toBox > 0) box[id] = stored + toBox;
        break;
      }
      case 'sell': {
        if (trade?.sell === undefined || stored < quantity) return null;
        const gain = trade.sell * quantity;
        if (!Number.isSafeInteger(gain)) return null;
        gold += gain;
        box[id] = stored - quantity;
        break;
      }
      case 'pack':
        if (stored < quantity || held + quantity > (stack.pouch ?? 0) || !item.use) return null;
        box[id] = stored - quantity;
        pouch[id] = held + quantity;
        break;
      case 'store':
        if (held < quantity || stored + quantity > stack.storage) return null;
        box[id] = stored + quantity;
        pouch[id] = held - quantity;
        break;
      default:
        return null;
    }
  }
  if (!Number.isSafeInteger(gold)) return null;
  return { box, pouch, gold, ownedWeapons, ownedArmor };
}

export function questRewards(questId?: string) {
  if (!questId) return;
  const id = catalog.quests.get(questId).rewardTableId;
  return id ? catalog.rewards.get(id) : undefined;
}

export function settleInventory(
  profile: HunterProfile,
  run: HuntPlan,
  used: Provisions,
  won: boolean,
  broken: Record<string, boolean>,
  random = Math.random,
  remaining: Readonly<Record<string, number>> = run.packed,
  captured = false,
) {
  const personal: Record<string, number> = {};
  for (const key of Object.keys(provisionIds) as (keyof Provisions)[]) {
    const id = provisionIds[key];
    const spent = Math.max(0, Math.min(run.provisions[key], used[key]) - supplies[key]);
    if (spent > 0) {
      personal[id] = spent;
      profile.pouch[id] = Math.max(0, (profile.pouch[id] ?? 0) - spent);
    }
  }
  for (const [id, start] of Object.entries(run.packed)) {
    const spent = Math.min(start, start - (remaining[id] ?? start));
    if (spent > 0) {
      personal[id] = spent;
      profile.pouch[id] = Math.max(0, (profile.pouch[id] ?? 0) - spent);
    }
  }
  const items: Record<string, number> = {},
    overflow: Record<string, number> = {};
  const quest = won ? run.questId : undefined;
  const table = questRewards(quest);
  const gold = table?.gold ?? 0;
  if (quest) {
    const first = !profile.clears[quest];
    profile.clears[quest] = (profile.clears[quest] ?? 0) + 1;
    profile.gold += gold;
    if (table) {
      const lists = [
        table.completion,
        table.hunt,
        captured ? table.capture : undefined,
        table.bonus,
        first ? table.firstClear : undefined,
      ];
      for (const [part, drops] of Object.entries(table.breaks ?? {}))
        if (broken[part]) lists.push(drops);
      const sever = catalog.monsters.get(table.monsterId).roles.sever;
      if (sever && broken[sever]) lists.push(table.sever);
      for (const list of lists)
        for (const drop of list ?? []) {
          if (drop.chance < 1 && random() >= drop.chance) continue;
          const count =
            drop.min === drop.max
              ? drop.min
              : drop.min + Math.floor(random() * (drop.max - drop.min + 1));
          const id = drop.item,
            held = profile.box[id] ?? 0;
          const stored = Math.min(
            count,
            (catalog.items.get(id).stack?.storage ?? Number.MAX_SAFE_INTEGER) - held,
          );
          if (stored) {
            profile.box[id] = held + stored;
            items[id] = (items[id] ?? 0) + stored;
          }
          if (count > stored) overflow[id] = (overflow[id] ?? 0) + count - stored;
        }
    }
  }
  return Object.freeze({
    gold,
    items: Object.freeze(items),
    overflow: Object.freeze(overflow),
    personal: Object.freeze(personal),
  });
}
