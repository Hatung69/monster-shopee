import assert from 'node:assert/strict';
import test from 'node:test';
import { createPartyMatch } from '../src/game/party-match.js';
import { createHunterPrediction } from '../src/online/prediction.js';

test('Local movement and attacks animate before a delayed server acknowledgment', () => {
  const match = createPartyMatch([{ id: 0, weapon: 0 }], 42);
  const prediction = createHunterPrediction();
  const initial = match.snapshot();
  const hunter = initial.hunters[0];
  prediction.receive(initial, hunter, 0, 0);
  prediction.enqueue({ kind: 'down', key: 'd' }, 1, 10);
  const walking = prediction.sample(25);
  assert(walking.x > hunter.x);
  assert.equal(walking.moving, true);
  prediction.enqueue({ kind: 'down', key: 'primary' }, 2, 27);
  assert.equal(prediction.sample(41).action, 'charge');
  prediction.enqueue({ kind: 'up', key: 'primary' }, 3, 64);
  assert.equal(prediction.sample(82).action, 'slash');
  assert.equal(prediction.sample(82).hp, hunter.hp);
  assert.deepEqual(match.snapshot(), initial);

  const slow = createHunterPrediction();
  slow.receive(initial, hunter, 0, 0);
  slow.enqueue({ kind: 'down', key: 'd' }, 1, 10);
  slow.receive({ ...initial, frame: 20 }, hunter, 350, 0);
  assert.equal(slow.sample(520).moving, true);
});

test('Acknowledgments retire replayed inputs and authoritative knockback wins immediately', () => {
  const match = createPartyMatch([{ id: 0, weapon: 0 }], 42);
  const prediction = createHunterPrediction();
  const initial = match.snapshot();
  prediction.receive(initial, initial.hunters[0], 0, 0);
  prediction.enqueue({ kind: 'down', key: 'd' }, 1, 10);
  prediction.enqueue({ kind: 'up', key: 'd' }, 2, 25);
  match.input(0, { kind: 'down', key: 'd' });
  match.step();
  match.input(0, { kind: 'up', key: 'd' });
  for (let i = 0; i < 30; i++) match.step();
  const confirmed = match.snapshot();
  prediction.receive(confirmed, confirmed.hunters[0], 290, 2);
  assert.equal(prediction.sample(350).moving, false);
  assert(Math.abs(prediction.sample(500).x - confirmed.hunters[0].x) < 1);

  prediction.enqueue({ kind: 'down', key: ' ' }, 3, 510);
  assert.equal(prediction.sample(525).action, 'roll');
  const damage = { ...confirmed.hunters[0], hp: 100, x: 165, action: 'hurt' };
  prediction.receive({ ...confirmed, hunters: [damage] }, damage, 540, 2);
  const hit = prediction.sample(550);
  assert.equal(hit.action, 'hurt');
  assert.equal(hit.x, 165);
  assert.equal(hit.hp, 100);
  assert.equal(hit.st, damage.st);
});
