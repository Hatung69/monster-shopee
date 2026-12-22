import { prepareGame } from './support/setup.mjs';
import test from 'node:test';
import { resize } from '../src/core/viewport.js';
import { makeWorld } from '../src/world/arenas/verdant/forest.js';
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

test('Mid-run sheathing stays foot-locked, smooth across weapons, and responsive at 144 Hz', () => {
  prepareGame();
  resize();
  makeWorld();
  for (let w = 0; w < 6; w++) {
    for (const facing of [1, -1]) {
      session.weapon = w;
      start();
      const p = session.player;
      setMove('wait', 30);
      p.x = facing > 0 ? 520 : 1580;
      p.f = facing;
      controls.keys = facing > 0 ? { d: true } : { a: true };
      controls.pending = {};
      const dt = 1 / 60;
      for (let i = 0; i < 45; i++) tick(dt);
      const drawnPose = p.motion.pose;
      assert.equal(drawnPose.stow, 0);
      assert(p.motion.gait > 0.95);
      // Heavy weapons keep both hands close to the hilt while running drawn.
      if (w === 0 || w === 3) {
        const blade = drawnPose.gun - drawnPose.lean;
        const expectedNearX = drawnPose.gx - 17 * drawnPose.size * Math.cos(blade);
        const expectedNearY = drawnPose.gy - 17 * drawnPose.size * Math.sin(blade);
        assert(Math.hypot(drawnPose.nwx - expectedNearX, drawnPose.nwy - expectedNearY) < 1);
      }

      // Trigger sheathe + sprint mid-run and verify zero foot slip and continuous stow transition.
      controls.keys.shift = true;
      let prev = drawnPose;
      let prevContact = p.motion.contact.map((v) => !!v);
      let prevX = p.x;
      let maxSlip = 0;
      let maxStowStep = 0;
      let sawIntermediateStow = false;
      for (let i = 0; i < 36; i++) {
        tick(dt);
        const q = p.motion.pose;
        const dx = abs(p.x - prevX);
        for (let j = 0; j < 2; j++) {
          if (p.motion.contact[j] && prevContact[j]) {
            maxSlip = max(maxSlip, abs(q[j ? 'fx' : 'nx'] - prev[j ? 'fx' : 'nx'] + dx));
          }
        }
        maxStowStep = max(maxStowStep, abs(q.stow - prev.stow));
        if (q.stow > 0.15 && q.stow < 0.85) sawIntermediateStow = true;
        hunter(p);
        prev = q;
        prevContact = p.motion.contact.map((v) => !!v);
        prevX = p.x;
      }
      assert(sawIntermediateStow, `weapon ${w} should smoothly pass through intermediate stow`);
      assert(maxStowStep < 0.25, `weapon ${w} stow jumped by ${maxStowStep}`);
      assert(maxSlip < 0.02, `weapon ${w} slipped by ${maxSlip} during mid-run sheathe`);
      assert(p.motion.pose.stow > 0.95);
      // Stowed weapon stays anchored to the back harness instead of drifting far away from the torso.
      const backAngle = p.motion.pose.gun - p.motion.pose.lean;
      const expectedBack = w === 4 ? -0.58 : -2.22;
      assert(abs(backAngle - expectedBack) < 0.22, `weapon ${w} back angle drifted: ${backAngle}`);
    }
  }

  // Launch and braking momentum stay active even at 144 Hz.
  for (const hz of [30, 144]) {
    session.weapon = 1;
    start();
    const p = session.player;
    setMove('wait', 30);
    p.x = 700;
    p.f = 1;
    controls.keys = { d: true };
    controls.pending = {};
    const dt = 1 / hz;
    let peakLaunch = 0;
    let peakBrake = 0;
    let maxBootJump = 0;
    let prevBoot = null;
    for (let i = 0; i < Math.round(hz * 0.45); i++) {
      tick(dt);
      peakLaunch = max(peakLaunch, p.motion.launch);
      const boot = p.motion.pose.na;
      if (prevBoot !== null) maxBootJump = max(maxBootJump, abs(boot - prevBoot));
      prevBoot = boot;
    }
    controls.keys = {};
    for (let i = 0; i < Math.round(hz * 0.35); i++) {
      tick(dt);
      peakBrake = max(peakBrake, p.motion.brake);
    }
    assert(peakLaunch > 0.25, `launch too weak at ${hz}Hz: ${peakLaunch}`);
    assert(peakBrake > 0.2, `brake too weak at ${hz}Hz: ${peakBrake}`);
    assert(maxBootJump / dt < 16, `boot pitch discontinuity at ${hz}Hz: ${maxBootJump / dt} rad/s`);
  }
});
