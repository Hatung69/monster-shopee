import { count, stack } from './support/surface.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { charge } from '../src/content/balance.ts';
import { hitWeight } from '../src/combat/rules.ts';
import { ARMS, greatSword } from '../src/content/weapons.ts';
import { drawEffects } from '../src/effects/draw.js';
import { drawGreatSwordPlungeRibbon, drawSlashRibbon } from '../src/effects/greatsword.js';
import { createHunter } from '../src/game/actors.ts';
import { resetHunt } from '../src/game/hunt.js';
import { createPartyMatch } from '../src/game/party-match.js';
import { tick } from '../src/game/simulation.js';
import { createMatchState, feedback, session, viewport, withMatchState } from '../src/game/state.js';
import { greatSwordTip, motionState, sampleHunter } from '../src/hunter/motion.js';
import { press, release } from '../src/input/commands.js';
import { setMove } from '../src/wyvern/brain.js';
import { phases } from '../src/wyvern/patterns.ts';
import { skeleton } from '../src/wyvern/skeleton.js';
import { greatEdge } from '../src/weapons/model.js';
import { drawArm, illustrate } from '../src/weapons/glow.js';
import { save, end } from '../src/core/canvas.js';

test('Great Sword charge edge reaches the point and the cached art draws in both directions', () => {
  const tip = greatEdge.split('L').at(-1).split(' ').map(Number);
  assert.deepEqual(tip, [greatSword.bladeLength, 0]);
  const before = stack;
  const previous = viewport.lowFX;
  try {
    for (const low of [true, false]) {
      viewport.lowFX = low;
      illustrate(0);
      for (const facing of [-1, 1]) {
        save(0, 0, 0, facing, 1);
        drawArm(0, null, 0, 0, 0, 0, false, true);
        for (const [tier, color] of greatSword.chargeColors.entries()) drawArm(0, color, tier);
        end();
        assert.equal(stack, before);
      }
    }
  } finally {
    viewport.lowFX = previous;
  }
});

test('Great Sword charge poses deepen to the floor and True Charge rises into an overhead cut', () => {
  for (const f of [1, -1]) {
    const hunter = { ...createHunter(0), f, action: 'charge', duration: 3 };
    const pose = () => sampleHunter(hunter, false, motionState(hunter));
    const tier = [charge.first + 0.2, charge.second + 0.17, charge.full + 0.14].map((held, i) => {
      Object.assign(hunter, { at: held, charge: held, level: i + 1 });
      return pose();
    });
    assert.equal(new Set(tier.map(({ glow }) => glow)).size, 3);
    assert(tier[0].gun > tier[1].gun && tier[1].gun > tier[2].gun);
    const tip = greatSwordTip(tier[2]);
    assert(tip.x < -180 && Math.abs(tip.y) < 0.01);

    Object.assign(hunter, { action: 'tackle', at: 0.12, duration: 0.34 });
    const tackle = pose();
    assert(tackle.tackle > 0.85);
    assert(f > 0 ? tackle.nsx > tackle.fsx : tackle.fsx > tackle.nsx);

    const duration = ARMS[0].duration;
    const { hit, strikeSpan } = greatSword.judgment;
    Object.assign(hunter, { action: 'judgment', duration, at: duration * 0.27 });
    const raised = pose();
    const high = greatSwordTip(raised);
    hunter.at = duration * (hit - strikeSpan);
    const drawnBack = greatSwordTip(pose());
    hunter.at = duration * (hit - strikeSpan / 2);
    const swinging = greatSwordTip(pose());
    hunter.at = duration * hit;
    const landing = pose();
    const impact = greatSwordTip(landing);
    assert(high.y < -280 && high.x < -72);
    assert(drawnBack.x < -260 && drawnBack.x < high.x - 150 && drawnBack.y < -160);
    assert(swinging.x > 100);
    assert(greatSword.slash.every((slash) => duration * strikeSpan < slash.duration * 0.23));
    assert(raised.bladeScale > 1 && landing.bladeScale > raised.bladeScale);
    assert(Math.abs(impact.y) < 0.01);
    assert(Math.abs(impact.x - greatSword.judgment.groundOffset) < 24);
    hunter.at = hunter.duration;
    assert.equal(pose().bladeScale, 1);
  }
});

function practice(f, distance) {
  const roster = [{ id: 0, weapon: 0 }];
  const saved = createPartyMatch(roster, 23).checkpoint();
  const { boss, party } = saved.world;
  Object.assign(boss, { x: 1180, f, move: 'pant', t: 0, d: 90 });
  Object.assign(party[0].hunter, { x: boss.x - f * distance, f });
  return createPartyMatch(roster, 23, saved);
}

const armorRoster = [0, 1, 2, 3].map((id) => ({ id, weapon: 0 }));

function atStompImpact() {
  const saved = createPartyMatch(armorRoster, 23).checkpoint();
  const { boss, party } = saved.world;
  Object.assign(boss, { f: 1, move: 'stomp', t: phases.stomp.impact - 0.005, d: 1, land: false });
  for (const { hunter } of party) {
    Object.assign(hunter, { x: boss.x - 120 - 10 * hunter.id, f: 1 });
  }
  return saved;
}

test('Charge Armor protects the higher held tiers from a Wyvern stomp and lets them strike', () => {
  const saved = atStompImpact();
  const held = [charge.first + 0.1, charge.second + 0.1, charge.full + 0.1, charge.over + 0.04];
  for (const [i, member] of saved.world.party.entries()) {
    Object.assign(member.hunter, { action: 'charge', at: held[i], charge: held[i], duration: 3 });
    member.controls.keys.primary = true;
  }
  const match = createPartyMatch(armorRoster, 23, saved);
  match.step();
  const hit = match.snapshot();
  assert.deepEqual(
    hit.hunters.map(({ hp, action }) => [hp, action]),
    [
      [129, 'hurt'],
      [140, 'charge'],
      [144, 'charge'],
      [140, 'charge'],
    ],
  );
  for (const p of hit.hunters.slice(1)) {
    assert.equal(p.vx, 0);
    assert.equal(p.vy, 0);
    match.input(p.id, { kind: 'up', key: 'primary' });
  }
  for (let i = 0; i < 23; i++) match.step();
  const after = match.snapshot();
  assert.equal(after.effects.fx.filter(({ type }) => type === 'chargeImpact').length, 3);
  assert.deepEqual(
    after.hunters.slice(1).map(({ action, level, struck }) => [action, level, struck]),
    [
      ['slash', 2, true],
      ['slash', 3, true],
      ['slash', 2, true],
    ],
  );
});

test('Charge Armor covers the downswing until contact and a lethal hit still faints the Hunter', () => {
  const saved = atStompImpact();
  for (const [i, { hunter }] of saved.world.party.entries()) {
    const level = i === 0 ? 2 : 3;
    const { duration } = greatSword.slash[level];
    Object.assign(hunter, { action: 'slash', duration, level, at: duration * 0.18 });
  }
  const [, , recovery, lethal] = saved.world.party.map(({ hunter }) => hunter);
  Object.assign(recovery, { at: recovery.duration * 0.62, struck: true });
  lethal.hp = 12;
  const match = createPartyMatch(armorRoster, 23, saved);
  match.step();
  assert.deepEqual(
    match.snapshot().hunters.map(({ hp, action }) => [hp, action]),
    [
      [140, 'slash'],
      [144, 'slash'],
      [129, 'hurt'],
      [0, 'faint'],
    ],
  );
  for (let i = 0; i < 18; i++) match.step();
  assert(
    match
      .snapshot()
      .hunters.slice(0, 2)
      .every(({ struck }) => struck),
  );
});

test('True Charge absorbs a stomp during windup and downswing and loses armor after impact', () => {
  const saved = atStompImpact();
  const duration = ARMS[0].duration;
  const { hit, strikeSpan } = greatSword.judgment;
  const [, downswing, recovery] = saved.world.party.map(({ hunter }) => hunter);
  Object.assign(downswing, {
    action: 'judgment',
    duration,
    at: duration * (hit - strikeSpan * 0.75),
    level: 3,
  });
  Object.assign(recovery, {
    action: 'judgment',
    duration,
    at: duration * (hit + 0.07),
    level: 3,
    hits: 1,
  });
  const match = createPartyMatch(armorRoster, 23, saved);
  match.input(0, { kind: 'down', key: 'r' });
  match.step();
  const view = match.snapshot();
  assert.deepEqual(
    view.hunters.slice(0, 3).map(({ hp, action }) => [hp, action]),
    [
      [144, 'judgment'],
      [144, 'judgment'],
      [129, 'hurt'],
    ],
  );
  for (let i = 0; i < 7; i++) match.step();
  assert.equal(match.snapshot().effects.fx.filter(({ type }) => type === 'greatImpact').length, 1);
  for (let i = 0; i < 47; i++) match.step();
  assert.equal(match.snapshot().hunters[0].hits, 1);
});

test('Charged slashes publish one blade-tip impact even when they miss', () => {
  for (const dir of [1, -1]) {
    for (const [level, held] of [0.05, 0.44, 0.91, 1.27].entries()) {
      const match = practice(dir, 800);
      const hp = match.snapshot().boss.hp;
      match.input(0, { kind: 'down', key: 'primary' });
      for (let i = 0; i < Math.ceil(held * 60); i++) match.step();
      match.input(0, { kind: 'up', key: 'primary' });
      let impact;
      for (let i = 0; i < 60; i++) {
        match.step();
        const view = match.snapshot();
        const flashes = view.effects.fx.filter(({ type }) => type === 'chargeImpact');
        assert(flashes.length <= 1);
        if (!impact && flashes.length) {
          impact = flashes[0];
          assert((impact.x - view.hunters[0].x) * dir > 180);
        }
      }
      assert.equal(impact?.level ?? 0, level);
      assert.equal(match.snapshot().boss.hp, hp);
    }
  }
});

test('Great Sword tiers and tackle deal damage and True Charge replicates one red impact', () => {
  for (const dir of [1, -1]) {
    const damage = [0.05, 0.44, 0.91, 1.27].map((held) => {
      const match = practice(dir, 325);
      const initial = match.snapshot().boss.hp;
      match.input(0, { kind: 'down', key: 'primary' });
      for (let i = 0; i < Math.ceil(held * 60); i++) match.step();
      match.input(0, { kind: 'up', key: 'primary' });
      for (let i = 0; i < 50; i++) match.step();
      return initial - match.snapshot().boss.hp;
    });
    assert(
      damage.every((loss, i) => loss > (damage[i - 1] ?? 0)),
      String(damage),
    );

    const tackle = practice(dir, 260);
    const hp = tackle.snapshot().boss.hp;
    tackle.input(0, { kind: 'down', key: 'secondary' });
    for (let i = 0; i < 28; i++) tackle.step();
    assert(tackle.snapshot().boss.hp < hp);

    const plunge = practice(dir, 305);
    const groundHP = plunge.snapshot().boss.hp;
    plunge.input(0, { kind: 'down', key: 'w' });
    for (let i = 0; i < 7; i++) plunge.step();
    plunge.input(0, { kind: 'up', key: 'w' });
    assert(plunge.snapshot().hunters[0].y < 0);
    plunge.input(0, { kind: 'down', key: 'primary' });
    for (let i = 0; i < 36; i++) plunge.step();
    assert(plunge.snapshot().boss.hp < groundHP);

    for (const distance of [325, 800]) {
      const match = practice(dir, distance);
      const initial = match.snapshot().boss.hp;
      match.input(0, { kind: 'down', key: 'r' });
      let first,
        active = 0;
      for (let i = 0; i < 110; i++) {
        match.step();
        const view = match.snapshot(true);
        const impacts = view.effects.fx.filter(({ type }) => type === 'greatImpact');
        assert(impacts.length <= 1);
        assert.equal(
          view.effects.fx.some(({ type }) => type === 'slash'),
          false,
        );
        if (!impacts.length) continue;
        active++;
        first ??= { ...impacts[0], hunterX: view.hunters[0].x, hp: view.boss.hp };
      }
      assert(active > 15);
      assert.equal(first.dir, dir);
      assert(Math.abs((first.x - first.hunterX) * dir - greatSword.judgment.groundOffset) < 0.01);
      const { x, y, radius, angle } = first.ribbon;
      assert(radius > greatSword.bladeLength * 1.2);
      assert(Math.abs(y + radius * Math.sin(angle)) < 1);
      const tip = first.x + dir * (x + radius * Math.cos(angle));
      assert(Math.abs(tip - first.x) < 24);
      if (distance === 325) assert(initial - first.hp > damage[3]);
      else assert.equal(first.hp, initial);
      const final = match.snapshot();
      assert.equal(
        Object.values(final.stats).reduce((a, b) => a + b, 0),
        initial - final.boss.hp,
      );
    }
  }
});

test('Charge Slash ribbons render smoothly across tiers, directions, recovery and quality modes', () => {
  const quality = viewport.lowFX;
  const depth = stack;
  try {
    for (const lowFX of [false, true]) {
      viewport.lowFX = lowFX;
      for (const f of [-1, 1]) {
        for (let level = 0; level <= 3; level++) {
          const { duration, hit } = greatSword.slash[level];
          const hunter = { ...createHunter(0), f, action: 'slash', duration, level };
          // Active downswing, impact, and lingering recovery wake all draw cleanly with balanced stack.
          for (const phase of [hit - 0.12, hit, hit + 0.16, hit + 0.24]) {
            hunter.at = duration * phase;
            const before = count;
            drawSlashRibbon(hunter, sampleHunter(hunter, false, motionState(hunter)));
            assert.equal(stack, depth);
            if (phase <= hit + 0.16) assert(count > before, `expected ribbon draw at lv${level} p=${phase}`);
          }
          // After the wake finishes, drawing becomes a no-op with balanced stack.
          hunter.at = duration;
          drawSlashRibbon(hunter, sampleHunter(hunter, false, motionState(hunter)));
          assert.equal(stack, depth);
        }
      }
    }
  } finally {
    viewport.lowFX = quality;
  }
});

test('True Charge applies its boosted hitstop scale on impact', () => {
  withMatchState(createMatchState(), () => {
    session.weapon = 0;
    resetHunt();
    const p = session.player;
    session.boss.x = 1120;
    session.boss.f = 1;
    p.x = session.boss.x - 325;
    p.f = 1;
    setMove('wait', 30);
    session.rig = skeleton(session.boss, session.time);
    const startHp = session.boss.hp;
    press('r');
    tick(1 / 60);
    release('r');
    let loss = 0;
    let stop = 0;
    for (let i = 0; i < 80 && !loss; i++) {
      tick(1 / 60);
      if (session.boss.hp < startHp) {
        loss = startHp - session.boss.hp;
        stop = feedback.hitstop;
      }
    }
    assert(loss > 0, 'True Charge should connect with the Wyvern');
    const base = hitWeight(loss).stop;
    assert(greatSword.judgment.stopScale > 1.2);
    assert(Math.abs(stop - base * greatSword.judgment.stopScale) < 0.002);
  });
});

test('Great Sword Guillotine Plunge cleaves downward with bespoke airborne and landing FX', () => {
  const depth = stack;
  const quality = viewport.lowFX;
  try {
    for (const dir of [1, -1]) {
      withMatchState(createMatchState(), () => {
        session.weapon = 0;
        resetHunt();
        const p = session.player;
        session.boss.x = 1070;
        session.boss.f = dir;
        p.x = session.boss.x - dir * 305;
        p.f = dir;
        setMove('wait', 30);
        session.rig = skeleton(session.boss, session.time);
        const startHp = session.boss.hp;

        press('w');
        for (let i = 0; i < 9; i++) tick(1 / 60);
        release('w');
        assert(p.y < -50);
        press('primary');
        tick(1 / 60);
        release('primary');
        assert.equal(p.action, 'plunge');

        const early = sampleHunter({ ...p, at: p.duration * 0.03 }, false, motionState(p));
        const dive = sampleHunter({ ...p, at: p.duration * 0.22 }, false, motionState(p));
        assert(early.gun < -2.1 && dive.gun > 0.5, `expected overhead->downward cleave (${early.gun} -> ${dive.gun})`);

        let sawAir = false;
        let sawLand = false;
        let drewRibbon = false;
        for (let i = 0; i < 40; i++) {
          while (feedback.hitstop > 0) tick(1 / 60);
          tick(1 / 60);
          for (const fx of feedback.fx) {
            if (fx.type !== 'greatPlunge') continue;
            if (fx.move === 'plungeAir') sawAir = true;
            if (fx.move === 'plungeLand') sawLand = true;
          }
          for (const lowFX of [false, true]) {
            viewport.lowFX = lowFX;
            if (p.action === 'plunge') {
              const before = count;
              drawGreatSwordPlungeRibbon(p, sampleHunter(p, false, p.motion));
              if (count > before) drewRibbon = true;
              assert.equal(stack, depth);
            }
            drawEffects();
            assert.equal(stack, depth);
          }
        }
        assert(drewRibbon, 'expected live tip-anchored Great Sword plunge ribbon to draw');
        assert(sawAir, 'expected Great Sword plungeAir FX');
        assert(sawLand, 'expected Great Sword plungeLand FX');
        assert(session.boss.hp < startHp, 'expected Great Sword plunge to damage Wyvern');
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
