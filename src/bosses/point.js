import { session } from '../game/state.js';
export function localPoint(x, y) {
  return { x: session.boss.x + x * session.boss.f, y: session.boss.y + y };
}
