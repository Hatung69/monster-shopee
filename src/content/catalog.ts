import { armorPieces, armorSets } from './armor.ts';
import { equipmentSkills } from './attributes.ts';
import { registry } from './core/registry.ts';
import { type Content, validateContent } from './core/validation.ts';
import { monsters, maps, huntPairs } from './encounters.ts';
import { weapons } from './armory.ts';
import { items } from './items/index.ts';
import { questDefinitions } from './quests/definitions.ts';
import { recipeDefinitions } from './recipes/definitions.ts';
import { rewardDefinitions } from './rewards/definitions.ts';

export const catalog: Content = Object.freeze({
  weapons,
  armor: registry('armor', armorPieces),
  sets: registry('armor set', armorSets),
  items,
  monsters,
  maps,
  encounters: huntPairs,
  quests: registry('quest', questDefinitions),
  recipes: registry('recipe', recipeDefinitions),
  rewards: registry('reward', rewardDefinitions),
  skills: equipmentSkills,
});
validateContent(catalog);
