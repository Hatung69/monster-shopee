import assert from 'node:assert/strict';
import test from 'node:test';
import { ARMS, swings } from '../src/content/weapons.ts';
import { charge, breakThreshold, encounter } from '../src/content/balance.ts';
import {
  actualDamage,
  hitContact,
  hitWeight,
  selectTarget,
  levelOf,
  releaseLevel,
  partWear,
} from '../src/combat/rules.ts';
import { createHunter, createWyvern } from '../src/game/actors.ts';
import { modifyHit, tiers } from '../src/combat/status.js';
import { pickAttack, attackDuration } from '../src/wyvern/patterns.ts';

test('Each weapon has its own action and independent inventory', () => {
  assert.equal(ARMS.length, 6);
  assert.equal(new Set(ARMS.map((w) => w.id)).size, ARMS.length);
  for (const w of ARMS) {
    assert(w.activation === 'pierce' || Object.hasOwn(swings, w.activation));
    assert(w.duration > 0 && w.wear > 0);
  }
  const a = createHunter(0),
    b = createHunter(1);
  a.sharps[1] = 7;
  assert.equal(b.sharps[1], 100);
  assert(b.ls);
  assert.throws(() => createHunter(-1), RangeError);
  const wyvern = createWyvern();
  wyvern.broken.wings = true;
  assert(!createWyvern().broken.wings);
  assert.equal(wyvern.max, 23700);
});

test('Every weapon and bow coating lose a smaller share of their durability on contact', () => {
  for (const [i, weapon] of ARMS.entries()) {
    const hunter = createHunter(i);
    const wyvern = createWyvern();
    const attack = weapon.id === 'bow' ? 'shot' : 'slash';
    const hit = { key: 'head', x: 0, y: 0 };
    modifyHit(hunter, wyvern, hit, 1, attack);
    const loss = 100 - hunter.sharps[i];
    assert(Math.abs(loss - weapon.wear / 3) < 1e-9, weapon.name);
    assert(hunter.sharps.every((sharpness, id) => id === i || sharpness === 100));

    modifyHit(hunter, wyvern, { ...hit, key: 'body' }, 1, attack);
    assert(Math.abs(100 - hunter.sharps[i] - loss * 2.35) < 1e-9, weapon.name);
    assert.equal(tiers(hunter), 3);
    hunter.sharps[i] = 0.05;
    modifyHit(hunter, wyvern, hit, 1, attack);
    assert.equal(hunter.sharps[i], 0);
  }
});

test('Charge boundaries include full charge and late release', () => {
  assert.equal(levelOf(0), 0);
  for (const [i, t] of [charge.first, charge.second, charge.full].entries()) {
    assert.equal(levelOf(t - 0.001), i);
    assert.equal(levelOf(t), i + 1);
  }
  assert.equal(releaseLevel(charge.over), 3);
  assert.equal(releaseLevel(charge.over + 0.001), 2);
});

test('Aerial weak spots and explicit facing control the sweep', () => {
  const head = { x: 42, y: 0, key: 'head', r: 25 },
    body = { ...head, key: 'body' },
    wings = { ...head, key: 'wings' };
  const sweep = {
    x: 0,
    y: 0,
    reach: 100,
    direction: 1,
    airborne: false,
    guided: true,
    canReachWings: false,
  };
  assert.equal(selectTarget([body, wings, head], sweep), head);
  assert.equal(
    selectTarget([body, head, wings], { ...sweep, airborne: true, canReachWings: true }),
    wings,
  );
  assert.equal(selectTarget([head], { ...sweep, direction: -1 }), null);
  assert.equal(selectTarget([{ ...head, x: -42 }], { ...sweep, direction: -1 })?.key, 'head');
});

test('Part thresholds and lethal hits never double count damage', () => {
  assert.equal(actualDamage('head', 100, 30), 30);
  assert(actualDamage('tail', 100, 999) > actualDamage('body', 100, 999));
  for (const [zone, damage] of Object.entries(breakThreshold)) {
    assert.equal(partWear(zone, damage * encounter.resistance), 1);
    assert(partWear(zone, damage) < 1);
  }
});

test('Armor contact mirrors with the attack direction and hit feedback tracks HP lost', () => {
  const zone = { x: 100, y: -60, r: 38, key: 'head' };
  const left = hitContact(zone, { x: 0, y: -60 });
  const right = hitContact(zone, { x: 200, y: -60 });
  assert(left.x < zone.x && right.x > zone.x);
  assert.equal(left.x + right.x, 2 * zone.x);
  const damage = [35, 120, 380, 1000, 10000];
  for (const [i, n] of damage.slice(1).entries()) {
    const light = hitWeight(damage[i]);
    const heavy = hitWeight(n);
    assert(heavy.stop > light.stop);
    assert(heavy.shake > light.shake);
    assert(heavy.stop < 0.19);
  }
  assert.equal(hitWeight(actualDamage('head', 1000, 35)).stop, hitWeight(35).stop);
});

test('Broken wings and tail disable their attacks, broken horns extend breath charge', () => {
  const state = {
    distance: 274,
    brokenTail: true,
    grounded: true,
    healing: false,
    finalRush: true,
    recent: ['bite'],
  };
  for (let i = 0; i < 1000; i++) assert(!['tail', 'dive'].includes(pickAttack(state, i / 1000)));
  const normal = attackDuration('fire', false, false, false);
  assert(attackDuration('fire', false, false, true) > normal);
  assert(attackDuration('fire', true, false, false) < normal);
  const options = Array.from({ length: 100 }, (_, i) => pickAttack(state, i / 100));
  assert(options.includes('fireRain'));
  assert(
    attackDuration('fireRain', false, false, true) > attackDuration('fireRain', false, false, false),
  );
});
