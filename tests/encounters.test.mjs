import { attack, chooseMove } from '../src/wyvern/brain.js';
import { damagePart } from '../src/combat/parts.js';
import { validateMonster } from '../src/content/core/validation.ts';
import { resetHunt } from '../src/game/hunt.js';
import { prepareGame } from './support/setup.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { cindercrest } from '../src/content/cindercrest.ts';
import { verdant } from '../src/content/verdant.ts';
import { registerEncounter, getEncounter, defaultEncounterId } from '../src/content/encounters.ts';
import { createBossState } from '../src/game/actors.ts';
import { createMatch } from '../src/game/match.js';
import { createPartyMatch } from '../src/game/party-match.js';
import { registerModel } from '../src/bosses/registry.js';
import { registerActions } from '../src/bosses/actions.js';
import { bossView, registerView } from '../src/bosses/views.js';
import { arenaView, registerLandscape } from '../src/game/arena.js';
import { session, viewport } from '../src/game/state.js';
import { resize } from '../src/core/viewport.js';
import { start } from '../src/game/encounter.js';
import { tickBrowser } from '../src/game/browser-step.js';
import { battle } from '../src/scenes/battle.js';
import { titleScene } from '../src/scenes/title.js';
import { menu } from '../src/ui/menus.js';
import { result } from '../src/ui/results.js';
import { $ } from '../src/core/canvas.js';
import { attackPatterns } from '../src/bosses/patterns.js';
import { setMove } from '../src/bosses/moves.js';
import { choosePhase } from '../src/bosses/phases.js';
import { checkGeometry } from '../src/game/check-geometry.js';
import { checkBehavior } from '../src/bosses/behavior.js';
import { createHazards } from '../src/world/shared/hazards.js';
import { checkZones, zoneFor, zones } from '../src/combat/zones.js';
import { damage } from '../src/combat/damage.js';
import { grip } from '../src/hunter/equipment.js';
import { environmentHit, registerEnvironment } from '../src/world/shared/hazards.js';
import { getForestLayers } from '../src/world/arenas/verdant/forest.js';

const blank = {
  ...verdant,
  id: 'test-flat',
  name: 'Flat',
  biome: 'flat',
  landscape: 'flat',
  environment: 'none',
  left: 0,
  right: 2800,
  hunterSpawn: 460,
  bossSpawn: 800,
  hazards: [],
};
const core = {
  ...cindercrest,
  id: 'test-core',
  element: undefined,
  partResistances: {},
  attackElements: {},
  stagger: undefined,
  resistances: {},
  model: 'core',
  behavior: 'idle',
  name: 'Core',
  stars: 2,
  hp: 1500,
  resistance: 1,
  multipliers: { core: 2, body: 1 },
  breakThreshold: { core: 100 },
  toppleDuration: { core: 1 },
  roles: { head: 'core', high: '', rear: '', sever: '' },
  attacks: [],
  ailments: {},
  poison: { ...cindercrest.poison, threshold: 9 },
  stunThreshold: 40,
  paralysis: { ...cindercrest.paralysis, threshold: 14 },
};
const anchor = (rig) => ({ x: rig.x, y: -64 });
const noop = () => {};
registerModel('core', {
  create: createBossState,
  skeleton: (b) => ({ x: b.x, air: 0 }),
  restore: noop,
  serialize: (rig) => rig,
  zones: () => ['core', 'body'].map((key) => ({ ...anchor(session.rig), r: 54, key })),
  grip: anchor,
  head: anchor,
  detachPart: noop,
  interrupt: noop,
  finish: noop,
  danger: () => false,
  spineWaypoints: () => [anchor(session.rig), { x: session.rig.x + 30, y: -64 }],
});
registerActions('idle', {
  cooldowns: noop,
  motion(b, p, dt) {
    b.x += 60 * dt;
  },
  resolve(b) {
    session.rig.x = b.x;
  },
});
registerEncounter('test-flat-wyvern', blank, cindercrest);
registerEncounter('test-forest-core', verdant, core);
registerEncounter('test-flat-core', blank, core);

test('Map, anatomy and actions vary independently across concurrent hunts', () => {
  const a = createMatch({ encounterId: 'test-flat-wyvern' });
  const b = createMatch({ encounterId: 'test-forest-core' });
  assert.equal(a.snapshot().hunter.x, blank.hunterSpawn);
  assert.equal(a.snapshot().boss.maxHp, cindercrest.hp);
  assert.equal(b.snapshot().hunter.x, verdant.hunterSpawn);
  const original = b.snapshot();
  for (let i = 0; i < 120; i++) {
    a.step();
    b.step();
  }
  assert.equal(a.snapshot().boss.move, 'bite');
  assert.equal(b.snapshot().boss.x, verdant.bossSpawn + 120);
  assert.deepEqual(b.snapshot().damage, { core: 0, body: 0 });
  b.restart();
  assert.deepEqual(b.snapshot(), original);
  assert.throws(() => registerEncounter('test-flat-core', blank, core), /Duplicate/);
  assert.throws(
    () => registerEncounter('bad', blank, { ...core, toppleDuration: {} }),
    /Invalid boss parts/,
  );
});

test('Alternate model survives co-op checkpoint and legacy hazards migrate once', () => {
  const roster = [
    { id: 0, weapon: 4 },
    { id: 1, weapon: 3 },
  ];
  const party = createPartyMatch(roster, 73, null, 'test-flat-core');
  party.step();
  const saved = party.checkpoint();
  assert.deepEqual(saved.world.hazards, []);
  assert.equal(saved.world.boss.koThreshold, 40);
  assert.equal(saved.world.boss.shockThreshold, 14);
  const restored = createPartyMatch(roster, 73, saved);
  party.step();
  restored.step();
  assert.deepEqual(restored.snapshot(), party.snapshot());
  const legacy = createPartyMatch(roster, 73).checkpoint();
  legacy.world.boss.hazards = legacy.world.hazards;
  delete legacy.world.hazards;
  legacy.world.boss.hazards[0].t = 0.2;
  const migrated = createPartyMatch(roster, 73, legacy);
  assert.equal(migrated.snapshot().hazards[0].t, 0.2);
  assert.equal(migrated.snapshot().boss.hazards, undefined);
  assert.equal(createPartyMatch(roster, 73).snapshot().hazards[0].t, -1);
});

test('A two-zone boss uses its own render hooks, mount, damage, poison and part rules', () => {
  prepareGame();
  resize();
  const calls = [];
  registerLandscape('flat', {
    build: () => calls.push('build'),
    title: (draw) => draw(),
    mapBase: () => ({}),
    backdrop: () => calls.push('backdrop'),
    foreground: noop,
    overlay: noop,
    trapArt: noop,
  });
  registerView('core', {
    titleBoss: () => calls.push('title'),
    monster: () => calls.push('monster'),
    drawPartDebris: noop,
    warnings: noop,
    shadow: noop,
    glow: noop,
  });
  session.weapon = 2;
  start('test-flat-core');
  assert.deepEqual(session.hazards, []);
  assert.equal($('placeName').textContent, 'Flat');
  assert.deepEqual(grip(), { x: 800, y: -64 });
  for (const low of [true, false]) {
    viewport.lowFX = low;
    tickBrowser(1 / 60);
    battle();
  }
  session.player.sharps[2] = 60; // Neutral sharpness isolates the zone multiplier.
  damage(zones()[0], 50, 'twin');
  assert.equal(session.boss.hp, 1400);
  assert.equal(session.stats.core, 100);
  assert.equal(session.boss.broken.core, true);
  assert.equal(session.boss.poison, 8);
  assert.equal(session.boss.move, 'down');
  result();
  assert.equal($('resultTarget').textContent, 'Core');
  assert.equal($('partCount').textContent, '1 / 1');
  menu();
  titleScene();
  assert.deepEqual(calls, ['build', 'backdrop', 'monster', 'backdrop', 'monster', 'title']);
  start(defaultEncounterId);
  assert.equal(viewport.arena, verdant.id);
  assert.equal(session.hazards.length, 2);
  assert.equal(getEncounter().profile, cindercrest);
});

test('Hunter Board only offers registered pairs and starts the chosen hunt', (t) => {
  prepareGame();
  menu();
  $('startGame').handlers.click();
  $('vBoard').handlers.click();
  const find = (list, name) => $(list).children.find((el) => el.getAttribute('aria-label') === name);
  const choose = (list, name) => find(list, name).handlers.click();
  assert.equal($('mapList').children.length, 2);
  assert.equal($('bossList').children.length, 2);
  assert.equal(find('mapList', verdant.name).getAttribute('data-biome'), 'forest');
  assert.equal(find('mapList', blank.name).getAttribute('data-biome'), 'flat');
  assert.equal(find('bossList', cindercrest.name).getAttribute('data-element'), 'fire');
  assert.equal(find('bossList', core.name).getAttribute('data-element'), null);
  assert.equal(cindercrest.stars, 4);
  assert.equal($('targetStars').children[0].children.length, 4);
  assert.equal(find('bossList', cindercrest.name).children.at(-1).children.length, 4);
  choose('mapList', blank.name);
  assert.equal(session.encounterId, 'test-flat-wyvern');
  assert.equal($('placeName').textContent, blank.name);
  assert.equal(find('mapList', blank.name).getAttribute('aria-pressed'), 'true');
  choose('bossList', core.name);
  assert.equal(session.encounterId, 'test-flat-core');
  assert.equal($('targetName').textContent, core.name);
  assert.equal($('targetHP').textContent, '1,500 HP');
  assert.equal($('targetStars').children[0].children.length, 2);
  assert.equal(find('bossList', core.name).getAttribute('aria-pressed'), 'true');
  assert.equal(find('bossList', cindercrest.name).getAttribute('aria-pressed'), 'false');
  choose('mapList', verdant.name);
  assert.equal($('placeName').textContent, verdant.name);
  assert.equal($('targetName').textContent, cindercrest.name);
  assert.equal($('targetHP').textContent, '23,700 HP');
  assert.equal($('targetStars').children[0].children.length, 4);
  choose('bossList', core.name);
  const preview = t.mock.method(arenaView(), 'preview');
  const model = t.mock.method(bossView(), 'titleBoss');
  titleScene();
  assert.equal(preview.mock.callCount(), 1);
  assert.equal(model.mock.callCount(), 1);
  $('change').handlers.click();
  $('bow').handlers.click();
  $('equip').handlers.click();
  assert.equal(session.mode, 'village');
  $('back').handlers.click();
  assert(!$('board').hidden);
  assert.equal($('weaponName').textContent, 'Bow');
  assert.equal($('targetName').textContent, core.name);
  $('start').handlers.click();
  assert.equal(session.mode, 'play');
  assert.equal(session.encounterId, 'test-forest-core');
  assert.equal(session.player.weapon, 4);
  assert.equal(session.boss.hp, core.hp);
  assert.equal(session.hazards.length, verdant.hazards.length);
});

test('Custom environments register cleanly and landscape caches stay isolated', () => {
  let ticks = 0;
  registerEnvironment('test-geyser', (_b, dt, hazards) => {
    ticks += hazards.length + dt;
  });
  environmentHit(session.boss, 0.5, [{ x: 400 }], 'test-geyser');
  assert.equal(ticks, 1.5);
  assert.throws(() => registerEnvironment('test-geyser', noop), /Duplicate environment/);

  prepareGame();
  start(defaultEncounterId);
  const forestBefore = getForestLayers();
  assert.ok(forestBefore.ground);
  assert.equal('BG' in viewport, false);
  start('test-flat-core');
  battle();
  assert.equal(getForestLayers(), forestBefore);
});

test('Geometry probes restore both facings without disturbing the active hunt', () => {
  resetHunt(null, defaultEncounterId);
  const before = session.rig;
  for (const id of [defaultEncounterId, 'test-flat-core', 'test-flat-wyvern']) checkGeometry(id);
  checkGeometry(undefined, true);
  assert.equal(session.rig, before);
  const body = { key: 'body', x: 50, y: 0, r: 24 };
  const head = { key: 'head', x: 123, y: 0, r: 12 };
  assert.equal(zoneFor('head', [body, head]), head);
  assert.throws(() => checkZones(core, [body]), /missing hitbox core/);
  assert.throws(() => checkZones(core, [body, head]), /invalid hitbox head/);
  assert.throws(() => checkZones(core, [body, { ...head, key: 'core', r: 0 }]), /invalid hitbox core/);
  assert.throws(() => checkBehavior({ ...core, behavior: 'cindercrest' }), /incompatible/);
  assert.throws(() => attackPatterns({ swipe: {} }, { recover: noop }), /Empty attack/);
});

test('A custom skill samples the current pose and cannot hit after an interruption', () => {
  const pattern = attackPatterns(
    {
      pulse: {
        pose(b) {
          b.x += 2;
        },
        impact(b, p, u, before) {
          if (before < 0.5 && u >= 0.5) b.pulseAt = session.rig.x;
        },
        onDamage(b, p, hit, n) {
          b.received = n;
        },
      },
    },
    {
      models: ['core'],
      persistent: [
        (b) => {
          if (b.cancelPulse) setMove('wait', 1);
        },
      ],
      recover(b) {
        if (b.move === 'wait') setMove('pulse', 0.1);
        else setMove('wait', 0.1);
      },
    },
  );
  registerActions('test-pulse', pattern);
  registerEnvironment('test-spring', {
    validate(map) {
      if (!map.hazards.every((h) => h.period > 0)) throw new Error('Invalid spring period');
    },
    create(def) {
      return { ...def, elapsed: 0 };
    },
    update(b, dt, hazards) {
      for (const h of hazards) {
        h.elapsed += dt;
        h.samples.push(b.x);
      }
    },
  });
  const map = {
    ...blank,
    id: 'test-springs',
    environment: 'test-spring',
    hazards: [{ x: 512, period: 2, samples: [] }],
  };
  const profile = {
    ...core,
    id: 'test-pulsar',
    attacks: ['pulse'],
    behavior: 'test-pulse',
    agitatedAt: 0.88,
  };
  registerEncounter('test-pulse-hunt', map, profile);
  checkGeometry('test-pulse-hunt');
  assert.throws(() => createHazards({ ...map, hazards: [{ x: 512, period: 0 }] }), /Invalid spring/);
  assert.throws(() => createHazards({ ...verdant, hazards: [{ x: 500 }] }), /direction/);
  assert.throws(() => checkBehavior({ ...profile, attacks: ['fake'] }), /unknown attack/);
  const party = createPartyMatch([{ id: 0, weapon: 0 }], 7, null, 'test-pulse-hunt');
  for (let i = 0; i < 82; i++) party.step();
  const saved = party.checkpoint();
  assert.ok(saved.world.boss.pulseAt > map.bossSpawn);
  assert.equal(saved.world.hazards[0].samples.length, 82);
  assert.deepEqual(map.hazards[0].samples, []);
  const restored = createPartyMatch([{ id: 0, weapon: 0 }], 7, saved);
  party.step();
  restored.step();
  assert.deepEqual(restored.snapshot(), party.snapshot());
  assert.equal(createHazards(map)[0].elapsed, 0);
  resetHunt(null, 'test-pulse-hunt');
  const b = session.boss;
  setMove('pulse', 1);
  damage(zones()[0], 12, 'slash');
  assert.equal(b.received, session.stats.core);
  b.cancelPulse = true;
  b.t = 0.51;
  pattern.resolve(b, session.player, 0.02, 0.48, map.left, map.right, b.x);
  assert.equal(b.move, 'wait');
  assert.equal(b.pulseAt, undefined);
  choosePhase(b, session.player, profile, 0.86, 120);
  assert.equal(b.aggressive, true);
  choosePhase(b, session.player, profile, 0.1, 120);
  assert.equal(b.finalRush, true);
  assert.equal(b.rage, true);
  assert.equal(b.novaQueued, undefined);
});

test('A wyvern can change its opener, costs and phase timings without mutating Cindercrest', () => {
  const profile = {
    ...cindercrest,
    id: 'test-variant',
    attackRules: { charge: { disabled: true }, bite: { durationScale: 2, cost: 3 } },
    phases: { roarDuration: 4, rageSpeed: 1, restDuration: 5 },
  };
  registerEncounter('test-variant-hunt', blank, profile);
  resetHunt(null, 'test-variant-hunt');
  const b = session.boss;
  b.x = 1500;
  chooseMove();
  assert.equal(b.move, 'bite');
  assert.equal(b.energy, profile.energy - 3);
  const duration = b.d;
  b.comboQueue = ['charge', 'bite'];
  chooseMove();
  assert.equal(b.move, 'bite');
  choosePhase(b, session.player, profile, 0.48, 400);
  assert.equal(b.move, 'roar');
  assert.equal(b.d, 4 / profile.attackSpeed);
  b.energy = 0;
  choosePhase(b, session.player, profile, 0.48, 400);
  assert.equal(b.d, 5);
  resetHunt(null, defaultEncounterId);
  attack('bite');
  assert.equal(duration, session.boss.d * 2);
  assert.throws(() => validateMonster({ ...profile, phases: { restDuration: 0 } }), /phase rules/);
  assert.throws(
    () => validateMonster({ ...profile, attackRules: { bite: { cost: -1 } } }),
    /attack rule/,
  );
  assert.throws(
    () => checkBehavior({ ...profile, attackRules: { bite: { disabled: true } } }),
    /attack rule/,
  );
});

test('Part breaks invalidate queued wing and tail moves and survive party restore', () => {
  resetHunt(null, defaultEncounterId);
  const b = session.boss;
  b.comboQueue = ['fire', 'wingBlast', 'infernalTail', 'bite'];
  for (const key of ['wings', 'tail']) {
    const part = zones().find((z) => z.key === key);
    damagePart(b, key, 100000, cindercrest, part.x, part.y);
  }
  assert.deepEqual(b.comboQueue, ['fire', 'bite']);
  assert(!zones().some((z) => z.key === 'tail'));
  assert.throws(
    () => checkZones(cindercrest, [...zones(), { key: 'tail', x: 0, y: 0, r: 1 }], b.broken),
    /severed hitbox/,
  );
  const roster = [{ id: 1, weapon: 0 }];
  const party = createPartyMatch(roster, 1);
  const checkpoint = party.checkpoint();
  checkpoint.world.boss.broken.tail = true;
  checkpoint.world.boss.partHP.tail = 0;
  const resumed = createPartyMatch(roster, 1, checkpoint);
  resumed.step();
  assert.equal(resumed.snapshot().boss.broken.tail, true);
});

test('A new move cancels the old pose, impact and recovery even when restarting the same attack', () => {
  resetHunt(null, defaultEncounterId);
  const { boss, player } = session;
  const forbidden = () => assert.fail('old move continued');
  const pattern = attackPatterns(
    {
      pulse: {
        pose() {
          setMove('pulse', 2);
        },
        impact: forbidden,
      },
    },
    { afterPose: forbidden, recover: forbidden },
  );
  setMove('pulse', 1);
  boss.t = 1;
  pattern.resolve(boss, player, 0.1, 0.9, 0, 2000, boss.x);
  assert.equal(boss.t, 0);
  assert.equal(boss.d, 2);
  assert.throws(
    () => attackPatterns({ pulse: { pose: 1, impact: noop } }, { recover: noop }),
    /missing hook/,
  );
});

test('Map-specific falling objects respect custom triggers, damage and one-use rules', () => {
  resetHunt(null, defaultEncounterId);
  const b = session.boss;
  const map = {
    ...verdant,
    hazards: [{ x: b.x, sign: b.f, trigger: 'bite', start: 0.1, end: 0.4, damage: 100, topple: 1.2 }],
  };
  const h = createHazards(map);
  setMove('charge', 1);
  b.t = 0.25;
  environmentHit(b, 0.1, h, map.environment);
  assert.equal(h[0].t, -1);
  setMove('bite', 1);
  b.t = 0.25;
  environmentHit(b, 0.62, h, map.environment);
  assert.equal(b.d, 1.2);
  assert.equal(b.max - b.hp, 64);
  environmentHit(b, 0.2, h, map.environment);
  assert.equal(b.max - b.hp, 64);
  assert.throws(
    () => createHazards({ ...map, hazards: [{ ...map.hazards[0], end: 0 }] }),
    /invalid falling/,
  );
});
