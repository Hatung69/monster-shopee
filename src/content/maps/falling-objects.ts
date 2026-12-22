// Timings are shared by simulation and rendering, including version 1 checkpoints.
export const fallTiming = { duration: 1.48, impact: 0.61, descent: 0.63 } as const;
export const fallDefaults = {
  trigger: 'charge',
  start: 0.51,
  end: 0.73,
  range: 235,
  radius: 311,
  damage: 476,
  topple: 2.4,
} as const;
