export const dualBlades = {
  thickness: 0.84,
  palette: {
    normal: {
      core: '#fff5fc',
      mid: '#ff5cd6',
      rim: '#d91b7a',
      shadow: '#3b0b32',
      spark: '#ffd875',
    },
    demon: {
      core: '#fff2f7',
      mid: '#ff2b78',
      rim: '#b80d4e',
      shadow: '#27071d',
      spark: '#ffcf5c',
    },
  },
  prism: [
    { core: '#fff5fc', mid: '#ff42c6', rim: '#c41278', shadow: '#34082d', spark: '#ffd875' },
    { core: '#fffdf0', mid: '#ffca3a', rim: '#e07a10', shadow: '#3a1a08', spark: '#fff1a6' },
    { core: '#f2ffff', mid: '#2ee8ff', rim: '#0d8dc4', shadow: '#072438', spark: '#b5fbff' },
    { core: '#faf2ff', mid: '#b85cff', rim: '#6b1cd4', shadow: '#210a3d', spark: '#ecc7ff' },
    { core: '#fff1f4', mid: '#ff2a5f', rim: '#b30c3b', shadow: '#2e0717', spark: '#ffbb99' },
    { core: '#f0fff9', mid: '#38f5b8', rim: '#11a67e', shadow: '#082c26', spark: '#c4ffe9' },
  ],
  feel: {
    shakeScale: 0.62,
    stopScale: 0.58,
    heavyShakeScale: 0.78,
    heavyStopScale: 0.72,
    counterShake: 10,
    counterStop: 0.085,
  },
  combo: [
    {
      name: 'cross',
      duration: 0.33,
      reach: 140,
      advance: 175,
      hits: [
        { at: 0.25, damage: 32, heavy: false },
        { at: 0.5, damage: 34, heavy: false },
      ],
    },
    {
      name: 'rising',
      duration: 0.37,
      reach: 150,
      advance: 125,
      hits: [
        { at: 0.24, damage: 35, heavy: false },
        { at: 0.52, damage: 38, heavy: false },
      ],
    },
    {
      name: 'whirl',
      duration: 0.43,
      reach: 164,
      advance: 235,
      hits: [
        { at: 0.19, damage: 28, heavy: false },
        { at: 0.41, damage: 28, heavy: false },
        { at: 0.62, damage: 32, heavy: false },
      ],
    },
    {
      name: 'fang',
      duration: 0.51,
      reach: 170,
      advance: 165,
      hits: [
        { at: 0.2, damage: 31, heavy: false },
        { at: 0.39, damage: 33, heavy: false },
        { at: 0.64, damage: 60, heavy: true },
      ],
    },
  ],
  counter: { duration: 0.38, stamina: 18 },
  plunge: { hits: 3, damage: 56, landDamage: 88, reach: 158 },
  spine: {
    duration: 0.94,
    start: 0.14,
    end: 0.8,
    hits: 8,
    damage: 56,
    finishDamage: 124,
  },
  dance: {
    duration: 1.42,
    flurryStart: 0.11,
    flurryEnd: 0.76,
    flurryHits: 12,
    flurryDamage: 38,
    finishAt: 0.85,
    finishDamage: 165,
    reach: 184,
    advance: 112,
    armor: 0.45,
    armorEnd: 0.9,
  },
} as const;

// Convert the crescent edge to contact points relative to the eye on the diagonal haft.
