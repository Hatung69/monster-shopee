import {handlers} from '../core/handlers.js';
import { trainingView } from '../world/arenas/training/training.js';
import { activeEncounter, viewport } from './state.js';
import { forestView } from '../world/arenas/verdant/verdant.js';
import { $ } from '../core/canvas.js';
const landscapes=handlers('landscape');
export const registerLandscape=landscapes.register;
registerLandscape('forest',forestView);
/** @param {{landscape:string}} [pair] */
export function arenaView(pair=activeEncounter()){
 return landscapes.get(pair.landscape);
}
export function prepareArena() {
  const { arena, cameraStart, name } = activeEncounter();
  if (viewport.arena !== arena) {
    arenaView().build(activeEncounter());
    viewport.arena = arena;
  }
  $('placeName').textContent = name;
  $('scene').setAttribute('aria-label', 'Monster Shopee · ' + name);
  viewport.cam = { x: cameraStart, z: 1, base: 1, gy: 0 };
}

registerLandscape('training', trainingView);
