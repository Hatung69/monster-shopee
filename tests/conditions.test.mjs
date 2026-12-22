import { prepareGame, stack } from './support/setup.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { resetHunt } from '../src/game/hunt.js';
import { session, feedback, viewport, activeEncounter } from '../src/game/state.js';
import { afflict, avoid } from '../src/combat/status.js';
import { applyBuildup, tickConditions, resistedDuration } from '../src/combat/buildup.js';
import { act, roll } from '../src/hunter/actions.js';
import { useFieldItem } from '../src/hunter/field-items.js';
import { utilities, use } from '../src/hunter/equipment.js';
import { tick } from '../src/game/simulation.js';
import { bossStep } from '../src/bosses/actions.js';
import { setMove } from '../src/bosses/moves.js';
import { hunterStates, bossStates, remainingFraction } from '../src/ui/conditions.js';
import { createPartyMatch } from '../src/game/party-match.js';
import { battle } from '../src/scenes/battle.js';
import { start } from '../src/game/encounter.js';
import { resize } from '../src/core/viewport.js';
import { notice } from '../src/effects/feedback.js';

test('Hunter DoTs keep separate tick phases through pause, hitstop, refresh and expiry', () => {
  resetHunt();
  const { player: p, boss: b } = session;
  b.rage = true;
  afflict(p, b, 0, 'fire');
  assert.equal(p.burn, 10);
  utilities(p, b, 0.3, 0);
  afflict(p, b, 0, 'tail');
  assert.equal(p.poison, 15);
  session.paused = true;
  tick(0.3);
  session.paused = false;
  feedback.hitstop = 0.3;
  tick(0.1);
  assert.equal(p.burnClock, 0.3);
  assert.equal(p.poisonClock, 0);
  utilities(p, b, 0.325, 0);
  assert.equal(p.hp, 158);
  utilities(p, b, 0.3, 0);
  assert.equal(p.hp, 157);
  afflict(p, b, 0, 'fireRain');
  utilities(p, b, 0.325, 0);
  assert.equal(p.hp, 155);
  for (let i = 0; i < 1000; i++) utilities(p, b, 1 / 60, 0);
  assert.equal(p.hp, 160 - 2 - 16 * 2 - 24);
  assert.equal(p.burn, 0);
  assert.equal(p.poison, 0);
  p.hp = 2;
  p.burn = p.poison = 1;
  utilities(p, b, 0.625, 0);
  assert.equal(p.hp, 1);
});

test('Two rolls clear a fresh burn while poison persists past Mega Potion until Antidote is used', () => {
  resetHunt();
  const { player: p, boss: b } = session;
  b.rage = true;
  afflict(p, b, 0, 'fire');
  afflict(p, b, 0, 'tail');
  roll(1);
  assert.equal(p.burn, 5);
  roll(-1);
  assert.equal(p.burn, 0);
  assert.equal(p.poison, 15);
  p.hp = 100;
  act('rest', 1);
  use('q');
  p.at = 0.5;
  utilities(p, b, 0.5, 0);
  assert.ok(p.hp > 100);
  assert.ok(p.poison > 0, 'Mega Potion no longer cleanses poison');
  act('rest', 1);
  p.items.antidote = 1;
  useFieldItem(p, 'antidote');
  assert.equal(p.poison, 0);
  assert.equal(p.poisonClock, 0);
});

test('Potion regeneration starts on consumption and pays five capped ticks in simulation time', () => {
  resetHunt();
  const { player: p, boss: b } = session;
  p.hp = 40;
  use('q');
  p.at = 0.48;
  utilities(p, b, 0.48, 0);
  assert.equal(p.recovery, 0);
  p.at = 0.5;
  utilities(p, b, 0.02, 0);
  assert.equal(p.hp, 127);
  assert.equal(p.recovery, 5);
  assert.equal(hunterStates(p).find((s) => s.name === 'Health Regen').time, 5);
  session.paused = true;
  tick(0.4);
  session.paused = false;
  feedback.hitstop = 0.2;
  tick(0.1);
  assert.equal(p.recovery, 5);
  for (let i = 0; i < 300; i++) {
    utilities(p, b, 1 / 60, 0);
    assert.equal(p.hp, 127 + 2 * Math.floor((i + 1) / 60));
  }
  assert.equal(p.recovery, 0);
  utilities(p, b, 2, 0);
  assert.equal(p.hp, 137);
  p.potCD = 0;
  act('rest', 1);
  use('q');
  p.at = 0.51;
  utilities(p, b, 0.51, 0);
  p.hp = 159;
  utilities(p, b, 1, 0);
  assert.equal(p.hp, 160);
  resetHunt();
  assert.equal(session.player.recovery, 0);
});

test('A second potion restarts the regen clock without stacking ticks', () => {
  resetHunt();
  const { player: p, boss: b } = session;
  p.hp = 20;
  use('q');
  act('rest', 1);
  utilities(p, b, 0.6, 0);
  assert.equal(p.recovery, 0);
  for (let i = 0; i < 2; i++) {
    p.potCD = 0;
    act('rest', 1);
    use('q');
    p.at = 0.51;
    utilities(p, b, 0.51, 0);
    assert.equal(p.recovery, 5);
    assert.equal(p.recoveryClock, 0);
    p.hp = 20;
    utilities(p, b, 0.8, 0);
    assert.equal(p.hp, 20);
  }
  utilities(p, b, 0.2, 0);
  assert.equal(p.hp, 22);
});

test('Both roar and buildup stun lock for one full second after knockback', () => {
  for (const [move, power] of [
    ['roar', 9],
    ['bite', 81],
  ]) {
    resetHunt();
    const { player: p } = session;
    setMove('wait', 50);
    act('hurt', 0.41);
    afflict(p, session.boss, power, move);
    for (let i = 0; i < 26; i++) tick(1 / 60);
    assert.equal(p.action, 'stunned');
    assert.equal(p.duration, 1);
    for (let i = 0; i < 59; i++) tick(1 / 60);
    assert.equal(p.action, 'stunned');
    for (let i = 0; i < 3; i++) tick(1 / 60);
    assert.equal(p.action, 'rest');
    assert.equal(p.dizzy, 0);
  }
});

test('Venom decays after grace, blocks refresh, raises resistance and counts actual HP', () => {
  resetHunt();
  const { player: p, boss: b } = session;
  const rules = activeEncounter().profile;
  const strike = () => applyBuildup(p, b, 2, 'twin', 'body', 30, rules);
  strike();
  tickConditions(b, 3, rules);
  assert.equal(b.venom, 9);
  tickConditions(b, 1, rules);
  assert.equal(b.venom, 5);
  for (let i = 0; i < 11; i++) strike();
  assert.equal(b.venomThreshold, 150);
  assert.equal(b.poison, 8);
  tickConditions(b, 0.5, rules);
  strike();
  assert.equal(b.poison, 7.5);
  assert.equal(b.venom, 0);
  tickConditions(b, 7.5, rules);
  assert.equal(session.stats.body, 352);
  for (let i = 0; i < 16; i++) strike();
  assert.equal(b.poison, 0);
  strike();
  assert.equal(b.venomThreshold, 200);
  b.hp = 9;
  tickConditions(b, 1, rules);
  assert.equal(b.hp, 1);
  assert.equal(session.stats.body, 360);
  resetHunt();
  assert.equal(session.boss.venomThreshold, 100);
});

test('Flash and trap have independent diminishing returns shared by the party and reset on restart', () => {
  resetHunt();
  const { player: p, boss: b } = session;
  setMove('bite', 3);
  use('e');
  assert.equal(b.d, 3.15);
  p.podCD = 0;
  setMove('bite', 3);
  use('e');
  assert.equal(b.d, 3.15 * 0.75);
  for (const scale of [1, 0.75]) {
    setMove('wait', 5);
    session.snare = { x: b.x };
    bossStep(1 / 60);
    assert.equal(b.caught, 3.5 * scale);
    assert.equal(b.d, b.caught);
    const trap = () => bossStates(b).find((state) => state.name === 'Trapped');
    assert.equal(remainingFraction(trap()), 1);
    b.caught /= 2;
    assert.equal(remainingFraction(trap()), 0.5);
  }
  for (const scale of [0.5, 0.4, 0.4])
    assert.equal(resistedDuration(b, 'trap', 3.5, activeEncounter().profile), 3.5 * scale);
  resetHunt();
  assert.equal(session.boss.flashCount + session.boss.trapCount, 0);
  const roster = [
    { weapon: 1, id: 0 },
    { weapon: 3, id: 1 },
  ];
  const party = createPartyMatch(roster, 123);
  party.input(0, { kind: 'down', key: 'e' });
  party.step();
  const saved = party.checkpoint();
  assert.equal(saved.world.boss.flashCount, 1);
  const restored = createPartyMatch(roster, 123, saved);
  restored.input(1, { kind: 'down', key: 'e' });
  restored.step();
  assert.equal(restored.snapshot().boss.flashCount, 2);
  assert.equal(restored.snapshot().boss.d, 1.56 * 0.75);
});

test('Status rings use individual activation spans and omit untimed effects', () => {
  resetHunt();
  const { player: p, boss: b } = session;
  Object.assign(p, { burn: 5, poison: 3.75, ward: 3, wardSpan: 4, inv: 0.2, invSpan: 0.4 });
  Object.assign(b, { rage: true, poison: 2 });
  b.wound.head = b.wound.body = 6;
  b.woundSpan.head = 15;
  b.woundSpan.body = 12;
  const fraction = (list, name) => remainingFraction(list.find((s) => s.name === name));
  const hunter = hunterStates(p);
  const boss = bossStates(b);
  assert.equal(fraction(hunter, 'Burning'), 0.5);
  assert.equal(fraction(hunter, 'Poison'), 0.25);
  assert.equal(fraction(hunter, 'Attack Up'), 0.75);
  assert.equal(fraction(hunter, 'Invulnerable'), 0.5);
  assert.equal(fraction(boss, 'Enraged'), null);
  assert.equal(fraction(boss, 'Head wound'), 0.4);
  assert.equal(fraction(boss, 'Body wound'), 0.5);
  assert.equal(fraction(boss, 'Poison'), 0.25);
});

test('Overlapping conditions and counter timers render on both sides at both qualities without advancing combat', () => {
  prepareGame();
  resize();
  start();
  const { player: p, boss: b } = session;
  Object.assign(p, {
    burn: 7,
    poison: 12,
    dizzy: 1,
    recovery: 3.4,
    recoveryClock: 0.6,
    static: 0.8,
    ward: 2.7,
    wardSpan: 3,
    action: 'perfectCounter',
    at: 0.1,
    duration: 0.48,
  });
  Object.assign(b, { para: 1.8, caught: 2.4, trapSpan: 3.5, trapX: b.x - 140, poison: 5, rage: true });
  b.wound.head = 4;
  b.wound.body = 7;
  notice('PERFECT GUARD', 1, '#ffe878', 'SHOCKWAVE COUNTER');
  assert.equal(hunterStates(p).find((s) => s.name === 'Shockwave Counter').time, 0.38);
  assert.equal(hunterStates(p).find((s) => s.name === 'Attack Up').time, 2.7);
  assert.equal(bossStates(b).length, 6);
  const before = JSON.stringify([p, b, session.time, feedback.notices]);
  const depth = stack;
  for (const low of [true, false])
    for (const face of [1, -1]) {
      viewport.lowFX = low;
      viewport.lastHUD = 0;
      p.f = face;
      b.f = face;
      battle();
      assert.equal(stack, depth);
    }
  p.f = 1;
  b.f = 1;
  assert.equal(JSON.stringify([p, b, session.time, feedback.notices]), before);
});

test('Attack Up expires on the final simulation step after both perfect defenses', () => {
  for (const duration of [3, 4]) {
    resetHunt();
    const { player: p, boss: b } = session;
    if (duration === 4) roll(1);
    else {
      p.weapon = 5;
      act('guard', 1);
    }
    assert.ok(avoid(p, b, 20, 'bite'));
    assert.equal(p.wardSpan, duration);
    const active = () => hunterStates(p).some((s) => s.name === 'Attack Up');
    assert.ok(active());
    for (let i = 1; i < duration * 60; i++) utilities(p, b, 1 / 60, 0);
    assert.ok(active());
    utilities(p, b, 1 / 60, 0);
    assert.equal(p.ward, 0);
    assert.ok(!active());
  }
});

test('Hunter and boss icons change on the first frame inside the HUD throttle window', () => {
  prepareGame();
  resize();
  start();
  const { player: p, boss: b } = session;
  const hunter = document.getElementById('hunterStates');
  const boss = document.getElementById('bossStates');
  for (const low of [true, false]) {
    viewport.lowFX = low;
    session.time = 1;
    viewport.lastHUD = 0;
    battle();
    for (const status of ['ward', 'recovery', 'poison', 'burn', 'static', 'dizzy']) {
      session.time += 0.005;
      p[status] = b.poison = 0.01;
      p.wardSpan = 4;
      battle();
      assert.equal(hunter.hidden, false);
      assert.equal(boss.hidden, false);
      session.time += 0.01;
      p[status] = b.poison = 0;
      battle();
      assert.equal(hunter.hidden, true);
      assert.equal(boss.hidden, true);
    }
  }
});
