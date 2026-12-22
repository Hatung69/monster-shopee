// Baseline for new species. Override individual conditions in the monster definition.
export const monsterConditions={
  poison: { threshold: 100, increase: 50, decay: 4, grace: 3, duration: 8, damage: 22, interval: 0.5 },
  stunDecay: 8,
  stunDuration: 2.7,
  wound: { body: 550, other: 840, duration: 12, mounted: 15, bodyBonus: 1.95, bonus: 1.25 },
  flash: { duration: 1.56, knockdown: 3.15 },
  trapDuration: 3.5,
  controlResistance: { flash: 0.25, trap: 0.25, minimum: 0.4 },
  stunThreshold: 655,
  stunIncrease: 330,
  paralysis: {
    threshold: 210,
    increase: 105,
    decay: 2.5,
    spread: 7,
    sword: 11,
    duration: 2.5,
  },
};
