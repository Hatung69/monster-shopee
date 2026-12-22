export interface Drop {
  item: string;
  min: number;
  max: number;
  chance: number;
}
export interface RewardTable {
  id: string;
  monsterId: string;
  gold?: number;
  completion?: readonly Drop[];
  hunt?: readonly Drop[];
  breaks?: Readonly<Record<string, readonly Drop[]>>;
  sever?: readonly Drop[];
  capture?: readonly Drop[];
  bonus?: readonly Drop[];
  firstClear?: readonly Drop[];
}
const base: RewardTable = {
  id: 'cinder-hunt',
  monsterId: 'cindercrest-wyvern',
  gold: 600,
  completion: [{ item: 'cinder-scale', min: 3, max: 3, chance: 1 }],
  breaks: { wings: [{ item: 'cinder-wing', min: 1, max: 1, chance: 1 }] },
  capture: [
    { item: 'cinder-scale', min: 2, max: 2, chance: 1 },
    { item: 'cinder-wing', min: 1, max: 1, chance: 0.75 },
  ],
};
export const rewardDefinitions: readonly RewardTable[] = [
  base,
  {
    ...base,
    id: 'cinder-wings',
    gold: 750,
    firstClear: [{ item: 'cinder-wing', min: 1, max: 1, chance: 1 }],
  },
  {
    ...base,
    id: 'cinder-speed',
    gold: 800,
    bonus: [{ item: 'cinder-scale', min: 1, max: 1, chance: 1 }],
    firstClear: [{ item: 'cinder-wing', min: 1, max: 1, chance: 1 }],
  },
];
