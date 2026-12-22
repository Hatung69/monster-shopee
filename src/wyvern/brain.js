import { hunterAction } from '../content/hunter-actions.ts';
import { activeEncounter, session } from '../game/state.js';
import { attacks, attackDuration, pickAttack, planCombo } from './patterns.ts';
import { choosePhase } from '../bosses/phases.js';
import { abs, clamp, min, rnd } from '../core/math.ts';
import { notice } from '../effects/feedback.js';

import { topple, setMove } from '../bosses/moves.js';

function canUse(b, move) {
  if (activeEncounter().profile.attackRules?.[move]?.disabled) return false;
  if (move === 'wingBlast' && b.broken.wings) return false;
  if (move === 'infernalTail' && b.broken.tail) return false;
  if (move === 'dive' && b.wingCD > 0) return false;
  if (move === 'cinderNova' && !(b.rage || b.finalRush)) return false;
  return true;
}

// Choose a new intent only after recovery. Once the wind-up locks, the player can evade it.
function chooseMove() {
  const encounter = activeEncounter().profile;
  let p = session.player,
    b = session.boss,
    dist = abs(p.x - b.x),
    behind = (p.x - b.x) * b.f > 66,
    ratio = b.hp / b.max;
  const wasFinal = b.finalRush;
  const shifted = choosePhase(b, p, encounter, ratio, dist);
  if (!wasFinal && b.finalRush && !encounter.attackRules?.cinderNova?.disabled) b.novaQueued = true;
  if (shifted) {
    if (b.comboQueue) b.comboQueue.length = 0;
    return;
  }
  // Signature Ultimate: Cinder Nova triggers right after Last Stand roar or periodically in Enrage/Last Stand.
  const canNova = canUse(b, 'cinderNova') && (b.novaCD ?? 0) <= 0;
  if (canNova && (b.novaQueued || (ratio < 0.46 && dist < 860 && rnd() < (b.finalRush ? 0.42 : 0.22)))) {
    b.novaQueued = false;
    if (b.comboQueue) b.comboQueue.length = 0;
    b.f = p.x < b.x ? 1 : -1;
    attack('cinderNova');
    return;
  }
  if (b.novaQueued) {
    b.novaQueued = false;
    b.f = p.x < b.x ? 1 : -1;
    attack('fireRain');
    return;
  }
  if (
    behind &&
    !encounter.attackRules?.tail?.disabled &&
    dist < (b.broken.tail ? 195 : 430) &&
    !['tail', 'infernalTail'].includes(b.history[0])
  ) {
    if (b.comboQueue) b.comboQueue.length = 0;
    const useInfernal = canUse(b, 'infernalTail') && (b.rage || b.aggressive) && rnd() < 0.55;
    attack(useInfernal ? 'infernalTail' : 'tail');
    return;
  }
  if (behind) {
    setMove('turn', b.rage ? 0.31 : 0.38);
    return;
  }
  b.f = p.x < b.x ? 1 : -1;
  let recent = b.history;
  // Follow an active tactical combo sequence when the next move is still valid.
  while (b.comboQueue?.length) {
    const next = b.comboQueue.shift();
    if (canUse(b, next)) {
      attack(next);
      return;
    }
  }
  if (dist > 960 && b.move !== 'walk' && recent[0] === 'fire') {
    setMove('walk', b.rage ? 0.88 : 1.0);
    return;
  }
  if (b.step++ === 0) {
    attack(dist > 560 ? 'charge' : 'bite');
    return;
  }
  // Reactive follow-up after blowing the Hunter back with Wing Blast.
  if (recent[0] === 'wingBlast' && dist > 330) {
    attack(rnd() < 0.55 ? 'fire' : 'charge');
    return;
  }
  const state = {
    distance: dist,
    brokenTail: b.broken.tail,
    brokenWings: b.broken.wings,
    grounded: b.wingCD > 0,
    healing: p.heal > 0 || p.action === hunterAction.drink,
    sharpening: p.action === hunterAction.hone,
    aggressive: b.aggressive,
    rage: b.rage,
    finalRush: b.finalRush,
    recent,
    attackRules: encounter.attackRules,
  };
  // Use deliberate tactical multi-move combos most of the time, mixed with adaptive picks.
  if (rnd() < (state.healing || state.sharpening ? 0.85 : 0.62)) {
    const seq = planCombo(state, rnd());
    const first = seq.shift();
    if (b.comboQueue) b.comboQueue.push(...seq);
    if (first && canUse(b, first)) {
      attack(first);
      return;
    }
  }
  attack(pickAttack(state, rnd()));
}
function attack(name) {
  const rules = activeEncounter().profile.attackRules;
  // Scripted openers and reactive attacks can bypass the weighted picker.
  if (rules?.[name]?.disabled) name = 'bite';
  const rule = rules?.[name];
  const b = session.boss;
  const duration = attackDuration(
    name,
    b.rage,
    b.finalRush,
    b.broken.head,
    activeEncounter().profile.attackSpeed,
    b.aggressive,
  );
  b.history.unshift(name);
  b.history.length = min(b.history.length, 4);
  b.energy -= rule?.cost ?? attacks[name].cost;
  if (name === 'dive') b.wingCD = b.broken.wings ? 16 : 10;
  if (name === 'cinderNova') {
    b.novaCD = b.finalRush ? 22 : 28;
    b.novaDamage = 0;
    b.novaThreshold = b.finalRush ? 1150 : 950;
    notice('CINDER NOVA', 1.45, '#ffe078', 'BREAK THE HEAT CORE!');
  }
  b.lunge = clamp(abs(b.x - session.player.x) - 247, 69, 302);
  setMove(name, duration * (rule?.durationScale ?? 1));
}

export { topple, setMove, chooseMove, attack };
