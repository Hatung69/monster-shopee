export type Zone = 'head' | 'wings' | 'tail' | 'body';
export type Breakable = Exclude<Zone, 'body'>;
export const multipliers: Record<Zone, number> = { head: 1.52, wings: 1.09, tail: 1.35, body: 0.64 };
export const breakThreshold: Record<Breakable, number> = { head: 5200, wings: 3200, tail: 4100 };
export const toppleDuration: Record<Breakable, number> = { head: 2.95, wings: 2.36, tail: 1.57 };
