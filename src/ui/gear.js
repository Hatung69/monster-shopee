import { catalog } from '../content/catalog.ts';
import { armorSlots, progression } from '../content/armor.ts';
import { equippedStats } from '../combat/attributes.ts';
import { equippedWeapon } from '../game/profile.ts';
import { armorSetup, hunterRank, masteryLevel } from '../game/gear.ts';
import {
  createEquipmentSlot,
  createProgressBar,
  createSkillBadge,
  createStatComparison,
} from './components.js';

function skillName(id) {
  const { name, bonus } = catalog.skills.get(id);
  const stats = [
    bonus.attack && 'ATK +' + bonus.attack,
    bonus.defense && 'DEF +' + bonus.defense,
    bonus.affinity && 'Affinity +' + bonus.affinity + '%',
    ...Object.entries(bonus.resistances ?? {}).map(
      ([key, value]) => key + ' RES ' + Math.round(value * 100) + '%',
    ),
    ...Object.entries(bonus.statusResistances ?? {}).map(
      ([key, value]) => key + ' RES ' + Math.round(value * 100) + '%',
    ),
  ].filter(Boolean);
  return (name ?? id) + ' (' + stats.join(', ') + ')';
}
function armorInfo(piece) {
  return ['DEF +' + piece.bonus.defense, ...piece.skills.map(skillName)].join('  ·  ');
}

export function showGear({ p, panel, balance, row, button, text }) {
  const { pieces, sets, setSkills } = armorSetup(p);
  const weapon = equippedWeapon(p);
  const { stats } = equippedStats(weapon, pieces, catalog.skills, setSkills);
  const mastery = p.mastery[weapon.type] ?? 0;
  balance.textContent =
    'HR ' +
    hunterRank(p) +
    '   ·   ' +
    weapon.name +
    '   ·   Mastery ' +
    masteryLevel(p, weapon.type) +
    ' (' +
    (mastery % progression.clearsPerMastery) +
    '/' +
    progression.clearsPerMastery +
    ')';
  panel.append(
    createProgressBar({
      label: weapon.name + ' Mastery Lv.' + masteryLevel(p, weapon.type),
      value: mastery % progression.clearsPerMastery,
      max: progression.clearsPerMastery,
    }),
  );
  panel.append(
    text(
      'small',
      [
        'ATK ' + stats.attack,
        ...(weapon.element ? [weapon.element.type.toUpperCase() + ' +' + weapon.element.power] : []),
        'DEF ' + stats.defense,
        'Affinity ' + stats.affinity + '%',
        'Fire RES ' + Math.round((stats.resistances?.fire ?? 0) * 100) + '%',
        'Burn RES ' + Math.round((stats.statusResistances?.burn ?? 0) * 100) + '%',
      ].join('  ·  '),
    ),
  );
  for (const set of sets) {
    const badges = document.createElement('div');
    badges.className = 'ui-skill-list';
    for (const b of set.bonuses) {
      badges.append(
        createSkillBadge({
          name: `${set.name} (${set.count}/${b.pieces}) · ${skillName(b.skill)}`,
          active: set.count >= b.pieces,
          detail: skillName(b.skill),
        }),
      );
    }
    panel.append(badges);
  }
  if (!p.ownedArmor.length)
    panel.append(text('small', 'No armor yet. Forge Cinder gear at the Smithy.'));
  for (const slot of armorSlots) {
    for (const piece of catalog.armor
      .all()
      .filter((piece) => piece.slot === slot && p.ownedArmor.includes(piece.id))) {
      const wearing = p.armor[slot] === piece.id;
      const line = row(piece.name, armorInfo(piece));
      line.setAttribute('data-equipped', String(wearing));
      const equipCard = createEquipmentSlot({
        slotLabel: slot,
        name: piece.name,
        rarity: piece.set ? 3 : 2,
        equipped: wearing,
        detail: armorInfo(piece),
      });
      line.replaceChildren(equipCard);
      button(line, wearing ? 'remove' : 'wear', piece.id, wearing ? 'Remove' : 'Equip');
    }
  }
  for (let i = 1; i <= progression.loadoutSlots; i++) {
    const saved = p.loadouts[i];
    const line = row(
      'Loadout ' + i,
      saved
        ? [
            catalog.weapons.get(saved.weapon).name,
            ...Object.values(saved.armor).map((id) => catalog.armor.get(id).name),
          ].join(' · ')
        : 'Empty',
    );
    button(line, 'saveSet', String(i), saved ? 'Overwrite' : 'Save');
    button(line, 'loadSet', String(i), 'Load');
  }
}

export function showSmithy({ p, panel, row, button, text }) {
  for (const recipe of catalog.recipes.all()) {
    if (recipe.output.type === 'item') continue;
    const armor = recipe.output.type === 'armor';
    const owned = armor ? p.ownedArmor : p.ownedWeapons;
    if (recipe.upgradeFrom && !owned.includes(recipe.upgradeFrom)) continue;
    const items = armor ? catalog.armor : catalog.weapons;
    const item = items.get(recipe.output.id);
    const info = !('stats' in item)
      ? armorInfo(item)
      : 'ATK ' +
        item.stats.attack +
        (item.element ? '  ·  ' + item.element.type.toUpperCase() + ' +' + item.element.power : '');
    const parent = recipe.upgradeFrom
      ? items.get(recipe.upgradeFrom).name
      : !('stats' in item)
        ? ''
        : catalog.weapons.get(p.equipped[item.type]).name;
    const line = row(item.name, (parent ? parent + ' → ' : '') + info);
    if ('stats' in item) {
      const current = catalog.weapons.get(p.equipped[item.type]);
      line.children[0].append(createStatComparison(current.stats, item.stats));
    } else {
      const currentPiece = p.armor[item.slot] ? catalog.armor.get(p.armor[item.slot]) : null;
      line.children[0].append(
        createStatComparison(
          { defense: currentPiece?.bonus.defense ?? 0 },
          { defense: item.bonus.defense },
        ),
      );
    }
    const details = recipe.materials.map(
      (m) => catalog.items.get(m.id).name + '  ' + (p.box[m.id] ?? 0) + ' / ' + m.quantity,
    );
    if (!owned.includes(item.id)) line.children[0].append(text('small', details.join('   ·   ')));
    button(
      line,
      'forge',
      recipe.id,
      owned.includes(item.id)
        ? 'Owned'
        : (recipe.upgradeFrom ? 'Upgrade' : 'Forge') + '  ' + recipe.cost + ' G',
    );
  }
  panel.append(text('small', 'Upgrades keep the original. Equip your gear in the Armory.'));
}
