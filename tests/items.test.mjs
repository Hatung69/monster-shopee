import './support/setup.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { items, fieldPouch, quickItems } from '../src/content/items/index.ts';
import {
  fieldEffects,
  registerItemEffect,
  hasItemEffect,
  getItemEffect,
  useFieldItem,
  tickItems,
} from '../src/hunter/field-items.js';
import { createHunterProfile, prepareHunt, prepareQuest } from '../src/game/profile.ts';
import { createSoloGame } from '../src/game/solo.ts';
import { previewTransaction, settleInventory } from '../src/game/inventory.ts';
import { defaultEncounterId } from '../src/content/encounters.ts';
import { resetHunt } from '../src/game/hunt.js';
import { session } from '../src/game/state.js';
import { wheelCommands, chooseWheelSlot } from '../src/input/commands.js';
import { resolveHit } from '../src/combat/status.js';
import { zones } from '../src/combat/zones.js';
import { hunterStates, bossStates } from '../src/ui/conditions.js';
import { checkBindings } from '../src/game/content-check.js';
import { spend } from '../src/hunter/actions.js';
import { hunterStep } from '../src/hunter/controller.js';
import { bossStep } from '../src/bosses/actions.js';
import { setMove } from '../src/bosses/moves.js';

test('Item Effect Registry supports registering custom handlers without modifying core systems', () => {
  assert.ok(hasItemEffect('buff'));
  assert.ok(hasItemEffect('debuff'));
  assert.ok(hasItemEffect('cleanse'));
  assert.ok(hasItemEffect('explode'));
  assert.equal(hasItemEffect('nonexistent'), false);

  let called = false;
  registerItemEffect('custom-test', (p, e) => {
    called = e.value === 42;
    return true;
  });
  assert.ok(hasItemEffect('custom-test'));
  assert.equal(getItemEffect('custom-test')({}, { value: 42 }), true);
  assert.equal(called, true);
  delete fieldEffects['custom-test'];
  checkBindings();
});

test('Dynamic pouch, wheel commands, cooldowns, buffs, debuffs and throwables work end-to-end', () => {
  const profile = createHunterProfile();
  profile.box['might-seed'] = 2;
  profile.box['guard-seed'] = 1;
  profile.box['sunder-pod'] = 1;
  profile.box['fire-bomb'] = 1;
  profile.box['antidote'] = 1;

  for (const id of ['might-seed', 'guard-seed', 'sunder-pod', 'fire-bomb', 'antidote']) {
    const next = previewTransaction(profile, { action: 'pack', id });
    assert.ok(next, 'Should allow packing ' + id);
    Object.assign(profile, next);
  }
  const packed = fieldPouch(profile.pouch);
  assert.equal(packed['might-seed'], 1);
  assert.equal(packed['sunder-pod'], 1);

  const plan = prepareHunt(profile, defaultEncounterId);
  resetHunt(null, plan.encounterId, plan, false);
  const p = session.player;
  const b = session.boss;

  const commands = wheelCommands();
  assert.equal(commands.length, quickItems.length + 5);
  assert.ok(commands.includes('might-seed'));
  assert.ok(commands.includes('sunder-pod'));

  const target = zones()[0];
  const baseHit = resolveHit(p, b, target, 100, 'slash').physical;

  // Use Might Seed via wheel slot
  const mightIndex = commands.indexOf('might-seed');
  chooseWheelSlot('tab', mightIndex);
  assert.equal(p.items['might-seed'], 0);
  assert.ok(p.itemCooldowns['might-seed'] > 0);
  assert.ok(p.buffs.attack?.seconds > 0);
  assert.equal(hunterStates(p).some((s) => s.name === 'Attack Seed'), true);

  const buffedHit = resolveHit(p, b, target, 100, 'slash').physical;
  assert.ok(buffedHit > baseHit, 'Attack buff should increase physical damage');

  // Use Sunder Pod to debuff boss defense
  useFieldItem(p, 'sunder-pod');
  assert.equal(p.items['sunder-pod'], 0);
  assert.ok(b.debuffs.defense?.seconds > 0);
  assert.ok(bossStates(b).some((s) => s.name === 'Defense Down'));

  const sunderedHit = resolveHit(p, b, target, 100, 'slash').physical;
  assert.ok(sunderedHit > buffedHit, 'Boss defense debuff should further increase damage');

  // Antidote cleanses poison & hunter debuffs
  p.poison = 5;
  p.debuffs.attack = { amount: 0.15, seconds: 10, duration: 10 };
  useFieldItem(p, 'antidote');
  assert.equal(p.poison, 0);
  assert.deepEqual(p.debuffs, {});

  // Fire Bomb throwable explodes after flight time and deals damage if in range
  p.x = b.x - 240;
  p.f = 1;
  const hpBefore = b.hp;
  useFieldItem(p, 'fire-bomb');
  assert.ok(p.bomb);
  for (let i = 0; i < 35; i++) tickItems(p, 1 / 60, b);
  assert.equal(p.bomb, null);
  assert.ok(b.hp < hpBefore, 'Fire Bomb should damage overlapping boss zone');

  // Settlement deducts spent packed items from profile pouch
  const rewards = settleInventory(
    profile,
    plan,
    { potions: 0, flashPods: 0, traps: 0 },
    false,
    b.broken,
    Math.random,
    p.items,
  );
  assert.equal(rewards.personal['might-seed'], 1);
  assert.equal(rewards.personal['sunder-pod'], 1);
  assert.equal(rewards.personal['fire-bomb'], 1);
  assert.equal(profile.pouch['might-seed'], 0);
  assert.equal(profile.pouch['sunder-pod'], 0);

  // Cooldowns & buffs expire cleanly
  tickItems(p, 60, b);
  assert.equal(p.itemCooldowns['might-seed'], 0);
  assert.equal(p.buffs.attack, undefined);
  assert.equal(b.debuffs.defense, undefined);
  assert.ok(items.get('sunder-pod').rarity === 3);
});

test('Max Potion, Demondrug stacking, Dash Juice stamina reduction, Shock Trap and Tranq Capture work end-to-end', () => {
  const game = createSoloGame();
  const profile = game.profile;
  profile.gold = 2000;
  for (const [id, qty] of [
    ['max-potion', 1],
    ['might-seed', 1],
    ['demondrug', 1],
    ['dash-juice', 1],
    ['shock-trap', 1],
    ['tranq-bomb', 2],
  ]) {
    assert.ok(game.transact({ action: 'buy', id, quantity: qty }), 'Buy ' + id);
  }

  const plan = prepareQuest(profile, 'hunt-cindercrest');
  const run = game.begin(plan);
  resetHunt(null, plan.encounterId, plan, false);
  const p = session.player;
  const b = session.boss;

  // Max Potion heals directly to 100% HP
  p.hp = 15;
  useFieldItem(p, 'max-potion');
  assert.equal(p.hp, 160);
  assert.equal(p.items['max-potion'], 0);

  // Attack Seed and Demondrug stack cleanly in different buff channels
  const target = zones()[0];
  const baseHit = resolveHit(p, b, target, 100, 'slash').physical;
  useFieldItem(p, 'might-seed');
  const seedHit = resolveHit(p, b, target, 100, 'slash').physical;
  useFieldItem(p, 'demondrug');
  const stackedHit = resolveHit(p, b, target, 100, 'slash').physical;
  assert.ok(seedHit > baseHit);
  assert.ok(stackedHit > seedHit);
  assert.ok(hunterStates(p).some((s) => s.name === 'Demondrug'));

  // Dash Juice reduces stamina consumption and speeds up stamina recovery
  useFieldItem(p, 'dash-juice');
  assert.ok(hunterStates(p).some((s) => s.name === 'Dash Juice'));
  p.st = 100;
  assert.ok(spend(25));
  assert.equal(p.st, 85); // 25 * (1 - 0.4) = 15 spent
  p.regen = 0;
  const stBefore = p.st;
  hunterStep(0.1);
  assert.ok(p.st - stBefore > 3.2, 'Dash Juice boosts stamina regen');

  // Shock Trap traps the weakened boss and 2 Tranq Bombs capture it alive
  p.x = b.x - 40;
  p.f = 1;
  useFieldItem(p, 'shock-trap');
  assert.equal(session.snare?.kind, 'shock');
  setMove('wait', 5);
  b.hp = Math.floor(b.max * 0.2); // Weakened <= 25% HP
  bossStep(1 / 60);
  assert.equal(b.trapKind, 'shock');
  assert.ok(b.caught > 0);
  assert.equal(session.mode, 'play');

  // First Tranq Bomb applies 1/2 buildup without finishing
  useFieldItem(p, 'tranq-bomb');
  assert.equal(b.tranq, 1);
  assert.equal(session.mode, 'play');
  assert.ok(bossStates(b).some((s) => s.name === 'Tranq 1/2'));

  // Second Tranq Bomb triggers Capture immediately
  p.itemCooldowns['tranq-bomb'] = 0;
  useFieldItem(p, 'tranq-bomb');
  assert.equal(session.captured, true);
  assert.equal(session.outcome, 'won');
  assert.equal(session.mode, 'ending');

  // Capture grants bonus capture materials on settlement
  const res = game.settle(run, session, 'won');
  assert.ok(res);
  assert.equal(res.captured, true);
  assert.ok((res.rewards.items['cinder-scale'] ?? 0) >= 5, 'Completion + capture scales awarded');
});
