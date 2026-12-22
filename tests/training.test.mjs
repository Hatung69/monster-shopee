import { prepareGame } from './support/setup.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTraining, clearEncounter } from '../src/game/encounter.js';
import { activeEncounter, controls, feedback, session } from '../src/game/state.js';
import { solo } from '../src/game/solo.ts';
import { canLeaveTraining, toggleTraining } from '../src/game/training.js';
import { tick } from '../src/game/simulation.js';
import { press, release, chooseWheelSlot } from '../src/input/commands.js';
import { drill, returnGate } from '../src/content/training.ts';
import { MAX_HP } from '../src/content/balance.ts';
import { arrowHits } from '../src/combat/bow.js';
import { pierceCuts } from '../src/combat/ranged.js';
import { ARMS, bow } from '../src/content/weapons.ts';
import { damage, hurt } from '../src/combat/damage.js';
import { zones } from '../src/combat/zones.js';
import { scar, updateEffects, weaponScar } from '../src/effects/feedback.js';
import { battle } from '../src/scenes/battle.js';
import { resize, cameraStep } from '../src/core/viewport.js';
import { $ } from '../src/core/canvas.js';

prepareGame();
resize();
function step(seconds) {
  for (let i = 0; i < Math.round(60 * seconds); i++) tick(1 / 60);
}

test('Practice has no quest result, supports every weapon and preserves equipment', () => {
  const profile = structuredClone(solo.profile);
  for (const [index, weapon] of ARMS.entries()) {
    for (const facing of [1, -1]) {
      startTraining();
      assert.equal(solo.active, null);
      assert.equal(activeEncounter().arena, 'training');
      chooseWheelSlot('x', index);
      step(0.6);
      const p = session.player;
      assert.equal(p.weapon, index);
      p.x = session.boss.x - facing * 110;
      p.f = facing;
      press('primary');
      step(0.55);
      release('primary');
      step(1.2);
      assert(session.stats.body + session.stats.head > 0, weapon.name + ' facing ' + facing);
      assert.equal(session.boss.hp, session.boss.max);
      assert(feedback.scars.every((mark) => mark.lifetime === 1.5));
      assert.equal(p.hp, MAX_HP);
      cameraStep(0.1);
      battle();
      clearEncounter();
      assert(!session.training);
      assert.deepEqual(solo.profile, profile);
    }
  }
});

test('Stationary dummy never attacks, pause freezes attacks, toggling clears pending fireballs', () => {
  startTraining();
  const p = session.player;
  step(8);
  assert.equal(p.hp, MAX_HP);
  toggleTraining('fire');
  step(drill.launch + 0.08);
  assert(session.training.fireball);
  session.paused = true;
  const time = session.training.clock;
  step(3);
  battle();
  assert.equal(session.training.clock, time);
  session.paused = false;
  toggleTraining('fire');
  assert.equal(session.training.fireball, null);
  step(4);
  assert.equal(p.hp, MAX_HP);
  toggleTraining('fire');
  toggleTraining('club');
  step(1.7);
  assert.equal(p.hp, MAX_HP - drill.fireDamage);
  p.x = session.boss.x - drill.clubImpact;
  step(1.5);
  assert.equal(p.hp, MAX_HP - drill.fireDamage - drill.clubDamage);
  clearEncounter();
});

test('Club only hits inside the warning, stays forward and never launches fire', () => {
  for (const offset of [
    -drill.clubRadius - 1,
    -drill.clubRadius,
    0,
    drill.clubRadius,
    drill.clubRadius + 1,
    500,
  ]) {
    startTraining();
    toggleTraining('club');
    const center = session.boss.x - drill.clubImpact;
    session.player.x = center + offset;
    step(drill.slam + 0.05);
    assert.equal(session.training.fireball, null);
    assert.equal(session.training.impacts[0].x, center);
    assert(feedback.shake <= 15 * drill.clubCameraScale);
    assert.equal(
      session.player.hp,
      MAX_HP - (Math.abs(offset) <= drill.clubRadius ? drill.clubDamage : 0),
    );
    battle();
    damage(zones()[0], 999999, 'slash');
    assert.equal(session.mode, 'play');
    clearEncounter();
    assert.equal(controls.wheelHeld, '');
  }
});

test('Independent switches repeat one move or alternate both, then stop and fade', () => {
  startTraining();
  const d = session.training;
  session.player.x = session.boss.x + 350;
  toggleTraining('fire');
  step(drill.cycle + 0.1);
  assert.equal(d.move, 'fire');
  assert.equal(d.impacts[0].kind, 'fire');
  battle();
  toggleTraining('club');
  step(drill.cycle + 0.1);
  assert.equal(d.move, 'club');
  // Include the brief simulation freeze at club impact.
  step(drill.cycle + 0.2);
  assert.equal(d.move, 'fire');
  toggleTraining('fire');
  step(drill.cycle + 0.1);
  assert.equal(d.move, 'club');
  toggleTraining('club');
  step(2);
  assert.equal(d.move, null);
  assert.equal(d.impacts.length, 0);
  clearEncounter();
});

test('Timbermaw always fires toward the gate and tail contacts follow its pose', () => {
  for (const side of [-1, 1]) {
    startTraining();
    const b = session.boss,
      p = session.player;
    p.x = b.x + side * 400;
    toggleTraining('fire');
    step(drill.launch + 0.03);
    const ball = session.training.fireball;
    const mouth = session.rig.mouth;
    assert.equal(Math.sign(ball.vx), -1);
    assert(ball.vy > 0);
    assert(Math.hypot(ball.x - mouth.x, ball.y - mouth.y) < 26);
    const tip = session.rig.tail.at(-1);
    assert.equal(Math.sign(tip.x), 1);
    assert(tip.r > session.rig.tail.at(-2).r);
    assert(zones().some((z) => z.x === b.x + tip.x && z.y === tip.y));
    step(1.4);
    assert.equal(p.hp, MAX_HP - (side < 0 ? drill.fireDamage : 0));
    assert.equal(session.training.fireball, null);
    clearEncounter();
  }
});

test('Dragon Piercer can cut through the torso and along the thick tail from either side', () => {
  startTraining();
  for (const dx of [-1, 1]) {
    const spans = arrowHits(session.boss.x - dx * 450, -92, dx, 0, 1000, { kind: 'pierce' });
    const { cuts } = pierceCuts(spans, 1000, 0, bow.piercer.spacing);
    assert(cuts.length >= 9, String(cuts.length));
  }
  clearEncounter();
});

test('Dual Blades counter rides Timbermaw for twelve cuts', () => {
  startTraining();
  chooseWheelSlot('x', 2);
  step(0.6);
  const p = session.player;
  p.x = session.boss.x - 150;
  press('secondary');
  tick(1 / 60);
  release('secondary');
  hurt(30, session.boss.x);
  assert.equal(p.action, 'spine');
  let cuts = 0;
  for (let i = 0; i < 240 && p.action === 'spine'; i++) {
    tick(1 / 60);
    cuts = Math.max(cuts, p.hits || 0);
  }
  assert.equal(cuts, 12);
  clearEncounter();
});

test('Practice lets the hunter repeat Weapon Art after recovery and clears each transient impact', () => {
  startTraining();
  const p = session.player;
  for (let i = 0; i < 2; i++) {
    press('r');
    tick(1 / 60);
    release('r');
    assert.equal(p.action, 'judgment');
    assert.equal(p.artCD, 0);
    let sawMark = false;
    for (let frame = 0; frame < 168; frame++) {
      tick(1 / 60);
      if (feedback.scars.length) sawMark = true;
    }
    assert(sawMark);
    assert.equal(feedback.scars.length, 0);
  }
  clearEncounter();
});

test('Weapon marks expire independently after 1.5 simulation seconds and leave monster marks intact', () => {
  startTraining();
  scar(100, 95, false);
  scar(200, 100, true);
  weaponScar(300, 115);
  updateEffects(1);
  weaponScar(400, 90);
  session.paused = true;
  step(2);
  battle();
  assert.equal(feedback.scars[2].t, 1);
  session.paused = false;
  updateEffects(0.5);
  assert.deepEqual(
    feedback.scars.map((m) => m.x),
    [100, 200, 400],
  );
  updateEffects(1);
  assert.deepEqual(
    feedback.scars.map((m) => m.x),
    [100, 200],
  );
  clearEncounter();
});

test('Leave is available only at the Village gate during active practice', () => {
  startTraining();
  assert.equal(canLeaveTraining(), false);
  session.player.x = returnGate.limit;
  assert.equal(canLeaveTraining(), true);
  controls.wheelHeld = 'x';
  assert.equal(canLeaveTraining(), false);
  controls.wheelHeld = '';
  session.player.x++;
  assert.equal(canLeaveTraining(), false);
  clearEncounter();
  assert.equal(canLeaveTraining(), false);
});

test('Practice allows walking far behind Timbermaw and resets damage counter after 4s idle', () => {
  startTraining();
  const p = session.player;
  assert(activeEncounter().right >= 2100);
  p.x = 1950;
  press('d');
  step(1);
  release('d');
  assert(p.x > 2000);
  cameraStep(0.5);
  battle();

  damage(zones()[0], 250, 'slash');
  const dealt = session.stats.body + session.stats.head;
  assert(dealt > 0);
  assert.equal(session.training.damageTotal, dealt);
  assert(session.training.damageFlash > 0);
  battle();
  assert.equal($('practiceDamage').textContent, dealt.toLocaleString('en-US'));
  assert.equal($('practiceStats').getAttribute('data-blink'), 'true');

  step(3.5);
  assert.equal(session.training.damageTotal, dealt);
  step(0.8);
  assert.equal(session.training.damageTotal, 0);
  battle();
  assert.equal($('practiceDamage').textContent, '0');
  assert.equal($('practiceStats').getAttribute('data-blink'), 'false');
  clearEncounter();
});
