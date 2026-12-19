import { prepareGame, listeners } from './support/setup.mjs';
import test from 'node:test';
import { resize } from '../src/core/viewport.js';
import { makeWorld } from '../src/world/forest.js';
import { tickBrowser as tick } from '../src/game/browser-step.js';
import { controls, feedback, session } from '../src/game/state.js';
import { setMove } from '../src/wyvern/brain.js';
import { skeleton } from '../src/wyvern/skeleton.js';
import { start } from '../src/game/encounter.js';
import { ARMS } from '../src/content/weapons.ts';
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
        if (i === 4 && session.bolts.length) {
          assert(Math.sign(cos(session.bolts[0].dir)) === -f);
          strikeSeen = true;
          break;
        }
        let fxSlash = feedback.fx.find((v) => v.type === 'slash');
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
  assert(feedback.fx.some((v) => v.type === 'slash' && v.dir === -1));
  reset(0, 1);
  result();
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
  let initial = session.weapon;
  down('d');
  assert.equal(session.weapon, (initial + 1) % 6);
  down('a');
  assert.equal(session.weapon, initial);
  down('Escape');
  assert(session.paused);
  down('d');
  assert.equal(pageIndex, 1);
  down('Escape');
  assert(!session.paused);
  down('Enter');
  assert.equal(session.mode, 'play');
  down('Escape');
  down('Backspace');
  assert.equal(session.mode, 'title');

  menu();
  const click = (id) => $(id).handlers.click();
  for (let i = 0; i < 6; i++) {
    click(ARMS[i].id);
    assert.equal(session.weapon, i);
  }
  click('prev');
  assert.equal(session.weapon, 4);
  click('next');
  assert.equal(session.weapon, 5);
  assert(!$('arch').handlers.click);
  click('controls');
  assert(session.paused);
  click('nextPage');
  assert.equal(pageIndex, 1);
  click('prevPage');
  assert.equal(pageIndex, 0);
  click('closeGuide');
  assert(!session.paused);
  click('start');
  assert.equal(session.mode, 'play');
  assert.equal(session.player.weapon, 5);
  let interceptedFullscreen = false;
  listeners.keydown({ key: 'F11', preventDefault: () => (interceptedFullscreen = true) });
  assert(!interceptedFullscreen);
  down('Escape');
  assert(session.paused);
  assert($('hud').hidden);
  click('resumeHunt');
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
  assert.equal(session.mode, 'title');

  for (let i = 0; i < 6; i++) {
    reset(i, 1);
    session.player.spirit = 2;
    press('r');
    drawHUD();
    assert.equal(session.player.artCD, 8.5);
    assert.equal($('art').className, 'charging');
    assert.equal($('artTime').textContent, '8.5s');
    advance(30);
    drawHUD();
    const prior = $('artTime').textContent;
    assert.notEqual(prior, '8.5s');
    down('Escape');
    frames(90);
    drawHUD();
    assert.equal(prior, $('artTime').textContent);
    click('resumeHunt');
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
      assert.equal($('rank').textContent, 'Arch-Tempered');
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
      assert.equal(session.mode, 'title');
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
  $('controls').handlers.click();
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
