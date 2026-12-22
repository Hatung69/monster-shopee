import { phaseRules } from '../content/phase-rules.ts';
import { gust, notice } from '../effects/feedback.js';
import { setMove } from './moves.js';
// Resolve health transitions before exhaustion or the normal attack roll.
export function choosePhase(b, p, encounter, ratio, dist) {
  const rules = phaseRules(encounter.phases);
  if (ratio < (encounter.agitatedAt ?? 0.75) && !b.aggressive) {
    b.aggressive = true;
    b.energy += rules.agitationEnergy;
    gust(b.x);
    notice('AGITATED', 0.95, '#ffca6a');
  }
  if (ratio < encounter.finalRushAt && !b.finalRush) {
    b.finalRush = true;

    b.energy = encounter.energy;
    b.roarCD = 0;
  }
  if (encounter.enrageAt > 0 && ratio <= encounter.enrageAt && (!b.rage || b.roarCD <= 0)) {
    b.rage = true;
    b.roarCD = encounter.roarInterval;
    const roarSpeed = encounter.attackSpeed * (b.finalRush ? rules.rushSpeed : rules.rageSpeed);
    setMove('roar', rules.roarDuration / roarSpeed);
    return true;
  }
  if (b.energy <= rules.exhaustionEnergy) {
    b.energy = encounter.energy;
    b.tired = rules.fatigueDuration;
    if (ratio < rules.retreatAt && dist < rules.retreatRange) {
      setMove('retreat', rules.retreatDuration);
      b.f = p.x < b.x ? 1 : -1;
    } else setMove('pant', rules.restDuration);
    notice('EXHAUSTED', 1.14, '#99fff2');
    return true;
  }

  return false;
}
