import type { ArmorDefinition, ArmorSet } from '../armor.ts';
import { phaseRules, defaultPhases } from '../phase-rules.ts';
import type { EquipmentSkill } from '../attributes.ts';
import { assertId, type Registry } from './registry.ts';
import { elements, statuses, ailmentStatus } from '../elements.ts';
import type { WeaponCard } from '../weapons/equipment.ts';
import type { Item } from '../items/definitions.ts';
import type { BossProfile, ArenaProfile } from '../encounter-types.ts';
import type { Quest } from '../quests/definitions.ts';
import type { Drop, RewardTable } from '../rewards/definitions.ts';
import type { Recipe } from '../recipes/definitions.ts';

type Pair = { id: string; arena: string; boss: string };
export interface Content {
  weapons: Registry<WeaponCard>;
  armor: Registry<ArmorDefinition>;
  sets: Registry<ArmorSet>;
  items: Registry<Item>;
  monsters: Registry<BossProfile>;
  maps: Registry<ArenaProfile>;
  encounters: Registry<Pair>;
  quests: Registry<Quest>;
  rewards: Registry<RewardTable>;
  recipes: Registry<Recipe>;
  skills: Registry<EquipmentSkill>;
}

function check(ok: unknown, id: string, reason: string): asserts ok {
  if (!ok) throw new RangeError(id + ': ' + reason);
}
function reference<T>(table: Registry<T>, key: string, id: string, kind: string) {
  check(table.has(key), id, 'unknown ' + kind + ' ' + key);
  return table.get(key);
}
const count = (n: number) => Number.isSafeInteger(n) && n > 0;
const natural = (n: number) => n === 0 || count(n);
const positive = (n: number) => Number.isFinite(n) && n > 0;
const nonnegative = (n: number) => n === 0 || positive(n);

function resistance(id: string, values: Record<string, number>, kind: 'element' | 'status') {
  for (const [key, value] of Object.entries(values)) {
    check((kind === 'status' ? statuses : elements).has(key), id, 'unknown resistance ' + key);
    check(Number.isFinite(value) && value >= -1 && value <= 1, id, 'invalid resistance ' + key);
  }
}

export function validateWeapon(w: WeaponCard) {
  const { id, stats, appearance: a } = w;
  check(
    w.name.trim() &&
      count(w.rarity) &&
      positive(stats.attack) &&
      positive(stats.sharpness) &&
      nonnegative(stats.defense) &&
      Math.abs(stats.affinity) <= 100 &&
      Number.isFinite(stats.affinity),
    id,
    'invalid weapon stats',
  );
  check(
    positive(a.scale) && Number.isFinite(a.hue) && a.grip.length === 2 && a.grip.every(Number.isFinite),
    id,
    'invalid appearance',
  );
  for (const key of [a.model, a.effect, a.icon]) assertId(id + ' appearance', key);
  resistance(id, stats.resistances ?? {}, 'element');
  resistance(id, stats.statusResistances ?? {}, 'status');
  if (w.element) {
    reference(elements, w.element.type, id, 'element');
    check(nonnegative(w.element.power), id, 'invalid element power');
  }
  if (w.status) {
    reference(statuses, w.status.type, id, 'status');
    check(nonnegative(w.status.power), id, 'invalid status power');
  }
}

export function validateMonster(m: BossProfile) {
  const id = m.id;
  check(new Set(m.attacks).size === m.attacks.length, id, 'duplicate attack');
  assertId('monster', id);
  check(count(m.stars), id, 'invalid star rating');
  check(
    positive(m.hp) &&
      positive(m.attackSpeed) &&
      positive(m.resistance) &&
      positive(m.energy) &&
      nonnegative(m.agitatedAt ?? 0.75) &&
      (m.agitatedAt ?? 0.75) <= 1 &&
      nonnegative(m.roarInterval) &&
      nonnegative(m.enrageAt) &&
      m.enrageAt <= 1 &&
      nonnegative(m.finalRushAt) &&
      m.finalRushAt <= 1,
    id,
    'invalid monster stats',
  );
  const phase = phaseRules(m.phases);
  check(
    Object.keys(phase).every((key) => Object.hasOwn(defaultPhases, key)) &&
      [
        phase.rageSpeed,
        phase.rushSpeed,
        phase.roarDuration,
        phase.restDuration,
        phase.retreatDuration,
      ].every(positive) &&
      [
        phase.agitationEnergy,
        phase.exhaustionEnergy,
        phase.retreatAt,
        phase.retreatRange,
        phase.fatigueDuration,
      ].every(nonnegative) &&
      phase.retreatAt <= 1 &&
      (!m.phases || phase.exhaustionEnergy < m.energy) &&
      (!m.enrageAt || positive(m.roarInterval)),
    id,
    'invalid phase rules',
  );
  for (const [move, element] of Object.entries(m.attackElements ?? {})) {
    assertId('elemental attack', move);
    check(elements.has(element) && String(element) !== 'none', id, 'invalid attack element');
  }
  for (const part of m.weakParts ?? [])
    check(Object.hasOwn(m.multipliers, part), id, 'unknown weak part ' + part);
  if (m.stagger) {
    const { threshold, decay, duration, cooldown, moves } = m.stagger;
    check(
      positive(threshold) &&
        nonnegative(decay) &&
        positive(duration) &&
        nonnegative(cooldown) &&
        Array.isArray(moves) &&
        moves.length > 0 &&
        new Set(moves).size === moves.length,
      id,
      'invalid stagger rules',
    );
    for (const move of moves) assertId('stagger attack', move);
  }
  for (const [part, values] of Object.entries(m.partStatusResistances ?? {})) {
    check(Object.hasOwn(m.multipliers, part), id, 'unknown resistance part ' + part);
    resistance(id, values, 'status');
  }
  if (m.element) reference(elements, m.element, id, 'element');
  resistance(id, m.resistances ?? {}, 'element');
  resistance(id, m.statusResistances ?? {}, 'status');
  for (const [part, values] of Object.entries(m.partResistances ?? {})) {
    check(Object.hasOwn(m.multipliers, part), id, 'unknown resistance part ' + part);
    resistance(id, values, 'element');
  }
  check(
    positive(m.multipliers.body) &&
      Object.values(m.multipliers).every(positive) &&
      Object.values(m.roles).every((key) => !key || Object.hasOwn(m.multipliers, key)) &&
      (!m.roles.sever || Object.hasOwn(m.breakThreshold, m.roles.sever)) &&
      Object.keys(m.breakThreshold).every(
        (k) =>
          positive(m.multipliers[k]) && positive(m.breakThreshold[k]) && positive(m.toppleDuration[k]),
      ),
    id,
    'Invalid boss parts',
  );
  for (const [name, rule] of Object.entries(m.attackRules ?? {})) {
    assertId(id + ' attack rule', name);
    check(
      positive(rule.durationScale ?? 1) &&
        nonnegative(rule.cost ?? 0) &&
        typeof (rule.disabled ?? false) === 'boolean',
      id,
      'invalid attack rule ' + name,
    );
  }
  for (const name of m.attacks) assertId(id + ' attack', name);
  for (const [move, effect] of Object.entries(m.ailments)) {
    check(Object.hasOwn(ailmentStatus, effect), id, 'invalid ailment ' + move);
  }
}

export function validateMap(a: ArenaProfile) {
  assertId('map', a.id);
  const inside = (x: number) => Number.isFinite(x) && x >= a.left && x <= a.right;
  check(
    Number.isFinite(a.left) &&
      Number.isFinite(a.right) &&
      a.left < a.right &&
      inside(a.hunterSpawn) &&
      inside(a.bossSpawn) &&
      inside(a.hunterSpawn - 3 * a.partySpacing) &&
      inside(a.cameraStart) &&
      nonnegative(a.partySpacing) &&
      a.cameraLeft <= a.cameraStart &&
      a.cameraStart <= a.cameraRight &&
      Number.isFinite(a.cameraLeft) &&
      Number.isFinite(a.cameraRight) &&
      a.hazards.every((h) => inside(h.x)),
    a.id,
    'invalid map bounds or spawn',
  );
}

function validateItem(item: Item, c: Content) {
  const { id, trade, stack } = item;
  check(
    item.name.trim() && item.icon && (item.rarity === undefined || count(item.rarity)),
    id,
    'invalid item',
  );
  if (stack)
    check(
      count(stack.storage) && (stack.pouch === undefined || count(stack.pouch)),
      id,
      'invalid stack',
    );
  if (trade) check(Object.values(trade).every(natural), id, 'invalid price');
  if (item.category === 'material') {
    check(!item.use, id, 'material cannot be used');
    if (item.source === 'monster') reference(c.monsters, item.monsterId, id, 'monster');
    return;
  }
  const { duration, cooldown, effect } = item.use;
  check(
    ['heal', 'flash', 'snare', 'sharpen', 'recoat', 'buff', 'debuff', 'explode', 'cleanse', 'tranq'].includes(
      effect.type,
    ),
    id,
    'unknown use effect',
  );
  check(
    nonnegative(duration) &&
      nonnegative(cooldown) &&
      (item.issued === undefined ||
        (natural(item.issued) && (stack?.pouch === undefined || item.issued <= stack.pouch))),
    id,
    'invalid use or issued count',
  );
  if (effect.type === 'heal') check(positive(effect.amount), id, 'invalid heal');
  if (effect.type === 'snare')
    check(
      (effect.kind === undefined || ['vine', 'shock'].includes(effect.kind)) &&
        (effect.duration === undefined || positive(effect.duration)) &&
        (effect.damage === undefined || nonnegative(effect.damage)),
      id,
      'invalid snare',
    );
  if (effect.type === 'buff')
    check(
      ['attack', 'defense', 'stamina'].includes(effect.stat) &&
        positive(effect.amount) &&
        effect.amount <= 1 &&
        (effect.regenBonus === undefined || (nonnegative(effect.regenBonus) && effect.regenBonus <= 2)) &&
        positive(effect.seconds),
      id,
      'invalid buff',
    );
  if (effect.type === 'debuff')
    check(
      ['boss', 'hunter'].includes(effect.target) &&
        ['attack', 'defense'].includes(effect.stat) &&
        positive(effect.amount) &&
        effect.amount <= 1 &&
        positive(effect.seconds),
      id,
      'invalid debuff',
    );
  if (effect.type === 'explode')
    check(positive(effect.power) && positive(effect.radius), id, 'invalid explosion');
  if (effect.type === 'tranq')
    check(
      positive(effect.power) && positive(effect.radius) && positive(effect.duration),
      id,
      'invalid tranq',
    );
}

function validateDrops(table: RewardTable, c: Content) {
  const { id } = table;
  check(natural(table.gold ?? 0), id, 'invalid gold');
  const monster = reference(c.monsters, table.monsterId, id, 'monster');
  function drops(list: readonly Drop[] = []) {
    for (const d of list) {
      reference(c.items, d.item, id, 'item');
      check(
        count(d.min) && count(d.max) && d.max >= d.min && nonnegative(d.chance) && d.chance <= 1,
        id,
        'invalid drop ' + d.item,
      );
    }
  }
  for (const [part, list] of Object.entries(table.breaks ?? {})) {
    check(Object.hasOwn(monster.breakThreshold, part), id, 'unknown breakable part ' + part);
    drops(list);
  }
  if (table.sever?.length) check(monster.roles.sever, id, 'no severable part');
  for (const list of [
    table.completion,
    table.hunt,
    table.sever,
    table.capture,
    table.bonus,
    table.firstClear,
  ])
    drops(list);
}

function rejectCycles(graph: Map<string, string[]>, kind: string) {
  const done = new Set<string>(),
    path = new Set<string>();
  function visit(id: string) {
    if (done.has(id)) return;
    check(!path.has(id), id, kind + ' cycle');
    path.add(id);
    for (const next of graph.get(id) ?? []) visit(next);
    path.delete(id);
    done.add(id);
  }
  graph.forEach((_, id) => visit(id));
}

function validateRecipes(c: Content) {
  const upgrades = new Map<string, string[]>();
  for (const { id, materials, output, cost, station, upgradeFrom } of c.recipes.all()) {
    check(station === 'smithy' && natural(cost) && materials.length, id, 'invalid recipe');
    const seen = new Set<string>();
    for (const input of materials) {
      const item = reference(c.items, input.id, id, 'material');
      check(
        item.category === 'material' && count(input.quantity) && !seen.has(input.id),
        id,
        'invalid material ' + input.id,
      );
      seen.add(input.id);
    }
    if (output.type === 'weapon') {
      const weapon = reference(c.weapons, output.id, id, 'weapon');
      if (upgradeFrom) {
        const parent = reference(c.weapons, upgradeFrom, id, 'upgrade source');
        check(parent.type === weapon.type, id, 'upgrade changes weapon type');
        upgrades.set(parent.id, [...(upgrades.get(parent.id) ?? []), weapon.id]);
      }
    } else {
      if (output.type === 'armor') {
        const piece = reference(c.armor, output.id, id, 'armor');
        if (upgradeFrom) {
          const parent = reference(c.armor, upgradeFrom, id, 'armor source');
          check(parent.slot === piece.slot && parent.tier < piece.tier, id, 'invalid armor upgrade');
        }
        continue;
      }
      check(!upgradeFrom && output.type === 'item', id, 'invalid recipe output');
      reference(c.items, output.id, id, 'item');
    }
  }
  rejectCycles(upgrades, 'upgrade');
}

export function validateContent(c: Content) {
  for (const skill of c.skills.all()) {
    resistance(skill.id, skill.bonus.resistances ?? {}, 'element');
    resistance(skill.id, skill.bonus.statusResistances ?? {}, 'status');
    const { attack = 0, defense = 0, affinity = 0 } = skill.bonus;
    check(
      nonnegative(attack) && nonnegative(defense) && Number.isFinite(affinity),
      skill.id,
      'invalid skill stats',
    );
  }
  for (const item of c.armor.all()) {
    reference(c.sets, item.set, item.id, 'armor set');
    check(
      ['head', 'chest', 'arms', 'waist', 'legs'].includes(item.slot) &&
        count(item.tier) &&
        nonnegative(item.bonus.defense ?? 0),
      item.id,
      'invalid armor',
    );
    resistance(item.id, item.bonus.resistances ?? {}, 'element');
    resistance(item.id, item.bonus.statusResistances ?? {}, 'status');
    for (const id of item.skills) reference(c.skills, id, item.id, 'armor skill');
  }
  for (const set of c.sets.all()) {
    const slots = new Set(
      c.armor
        .all()
        .filter((item) => item.set === set.id)
        .map((item) => item.slot),
    );
    for (const bonus of set.bonuses) {
      check(count(bonus.pieces) && bonus.pieces <= slots.size, set.id, 'invalid set threshold');
      reference(c.skills, bonus.skill, set.id, 'set skill');
    }
  }
  for (const w of c.weapons.all()) {
    validateWeapon(w);
    for (const skill of w.skills) reference(c.skills, skill, w.id, 'skill');
  }
  for (const m of c.monsters.all()) {
    validateMonster(m);
    if (m.rewardTableId)
      check(
        reference(c.rewards, m.rewardTableId, m.id, 'reward').monsterId === m.id,
        m.id,
        'wrong monster reward',
      );
  }
  for (const a of c.maps.all()) validateMap(a);
  for (const pair of c.encounters.all()) {
    const map = reference(c.maps, pair.arena, pair.id, 'map');
    check(map.kind !== 'training', pair.id, 'training cannot be hunted');
    reference(c.monsters, pair.boss, pair.id, 'monster');
  }
  for (const item of c.items.all()) validateItem(item, c);
  for (const table of c.rewards.all()) validateDrops(table, c);
  const requirements = new Map<string, string[]>();
  for (const q of c.quests.all()) {
    const pair = reference(c.encounters, q.encounterId, q.id, 'encounter');
    check(q.objective.monsterId === pair.boss && count(q.stars), q.id, 'invalid quest target or stars');
    check(
      q.objective.type === 'hunt' || q.objective.type === 'break' || q.objective.type === 'capture',
      q.id,
      'unsupported quest objective',
    );
    check(q.timeLimit === undefined || count(q.timeLimit), q.id, 'invalid time limit');
    check(q.faintLimit === undefined || count(q.faintLimit), q.id, 'invalid faint limit');
    if (q.objective.type === 'break')
      check(
        Object.hasOwn(c.monsters.get(pair.boss).breakThreshold, q.objective.part),
        q.id,
        'unknown objective part',
      );
    if (q.rewardTableId)
      check(
        reference(c.rewards, q.rewardTableId, q.id, 'reward').monsterId === pair.boss,
        q.id,
        'wrong reward target',
      );
    for (const required of q.requirements) reference(c.quests, required, q.id, 'prerequisite');
    requirements.set(q.id, [...q.requirements]);
  }
  rejectCycles(requirements, 'quest');
  validateRecipes(c);
}
