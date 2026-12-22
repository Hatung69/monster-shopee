import { registry } from '../core/registry.ts';
import { itemDefinitions, potion, flashPod, trap, stone, recoat } from './definitions.ts';
export const items = registry('item', itemDefinitions);
export function fieldPouch(pouch: Record<string,number>, practice=false){
 const counts:Record<string,number>={};
 for (const item of items.all()){
 if(!item.use || !item.stack?.pouch || Object.values<string>(provisionIds).includes(item.id)) continue;
 const n=practice?item.stack.pouch:(pouch[item.id]??0);
 if(n>0) counts[item.id]=n;
 }
 return counts;
}
// Adapter for the existing hunt, actor and settlement formats.
export const supplies = Object.freeze({
  potions: potion.issued,
  flashPods: flashPod.issued,
  traps: trap.issued,
  heal: potion.use.effect.amount,
});
export const quickItems = [
  { command: 'q', item: potion },
  { command: 'e', item: flashPod },
  { command: 'g', item: trap },
  { command: 't', item: stone, rangeItem: recoat },
] as const;
export function quickItem(slot: number, bow: boolean) {
  const entry = quickItems[slot];
  return bow && 'rangeItem' in entry ? entry.rangeItem : entry.item;
}

export const startingGold = 300;
export const provisionIds = { potions: potion.id, flashPods: flashPod.id, traps: trap.id } as const;
