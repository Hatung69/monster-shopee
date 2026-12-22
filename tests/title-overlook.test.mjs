import { prepareGame, stack } from './support/setup.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARMS } from '../src/content/weapons.ts';
import { main, setTarget } from '../src/core/canvas.js';
import { resize } from '../src/core/viewport.js';
import { prepareArena } from '../src/game/arena.js';
import { tickBrowser } from '../src/game/browser-step.js';
import { start } from '../src/game/encounter.js';
import {
  controls,
  createMatchState,
  feedback,
  session,
  viewport,
  withMatchState,
} from '../src/game/state.js';
import { titleScene } from '../src/scenes/title.js';
import { openPage } from '../src/ui/navigation.js';
import { syncMenu } from '../src/ui/menus.js';
import { smithy } from '../src/weapons/model.js';
import { wyvernView } from '../src/wyvern/view.js';

test('The solo entrance frames the arena before the hunt clock and actors advance', () => {
  prepareGame();
  resize();
  withMatchState(createMatchState(), () => {
    start();
    const actors = () => [session.player, session.boss];
    const before = structuredClone(actors());
    viewport.huntIntro = true;
    try {
      for (let i = 0; i < 30; i++) tickBrowser(0.033);
      assert.deepEqual(actors(), before);
      assert.equal(session.elapsed, 0);
      assert.ok(viewport.cam.gy > 0);
    } finally {
      viewport.huntIntro = false;
    }
    tickBrowser(0.016);
    assert.ok(session.elapsed > 0);
  });
});

test('Home always draws the Great Sword overlook without changing the loadout or combat', (t) => {
  prepareGame();
  resize();
  prepareArena();
  const dragon = t.mock.method(wyvernView, 'titleBoss');
  const images = new Set();
  const surface = Object.create(main);
  surface.drawImage = (image, ...args) => {
    images.add(image);
    main.drawImage(image, ...args);
  };
  t.after(() => setTarget(main));
  for (const lowFX of [false, true]) {
    viewport.lowFX = lowFX;
    for (const weapon of ARMS.keys()) {
      session.weapon = weapon;
      syncMenu();
      for (const at of [0, 1, 1.38, 1.55, 1.75, 2.35, 2.9, 3.4, 4.19, 4.6]) {
        session.time = at;
        const before = structuredClone({ session, controls, feedback });
        const depth = stack;
        images.clear();
        dragon.mock.resetCalls();
        setTarget(surface);
        titleScene();
        setTarget(main);
        assert.equal(dragon.mock.callCount(), 0);
        assert.ok(images.has(smithy[0].skin));
        if (weapon !== 0) assert.ok(!images.has(smithy[weapon].skin));
        assert.equal(stack, depth);
        assert.deepEqual({ session, controls, feedback }, before);
      }
    }
  }
  openPage('board');
  tickBrowser(0.016);
  openPage('home');
  assert.equal(viewport.titleSince, session.time);
  session.paused = true;
  tickBrowser(0.016);
  assert.equal(session.time, viewport.titleSince);
});
