import { prepareGame } from './support/setup.mjs';
import test from 'node:test';
import { resize } from '../src/core/viewport.js';
import { tickBrowser as tick } from '../src/game/browser-step.js';
import { controls, feedback, session, viewport } from '../src/game/state.js';
import { attack, setMove } from '../src/wyvern/brain.js';
import { skeleton } from '../src/wyvern/skeleton.js';
import { fireballPoint, phases } from '../src/wyvern/patterns.ts';
import { start } from '../src/game/encounter.js';
import { press } from '../src/input/commands.js';
import { damage, hurt, strike } from '../src/combat/damage.js';
import { zones } from '../src/combat/zones.js';
import { use } from '../src/hunter/equipment.js';
import assert from 'node:assert/strict';

test('Fire rain locks its landing zones and only launched fireballs survive a stagger', () => {
  prepareGame();
  resize();
  function advanceUntil(ready) {
    for (let i = 0; i < 360 && !ready(); i++) tick(1 / 60);
    assert(ready());
  }
  for (const face of [1, -1]) {
    start();
    const { boss, player } = session;
    boss.f = face;
    boss.rage = face === -1;
    boss.broken.wings = boss.broken.tail = true;
    player.x = boss.x - face * 432;
    attack('fireRain');
    advanceUntil(() => boss.rainTargets.length > 0);
    const targets = boss.rainTargets.map(({ x }) => x);
    assert.equal(targets.length, boss.rage ? 5 : 3);
    player.x = face > 0 ? 120 : 2010;
    advanceUntil(() => boss.fireballs.length > 0);
    assert.deepEqual(
      boss.fireballs.map(({ x }) => x),
      targets,
    );
    const lead = boss.fireballs[0];
    assert(fireballPoint(lead, (lead.launchedAt + lead.impactAt) / 2).y < lead.fromY);
    assert.deepEqual(fireballPoint(lead, lead.impactAt), { x: lead.x, y: 0 });

    const firedAt = session.time;
    session.paused = true;
    tick(0.05);
    session.paused = false;
    feedback.hitstop = 0.035;
    tick(0.05);
    assert.equal(session.time, firedAt);
    setMove('down', 2.4);
    if (face > 0) player.x = lead.x;
    advanceUntil(() => boss.fireballs.length < targets.length);
    assert.equal(player.hp, face > 0 ? 160 - phases.fireRain.damage : 160);
    assert.equal(player.burn > 0, face > 0);

    start();
    assert.equal(session.boss.fireballs.length, 0);
    attack('fireRain');
    advanceUntil(() => session.boss.rainTargets.length > 0);
    setMove('down', 2.4);
    assert.equal(session.boss.rainTargets.length, 0);
    for (let i = 0; i < 95; i++) tick(1 / 60);
    assert.equal(session.boss.fireballs.length, 0);
  }
});

test('Weak points, flash crash, sever, enrage and hunt results', () => {
  prepareGame();
  resize();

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
  for (let face of [1, -1]) {
    session.weapon = 0;
    session.ls = false;
    start();
    pos(350, face);
    press('primary');
    advance(72);
    assert.equal(session.player.level, 3);
    controls.keys.primary = false;
    advance(33);
    assert(session.stats.head > 500);

    pos(350, face);
    advance(27);
    press('primary');
    advance(72);
    controls.keys.primary = false;
    advance(33);
    damage(zones()[0], 3400, 'true');
    assert(session.boss.broken.head);
    assert.equal(session.boss.move, 'down');
    assert.deepEqual(
      session.partDebris.map((piece) => piece.kind),
      ['horn', 'horn', 'noseHorn', 'headScale'],
    );
    assert(session.partDebris.every((piece) => !piece.landed));
    damage(zones()[0], 150, 'slash');
    assert.equal(session.partDebris.length, 4);
    advance(100);
    assert(session.partDebris.every((piece) => piece.landed));
    start();
    pos(-331, face);
    session.player.f = -face;
    assert(strike(360, 159, 'true'));
    assert(session.stats.tail);
    strike(3450, 159, 'true');
    assert(session.boss.broken.tail);
    assert.deepEqual(
      session.partDebris.map((piece) => piece.kind),
      ['tail'],
    );
    advance(100);
    assert(session.partDebris[0].landed);
    assert.equal(session.rig.tail.length, 4);
    setMove('tail', 2.2);
    session.boss.t = 1.34;
    session.player.x = session.boss.x - face * 273;
    session.player.inv = 0;
    advance(8);
    assert.equal(session.player.hp, 160);
    start();
    pos(65, face);
    press('w');
    advance(21);
    press('primary');
    advance(7);
    assert(session.stats.wings > 0);
    session.player.y = -134;
    const wingZones = zones().filter((zone) => zone.key === 'wings').length;
    for (let i = 0; i < 20; i++) strike(195, 144, 'plunge');
    assert(session.boss.broken.wings);
    assert.deepEqual(
      session.partDebris.map((piece) => piece.kind),
      ['wing'],
    );
    assert.equal(session.rig.wings.length, 1);
    assert.equal(zones().filter((zone) => zone.key === 'wings').length, wingZones / 2);
    advance(110);
    assert(session.partDebris[0].landed);
    start();
    assert.equal(session.partDebris.length, 0);
    assert.equal(session.rig.wings.length, 2);
    pos(300, face);
    attack('dive');
    advance(Math.ceil(0.48 * session.boss.d * 60));
    assert(session.boss.y < -125);
    use('e');
    advance(25);
    assert.equal(session.boss.move, 'down');
    assert.equal(session.boss.y, 0);
    assert.equal(session.player.pods, 1);
    session.weapon = 1;
    session.ls = true;
    start();
    pos(330, face);
    attack('bite');
    session.boss.t = 0.52 * session.boss.d;
    press('secondary');
    advance(6);
    assert.equal(session.player.hp, 160);
    assert.equal(session.player.spirit, 1);
    assert(session.player.inv > 0);
    assert(session.boss.hp < session.boss.max);
    start();
    pos(326, face);
    press('primary');
    advance(64);
    assert(session.player.spirit >= 1);
    session.weapon = 0;
    session.ls = false;
    start();
    pos(300, face);
    press('primary');
    advance(23);
    assert.equal(session.player.level, 1);
    press('secondary');
    advance(4);
    hurt(24, session.boss.x);
    assert(session.player.hp >= 155);
    advance(21);
    assert(session.player.level >= 2);
    use('q');
    advance(42);
    assert.equal(session.player.hp, 160);
    assert.equal(session.player.potions, 2);
    start();
    pos(300, face);
    press(' ');
    advance(1);
    hurt(30, session.boss.x);
    assert.equal(session.player.hp, 160);
    assert(session.player.st < 100);
  }
  {
    start();
    advance(60 * 85);
    assert.equal(session.mode, 'result');
    assert.equal(session.player.hp, 0);
    for (let sword of [false, true]) {
      session.weapon = +sword;
      session.ls = sword;
      start();
      let roared = false,
        dived = false;
      for (let i = 0; i < 120 * 60 && session.mode !== 'result'; i++) {
        if (session.mode === 'play' && feedback.hitstop <= 0) {
          let d = (session.boss.x - session.player.x) * session.boss.f;
          let dir = d > 362 ? session.boss.f : d < 184 ? -session.boss.f : 0;
          controls.keys.a = dir < 0;
          controls.keys.d = dir > 0;
          if (session.player.hp < 94) use('q');
          if (session.player.action === 'rest' && Math.abs(d) < 440) press('primary');
          if (session.player.charge >= 1.2) controls.keys.primary = false;
          if (session.boss.rage) roared = true;
          if (session.boss.move === 'dive') dived = true;
        }
        tick(1 / 60);
        assert(
          Number.isFinite(viewport.cam.base + session.boss.x + session.player.x + session.player.y),
        );
        assert.equal(
          Object.values(session.stats).reduce((a, b) => a + b),
          session.boss.max - session.boss.hp,
        );
      }
    }
  }
  session.weapon = 0;
  session.ls = false;
  start();
  pos(326);
  damage(zones()[0], 7350, 'true');
  advance(220);
  assert(session.boss.rage);
  damage(zones()[0], 18800, 'true');
  advance(160);
  assert.equal(session.mode, 'result');
  assert.equal(session.boss.hp, 0);
  start();
  assert.equal(session.player.hp, 160);
  assert(!session.partDebris.length && !session.boss.broken.head);
  assert.equal(session.stats.head, 0);
});
