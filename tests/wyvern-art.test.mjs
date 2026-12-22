import { stack } from './support/surface.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { resetHunt } from '../src/game/hunt.js';
import { session, viewport } from '../src/game/state.js';
import { advanceStride } from '../src/wyvern/gait.js';
import { wyvern } from '../src/wyvern/anatomy.js';
import { monster, drawPartDebris } from '../src/wyvern/draw.js';
import { setMove } from '../src/bosses/moves.js';
import { warnings } from '../src/effects/warnings.js';
import { groundImpact } from '../src/wyvern/skill-art.js';

test('Cindercrest poses and detached armor render without changing the shared rig or hit zones', () => {
  for (const low of [false, true]) {
    viewport.lowFX = low;
    for (const f of [-1, 1]) {
      resetHunt();
      const b = session.boss;
      b.f = f;
      const render = () => {
        const rig = (session.rig = wyvern.skeleton(b, session.time));
        const before = JSON.stringify([b, rig, session.partDebris, wyvern.zones()]);
        const depth = stack;
        monster(rig, b);
        drawPartDebris(session.partDebris);
        assert.equal(stack, depth);
        assert.equal(JSON.stringify([b, rig, session.partDebris, wyvern.zones()]), before);
      };
      for (const move of ['wait', 'fire', 'fireRain', 'roar', 'dive', 'tail', 'down']) {
        Object.assign(b, { move, t: 0.5, d: 1, rage: move === 'fire' });
        render();
      }
      b.rage = true;
      for (const part of ['head', 'wings', 'tail']) {
        wyvern.detachPart(part, b, session.rig);
        b.broken[part] = true;
        render();
      }
      assert.equal(session.rig.tail.length, 4);
      assert.equal(session.rig.wings.length, 1);
      assert.equal(session.partDebris.length, 6);
    }
  }
});

test('Cindercrest plants each foot in world space during steady walking, limping and retreat', () => {
  for (const f of [1, -1])
    for (const speed of [234, 147, -206]) {
      resetHunt();
      const b = session.boss;
      Object.assign(b, { f, move: speed < 0 ? 'retreat' : 'walk', d: 10, limp: speed === 147 ? 1 : 0 });
      const lifted = new Set();
      const contacts = {};
      for (let frame = 0; frame < 180; frame++) {
        const dx = (-f * speed) / 60;
        b.x += dx;
        advanceStride(b, dx, 1 / 60);
        const pose = wyvern.skeleton(b, frame / 60);
        if (frame < 15) continue;
        let support = 0;
        for (const [name, { foot }] of Object.entries(pose.legs)) {
          const x = b.x + f * foot.x;
          if (foot.y < (name === 'farFore' ? -9 : -8) - 1e-7) {
            lifted.add(name);
            delete contacts[name];
          } else {
            support++;
            if (contacts[name] != null) assert(Math.abs(x - contacts[name]) < 1e-5, name);
            contacts[name] = x;
          }
        }
        assert(support >= 2);
      }
      assert.equal(lifted.size, 4);
      const phase = b.stride;
      for (let i = 0; i < 20; i++) advanceStride(b, 0, 1 / 60);
      assert.equal(b.stride, phase);
      assert.equal(b.gaitWeight, 0);
    }
});

test('Pose transition blending eases smoothly without snapping and all state visuals render cleanly', () => {
  resetHunt();
  const b = session.boss;
  Object.assign(b, { move: 'roar', t: 0.45, d: 1 });
  const roarPose = (session.rig = wyvern.skeleton(b, 1));
  assert(roarPose.rear > 0.4);
  setMove('wait', 1);
  assert(b.blendFrom && b.blendFrom.rear > 0.4);
  const startPose = wyvern.skeleton(b, 1);
  b.t = b.blendSpan * 0.5;
  const midPose = wyvern.skeleton(b, 1);
  b.t = b.blendSpan + 0.05;
  const endPose = wyvern.skeleton(b, 1);
  assert(Math.abs(startPose.rear - roarPose.rear) < 1e-6);
  assert(midPose.rear < startPose.rear && midPose.rear > endPose.rear);

  for (const low of [false, true]) {
    viewport.lowFX = low;
    for (const f of [-1, 1]) {
      for (const spec of [
        { move: 'pant', aggressive: false, rage: false, finalRush: false, brokenWings: false },
        { move: 'wait', aggressive: true, rage: false, finalRush: false, brokenWings: true },
        { move: 'fire', aggressive: true, rage: true, finalRush: true, brokenWings: true },
        { move: 'bite', aggressive: true, rage: true, finalRush: true, brokenWings: false },
        { move: 'tail', aggressive: true, rage: true, finalRush: false, brokenWings: false },
      ]) {
        resetHunt();
        const boss = session.boss;
        Object.assign(boss, {
          f,
          move: spec.move,
          t: 0.58,
          d: 1,
          aggressive: spec.aggressive,
          rage: spec.rage,
          finalRush: spec.finalRush,
        });
        boss.broken.wings = spec.brokenWings;
        session.rig = wyvern.skeleton(boss, 1.5);
        const depth = stack;
        const before = JSON.stringify([boss, session.rig]);
        warnings(true);
        monster(session.rig, boss);
        warnings(false);
        assert.equal(stack, depth);
        assert.equal(JSON.stringify([boss, session.rig]), before);
      }
    }
  }
});

test('Get-up animation and upgraded roar, charge, dive, stomp and fireRain VFX render cleanly', () => {
  resetHunt();
  const b = session.boss;
  Object.assign(b, { move: 'down', t: 1.0, d: 2.0 });
  const flatPose = wyvern.skeleton(b, 2);
  b.t = 1.82;
  const getUpPose = wyvern.skeleton(b, 2);
  assert(getUpPose.flap > flatPose.flap + 0.25);
  assert(getUpPose.rear > flatPose.rear + 0.15);

  for (const low of [false, true]) {
    viewport.lowFX = low;
    for (const f of [-1, 1]) {
      for (const spec of [
        { move: 'roar', u: 0.2, finalRush: true },
        { move: 'roar', u: 0.55, finalRush: true },
        { move: 'charge', u: 0.22, finalRush: false },
        { move: 'charge', u: 0.55, finalRush: false },
        { move: 'dive', u: 0.68, finalRush: false },
        { move: 'fireRain', u: 0.44, finalRush: true },
        { move: 'wingBlast', u: 0.35, finalRush: false },
        { move: 'wingBlast', u: 0.58, finalRush: false },
        { move: 'infernalTail', u: 0.35, finalRush: false },
        { move: 'infernalTail', u: 0.62, finalRush: true },
        { move: 'magmaEruption', u: 0.26, finalRush: false },
        { move: 'magmaEruption', u: 0.6, finalRush: true },
        { move: 'cinderNova', u: 0.5, finalRush: true },
        { move: 'cinderNova', u: 0.78, finalRush: true },
      ]) {
        resetHunt();
        const boss = session.boss;
        boss.f = f;
        setMove(spec.move, 1);
        Object.assign(boss, {
          t: spec.u,
          rage: true,
          finalRush: spec.finalRush,
          novaDamage: spec.move === 'cinderNova' ? 520 : 0,
        });
        if (spec.move === 'infernalTail') {
          boss.flameZones.push({ x: boss.x - f * 200, radius: 74, life: 3, max: 4.5, rage: true, tick: 0.3 });
        }
        if (spec.move === 'magmaEruption') {
          boss.magmaVents.push(
            { x: boss.x - 200, radius: 68, warnAt: 0, eruptAt: 0.8, endAt: 1.3, erupted: false, rage: true },
            { x: boss.x + 200, radius: 68, warnAt: 0, eruptAt: 0.4, endAt: 1.3, erupted: true, rage: true },
          );
          session.time = 0.65;
        }
        if (spec.move === 'fireRain') {
          boss.fireballs.push({
            x: boss.x - f * 320,
            fromX: boss.x - f * 120,
            fromY: -210,
            lockedAt: 0,
            launchedAt: 0.2,
            impactAt: 1.2,
            lift: 320,
          });
          session.time = 0.65;
        }
        session.rig = wyvern.skeleton(boss, session.time);
        const depth = stack;
        const before = JSON.stringify([boss, session.rig]);
        warnings(true);
        monster(session.rig, boss);
        warnings(false);
        assert.equal(stack, depth);
        assert.equal(JSON.stringify([boss, session.rig]), before);
      }
      for (const impactMove of ['dive', 'stomp', 'fireRain']) {
        const depth = stack;
        groundImpact({ move: impactMove, size: 210 }, 0.35);
        assert.equal(stack, depth);
      }
    }
  }
});
