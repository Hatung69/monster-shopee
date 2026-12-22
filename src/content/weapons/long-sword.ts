const katanaAngle = 0.673;
const katanaScale = 0.592;
export const longSword = {
  model: { angle: katanaAngle, scale: katanaScale },
  // Tip at (800, 38) relative to the grip at (599, 257), in the drawn model's axes.
  bladeTip: {
    x: katanaScale * (201 * Math.cos(katanaAngle) + 219 * Math.sin(katanaAngle)),
    y: katanaScale * (201 * Math.sin(katanaAngle) - 219 * Math.cos(katanaAngle)),
  },
  trailLife: 0.28,
  palette: [
    { core: '#f5fbff', mid: '#b7d5e6', rim: '#748fae', shadow: '#30476c' },
    { core: '#ffffff', mid: '#dcedfa', rim: '#91b7d3', shadow: '#3b688c' },
    { core: '#fffdf0', mid: '#ffe25c', rim: '#ee9c24', shadow: '#ad4e15' },
    { core: '#fff1ee', mid: '#ff7c82', rim: '#f13655', shadow: '#92244c' },
  ],
  roundslash: { hit: 0.29, shakeScale: 0.82 },
  iai: { duration: 0.43, dashEnd: 0.34, dashDistance: 118, screenCutTime: 0.2 },
  plunge: { damage: 158, reach: 162, groundOffset: 56 },
  helm: { dive: 0.48, diveSpan: 0.095, diveSpeed: 1560, afterSpirit: 1 },
} as const;
