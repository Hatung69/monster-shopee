import './support/surface.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { registry } from '../src/content/core/registry.ts';
import { validateMonster } from '../src/content/core/validation.ts';
import { createArmory, weaponCard } from '../src/content/armory.ts';
import { cindercrest } from '../src/content/cindercrest.ts';
import { extraConditions } from '../src/content/attributes.ts';
import { defaultEncounterId } from '../src/content/encounters.ts';
import { createHunterProfile, equipWeapon, prepareHunt } from '../src/game/profile.ts';
import { resetHunt } from '../src/game/hunt.js';
import { session, activeEncounter } from '../src/game/state.js';
import { affinityFactor, elementDamage, equippedStats } from '../src/combat/attributes.ts';
import { damage, hurt } from '../src/combat/damage.js';
import { applyBuildup, tickConditions } from '../src/combat/buildup.js';
import { resolveHit } from '../src/combat/status.js';
import { bossStates } from '../src/ui/conditions.js';
import { withRandom } from '../src/core/math.ts';

function begin(overrides = {}, training = false) {
  const { cards } = createArmory([{ id: 'test', name: 'Test', type: 'great', ...overrides }]);
  const profile = createHunterProfile();
  profile.ownedWeapons.push('variant-test');
  equipWeapon(profile, 'variant-test', cards);
  resetHunt(null, defaultEncounterId, prepareHunt(profile, defaultEncounterId, cards), training);
  return session;
}
const hit = (part = 'body') => ({ key: part, x: session.boss.x, y: -100, r: 40 });
const ice = { type: 'ice', power: 20 };

test('Physical affinity, part resistance and defense use separate modifiers', () => {
  const { player, boss } = begin({ element: ice, stats: { affinity: 100, defense: 100 } });
  const card = weaponCard(player);
  assert.equal(elementDamage(card, cindercrest, 'body', 'slash'), 24);
  assert.equal(elementDamage(card, cindercrest, 'head', 'slash'), 27);
  assert.equal(elementDamage(card, cindercrest, 'head', 'tackle'), 0);
  assert.equal(affinityFactor(-50, 0.49), 0.75);
  assert.equal(affinityFactor(50, 0.5), 1);
  damage(hit('head'), 100, 'slash');
  const dealt = Math.round(100 * 1.1 * 1.25 * 1.52 + 27);
  assert.equal(boss.max - boss.hp, dealt);
  assert.equal(session.stats.head, dealt);
  const hp = player.hp;
  hurt(40, boss.x, 'bite');
  assert.equal(hp - player.hp, 20);
  const wall = resolveHit(player, boss, hit(), 100, 'wall');
  assert.equal(wall.element, 0);
  assert.equal(wall.critical, 1);
  assert.equal(wall.physical, 100);
});

test('No affinity rolls for starter items and armor bonuses are computed without mutating the item', () => {
  resetHunt(null, defaultEncounterId, prepareHunt(createHunterProfile(), defaultEncounterId));
  const card = weaponCard(session.player);
  const item = equippedStats(
    card,
    [{ bonus: { defense: 20 }, skills: ['edge'] }],
    registry('skill', [{ id: 'edge', bonus: { attack: 5, affinity: 110 } }]),
  );
  assert.equal(item.stats.defense, 20);
  assert.equal(item.stats.attack, 105);
  assert.equal(item.stats.affinity, 100);
  assert.equal(card.stats.attack, 100);
  withRandom(
    () => assert.fail('unexpected roll'),
    () => resolveHit(session.player, session.boss, hit(), 100, 'slash'),
  );
  assert.throws(
    () => validateMonster({ ...cindercrest, partResistances: { nose: { ice: 1 } } }),
    /unknown resistance part/,
  );
  assert.throws(
    () => validateMonster({ ...cindercrest, resistances: { ice: 1.1 } }),
    /invalid resistance/,
  );
});

test('A variant does not inherit starter venom or shock, but retains mechanical stun', () => {
  for (const type of ['dual', 'chargeBlade', 'bow']) {
    const { player: p, boss: b } = begin({ type });
    applyBuildup(p, b, p.weapon, type === 'bow' ? 'spread' : 'slash', 'body', 100, cindercrest);
    assert.equal(b.venom, 0);
    assert.equal(b.shock, 0);
  }
  const { player: p, boss: b } = begin({ type: 'hammer', status: { type: 'poison', power: 100 } });
  applyBuildup(p, b, p.weapon, 'pound', 'head', 100, {
    ...cindercrest,
    statusResistances: { poison: 1 },
  });
  assert.equal(b.venom, 0);
  assert.equal(b.ko, 100);
  applyBuildup(p, b, p.weapon, 'pound', 'head', 100, cindercrest);
  assert.ok(b.poison > 0);
});

test('Any variant can apply paralysis or stun, and sleep boosts only the next physical strike', () => {
  for (const type of ['stun', 'paralysis', 'sleep']) {
    const { player: p, boss: b } = begin({ status: { type, power: 900 } });
    const strike = () => resolveHit(p, b, hit(), 10, 'slash').physical;
    const first = strike();
    assert.equal(b.downCause, type);
    if (type === 'sleep') {
      assert.equal(resolveHit(p, b, hit(), 10, 'trap').physical, 10);
      assert.equal(strike(), first * 2);
      assert.equal(strike(), first);
    }
  }
});

test('Burn and bleed tick independently, expire, and cannot claim more HP than removed', () => {
  for (const type of ['burn', 'bleed']) {
    const { player: p, boss: b } = begin({ status: { type, power: 120 } });
    const rules = extraConditions[type];
    applyBuildup(p, b, 0, 'slash', 'head', 1, cindercrest);
    assert.ok(bossStates(b).some((state) => state.icon === (type === 'burn' ? 'fire' : 'bleed')));
    tickConditions(b, rules.interval, cindercrest);
    assert.equal(session.stats.body, rules.damage);
    b.hp = 5;
    tickConditions(b, rules.duration, cindercrest);
    assert.equal(b.hp, 1);
    assert.equal(session.stats.body, rules.damage + 4);
    assert.equal(b[type], 0);
    assert.equal(b[type + 'Clock'], 0);
  }
});

test('Blast caps the killing blow and practice stays neutral to CC and monster resistances', () => {
  const gear = { element: ice, status: { type: 'blast', power: 120 } };
  const { boss } = begin(gear);
  boss.hp = 90;
  damage(hit(), 10, 'slash');
  assert.equal(boss.hp, 0);
  assert.equal(session.stats.body, 90);
  assert.equal(session.outcome, 'won');
  const { player: p, boss: b } = begin(gear, true);
  assert.equal(activeEncounter().id, 'training');
  const result = resolveHit(p, b, hit(), 10, 'slash');
  assert.equal(result.blast, 0);
  assert.equal(result.element, 20);
  assert.deepEqual(b.buildup, {});
});

test('Hunter protection stacks by type, caps once and distinguishes fire from burn', () => {
  const { player: p, boss: b } = begin({
    stats: { defense: 100, resistances: { fire: 0.5 }, statusResistances: { burn: 1 } },
  });
  const card = weaponCard(p);
  const item = equippedStats(
    card,
    [{ bonus: { resistances: { fire: 0.75, ice: -0.2 } }, skills: ['cold'] }],
    registry('skill', [{ id: 'cold', bonus: { resistances: { fire: -0.1 } } }]),
  );
  assert.equal(item.stats.resistances.fire, 1);
  assert.equal(item.stats.resistances.ice, -0.2);
  assert.equal(card.stats.resistances.fire, 0.5);
  const hp = p.hp;
  hurt(40, b.x, 'fire');
  assert.equal(p.hp, hp - 10);
  assert.equal(p.burn, 0);
  p.inv = 0;
  hurt(40, b.x, 'bite');
  assert.equal(p.hp, hp - 30);
  const fresh = begin({ stats: { resistances: { fire: 1 } } });
  const full = fresh.player.hp;
  hurt(40, fresh.boss.x, 'fireRain');
  assert.equal(fresh.player.hp, full);
  assert.equal(fresh.player.burn, 0);
  assert.equal(fresh.player.action, 'rest');
});

test('Part status resistance only overrides its own key and invalid content is rejected', () => {
  const { player: p, boss: b } = begin({ status: { type: 'poison', power: 10 } });
  const profile = {
    ...cindercrest,
    statusResistances: { poison: 1 },
    partStatusResistances: { head: { poison: -0.5 }, body: { stun: 0.5 } },
  };
  validateMonster(profile);
  applyBuildup(p, b, 0, 'slash', 'body', 10, profile);
  assert.equal(b.venom, 0);
  applyBuildup(p, b, 0, 'slash', 'head', 10, profile);
  assert.equal(b.venom, 15);
  assert.throws(
    () => validateMonster({ ...profile, partStatusResistances: { head: { sleep: 2 } } }),
    /invalid resistance/,
  );
  assert.throws(() => validateMonster({ ...profile, weakParts: ['unknown'] }), /weak part/);
  assert.throws(
    () => validateMonster({ ...profile, attackElements: { bite: 'lava' } }),
    /attack element/,
  );
  assert.throws(() => begin({ stats: { statusResistances: { burn: -2 } } }), /invalid resistance/);
});

test('A break cannot erase simultaneous sleep and wake-up doubles physical power once', () => {
  const { player: p, boss: b } = begin({ status: { type: 'sleep', power: 200 } });
  b.partHP.head = 0.001;
  damage(hit('head'), 100, 'slash');
  assert.equal(b.broken.head, true);
  assert.equal(b.downCause, 'sleep');
  assert.equal(resolveHit(p, b, hit(), 10, 'slash').physical, 22);
  assert.equal(resolveHit(p, b, hit(), 10, 'slash').physical, 11);
});

test('Stagger cancels vulnerable attacks, respects cooldown and cannot interrupt nova or knockdown', () => {
  for (const f of [-1, 1]) {
    const { boss: b } = begin();
    const rules = cindercrest.stagger;
    Object.assign(b, { f, move: 'fire', comboQueue: ['bite'], stagger: rules.threshold - 1 });
    damage(hit(), 10, 'slash');
    assert.equal(b.move, 'wait');
    assert.equal(b.d, rules.duration);
    assert.equal(b.downCause, '');
    assert.deepEqual(b.comboQueue, []);
    b.move = 'bite';
    damage(hit(), 50, 'slash');
    assert.equal(b.stagger, 0);
    tickConditions(b, rules.cooldown, cindercrest);
    damage(hit(), 50, 'slash');
    const points = b.stagger;
    assert.ok(points > 0);
    tickConditions(b, 0.1, cindercrest);
    assert.ok(b.stagger < points);
    for (const move of ['cinderNova', 'down']) {
      b.move = move;
      b.stagger = rules.threshold - 1;
      damage(hit(), 100, 'slash');
      assert.equal(b.move, move);
    }
  }
});
