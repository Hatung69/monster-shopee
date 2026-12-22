export const greatSwordAura = '#ac70ff';
export const greatSword = {
  bladeScale: 1.3,
  bladeLength: 221,
  quickSlashColor: '#edf2fa',
  chargeColors: [greatSwordAura, '#fde047', '#fb923c', '#fb7185'],
  chargeArmor: [0, 0, 0.35, 0.5],
  chargeVfx: [
    { core: '#ffffff', outer: '#acb9c9', dark: '#667383' },
    { core: '#fffdf0', outer: '#f59e0b', dark: '#b45309' },
    { core: '#fff7ed', outer: '#ea580c', dark: '#9a3412' },
    { core: '#fff1f2', outer: '#dc2626', dark: '#7f1d1d' },
  ],
  slash: [
    { damage: 130, reach: 189, duration: 0.46, hit: 0.34 },
    { damage: 195, reach: 198, duration: 0.56, hit: 0.37 },
    { damage: 315, reach: 213, duration: 0.66, hit: 0.4 },
    { damage: 480, reach: 231, duration: 0.78, hit: 0.43 },
  ],
  opening: { damage: 62, reach: 152, hit: 0.34 },
  tackle: { damage: 52, reach: 91, hit: 0.38 },
  plunge: { damage: 252, reach: 186, groundOffset: 86 },
  judgment: {
    damage: 690,
    reach: 271,
    hit: 0.62,
    strikeSpan: 0.062,
    bladeGrowth: 0.27,
    groundOffset: 338,
    stopScale: 1.45,
  },
} as const;
