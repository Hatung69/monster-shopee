import { stack } from './support/surface.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { hurt } from '../src/combat/damage.js';
import { hitWeight } from '../src/combat/rules.ts';
import { longSword, swings } from '../src/content/weapons.ts';
import { drawEffects } from '../src/effects/draw.js';
import { resetHunt } from '../src/game/hunt.js';
import { createPartyMatch } from '../src/game/party-match.js';
import { tick } from '../src/game/simulation.js';
import { createMatchState, feedback, session, viewport, withMatchState } from '../src/game/state.js';
import { longSwordBlade } from '../src/hunter/motion.js';
import { press, release } from '../src/input/commands.js';
import { skeleton } from '../src/wyvern/skeleton.js';
import { setMove } from '../src/wyvern/brain.js';
import { phases } from '../src/wyvern/patterns.ts';

test('Long Sword effects follow mirrored strikes and add no delayed damage', () => {
  for (const facing of [-1, 1]) {
    withMatchState(createMatchState(), () => {
      session.weapon = 1;
      resetHunt();
      const p = session.player;
      function setDistance(distance) {
        session.boss.x = 1070;
        session.boss.f = facing;
        p.x = session.boss.x - distance * facing;
        p.f = facing;
        setMove('wait', 30);
        session.rig = skeleton(session.boss, session.time);
      }
      function use(key) {
        press(key);
        tick(1 / 60);
        release(key);
      }
      function until(condition) {
        for (let i = 0; i < 360 && !condition(); i++) tick(1 / 60);
        assert(condition());
      }
      const effects = (move) => feedback.fx.filter((fx) => fx.type === 'longSword' && fx.move === move);

      setDistance(326);
      p.spiritHits = 2;
      const hp = session.boss.hp;
      use('primary');
      until(() => effects('round').length > 0);
      const [round] = effects('round');
      assert.equal(round.dir, facing);
      assert.equal(round.level, 1);
      assert(round.levelUp);
      assert.equal(p.spirit, 1);
      assert(session.boss.hp < hp);
      const impact = hitWeight(hp - session.boss.hp);
      assert.equal(feedback.shake, impact.shake * longSword.roundslash.shakeScale);
      assert.equal(feedback.punch, impact.shake * 0.0024);
      assert.equal(feedback.hitstop, impact.stop);
      const head = p.motion.bladeTrail.points.at(-1);
      const tip = longSwordBlade(p.motion.pose);
      assert(Math.abs(head.x - (p.x + facing * tip.x)) < 0.001);
      assert(Math.abs(head.y - (p.y + tip.y)) < 0.001);
      assert(p.motion.bladeTrail.points.length > 3);
      until(() => p.action === 'rest');
      assert.equal(effects('round').length, 1);

      setDistance(330);
      use('secondary');
      assert.equal(p.action, 'counter');
      assert.equal(feedback.iaiCut, null);
      const beforeIai = { x: p.x, hp: p.hp };
      hurt(24, session.boss.x);
      assert.equal(p.hp, beforeIai.hp);
      assert.equal(p.action, 'iai');
      assert.equal(p.spirit, 2);
      assert.equal(effects('iai').length, 1);
      assert.equal(effects('iai')[0].dir, facing);
      assert.deepEqual(feedback.iaiCut, {
        x: effects('iai')[0].cutX,
        y: effects('iai')[0].cutY,
        life: longSword.iai.screenCutTime,
      });
      const time = session.time;
      tick(1 / 60);
      assert.equal(session.time, time);
      assert.equal(feedback.iaiCut.life, longSword.iai.screenCutTime - 1 / 60);
      const hpAfterIai = session.boss.hp;
      const life = effects('iai')[0].life;
      const quality = viewport.lowFX;
      const depth = stack;
      for (const lowFX of [false, true]) {
        viewport.lowFX = lowFX;
        drawEffects();
        assert.equal(stack, depth);
      }
      viewport.lowFX = quality;
      assert.equal(effects('iai')[0].life, life);
      until(() => p.action === 'rest');
      assert.equal(feedback.iaiCut, null);
      assert(Math.abs((p.x - beforeIai.x) * facing - longSword.iai.dashDistance) < 0.001);
      assert.equal(session.boss.hp, hpAfterIai);

      setDistance(382);
      const castSpirit = facing === 1 ? 3 : 1;
      p.spirit = castSpirit;
      p.spiritHits = 2;
      use('r');
      assert.equal(p.spirit, castSpirit);
      until(() => p.at / p.duration >= longSword.helm.dive - 0.07);
      const backswing = longSwordBlade(p.motion.pose);
      assert(backswing.x < -125);
      until(() => effects('dive').length > 0);
      assert(p.y < 0);
      assert.equal(effects('dive')[0].level, castSpirit);
      until(() => effects('helm').length > 0);
      assert.equal(effects('dive').length, 1);
      assert.equal(effects('helm')[0].dir, facing);
      assert.equal(effects('helm')[0].level, castSpirit);
      assert.equal(p.y, 0);
      assert(longSwordBlade(p.motion.pose).y < 0);
      until(() => p.hits === swings.helm[0]);
      assert.equal(p.spirit, castSpirit);
      assert.equal(p.spiritHits, 2);
      const hpAfterHelm = session.boss.hp;
      assert(hpAfterHelm < hpAfterIai);
      until(() => p.action === 'rest');
      assert.equal(p.spirit, 1);
      assert.equal(p.spiritHits, 0);
      assert.equal(effects('helm').length, 1);
      assert.equal(session.boss.hp, hpAfterHelm);
    });
  }
});

test('Weapon Art can buffer during an aerial slash and chain without resetting height', () => {
  const roster = [{ id: 0, weapon: 1 }];
  const saved = createPartyMatch(roster, 412).checkpoint();
  saved.world.party[0].hunter.spirit = 2;
  saved.world.boss.d = 30;
  const match = createPartyMatch(roster, 412, saved);
  const input = (kind, key) => match.input(0, { kind, key });
  input('down', 'w');
  for (let i = 0; i < 22; i++) match.step();
  input('up', 'w');
  input('down', 'primary');
  match.step();
  input('up', 'primary');
  const before = match.snapshot().hunters[0];
  assert.equal(before.action, 'plunge');
  input('down', 'r');
  assert.equal(match.snapshot(true).hunters[0].input.pending.r, 0.23);
  input('up', 'r');
  for (let i = 0; i < 10 && match.snapshot().hunters[0].action !== 'helm'; i++) match.step();
  const airborne = match.snapshot(true).hunters[0];
  assert.equal(airborne.action, 'helm');
  assert.equal(airborne.artCD, 5);
  assert(airborne.y < -55);
  assert.equal(airborne.input.pending.r, 0);
});

test('Holding primary chains a downward cut, a rising cut, and a horizontal sweep', () => {
  for (const facing of [-1, 1]) {
    withMatchState(createMatchState(), () => {
      session.weapon = 1;
      resetHunt();
      const p = session.player;
      setMove('wait', 30);
      press(facing === 1 ? 'd' : 'a');
      press('primary');
      const strokes = [null, null, null];
      for (let i = 0; i < 85; i++) {
        tick(1 / 60);
        const trail = p.motion.bladeTrail;
        if (p.action === 'slash' && trail?.released === null && trail.points.length > 3) {
          strokes[p.combo - 1] = trail;
          if (p.combo === 3 && p.at / p.duration > 0.43) break;
        }
      }
      assert(strokes.every(Boolean));
      const [down, up, sweep] = strokes.map(({ points }) => points);
      const travel = (points) => points.at(-1).y - points[0].y;
      assert(travel(down) > 70);
      assert(travel(up) < -70);
      assert(strokes[2].flat);
      assert(Math.abs(travel(sweep)) < 65);
      assert((sweep.at(-1).x - sweep[0].x) * facing > 300);
      const tip = longSwordBlade(p.motion.pose);
      assert(Math.abs(sweep.at(-1).x - (p.x + tip.x * facing)) < 0.001);
      assert(Math.abs(sweep.at(-1).y - (p.y + tip.y)) < 0.001);
    });
  }
});

test('The Long Sword trail resets when steering and Plunging Slash leaves one landing burst', () => {
  withMatchState(createMatchState(), () => {
    session.weapon = 1;
    resetHunt();
    const p = session.player;
    setMove('wait', 30);
    press('primary');
    for (let i = 0; i < 6; i++) tick(1 / 60);
    release('primary');
    assert.equal(p.f, 1);
    assert(p.motion.bladeTrail.points.length > 1);
    press('a');
    tick(1 / 60);
    release('a');
    assert.equal(p.f, -1);
    assert(p.motion.bladeTrail.points.length <= 1);
    for (let i = 0; i < 35; i++) tick(1 / 60);
    press('w');
    for (let i = 0; i < 9; i++) tick(1 / 60);
    release('w');
    assert(p.y < -50);
    press('primary');
    tick(1 / 60);
    release('primary');
    assert.equal(p.action, 'plunge');
    for (let i = 0; i < 16; i++) tick(1 / 60);
    const landing = feedback.fx.filter((fx) => fx.type === 'longSword' && fx.move === 'plunge');
    assert.equal(landing.length, 1);
    assert.equal(p.y, 0);
    assert.equal(session.boss.hp, session.boss.max);
  });
});

test('Co-op snapshots carry a Roundslash even when it misses', () => {
  const match = createPartyMatch([{ id: 0, weapon: 1 }], 412);
  match.input(0, { kind: 'down', key: 'primary' });
  match.step();
  match.input(0, { kind: 'up', key: 'primary' });
  for (let i = 0; i < 10; i++) match.step();
  const view = match.snapshot();
  assert.equal(view.boss.hp, view.boss.max);
  assert.equal(view.hunters[0].spirit, 0);
  assert.equal(view.effects.fx.filter((fx) => fx.type === 'longSword' && fx.move === 'round').length, 1);
});

test('A co-op Iai screen cut appears on a successful counter and expires in snapshots', () => {
  const roster = [{ id: 0, weapon: 1 }];
  const saved = createPartyMatch(roster, 412).checkpoint();
  const { boss, party } = saved.world;
  Object.assign(boss, { move: 'stomp', d: 1, t: phases.stomp.impact - 0.005, land: false });
  party[0].hunter.x = boss.x - 160;
  const match = createPartyMatch(roster, 412, saved);
  assert.equal(match.snapshot().effects.iaiCut, null);
  match.input(0, { kind: 'down', key: 'secondary' });
  match.step();
  assert.equal(match.snapshot().hunters[0].action, 'iai');
  const { iaiCut } = match.snapshot().effects;
  assert.equal(iaiCut.life, longSword.iai.screenCutTime);
  for (let i = 0; i < 15; i++) match.step();
  assert.equal(match.snapshot().effects.iaiCut, null);
  assert.equal(iaiCut.life, longSword.iai.screenCutTime);
});

test('Long Sword Crescent Moon Plunge emits airborne crescent and landing burst across quality modes', () => {
  const depth = stack;
  const quality = viewport.lowFX;
  try {
    for (const facing of [1, -1]) {
      withMatchState(createMatchState(), () => {
        session.weapon = 1;
        resetHunt();
        const p = session.player;
        session.boss.x = 1070;
        session.boss.f = facing;
        p.x = session.boss.x - facing * 285;
        p.f = facing;
        p.spirit = 2;
        setMove('wait', 30);
        session.rig = skeleton(session.boss, session.time);
        const startHp = session.boss.hp;

        press('w');
        for (let i = 0; i < 9; i++) tick(1 / 60);
        release('w');
        press('primary');
        tick(1 / 60);
        release('primary');
        assert.equal(p.action, 'plunge');

        let sawAir = false;
        let sawLand = false;
        for (let i = 0; i < 36; i++) {
          while (feedback.hitstop > 0) tick(1 / 60);
          tick(1 / 60);
          for (const fx of feedback.fx) {
            if (fx.type !== 'longSword') continue;
            if (fx.move === 'plungeAir') sawAir = true;
            if (fx.move === 'plunge') sawLand = true;
          }
          for (const lowFX of [false, true]) {
            viewport.lowFX = lowFX;
            drawEffects();
            assert.equal(stack, depth);
          }
        }
        assert(sawAir, 'expected Long Sword plungeAir FX');
        assert(sawLand, 'expected Long Sword plunge landing FX');
        assert(session.boss.hp < startHp, 'expected Long Sword plunge to damage Wyvern');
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
