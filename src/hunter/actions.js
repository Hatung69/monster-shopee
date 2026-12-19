import { max, min } from '../core/math.ts';
import { burst, dust, tell } from '../effects/feedback.js';
import { ARMS } from '../content/weapons.ts';
import { session } from '../game/state.js';
import { faintDuration } from '../content/balance.ts';
import { clearInput } from '../input/buffer.js';

function equip(p, i) {
  p.weapon = i;
  p.ls = i === 1;
  p.demon = false;
  p.sheathed = false;
  p.combo = p.level = p.chain = p.boostT = p.charge = p.boost = p.queueTime = 0;
  p.inv = max(p.inv, 0.15);
  act('equip', 0.26);
  burst(p.x, p.y - 68, 14, ARMS[i].color, 181);
  tell(ARMS[i].name + '    ·    ' + ARMS[i].art, 1.6);
}
function act(name, duration) {
  let p = session.player;
  p.hits = 0;
  p.action = name;
  p.at = 0;
  p.duration = duration;
  p.struck = false;
  p.pre = false;
}

function faint() {
  const p = session.player;
  clearInput();
  act('faint', faintDuration);
  p.run = p.vx = p.vy = p.trail = 0;
  p.moving = p.sprinting = false;
  p.trace.length = 0;
}

function spend(v) {
  let p = session.player;
  if (p.st < v) return false;
  p.st -= v;
  p.regen = 0.51;
  return true;
}

function roll(dir) {
  let p = session.player;
  if (!spend(24)) return;
  p.perfect = false;
  p.burn = max(0, p.burn - 2.7);
  p.rollF = dir || p.f;
  session.boss.rollHabit =
    p.rollF === session.boss.rollDir ? min(4, (session.boss.rollHabit || 0) + 1) : 1;
  session.boss.rollDir = p.rollF;
  p.inv = 0.37;
  p.level = 0;
  act('roll', 0.47);
  dust(p.x, 11);
}

export { equip, spend, act, faint, roll };
