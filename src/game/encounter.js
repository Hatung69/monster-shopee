import { prepareArena } from './arena.js';
import { resetHunt } from './hunt.js';
import { selectPage } from '../ui/guide.js';
import { drawHUD } from '../ui/hud.js';
import { panels } from '../ui/panels.js';
import { syncWheel } from '../ui/wheel.js';

function start(encounterId) {
  resetHunt(null, encounterId);
  prepareArena();
  selectPage('basics');
  syncWheel();
  panels();
  drawHUD();
}

export { start };
