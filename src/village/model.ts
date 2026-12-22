import { stations, villageMap as map, type Station } from '../content/village.ts';
import { followHunter } from './camera.ts';

export function stationAt(x: number, previous?: Station) {
  const inRange = (s: Station, margin: number) => Math.abs(x - s.x) <= s.reach + margin;
  if (previous && inRange(previous, map.margin)) return previous;
  return stations.find((s) => inRange(s, 0));
}

export const groundAt = (_x = 0, offset = 0) => map.groundY + offset;
export const hunterScale = () => map.scale;

export function stationHit(x: number, y: number) {
  return stations.find(({ area: [l, t, r, b] }) => x >= l && x <= r && y >= t && y <= b);
}

export function createVillage(entry?: Station) {
  return {
    x: entry?.x ?? map.spawn,
    vx: 0,
    facing: 1,
    cameraX: entry?.x ?? map.camera,
    time: 0,
    nearby: entry ?? stationAt(map.spawn),
    destination: undefined as Station | undefined,
    autoWalk: false,
  };
}

// Integrate the acceleration curve for consistent motion at different frame rates.
function advance(p: number, v: number, target: number, dt: number, min: number, max: number) {
  const rate = target ? 17 : 26;
  const delta = (target - v) * (1 - Math.exp(-rate * dt));
  const next = p + target * dt - delta / rate;
  const result = Math.max(min, Math.min(max, next));
  return [result, next !== result || Math.abs(v + delta) < 0.1 ? 0 : v + delta];
}

export function moveHunter(
  state: ReturnType<typeof createVillage>,
  direction: number,
  run: boolean,
  span: number,
  dt: number,
) {
  let steer = direction;
  let sprint = run;
  if (direction) {
    state.autoWalk = false;
    if (state.destination && Math.sign(state.destination.x - state.x) !== Math.sign(direction)) {
      state.destination = undefined;
    }
  } else if (state.autoWalk && state.destination) {
    const dx = state.destination.x - state.x;
    if (Math.abs(dx) <= Math.max(18, state.destination.reach * 0.45)) {
      state.autoWalk = false;
      state.destination = undefined;
    } else {
      steer = Math.sign(dx);
      sprint = Math.abs(dx) > 220;
    }
  }
  const speed = sprint ? map.run : map.walk;
  if (steer) state.facing = steer;
  [state.x, state.vx] = advance(state.x, state.vx, steer * speed, dt, map.min, map.max);
  state.cameraX = followHunter(state.cameraX, state.x, span, dt);
  state.nearby = stationAt(state.x, state.nearby);
  if (state.nearby === state.destination && !state.autoWalk) state.destination = undefined;
  state.time += dt;
}
