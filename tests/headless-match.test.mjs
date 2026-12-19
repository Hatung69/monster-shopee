import assert from 'node:assert/strict';
import test from 'node:test';
import { createMatch, MATCH_STEP } from '../src/game/match.js';
import { getEncounter } from '../src/content/encounters.ts';

test('A seeded hunt reaches results without a DOM and conserves damage', () => {
  assert.equal(typeof document, 'undefined');
  assert.equal(typeof window, 'undefined');
  const first = createMatch({ seed: 42, weapon: 4 });
  const replay = createMatch({ seed: 42, weapon: 4 });
  const other = createMatch({ seed: 24, weapon: 2 });
  const initial = first.snapshot();
  first.setPaused(true);
  first.press('d');
  first.step();
  assert.deepEqual(first.snapshot(), { ...initial, paused: true });
  first.setPaused(false);
  const advance = (i, command) => {
    for (const match of [first, replay]) {
      command?.(match, i);
      match.step();
    }
    other.step();
  };
  assert.equal(MATCH_STEP, 1 / 60);
  for (let i = 0; i < 37; i++) advance(i, (match) => match.press('d'));
  for (const match of [first, replay]) match.release('d');
  assert(first.snapshot().hunter.x > initial.hunter.x);
  for (let i = 0; i < 600; i++) {
    advance(i, (match, frame) => {
      if (frame % 37 === 0) match.press('primary');
      if (frame % 37 === 30) match.release('primary');
    });
  }
  for (let i = 0; i < 4000 && first.snapshot().mode !== 'result'; i++) advance(i);
  const ended = first.snapshot();
  assert.equal(ended.mode, 'result');
  assert.equal(ended.hunter.hp, 0);
  assert(ended.boss.hp < ended.boss.maxHp);
  assert.equal(
    Object.values(ended.damage).reduce((sum, n) => sum + n, 0),
    ended.boss.maxHp - ended.boss.hp,
  );
  assert.deepEqual(ended, replay.snapshot());
  assert.equal(other.snapshot().hunter.weapon, 2);
  ended.damage.head = -1;
  assert(first.snapshot().damage.head >= 0);
  first.restart();
  assert.deepEqual(first.snapshot(), initial);
  assert.equal(replay.snapshot().mode, 'result');
});

test('A headless hunt confirms the selected weapon on key release', () => {
  const encounter = getEncounter('verdant-hollow');
  const match = createMatch({ encounterId: encounter.id });
  assert.equal(match.snapshot().hunter.x, encounter.hunterSpawn);
  assert.equal(match.snapshot().boss.x, encounter.bossSpawn);
  assert.throws(() => createMatch({ encounterId: 'missing' }), /Unknown encounter/);
  match.press('x');
  for (let i = 0; i < 9; i++) match.step();
  assert.equal(match.snapshot().wheel, 'x');
  match.selectWheelSlot(3);
  assert.equal(match.snapshot().hunter.weapon, 0);
  match.release('x');
  assert.equal(match.snapshot().wheel, '');
  assert.equal(match.snapshot().hunter.weapon, 3);
});
