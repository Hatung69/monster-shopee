// Node runs each integration file in a fresh process. Load the test surface
// before canvas modules create their drawing contexts.
import './surface.mjs';
import { forgeHunter } from '../../src/hunter/armor.js';
import { drawSupplyGlyphs } from '../../src/ui/supplies.js';
import { bindMenus } from '../../src/ui/menus.js';
import { bindInput } from '../../src/input/bindings.js';
import { seeded } from '../../src/core/math.ts';
export { listeners, stack, count } from './surface.mjs';
export function prepareGame() {
  Math.random = seeded(60128);
  forgeHunter();
  drawSupplyGlyphs();
  bindMenus();
  bindInput();
}
