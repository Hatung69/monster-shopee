import { catalog } from '../src/content/catalog.ts';
import { armorSets } from '../src/content/armor.ts';
import { ARMS } from '../src/content/weapons.ts';
import { equippedStats, mitigatedDamage } from '../src/combat/attributes.ts';

const warnings = [];
const errors = [];

const weapons = catalog.weapons.all();
const monsters = catalog.monsters.all();
const armor = catalog.armor.all();
const items = catalog.items.all();

console.log('=== Monster Shopee Balance Check ===\n');

// 1. Weapon balance spread
console.log('Weapons:');
const effectivePowers = [];
for (const w of weapons) {
  const critMult = 1 + (w.stats.affinity / 100) * 0.25;
  const elemVal = w.element ? w.element.power : 0;
  const eff = Math.round(w.stats.attack * critMult + elemVal * 0.5);
  effectivePowers.push({ id: w.id, type: w.type, eff, attack: w.stats.attack });
  console.log(
    `  - ${w.id.padEnd(20)} (${w.type.padEnd(11)}) ATK=${String(w.stats.attack).padStart(3)} AFF=${String(w.stats.affinity).padStart(3)}% SHARP=${String(w.stats.sharpness).padStart(3)} ELEM=${w.element ? `${w.element.type}:${w.element.power}` : 'none'.padEnd(8)} EFF=${eff}`,
  );
  if (w.stats.attack <= 0) errors.push(`Weapon ${w.id} has non-positive attack`);
  if (w.stats.sharpness <= 0) errors.push(`Weapon ${w.id} has non-positive sharpness`);
}

const minEff = Math.min(...effectivePowers.map((x) => x.eff));
const maxEff = Math.max(...effectivePowers.map((x) => x.eff));
if (maxEff > minEff * 2.5) {
  warnings.push(`Wide weapon power spread: min=${minEff}, max=${maxEff} (${(maxEff / minEff).toFixed(2)}x)`);
}

// 2. Armor & mitigation curve
console.log('\nArmor Sets:');
for (const set of armorSets) {
  const pieces = armor.filter((p) => p.set === set.id);
  const baseWeapon = weapons[0];
  const setSkills = set.bonuses.filter((b) => pieces.length >= b.pieces).map((b) => b.skill);
  const combined = equippedStats(baseWeapon, pieces, catalog.skills, setSkills).stats;
  const sampleMit = mitigatedDamage(100, combined.defense);
  console.log(
    `  - ${set.id.padEnd(16)} pieces=${pieces.length} DEF=${combined.defense} ATK_bonus=${combined.attack - baseWeapon.stats.attack} AFF=${combined.affinity}% 100dmg->${sampleMit}`,
  );
  if (sampleMit < 15) warnings.push(`Armor set ${set.id} mitigates >85% of raw damage (${sampleMit}/100)`);
}

// 3. Monsters & estimated TTK
console.log('\nMonsters:');
for (const m of monsters) {
  const avgMult =
    Object.values(m.multipliers).reduce((a, b) => a + b, 0) / Object.values(m.multipliers).length;
  // Rough reference DPS for starter weapon (~120 DPS)
  const estTtk = Math.round(m.hp / (120 * avgMult));
  console.log(
    `  - ${m.id.padEnd(22)} HP=${m.hp} avgZone=${avgMult.toFixed(2)} estTTK~${estTtk}s stun=${m.stunThreshold}`,
  );
  if (m.hp < 500) errors.push(`Monster ${m.id} HP too low (${m.hp})`);
}

// 4. Consumables & economy sanity
console.log('\nUsable Pouch Items:');
for (const item of items) {
  if (!item.use || !item.stack?.pouch) continue;
  const buy = item.trade?.buy ?? 0;
  const sell = item.trade?.sell ?? 0;
  console.log(
    `  - ${item.id.padEnd(16)} cat=${item.category.padEnd(10)} pouch=${item.stack.pouch} cd=${item.use.cooldown}s buy=${buy}G sell=${sell}G`,
  );
  if (buy > 0 && sell > buy) errors.push(`Item ${item.id} sell (${sell}) exceeds buy (${buy}) — infinite gold exploit`);
}

// 5. Coverage check for all weapon classes
for (const arm of ARMS) {
  if (!weapons.some((w) => w.type === arm.id)) {
    errors.push(`Weapon type ${arm.id} has no catalog weapon`);
  }
}

if (warnings.length) {
  console.log('\nWarnings:');
  for (const w of warnings) console.log('  [WARN]', w);
}

if (errors.length) {
  console.error('\nBalance Errors:');
  for (const e of errors) console.error('  [ERROR]', e);
  process.exit(1);
}

console.log(
  `\nBalance OK (weapons=${weapons.length}, armor=${armor.length}, monsters=${monsters.length}, warnings=${warnings.length})`,
);
