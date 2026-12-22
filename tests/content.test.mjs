import './support/surface.mjs';
import { catalog } from '../src/content/catalog.ts';
import { validateContent } from '../src/content/core/validation.ts';
import { checkBindings } from '../src/game/content-check.js';
import { createArmory, weaponCard } from '../src/content/armory.ts';
import { createHunterProfile, equipWeapon, prepareQuest, prepareHunt } from '../src/game/profile.ts';
import { session } from '../src/game/state.js';
import { resetHunt } from '../src/game/hunt.js';
import { modifyHit } from '../src/combat/status.js';
import { registerWeaponPainter, paintWeapon, customIcon } from '../src/weapons/appearance.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { registry } from '../src/content/core/registry.ts';

test('Catalogs reject duplicate and invalid IDs and protect nested data', () => {
  const row = { id: 'a-1', parts: [{ hp: 3 }] };
  const data = registry('test', [row]);
  assert.equal(data.get(row.id), row);
  assert.equal(data.has('missing'), false);
  assert.throws(() => data.get('missing'), /Unknown test/);
  assert.throws(() => registry('test', [row, row]), /Duplicate test/);
  assert.throws(() => registry('test', [{ id: 'no spaces' }]), /Invalid test/);
  assert.throws(() => data.all().pop(), TypeError);
  assert.throws(() => {
    row.parts[0].hp = 0;
  }, TypeError);
});

const ember = {
  type: 'great',
  id: 'ember',
  name: 'Ember',
  stats: { attack: 150, sharpness: 300 },
  element: { type: 'fire', power: 35 },
};
const quest = catalog.quests.get('hunt-cindercrest');
const monsterId = quest.objective.monsterId;
const scale = {
  id: 'scale',
  name: 'Scale',
  icon: 'scale',
  category: 'material',
  source: 'monster',
  monsterId,
  stack: { storage: 99 },
};
const drop = { item: 'scale', min: 1, max: 2, chance: 0.5 };
const loot = { id: 'loot', monsterId, breaks: { head: [drop] } };
const recipe = {
  id: 'forge',
  station: 'smithy',
  materials: [{ id: 'scale', quantity: 3 }],
  cost: 50,
  output: { type: 'weapon', id: 'variant-ember' },
  upgradeFrom: 'great',
};
const horn = {
  ...quest,
  id: 'horn',
  objective: { type: 'break', part: 'head', monsterId },
  rewardTableId: 'loot',
  requirements: [quest.id],
};
const fixture = {
  ...catalog,
  weapons: createArmory([ember]).byId,
  items: registry('item', [...catalog.items.all(), scale]),
  quests: registry('quest', [quest, horn]),
  rewards: registry('reward', [...catalog.rewards.all(), loot]),
  recipes: registry('recipe', [recipe]),
};

test('A quest, part reward, material and upgrade validate without granting content', () => {
  validateContent(fixture);
  checkBindings(fixture);
  const profile = createHunterProfile();
  assert.equal(prepareQuest(profile, quest.id).encounterId, quest.encounterId);
  assert.throws(() => prepareQuest(profile, 'missing'), /Unknown quest/);
  assert.throws(() => equipWeapon(profile, 'variant-ember', fixture.weapons.all()), /Unavailable/);
  assert.equal(catalog.weapons.has('variant-ember'), false);
  assert.equal(catalog.items.has('scale'), false);
});

test('Reject broken references, invalid drops, duplicate ingredients and cycles', () => {
  function reject(key, rows, reason) {
    assert.throws(() => validateContent({ ...fixture, [key]: registry(key, rows) }), reason);
  }
  reject('items', [{ ...scale, monsterId: 'missing' }], /unknown monster/);
  reject('rewards', [{ ...loot, breaks: { nose: [drop] } }], /unknown breakable/);
  reject('rewards', [{ ...loot, completion: [{ ...drop, chance: 1.1 }] }], /invalid drop/);
  reject('quests', [quest, { ...horn, requirements: ['horn'] }], /quest cycle/);
  reject(
    'quests',
    [quest, { ...horn, objective: { ...horn.objective, part: 'nose' } }],
    /unknown objective/,
  );
  reject(
    'recipes',
    [{ ...recipe, materials: [...recipe.materials, ...recipe.materials] }],
    /invalid material/,
  );
  reject('recipes', [{ ...recipe, materials: [{ id: 'missing', quantity: 1 }] }], /unknown material/);
  reject(
    'recipes',
    [
      recipe,
      {
        ...recipe,
        id: 'reverse',
        upgradeFrom: 'variant-ember',
        output: { type: 'weapon', id: 'great' },
      },
    ],
    /upgrade cycle/,
  );
  assert.throws(() => createArmory([{ ...ember, stats: { sharpness: 0 } }]), /invalid weapon/);
  assert.throws(() => createArmory([{ ...ember, id: '' }]), /Invalid variant/);
});

test('Prepared equipment adjusts physical hits and wear only for its owner', () => {
  const cards = fixture.weapons.all(),
    profile = createHunterProfile();
  function sample() {
    const p = session.player;
    const before = p.sharps[0];
    const hit = (k) => modifyHit(p, session.boss, { key: 'body' }, 100, k);
    const power = hit('slash');
    return { power, wear: before - p.sharps[0], trap: hit('trap') };
  }
  resetHunt(null, quest.encounterId, prepareQuest(profile, quest.id));
  const base = sample();
  assert.ok(Math.abs(base.power - 110) < 1e-8);
  profile.ownedWeapons.push('variant-ember');
  equipWeapon(profile, 'variant-ember', cards);
  const plan = prepareHunt(profile, quest.encounterId, cards);
  equipWeapon(profile, 'great');
  resetHunt(null, quest.encounterId, plan);
  assert.equal(weaponCard(session.player).id, 'variant-ember');
  const variant = sample();
  assert.ok(Math.abs(variant.power - 1.5 * base.power) < 1e-8);
  assert.ok(Math.abs(variant.wear * 2 - base.wear) < 1e-8);
  assert.equal(variant.trap, base.trap);
  resetHunt([{ id: 'host', weapon: 0 }], quest.encounterId);
  assert.deepEqual(sample(), base);
});

test('Bindings require real models and dispatch variant art in grip space', () => {
  const boss = catalog.monsters.get(monsterId);
  assert.throws(
    () => checkBindings({ ...catalog, monsters: registry('monster', [{ ...boss, model: 'missing' }]) }),
    /Unknown boss model/,
  );
  assert.throws(
    () =>
      checkBindings({ ...catalog, monsters: registry('monster', [{ ...boss, attacks: ['missing'] }]) }),
    /unknown attack/,
  );
  const weapons = createArmory([
    { ...ember, appearance: { model: 'ember', icon: 'ember', effect: 'ember' } },
  ]).byId;
  assert.throws(() => checkBindings({ ...catalog, weapons }), /unknown model/);
  const calls = [];
  for (const kind of ['model', 'icon', 'effect'])
    registerWeaponPainter(kind, 'ember', 'great', () => calls.push(kind));
  checkBindings({ ...catalog, weapons });
  const card = weapons.get('variant-ember');
  paintWeapon(card, () => assert.fail(), []);
  assert.ok(customIcon(card));
  assert.deepEqual(calls, ['model', 'effect', 'icon']);
});
