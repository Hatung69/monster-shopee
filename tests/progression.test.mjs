import assert from 'node:assert/strict';
import test from 'node:test';
import { hunterRank, masteryLevel } from '../src/game/gear.ts';
import { createHunterProfile } from '../src/game/profile.ts';
import { validateProfile } from '../src/game/save/validation.ts';
import { createSoloGame } from '../src/game/solo.ts';
import { prepareQuest, equipWeapon } from '../src/game/profile.ts';
import {
  LocalStorageProvider,
  decodeProfile,
  openSave,
  saveKey,
  saveVersion,
} from '../src/game/save.ts';

const quest = 'hunt-cindercrest';
const potion = 'mega-potion';
const forge = { action: 'forge', id: 'forge-cinder' };
function storage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}
function settle(game, outcome = 'won', potions = 3, wings = false) {
  const run = game.begin(prepareQuest(game.profile, quest));
  const state = {
    encounterId: run.encounterId,
    elapsed: 30,
    stats: {},
    boss: { hp: outcome === 'won' ? 0 : 1, broken: { wings } },
    player: { potions, pods: 2, traps: 2, evades: 0, rides: 0 },
  };
  assert.equal(game.transact({ action: 'buy', id: potion }), false);
  const result = game.settle(run, state, outcome);
  assert.equal(game.settle(run, state, outcome), null);
  return result;
}

test('Shop buys fill pouch first then overflow to box, sells only box goods, and enforces limits', () => {
  const game = createSoloGame(),
    p = game.profile;
  const act = (action, id = potion, quantity = 1) => game.transact({ action, id, quantity });
  assert.equal(act('sell'), false);
  // Buying 6 Mega Potions (240G) puts 5 into pouch (cap 5) and 1 into box.
  assert.ok(act('buy', potion, 6));
  assert.equal(p.pouch[potion], 5);
  assert.equal(p.box[potion], 1);
  assert.equal(p.gold, 60);
  // Selling sells from box only.
  assert.ok(act('sell', potion, 1));
  assert.equal(act('sell', potion, 1), false);
  assert.equal(p.gold, 80);
  // Store moves from pouch to box; pack moves back.
  assert.ok(act('store', potion, 1));
  assert.equal(p.pouch[potion], 4);
  assert.equal(p.box[potion], 1);
  // Buying 1 Vine Trap (80G) goes directly into pouch, leaving 0G.
  assert.ok(act('buy', 'vine-trap', 1));
  assert.equal(p.gold, 0);
  assert.equal(p.pouch['vine-trap'], 1);
  assert.equal(act('buy', potion, 1), false);
  assert.equal(prepareQuest(p, quest).provisions.traps, 3);
  p.box[potion] = 99;
  assert.equal(act('store', potion, 1), false);
  assert.equal(p.pouch[potion], 4);
  assert.equal(act('pack', 'cinder-scale', 1), false);
});

test('Issued supplies are consumed before personal stock on retries, abandon and defeat', () => {
  const game = createSoloGame(),
    p = game.profile;
  p.pouch[potion] = 2;
  const abandon = settle(game, 'abandoned', 2);
  assert.equal(abandon.run.provisions.potions, 5);
  assert.deepEqual(abandon.rewards.personal, {});
  assert.equal(p.pouch[potion], 2);
  const loss = settle(game, 'lost', 1, true);
  assert.deepEqual(loss.rewards.personal, { [potion]: 1 });
  assert.equal(p.pouch[potion], 1);
  assert.equal(p.gold, 300);
  assert.deepEqual(p.box, {});
  assert.deepEqual(p.clears, {});
  assert.equal(settle(game, 'won', 0).run.provisions.potions, 4);
  assert.equal(p.pouch[potion], 0);
  assert.equal(prepareQuest(p, quest).provisions.potions, 3);
});

test('First clear funds a single forge without wing breaks and persists ownership separately from Equip', async () => {
  const db = storage(),
    game = createSoloGame(),
    p = game.profile;
  game.connect(await openSave(new LocalStorageProvider(db), assertSilent));
  p.gold = 0;
  assert.equal(game.transact(forge), false);
  const reward = settle(game).rewards;
  assert.deepEqual(reward.items, { 'cinder-scale': 3 });
  assert.equal(p.gold, 600);
  assert.equal(p.clears[quest], 1);
  assert.ok(game.transact(forge));
  assert.equal(p.gold, 200);
  assert.equal(p.box['cinder-scale'], 0);
  assert.equal(p.equipped.great, 'great');
  equipWeapon(p, 'variant-cinder');
  await game.persist();
  const loaded = (await openSave(new LocalStorageProvider(db), assertSilent)).profile;
  assert.deepEqual(loaded, p);
  assert.equal(prepareQuest(loaded, quest).weaponCards[0].stats.attack, 110);
  const next = settle(game, 'won', 3, true);
  assert.equal(next.rewards.items['cinder-wing'], 1);
  const copy = structuredClone(p);
  assert.equal(game.transact(forge), false);
  assert.deepEqual(p, copy);
  p.box['cinder-scale'] = 998;
  const overflow = settle(game).rewards;
  assert.equal(overflow.items['cinder-scale'], 1);
  assert.equal(overflow.overflow['cinder-scale'], 2);
  assert.equal(p.box['cinder-scale'], 999);
});

function assertSilent(message) {
  assert.equal(message, '');
}

test('Saves reject corrupt references, invalid stacks and unknown versions without overwriting data', async () => {
  const db = storage(),
    messages = [];
  const store = await openSave(new LocalStorageProvider(db), (m) => messages.push(m));
  assert.ok(await store.save(store.profile));
  const raw = db.getItem(saveKey);
  for (const changes of [
    { gold: -1 },
    { equipped: {} },
    { box: { bad: 1 } },
    { pouch: { [potion]: 6 } },
    { pouch: { 'cinder-scale': 1 } },
    { hunts: {} },
  ]) {
    const data = JSON.parse(raw);
    Object.assign(data.profile, changes);
    assert.throws(() => decodeProfile(JSON.stringify(data)));
  }
  store.profile.gold = 120;
  assert.ok(await store.save(store.profile));
  db.setItem(saveKey, 'bad');
  const backup = await openSave(new LocalStorageProvider(db), (m) => messages.push(m));
  assert.equal(backup.profile.gold, 300);
  assert.match(messages.at(-1), /Recovered/);
  const future = JSON.stringify({ version: saveVersion + 1 });
  db.setItem(saveKey, future);
  const locked = await openSave(new LocalStorageProvider(db), (m) => messages.push(m));
  assert.equal(await locked.save(locked.profile), false);
  assert.match(messages.at(-1), /Newer/);
  assert.equal(db.getItem(saveKey), future);
});

test('Stale tabs and failed writes leave the last committed profile intact', async () => {
  const db = storage(),
    messages = [];
  const a = await openSave(new LocalStorageProvider(db), assertSilent),
    b = await openSave(new LocalStorageProvider(db), (m) => messages.push(m));
  assert.ok(await a.save(a.profile));
  assert.equal(await b.save(b.profile), false);
  assert.match(messages.at(-1), /another tab/);
  const store = await openSave(new LocalStorageProvider(db), (m) => messages.push(m));
  db.setItem = () => {
    throw Error('quota');
  };
  store.profile.gold = 123;
  assert.equal(await store.save(store.profile), false);
  assert.equal(decodeProfile(db.getItem(saveKey)).gold, 300);
  assert.match(messages.at(-1), /could not/);
});

test('Version 1 migrates on write and queued saves preserve order across a failed write', async () => {
  const original = createSoloGame().profile;
  original.gold = 57;
  const legacy = JSON.stringify({ version: 1, profile: original });
  let raw = legacy,
    active = 0;
  const seen = [],
    warnings = [];
  const store = await openSave(
    {
      async load() {
        return raw;
      },
      async save(next, expected, verified) {
        active++;
        await new Promise((resolve) => setImmediate(resolve));
        seen.push([JSON.parse(next).profile.gold, active, expected === raw, verified === raw]);
        active--;
        if (seen.length === 2) throw Error('offline');
        raw = next;
      },
    },
    (message) => warnings.push(message),
  );
  assert.deepEqual(store.profile, original);
  assert.equal(raw, legacy);
  const writes = [56, 55, 54].map((gold) => {
    store.profile.gold = gold;
    return store.save(store.profile);
  });
  assert.equal(await store.flush(), true);
  assert.deepEqual(await Promise.all(writes), [true, false, true]);
  assert.deepEqual(seen, [
    [56, 1, true, true],
    [55, 1, true, true],
    [54, 1, true, true],
  ]);
  assert.equal(JSON.parse(raw).revision, 2);
  assert.equal(JSON.parse(raw).version, saveVersion);
  assert.equal(decodeProfile(raw).gold, 54);
  assert.match(warnings[1], /could not/);
  assert.equal(warnings.at(-1), '');
});

test('Smithy branches preserve parents and equipped snapshots, with one bonus per set threshold', async () => {
  const db = storage(),
    game = createSoloGame(),
    p = game.profile;
  game.connect(await openSave(new LocalStorageProvider(db), assertSilent));
  p.gold = 5000;
  p.box = { 'cinder-scale': 30, 'cinder-wing': 10 };
  const act = (action, id) => game.transact({ action, id });
  const before = structuredClone(p);
  assert.equal(act('forge', 'upgrade-cinder'), false);
  assert.equal(act('forge', 'forge-cinder-head-ii'), false);
  assert.equal(act('wear', 'cinder-head'), false);
  assert.equal(act('saveSet', '0'), false);
  assert.deepEqual(p, before);
  assert.ok(game.transact(forge));
  assert.ok(act('forge', 'upgrade-cinder'));
  assert.equal(p.gold, 4000);
  assert.equal(p.box['cinder-scale'], 23);
  assert.ok(p.ownedWeapons.includes('variant-cinder'));
  assert.equal(p.equipped.great, 'great');
  equipWeapon(p, 'variant-cinder-ii');
  for (const slot of ['head', 'chest', 'arms', 'waist', 'legs']) {
    const id = 'cinder-' + slot;
    assert.ok(act('forge', 'forge-' + id));
    assert.ok(act('wear', id));
    if (slot === 'chest') {
      const card = prepareQuest(p, quest).weaponCards[0];
      assert.equal(card.stats.defense, 8);
      assert.equal(card.stats.statusResistances.burn, 0.5);
    }
  }
  const prev = prepareQuest(p, quest);
  assert.equal(prev.weaponCards[0].stats.defense, 25);
  assert.ok(act('forge', 'forge-cinder-head-ii'));
  assert.ok(act('wear', 'cinder-head-ii'));
  assert.ok(act('saveSet', '1'));
  equipWeapon(p, 'bow');
  assert.ok(act('remove', 'cinder-chest'));
  assert.ok(act('loadSet', '1'));
  const plan = prepareQuest(p, quest);
  assert.equal(plan.weaponCards[0].id, 'variant-cinder-ii');
  assert.equal(plan.weaponCards[0].stats.attack, 120);
  assert.equal(plan.weaponCards[0].stats.defense, 28);
  assert.equal(plan.weaponCards[0].stats.affinity, 5);
  assert.equal(plan.weaponCards[0].stats.resistances.fire, 0.15);
  assert.equal(plan.weaponCards[4].stats.defense, 28);
  assert.equal(plan.armorIds.length, 5);
  assert.equal(prev.weaponCards[0].stats.defense, 25);
  assert.equal(act('forge', 'upgrade-cinder'), false);
  assert.equal(act('loadSet', '3'), false);
  await game.persist();
  const saved = (await openSave(new LocalStorageProvider(db), assertSilent)).profile;
  assert.deepEqual(saved, p);
  assert.throws(() => validateProfile({ ...saved, armor: { arms: 'cinder-head' } }));
  assert.throws(() =>
    validateProfile({
      ...saved,
      loadouts: { 1: { weapon: 'variant-cinder', armor: { legs: 'cinder-legs-ii' } } },
    }),
  );
});

test('Old profiles retain rank from clears, mastery counts only wins on the selected weapon type', () => {
  const game = createSoloGame(),
    p = game.profile;
  settle(game, 'lost');
  settle(game, 'abandoned');
  assert.deepEqual(p.mastery, {});
  for (let i = 0; i < 5; i++) {
    const result = settle(game);
    if (i === 2) assert.equal(result.newRank, 2);
    if (i === 4) assert.equal(result.newMastery, 2);
  }
  assert.equal(hunterRank(p), 2);
  assert.equal(masteryLevel(p, 'great'), 2);
  equipWeapon(p, 'bow');
  settle(game);
  assert.equal(p.mastery.bow, 1);
  assert.equal(hunterRank(p), 3);
  const old = structuredClone(p);
  for (const key of ['ownedArmor', 'armor', 'loadouts', 'mastery']) delete old[key];
  const restored = validateProfile(old);
  assert.equal(hunterRank(restored), 3);
  assert.deepEqual(restored.mastery, {});
  assert.deepEqual(restored.armor, createHunterProfile().armor);
});
