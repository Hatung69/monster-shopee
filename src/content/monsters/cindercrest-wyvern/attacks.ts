// Weight order is also the deterministic tie-break order for replay tests.
export const attacks = {
  bite: { duration: 2.17, cost: 14 },
  tail: { duration: 2.46, cost: 18 },
  dive: { duration: 3.18, cost: 29 },
  fire: { duration: 3.43, cost: 23 },
  fireRain: { duration: 4.5, cost: 27 },
  stomp: { duration: 2.21, cost: 17 },
  charge: { duration: 2.43, cost: 22 },
  wingBlast: { duration: 2.15, cost: 20 },
  infernalTail: { duration: 2.78, cost: 28 },
  magmaEruption: { duration: 3.15, cost: 30 },
  cinderNova: { duration: 4.0, cost: 0 },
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
  wingBlast: { windup: 0.44, blast: 0.48, end: 0.68, range: 760 },
  infernalTail: { charge: 0.44, sweep: 0.48, active: 0.53, impact: 0.67, end: 0.77, range: 470 },
  magmaEruption: { lift: 0.16, slam: 0.34, range: 170 },
  cinderNova: { chargeStart: 0.06, detonate: 0.72, end: 0.88, range: 940 },
} as const;
