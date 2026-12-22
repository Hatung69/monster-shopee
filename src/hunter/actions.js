import { hunterAction } from '../content/hunter-actions.ts';
import {battleReactions} from '../bosses/behavior.js';
import { max, min } from '../core/math.ts';
import { burst, dust, tell } from '../effects/feedback.js';
import { longSword } from '../content/weapons.ts';
import { weaponCard } from '../content/armory.ts';
import { session } from '../game/state.js';
import { hunterConditions, faintDuration, MAX_HP } from '../content/balance.ts';
import { clearInput } from '../input/buffer.js';

function equip(p, i) {
  p.weapon = i;
  p.ls = i === 1;
  p.demon = false;
  p.sheathed = false;
  p.combo = p.level = p.chain = p.boostT = p.charge = p.boost = p.queueTime = 0;
  if (p.inv < 0.15) p.invSpan = p.inv = 0.15;
  act(hunterAction.equip, 0.26);
  const weapon = weaponCard(p);
  burst(p.x, p.y - 68, 14, weapon.color, 181);
  tell(weapon.name + '    ·    ' + weapon.art, 1.6);
}
function act(name, duration) {
  let p = session.player;
  settleHelmSpirit(p);
  p.hits = 0;
  p.action = name;
  p.at = 0;
  p.duration = duration;
  p.struck = false;
  p.pre = false;
}

function settleHelmSpirit(p) {
  if (p.action === hunterAction.helm) {
    p.spirit = longSword.helm.afterSpirit;
    p.spiritHits = 0;
  }
}

function faint() {
  const p = session.player;
  clearInput();
  act(hunterAction.faint, faintDuration);
  p.run = p.vx = p.vy = p.trail = 0;
  p.moving = p.sprinting = false;
  p.trace.length = 0;
}

function reviveHunter(p, spawnX) {
  faint();
  act(hunterAction.rest, 1);
  p.x = spawnX;
  p.y = p.vx = p.vy = p.run = 0;
  p.hp = p.trail = MAX_HP;
  p.st = 100;
  p.inv = p.invSpan = 2;
  p.burn = p.burnClock = p.poison = p.poisonClock = 0;
  p.heal = p.recovery = p.recoveryClock = 0;
  p.dizzy = p.static = p.buildup = 0;
  p.ward = p.wardSpan = p.queueTime = p.regen = 0;
  p.boost = p.boostT = p.combo = p.chain = p.level = p.charge = p.red = 0;
  p.demon = p.sheathed = false;
  p.buffs = {};
  p.debuffs = {};
  p.bomb = null;
}

function spend(v) {
  let p = session.player;
  const discount = Math.min(0.8, Math.max(0, p.buffs?.stamina?.amount ?? 0));
  const cost = v * (1 - discount);
  if (p.st < cost) return false;
  p.st -= cost;
  p.regen = 0.51;
  return true;
}

function roll(dir) {
  let p = session.player;
  if (!spend(24)) return;
  p.perfect = false;
  p.burn = max(0, p.burn - hunterConditions.burn.duration / 2);
  if (!p.burn) p.burnClock = 0;
  p.rollF = dir || p.f;
  battleReactions()?.onRoll?.(session.boss,p);
  p.invSpan = p.inv = 0.37;
  p.level = 0;
  act(hunterAction.roll, 0.47);
  dust(p.x, 11);
}

export { equip, spend, act, faint, reviveHunter, roll, settleHelmSpirit };
