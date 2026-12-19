import { activeEncounter, viewport } from './state.js';
import { makeWorld } from '../world/forest.js';

const buildArena = { 'verdant-hollow': makeWorld };

function prepareArena() {
  const { arena, cameraStart } = activeEncounter();
  if (viewport.arena !== arena) {
    buildArena[arena]();
    viewport.arena = arena;
  }
  viewport.cam = { x: cameraStart, z: 1, base: 1, gy: 0 };
}

export { prepareArena };
