import assert from 'node:assert/strict';
import test from 'node:test';
import * as surface from './support/surface.mjs';
import { prepareGame, stack } from './support/setup.mjs';
import { $, canvas } from '../src/core/canvas.js';
import { resize } from '../src/core/viewport.js';
import { start } from '../src/game/encounter.js';
import { feedback, session, viewport } from '../src/game/state.js';
import { resetQualityMonitor, updateQuality } from '../src/game/loop.js';
import { graphicsKey, loadGraphicsQuality, saveGraphicsQuality } from '../src/game/settings.ts';
import { battle } from '../src/scenes/battle.js';
import { villageScene } from '../src/scenes/village.js';
import { enterVillage } from '../src/ui/village.js';

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
  };
}

test('Graphics quality persists cleanly and falls back to auto on invalid values', () => {
  const store = memoryStorage();
  assert.equal(loadGraphicsQuality(store), 'auto');
  saveGraphicsQuality('reduced', store);
  assert.equal(store.getItem(graphicsKey), 'reduced');
  assert.equal(loadGraphicsQuality(store), 'reduced');

  store.setItem(graphicsKey, 'ultra');
  assert.equal(loadGraphicsQuality(store), 'auto');
});

test('Auto quality lowers on sustained slow frames, defers resize during hitstop, and resets on manual switch', () => {
  prepareGame();
  viewport.quality = 'auto';
  viewport.lowFX = false;
  resetQualityMonitor();
  globalThis.devicePixelRatio = 2;
  globalThis.innerWidth = 1920;
  globalThis.innerHeight = 1080;
  resize();
  const fullWidth = canvas.width;

  feedback.hitstop = 0.08;
  for (let i = 0; i < 32; i++) updateQuality(55);
  assert.equal(viewport.lowFX, true);
  assert.equal(canvas.width, fullWidth, 'resize waits until hitstop finishes');
  assert.equal($('effectsStatus').textContent, 'Auto active: Reduced');

  feedback.hitstop = 0;
  updateQuality(16);
  assert(canvas.width < fullWidth, 'deferred resize applies after hitstop clears');

  // Switching back to auto after a manual reset starts from a clean load average.
  viewport.lowFX = false;
  resetQualityMonitor();
  updateQuality(55);
  assert.equal(viewport.lowFX, false);
});

test('Reduced graphics cuts canvas pixels and draw calls in both Battle and Hunter Village while keeping save/end balanced', () => {
  prepareGame();
  globalThis.devicePixelRatio = 2;
  globalThis.innerWidth = 1920;
  globalThis.innerHeight = 1080;

  // Measure Battle scene under heavy combat VFX, weather and scars.
  start();
  feedback.storm = 0.8;
  feedback.flare = 0.2;
  for (let i = 0; i < 40; i++) {
    feedback.scars.push({ x: 400 + i * 25, size: 110, burn: i % 3 === 0, t: 0.4, seed: i + 1 });
  }
  for (let i = 0; i < 140; i++) {
    feedback.fx.push({
      type: i % 2 === 0 ? 'dust' : 'spark',
      x: 500 + (i % 15) * 30,
      y: -20 - (i % 7) * 12,
      vx: 20,
      vy: -30,
      life: 0.3,
      max: 0.5,
      size: 8,
      color: '#ffdd88',
      angle: 0.2,
    });
  }
  feedback.fx.push({
    type: 'cross',
    x: 800,
    y: -60,
    life: 0.2,
    max: 0.3,
    size: 45,
    color: '#ff9944',
    angle: 0.4,
  });

  viewport.quality = 'full';
  viewport.lowFX = false;
  resize();
  const fullBattlePixels = canvas.width * canvas.height;
  const beforeFullBattle = surface.count;
  battle();
  const fullBattleDraws = surface.count - beforeFullBattle;
  assert.equal(stack, 0);

  viewport.quality = 'reduced';
  viewport.lowFX = true;
  resize();
  const reducedBattlePixels = canvas.width * canvas.height;
  const beforeReducedBattle = surface.count;
  battle();
  const reducedBattleDraws = surface.count - beforeReducedBattle;
  assert.equal(stack, 0);

  assert(
    reducedBattlePixels <= fullBattlePixels * 0.45,
    `Expected Reduced battle pixels (${reducedBattlePixels}) to drop well below Full (${fullBattlePixels})`,
  );
  assert(
    reducedBattleDraws <= fullBattleDraws * 0.65,
    `Expected Reduced battle draw calls (${reducedBattleDraws}) to drop well below Full (${fullBattleDraws})`,
  );

  // Measure Hunter Village scene.
  session.mode = 'title';
  viewport.titlePage = 'home';
  enterVillage();
  viewport.quality = 'full';
  viewport.lowFX = false;
  resize();
  const fullVillagePixels = canvas.width * canvas.height;
  const beforeFullVillage = surface.count;
  villageScene();
  const fullVillageDraws = surface.count - beforeFullVillage;
  assert.equal(stack, 0);

  viewport.quality = 'reduced';
  viewport.lowFX = true;
  resize();
  const reducedVillagePixels = canvas.width * canvas.height;
  const beforeReducedVillage = surface.count;
  villageScene();
  const reducedVillageDraws = surface.count - beforeReducedVillage;
  assert.equal(stack, 0);

  assert(
    reducedVillagePixels <= fullVillagePixels * 0.4,
    `Expected Reduced village pixels (${reducedVillagePixels}) to drop well below Full (${fullVillagePixels})`,
  );
  assert(
    reducedVillageDraws <= fullVillageDraws * 0.75,
    `Expected Reduced village draw calls (${reducedVillageDraws}) to drop well below Full (${fullVillageDraws})`,
  );

  // Restore defaults for any subsequent tests.
  globalThis.devicePixelRatio = 1;
  globalThis.innerWidth = 1366;
  globalThis.innerHeight = 768;
  viewport.quality = 'auto';
  viewport.lowFX = false;
  resize();
});
