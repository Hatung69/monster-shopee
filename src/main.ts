/// <reference types="vite/client" />
import { solo } from './game/solo.ts';
import { LocalStorageProvider, openSave } from './game/save.ts';
import { checkBindings } from './game/content-check.js';
import { $, DISPLAY_FONT, UI_FONT } from './core/canvas.js';
import valley from './assets/village/valley.webp?inline';
import road from './assets/village/road.webp?inline';
import cliff from './assets/village/cliff.webp?inline';
import locals from './assets/village/locals.webp?inline';
import grove from './assets/village/grove.webp?inline';
import guild from './assets/village/guild.webp?inline';
import craft from './assets/village/craft.webp?inline';
import folk from './assets/village/folk.webp?inline';
import forgeKit from './assets/village/forgeKit.webp?inline';
import forgeArm from './assets/village/forgeArm.webp?inline';
import smithTools from './assets/village/smithTools.webp?inline';
import trainingGate from './assets/village/trainingGate.webp?inline';
import streetKit from './assets/village/streetKit.webp?inline';
import villageGear from './assets/village/villageGear.webp?inline';
import { preloadVillage } from './world/village/art.js';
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
} else void startGame();

async function startGame() {
  checkBindings();
  const notify = (message: string) => {
    $('saveWarning')!.hidden = !message;
    $('saveWarning')!.textContent = message;
  };
  try {
    solo.connect(await openSave(new LocalStorageProvider(window.localStorage), notify));
  } catch {
    notify('Storage unavailable. Session only.');
  }
  const villageArt = preloadVillage({
    valley,
    road,
    cliff,
    locals,
    grove,
    guild,
    craft,
    folk,
    forgeKit,
    forgeArm,
    smithTools,
    trainingGate,
    streetKit,
    villageGear,
  });
  const displayFont = document.fonts.load('400 24px ' + DISPLAY_FONT).catch(() => {});
  const guide = $('moves');
  if (!guide) throw new Error('Missing weapon guide');
  // Italic combat text is painted on Canvas, so warm that face before the first hit.
  void document.fonts.load('italic 700 20px ' + UI_FONT).catch(() => {});
  guide.innerHTML = ARMS.map(
    (w) => '<p class="ink-card"><b>' + w.name + '  /  ' + w.art + '</b><br>' + w.tip + '</p>',
  ).join('');
  forgeHunter();
  drawSupplyGlyphs();
  bindMenus();
  bindInput();
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('coop') === '1') bindOnline();
  resize();
  prepareArena();
  syncMenu();
  panels();
  void Promise.all([villageArt, displayFont]).then(() => requestAnimationFrame(frame));
}
