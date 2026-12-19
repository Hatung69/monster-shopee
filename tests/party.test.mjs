import assert from 'node:assert/strict';
import test from 'node:test';
import { createPartyMatch } from '../src/game/party-match.js';
import { phases } from '../src/wyvern/patterns.ts';

const roster = [4, 0, 1, 5].map((weapon, id) => ({ id, weapon }));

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
  assert.equal(after.hunters[2].weapon, 3);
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
  for (let i = 0; i < 10; i++) match.step();
  assert.deepEqual(
    match.snapshot().hunters.map(({ hp }) => hp),
    [0, 129, 129, 160],
  );
  const finishing = match.checkpoint();
  Object.assign(finishing.world.boss, { t: phases.stomp.impact - 0.005, land: false });
  for (const { hunter } of finishing.world.party) {
    if (!hunter.hp) continue;
    Object.assign(hunter, { hp: 1, inv: 0, y: 0, x: finishing.world.boss.x - 50, action: 'rest' });
  }
  const lastStand = createPartyMatch(roster, 0, finishing);
  for (let i = 0; i < 180; i++) lastStand.step();
  assert.equal(lastStand.snapshot().mode, 'result');
  assert(lastStand.snapshot().hunters.every(({ hp }) => !hp));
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

test('Cancelling stale controls stops a charged attack without releasing it', () => {
  for (const [weapon, charging] of [
    [0, 'charge'],
    [4, 'draw'],
  ]) {
    const match = createPartyMatch([{ id: 0, weapon }], 42);
    match.input(0, { kind: 'down', key: 'primary' });
    for (let i = 0; i < 28; i++) match.step();
    assert.equal(match.snapshot().hunters[0].action, charging);
    match.input(0, { kind: 'cancel' });
    match.step();
    const view = match.snapshot();
    assert.equal(view.hunters[0].action, 'rest');
    assert.equal(view.hunters[0].level, 0);
    assert.equal(view.bolts.length, 0);
    assert.equal(view.boss.hp, view.boss.max);
  }
});
