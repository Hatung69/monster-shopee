import assert from 'node:assert/strict';
import test from 'node:test';
import { MATCH_STEP } from '../src/game/match.js';
import { createHostMatch } from '../src/online/host-match.js';
import { heldBits } from '../src/online/room-wire.js';

const roster = Array.from({ length: 4 }, (_, id) => ({ id, weapon: 0 }));

test('Host input advances the local hunt without a relay or any guest packets', () => {
  const host = createHostMatch(roster.slice(0, 1), 42);
  const x = host.match.snapshot().hunters[0].x;
  host.match.input(0, { kind: 'down', key: 'd' });
  host.advance(MATCH_STEP);
  assert.equal(host.match.frame, 1);
  assert(host.match.snapshot().hunters[0].x > x);
});

test('The host expires buffered movement, dodges and traps even when its simulation was stalled', () => {
  let now = 0;
  const host = createHostMatch(roster, 42, () => now);
  const base = host.snapshot();
  const send = (seq, frame, move, action) => host.receive({ id: 1, seq, frame, move, held: 0, action });
  now = 650;
  send(1, base.frame, 1);
  send(2, base.frame, 0, { kind: 'down', key: ' ' });
  send(3, base.frame, 0, { kind: 'down', key: 'g' });
  host.advance(MATCH_STEP);
  const recovered = host.snapshot();
  assert.equal(recovered.hunters[1].x, base.hunters[1].x);
  assert.equal(recovered.hunters[1].action, 'rest');
  assert.equal(recovered.snare, null);
  assert.equal(recovered.hunters[1].traps, base.hunters[1].traps);

  send(4, recovered.frame, 1);
  send(5, recovered.frame, -1);
  send(4, recovered.frame, 1);
  host.advance(MATCH_STEP);
  assert(host.snapshot().hunters[1].x < base.hunters[1].x);
});

test('Missing guest controls cancel a charged attack without firing it', () => {
  let now = 0;
  const host = createHostMatch(roster, 42, () => now);
  const initial = host.snapshot();
  host.receive({
    id: 1,
    seq: 1,
    frame: initial.frame,
    move: 0,
    held: heldBits({ primary: true }),
    action: { kind: 'down', key: 'primary' },
  });
  host.advance(MATCH_STEP);
  assert.equal(host.match.snapshot().hunters[1].action, 'charge');
  now = 320;
  host.advance(MATCH_STEP);
  const stopped = host.match.snapshot();
  assert.equal(stopped.hunters[1].action, 'rest');
  assert.equal(stopped.boss.hp, initial.boss.hp);
});

test('A stable 425 ms relay path accepts timely actions but still drops a stalled burst', () => {
  let now = 0;
  const host = createHostMatch(roster, 42, () => now);
  const first = host.snapshot();
  now = 425;
  host.receive({ id: 1, seq: 1, frame: first.frame, held: 0, move: 0, waited: 0 });
  host.advance(MATCH_STEP);
  const latest = host.snapshot();
  now += 453;
  host.receive({
    id: 1,
    seq: 2,
    frame: latest.frame,
    held: 0,
    move: 0,
    waited: 25,
    action: { kind: 'down', key: 'g' },
  });
  host.advance(MATCH_STEP);
  const active = host.snapshot();
  assert.equal(active.hunters[1].action, 'set');
  assert.equal(active.inputAcks[1], 2);
  now += 650;
  host.receive({
    id: 2,
    seq: 1,
    frame: active.frame,
    held: 0,
    move: 0,
    waited: 0,
    action: { kind: 'down', key: ' ' },
  });
  host.advance(MATCH_STEP);
  const dropped = host.snapshot();
  assert.equal(dropped.hunters[2].action, 'rest');
  assert.equal(dropped.inputAcks[2], 1);
});
