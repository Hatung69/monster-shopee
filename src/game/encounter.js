import { viewport } from './state.js';
import { resetHunt } from './hunt.js';
import { selectPage } from '../ui/guide.js';
import { drawHUD } from '../ui/hud.js';
import { panels } from '../ui/panels.js';
import { syncWheel } from '../ui/wheel.js';

function start() {
  resetHunt();
  viewport.cam = { x: 927, z: 1, base: 1, gy: 0 };
  selectPage('basics');
  syncWheel();
  panels();
  drawHUD();
}

export { start };
