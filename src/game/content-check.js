import { hasItemEffect } from '../hunter/field-items.js';
import {provisionIds} from '../content/items/index.ts';
import { environmentView } from '../world/shared/environment-view.js';
import { catalog } from '../content/catalog.ts';
import { trainingArea } from '../content/training.ts';
import { validateMap, validateMonster } from '../content/core/validation.ts';
import { checkModel } from '../bosses/registry.js';
import { bossView } from '../bosses/views.js';
import { requireHooks } from '../core/handlers.js';
import { checkBehavior } from '../bosses/actions.js';
import { checkEnvironment } from '../world/shared/hazards.js';
import { validateAppearance } from '../weapons/appearance.js';
import { arenaView } from './arena.js';

// Resolve the real registries without starting a hunt or allocating terrain layers.
export function checkBindings(data = catalog) {
  for (const item of data.items.all()) {
    if (
      item.use &&
      item.stack?.pouch &&
      !Object.values(provisionIds).some((id) => id === item.id) &&
      !hasItemEffect(item.use.effect.type)
    )
      throw new Error(item.id + ' missing pouch handler');
  }
  for (const card of data.weapons.all()) validateAppearance(card);
  for (const map of data.maps.all()) {
    checkEnvironment(map);
    environmentView(map.environment);
    const view = arenaView(map);
    requireHooks(map.id, view, [
      'build',
      'backdrop',
      'foreground',
      'overlay',
      'preview',
      'trapArt',
      'title',
      'mapBase',
    ]);
  }
  for (const profile of data.monsters.all()) {
    const pair = { profile };
    checkModel(pair);
    requireHooks(profile.id, bossView(pair), [
      'titleBoss',
      'monster',
      'drawPartDebris',
      'warnings',
      'shadow',
      'glow',
    ]);
    checkBehavior(profile);
  }
  validateMap(trainingArea);
  validateMonster(trainingArea.profile);
  checkModel(trainingArea, true);
  requireHooks(trainingArea.id, arenaView(trainingArea), [
    'build',
    'backdrop',
    'foreground',
    'overlay',
    'dummy',
  ]);
}
