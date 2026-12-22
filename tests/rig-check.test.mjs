import { prepareGame, stack } from './support/setup.mjs';
import test from 'node:test';
import { resize } from '../src/core/viewport.js';
import { makeWorld } from '../src/world/arenas/verdant/forest.js';
import { session } from '../src/game/state.js';
import { start } from '../src/game/encounter.js';
import { hunter } from '../src/hunter/draw.js';
import { TAU } from '../src/core/math.ts';
import assert from 'node:assert/strict';

test('Joint transforms stay finite across poses', () => {
  prepareGame();
  resize();
  makeWorld();
  let poses = 0;
  for (let i = 0; i < 6; i++)
    for (let face of [1, -1]) {
      session.weapon = i;
      session.ls = i === 1;
      start();
      const initial = stack;
      let p = session.player;
      hunter(
        {
          action: 'rest',
          at: 0,
          duration: 1,
          ls: session.ls,
          spirit: 0,
          y: 0,
          inv: 0,
          level: 0,
          weapon: session.weapon,
        },
        true,
      );
      assert.equal(stack, initial);
      for (let a of [
        'rest',
        'run',
        'sprint',
        'drink',
        'tackle',
        'charge',
        'guard',
        'slash',
        'cut',
        'pound',
        'golf',
        'twin',
        'helm',
        'rush',
        'hook',
        'mount',
        'counter',
        'dbCounter',
        'spine',
        'iai',
        'spirit',
        'set',
        'roll',
        'plunge',
        'draw',
        'loose',
        'hone',
        'meteor',
        'fan',
        'dance',
        'hurt',
        'equip',
        'stunned',
        'judgment',
        'pierce',
      ]) {
        for (let n = 0; n <= 12; n++) {
          p.at = n / 12;
          p.duration = 1;
          p.f = face;
          p.sprinting = a === 'sprint';
          p.sheathed = p.sprinting || a === 'drink';
          p.moving = a === 'run' || p.sprinting;
          p.action = p.moving ? 'rest' : a;
          p.stepPhase = p.at * TAU;
          p.sharp = 100;
          p.run = p.moving ? face * 480 : 0;
          p.y = a === 'plunge' ? -22 : 0;
          p.level = n % 4;
          p.combo = n % 4;
          p.swat = 0.17;
          hunter(p);
          poses++;
          assert.equal(stack, initial, a);
        }
      }
    }
  assert(poses >= 4800);
});
