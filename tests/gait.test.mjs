import { prepareGame } from './support/setup.mjs';
import test from 'node:test';
import { resize } from '../src/core/viewport.js';
import { makeWorld } from '../src/world/forest.js';
import { start } from '../src/game/encounter.js';
import { controls, session } from '../src/game/state.js';
import { animateHunter, motionState, poseFields } from '../src/hunter/motion.js';
import { abs, max } from '../src/core/math.ts';
import { setMove } from '../src/wyvern/brain.js';
import { tickBrowser as tick } from '../src/game/browser-step.js';
import { hunter } from '../src/hunter/draw.js';
import { LEFT } from '../src/content/balance.ts';
import { press } from '../src/input/commands.js';
import { finish } from '../src/game/finish.js';
import assert from 'node:assert/strict';

test('Feet, landings, turns and motion at 30 to 144 Hz', () => {
  prepareGame();
  resize();
  makeWorld();
  for (const hz of [30, 60, 120, 144])
    for (let sprint of [false, true]) {
      let mslip = 0,
        du = 0,
        peak = 0,
        samples = 0,
        speed = sprint ? 665 : 337;
      for (let facing of [1, -1]) {
        start();
        let p = session.player;
        const dt = 1 / hz;
        p.f = facing;
        p.x = facing > 0 ? 300 : 1800;
        p.sheathed = sprint;
        p.moving = true;
        p.sprinting = sprint;
        p.run = speed * facing;
        const m = (p.motion = motionState(p));
        let prev = null,
          contact = [false, false];
        for (let i = 0; i < 1.93 * hz; i++) {
          session.time += dt;
          p.x += p.run * dt;
          animateHunter(p, dt);
          let q = m.pose;
          for (const key of poseFields) assert(Number.isFinite(q[key]), key);
          if (prev && i > hz * 0.6) {
            for (let j = 0; j < 2; j++) {
              if (m.contact[j] && contact[j]) {
                let slip = abs(q[j ? 'fx' : 'nx'] - prev[j ? 'fx' : 'nx'] + speed * dt);
                mslip = max(mslip, slip);
                du += slip;
                samples++;
              }
            }
            peak = max(peak, abs(q.waist - prev.waist));
          }
          contact = m.contact.map((v) => !!v);
          prev = q;
        }
        assert(samples > 0);
        for (let i = 0; i < hz * 0.4; i++) {
          session.time += dt;
          p.run = 0;
          animateHunter(p, dt);
        }
        assert(m.gait < 0.002);
        assert(abs(m.pose.ny + 7.65) < 0.1);
      }

      assert(mslip < 0.02);
    }
  for (let hz of [30, 60, 120]) {
    for (let w = 0; w < 6; w++) {
      session.weapon = w;
      start();
      session.player.x = 900;
      session.boss.x = 1400;
      setMove('wait', 15);
      const frame = () => {
        tick(1 / hz);
        let q = session.player.motion.pose;
        if (!q) return;
        for (let key of poseFields) assert(Number.isFinite(q[key]), key);
        hunter(session.player);
      };
      controls.keys.d = true;
      controls.keys.shift = true;
      for (let j = 0; j < hz * 0.5; j++) frame();
      assert(session.player.motion.gait > 0.95);
      controls.keys.a = true;
      controls.keys.d = false;
      for (let j = 0; j < hz * 0.33; j++) frame();
      assert.equal(session.player.f, -1);
      session.player.x = LEFT;
      for (let j = 0; j < hz * 0.5; j++) frame();
      assert(session.player.motion.gait < 0.01);
      controls.keys = {};
      controls.pending = {};
      press(' ');
      frame();
      assert.equal(session.player.action, 'roll');
      for (let i = 0; i < hz; i++) frame();
      assert.equal(session.player.action, 'rest');
      assert.equal(session.player.motion.pose.spin, 0);
      press('w');
      frame();
      for (let i = 0; i < hz * 1.18; i++) frame();
      assert.equal(session.player.y, 0);
      assert(session.player.motion.impact > 0);
      assert(Math.abs(session.player.motion.pose.ny + 7.65) < 1);
      if (w % 2 === 0) {
        session.boss.hp = 0;
        finish(true);
      } else {
        session.player.hp = 0;
        finish(false);
      }
      for (let i = 0; i < 2.5 * hz; i++) frame();
      assert.equal(session.mode, 'result');
    }
  }
});
