import './support/setup.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createSoloGame } from '../src/game/solo.ts';
import { prepareQuest } from '../src/game/profile.ts';
import { validateProfile } from '../src/game/save/validation.ts';
import { resetHunt } from '../src/game/hunt.js';
import { session, feedback } from '../src/game/state.js';
import { tick } from '../src/game/simulation.js';
import { finish } from '../src/game/finish.js';
import { hurt } from '../src/combat/damage.js';
import { catalog } from '../src/content/catalog.ts';
import { registry } from '../src/content/core/registry.ts';
import { validateContent } from '../src/content/core/validation.ts';

const base = 'hunt-cindercrest',
  wings = 'broken-wings',
  speed = 'against-the-clock';
function launch(game, id) {
  const plan = prepareQuest(game.profile, id);
  resetHunt(null, plan.encounterId, plan);
  session.soloRun = game.begin(plan);
}
function settle(game) {
  const result = game.settle(session.soloRun, session, session.outcome);
  assert.equal(game.settle(session.soloRun, session, session.outcome), null);
  return result;
}
function slay(game, time, broken = false) {
  session.boss.broken.wings = broken;
  session.elapsed = time;
  session.boss.hp = 0;
  finish(true);
  return settle(game);
}
function unlockedGame() {
  const game = createSoloGame();
  assert.throws(() => prepareQuest(game.profile, wings), /Locked/);
  launch(game, base);
  slay(game, 90);
  return game;
}
test('Shared encounter quests gate on clears and persist independent records across old saves', () => {
  const game = unlockedGame();
  const old = structuredClone(game.profile);
  delete old.bestTimesMs;
  const loaded = createSoloGame(validateProfile(old));
  assert.deepEqual(loaded.profile.bestTimesMs, {});
  launch(loaded, wings);
  const loss = slay(loaded, 12);
  assert.equal(loss.outcome, 'lost');
  assert.equal(loss.rewards.gold, 0);
  assert.equal(loaded.profile.clears[wings], undefined);
  launch(loaded, wings);
  const first = slay(loaded, 65, true);
  assert.equal(first.firstClear, true);
  assert.equal(first.rewards.items['cinder-wing'], 2);
  launch(loaded, wings);
  assert.equal(slay(loaded, 70, true).rewards.items['cinder-wing'], 1);
  const saved = validateProfile(loaded.profile);
  assert.equal(saved.bestTimesMs[wings], 65000);
  assert.equal(saved.clears[wings], 2);
  assert.equal(saved.clears[base], 1);
  assert.equal(saved.clears[speed], undefined);
});
test('A timed hunt respects pause and hitstop and expires before another attack', () => {
  const game = unlockedGame();
  launch(game, speed);
  session.elapsed = 299.99;
  session.paused = true;
  tick(0.02);
  session.paused = false;
  feedback.hitstop = 0.01;
  tick(0.02);
  assert.equal(session.elapsed, 299.99);
  tick(0.02);
  assert.equal(session.mode, 'ending');
  assert.equal(session.elapsed, 300);
  const report = settle(game);
  assert.equal(report.outcome, 'lost');
  assert.equal(report.rewards.gold, 0);
  launch(game, speed);
  const win = slay(game, 299.99);
  assert.equal(win.outcome, 'won');
  assert.equal(win.rewards.items['cinder-scale'], 4);
});
test('Extra faint preserves spent supplies and part progress, then fails on the limit', () => {
  const game = unlockedGame();
  launch(game, wings);
  session.player.potions = 1;
  session.boss.broken.wings = true;
  Object.assign(session.player,{dizzy:2,static:1,buildup:80,poison:3,burn:2});
  hurt(9999, session.boss.x);
  for(const key of ['dizzy','static','buildup','poison','burn'])assert.equal(session.player[key],0);
  assert.equal(session.mode, 'play');
  assert.equal(session.faints, 1);
  assert.ok(session.player.hp > 0);
  assert.equal(session.player.potions, 1);
  assert.equal(session.boss.broken.wings, true);
  session.player.inv = 0;
  hurt(9999, session.boss.x);
  assert.equal(session.outcome, 'lost');
  assert.equal(settle(game).rewards.gold, 0);
  launch(game, wings);
  assert.equal(session.faints, 0);
  assert.equal(game.settle(session.soloRun, session, 'abandoned').outcome, 'abandoned');
  assert.equal(game.profile.clears[wings], undefined);
});
test('Reject invalid quest limits and unknown objectives while accepting capture objectives', () => {
  const q = catalog.quests.get(base);
  const captureQuests = registry('quest', [{ ...q, objective: { ...q.objective, type: 'capture' } }]);
  validateContent({ ...catalog, quests: captureQuests });
  for (const changes of [
    { timeLimit: 0 },
    { faintLimit: 1.5 },
    { objective: { ...q.objective, type: 'escort' } },
  ]) {
    const quests = registry('quest', [{ ...q, ...changes }]);
    assert.throws(() => validateContent({ ...catalog, quests }), /limit|unsupported quest/);
  }
});
