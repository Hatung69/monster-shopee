import { count, stack } from './support/surface.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { hurt } from '../src/combat/damage.js';
import { chargeDamageReduction, hitWeight } from '../src/combat/rules.ts';
import { ARMS, dualBlades } from '../src/content/weapons.ts';
import { drawDemonPhantom } from '../src/effects/dualblades.js';
import { drawEffects } from '../src/effects/draw.js';
import { resetHunt } from '../src/game/hunt.js';
import { createPartyMatch } from '../src/game/party-match.js';
import { tick } from '../src/game/simulation.js';
import { createMatchState, feedback, session, viewport, withMatchState } from '../src/game/state.js';
import { forgeHunter } from '../src/hunter/armor.js';
import { hunter } from '../src/hunter/draw.js';
import { motionState, sampleHunter } from '../src/hunter/motion.js';
import { press, release } from '../src/input/commands.js';
import { setMove } from '../src/wyvern/brain.js';
import { monster } from '../src/wyvern/draw.js';
import { phases } from '../src/wyvern/patterns.ts';
import { skeleton } from '../src/wyvern/skeleton.js';

test('Dual Blades chains four distinct combo attacks in both directions', () => {
  for (const facing of [-1, 1]) {
    withMatchState(createMatchState(), () => {
      session.weapon = 2;
      resetHunt();
      const p = session.player;
      session.boss.x = 1070;
      session.boss.f = facing;
      p.x = session.boss.x - 290 * facing;
      p.f = facing;
      setMove('wait', 30);
      session.rig = skeleton(session.boss, session.time);
      const seenCombos = new Set();
      const sawHeavyFinisher = { value: false };
      press(facing === 1 ? 'd' : 'a');
      press('primary');
      for (let i = 0; i < 140 && seenCombos.size < 4; i++) {
        while (feedback.hitstop > 0) tick(1 / 60);
        tick(1 / 60);
        if (p.action === 'twin') seenCombos.add(p.combo);
        if (feedback.fx.some((fx) => fx.type === 'dualBlades' && fx.move === 'slash' && fx.heavy)) {
          sawHeavyFinisher.value = true;
        }
      }
      release('primary');
      release(facing === 1 ? 'd' : 'a');
      for (let i = 0; i < 35; i++) {
        while (feedback.hitstop > 0) tick(1 / 60);
        tick(1 / 60);
        if (feedback.fx.some((fx) => fx.type === 'dualBlades' && fx.move === 'slash' && fx.heavy)) {
          sawHeavyFinisher.value = true;
        }
      }
      assert.deepEqual([...seenCombos].sort(), [1, 2, 3, 4]);
      assert(sawHeavyFinisher.value, 'Combo 4 should trigger its heavy finisher slash effect');
      assert(session.boss.hp < session.boss.max);
      const total = Object.values(session.stats).reduce((a, b) => a + b, 0);
      assert.equal(total, session.boss.max - session.boss.hp);

      // Verify all four combos have sharply distinct trajectories and silhouettes.
      const probePose = (combo, frac) => {
        const probe = { ...p, action: 'twin', combo, duration: dualBlades.combo[combo - 1].duration };
        probe.at = probe.duration * frac;
        return sampleHunter(probe, false, motionState(probe));
      };
      const c1 = probePose(1, 0.45);
      const c2 = probePose(2, 0.45);
      const c3 = probePose(3, 0.28);
      const c4Flip = probePose(4, 0.25);
      const c4Slam = probePose(4, 0.68);
      assert.equal(c1.rise, 0);
      assert(c2.rise < -30, `Combo 2 should leap high skyward, got rise=${c2.rise}`);
      assert(c3.gx * c3.nwx < 0, 'Combo 3 should extend blades wide to opposite sides');
      assert(c4Flip.spin > 1 && c4Flip.rise < -20, 'Combo 4 should somersault in mid-air before slamming');
      assert(c4Slam.lean > 0.5, 'Combo 4 slam should finish with a deep forward X-cleave');
      assert.equal(new Set([c1, c2, c3, c4Slam].map((q) => Math.round(q.gun * 10))).size, 4);
    });
  }
});

test('Shrouded Counter negates damage and shreds continuously across the Wyvern upper body from either end', () => {
  for (const side of ['head', 'tail']) {
    for (const tailBroken of [false, true]) {
      withMatchState(createMatchState(), () => {
        session.weapon = 2;
        resetHunt();
        const p = session.player;
        session.boss.x = 1070;
        session.boss.f = 1;
        session.boss.broken.tail = tailBroken;
        setMove('wait', 30);
        session.rig = skeleton(session.boss, session.time);
        p.x = side === 'head' ? session.boss.x - 310 : session.boss.x + 310;
        p.f = side === 'head' ? 1 : -1;
        const startHp = p.hp;
        const bossHp = session.boss.hp;
        press('secondary');
        tick(1 / 60);
        release('secondary');
        assert.equal(p.action, 'dbCounter');

        hurt(32, session.boss.x);
        assert.equal(p.hp, startHp);
        assert.equal(p.action, 'spine');
        assert.equal(p.level, side === 'head' ? 1 : 2);
        assert(feedback.fx.some((fx) => fx.type === 'dualBlades' && fx.move === 'counter'));

        let minY = 0;
        let minX = p.x;
        let maxX = p.x;
        let spinCuts = 0;
        let sawHeavyCut = false;
        const counted = new Set();
        for (let i = 0; i < 110 && p.action === 'spine'; i++) {
          while (feedback.hitstop > 0) tick(1 / 60);
          tick(1 / 60);
          minY = Math.min(minY, p.y);
          minX = Math.min(minX, p.x);
          maxX = Math.max(maxX, p.x);
          for (const fx of feedback.fx) {
            if (fx.type === 'dualBlades' && fx.move === 'spinCut' && !counted.has(fx)) {
              counted.add(fx);
              spinCuts++;
              if (fx.heavy) sawHeavyCut = true;
            }
          }
        }
        assert.equal(p.action, 'rest');
        assert.equal(p.y, 0);
        assert(minY < -80, `Hunter should vault over Wyvern spine, got minY=${minY}`);
        assert(maxX - minX > 320, `Hunter should travel across the upper body, span=${maxX - minX}`);
        assert.equal(spinCuts, dualBlades.spine.hits);
        assert(sawHeavyCut);
        assert(session.boss.hp < bossHp - 350);
        const total = Object.values(session.stats).reduce((a, b) => a + b, 0);
        assert.equal(total, session.boss.max - session.boss.hp);
      });
    }
  }
});

test('Demon Dance unleashes continuous flurry hits and a crimson X-finisher across both quality modes', () => {
  forgeHunter();
  for (const facing of [-1, 1]) {
    withMatchState(createMatchState(), () => {
      session.weapon = 2;
      resetHunt();
      const p = session.player;
      session.boss.x = 1070;
      session.boss.f = facing;
      p.x = session.boss.x - 260 * facing;
      p.f = facing;
      setMove('wait', 30);
      session.rig = skeleton(session.boss, session.time);

      press('r');
      tick(1 / 60);
      release('r');
      assert.equal(p.action, 'dance');
      assert.equal(ARMS[2].art, 'Demon Dance');
      assert(feedback.fx.some((fx) => fx.type === 'dualBlades' && fx.move === 'demonStart'));

      const flurries = new Set();
      let finishers = 0;
      const seenFinisher = new Set();
      const depth = stack;
      const quality = viewport.lowFX;
      for (let i = 0; i < 150 && p.action === 'dance'; i++) {
        while (feedback.hitstop > 0) tick(1 / 60);
        tick(1 / 60);
        for (const fx of feedback.fx) {
          if (fx.type === 'dualBlades' && fx.move === 'flurry') flurries.add(fx);
          if (fx.type === 'dualBlades' && fx.move === 'xFinisher' && !seenFinisher.has(fx)) {
            seenFinisher.add(fx);
            finishers++;
          }
        }
        if (i % 12 === 0) {
          for (const lowFX of [false, true]) {
            viewport.lowFX = lowFX;
            drawEffects();
            hunter(p);
            assert.equal(stack, depth);
          }
        }
      }
      viewport.lowFX = quality;
      assert.equal(flurries.size, dualBlades.dance.flurryHits);
      assert.equal(finishers, 1);
      assert(session.boss.hp < session.boss.max - 450);
      const total = Object.values(session.stats).reduce((a, b) => a + b, 0);
      assert.equal(total, session.boss.max - session.boss.hp);
    });
  }
});

test('Demon Dance grants super armor, strikes behind the Hunter, and uses softer Dual Blades hitstop/shake', () => {
  withMatchState(createMatchState(), () => {
    session.weapon = 2;
    resetHunt();
    const p = session.player;
    session.boss.x = 1070;
    session.boss.f = 1;
    // Place the Hunter facing AWAY from the Wyvern to verify 360-degree front+back Demon Dance hits.
    p.x = session.boss.x - 160;
    p.f = -1;
    setMove('wait', 30);
    session.rig = skeleton(session.boss, session.time);
    press('r');
    tick(1 / 60);
    release('r');
    p.f = -1;
    assert.equal(p.action, 'dance');
    assert.equal(chargeDamageReduction(p), dualBlades.dance.armor);

    // Absorb a Wyvern strike with super armor: reduced damage, no flinch, zero knockback.
    const hpBefore = p.hp;
    hurt(30, session.boss.x);
    assert.equal(p.action, 'dance');
    assert.equal(p.hp, hpBefore - Math.round(30 * (1 - dualBlades.dance.armor)));
    assert.equal(p.vx, 0);
    assert.equal(p.vy, 0);

    // Step until the first Demon Dance hit connects BEHIND the Hunter and check scaled shake/hitstop.
    const bossHp = session.boss.hp;
    let firstLoss = 0;
    let hitShake = 0;
    let hitStop = 0;
    for (let i = 0; i < 40 && !firstLoss; i++) {
      tick(1 / 60);
      if (session.boss.hp < bossHp) {
        firstLoss = bossHp - session.boss.hp;
        hitShake = feedback.shake;
        hitStop = feedback.hitstop;
      }
    }
    assert(firstLoss > 0, 'Demon Dance should hit the Wyvern even behind the Hunter');
    const full = hitWeight(firstLoss);
    assert(Math.abs(hitShake - full.shake * dualBlades.feel.shakeScale) < 0.05);
    assert(Math.abs(hitStop - full.stop * dualBlades.feel.stopScale) < 0.002);

    // Armor expires during final recovery tail.
    p.at = p.duration * (dualBlades.dance.armorEnd + 0.02);
    assert.equal(chargeDamageReduction(p), 0);
  });
});

test('Demon Dance spawns varied non-fixed slash seeds and renders the expanding ghost demon phantom cleanly', () => {
  forgeHunter();
  withMatchState(createMatchState(), () => {
    session.weapon = 2;
    resetHunt();
    const p = session.player;
    const depth = stack;
    const quality = viewport.lowFX;
    const seenSeeds = new Set();
    try {
      press('r');
      tick(1 / 60);
      release('r');
      for (let i = 0; i < 95 && p.action === 'dance'; i++) {
        while (feedback.hitstop > 0) tick(1 / 60);
        tick(1 / 60);
        for (const fx of feedback.fx) {
          if (fx.type === 'dualBlades' && fx.move === 'flurry' && fx.seed != null) {
            seenSeeds.add(fx.seed);
          }
        }
      }
      assert(seenSeeds.size >= 4, `expected varied flurry seeds, got ${seenSeeds.size}`);

      // Verify ghost demon phantom emerges, grows, and fades out after its window in both quality modes.
      for (const lowFX of [false, true]) {
        viewport.lowFX = lowFX;
        p.action = 'dance';
        p.duration = ARMS[2].duration;
        for (const frac of [0.08, 0.32, 0.58]) {
          p.at = p.duration * frac;
          const pose = sampleHunter(p, false, motionState(p));
          const before = count;
          drawDemonPhantom(p, pose);
          assert.equal(stack, depth);
          assert(count > before, `expected demon phantom draw at u=${frac}`);
        }
        p.at = p.duration * 0.85;
        const afterBefore = count;
        drawDemonPhantom(p, sampleHunter(p, false, motionState(p)));
        assert.equal(stack, depth);
        assert.equal(count, afterBefore, 'demon phantom should vanish cleanly before skill end');
      }
    } finally {
      viewport.lowFX = quality;
    }
  });
});

test('Co-op snapshots replicate Dual Blades counter spine shred and Demon Dance effects', () => {
  const roster = [{ id: 0, weapon: 2 }];
  const saved = createPartyMatch(roster, 209).checkpoint();
  const { boss, party } = saved.world;
  Object.assign(boss, { move: 'stomp', d: 1, t: phases.stomp.impact - 0.005, land: false });
  party[0].hunter.x = boss.x - 160;
  const match = createPartyMatch(roster, 209, saved);
  match.input(0, { kind: 'down', key: 'secondary' });
  match.step();
  const after = match.snapshot();
  assert.equal(after.hunters[0].action, 'spine');
  assert(after.effects.fx.some((fx) => fx.type === 'dualBlades' && fx.move === 'counter'));
});

test('Dual Blades venom drip and poisoned Wyvern mouth drool render cleanly across quality modes', () => {
  forgeHunter();
  withMatchState(createMatchState(), () => {
    session.weapon = 2;
    resetHunt();
    const p = session.player;
    const b = session.boss;
    const depth = stack;
    const quality = viewport.lowFX;
    try {
      for (const lowFX of [false, true]) {
        viewport.lowFX = lowFX;
        for (const t of [0.15, 0.55, 0.85]) {
          session.time = t;
          // Drawn & title Dual Blades render venom coat and gravity drips cleanly.
          p.sheathed = false;
          hunter(p, false);
          assert.equal(stack, depth);
          hunter(p, true);
          assert.equal(stack, depth);
          // Poisoned Wyvern mouth drools across normal and open-jaw states (intact & broken head).
          for (const broken of [false, true]) {
            b.broken.head = broken;
            b.poison = 6;
            b.move = broken ? 'roar' : 'wait';
            b.t = broken ? b.d * 0.45 : 0;
            const rig = skeleton(b, session.time);
            monster(rig, b);
            assert.equal(stack, depth);
          }
        }
      }
    } finally {
      viewport.lowFX = quality;
    }
  });
});

test('Dual Blades Spiral Drill Plunge spins rapidly, scores multi-hit descent, and renders cleanly', () => {
  forgeHunter();
  const depth = stack;
  const quality = viewport.lowFX;
  try {
    for (const facing of [1, -1]) {
      withMatchState(createMatchState(), () => {
        session.weapon = 2;
        resetHunt();
        const p = session.player;
        session.boss.x = 1070;
        session.boss.f = facing;
        p.x = session.boss.x - facing * 265;
        p.f = facing;
        setMove('wait', 30);
        session.rig = skeleton(session.boss, session.time);
        const startHp = session.boss.hp;

        press('w');
        for (let i = 0; i < 11; i++) tick(1 / 60);
        release('w');
        assert(p.y < -60);
        press('primary');
        tick(1 / 60);
        release('primary');
        assert.equal(p.action, 'plunge');

        let sawSpinPose = false;
        let sawAir = false;
        let sawLand = false;
        let maxHits = 0;
        for (let i = 0; i < 42; i++) {
          while (feedback.hitstop > 0) tick(1 / 60);
          tick(1 / 60);
          if (p.action === 'plunge') {
            const pose = sampleHunter(p, false, p.motion);
            if (pose.spin > 0 && pose.tuck > 0) sawSpinPose = true;
            maxHits = Math.max(maxHits, p.hits || 0);
          }
          for (const fx of feedback.fx) {
            if (fx.type !== 'dualBlades') continue;
            if (fx.move === 'plungeAir') sawAir = true;
            if (fx.move === 'plungeLand') sawLand = true;
          }
          for (const lowFX of [false, true]) {
            viewport.lowFX = lowFX;
            hunter(p, false);
            drawEffects();
            assert.equal(stack, depth);
          }
        }
        assert(sawSpinPose, 'expected Dual Blades plunge corkscrew spin pose');
        assert(sawAir, 'expected Dual Blades plungeAir spiral tornado FX');
        assert(sawLand, 'expected Dual Blades plungeLand X-slash FX');
        assert(maxHits >= 2, `expected multi-hit spiral descent, got ${maxHits}`);
        assert(session.boss.hp < startHp, 'expected Dual Blades plunge to damage Wyvern');
        assert.equal(
          Object.values(session.stats).reduce((a, b) => a + b, 0),
          startHp - session.boss.hp,
        );
      });
    }
  } finally {
    viewport.lowFX = quality;
  }
});
