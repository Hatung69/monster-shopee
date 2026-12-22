import { resetHunt } from '../src/game/hunt.js';
import { prepareGame, listeners } from './support/setup.mjs';
import test from 'node:test';
import { resize } from '../src/core/viewport.js';
import { makeWorld } from '../src/world/arenas/verdant/forest.js';
import { tickBrowser as tick } from '../src/game/browser-step.js';
import { controls, feedback, session } from '../src/game/state.js';
import { setMove } from '../src/wyvern/brain.js';
import { skeleton } from '../src/wyvern/skeleton.js';
import { start } from '../src/game/encounter.js';
import { ARMS } from '../src/content/weapons.ts';
import { createArmory } from '../src/content/armory.ts';
import { bowTarget } from '../src/combat/bow.js';
import { TAU, cos, sin } from '../src/core/math.ts';
import { edge } from '../src/combat/status.js';
import { result } from '../src/ui/results.js';
import { moveDir } from '../src/input/buffer.js';
import { battle } from '../src/scenes/battle.js';
import { pointWheel } from '../src/ui/wheel.js';
import { menu } from '../src/ui/menus.js';
import { pageIndex } from '../src/ui/guide.js';
import { $ } from '../src/core/canvas.js';
import { drawHUD } from '../src/ui/hud.js';
import { press } from '../src/input/commands.js';
import { equip } from '../src/hunter/actions.js';
import { damage, hurt } from '../src/combat/damage.js';
import { zones } from '../src/combat/zones.js';
import { MAX_HP } from '../src/content/balance.ts';
import { bindOnline, onlineHunt } from '../src/online/client.js';
import { createPartyMatch } from '../src/game/party-match.js';
import assert from 'node:assert/strict';

test('Armory groups variants by weapon type without changing combat slots', () => {
  const variant = { type: 'hammer', id: 'quartz', name: 'Quartz Maul', color: '#ee8722' };
  const { cards, categories } = createArmory([variant]);
  assert.deepEqual(categories[0].cards, cards);
  assert.equal(cards.length, ARMS.length + 1);
  assert.deepEqual(
    cards.slice(0, ARMS.length).map((card) => card.id),
    ARMS.map((arm) => arm.id),
  );
  const hammers = categories.find((group) => group.type === 'hammer').cards;
  assert.deepEqual(
    hammers.map((card) => card.name),
    ['Hammer', variant.name],
  );
  assert.notEqual(hammers[0].id, hammers[1].id);
  assert.equal(hammers[1].slot, hammers[0].slot);
  assert.equal(hammers[1].art, ARMS[hammers[0].slot].art);
  assert.equal(hammers[1].color, variant.color);
  assert.throws(() => createArmory([variant, variant]), /Duplicate variant/);
  assert.throws(() => createArmory([{ ...variant, type: 'missing' }]), /Unknown weapon type/);
});

test('Input, steering, wheels, HUD, menus and results', () => {
  prepareGame();
  resize();
  makeWorld();

  const frames = (n) => {
    for (let i = 0; i < n; i++) tick(1 / 60);
  };
  const advance = (n) => {
    for (let i = 0; i < n; i++) {
      while (feedback.hitstop > 0) tick(1 / 60);
      tick(1 / 60);
    }
  };
  function pos(d, face = 1) {
    session.boss.x = 1070;
    session.boss.f = face;
    session.player.x = session.boss.x - d * face;
    session.player.f = face;
    setMove('wait', 5);
    session.rig = skeleton(session.boss, session.time);
  }
  const down = (key) => {
    let accepted = false;
    listeners.keydown({
      key,
      repeat: false,
      preventDefault() {
        accepted = true;
      },
    });
    return accepted;
  };
  const up = (key) => listeners.keyup({ key });
  const hold = () => listeners.mousedown({ button: 0, preventDefault() {} });
  const releaseBtn = () => listeners.mouseup({ button: 0 });
  function reset(i, face, d = i === 4 ? 641 : 381) {
    session.weapon = i;
    session.ls = i === 1;
    start();
    pos(d, face);
  }
  for (let i = 0; i < 6; i++) {
    let name = ARMS[i].name;
    for (let f of [1, -1]) {
      let toward = f > 0 ? 'd' : 'a',
        away = f > 0 ? 'a' : 'd';
      reset(i, f);
      hold();
      advance(1);
      assert.equal(session.player.f, f);
      down(away);
      advance(1);
      assert.equal(session.player.f, -f, name + ' reverse');
      down(toward);
      advance(1);
      assert.equal(session.player.f, f, name + ' priority');
      up(toward);
      advance(1);
      assert.equal(session.player.f, -f, name + ' key up');
      up(away);
      advance(1);
      assert.equal(session.player.f, -f, name + ' hold aim');
      if (i === 4) assert((bowTarget(session.player).x - session.player.x) * f < 0);
      if (i === 0 || i === 4) releaseBtn();
      let strikeSeen = false;
      for (let j = 0; j < 40; j++) {
        advance(1);
        if (i === 0 && session.player.action === 'slash' && session.player.struck) {
          assert.equal(session.player.f, -f);
          strikeSeen = true;
          break;
        }
        if (i === 4 && session.bolts.length) {
          assert(Math.sign(cos(session.bolts[0].dir)) === -f);
          strikeSeen = true;
          break;
        }
        let fxSlash = feedback.fx.find((v) => {
          if (i === 1) return v.type === 'longSword' && v.move === 'round';
          if (i === 2) return v.type === 'dualBlades' && v.move === 'slash';
          if (i === 3) return v.type === 'hammer' && v.move === 'slam';
          if (i === 5)
            return v.type === 'chargeBlade' && ['slash1', 'slash2', 'thrust'].includes(v.move);
          return v.type === 'slash';
        });
        if (fxSlash) {
          assert.equal(fxSlash.dir, -f);
          strikeSeen = true;
          break;
        }
      }
      assert(strikeSeen);
      assert.equal(session.boss.hp, session.boss.max, name + ' avoid auto-hit behind');
      if (i !== 0 && i !== 4) {
        down(toward);
        advance(1);
        assert.equal(session.player.f, f);
        advance(49);
        assert(session.boss.hp < session.boss.max, name + ' mid combo');
        up(toward);
      }
      releaseBtn();
      advance(80);
      assert.equal(session.player.f, f, name + ' resume auto face');
      reset(i, f);
      hold();
      advance(1);
      feedback.hitstop = 0.115;
      down(away);
      up(away);
      advance(1);
      assert.equal(session.player.f, -f, 'hitstop');
      down(toward);
      up(toward);
      if (i === 0 || i === 4) releaseBtn();
      advance(38);
      assert(session.boss.hp < session.boss.max, name + ' guided hit');
      reset(i, f);
      session.player.spirit = 2;
      assert(!down('L'));
      assert.equal(session.player.action, 'rest');
      assert(down('R'));
      assert(session.player.artCD > 0);
      reset(i, f);
      session.player.sharps[i] = 31;
      down('T');
      assert.equal(session.player.action, 'hone');
      advance(88);
      assert.equal(edge(session.player), 100);
      reset(i, f);
      down('Tab');
      down('g');
      assert.equal(session.player.action, 'set');
      advance(46);
      assert(session.snare);
    }
  }
  reset(1, 1);
  down('w');
  advance(11);
  hold();
  advance(1);
  assert.equal(session.player.action, 'plunge');
  down('a');
  advance(1);
  assert.equal(session.player.f, -1);
  reset(1, 1);
  down('a');
  hold();
  advance(2);
  assert.equal(session.player.f, -1);
  down('d');
  advance(1);
  assert.equal(session.player.f, 1);
  reset(1, 1);
  hold();
  advance(1);
  down('a');
  up('a');
  advance(1);
  releaseBtn();
  advance(25);
  hold();
  advance(1);
  assert.equal(session.player.f, 1);
  reset(0, 1);
  hold();
  advance(74);
  down('a');
  up('a');
  releaseBtn();
  advance(22);
  assert.equal(session.boss.hp, session.boss.max);
  assert(
    feedback.fx.some((v) => v.type === 'chargeImpact' && v.level === 3 && v.x < session.player.x - 180),
  );
  reset(0, 1);
  hurt(9955, session.boss.x);
  advance(170);
  assert.equal(session.mode, 'result');
  down('r');
  assert.equal(session.mode, 'play');
  assert(!session.player.artCD);

  for (let key of [
    'J',
    'K',
    'H',
    'C',
    'Control',
    'L',
    'ArrowLeft',
    'ArrowRight',
    'ArrowDown',
    'ArrowUp',
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
  ]) {
    reset(0, 1);
    assert(!down(key));
    advance(1);
    assert.equal(session.player.action, 'rest');
    assert.equal(session.player.y, 0);
    assert(!controls.wheelOpen);
    assert(!moveDir());
    assert.equal(session.player.weapon, 0);
  }
  for (let i = 0; i < 6; i++) {
    reset(i, 1);
    assert(down(' '));
    up(' ');
    advance(1);
    assert.equal(session.player.action, 'roll');
    assert(session.player.inv > 0);
    assert.equal(session.player.y, 0);
    reset(i, 1);
    down('W');
    advance(3);
    assert(session.player.y < 0);
    assert.notEqual(session.player.action, 'roll');
    reset(i, 1);
    down('Shift');
    up('Shift');
    advance(1);
    assert(session.player.sheathed);
    assert(!session.player.sprinting);
    down('d');
    advance(22);
    let slow = session.player.run;
    down('Shift');
    advance(18);
    assert(session.player.sprinting);
    assert(session.player.run > slow * 1.6);
    assert(session.player.trace.length > 1);
    battle();
    up('Shift');
    advance(21);
    assert(session.player.run < 395);
    assert(!session.player.sprinting);
    assert(!session.player.trace.length);
    assert(session.player.sheathed);
    hold();
    advance(1);
    assert(!session.player.sheathed);
    releaseBtn();

    for (let key of ['Tab', 'X']) {
      reset(i, 1);
      assert(down(key));
      advance(3);
      assert(!controls.wheelOpen);
      up(key);
      advance(20);
      assert(!controls.wheelOpen && !controls.wheelHeld);
      assert.equal(session.player.weapon, i);
      reset(i, 1);
      if (key === 'X') resetHunt(null, session.encounterId, undefined, true);
      down(key);
      advance(10);
      assert.equal(controls.wheelOpen, key.toLowerCase());
      hold();
      releaseBtn();
      assert(!controls.keys.primary);
      assert(controls.wheelOpen);
      up(key);
      assert(!controls.wheelOpen);
      assert.equal(session.player.weapon, i);
    }
    reset((i + 1) % 6, 1);
    resetHunt(null, session.encounterId, undefined, true);
    down('x');
    advance(10);
    let angle = (i * TAU) / 6;
    pointWheel({ clientX: 225 + 150 * sin(angle), clientY: 225 - 150 * cos(angle) });
    assert.equal(controls.wheelIndex, i);
    up('x');
    assert(!controls.wheelOpen);
    assert.equal(session.player.weapon, i);
  }
  for (let i = 0; i < 4; i++) {
    reset(0, 1);
    session.player.hp = 81;
    session.player.sharps[0] = 41;
    down('Tab');
    advance(10);
    let a = (i * TAU) / 4;
    listeners.mousemove({ clientX: 225 + 166 * sin(a), clientY: 225 - 166 * cos(a) });
    assert.equal(controls.wheelIndex, i);
    up('Tab');
    assert(!controls.wheelOpen);
    if (i === 0) assert.equal(session.player.action, 'drink');
    if (i === 1) assert.equal(session.player.pods, 1);
    if (i === 2) assert.equal(session.player.action, 'set');
    if (i === 3) assert.equal(session.player.action, 'hone');
  }
  reset(0, 1);
  resetHunt(null, session.encounterId, undefined, true);
  down('x');
  advance(12);
  down('Escape');
  assert(!controls.wheelOpen);
  assert(!session.paused);
  up('x');
  assert.equal(session.player.weapon, 0);
  down('Tab');
  advance(12);
  listeners.mousemove({ clientX: 230, clientY: 400 });
  listeners.mousemove({ clientX: 220, clientY: 224 });
  up('Tab');
  assert(!controls.wheelOpen);
  assert.equal(session.player.action, 'rest');
  down('x');
  advance(12);
  down('d');
  listeners.blur();
  assert(!controls.wheelOpen && !controls.wheelHeld);
  assert.deepEqual(controls.keys, {});
  assert(!session.paused);
  assert($('manual').hidden);
  down('a');
  document.hidden = true;
  listeners.visibilitychange();
  document.hidden = false;
  listeners.visibilitychange();
  assert.deepEqual(controls.keys, {});
  assert(!session.paused);
  assert($('manual').hidden);
  down('Escape');
  assert(session.paused);
  down('Escape');
  assert(!session.paused);
  reset(0, 1);
  listeners.keydown({ key: 'Control', ctrlKey: true, preventDefault() {} });
  assert.equal(session.player.action, 'rest');
  reset(1, 1);
  listeners.mousedown({ button: 2, preventDefault() {} });
  advance(2);
  assert.equal(session.player.action, 'counter');
  menu();
  const click = (id) => $(id).handlers.click();
  down('Enter');
  assert.equal(session.mode, 'village');
  assert(!$('village').hidden && $('home').hidden && $('lobby').hidden);
  listeners.keydown({ key: 'Enter', repeat: true, preventDefault() {} });
  assert.equal(session.mode, 'village');
  down('f');
  assert(!$('board').hidden && $('village').hidden);
  click('coopTab');
  down('Enter');
  assert.equal(session.mode, 'village');
  assert(!$('coop').hidden);
  click('armoryTab');
  const initial = session.weapon;
  down('d');
  assert.equal($('armName').textContent, ARMS[(initial + 1) % 6].name);
  assert.equal(session.weapon, initial);
  down('Enter');
  assert.equal(session.mode, 'village');
  assert.equal(session.weapon, initial);
  down('a');
  assert.equal($('armName').textContent, ARMS[initial].name);
  down('Escape');
  assert(!$('village').hidden && $('lobby').hidden);
  down('Escape');
  assert($('vDialog').open);
  click('vExit');
  assert(!$('home').hidden && $('lobby').hidden);
  down('Escape');
  assert(session.paused);
  down('d');
  assert.equal(pageIndex, 1);
  down('Escape');
  assert(!session.paused);
  down('Enter');
  down('f');
  assert(!$('board').hidden);
  down('Enter');
  assert.equal(session.mode, 'play');
  down('Escape');
  down('Backspace');
  assert.equal(session.mode, 'village');

  menu();
  click('startGame');
  click('vBoard');
  click('change');
  const types = ['great', 'long', 'dual', 'hammer', 'chargeBlade', 'bow'];
  assert.deepEqual(
    $('filters').children.map((el) => el.getAttribute('data-type')),
    ['all', ...types],
  );
  for (const [i, type] of types.entries()) {
    click('category' + (i + 1));
    assert.deepEqual(
      $('weapons')
        .children.filter((el) => !el.hidden)
        .map((el) => el.id),
      [type],
    );
    assert.equal($('category' + (i + 1)).getAttribute('aria-pressed'), 'true');
    down('d');
    assert.equal($('armName').textContent, ARMS.find((arm) => arm.id === type).name);
    assert.equal(session.weapon, initial);
  }
  click('category0');
  assert.deepEqual(
    $('weapons')
      .children.filter((el) => !el.hidden)
      .map((el) => el.id),
    ARMS.map((arm) => arm.id),
  );
  assert($('variant-cinder').hidden);
  for (let i = 0; i < 6; i++) {
    const arm = ARMS[i];
    click(arm.id);
    assert.equal($(arm.id).getAttribute('aria-pressed'), 'true');
    assert.equal($(arm.id).getAttribute('aria-current'), String(i === initial));
    assert.equal($('primaryMove').textContent, arm.primary);
    assert.equal($('secondaryMove').textContent, arm.secondary);
    assert.equal($('artMove').textContent, arm.art);
    assert.equal(session.weapon, initial);
  }
  down('a');
  assert.equal($('armName').textContent, 'Bow');
  down('d');
  assert.equal($('armName').textContent, 'Charge Blade');
  click('boardTab');
  assert.equal($('weaponName').textContent, ARMS[initial].name);
  click('change');
  assert.equal($('armName').textContent, ARMS[initial].name);
  click('chargeBlade');
  click('equip');
  assert.equal(session.mode, 'village');
  assert(!$('armory').hidden);
  assert.equal($('chargeBlade').getAttribute('aria-current'), 'true');
  assert.equal(session.weapon, 5);
  click('long');
  click('boardTab');
  assert.equal($('weaponName').textContent, 'Charge Blade');
  assert(!$('bossArt').handlers.click);
  assert.equal($('targetName').textContent, 'Cindercrest Wyvern');
  click('back');
  click('vMenu');
  assert.equal($('vHeading').textContent, 'Settings');
  click('vSettings');
  assert($('preferences').open && $('vDialog').open);
  $('preferences').close();
  click('vControls');
  assert($('controlPanel').open && $('vDialog').open);
  assert(!session.paused);
  $('controlPanel').close();
  click('vBook');
  assert(session.paused);
  click('nextPage');
  assert.equal(pageIndex, 1);
  assert($('leave').hidden);
  click('prevPage');
  assert.equal(pageIndex, 0);
  click('closeGuide');
  assert(!session.paused);
  click('vExit');
  click('startGame');
  click('vBoard');
  click('start');
  assert.equal(session.mode, 'play');
  assert.equal(session.player.weapon, 5);
  let interceptedFullscreen = false;
  listeners.keydown({ key: 'F11', preventDefault: () => (interceptedFullscreen = true) });
  assert(!interceptedFullscreen);
  down('Escape');
  assert(session.paused);
  assert($('hud').hidden);
  assert($('vDialog').open && $('manual').hidden);
  assert(!$('leave').hidden && $('vExit').hidden);
  click('vBook');
  assert(session.paused && !$('manual').hidden);
  click('resumeHunt');
  assert(session.paused && $('vDialog').open);
  click('vResume');
  assert(!session.paused);
  assert(!$('hud').hidden);
  for (let k of ['gear', 'sensor', 'trap', 'hook', 'wheel', 'actions', 'items', 'art', 'clock'])
    assert(!$(k).handlers.click);
  for (let r of [0, 1, 20, 42, 73, 96, 100]) {
    session.boss.hp = session.boss.max * r * 0.01;
    session.boss.rage = r < 50;
    session.boss.trail = Math.min(session.boss.max, session.boss.hp + 1000);
    drawHUD();
  }
  down('Escape');
  click('leave');
  assert.equal(session.mode, 'village');

  for (let i = 0; i < 6; i++) {
    reset(i, 1);
    session.player.spirit = 2;
    press('r');
    drawHUD();
    assert.equal(session.player.artCD, 5);
    assert.equal($('art').className, 'charging');
    assert.equal($('artTime').textContent, '5.0s');
    advance(30);
    drawHUD();
    const prior = $('artTime').textContent;
    assert.notEqual(prior, '5.0s');
    down('Escape');
    frames(90);
    drawHUD();
    assert.equal(prior, $('artTime').textContent);
    click('vResume');
    equip(session.player, (i + 1) % 6);
    drawHUD();
    assert.equal(prior, $('artTime').textContent);
    assert.equal($('artName').textContent, ARMS[(i + 1) % 6].art);
    for (let cd of [3.47, 2.105, 0.18, 0.003, 0.001, 0]) {
      session.player.artCD = cd;
      drawHUD();
      assert.equal($('artTime').textContent, cd ? (Math.ceil(cd * 10) / 10).toFixed(1) + 's' : '');
      assert.equal($('art').className, cd ? 'charging' : '');
    }
    reset(i, 1, 690);
    session.player.spirit = 2;
    down('w');
    advance(9);
    up('w');
    const jumpY = session.player.y;
    assert(jumpY < -55);
    press('r');
    assert.equal(session.player.action, ARMS[i].activation);
    assert.equal(session.player.artCD, 5);
    assert.equal(session.player.y, jumpY);
    advance(1);
    assert(session.player.y < 0);
  }
  for (let won of [false, true])
    for (let pointer of [false, true]) {
      start();
      if (won)
        damage(
          zones().find((z) => z.key === 'head'),
          99000,
          'judgment',
        );
      else hurt(9955, session.boss.x);
      advance(170);
      assert.equal(session.mode, 'result');
      assert.equal($('verdict').textContent, won ? 'QUEST COMPLETE' : 'QUEST FAILED');
      assert.equal($('damageTotal').textContent, won ? '23,700' : '0');
      assert.equal($('resultTarget').textContent, 'Cindercrest Wyvern');
      assert(!/NaN|Infinity/.test($('breakdown').innerHTML));
      assert.equal($('result').hidden, false);
      if (pointer) click('again');
      else down('r');
      assert.equal(session.mode, 'play');
      assert(
        session.player.hp === MAX_HP &&
          session.player.artCD === 0 &&
          session.boss.hp === 23700 &&
          session.elapsed === 0,
      );
      assert.equal($('result').hidden, true);
      assert.equal($('artTime').textContent, '');
      if (won)
        damage(
          zones().find((z) => z.key === 'head'),
          99000,
          'judgment',
        );
      else hurt(99999, session.boss.x);
      advance(180);
      if (pointer) click('menu');
      else down('escape');
      assert.equal(session.mode, 'village');
      assert.equal($('result').hidden, true);
    }

  for (let scores of [
    [15120, 2340, 3000, 3240],
    [0, 0, 0, 0],
    [4, 4, 5, 3],
    [4, 3, 1, 0],
    [1, 1, 1, 0],
    [1, 0, 0, 0],
  ]) {
    start();
    Object.keys(session.stats).forEach((k, i) => (session.stats[k] = scores[i]));
    result();
    const pcts = Array.from(
      $('breakdown').innerHTML.matchAll(/<small>([0-9]+)%/g),
      (match) => +match[1],
    );
    assert.equal(pcts.length, 4);
    assert.equal(
      pcts.reduce((a, b) => a + b),
      scores.some(Boolean) ? 100 : 0,
    );
  }
});

test('Co-op keeps playing on focus loss, reconnects a silent socket and allows leaving', (t) => {
  prepareGame();
  menu();
  let time = 0;
  t.mock.method(performance, 'now', () => time);
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const original = { location: globalThis.location, WebSocket: globalThis.WebSocket };
  const packets = [];
  let socket;
  globalThis.location = new URL('http://127.0.0.1/');
  globalThis.WebSocket = class extends EventTarget {
    static OPEN = 1;
    readyState = 1;
    constructor() {
      super();
      socket = this;
    }
    send(text) {
      packets.push(JSON.parse(text));
    }
    close() {
      this.dispatchEvent(new Event('close'));
    }
  };
  t.after(() => {
    menu();
    document.hidden = false;
    Object.assign(globalThis, original);
  });
  const key = (value) => listeners.keydown({ key: value, repeat: false, preventDefault() {} });
  const incoming = (data) =>
    socket.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(data) }));
  const roster = [{ id: 0, weapon: 0 }];
  bindOnline();
  $('coopCreate').handlers.click();
  socket.dispatchEvent(new Event('open'));
  incoming({ type: 'joined', room: 'ABC234', member: roster[0], roster, started: false, token: 'test' });
  incoming({ type: 'roster', members: [...roster, { id: 1, weapon: 3 }], revision: 2 });
  incoming({ type: 'roster', members: roster, revision: 1 });
  assert.match($('coopStatus').textContent, /2\/4 hunters/);
  const match = createPartyMatch(roster, 42);
  incoming({ type: 'snapshot', authority: 'test', view: match.snapshot(), online: [0] });
  tick(1 / 60);
  assert(onlineHunt());

  key('x');
  key('Escape');
  assert(!controls.wheelHeld);
  key('Escape');
  assert(!session.paused);
  $('resumeHunt').handlers.click();
  assert(!session.paused);
  key('d');
  listeners.blur();
  assert.deepEqual(packets.at(-1), { type: 'input', command: { kind: 'clear' } });
  assert.deepEqual(controls.keys, {});
  key('a');
  document.hidden = true;
  listeners.visibilitychange();
  assert.deepEqual(packets.at(-1), { type: 'input', command: { kind: 'clear' } });
  assert.deepEqual(controls.keys, {});
  assert($('manual').hidden);
  assert(!$('hud').hidden);
  assert(!session.paused);

  match.step();
  incoming({ type: 'snapshot', authority: 'test', view: match.snapshot(), online: [0] });
  assert(onlineHunt());
  document.hidden = false;
  const silentSocket = socket;
  time = 5300;
  t.mock.timers.tick(5250);
  assert.match($('coopStatus').textContent, /Reconnecting/);
  t.mock.timers.tick(300);
  assert.notEqual(socket, silentSocket);
  socket.dispatchEvent(new Event('open'));
  assert.equal(packets.at(-1).type, 'join');
  assert.equal(packets.at(-1).token, 'test');
  incoming({ type: 'joined', room: 'ABC234', member: roster[0], roster, started: true, token: 'test' });
  match.step();
  incoming({ type: 'snapshot', authority: 'test', view: match.snapshot(), online: [0] });
  assert.match($('coopLive').textContent, /1\/1 online/);
  key('Backspace');
  assert.equal(session.mode, 'title');
  assert(!onlineHunt());
});
