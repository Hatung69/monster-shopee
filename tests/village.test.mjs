import assert from 'node:assert/strict';
import test from 'node:test';
import { stations, villageMap as map } from '../src/content/village.ts';
import {
  createVillage,
  groundAt,
  hunterScale,
  moveHunter,
  stationAt,
  stationHit,
} from '../src/village/model.ts';
import { pointerInVillage, villageView } from '../src/village/camera.ts';

test('The spawn can open the board and all six signs match their own stations on level 2D ground', () => {
  const board = stationAt(map.spawn);
  assert.equal(board.id, 'board');
  const left = board.x - board.reach;
  assert.equal(stationAt(left - 1), undefined);
  assert.equal(stationAt(left - 1, board), board);
  assert.equal(stationAt(left - map.margin - 1, board), undefined);
  assert.equal(new Set(stations.map((station) => station.id)).size, 6);
  for (const station of stations) {
    assert.equal(stationAt(station.x), station);
    assert.equal(stationHit(...station.sign), station);
    assert(groundAt(station.x) > station.y);
  }
  // Ensure stations have non-overlapping horizontal reach zones.
  for (let i = 1; i < stations.length; i++) {
    assert(stations[i - 1].x + stations[i - 1].reach + map.margin < stations[i].x - stations[i].reach);
  }
  assert.equal(groundAt(0), map.groundY);
  assert.equal(groundAt(map.width), map.groundY);
  assert.equal(hunterScale(), map.scale);
  assert.equal(stationHit(895, 25), undefined);
});

test('The board sign clears the roof crest and the camp sign hangs across the crossed spears', () => {
  const board = stations.find((s) => s.id === 'board');
  const camp = stations.find((s) => s.id === 'camp');
  assert(board.localSign[1] + map.signPeak < 276);
  assert.equal(camp.localSign[0], 1405);
  assert(camp.localSign[1] - map.signPeak > 312);
  assert(camp.localSign[1] + map.signPeak < 390);
  for (const station of [board, camp]) {
    assert.equal(stationHit(station.sign[0], station.sign[1] - station.scale * map.signPeak), station);
  }
});

test('Training gate clicks include the crossbar, suspended sign and both posts', () => {
  const gate = stations.find((s) => s.id === 'training');
  const [x, y] = gate.sign;
  assert.equal(stationHit(x, y - map.signPeak * gate.scale), gate);
  assert.equal(gate.name, 'Training');
  assert.equal(stationHit(x, y - 70), gate);
  assert.equal(stationHit(x, y - 110), undefined);
  assert.equal(stationHit(x + 125, gate.y - 60), undefined);
  assert.equal(stationHit(x - 76, gate.y - 60), gate);
});

test('Click-to-walk steers cleanly toward a distant station and cancels on manual steering', () => {
  const span = villageView(map.camera, 1280, 720).span;
  const state = createVillage();
  const camp = stations.find((s) => s.id === 'camp');
  state.destination = camp;
  state.autoWalk = true;
  for (let i = 0; i < 60 * 4; i++) moveHunter(state, 0, false, span, 1 / 60);
  assert.equal(state.nearby, camp);
  assert.equal(state.autoWalk, false);
  assert.equal(state.destination, undefined);

  // Manual steering in opposite direction immediately cancels auto-walk and clears destination.
  const gate = stations.find((s) => s.id === 'gate');
  state.destination = gate;
  state.autoWalk = true;
  moveHunter(state, 1, false, span, 1 / 60);
  assert.equal(state.autoWalk, false);
  assert.equal(state.destination, undefined);
});

test('Walking and running agree at 30, 60 and 144 Hz and come to rest at each edge', () => {
  const span = villageView(map.camera, 1280, 720).span;
  for (const run of [true, false]) {
    const distances = [];
    for (const fps of [30, 60, 144]) {
      const state = createVillage();
      function go(dir, seconds) {
        for (let i = 0; i < seconds * fps; i++) moveHunter(state, dir, run, span, 1 / fps);
      }
      go(1, 2);
      go(0, 1);
      assert.equal(state.vx, 0);
      const stopped = state.x;
      distances.push(stopped - map.spawn);
      go(0, 1);
      assert.equal(state.x, stopped);
      go(1, 6);
      assert.equal(state.x, map.max);
      assert.equal(state.vx, 0);
      assert.equal(state.cameraX, map.width - span / 2);
      go(-1, 10);
      assert.equal(state.x, map.min);
      assert.equal(state.facing, -1);
      assert.equal(state.cameraX, span / 2);
    }
    assert(Math.max(...distances) - Math.min(...distances) < 0.01);
    assert(Math.abs(distances[0] - 2 * (run ? map.run : map.walk)) < 10);
  }
});

test('Sign projection survives DPR, canvas offsets, ultrawide, and a sudden resize', () => {
  for (const [width, height] of [
    [1024, 600],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [2560, 1080],
    [3840, 1080],
  ]) {
    for (const station of stations) {
      const view = villageView(station.x, width * 2, height * 2);
      const [x, y] = station.sign;
      const point = pointerInVillage(
        view,
        { left: 20, top: 32, width, height },
        20 + ((x - view.left) * view.scale) / 2,
        32 + (y * view.scale) / 2,
      );
      assert(Math.hypot(x - point.x, y - point.y) < 0.001);
      if (width / height > map.width / map.height) assert.equal(view.left, (map.width - view.span) / 2);
    }
  }
  const view = villageView(map.width / 2, 1024, 768, map.min);
  assert.equal(view.left, 0);
});

test('Returning through the training gate places the hunter and camera at the station', () => {
  const gate = stations.find((s) => s.id === 'training');
  const back = createVillage(gate);
  assert.equal(back.x, gate.x);
  assert.equal(back.cameraX, gate.x);
  assert.equal(back.nearby, gate);
  assert.equal(createVillage().x, map.spawn);
});
