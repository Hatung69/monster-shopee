import assert from 'node:assert/strict';
import test from 'node:test';
import { createPartyMatch } from '../src/game/party-match.js';
import { createHunterPrediction } from '../src/online/prediction.js';

test('Local movement and attacks animate before a delayed server acknowledgment', () => {
  const match = createPartyMatch([{ id: 0, weapon: 0 }], 42);
  const prediction = createHunterPrediction();
  const initial = match.snapshot(true);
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
  assert.deepEqual(match.snapshot(true), initial);

  const slow = createHunterPrediction();
  slow.receive(initial, hunter, 0, 0);
  slow.enqueue({ kind: 'down', key: 'd' }, 1, 10);
  slow.receive({ ...initial, frame: 20 }, hunter, 350, 0);
  assert.equal(slow.sample(520).moving, true);
});

test('Acknowledgments retire replayed inputs and authoritative knockback wins immediately', () => {
  const match = createPartyMatch([{ id: 0, weapon: 0 }], 42);
  const prediction = createHunterPrediction();
  const initial = match.snapshot(true);
  prediction.receive(initial, initial.hunters[0], 0, 0);
  prediction.enqueue({ kind: 'down', key: 'd' }, 1, 10);
  prediction.enqueue({ kind: 'up', key: 'd' }, 2, 25);
  match.input(0, { kind: 'down', key: 'd' });
  match.step();
  match.input(0, { kind: 'up', key: 'd' });
  for (let i = 0; i < 30; i++) match.step();
  const confirmed = match.snapshot(true);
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

test('The guest can start the trap animation locally while inventory stays authoritative', () => {
  const match = createPartyMatch([{ id: 0, weapon: 0 }], 42);
  const prediction = createHunterPrediction();
  const initial = match.snapshot(true);
  const hunter = initial.hunters[0];
  prediction.receive(initial, hunter, 0, 0);
  prediction.enqueue({ kind: 'down', key: 'g' }, 1, 5);
  const preview = prediction.sample(20);
  assert.equal(preview.action, 'set');
  assert.equal(preview.traps, hunter.traps);
  assert.deepEqual(match.snapshot(true), initial);
});

test('A delayed acknowledgment never pushes a grounded Hunter back against a held direction', () => {
  const frameMs = 1000 / 60;
  for (const [key, dir] of [
    ['d', 1],
    ['a', -1],
  ]) {
    const match = createPartyMatch([{ id: 0, weapon: 0 }], 42);
    const prediction = createHunterPrediction();
    const initial = match.snapshot(true);
    prediction.receive(initial, initial.hunters[0], 0, 0);
    prediction.enqueue({ kind: 'down', key }, 1, frameMs);
    const packets = [];
    let shown = initial.hunters[0].x;
    for (let frame = 1; frame <= 45; frame++) {
      const now = frame * frameMs;
      if (frame === 10) match.input(0, { kind: 'down', key });
      match.step();
      if (frame % 3 === 0) {
        const view = structuredClone(match.snapshot(true));
        packets.push({ view, sendAt: frame + 9, ack: frame >= 10 ? 1 : 0 });
      }
      while (packets[0]?.sendAt <= frame) {
        const { view, ack } = packets.shift();
        prediction.receive(view, view.hunters[0], now, ack);
      }
      const position = prediction.sample(now).x;
      assert((position - shown) * dir >= -1e-6, key + ' reversed at frame ' + frame);
      shown = position;
    }
    assert((shown - initial.hunters[0].x) * dir > 120);

    const turnAt = 46 * frameMs;
    prediction.enqueue({ kind: 'up', key }, 2, turnAt);
    prediction.enqueue({ kind: 'down', key: dir > 0 ? 'a' : 'd' }, 3, turnAt);
    const afterTurn = prediction.sample(turnAt + 150);
    assert((afterTurn.x - shown) * dir < 0, 'A deliberate reversal follows the new direction');
  }
});

test('Predicted movement progresses between simulation ticks on a high refresh display', () => {
  const initial = createPartyMatch([{ id: 1, weapon: 0 }], 42).snapshot(true);
  const prediction = createHunterPrediction();
  prediction.receive(initial, initial.hunters[0], 0, 0);
  prediction.enqueue({ kind: 'down', key: 'd' }, 1, 12);
  const positions = Array.from({ length: 20 }, (_, i) => prediction.sample(70 + i * 4).x);
  for (let i = 1; i < positions.length; i++) {
    assert(positions[i] > positions[i - 1], 'Held movement advances on every render between ticks');
    assert(positions[i] - positions[i - 1] < 2, 'Each render shows a fraction of the next step');
  }
});
