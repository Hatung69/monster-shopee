import { stations, villageMap as map } from '../content/village.ts';
import { createHunter } from './actors.ts';
import { equippedWeapon } from './profile.ts';
import { solo } from './solo.ts';
import { session, viewport } from './state.js';
import { animateHunter, motionState } from '../hunter/motion.js';
import { createVillage, groundAt, moveHunter, stationHit } from '../village/model.ts';
import { villageView } from '../village/camera.ts';

export const village = createVillage();
export let avatar;
export const footprints = [];
export const highlights = new Map(stations.map((s) => [s.id, 0]));
let cursor;
export let hovered;

// Store a point in the viewport so moving the camera also updates hover.
export function pointAtVillage(point) {
  cursor = point;
  if (!point) hovered = undefined;
}
export const walking = { a: false, d: false, shift: false };

export function stopWalking() {
  pointAtVillage(null);
  walking.a = walking.d = walking.shift = false;
  village.vx = 0;
  village.autoWalk = false;
}

export function walkToStation(station) {
  village.destination = station;
  village.autoWalk = Boolean(station);
}

export function currentView() {
  return villageView(village.cameraX, viewport.W, viewport.H, village.x);
}

export function arrive(fresh, returnStation) {
  stopWalking();
  if (fresh) {
    Object.assign(village, createVillage(stations.find((s) => s.id === returnStation)));
    footprints.length = 0;
    for (const station of stations) highlights.set(station.id, station === village.nearby ? 1 : 0);
  }
  session.mode = 'village';
  viewport.titlePage = 'village';
  viewport.dirty = true;
  const equipped = equippedWeapon(solo.profile);
  const weapon = equipped.slot;
  if (fresh || avatar?.weaponIds?.[weapon] !== equipped.id) {
    avatar = createHunter(weapon, village.x / map.scale);
    avatar.weaponIds = [];
    avatar.weaponIds[weapon] = equipped.id;
    avatar.sheathed = true;
    avatar.f = village.facing;
    avatar.motion = motionState(avatar);
    animateHunter(avatar, 0);
  }
}

export function stepVillage(dt) {
  const direction = Number(walking.d) - Number(walking.a);
  const oldX = village.x;
  const oldVx = village.vx;
  moveHunter(village, direction, walking.shift, currentView().span, dt);
  if (cursor) {
    const { left, span } = currentView();
    hovered = stationHit(left + cursor.x * span, cursor.y * map.height);
  }
  for (const station of stations) {
    const target =
      village.nearby === station
        ? 1
        : village.destination === station
          ? 0.56
          : hovered === station
            ? 0.34
            : 0;
    const strength = target + (highlights.get(station.id) - target) * Math.exp(-13 * dt);
    highlights.set(station.id, Math.abs(strength - target) < 0.005 ? target : strength);
  }
  avatar.x += (village.x - oldX) / map.scale;
  avatar.vx = village.vx / map.scale;
  avatar.f = village.facing;
  const foot = Math.floor(avatar.motion.cycle * 2);
  animateHunter(avatar, dt);
  const speed = Math.abs(village.vx);
  const running = speed > map.walk + 20;
  const braking = Math.abs(oldVx) > 220 && speed < Math.abs(oldVx) - 55;
  if (running && foot !== Math.floor(avatar.motion.cycle * 2)) {
    const x = village.x - village.facing * 10;
    footprints.push({
      x,
      y: groundAt(x),
      direction: village.facing,
      time: village.time,
      burst: false,
    });
  } else if (
    braking &&
    (!footprints.length || village.time - footprints[footprints.length - 1].time > 0.12)
  ) {
    const x = village.x + village.facing * 8;
    footprints.push({
      x,
      y: groundAt(x),
      direction: -village.facing,
      time: village.time,
      burst: true,
    });
  }
  while (footprints.length && village.time - footprints[0].time > 0.42) footprints.shift();
}
