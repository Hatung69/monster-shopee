import { count, stack } from './support/surface.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { hurt } from '../src/combat/damage.js';
import { chargeDamageReduction } from '../src/combat/rules.ts';
import { ARMS, chargeBlade } from '../src/content/weapons.ts';
import { drawEffects } from '../src/effects/draw.js';
import { resetHunt } from '../src/game/hunt.js';
import { createPartyMatch } from '../src/game/party-match.js';
import { tick } from '../src/game/simulation.js';
import { createMatchState, feedback, session, viewport, withMatchState } from '../src/game/state.js';
import { forgeHunter } from '../src/hunter/armor.js';
import { hunter } from '../src/hunter/draw.js';
import { motionState, sampleHunter } from '../src/hunter/motion.js';
import { press, release } from '../src/input/commands.js';
import { illustrate } from '../src/weapons/glow.js';
import { setMove } from '../src/wyvern/brain.js';
import { skeleton } from '../src/wyvern/skeleton.js';

test('Charge Blade chains two distinct sword slashes into a heavy forward shield thrust in both directions', () => {
  for (const facing of [-1, 1]) {
    withMatchState(createMatchState(), () => {
      session.weapon = 5;
      resetHunt();
      const p = session.player;
      session.boss.x = 1070;
      session.boss.f = facing;
      p.x = session.boss.x - 285 * facing;
      p.f = facing;
      setMove('wait', 30);
      session.rig = skeleton(session.boss, session.time);
      const seenMoves = new Set();
      press(facing === 1 ? 'd' : 'a');
      for (let click = 0; click < 3; click++) {
        press('primary');
        tick(1 / 60);
        release('primary');
        for (let i = 0; i < 34; i++) {
          while (feedback.hitstop > 0) tick(1 / 60);
          tick(1 / 60);
          for (const fx of feedback.fx) {
            if (fx.type === 'chargeBlade') seenMoves.add(fx.move);
          }
          if (p.action === 'rest' && p.chain > 0 && click < 2) break;
        }
      }
      release(facing === 1 ? 'd' : 'a');
      assert(seenMoves.has('slash1'), 'Combo 1 should emit slash1');
      assert(seenMoves.has('slash2'), 'Combo 2 should emit slash2');
      assert(seenMoves.has('thrust'), 'Combo 3 should emit shield thrust');
      assert(session.boss.hp < session.boss.max);
      const total = Object.values(session.stats).reduce((a, b) => a + b, 0);
      assert.equal(total, session.boss.max - session.boss.hp);

      // Verify all three combo poses are sharply distinct (downward cut, rising uppercut, forward shield push).
      const probe = (combo, frac) => {
        const h = { ...p, action: 'cbCombo', combo, duration: chargeBlade.combo[combo - 1].duration };
        h.at = h.duration * frac;
        return sampleHunter(h, false, motionState(h));
      };
      const c1 = probe(1, 0.44);
      const c2 = probe(2, 0.44);
      const c3 = probe(3, 0.44);
      assert(c1.gun > 0.25, `Combo 1 should sweep downward, got gun=${c1.gun}`);
      assert(c2.gun < -1.3 && c2.rise < -12, `Combo 2 should slash upward with a hop, got gun=${c2.gun}, rise=${c2.rise}`);
      assert(c3.nwx > 32 && c3.shield > 1.15, `Combo 3 should thrust the large shield far forward, got nwx=${c3.nwx}, shield=${c3.shield}`);
    });
  }
});

test('Charge Blade Guard drains stamina by hit weight, regens slowly while held, Guard-Breaks past threshold, and Perfect Guards', () => {
  withMatchState(createMatchState(), () => {
    session.weapon = 5;
    resetHunt();
    const p = session.player;
    session.boss.x = 1120;
    session.boss.f = 1;
    p.x = session.boss.x - 310;
    p.f = 1;
    setMove('wait', 30);
    session.rig = skeleton(session.boss, session.time);
    const startHp = p.hp;
    const bossHp = session.boss.hp;
    assert.equal(ARMS[5].secondary, 'Guard');

    // 1) Holding RMB stays in Guard continuously, drains stamina proportional to hit damage,
    //    regenerates stamina much more slowly while holding Guard, and Guard-Breaks on the next hit past threshold.
    press('secondary');
    for (let i = 0; i < 120; i++) tick(1 / 60);
    assert.equal(p.action, 'guard', 'Holding RMB should keep the shield up indefinitely');

    p.st = 100;
    hurt(12, session.boss.x);
    const lightDrain = 100 - p.st;
    assert.equal(p.hp, startHp, 'Hold-Guard should negate a light hit');
    assert.equal(p.action, 'guard', 'Hold-Guard should stay up after blocking a light hit');

    p.inv = 0;
    p.st = 100;
    hurt(40, session.boss.x);
    const heavyDrain = 100 - p.st;
    assert.equal(p.hp, startHp, 'Hold-Guard should negate a heavy hit while above threshold');
    assert(heavyDrain > lightDrain + 12, `Heavy hit should drain more stamina (${heavyDrain} vs ${lightDrain})`);

    // Stamina regenerates extremely slowly while holding Guard compared to normal rest regen (27/s).
    p.regen = 0;
    const beforeHoldRegen = p.st;
    for (let i = 0; i < 60; i++) tick(1 / 60);
    const holdGain = p.st - beforeHoldRegen;
    assert(holdGain > 0 && holdGain < 6, `Expected ultra-slow Hold-Guard regen (~3.5/s), got ${holdGain}`);

    // Once stamina drops below breakThreshold while still holding Guard, the next incoming hit shatters the shield!
    p.inv = 0;
    p.st = chargeBlade.guard.breakThreshold + 4;
    hurt(42, session.boss.x);
    assert.equal(p.hp, startHp, 'Hit that crosses threshold is still barely guarded');
    assert.equal(p.action, 'guard');
    assert(p.st <= chargeBlade.guard.breakThreshold, 'Stamina should now be past break threshold');
    p.inv = 0;
    hurt(36, session.boss.x);
    assert.equal(p.action, 'hurt', 'Next hit while still holding Guard past threshold must trigger Guard Break');
    assert(p.hp < startHp, 'Guard Break must deal staggered damage');
    assert(p.vx !== 0, 'Guard Break must knock the Hunter back');
    assert.equal(p.st, 0, 'Guard Break must empty stamina');
    assert(
      feedback.notices.some((n) => n.text === 'GUARD BREAK!'),
      'Expected GUARD BREAK! notice',
    );
    release('secondary');
    while (feedback.hitstop > 0) tick(1 / 60);
    p.hp = startHp;
    p.inv = 0;
    p.st = 100;
    p.action = 'rest';
    p.y = p.vy = p.vx = 0;

    // 2) Holding RMB through a Perfect Guard keeps the shield up in continuous guard after the counter!
    p.x = session.boss.x - 310;
    press('secondary');
    for (let i = 0; i < 6; i++) tick(1 / 60);
    assert.equal(p.action, 'guard');

    hurt(36, session.boss.x);
    assert.equal(p.hp, startHp);
    assert.equal(p.action, 'perfectCounter');
    let sawCounterFx = false;
    for (let i = 0; i < 40; i++) {
      while (feedback.hitstop > 0) tick(1 / 60);
      tick(1 / 60);
      if (feedback.fx.some((fx) => fx.type === 'chargeBlade' && fx.move === 'perfectCounter')) {
        sawCounterFx = true;
      }
      assert.notEqual(p.action, 'rest', 'Shield must not drop to rest while RMB is still held after Perfect Guard');
    }
    assert.equal(p.action, 'guard', 'Should seamlessly resume continuous guard after perfectCounter while RMB is held');
    for (let i = 0; i < 20; i++) tick(1 / 60);
    hurt(30, session.boss.x);
    assert.equal(p.hp, startHp, 'Continued guard after Perfect Guard should keep blocking incoming hits');
    release('secondary');
    while (feedback.hitstop > 0) tick(1 / 60);
    tick(1 / 60);
    assert.equal(p.action, 'rest');

    assert(sawCounterFx, 'Perfect Guard should spawn 360-degree Aegis perfectCounter VFX');
    assert(session.boss.hp < bossHp - 200, 'Perfect Guard shockwave should damage the boss');
    assert(
      session.boss.shock >= chargeBlade.guard.counterPara - 4 || session.boss.para > 0,
      `expected shockwave paralysis buildup, got shock=${session.boss.shock}`,
    );

    // 3) Verify Perfect Guard pose is distinct from LMB Combo 3 Shield Thrust (upright Aegis vs forward push).
    const thrustProbe = { ...p, action: 'cbCombo', combo: 3, duration: chargeBlade.combo[2].duration };
    thrustProbe.at = thrustProbe.duration * 0.44;
    const counterProbe = { ...p, action: 'perfectCounter', duration: chargeBlade.guard.counterDuration };
    counterProbe.at = counterProbe.duration * 0.36;
    const thrustPose = sampleHunter(thrustProbe, false, motionState(thrustProbe));
    const counterPose = sampleHunter(counterProbe, false, motionState(counterProbe));
    assert(thrustPose.nwx > counterPose.nwx + 14, 'Perfect Guard should stay centered upright instead of lunging shield forward like Combo 3');
    assert(thrustPose.lean > 0.25 && counterPose.lean < 0, 'Perfect Guard should flare upright backward while Combo 3 leans forward');

    const total = Object.values(session.stats).reduce((a, b) => a + b, 0);
    assert.equal(total, session.boss.max - session.boss.hp);
  });
});

test('SAED morphs into a giant golden axe, unleashes a 6-phial chain explosion, and builds heavy Paralysis', () => {
  withMatchState(createMatchState(), () => {
    session.weapon = 5;
    resetHunt();
    const p = session.player;
    session.boss.x = 1180;
    session.boss.f = 1;
    p.x = session.boss.x - 270;
    p.f = 1;
    setMove('wait', 30);
    session.rig = skeleton(session.boss, session.time);
    const bossHp = session.boss.hp;

    press('r');
    tick(1 / 60);
    release('r');
    assert.equal(p.action, 'saed');
    assert.equal(chargeDamageReduction(p), chargeBlade.saed.armor);

    let sawMorph = false;
    let sawAxePose = false;
    let sawSlam = false;
    const phialIndices = new Set();
    for (let i = 0; i < 160; i++) {
      while (feedback.hitstop > 0) tick(1 / 60);
      tick(1 / 60);
      const pose = sampleHunter(p, false, p.motion);
      if (pose.cbAxe) {
        sawAxePose = true;
        assert.equal(pose.shield, 0, 'Shield should merge into the giant Charge Axe during SAED');
      }
      for (const fx of feedback.fx) {
        if (fx.type !== 'chargeBlade') continue;
        if (fx.move === 'morph') sawMorph = true;
        if (fx.move === 'saedSlam') sawSlam = true;
        if (fx.move === 'saedPhial') phialIndices.add(fx.index);
      }
    }
    assert(sawMorph, 'SAED should trigger morph gear flash');
    assert(sawAxePose, 'SAED should morph the weapon into the giant Charge Axe');
    assert(sawSlam, 'SAED should trigger colossal ground slam');
    assert.equal(phialIndices.size, chargeBlade.saed.phials.count, 'SAED should detonate all 6 chain phial pillars');
    assert(session.boss.hp < bossHp - 400, 'SAED slam + chain phials should deal heavy damage');
    assert(
      session.boss.para > 0 || session.boss.shock >= 100,
      `SAED should build heavy Paralysis (shock=${session.boss.shock}, para=${session.boss.para})`,
    );
    const total = Object.values(session.stats).reduce((a, b) => a + b, 0);
    assert.equal(total, session.boss.max - session.boss.hp);
  });
});

test('Co-op checkpoints preserve active SAED chain phial eruptions and replicate Charge Blade effects', () => {
  const roster = [{ id: 0, weapon: 5 }];
  const saved = createPartyMatch(roster, 505).checkpoint();
  saved.world.boss.x = 1160;
  saved.world.boss.move = 'wait';
  saved.world.boss.d = 30;
  saved.world.party[0].hunter.x = 900;
  const match = createPartyMatch(roster, 505, saved);
  match.input(0, { kind: 'down', key: 'r' });
  match.step();
  match.input(0, { kind: 'up', key: 'r' });

  let checkpointed = false;
  for (let i = 0; i < 80; i++) {
    match.step();
    const view = match.snapshot();
    if (!view.effects.fx.some((fx) => fx.type === 'chargeBlade' && fx.move === 'saedPhial')) continue;
    const restored = createPartyMatch(roster, 505, JSON.parse(JSON.stringify(match.checkpoint())));
    for (let j = 0; j < 35; j++) {
      match.step();
      restored.step();
    }
    assert.deepEqual(restored.snapshot().stats, match.snapshot().stats);
    assert.equal(restored.snapshot().boss.hp, match.snapshot().boss.hp);
    checkpointed = true;
    break;
  }
  assert(checkpointed, 'Expected to checkpoint mid-SAED phial chain');
});

test('Charge Blade aerial plunge slams the giant horned shield downward and triggers a ground shock crater', () => {
  for (const facing of [-1, 1]) {
    withMatchState(createMatchState(), () => {
      session.weapon = 5;
      resetHunt();
      const p = session.player;
      session.boss.x = 1120;
      session.boss.f = facing;
      p.x = session.boss.x - 275 * facing;
      p.f = facing;
      setMove('wait', 30);
      session.rig = skeleton(session.boss, session.time);
      const bossHp = session.boss.hp;

      press('w');
      for (let i = 0; i < 8; i++) tick(1 / 60);
      release('w');
      assert(p.y < -40, 'Hunter should be airborne before plunging');

      press('primary');
      tick(1 / 60);
      release('primary');
      assert.equal(p.action, 'plunge');

      let sawShieldDive = false;
      let sawAir = false;
      let sawLand = false;
      for (let i = 0; i < 65; i++) {
        while (feedback.hitstop > 0) tick(1 / 60);
        tick(1 / 60);
        if (p.action === 'plunge') {
          const pose = sampleHunter(p, false, p.motion);
          assert.equal(pose.cbAxe, false, 'Shield slam plunge should stay in Sword & Shield mode');
          if (pose.shield > 1.2 && pose.shieldTilt > 1.0) sawShieldDive = true;
        }
        for (const fx of feedback.fx) {
          if (fx.type !== 'chargeBlade') continue;
          if (fx.move === 'plungeAir') sawAir = true;
          if (fx.move === 'plungeLand') sawLand = true;
        }
        if (p.action === 'rest' && p.y === 0) break;
      }
      assert(sawShieldDive, 'Aerial plunge should drive the enlarged horned shield face-down');
      assert(sawAir, 'Aerial plunge should emit downward shield-meteor VFX');
      assert(sawLand, 'Aerial plunge should emit ground shield-slam crater burst');
      assert(session.boss.hp < bossHp - 180, 'Aerial Shield Slam should hit hard');
      const total = Object.values(session.stats).reduce((a, b) => a + b, 0);
      assert.equal(total, session.boss.max - session.boss.hp);
    });
  }
});

test('Charge Blade models, icon, Morph Axe, shield aura, and all VFX render cleanly in both quality modes', () => {
  forgeHunter();
  withMatchState(createMatchState(), () => {
    session.weapon = 5;
    resetHunt();
    const p = session.player;
    const depth = stack;
    const quality = viewport.lowFX;
    try {
      for (const lowFX of [false, true]) {
        viewport.lowFX = lowFX;
        const beforeIcon = count;
        illustrate(5);
        assert(count > beforeIcon);
        assert.equal(stack, depth);

        // Render Hunter drawn, stowed, title, guarding, thrusting, and in SAED Giant Charge Axe pose.
        for (const [action, combo, frac, sheathed] of [
          ['rest', 0, 0.2, false],
          ['rest', 0, 0.2, true],
          ['cbCombo', 1, 0.42, false],
          ['cbCombo', 2, 0.42, false],
          ['cbCombo', 3, 0.42, false],
          ['guard', 0, 0.1, false],
          ['perfectCounter', 0, 0.25, false],
          ['plunge', 0, 0.35, false],
          ['saed', 0, 0.14, false],
          ['saed', 0, 0.42, false],
          ['saed', 0, 0.62, false],
        ]) {
          p.action = action;
          p.combo = combo;
          p.sheathed = sheathed;
          p.duration = action === 'saed' ? ARMS[5].duration : 0.6;
          p.at = p.duration * frac;
          hunter(p, false);
          assert.equal(stack, depth);
        }
        hunter(p, true);
        assert.equal(stack, depth);

        // Render every Charge Blade world VFX move across animation progress.
        feedback.fx = [
          { type: 'chargeBlade', move: 'slash1', x: 900, y: -60, dir: 1, life: 0.17, max: 0.34 },
          { type: 'chargeBlade', move: 'slash2', x: 900, y: -70, dir: -1, life: 0.19, max: 0.38 },
          { type: 'chargeBlade', move: 'thrust', x: 920, y: -60, dir: 1, life: 0.22, max: 0.42 },
          {
            type: 'chargeBlade',
            move: 'perfectCounter',
            x: 920,
            y: -62,
            dir: 1,
            reach: 380,
            targetX: 280,
            targetY: -20,
            life: 0.29,
            max: 0.58,
          },
          { type: 'chargeBlade', move: 'plungeAir', x: 960, y: -110, dir: 1, life: 0.19, max: 0.38 },
          { type: 'chargeBlade', move: 'plungeLand', x: 1040, y: 0, dir: 1, life: 0.27, max: 0.54 },
          { type: 'chargeBlade', move: 'morph', x: 910, y: -68, dir: 1, life: 0.18, max: 0.36 },
          { type: 'chargeBlade', move: 'saedSlam', x: 1080, y: 0, dir: 1, life: 0.33, max: 0.66 },
          { type: 'chargeBlade', move: 'saedPhial', x: 1180, y: 0, dir: 1, index: 0, life: 0.32, max: 0.64 },
          { type: 'chargeBlade', move: 'saedPhial', x: 1300, y: 0, dir: 1, index: 5, life: 0.32, max: 0.64 },
        ];
        drawEffects(-750);
        assert.equal(stack, depth);
      }
    } finally {
      viewport.lowFX = quality;
    }
  });
});
