import { $, UI_FONT } from './core/canvas.js';
import { ARMS } from './content/weapons.ts';
import { forgeHunter } from './hunter/armor.js';
import { drawSupplyGlyphs } from './ui/supplies.js';
import { bindMenus, syncMenu } from './ui/menus.js';
import { resize } from './core/viewport.js';
import { prepareArena } from './game/arena.js';
import { panels } from './ui/panels.js';
import { frame } from './game/loop.js';
import { bindInput } from './input/bindings.js';
import { startSpritePreview } from './scenes/sprite-preview.js';
import { bindOnline } from './online/client.js';

const preview = new URLSearchParams(location.search).get('spritePreview');
if (preview) {
  startSpritePreview(preview);
} else {
  const guide = $('moves');
  if (!guide) throw new Error('Missing weapon guide');
  // Italic combat text is painted on Canvas, so warm that face before the first hit.
  void document.fonts.load('italic 700 20px ' + UI_FONT).catch(() => {});
  guide.innerHTML = ARMS.map(
    (w) => '<p><b>' + w.name + '  /  ' + w.art + '</b><br>' + w.tip + '</p>',
  ).join('');
  forgeHunter();
  drawSupplyGlyphs();
  bindMenus();
  bindInput();
  bindOnline();
  resize();
  prepareArena();
  syncMenu();
  panels();
  requestAnimationFrame(frame);
}
