import { encounter } from '../content/balance.ts';
import { clamp, mix } from '../core/math.ts';

import { attacks, type Attack } from '../content/monsters/cindercrest-wyvern/attacks.ts';
export { attacks, phases, type Attack } from '../content/monsters/cindercrest-wyvern/attacks.ts';
import type { AttackRule } from '../content/encounter-types.ts';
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
  brokenWings?: boolean;
  grounded: boolean;
  healing: boolean;
  sharpening?: boolean;
  aggressive?: boolean;
  rage?: boolean;
  finalRush: boolean;
  recent: readonly string[];
  attackRules?: Record<string, AttackRule>;
}
export function attackDuration(
  name: Attack,
  rage: boolean,
  finalRush: boolean,
  brokenHead: boolean,
  speed = encounter.attackSpeed,
  aggressive = false,
) {
  if (name === 'cinderNova') {
    // Keep the ultimate's core-break charge window fair (~2.5-2.85s) across phases.
    return finalRush ? 3.55 : 3.95;
  }
  const duration =
    attacks[name].duration +
    (brokenHead && (name === 'fire' || name === 'fireRain' || name === 'magmaEruption') ? 0.75 : 0);
  const rate = speed * (rage ? 1.24 : aggressive ? 1.08 : 1) * (finalRush ? 1.12 : 1);
  return duration / rate;
}
export function pickAttack(state: PatternState, sample: number): Attack {
  const {
    distance: d,
    brokenTail,
    brokenWings = false,
    grounded,
    healing,
    sharpening = false,
    aggressive = false,
    rage = false,
    finalRush,
    recent,
  } = state;
  const weights: Record<Attack, number> = {
    bite: d < 116 ? 1.6 : d < 584 ? 4.4 : 0.15,
    tail: brokenTail ? (d < 180 ? 1.4 : 0) : d < 346 ? 3.5 : 0,
    dive: grounded ? 0 : brokenWings ? (d > 421 ? 2.4 : 0.7) : d > 421 ? 6 : 1.65,
    fire: d > 345 ? 4.5 : 0.53,
    fireRain: d > 245 && d < 1220 ? 4.35 : 0.45,
    stomp: d < 226 ? 6 : 0.15,
    charge: d > 475 ? 4.1 : 1.22,
    wingBlast: brokenWings ? 0 : d < 540 ? 3.6 : 0.4,
    infernalTail: brokenTail ? 0 : d < 460 ? (rage ? 4.2 : 2.6) : 0,
    magmaEruption: d < 660 ? (rage ? 4.1 : 2.5) : 0.9,
    cinderNova: 0,
  };
  if (aggressive) {
    weights.bite += 0.8;
    weights.charge += 0.9;
    weights.magmaEruption += 0.7;
    if (!grounded) weights.dive += brokenWings ? 0.3 : 0.7;
  }
  if (healing || sharpening) {
    weights.charge += 3.2;
    weights.magmaEruption += 1.6;
    if (!grounded && !brokenWings) weights.dive += 1.8;
  }
  if (finalRush) {
    weights.bite += 0.8;
    weights.charge += 2.5;
    weights.fire += 0.9;
    weights.fireRain += 1.35;
    weights.magmaEruption += 1.6;
    if (!brokenTail) weights.infernalTail += 1.4;
  }
  let total = 0;
  for (const k of names) {
    if (state.attackRules?.[k]?.disabled) weights[k] = 0;
    weights[k] *= k === recent[0] ? 0.06 : k === recent[1] ? 0.54 : 1;
    total += weights[k];
  }
  let pick = sample * total;
  for (const k of names) if (weights[k] > 0 && (pick -= weights[k]) <= 0) return k;
  return 'bite';
}

// Build intentional multi-hit tactical sequences tailored to range, Hunter behavior, and broken parts.
export function planCombo(state: PatternState, sample: number): Attack[] {
  const {
    distance: d,
    brokenTail,
    brokenWings = false,
    grounded,
    healing,
    sharpening = false,
    rage = false,
    finalRush,
    recent,
  } = state;
  const chains: Attack[][] = [];
  if (healing || sharpening) {
    chains.push(['charge', 'bite']);
    if (!brokenTail) chains.push(['charge', 'infernalTail']);
    chains.push(['magmaEruption', 'fire']);
  } else if (d < 340) {
    if (!brokenWings) chains.push(['wingBlast', 'fire'], ['wingBlast', 'charge']);
    if (!brokenTail) chains.push(['infernalTail', 'magmaEruption'], ['stomp', 'infernalTail']);
    chains.push(['stomp', 'bite', 'charge'], ['magmaEruption', 'bite']);
  } else if (d < 700) {
    if (!brokenWings) chains.push(['wingBlast', 'fireRain']);
    if (!brokenTail) chains.push(['charge', 'infernalTail']);
    chains.push(['magmaEruption', 'fire'], ['fire', 'charge'], ['bite', 'magmaEruption']);
    if (!grounded && !brokenWings) chains.push(['dive', 'stomp']);
  } else {
    chains.push(['charge', 'bite'], ['fireRain', 'charge'], ['fire', 'magmaEruption']);
    if (!grounded && !brokenWings) chains.push(['dive', 'wingBlast']);
  }
  const viable = chains.filter((seq) => seq[0] !== recent[0]);
  const pool = viable.length ? viable : chains;
  const chosen = pool[Math.floor(sample * pool.length) % pool.length] ?? ['bite', 'charge'];
  const maxLen = finalRush || rage ? 3 : 2;
  return chosen.slice(0, maxLen);
}
