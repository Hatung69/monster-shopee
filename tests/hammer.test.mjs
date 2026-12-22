import { stack } from './support/surface.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { golfClash, hurt } from '../src/combat/damage.js';
import { hitWeight } from '../src/combat/rules.ts';
import { modifyHit } from '../src/combat/status.js';
import { encounter } from '../src/content/balance.ts';
import { hammer } from '../src/content/weapons.ts';
import { drawEffects } from '../src/effects/draw.js';
import { drawHammerTerrain } from '../src/effects/hammer.js';
import { resetHunt } from '../src/game/hunt.js';
import { createPartyMatch } from '../src/game/party-match.js';
import { tick } from '../src/game/simulation.js';
import { createMatchState, feedback, session, viewport, withMatchState } from '../src/game/state.js';
import { hammerHead, sampleHunter, weaponGrip } from '../src/hunter/motion.js';
import { phases } from '../src/wyvern/patterns.ts';
import { press, release } from '../src/input/commands.js';
import { setMove } from '../src/wyvern/brain.js';
import { skeleton } from '../src/wyvern/skeleton.js';

function hunt(f, run) {
  withMatchState(createMatchState(), () => {
    session.weapon = 3;
    resetHunt();
    const { player: p, boss: b } = session;
    b.x = 1070;
    b.f = p.f = f;
    p.x = b.x - f * 344;
    setMove('wait', 30);
    session.rig = skeleton(b, session.time);
    run(p, b);
  });
}

const step = () => tick(1 / 60);
function until(ready) {
  for (let i = 0; i < 360 && !ready(); i++) step();
  assert(ready());
}
const impacts = () => feedback.fx.filter((v) => v.type === 'hammer');

test('Only a true stun raises the shared threshold, and downed hits cannot prime the next one', () => {
  hunt(1, (p, b) => {
    const hit = (power) => modifyHit(p, b, { key: 'head', x: b.x, y: -70 }, power, 'pound');
    setMove('down', 1);
    hit(2000);
    assert.equal(b.ko, 0);
    assert.equal(b.koThreshold, encounter.stunThreshold);
    for (let i = 0; i < 3; i++) {
      setMove('wait', 10);
      const threshold = encounter.stunThreshold + i * encounter.stunIncrease;
      hit(threshold - 1);
      assert.equal(b.move, 'wait');
      hit(1);
      assert.equal(b.move, 'down');
      assert.equal(b.koThreshold, threshold + encounter.stunIncrease);
      hit(2100);
      assert.equal(b.ko, 0);
    }
    resetHunt();
    assert.equal(session.boss.koThreshold, encounter.stunThreshold);
  });
});

test('Hammer winds back further and delivers three progressively heavier ground impacts', () => {
  for (const f of [-1, 1])
    hunt(f, (p, b) => {
      press('primary');
      const windups = [];
      let stop = 0;
      let arc = 0;
      let loss = 0;
      for (const n of [1, 2, 3]) {
        const beat = hammer.combo[n - 1];
        until(() => p.combo === n && p.at >= p.duration * (beat.hit - beat.drive - 0.03));
        windups.push(p.motion.pose.gun);
        assert.equal(p.motion.pose.glow, beat.color);
        const hp = b.hp;
        until(() => p.struck);
        const fx = impacts().at(-1);
        assert.equal(fx.dir, f);
        assert.equal(fx.move, 'slam');
        assert.equal(fx.y, 0);
        assert.equal(fx.level, n);
        const pose = p.motion.pose;
        const bottom = Math.max(
          ...hammer.bevel.map(
            ({ x, y }) =>
              hammerHead(pose).y + pose.size * (x * Math.sin(pose.gun) + y * Math.cos(pose.gun)),
          ),
        );
        assert(Math.abs(bottom) < 2, String(bottom));
        assert(p.motion.pose.hammerArc > arc);
        assert(feedback.hitstop > stop);
        assert(hp - b.hp > loss);
        arc = p.motion.pose.hammerArc;
        stop = feedback.hitstop;
        loss = hp - b.hp;
        assert.equal(p.hits, 1);
        const hit = b.hp;
        until(() => p.at > p.duration * 0.6);
        assert.equal(b.hp, hit);
      }
      assert(windups[1] < windups[0] - 0.5);
      assert(windups[2] < windups[1] - 0.5);
      release('primary');
      until(() => p.action === 'rest');
    });
});

test('Golf Swing holds Lv. 3 indefinitely and only counters during release', () => {
  for (const f of [-1, 1]) {
    const losses = [];
    for (const frames of [1, 40, 210, 210])
      hunt(f, (p, b) => {
        const counter = losses.length === 3;
        const level = Math.min(3, losses.length + 1);
        press('secondary');
        for (let i = 0; i < frames; i++) step();
        assert.equal(p.action, 'charge');
        assert.equal(p.level, level);
        assert.equal(p.motion.pose.glow, hammer.colors[level]);
        if (level === 3) {
          const q = p.motion.pose;
          const head = hammerHead(q);
          assert(head.x < -100);
          assert(head.y > weaponGrip(q).y + 10);
          assert.equal(q.hammerRoll, -1);
          const bottom = Math.max(
            ...hammer.bevel.map(
              ({ x, y }) => head.y + q.size * (x * Math.sin(q.gun) + q.hammerRoll * y * Math.cos(q.gun)),
            ),
          );
          assert(Math.abs(bottom) < 0.001);
        }
        assert.equal(b.hp, b.max);
        const start = p.hp;
        release('secondary');
        step();
        assert.equal(p.action, 'golf');
        assert.equal(p.level, level);
        if (counter) {
          until(() => p.at >= 0.1);
          setMove('stomp', 1);
          b.t = phases.stomp.impact - 0.005;
          assert(Math.abs(b.x - p.x) > phases.stomp.range);
          step();
          assert(p.pre);
          assert(feedback.notices.some((v) => v.text === 'HAMMER COUNTER'));
          const clashes = impacts().filter((v) => v.move === 'clash');
          assert.equal(clashes.length, 1);
          assert((clashes[0].x - p.x) * f > 0);
          assert.equal(feedback.hitstop, hammer.golf.clashStop);
          assert(feedback.hitstop > 0.12);
          const time = p.at;
          for (let i = 0; i < 6; i++) step();
          assert.equal(p.at, time);
          assert.equal(p.hp, start);
          assert.equal(b.hp, b.max);
        }
        until(() => p.struck);
        assert.equal(impacts().filter((v) => v.move === 'lift').length, 1);
        const baseStop = hitWeight(b.max - b.hp).stop;
        assert.equal(feedback.hitstop, baseStop * (counter ? hammer.golf.counterStopScale : 1));
        assert.equal(impacts().at(-1).counter, counter);
        until(() => p.at > 0.315);
        assert(p.motion.pose.hammerArc < -Math.PI);
        assert(p.y < -14 && p.y > -38);
        assert.equal(impacts().filter((v) => v.move === 'scoop').length, 1);
        const depth = stack;
        drawHammerTerrain();
        drawHammerTerrain();
        assert.equal(stack, depth);
        const hit = b.hp;
        losses.push(b.max - hit);
        if (counter) assert.equal(b.move, 'down');
        else if (level === 3) {
          assert.equal(b.move, 'wait');
          assert(b.ko > 600 && b.ko < 620);
        }
        if (level === 1) {
          assert(b.ko > hammer.golf.damage[0]);
          hurt(45, b.x, 'bite');
          assert.equal(p.action, 'hurt');
        }
        until(() => p.action === 'rest');
        assert.equal(p.y, 0);
        assert.equal(hit, b.hp);
      });
    assert(
      losses.every((loss, i) => loss > (losses[i - 1] ?? 0)),
      String(losses),
    );
    hunt(f, (p, b) => {
      press('secondary');
      until(() => p.level === 3);
      hurt(24, b.x, 'bite');
      assert.equal(p.action, 'hurt');
      assert.equal(b.hp, b.max);
    });
  }
});

test('Hammer Counter catches nearby attacks at the outer edge of the sweep only once', () => {
  for (const f of [-1, 1])
    hunt(f, (p, b) => {
      press('secondary');
      until(() => p.level === 3);
      release('secondary');
      until(() => p.action === 'golf' && p.at > 0.13);
      const head = hammerHead(sampleHunter(p, false, p.motion));
      const edge =
        (dx, dy) =>
        ({ x, y }) =>
          (x - p.x) * f >= head.x + dx && y >= p.y + head.y + dy;
      assert(!golfClash(p, edge(91, 60), b.x));
      assert(!golfClash(p, edge(59, 87), b.x));
      assert(golfClash(p, edge(89, 85), b.x));
      assert.equal(b.hp, b.max);
      assert(!golfClash(p, edge(64, 65), b.x));
    });
});

test('Golf Swing cannot counter before the forward sweep, behind the Hunter or outside the attack', () => {
  for (const facing of [-1, 1])
    for (const mode of ['early', 'back', 'far'])
      hunt(facing, (p, b) => {
        press('secondary');
        until(() => p.level === 3);
        if (mode === 'back') press(facing > 0 ? 'a' : 'd');
        release('secondary');
        step();
        if (mode !== 'early') until(() => p.at >= 0.1);
        if (mode === 'far') p.x = b.x - facing * 760;
        setMove('bite', 1);
        b.lunge = 60;
        b.t = phases.bite.active - 0.005;
        step();
        assert.equal(p.action, mode === 'far' ? 'golf' : 'hurt');
        assert(!impacts().some((v) => v.move === 'clash'));
      });
});

test('Meteor Slam travels the full distance from afar and stops in front of a close target', () => {
  for (const f of [-1, 1])
    for (const d of [345, 700])
      hunt(f, (p, b) => {
        p.x = b.x - f * d;
        const from = p.x;
        press('r');
        until(() => p.struck);
        assert(Math.abs((p.x - from) * f - Math.min(440, d - 145)) < 0.01);
        assert((b.x - p.x) * f > 0);
        assert(b.hp < b.max);
      });
  for (const f of [-1, 1])
    hunt(f, (p) => {
      const from = p.x;
      press(f > 0 ? 'd' : 'a');
      press('r');
      until(() => p.struck);
      assert(Math.abs((p.x - from) * f - hammer.meteor.advance) < 0.01);
    });
});

test('Meteor Slam hits on landing and rising stones hit again after a ground or aerial start', () => {
  for (const f of [-1, 1])
    for (const jump of [false, true])
      hunt(f, (p, b) => {
        if (jump) {
          press('w');
          until(() => p.y < -94);
          release('w');
        }
        const origin = p.y;
        press('r');
        assert.equal(p.y, origin);
        assert.equal(p.artCD, 5);
        until(() => p.at >= p.duration * hammer.meteor.apex);
        assert(p.y < -250);
        assert(p.motion.pose.gun > 8);
        assert.equal(b.hp, b.max);
        until(() => p.struck);
        assert.equal(p.y, 0);
        const fx = impacts()[0];
        assert.equal(fx.move, 'meteor');
        const q = p.motion.pose;
        const grip = weaponGrip(q);
        assert(Math.abs(fx.x - p.x - f * (grip.x + hammer.head * Math.cos(q.gun))) < 3);
        const hp = b.hp;
        assert(hp < b.max);
        until(() => fx.max - fx.life >= 0.45);
        const afterRocks = b.hp;
        assert(afterRocks < hp);
        const depth = stack;
        const quality = viewport.lowFX;
        try {
          for (const low of [true, false]) {
            viewport.lowFX = low;
            drawEffects();
            drawHammerTerrain();
            assert.equal(stack, depth);
          }
        } finally {
          viewport.lowFX = quality;
        }
        until(() => p.action === 'rest');
        assert.equal(b.hp, afterRocks);
        assert.equal(session.eruptions.length, 0);
        assert.equal(
          Object.values(session.stats).reduce((a, b) => a + b, 0),
          b.max - b.hp,
        );
      });
});

test('Meteor rocks stop once per contact, pause with the simulation and miss a distant Wyvern', () => {
  for (const f of [-1, 1])
    for (const miss of [false, true])
      hunt(f, (p, b) => {
        if (miss) {
          p.x = 1070 - f * 820;
          b.x = 1070 + f * 780;
          session.rig = skeleton(b, session.time);
        }
        press('r');
        until(() => p.struck);
        const wave = session.eruptions[0];
        const edge = p.sharps[3],
          ko = b.ko;
        const hp = b.hp;
        session.paused = true;
        const start = wave.age;
        for (let i = 0; i < 15; i++) step();
        assert.equal(wave.age, start);
        session.paused = false;
        let stops = 0;
        for (let n = 0; session.eruptions.length && n < 240; n++) {
          const prevHp = b.hp,
            mask = wave.hits,
            age = wave.age,
            stopped = feedback.hitstop > 0;
          step();
          if (stopped) assert.equal(wave.age, age);
          assert.equal(wave.hits & mask, mask);
          const hits = (wave.hits ^ mask).toString(2).split('1').length - 1;
          if (hits) {
            assert(b.hp < prevHp);
            assert.equal(feedback.hitstop, hits * hammer.meteor.rocks.stop);
            stops += hits;
          } else assert.equal(b.hp, prevHp);
        }
        assert.equal(session.eruptions.length, 0);
        assert.equal(b.hp === hp, miss);
        assert(miss ? stops === 0 : stops >= 2 && stops <= 12);
        assert(b.ko <= ko);
        assert.equal(p.sharps[3], edge);
      });
});

test('Co-op checkpoints preserve the eruption owner and spent rock hits', () => {
  const party = [
    { id: 1, weapon: 1 },
    { id: 2, weapon: 3 },
  ];
  const saved = createPartyMatch(party, 36).checkpoint();
  saved.world.boss.d = 30;
  saved.world.party[1].hunter.x = saved.world.boss.x - 344;
  const m = createPartyMatch(party, 36, saved);
  m.input(2, { kind: 'down', key: 'r' });
  for (let i = 0; i < 65; i++) m.step();
  const mid = JSON.parse(JSON.stringify(m.checkpoint()));
  const wave = mid.world.eruptions[0];
  assert.equal(wave.owner, 2);
  assert(wave.hits > 0);
  const restored = createPartyMatch(party, 36, mid);
  for (let i = 0; i < 30; i++) {
    m.step();
    restored.step();
  }
  assert(m.snapshot().boss.hp < mid.world.boss.hp);
  assert.equal(restored.snapshot().boss.hp, m.snapshot().boss.hp);
  assert.deepEqual(restored.snapshot().stats, m.snapshot().stats);
  assert.equal(restored.checkpoint().world.eruptions.length, 0);
});

test('Co-op preserves a full golf charge and replicates the upswing and Meteor Slam', () => {
  const party = [{ id: 1, weapon: 3 }];
  let match = createPartyMatch(party, 42);
  const saved = match.checkpoint();
  saved.world.boss.d = 30;
  saved.world.party[0].hunter.x = saved.world.boss.x - 344;
  match = createPartyMatch(party, 42, saved);
  match.input(1, { kind: 'down', key: 'secondary' });
  for (let i = 0; i < 150; i++) match.step();
  match = createPartyMatch(party, 42, match.checkpoint());
  assert.equal(match.snapshot().hunters[0].level, 3);
  match.input(1, { kind: 'up', key: 'secondary' });
  for (let i = 0; i < 14; i++) match.step();
  const hasImpact = (move) =>
    match.snapshot().effects.fx.some((v) => v.type === 'hammer' && v.move === move);
  assert(hasImpact('scoop'));
  assert(hasImpact('lift'));
  for (let i = 0; i < 15; i++) match.step();
  match.input(1, { kind: 'down', key: 'r' });
  for (let i = 0; i < 60; i++) match.step();
  assert(hasImpact('meteor'));
});

test('Co-op publishes the clash before the swing hits and only protects the parrying Hunter', () => {
  const party = [
    { id: 1, weapon: 3 },
    { id: 2, weapon: 3 },
  ];
  const saved = createPartyMatch(party, 42).checkpoint();
  Object.assign(saved.world.boss, {
    move: 'bite',
    lunge: 70,
    from: saved.world.boss.x,
    f: 1,
    d: 1,
    t: phases.bite.active - 0.005,
  });
  for (const { hunter } of saved.world.party) hunter.x = saved.world.boss.x - 340;
  Object.assign(saved.world.party[0].hunter, {
    action: 'golf',
    at: 0.1,
    duration: hammer.golf.duration,
    level: 3,
    charge: hammer.golf.full,
  });
  const m = createPartyMatch(party, 42, saved);
  m.step();
  const state = m.snapshot();
  assert.equal(state.hunters[0].hp, saved.world.party[0].hunter.hp);
  assert(state.hunters[1].hp < state.hunters[0].hp);
  assert.equal(state.boss.hp, state.boss.max);
  assert.equal(state.effects.fx.filter((v) => v.type === 'hammer' && v.move === 'clash').length, 1);
  for (let i = 0; i < 10; i++) m.step();
  assert(m.snapshot().boss.hp < state.boss.max);
});

test('Hammer Somersault Plunge spins into a seismic slam with boosted KO stun across quality modes', () => {
  const depth = stack;
  const quality = viewport.lowFX;
  try {
    for (const facing of [1, -1]) {
      hunt(facing, (p, b) => {
        p.x = b.x - facing * 285;
        const startHp = b.hp;

        // Verify plunge stun multiplier exceeds a standard pound of equal raw power.
        const head = { key: 'head', x: b.x, y: -70 };
        b.ko = 0;
        modifyHit(p, b, head, 100, 'pound');
        const poundKo = b.ko;
        b.ko = 0;
        modifyHit(p, b, head, 100, 'plunge');
        assert(
          b.ko > poundKo * 1.15,
          `expected boosted plunge KO stun (${b.ko} vs ${poundKo})`,
        );
        b.ko = 0;

        press('w');
        for (let i = 0; i < 10; i++) step();
        release('w');
        assert(p.y < -50);
        press('primary');
        step();
        release('primary');
        assert.equal(p.action, 'plunge');

        let sawArc = false;
        let sawAir = false;
        let sawLand = false;
        for (let i = 0; i < 40; i++) {
          while (feedback.hitstop > 0) step();
          step();
          if (p.action === 'plunge') {
            const pose = sampleHunter(p, false, p.motion);
            if (pose.hammerArc > 0) sawArc = true;
          }
          for (const fx of impacts()) {
            if (fx.move === 'plungeAir') sawAir = true;
            if (fx.move === 'plungeLand') sawLand = true;
          }
          for (const lowFX of [false, true]) {
            viewport.lowFX = lowFX;
            drawEffects();
            assert.equal(stack, depth);
          }
        }
        assert(sawArc, 'expected Hammer somersault plunge to drive hammerArc wake');
        assert(sawAir, 'expected Hammer plungeAir gravity vortex FX');
        assert(sawLand, 'expected Hammer plungeLand seismic shock FX');
        assert(b.hp < startHp, 'expected Hammer plunge to damage Wyvern');
        assert.equal(
          Object.values(session.stats).reduce((a, b) => a + b, 0),
          startHp - b.hp,
        );
      });
    }
  } finally {
    viewport.lowFX = quality;
  }
});
