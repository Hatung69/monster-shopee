export type ShopCategory = 'healing' | 'trap' | 'buff' | 'utility' | 'material';

export type UseEffect =
  | { type: 'heal'; amount: number; full?: boolean }
  | { type: 'cleanse' | 'flash' | 'sharpen' | 'recoat' }
  | { type: 'snare'; kind?: 'vine' | 'shock'; duration?: number; damage?: number }
  | {
      type: 'buff';
      stat: 'attack' | 'defense' | 'stamina';
      amount: number;
      seconds: number;
      group?: string;
      regenBonus?: number;
    }
  | { type: 'debuff'; target: 'boss' | 'hunter'; stat: 'attack' | 'defense'; amount: number; seconds: number }
  | { type: 'explode'; power: number; radius: number }
  | { type: 'tranq'; power: number; radius: number; duration: number };

interface ItemBase {
  id: string;
  name: string;
  icon: string;
  shopCategory?: ShopCategory;
  description?: string;
  rarity?: number;
  stack?: { storage: number; pouch?: number };
  trade?: { buy?: number; sell?: number };
}
export type Material = ItemBase & { category: 'material'; use?: never } & (
    | { source: 'monster'; monsterId: string }
    | { source: 'ore' | 'gathering' | 'special' }
  );
export type Usable = ItemBase & {
  category: 'consumable' | 'throwable' | 'trap' | 'tool';
  issued?: number;
  use: { duration: number; cooldown: number; effect: UseEffect };
};
export type Item = Usable | Material;

// Issued supplies are replenished before each hunt; extra stock comes from the pouch.
export const potion = {
  id: 'mega-potion',
  name: 'Mega Potion',
  icon: 'potion',
  shopCategory: 'healing',
  description: 'Restores a large amount of Hunter HP and grants brief health regen.',
  category: 'consumable',
  rarity: 1,
  issued: 3,
  stack: { storage: 99, pouch: 5 },
  trade: { buy: 40, sell: 20 },
  use: { duration: 0.84, cooldown: 2.6, effect: { type: 'heal', amount: 87 } },
} as const satisfies Usable;

export const flashPod = {
  id: 'flash-pod',
  name: 'Flash Pod',
  icon: 'flash',
  shopCategory: 'utility',
  description: 'Blinds the monster in a bright flash and grounds airborne or charging attacks.',
  category: 'throwable',
  rarity: 2,
  issued: 2,
  stack: { storage: 99, pouch: 3 },
  trade: { buy: 60, sell: 30 },
  use: { duration: 0, cooldown: 5, effect: { type: 'flash' } },
} as const satisfies Usable;

export const trap = {
  id: 'vine-trap',
  name: 'Vine Trap',
  icon: 'trap',
  shopCategory: 'trap',
  description: 'Snares the monster in heavy vines for a wide opening. Enables capture when weakened.',
  category: 'trap',
  rarity: 2,
  stack: { storage: 99, pouch: 3 },
  trade: { buy: 80, sell: 40 },
  issued: 2,
  use: { duration: 0.54, cooldown: 0, effect: { type: 'snare', kind: 'vine', duration: 3.5, damage: 166 } },
} as const satisfies Usable;

export const stone = {
  id: 'whetstone',
  name: 'Sharpen',
  icon: 'stone',
  category: 'tool',
  use: { duration: 1.32, cooldown: 0, effect: { type: 'sharpen' } },
} as const satisfies Usable;

export const recoat = {
  id: 'arrow-recoat',
  name: 'Coat arrows',
  icon: 'stone',
  category: 'tool',
  use: { duration: 1.32, cooldown: 0, effect: { type: 'recoat' } },
} as const satisfies Usable;

export const fieldItems = [
  {
    id: 'max-potion',
    name: 'Max Potion',
    icon: 'maxPotion',
    shopCategory: 'healing',
    description: 'Instantly restores Hunter HP to 100% during a hunt.',
    category: 'consumable',
    rarity: 4,
    stack: { storage: 99, pouch: 2 },
    trade: { buy: 180, sell: 90 },
    use: { duration: 0, cooldown: 10, effect: { type: 'heal', amount: 160, full: true } },
  },
  {
    id: 'shock-trap',
    name: 'Shock Trap',
    icon: 'shockTrap',
    shopCategory: 'trap',
    description: 'Rapidly deploys an electric snare that immobilizes the monster and enables capture.',
    category: 'trap',
    rarity: 3,
    stack: { storage: 99, pouch: 2 },
    trade: { buy: 95, sell: 48 },
    use: { duration: 0, cooldown: 8, effect: { type: 'snare', kind: 'shock', duration: 3.0, damage: 85 } },
  },
  {
    id: 'might-seed',
    name: 'Attack Seed',
    icon: 'seed',
    shopCategory: 'buff',
    description: 'Boosts Attack by +15% for 45s. Stacks with Demondrug.',
    category: 'consumable',
    rarity: 2,
    stack: { storage: 99, pouch: 5 },
    trade: { buy: 50, sell: 25 },
    use: { duration: 0, cooldown: 30, effect: { type: 'buff', stat: 'attack', amount: 0.15, seconds: 45 } },
  },
  {
    id: 'guard-seed',
    name: 'Armor Seed',
    icon: 'guard',
    shopCategory: 'buff',
    description: 'Hardens skin to reduce incoming damage by 15% for 45s.',
    category: 'consumable',
    rarity: 2,
    stack: { storage: 99, pouch: 5 },
    trade: { buy: 50, sell: 25 },
    use: { duration: 0, cooldown: 30, effect: { type: 'buff', stat: 'defense', amount: 0.15, seconds: 45 } },
  },
  {
    id: 'demondrug',
    name: 'Demondrug',
    icon: 'demondrug',
    shopCategory: 'buff',
    description: 'Potent tonic granting +10% Attack for 180s (until faint). Stacks with Attack Seed.',
    category: 'consumable',
    rarity: 3,
    stack: { storage: 99, pouch: 2 },
    trade: { buy: 140, sell: 70 },
    use: {
      duration: 0,
      cooldown: 30,
      effect: { type: 'buff', stat: 'attack', group: 'drug', amount: 0.1, seconds: 180 },
    },
  },
  {
    id: 'dash-juice',
    name: 'Dash Juice',
    icon: 'dashJuice',
    shopCategory: 'buff',
    description: 'Cuts stamina cost by 40% and boosts stamina recovery by +35% for 120s.',
    category: 'consumable',
    rarity: 3,
    stack: { storage: 99, pouch: 3 },
    trade: { buy: 120, sell: 60 },
    use: {
      duration: 0,
      cooldown: 30,
      effect: { type: 'buff', stat: 'stamina', amount: 0.4, regenBonus: 0.35, seconds: 120 },
    },
  },
  {
    id: 'fire-bomb',
    name: 'Barrel Bomb',
    icon: 'bomb',
    shopCategory: 'utility',
    description: 'Thrown explosive barrel dealing heavy fixed blast damage to monster parts.',
    category: 'throwable',
    rarity: 3,
    stack: { storage: 99, pouch: 3 },
    trade: { buy: 90, sell: 45 },
    use: { duration: 0, cooldown: 6, effect: { type: 'explode', power: 240, radius: 145 } },
  },
  {
    id: 'antidote',
    name: 'Antidote',
    icon: 'antidote',
    shopCategory: 'utility',
    description: 'Quickly cures Poison, Burning, and active Hunter debuffs.',
    category: 'consumable',
    rarity: 1,
    stack: { storage: 99, pouch: 5 },
    trade: { buy: 25, sell: 12 },
    use: { duration: 0, cooldown: 3, effect: { type: 'cleanse' } },
  },
  {
    id: 'tranq-bomb',
    name: 'Tranq Bomb',
    icon: 'tranq',
    shopCategory: 'utility',
    description: 'Hit a weakened (<=25% HP), trapped monster twice to Capture it alive.',
    category: 'throwable',
    rarity: 2,
    stack: { storage: 99, pouch: 4 },
    trade: { buy: 55, sell: 28 },
    use: { duration: 0, cooldown: 1.5, effect: { type: 'tranq', power: 1, radius: 220, duration: 30 } },
  },
  {
    id: 'sunder-pod',
    name: 'Sunder Pod',
    icon: 'debuff',
    shopCategory: 'utility',
    description: 'Corrosive pod that lowers monster defense by 15% for 20s.',
    category: 'throwable',
    rarity: 3,
    stack: { storage: 99, pouch: 3 },
    trade: { buy: 70, sell: 35 },
    use: {
      duration: 0,
      cooldown: 30,
      effect: { type: 'debuff', target: 'boss', stat: 'defense', amount: 0.15, seconds: 20 },
    },
  },
] as const satisfies readonly Usable[];

export const materials: readonly Material[] = [
  {
    id: 'cinder-scale',
    name: 'Cinder Scale',
    icon: 'scale',
    shopCategory: 'material',
    description: 'Heat-tempered Wyvern scale sought by smiths and village merchants.',
    category: 'material',
    rarity: 2,
    source: 'monster',
    monsterId: 'cindercrest-wyvern',
    stack: { storage: 999 },
    trade: { sell: 60 },
  },
  {
    id: 'cinder-wing',
    name: 'Cinder Wing',
    icon: 'wing',
    shopCategory: 'material',
    description: 'Scorched wing membrane torn from a Cindercrest Wyvern.',
    category: 'material',
    rarity: 3,
    source: 'monster',
    monsterId: 'cindercrest-wyvern',
    stack: { storage: 999 },
    trade: { sell: 120 },
  },
];

export const itemDefinitions: readonly Item[] = [potion, flashPod, trap, stone, recoat, ...fieldItems, ...materials];
