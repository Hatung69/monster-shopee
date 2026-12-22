import { prepareGame, listeners, stack, count } from './support/setup.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { bow } from '../src/content/weapons.ts';
import { encounter } from '../src/content/balance.ts';
import { modifyHit } from '../src/combat/status.js';
import { controls, feedback, session, viewport } from '../src/game/state.js';
import { start } from '../src/game/encounter.js';
import { createPartyMatch } from '../src/game/party-match.js';
import { tickBrowser } from '../src/game/browser-step.js';
import { tick } from '../src/game/simulation.js';
import { battleTransform, resize } from '../src/core/viewport.js';
import { canvas } from '../src/core/canvas.js';
import { aimAt } from '../src/input/buffer.js';
import { press, release } from '../src/input/commands.js';
import { setMove } from '../src/wyvern/brain.js';
import { weaponGrip } from '../src/hunter/motion.js';
import { aimRay, pierceCuts, rayEntry } from '../src/combat/ranged.js';
import {
  drawBolt,
  drawBowEffect,
  drawBowCharge,
  drawBowIntake,
  intakeSample,
} from '../src/effects/arrows.js';
import { monster } from '../src/wyvern/draw.js';
import { arrowHits, projectiles, shoot } from '../src/combat/bow.js';
import { zones } from '../src/combat/zones.js';
import { drawBowAim } from '../src/effects/bow.js';
import { message } from '../server/protocol.js';
import { snapshotForHunter } from '../server/snapshot.js';

prepareGame();
resize();

function reset() {
  session.weapon = 4;
  start();
  setMove('wait', 20);
  tickBrowser(1 / 60);
  return session.player;
}
function frames(n) {
  for (let i = 0; i < n; i++) tick(1 / 60);
}
function close(a, b) {
  assert(Math.abs(a - b) < 1e-6, a + ' != ' + b);
}

test('A stationary pointer tracks camera zoom and shake, wheels and focus suspend aiming', () => {
  const p = reset();
  listeners.mousemove({ clientX: 305, clientY: 109 });
  listeners.mousedown({ button: 0, clientX: 305, clientY: 109, preventDefault() {} });
  for (const lowFX of [true, false]) {
    viewport.lowFX = lowFX;
    viewport.cam.x += 122;
    viewport.cam.z += 0.17;
    feedback.shake = 10;
    feedback.punch = 0.04;
    tickBrowser(1 / 60);
    const { sx, sy, z } = battleTransform();
    const mark = controls.keys.aimPoint;
    close(((mark.x * z + sx) * 450) / viewport.W, 305);
    close(((mark.y * z + sy) * 450) / viewport.H, 109);
    const before = stack;
    drawBowAim(p, z);
    drawBowAim(p, z);
    assert.equal(stack, before);
    assert.equal(canvas.style.cursor, 'none');
  }
  const prior = controls.keys.aimPoint;
  press('tab');
  listeners.mousemove({ clientX: 50, clientY: 50 });
  tickBrowser(1 / 60);
  assert.deepEqual(controls.keys.aimPoint, prior);
  assert.equal(canvas.style.cursor, '');
  release('tab');
  listeners.blur();
  tickBrowser(1 / 60);
  assert.equal(controls.keys.aimPoint, undefined);
  assert.equal(p.action, 'rest');
  assert.equal(session.bolts.length, 0);
});

test('Bow holds maximum charge, strafes backwards, jumps and fires toward the mouseup point', () => {
  for (const dir of [-1, 1]) {
    const p = reset();
    session.boss.x = 1650;
    const startX = p.x;
    aimAt(startX + 500 * dir, -380);
    press(dir === 1 ? 'a' : 'd');
    press('primary');
    frames(128);
    assert.equal(p.level, 3);
    assert.equal(p.action, 'draw');
    assert.equal(p.f, dir);
    assert((p.x - startX) * dir < 0);
    assert.equal(session.bolts.length, 0);
    const pose = p.motion.pose;
    const grip = weaponGrip(pose);
    close(pose.gun, p.aimAngle);
    close(grip.x * Math.sin(pose.gun), (grip.y + bow.originHeight) * Math.cos(pose.gun));
    release(dir === 1 ? 'a' : 'd');
    press('w');
    frames(11);
    assert(p.y < 0 && p.level === 3);
    const target = { x: p.x - dir * 72, y: -650 };
    aimAt(target.x, target.y);
    const ray = aimRay(p, target, bow.originHeight);
    feedback.hitstop = 0.04;
    release('primary');
    aimAt(p.x + dir * 100, -40);
    frames(4);
    const [v] = session.bolts;
    assert.equal(v.lv, 3);
    close(v.dir, ray.angle);
    assert.equal(p.f, -dir);
    frames(80);
    assert.equal(session.boss.hp, session.boss.max);
  }
});

test('Spread and Dragon Piercer track the cursor through windup and lock on release', () => {
  for (const key of ['secondary', 'r']) {
    const p = reset();
    aimAt(p.x + 200, -200);
    press(key);
    frames(6);
    aimAt(p.x - 500, -401);
    const ray = aimRay(p, controls.keys.aimPoint, bow.originHeight);
    for (let i = 0; i < 50 && !session.bolts.length; i++) frames(1);
    assert.equal(session.bolts.length, key === 'r' ? 1 : 5);
    const center = Math.floor(session.bolts.length / 2);
    session.bolts.forEach((v, i) => close(v.dir, ray.angle + (i - center) * bow.spreadStep));
    aimAt(p.x + 400, 0);
    frames(2);
    assert.equal(p.f, -1);
    close(p.aimAngle, ray.pitch);
  }
});

test('Arrow preview and swept collision agree on the nearest wing, even across a long step', () => {
  const p = reset();
  // The nasal horn now occludes the low ray to the elbow.
  const target = zones().find((z) => z.key === 'wings' && z.y < -360);
  aimAt(target.x, target.y);
  const { x, y, angle } = aimRay(p, target, bow.originHeight);
  const [hit] = arrowHits(x, y, Math.cos(angle), Math.sin(angle), bow.lifetime * bow.speed);
  assert.equal(hit.key, 'wings');
  shoot(p, 'shot', 2);
  projectiles(1);
  assert(session.stats.wings > 0);
  assert.equal(session.bolts.length, 0);
  const origin = { x: 0, y: 0 };
  assert.equal(rayEntry(0, 0, 1, 0, origin, 1), 0);
  assert.equal(rayEntry(5, 0, 1, 0, origin, 1), Infinity);
  assert.equal(rayEntry(-10, -1, 1, 0, origin, 1), 10);
  assert(Number.isFinite(aimRay(p, { x: p.x, y: p.y - bow.originHeight }, bow.originHeight).angle));
});

test('Three distinct Bow stances release one progressively larger, stronger arrow', () => {
  const poses = [];
  let power = 0;
  for (const [level, duration] of [
    [1, 12],
    [2, 32],
    [3, 75],
  ]) {
    const p = reset();
    aimAt(p.x - 520, -275);
    press('primary');
    frames(duration);
    const pose = p.motion.pose;
    poses.push(pose);
    assert.equal(p.level, level);
    assert(bow.arrowScale[level] > bow.arrowScale[level - 1]);
    const before = stack;
    drawBowCharge('draw', level, pose.draw);
    drawBowIntake(p, pose, weaponGrip(pose));
    release('primary');
    frames(1);
    assert.equal(session.bolts.length, 1);
    const [shot] = session.bolts;
    assert.equal(shot.lv, level);
    assert(shot.power > power);
    power = shot.power;
    drawBolt(shot);
    assert.equal(stack, before);
  }
  assert(poses[0].draw < poses[1].draw && poses[1].draw < poses[2].draw);
  assert(poses[1].lean < poses[0].lean - 0.2);
  assert(poses[2].waist > poses[1].waist + 9);
});

test('Spread releases five arrows with a short impact pause and one launch wave', () => {
  const p = reset();
  const head = zones()[0];
  aimAt(head.x, head.y);
  shoot(p, 'spread', 3);
  assert.equal(session.bolts.length, 5);
  assert.equal(feedback.fx.filter((f) => f.move === 'spread').length, 1);
  const before = stack;
  for (const lowFX of [false, true]) {
    viewport.lowFX = lowFX;
    for (const shot of session.bolts) {
      assert.equal(shot.lv, 3);
      drawBolt(shot);
    }
    drawBowEffect(
      feedback.fx.find((f) => f.move === 'spread'),
      0.32,
    );
  }
  assert.equal(stack, before);
  projectiles(1);
  assert(session.boss.hp < session.boss.max);
  assert(feedback.hitstop > 0 && feedback.hitstop < 0.023);
});

test('Paralysis builds more slowly, shares resistance across weapons and cannot chain during a knockdown', () => {
  const p = reset();
  const b = session.boss;
  const rules = encounter.paralysis;
  const hit = (kind) => modifyHit(p, b, { key: 'body', x: b.x, y: -100 }, 40, kind);
  assert.equal(b.shockThreshold, rules.threshold);
  for (let i = 0; i < 20; i++) hit('spread');
  assert.equal(b.para, 0);
  const previous = b.shock;
  frames(60);
  close(b.shock, previous - rules.decay);
  p.weapon = 5;
  for (let i = 0; i < 3; i++) {
    setMove('wait', 10);
    const threshold = rules.threshold + i * rules.increase;
    b.shock = threshold - rules.sword;
    hit('cut');
    assert.equal(b.move, 'down');
    assert.equal(b.para, rules.duration);
    assert.equal(b.shockThreshold, threshold + rules.increase);
    assert.equal(b.koThreshold, encounter.stunThreshold);
    hit('spread');
    hit('cut');
    assert.equal(b.shock, 0);
    const before = stack;
    for (const lowFX of [false, true]) {
      viewport.lowFX = lowFX;
      monster(session.rig, b);
    }
    assert.equal(stack, before);
    b.para = 0;
    hit('spread');
    assert.equal(b.shock, 0);
  }
  reset();
  assert.equal(session.boss.shockThreshold, rules.threshold);
  assert.equal(session.boss.shock, 0);
});

test('Every Dragon Piercer cut pauses solo play, including multiple cuts in a single step', () => {
  for (const dt of [1 / 144, 1 / 20]) {
    session.time = 0;
    const p = reset();
    aimAt(session.boss.x, -148);
    shoot(p, 'pierce', 3);
    const [bolt] = session.bolts;
    let events = 0;
    while (session.bolts.length) {
      feedback.hitstop = 0;
      const old = bolt.cuts;
      projectiles(dt);
      const added = bolt.cuts - old;
      if (!added) continue;
      assert(feedback.hitstop >= added * bow.piercer.stop);
      if (old) close(feedback.hitstop, added * bow.piercer.stop);
      const x = bolt.x;
      const clock = session.time;
      tick(1 / 144);
      assert.equal(bolt.x, x);
      assert.equal(session.time, clock);
      events += added;
    }
    assert(events >= 8);
  }
});

test('Piercer counts only distance inside the target, excluding gaps and overlapping hit zones', () => {
  const spans = [
    { distance: 20, exit: 70 },
    { distance: 50, exit: 96 },
    { distance: 200, exit: 275 },
  ];
  const long = pierceCuts(spans, 300, 0, 72);
  assert.deepEqual(
    long.cuts.map((c) => c.distance),
    [20, 92, 268],
  );
  assert.equal(long.remaining, 65);
  assert.equal(pierceCuts(spans, 50, 0, 72).cuts.length, 1);
  assert.equal(pierceCuts(spans, 15, 0, 72).cuts.length, 0);
});

test('Dragon Piercer cuts and damage are stable across step sizes, rendering never deals damage', () => {
  function fire(dt) {
    session.time = 0;
    const p = reset();
    aimAt(session.boss.x, -148);
    shoot(p, 'pierce', 3);
    const [bolt] = session.bolts;
    while (session.bolts.length) projectiles(dt);
    const cuts = feedback.fx.filter((f) => f.move === 'cut');
    assert(cuts.length >= 5);
    assert.equal(cuts.length, bolt.cuts);
    const hp = session.boss.hp;
    const before = stack;
    for (const lowFX of [false, true]) {
      viewport.lowFX = lowFX;
      drawBolt({ ...bolt, life: 0.75 });
      for (const cut of cuts) drawBowEffect(cut, 0.45);
    }
    assert.equal(stack, before);
    assert.equal(session.boss.hp, hp);
    assert.equal(
      Object.values(session.stats).reduce((a, b) => a + b, 0),
      session.boss.max - hp,
    );
    return { points: cuts.map((c) => [Math.round(c.x), Math.round(c.y)]), stats: session.stats };
  }
  const coarse = fire(1 / 30);
  assert.deepEqual(fire(1 / 144), coarse);
  assert.deepEqual(fire(1), coarse);
});

test('A co-op checkpoint preserves the dragon flight and distance to the next cut', () => {
  const roster = [
    { id: 0, weapon: 4 },
    { id: 1, weapon: 1 },
  ];
  const party = createPartyMatch(roster, 314);
  party.input(0, { kind: 'aim', x: party.snapshot().boss.x, y: -151 });
  party.input(0, { kind: 'down', key: 'r' });
  let found = false;
  for (let i = 0; i < 100; i++) {
    party.step();
    const view = party.snapshot();
    if (!view.effects.fx.some((f) => f.type === 'bow' && f.move === 'cut')) continue;
    assert(view.bolts[0].life > 0);
    const saved = JSON.parse(JSON.stringify(party.checkpoint()));
    const bolt = saved.world.bolts[0];
    assert(bolt.remaining > 0 && bolt.remaining <= bow.piercer.spacing);
    const restored = createPartyMatch(roster, 314, saved);
    for (let j = 0; j < 27; j++) {
      restored.step();
      party.step();
    }
    assert.deepEqual(restored.snapshot().stats, party.snapshot().stats);
    assert.deepEqual(restored.snapshot().bolts, party.snapshot().bolts);
    found = true;
    break;
  }
  assert(found);
});

test('Co-op validates aim and keeps each Bow direction independent across a checkpoint', () => {
  const roster = [
    { id: 0, weapon: 4 },
    { id: 1, weapon: 4 },
  ];
  const party = createPartyMatch(roster, 93);
  const command = { kind: 'aim', x: 10, y: -480 };
  assert(message.safeParse({ type: 'input', command }).success);
  assert(!message.safeParse({ type: 'input', command: { ...command, x: Infinity } }).success);
  party.input(0, command);
  party.input(1, { ...command, x: 1500 });
  for (const id of [0, 1]) party.input(id, { kind: 'down', key: 'primary' });
  party.step();
  const restored = createPartyMatch(roster, 93, JSON.parse(JSON.stringify(party.checkpoint())));
  const view = restored.snapshot(true);
  const packet = snapshotForHunter({ view }, 1);
  assert.equal(packet.view.hunters[0].input, undefined);
  assert(Number.isFinite(packet.view.hunters[0].aimAngle));
  assert.equal(view.hunters[0].f, -1);
  assert.equal(view.hunters[1].f, 1);
  for (const id of [0, 1]) restored.input(id, { kind: 'up', key: 'primary' });
  restored.step();
  const { bolts } = restored.snapshot();
  assert.equal(bolts.length, 2);
  assert(Math.cos(bolts[0].dir) < 0 && Math.cos(bolts[1].dir) > 0);
});

test('Enhanced Bow wind-dust, Spread ice blast, Dragon Piercer charge, snapping dragon and cuts render cleanly in both quality modes', () => {
  const quality = viewport.lowFX;
  const before = stack;
  try {
    for (const lowFX of [false, true]) {
      viewport.lowFX = lowFX;
      const p = reset();
      for (const action of ['draw', 'fan', 'pierce']) {
        p.action = action;
        p.level = 3;
        p.at = action === 'pierce' ? 0.4 : 0.95;
        p.duration = 1.2;
        tick(1 / 60);
        const pose = { ...p.motion.pose, draw: Math.max(0.85, p.motion.pose.draw) };
        p.action = action;
        p.level = 3;
        const beforeDraw = count;
        drawBowIntake(p, pose, weaponGrip(pose));
        assert(count > beforeDraw);
        drawBowCharge(action, 3, pose.draw);
        assert.equal(stack, before);
      }
      // Left and right intake streams must start symmetrically outside Hunter and pull inward toward Hunter.
      const leftStart = intakeSample(-1, 6, -73, 0, 200, -4, true, 0, 1.5, 0);
      const leftEnd = intakeSample(-1, 6, -73, 0, 200, -4, true, 0, 1.5, 1);
      const rightStart = intakeSample(1, 6, -73, 0, 200, -4, true, 0, 1.5, 0);
      const rightEnd = intakeSample(1, 6, -73, 0, 200, -4, true, 0, 1.5, 1);
      assert(leftStart[0] < leftEnd[0] && leftEnd[0] < 6);
      assert(rightStart[0] > rightEnd[0] && rightEnd[0] > 6);
      assert(Math.abs(leftStart[0] + rightStart[0] - 12) < 1e-6);
      assert(leftEnd[1] < leftStart[1] && rightEnd[1] < rightStart[1]);
      for (const [move, extra] of [
        ['shot', { level: 1 }],
        ['shot', { level: 3 }],
        ['spread', { level: 3 }],
        ['pierce', { level: 3 }],
        ['cut', { index: 0 }],
        ['cut', { index: 1 }],
        ['cut', { index: 2 }],
      ]) {
        for (const u of [0.15, 0.5, 0.85]) {
          drawBowEffect({ type: 'bow', move, x: 900, y: -120, angle: -0.18, ...extra }, u);
          assert.equal(stack, before);
        }
      }
      // Exercise the snapping Dragon Piercer jaws & claws across multiple chomp phases.
      for (const life of [0.95, 0.72, 0.45, 0.15]) {
        drawBolt({ x: 1050, y: -135, dir: -0.12, kind: 'pierce', lv: 3, life });
        drawBolt({ x: 950, y: -120, dir: 3.02, kind: 'pierce', lv: 3, life });
        assert.equal(stack, before);
      }
    }
  } finally {
    viewport.lowFX = quality;
  }
});
