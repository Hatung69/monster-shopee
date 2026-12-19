import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSnapshotPlayback } from '../src/online/playback.js';

test('Snapshot playback holds at the latest frame and eases forward after a packet gap', () => {
  const playback = createSnapshotPlayback();
  assert.equal(playback.sample(12, 18, 0, 0), 15);
  assert.equal(playback.sample(12, 18, 0, 50), 18);
  assert.equal(playback.sample(12, 18, 0, 100), 18);

  const recovered = playback.sample(12, 27, 116, 116);
  assert.ok(recovered > 18 && recovered < 20);
  assert.ok(playback.sample(12, 27, 116, 133) > recovered);
  assert.ok(playback.sample(12, 30, 166, 166) < 27);
  for (let latest = 33; latest <= 54; latest += 3) {
    const received = 166 + ((latest - 30) * 50) / 3;
    playback.sample(latest - 21, latest, received, received);
  }
  assert.equal(playback.sample(33, 54, 566, 566), 51);
});

test('Snapshot playback stays within buffered frames and resyncs after the tab sleeps', () => {
  const playback = createSnapshotPlayback();
  assert.equal(playback.sample(9, 9, 0, 0), 9);
  assert.equal(playback.sample(9, 12, 25, 25), 9);
  assert.equal(playback.sample(15, 36, 40, 40), 33);
  assert.equal(playback.sample(36, 57, 1000, 1000), 54);
});
