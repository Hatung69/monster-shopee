import { bossActions } from '../bosses/behavior.js';
import { session, activeEncounter, feedback } from '../game/state.js';
import { partWear } from './rules.ts';
import { hitstop } from '../content/balance.ts';
import { bossModel, rebuildRig } from '../bosses/registry.js';
import { topple, setMove } from '../bosses/moves.js';
import { burst, notice, focusShot, juice, tell } from '../effects/feedback.js';
import { max } from '../core/math.ts';
import { GOLD } from '../core/colors.js';

export function woundPart(p, b, h, k, power, wound) {
  const part = h.key;
  // Localized trauma opens a timed wound. The scar persists even after the bonus fades.
  if (k !== 'toxin') {
    b.stain[part] += power;
    b.cut[part] += power;
    if (b.cut[part] >= (part === 'body' ? wound.body : wound.other) && b.wound[part] <= 0) {
      b.cut[part] = 0;
      b.woundSpan[part] = b.wound[part] = wound.duration;
      p.wounds++;
      tell(part.toUpperCase() + '  ·  Wound exposed', 1.4);
      burst(h.x, h.y, 21, '#ff6a3d', 267, 'shard');
    }
  }
}
export function damagePart(b, k, amount, profile, x, y) {
  if (Object.hasOwn(b.partHP, k) && !b.broken[k]) {
    b.partHP[k] = max(0, b.partHP[k] - partWear(k, amount, profile));
    if (b.partHP[k] === 0) breakPart(k, x, y);
  }
}
// Short interruptions only apply to explicitly vulnerable grounded attacks.
export function staggerOnHit(b, amount, rules) {
  if (!rules || b.staggerCooldown > 0 || b.y !== 0 || b.move === 'down' || !rules.moves.includes(b.move))
    return;
  b.stagger += amount;
  if (b.stagger < rules.threshold) return;
  b.stagger = 0;
  b.staggerCooldown = rules.cooldown;
  b.chain = 0;
  if (b.comboQueue) b.comboQueue.length = 0;
  setMove('wait', rules.duration);
  notice('STAGGER', 0.55, '#ffdd99');
}

function breakPart(k, x, y) {
  let b = session.boss;
  const { roles, toppleDuration } = activeEncounter().profile;
  bossModel().detachPart(k, b, session.rig);
  b.broken[k] = true;
  bossActions().onBreak?.(b, k);
  if (k === roles.sever) focusShot(0.69, 0.26);
  burst(x, y, 18, k === roles.head ? '#ed9852' : '#774844', 495, 'shard');
  notice(
    k === roles.sever ? k.toUpperCase() + ' SEVERED!' : 'PART BROKEN!',
    1.72,
    GOLD,
    k === roles.sever ? '' : k.toUpperCase(),
  );
  // A simultaneous break must not cancel sleep, stun or an active restraint.
  if (b.move !== 'down' || !['sleep', 'stun', 'paralysis', 'trap'].includes(b.downCause))
    topple(toppleDuration[k]);
  rebuildRig();
  juice(x, y, 20, hitstop.break, session.player.f, true);
  feedback.flash = 0.31;
}
