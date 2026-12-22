import assert from 'node:assert/strict';
import test from 'node:test';
import { hunterAction } from '../src/content/hunter-actions.ts';
import { createHunterProfile, prepareQuest } from '../src/game/profile.ts';
import { validateProfile } from '../src/game/save/validation.ts';
import { solo } from '../src/game/solo.ts';
import { resetHunt } from '../src/game/hunt.js';
import { finish } from '../src/game/finish.js';
import { session } from '../src/game/state.js';
import { hurt } from '../src/combat/damage.js';
import { MAX_HP } from '../src/content/balance.ts';
import { chooseMove } from '../src/wyvern/brain.js';
import { withRandom } from '../src/core/math.ts';
import { catalog } from '../src/content/catalog.ts';

test('Solo hunt settles immediately at finish before ending cinematic completes', () => {
  const profile = createHunterProfile();
  let savedCount = 0;
  solo.connect({
    profile,
    async save() {
      savedCount++;
      return true;
    },
  });
  const questId = catalog.quests.all()[0].id;
  const plan = prepareQuest(solo.profile, questId);
  const run = solo.begin(plan);
  resetHunt(null, plan.encounterId, plan, false);
  session.soloRun = run;
  session.boss.hp = 0;

  finish(true);

  assert.equal(session.mode, 'ending');
  assert.equal(solo.active, null);
  assert.equal(solo.lastResult?.outcome, 'won');
  assert.equal(solo.lastResult?.run, run);
  assert.equal(savedCount, 1);
  assert.equal(solo.profile.hunts.won, 1);

  // Calling finish or settle again does not double-settle.
  finish(true);
  assert.equal(solo.settle(run, session, 'won'), null);
  assert.equal(savedCount, 1);
  assert.equal(solo.profile.hunts.won, 1);
});

test('Standardized Hunter revive resets transient combat states, buffs, debuffs and bombs', () => {
  const profile = createHunterProfile();
  const firstQuest = catalog.quests.all()[0];
  profile.hunts.won = 1;
  profile.clears[firstQuest.id] = 1;
  solo.connect({ profile, async save() { return true; } });
  const quest = catalog.quests.all().find((q) => (q.faintLimit ?? 1) > 1);
  assert.ok(quest, 'Expected at least one multi-faint quest');
  const plan = prepareQuest(solo.profile, quest.id);
  const run = solo.begin(plan);
  resetHunt(null, plan.encounterId, plan, false);
  session.soloRun = run;

  const p = session.player;
  p.x = 1234;
  p.hp = 1;
  p.st = 12;
  p.burn = 5;
  p.poison = 4;
  p.dizzy = 1;
  p.static = 1;
  p.buildup = 50;
  p.ward = 3;
  p.boost = 2;
  p.boostT = 4;
  p.combo = 3;
  p.demon = true;
  p.sheathed = true;
  p.buffs.attack = { amount: 0.15, seconds: 20, duration: 30 };
  p.debuffs = { defense: { amount: 0.15, seconds: 10, duration: 10 } };
  p.bomb = { x: 1200, y: -64, f: 1, age: 0.1, power: 180, radius: 135 };

  hurt(999, p.x + 100, 'bite');

  assert.equal(session.mode, 'play');
  assert.equal(session.faints, 1);
  assert.equal(p.hp, MAX_HP);
  assert.equal(p.trail, MAX_HP);
  assert.equal(p.st, 100);
  assert.equal(p.action, hunterAction.rest);
  assert.equal(p.inv, 2);
  assert.equal(p.burn, 0);
  assert.equal(p.poison, 0);
  assert.equal(p.dizzy, 0);
  assert.equal(p.static, 0);
  assert.equal(p.buildup, 0);
  assert.equal(p.ward, 0);
  assert.equal(p.boost, 0);
  assert.equal(p.boostT, 0);
  assert.equal(p.combo, 0);
  assert.equal(p.demon, false);
  assert.equal(p.sheathed, false);
  assert.deepEqual(p.buffs, {});
  assert.deepEqual(p.debuffs, {});
  assert.equal(p.bomb, null);

  // Clean up active solo run
  solo.settle(run, session, 'abandoned');
});

test('Wyvern AI recognizes hunterAction.hone as sharpening and punishes with combos', () => {
  resetHunt(null, undefined, undefined, false);
  const p = session.player;
  const b = session.boss;
  b.step = 2;
  b.x = p.x + 520;
  b.f = 1;
  p.action = hunterAction.hone;
  let comboPlanned = false;
  withRandom(() => 0.75, () => {
    // 0.75 is between 0.62 (normal combo threshold) and 0.85 (punish combo threshold).
    chooseMove();
    comboPlanned = (b.comboQueue?.length ?? 0) > 0;
  });
  assert.equal(comboPlanned, true);
});

test('Save validation enforces cross-field consistency for clears, mastery, bestTimes and pouch', () => {
  const questId = catalog.quests.all()[0].id;

  const overClears = createHunterProfile();
  overClears.hunts.won = 1;
  overClears.clears[questId] = 2;
  assert.throws(() => validateProfile(overClears), /Invalid hunter save/);

  const overMastery = createHunterProfile();
  overMastery.hunts.won = 1;
  overMastery.mastery.great = 1;
  overMastery.mastery.long = 1;
  assert.throws(() => validateProfile(overMastery), /Invalid hunter save/);

  const orphanBestTime = createHunterProfile();
  orphanBestTime.bestTimesMs[questId] = 12345;
  assert.throws(() => validateProfile(orphanBestTime), /Invalid hunter save/);

  const materialInPouch = createHunterProfile();
  materialInPouch.pouch['cinder-scale'] = 1;
  assert.throws(() => validateProfile(materialInPouch), /Invalid hunter save/);

  const valid = createHunterProfile();
  valid.hunts.won = 2;
  valid.clears[questId] = 2;
  valid.mastery.great = 2;
  valid.bestTimesMs[questId] = 45000;
  valid.pouch['might-seed'] = 2;
  const checked = validateProfile(valid);
  assert.equal(checked.clears[questId], 2);
  assert.equal(checked.bestTimesMs[questId], 45000);
  assert.equal(checked.pouch['might-seed'], 2);
});
