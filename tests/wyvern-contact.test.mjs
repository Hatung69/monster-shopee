import { stack } from './support/surface.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { session, feedback, viewport } from '../src/game/state.js';
import { resetHunt } from '../src/game/hunt.js';
import { arrowHits } from '../src/combat/bow.js';
import { wyvern } from '../src/wyvern/anatomy.js';
import { phases, pickAttack, planCombo, attackDuration } from '../src/wyvern/patterns.ts';
import { charge } from '../src/wyvern/skills/charge.js';
import { dive, diveRange } from '../src/wyvern/skills/dive.js';
import { damage } from '../src/combat/damage.js';
import { zones } from '../src/combat/zones.js';
import { jawContact, sweepContact, breathContact, rushContact } from '../src/wyvern/contact.js';
import { attack, chooseMove, setMove } from '../src/wyvern/brain.js';
import { roll } from '../src/hunter/actions.js';
import { tick } from '../src/game/simulation.js';
import { warnings } from '../src/effects/warnings.js';
import { drawEffects } from '../src/effects/draw.js';
import { monster } from '../src/wyvern/draw.js';

function pose(move, u, f) {
  const b = session.boss;
  Object.assign(b, { move, t: u, d: 1, f });
  return (session.rig = wyvern.skeleton(b, 0.25));
}

test('Nose horn catches arrows until broken and hind leg targets follow the gait', () => {
  for (const f of [-1, 1]) {
    resetHunt();
    const b = session.boss;
    const r = pose('wait', 0.5, f);
    const tip = r.nose.tip;
    const shot = () => arrowHits(b.x + f * (tip.x - 38), tip.y, f, 0, 45)[0];
    assert.equal(shot()?.key, 'head');
    b.broken.head = true;
    assert.equal(shot(), undefined);
    b.gaitWeight = 1;
    for (const phase of [0, 0.18, 0.62]) {
      b.stride = phase;
      const rig = pose('walk', 0.5, f);
      for (const leg of [rig.legs.nearHind, rig.legs.farHind]) {
        assert(
          wyvern
            .zones()
            .some((z) => z.key === 'body' && z.x === b.x + f * leg.knee.x && z.y === leg.knee.y),
        );
      }
    }
  }
});

test('Bite follows jaws, sweep crosses from back to front, breath narrows at its tip', () => {
  for (const f of [-1, 1]) {
    resetHunt();
    const b = session.boss;
    const at = (x, y = 0) => ({ x: b.x + x * f, y });
    const jaws = pose('bite', 0.61, f);
    assert(jawContact(b, jaws, at(jaws.jaws.upper.x)));
    assert(!jawContact(b, jaws, at(-129)));
    assert(!jawContact(b, jaws, at(jaws.jaws.upper.x, -250)));
    const rear = pose('tail', 0.57, f);
    assert(sweepContact(b, rear, at(300)));
    assert(!sweepContact(b, rear, at(-300)));
    const front = pose('tail', 0.69, f);
    assert(!sweepContact(b, front, at(300)));
    assert(sweepContact(b, front, at(-300)));
    b.broken.tail = true;
    assert(!sweepContact(b, pose('tail', 0.69, f), at(-300), front));
    const flame = { x: b.x, y: -97, f, len: 800 };
    assert(breathContact(flame, at(400, -65)));
    assert(!breathContact(flame, at(800, -65)));
    assert(!breathContact(flame, at(-80)));
  }
});

test('Charge only strikes during the dash and never a second time during braking', () => {
  for (const f of [-1, 1]) {
    for (const u of [phases.charge.dash - 0.01, 0.55, phases.charge.end + 0.01]) {
      resetHunt();
      const { boss: b, player: p } = session;
      const rig = pose('charge', u, f);
      Object.assign(p, { x: b.x - 190 * f, inv: 0 });
      assert(rushContact(b, rig, p));
      const hp = p.hp;
      charge.impact(b, p, u, u - 0.005, 1 / 60);
      assert.equal(hp - p.hp, u === 0.55 ? 30 : 0);
      p.inv = 0;
      charge.impact(b, p, u, u - 0.005, 1 / 60);
      assert.equal(hp - p.hp, u === 0.55 ? 30 : 0);
    }
  }
});

test('Both quality settings render every attack and turn without advancing combat or leaking canvas state', () => {
  for (const low of [true, false]) {
    viewport.lowFX = low;
    for (const move of ['bite', 'tail', 'charge', 'stomp', 'dive', 'fire', 'fireRain', 'roar', 'turn']) {
      resetHunt();
      const b = session.boss;
      b.f = low ? -1 : 1;
      b.rage = true;
      if (move === 'roar' || move === 'turn') setMove(move, 1.38);
      else attack(move);
      for (const phase of [0.21, 0.49, 0.57, 0.63, 0.79, 0.93]) {
        for (let i = 0; b.t / b.d < phase && i < 200; i++) tick(1 / 60);
        assert.equal(b.move, move);
        const depth = stack,
          state = () => JSON.stringify([session.time, session.player.hp, b, session.rig, feedback.fx]);
        const before = state();
        warnings(true);
        monster(session.rig, b);
        warnings(false);
        drawEffects();
        assert.equal(stack, depth);
        assert.equal(state(), before);
      }
    }
  }
});

test('Danger radar, roll-habit decay, aggressive ramp, weakened broken parts and Last Stand barrage work', () => {
  resetHunt();
  const { boss: b, player: p } = session;
  for (const move of ['bite', 'tail', 'dive', 'fire', 'fireRain', 'charge', 'stomp', 'roar']) {
    b.move = move;
    assert(wyvern.danger(b), move);
  }
  b.move = 'wait';
  assert(!wyvern.danger(b));

  // Roll habit builds on repeated same-direction rolls and decays naturally over time.
  for (let i = 0; i < 3; i++) {
    p.st = 100;
    roll(1);
  }
  assert.equal(b.rollHabit, 3);
  setMove('wait', 20);
  for (let i = 0; i < 60 * 12; i++) tick(1 / 60);
  assert.equal(b.rollHabit, 0);

  // Aggressive (<75%) speeds up attacks and broken parts weaken rather than delete moves.
  const baseDur = attackDuration('bite', false, false, false);
  const aggrDur = attackDuration('bite', false, false, false, undefined, true);
  assert(aggrDur < baseDur);

  const brokenClose = Array.from({ length: 120 }, (_, i) =>
    pickAttack(
      {
        distance: 140,
        brokenTail: true,
        brokenWings: true,
        grounded: false,
        healing: false,
        aggressive: true,
        finalRush: false,
        recent: [],
      },
      i / 120,
    ),
  );
  assert(brokenClose.includes('tail'));
  assert(brokenClose.includes('dive'));

  resetHunt();
  const b2 = session.boss,
    p2 = session.player;
  b2.broken.wings = true;
  assert.equal(diveRange(b2), 195);
  attack('dive');
  assert.equal(b2.wingCD, 16);
  p2.x = b2.x;
  p2.inv = 0;
  const hpBefore = p2.hp;
  dive.impact(b2, p2, phases.dive.impact, phases.dive.impact - 0.01, 1 / 60);
  assert.equal(hpBefore - p2.hp, 28);
  assert.equal(b2.chain, 2);

  // Last Stand (<20% HP) does not trigger at 22% HP and queues Cinder Nova right after roaring at 18% HP.
  resetHunt();
  const b3 = session.boss,
    p3 = session.player;
  b3.hp = Math.floor(b3.max * 0.22);
  p3.x = b3.x - 420;
  chooseMove();
  assert(!b3.finalRush);
  b3.hp = Math.floor(b3.max * 0.18);
  chooseMove();
  assert.equal(b3.move, 'roar');
  assert(b3.finalRush && b3.novaQueued);
  for (let i = 0; i < 180 && b3.move === 'roar'; i++) tick(1 / 60);
  assert.equal(b3.move, 'cinderNova');
  assert(!b3.novaQueued);

  // Rage accelerates skills substantially beyond base speed.
  const normalFire = attackDuration('fire', false, false, false);
  const rageFire = attackDuration('fire', true, false, false);
  assert(rageFire < normalFire * 0.85);
});

test('Signature skills (Wing Blast, Infernal Tail, Magma Eruption, Cinder Nova) and tactical combos work', () => {
  // Higher energy pool + tactical combo planner respects broken wings and tail.
  resetHunt();
  assert(session.boss.energy >= 240);
  for (let i = 0; i < 40; i++) {
    const brokenSeq = planCombo(
      {
        distance: 260,
        brokenTail: true,
        brokenWings: true,
        grounded: false,
        healing: false,
        rage: true,
        finalRush: false,
        recent: [],
      },
      i / 40,
    );
    assert(brokenSeq.length >= 2);
    assert(!brokenSeq.includes('wingBlast'));
    assert(!brokenSeq.includes('infernalTail'));
  }

  // 1. Wing Blast knocks Hunter back strongly and is disabled when wings are broken.
  resetHunt();
  const { boss: bw, player: pw } = session;
  bw.f = 1;
  pw.x = bw.x - 320;
  pw.inv = 0;
  attack('wingBlast');
  for (let i = 0; i < 120 && bw.move === 'wingBlast' && !bw.land; i++) tick(1 / 60);
  assert(bw.land);
  assert(pw.hp < 160);
  assert(pw.vx < -800);
  for (let i = 0; i < 100; i++)
    assert.notEqual(
      pickAttack(
        {
          distance: 260,
          brokenTail: false,
          brokenWings: true,
          grounded: false,
          healing: false,
          finalRush: false,
          recent: [],
        },
        i / 100,
      ),
      'wingBlast',
    );

  // 2. Infernal Tail spawns lingering flame zones that burn standing Hunters and is disabled when tail is cut.
  resetHunt();
  const { boss: bt, player: pt } = session;
  bt.rage = true;
  pt.x = bt.x - 620;
  attack('infernalTail');
  for (let i = 0; i < 160 && bt.flameZones.length === 0; i++) tick(1 / 60);
  assert(bt.flameZones.length >= 3);
  pt.x = bt.flameZones[0].x;
  pt.inv = 0;
  const hpBeforeBurn = pt.hp;
  for (let i = 0; i < 45; i++) tick(1 / 60);
  assert(pt.hp < hpBeforeBurn && pt.burn > 0);
  for (let i = 0; i < 100; i++)
    assert.notEqual(
      pickAttack(
        {
          distance: 240,
          brokenTail: true,
          brokenWings: false,
          grounded: false,
          healing: false,
          finalRush: false,
          recent: [],
        },
        i / 100,
      ),
      'infernalTail',
    );

  // 3. Magma Eruption spawns symmetrical vents that erupt sequentially and damage Hunters in range.
  resetHunt();
  const { boss: bm, player: pm } = session;
  bm.rage = true;
  pm.x = bm.x - 900;
  attack('magmaEruption');
  for (let i = 0; i < 120 && bm.magmaVents.length === 0; i++) tick(1 / 60);
  assert(bm.magmaVents.length >= 4);
  const firstVent = bm.magmaVents[0];
  pm.x = firstVent.x;
  pm.inv = 0;
  const hpBeforeLava = pm.hp;
  for (let i = 0; i < 80 && !firstVent.erupted; i++) tick(1 / 60);
  assert(firstVent.erupted);
  assert(pm.hp < hpBeforeLava);

  // 4a. Cinder Nova detonates for massive damage and leaves Boss in prolonged Exhausted pant.
  resetHunt();
  const { boss: bn, player: pn } = session;
  bn.rage = true;
  pn.x = bn.x - 320;
  pn.inv = 0;
  attack('cinderNova');
  for (let i = 0; i < 320 && bn.move === 'cinderNova'; i++) tick(1 / 60);
  assert(pn.hp <= 160 - 58);
  assert.equal(bn.move, 'pant');
  assert(bn.d >= 4 && bn.tired >= 5);

  // 4b. Breaking the heat core during Cinder Nova charge interrupts it, topples boss, and conserves HP.
  resetHunt();
  const { boss: bi, player: pi } = session;
  bi.rage = true;
  attack('cinderNova');
  session.rig = wyvern.skeleton(bi, session.time);
  const bodyZone = zones().find((z) => z.key === 'body');
  damage(bodyZone, 1800, 'true');
  assert.equal(bi.move, 'down');
  assert.equal(bi.downCause, 'nova');
  assert.equal(
    Object.values(session.stats).reduce((a, b) => a + b),
    bi.max - bi.hp,
  );
  assert(pi.hp === 160);
});

test('Element-matched telegraphs and charge braking skid render cleanly across quality modes and directions', () => {
  const cases = [
    { move: 'tail', rage: true, brokenTail: false, phases: [0.25, 0.56, 0.7] },
    { move: 'tail', rage: false, brokenTail: true, phases: [0.25, 0.62] },
    { move: 'stomp', rage: false, brokenTail: false, phases: [0.3, 0.52, 0.66] },
    { move: 'bite', rage: true, brokenTail: false, phases: [0.25, 0.48, 0.62] },
    { move: 'fire', rage: true, brokenTail: false, phases: [0.22, 0.35, 0.6] },
    { move: 'charge', rage: true, brokenTail: false, phases: [0.2, 0.55, 0.82, 0.91] },
  ];
  for (const low of [false, true]) {
    viewport.lowFX = low;
    for (const f of [-1, 1]) {
      for (const spec of cases) {
        resetHunt();
        const b = session.boss;
        b.f = f;
        b.rage = spec.rage;
        b.broken.tail = spec.brokenTail;
        attack(spec.move);
        for (const u of spec.phases) {
          b.t = u * b.d;
          session.rig = wyvern.skeleton(b, session.time);
          const depth = stack;
          const before = JSON.stringify([b, session.rig, feedback.fx]);
          warnings(true);
          monster(session.rig, b);
          warnings(false);
          drawEffects();
          assert.equal(stack, depth);
          assert.equal(JSON.stringify([b, session.rig, feedback.fx]), before);
        }
      }
    }
  }
});
