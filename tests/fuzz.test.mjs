import { prepareGame } from './support/setup.mjs';
import test from 'node:test';
import { resize } from '../src/core/viewport.js';
import { tickBrowser as tick } from '../src/game/browser-step.js';
import { controls, session, viewport } from '../src/game/state.js';
import { floor, seeded } from '../src/core/math.ts';
import { makeWorld } from '../src/world/arenas/verdant/forest.js';
import { start } from '../src/game/encounter.js';
import { MAX_HP } from '../src/content/balance.ts';
import { press } from '../src/input/commands.js';
import { damage } from '../src/combat/damage.js';
import { zones } from '../src/combat/zones.js';
import { poseFields } from '../src/hunter/motion.js';
import { battle } from '../src/scenes/battle.js';
import assert from 'node:assert/strict';

test('Twenty-four simulated fights conserve HP and finish with finite poses', () => {
  prepareGame();
  resize();

  let R = seeded(7308),
    kinds = new Set(),
    ai = new Set();
  makeWorld();
  for (let run = 0; run < 24; run++) {
    session.weapon = run % 6;
    start();
    let hp = session.boss.max;
    for (let i = 0; i < 3500 && session.mode !== 'result'; i++) {
      let p = session.player,
        b = session.boss;
      if (session.mode === 'play') {
        if (i % 150 === 1 && p.hp < 80) {
          p.hp = MAX_HP;
          p.trail = MAX_HP;
        }
        if (i % 11 === 0) {
          let inputs = [
            'primary',
            'primary',
            'secondary',
            'f',
            ' ',
            'shift',
            'r',
            'w',
            'd',
            'a',
            'd',
            'e',
            't',
            'q',
            'tab',
            'x',
            'primary',
            'g',
            'primary',
            'primary',
            'secondary',
            'w',
            'r',
            'secondary',
            'primary',
            'primary',
          ];
          let key = inputs[floor(R(0, inputs.length))];
          for (let h in controls.keys) if (R() > 0.38) controls.keys[h] = false;
          press(key);
        }
        if (i % 81 === 0 && b.hp > b.max * 0.09) {
          damage(zones()[0], floor(R(18, 552)), 'pound');
        }
        kinds.add(p.action);
        ai.add(b.move);
      }
      tick(R(0.01, 0.05));
      if (p.motion.pose) {
        const pose = p.motion.pose;
        for (const k of poseFields) assert(Number.isFinite(pose[k]), p.action + ' ' + k);
      }
      if (i % 108 === 0) battle();
      let sum = Object.values(session.stats).reduce((a, b) => a + b, 0);
      assert.equal(sum, b.max - b.hp);
      assert(b.hp <= hp && p.hp >= 0 && p.hp <= MAX_HP && b.hp >= 0);
      assert(
        Number.isFinite(
          b.x +
            b.y +
            p.x +
            p.y +
            session.rig.hy +
            session.rig.cy +
            viewport.cam.base +
            viewport.cam.z +
            p.level +
            p.st,
        ),
      );
      hp = b.hp;
    }
  }
  assert(kinds.size >= 15, 'Exercise a wide range of hunter actions');
  assert(ai.size >= 8, 'Exercise a wide range of wyvern actions');
});
