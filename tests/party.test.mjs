import assert from 'node:assert/strict';
import test from 'node:test';
import { createPartyMatch } from '../src/game/party-match.js';
import { phases } from '../src/wyvern/patterns.ts';

const roster = [4, 0, 1, 5].map((weapon, id) => ({ id, weapon }));

test('A grapple publishes the anchor and all three mounted contacts in order', () => {
  for (const facing of [-1, 1]) {
    const saved = createPartyMatch(roster, 42).checkpoint();
    const { boss, party } = saved.world;
    boss.f = facing;
    party[1].hunter.x = boss.x - 344 * facing;
    const match = createPartyMatch(roster, 42, saved);
    const beats = new Set();
    match.input(1, { kind: 'down', key: 'f' });
    let striking = false;
    for (let i = 0; i < 120; i++) {
      match.step();
      const { hunters, boss, effects } = match.snapshot();
      for (const v of effects.fx.filter((v) => v.type === 'mount')) {
        assert(Number.isFinite(v.x) && Number.isFinite(v.y));
        assert.equal(v.dir, -facing);
        beats.add(v.beat);
      }
      if (!striking && hunters[1].action === 'mount') {
        assert.equal(boss.hp, boss.max);
        match.input(1, { kind: 'down', key: 'primary' });
        striking = true;
      }
      if (beats.has(3)) break;
    }
    assert.deepEqual([...beats], [0, 1, 2, 3]);
    assert(match.snapshot().boss.wound.head > 0);
  }
});

test('Four Hunters share hit zones, independent equipment and a server clock', () => {
  const match = createPartyMatch(roster, 42);
  const before = match.snapshot();
  match.input(0, { kind: 'down', key: 'd' });
  match.input(1, { kind: 'down', key: 'a' });
  match.input(2, { kind: 'wheel', key: 'x', slot: 3 });
  for (let i = 0; i < 37; i++) match.step();
  const after = match.snapshot();
  assert(after.hunters[0].x > before.hunters[0].x);
  assert(after.hunters[1].x < before.hunters[1].x);
  assert.equal(after.hunters[2].weapon, 1);
  assert.equal(after.hunters[3].weapon, 5);
  assert.equal(after.frame, 37);

  match.input(0, { kind: 'up', key: 'd' });
  match.input(0, { kind: 'down', key: 'primary' });
  for (let i = 0; i < 33; i++) match.step();
  match.input(0, { kind: 'up', key: 'primary' });
  for (let i = 0; i < 80; i++) match.step();
  const view = match.snapshot();
  assert(view.boss.hp < view.boss.max);
  assert.equal(
    Object.values(view.stats).reduce((a, b) => a + b, 0),
    view.boss.max - view.boss.hp,
  );
});

test('An area hit affects every Hunter in range and a single knockout leaves the hunt active', () => {
  const saved = createPartyMatch(roster, 12).checkpoint();
  const { world } = saved;
  const boss = world.boss;
  Object.assign(boss, { move: 'stomp', t: phases.stomp.impact - 0.005, d: 1, land: false });
  for (const { hunter } of world.party) hunter.x = boss.x - 40 - hunter.id * 10;
  world.party[0].hunter.hp = 1;
  const outside = world.party[3].hunter;
  outside.x = boss.x - 520;
  const match = createPartyMatch(roster, 0, saved);
  match.step();
  const view = match.snapshot();
  assert.equal(view.mode, 'play');
  assert.deepEqual(
    view.hunters.map(({ hp }) => hp),
    [0, 129, 129, 160],
  );
  assert.equal(view.hunters[0].action, 'faint');
  const x = view.hunters[0].x;
  const startingPose = match.checkpoint().world.party[0].hunter.motion.pose;
  match.input(0, { kind: 'down', key: 'd' });
  match.input(0, { kind: 'down', key: 'q' });
  for (let i = 0; i < 10; i++) match.step();
  assert.deepEqual(
    match.snapshot().hunters.map(({ hp }) => hp),
    [0, 129, 129, 160],
  );
  const falling = match.checkpoint().world.party[0].hunter;
  assert(falling.at > 0);
  assert(falling.red < 0.15);
  assert.notEqual(falling.motion.pose.waist, startingPose.waist);
  assert.equal(falling.x, x);
  const finishing = match.checkpoint();
  Object.assign(finishing.world.boss, { t: phases.stomp.impact - 0.005, land: false });
  for (const { hunter } of finishing.world.party) {
    if (!hunter.hp) continue;
    Object.assign(hunter, { hp: 1, inv: 0, y: 0, x: finishing.world.boss.x - 50, action: 'rest' });
  }
  const lastStand = createPartyMatch(roster, 0, finishing);
  lastStand.step();
  assert(lastStand.snapshot().hunters[0].at > falling.at, 'Party defeat keeps the current fall phase');
  for (let i = 0; i < 180; i++) lastStand.step();
  assert.equal(lastStand.snapshot().mode, 'result');
  assert(lastStand.snapshot().hunters.every(({ hp }) => !hp));
  for (const { hunter } of lastStand.checkpoint().world.party) {
    assert.equal(hunter.action, 'faint');
    assert.equal(hunter.red, 0);
    assert.equal(hunter.at, hunter.duration);
    assert(hunter.motion.pose.spin > 1.3, 'The Hunter stays down after the animation');
  }
});

test('A JSON checkpoint restores room state, input and random progress', () => {
  const match = createPartyMatch(roster, 72);
  match.input(0, { kind: 'down', key: 'd' });
  for (let i = 0; i < 36; i++) match.step();
  match.input(0, { kind: 'up', key: 'd' });
  match.input(0, { kind: 'down', key: 'primary' });
  for (let i = 0; i < 26; i++) match.step();
  match.input(0, { kind: 'up', key: 'primary' });
  match.step();
  const saved = JSON.parse(JSON.stringify(match.checkpoint()));
  assert(saved.world.bolts.length > 0);
  const replay = createPartyMatch(roster, 123, saved);
  for (let i = 0; i < 180; i++) {
    match.step();
    replay.step();
  }
  assert.deepEqual(
    JSON.parse(JSON.stringify(replay.snapshot())),
    JSON.parse(JSON.stringify(match.snapshot())),
  );
});
