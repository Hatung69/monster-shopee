import { encounter } from '../content/balance.ts';
import { clamp, mix } from '../core/math.ts';

// Weight order is also the deterministic tie-break order for replay tests.
export const attacks = {
  bite: { duration: 2.17, cost: 14 },
  tail: { duration: 2.46, cost: 18 },
  dive: { duration: 3.18, cost: 29 },
  fire: { duration: 3.43, cost: 23 },
  fireRain: { duration: 4.5, cost: 27 },
  stomp: { duration: 2.21, cost: 17 },
  charge: { duration: 2.43, cost: 22 },
} as const;
export type Attack = keyof typeof attacks;
export const phases = {
  bite: { lunge: 0.426, active: 0.54, end: 0.72 },
  tail: { sweep: 0.5, active: 0.555, impact: 0.692, end: 0.762 },
  dive: { lock: 0.355, drop: 0.59, impact: 0.75, range: 251 },
  fire: { active: 0.385, end: 0.815 },
  fireRain: {
    lock: 0.27,
    launch: 0.41,
    impact: 0.74,
    stagger: 0.049,
    range: 91,
    spacing: 204,
    damage: 27,
  },
  stomp: { impact: 0.6, range: 239 },
  charge: { lock: 0.28, dash: 0.34, end: 0.74 },
  roar: { impact: 0.332 },
} as const;
export interface FireRainTarget {
  x: number;
  lockedAt: number;
  impactAt: number;
}
export interface Fireball extends FireRainTarget {
  fromX: number;
  fromY: number;
  launchedAt: number;
  lift: number;
}
export function fireballPoint(ball: Fireball, time: number) {
  const u = clamp((time - ball.launchedAt) / (ball.impactAt - ball.launchedAt));
  return { x: mix(ball.fromX, ball.x, u), y: mix(ball.fromY, 0, u) - ball.lift * 4 * u * (1 - u) };
}
const names = Object.keys(attacks) as Attack[];
export interface PatternState {
  distance: number;
  brokenTail: boolean;
  grounded: boolean;
  healing: boolean;
  finalRush: boolean;
  recent: readonly string[];
}
export function attackDuration(name: Attack, rage: boolean, finalRush: boolean, brokenHead: boolean) {
  const duration =
    attacks[name].duration + (brokenHead && (name === 'fire' || name === 'fireRain') ? 0.85 : 0);
  const rate = encounter.attackSpeed * (rage ? 1.11 : 1) * (finalRush ? 1.08 : 1);
  return duration / rate;
}
export function pickAttack(state: PatternState, sample: number): Attack {
  const { distance: d, brokenTail, grounded, healing, finalRush, recent } = state;
  const weights: Record<Attack, number> = {
    bite: d < 116 ? 0 : d < 584 ? 4.4 : 0.15,
    tail: d < 346 && !brokenTail ? 3.5 : 0,
    dive: grounded ? 0 : d > 421 ? 6 : 1.65,
    fire: d > 345 ? 4.5 : 0.53,
    fireRain: d > 245 && d < 1220 ? 4.35 : 0.45,
    stomp: d < 226 ? 6 : 0.15,
    charge: d > 475 ? 4.1 : 1.22,
  };
  if (healing) weights.charge += 2.3;
  if (finalRush) {
    weights.charge += 2.5;
    weights.fire += 0.9;
    weights.fireRain += 1.35;
  }
  let total = 0;
  for (const k of names) {
    weights[k] *= k === recent[0] ? 0.06 : k === recent[1] ? 0.54 : 1;
    total += weights[k];
  }
  let pick = sample * total;
  for (const k of names) if (weights[k] > 0 && (pick -= weights[k]) <= 0) return k;
  return 'bite';
}
