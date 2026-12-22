import { prepareGame } from './support/setup.mjs';
import test from 'node:test';
import { resize } from '../src/core/viewport.js';
import { tickBrowser as tick } from '../src/game/browser-step.js';
import { controls, feedback, session } from '../src/game/state.js';
import { setMove } from '../src/wyvern/brain.js';
import { skeleton } from '../src/wyvern/skeleton.js';
import { makeWorld } from '../src/world/arenas/verdant/forest.js';
import { syncMenu } from '../src/ui/menus.js';
import { titleScene } from '../src/scenes/title.js';
import { start } from '../src/game/encounter.js';
import { press } from '../src/input/commands.js';
import { edge } from '../src/combat/status.js';
import { battle } from '../src/scenes/battle.js';
import { use } from '../src/hunter/equipment.js';
import { hurt } from '../src/combat/damage.js';
import { MAX_HP } from '../src/content/balance.ts';
import assert from 'node:assert/strict';

test('Every weapon, art, wall slam and trap works in either direction', () => {
  prepareGame();
  resize();

  const advance = (n) => {
    for (let i = 0; i < n; i++) {
      while (feedback.hitstop > 0) tick(1 / 60);
      tick(1 / 60);
    }
  };
  function pos(d, face = 1) {
    session.boss.x = 1070;
    session.boss.f = face;
    session.player.x = session.boss.x - d * face;
    session.player.f = face;
    setMove('wait', 5);
    session.rig = skeleton(session.boss, session.time);
  }

  // Weapon and action exercise, including both sides of the encounter
  makeWorld();
  syncMenu();
  titleScene();
  for (let i = 0; i < 6; i++) {
    session.weapon = i;
    syncMenu();
    titleScene();
    for (let facing of [-1, 1]) {
      start();
      pos(i === 4 ? 591 : 344, facing);
      advance(1);
      press('primary');
      advance(65);
      controls.keys.primary = false;
      advance(56);
      assert(session.boss.hp < session.boss.max);
      assert(edge(session.player) < 100);
      battle();
      use('t');
      advance(92);
      assert.equal(edge(session.player), 100);
      start();
      pos(i === 4 ? 624 : 382, facing);
      session.player.spirit = 2;
      press('r');
      advance(18);
      battle();
      advance(110);
      assert(session.boss.hp < session.boss.max);
      assert(session.player.artCD > 0);
      battle();
      start();
      pos(335, facing);
      press('secondary');
      advance(7);
      battle();
      if (i === 5) {
        hurt(33, session.boss.x);
        assert.equal(session.player.hp, MAX_HP);
        assert.equal(session.player.action, 'perfectCounter');
      }
      controls.keys.secondary = false;
      advance(121);
      battle();
    }
  }
  for (let facing of [-1, 1]) {
    session.weapon = 0;
    start();
    pos(335, facing);
    press('f');
    advance(42);
    battle();
    assert.equal(session.player.action, 'mount');
    press('secondary');
    advance(126);
    battle();
    assert.equal(session.boss.move, 'down');
    assert(session.stats.head > 500);
    start();
    pos(413, facing);
    press('f');
    advance(43);
    press('primary');
    advance(85);
    assert(session.stats.head > 400);
    assert.equal(session.boss.move, 'down');
    assert(session.boss.wound.head > 0);
    start();
    pos(100, facing);
    press('g');
    advance(43);
    assert(session.boss.caught);
    assert.equal(session.player.traps, 1);
    start();
    pos(350, facing);
    press(' ');
    advance(4);
    hurt(30, session.boss.x);
    assert(session.player.ward > 0);
    assert.equal(session.player.evades, 1);
    start();
    pos(218, facing);
    press('w');
    advance(17);
    use('f');
    advance(35);
    assert(session.player.vault && session.player.action === 'mount');
    press(' ');
    advance(4);
    assert.equal(session.player.action, 'rest');
  }
});
