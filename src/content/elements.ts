import { registry } from './core/registry.ts';
const elementIds = ['none', 'fire', 'water', 'ice', 'thunder', 'dragon'] as const;
export type ElementId = (typeof elementIds)[number];
export const elements = registry(
  'element',
  elementIds.map((id) => ({ id })),
);
const statusIds = ['poison', 'paralysis', 'sleep', 'blast', 'stun', 'burn', 'bleed'] as const;
export type StatusId = (typeof statusIds)[number];
export const statuses = registry(
  'status',
  statusIds.map((id) => ({ id })),
);
export const ailmentStatus = {
  burn: 'burn',
  static: 'paralysis',
  dizzy: 'stun',
  venom: 'poison',
} as const satisfies Record<string, StatusId>;
export type StatusResistances = Partial<Record<StatusId, number>>;
export interface Protection {
  resistances?: Resistances;
  statusResistances?: StatusResistances;
}
export type Resistances = Partial<Record<ElementId, number>>;
