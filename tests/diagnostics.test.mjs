import { prepareGame } from './support/setup.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createDiagnostics,
  recordDamage,
  recordDamageTaken,
  tickDiagnostics,
  combatDps,
  trainingDps,
  summarizeDiagnostics,
} from '../src/game/diagnostics.ts';
import { start } from '../src/game/encounter.js';
import { session, viewport } from '../src/game/state.js';
import { damage } from '../src/combat/damage.js';
import { zones } from '../src/combat/zones.js';
import { battle } from '../src/scenes/battle.js';
import { cameraStep, resize } from '../src/core/viewport.js';

test('Diagnostics tracks DPS, crits, category breakdown, and training idle reset accurately', () => {
  const d = createDiagnostics();
  recordDamage(d, {
    amount: 120,
    part: 'head',
    kind: 'slash',
    physical: 100,
    element: 20,
    blast: 0,
    critical: 1.25,
    elapsed: 1,
  });
  recordDamage(d, {
    amount: 80,
    part: 'body',
    kind: 'bomb',
    elapsed: 3,
  });
  recordDamage(d, {
    amount: 16,
    part: 'body',
    kind: 'poison',
    elapsed: 4,
    isDot: true,
  });
  recordDamageTaken(d, 35);

  assert.equal(d.totalDamage, 216);
  assert.equal(d.hits, 3);
  assert.equal(d.crits, 1);
  assert.equal(d.maxHit, 120);
  assert.equal(d.lastHit, 16);
  assert.equal(d.damageTaken, 35);
  assert.equal(d.hitsTaken, 1);
  assert.equal(
    d.byCategory.physical + d.byCategory.element + d.byCategory.status + d.byCategory.item,
    d.totalDamage,
  );
  assert.equal(d.byCategory.item, 80);
  assert.equal(d.byCategory.status, 16);
  assert.equal(combatDps(d, 4), 54);
  assert.equal(trainingDps(d), 72);

  const summary = summarizeDiagnostics(d, 4);
  assert.equal(summary.critRate, 33);
  assert.equal(summary.dps, 54);

  tickDiagnostics(d, 3.9, true);
  assert.equal(d.windowDamage, 216);
  tickDiagnostics(d, 0.2, true);
  assert.equal(d.windowDamage, 0);
  assert.equal(trainingDps(d), 0);
  assert.equal(d.totalDamage, 216);
});

test('Live combat records exact damage into diagnostics and debug overlays render read-only', () => {
  prepareGame();
  resize();
  start();
  cameraStep(0);
  const b = session.boss;
  const hpBefore = b.hp;
  session.elapsed = 2;
  damage(zones()[0], 150, 'slash');
  const dealt = hpBefore - b.hp;
  assert.equal(session.diagnostics.totalDamage, dealt);
  assert.equal(session.diagnostics.hits, 1);

  viewport.debug.hitboxes = true;
  viewport.debug.ai = true;
  const elapsedBefore = session.elapsed;
  const bossHpBefore = b.hp;
  battle();
  assert.equal(session.elapsed, elapsedBefore);
  assert.equal(b.hp, bossHpBefore);
  viewport.debug.hitboxes = false;
  viewport.debug.ai = false;
});
