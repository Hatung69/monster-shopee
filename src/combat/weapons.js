import { act, spend } from '../hunter/actions.js';
import { burst, crescent, dust, ring, slam, tell } from '../effects/feedback.js';
import { ARMS, ART_RECOVERY, artSeconds, swings } from '../content/weapons.ts';
import { session } from '../game/state.js';
import { shoot } from './bow.js';
import { abs } from '../core/math.ts';
import { strike } from './damage.js';
import { isHeavy, levelOf, releaseLevel } from './rules.ts';

function extraSlash(p) {
  if (p.weapon === 4) {
    act('draw', 1.56);
    return true;
  }
  if (p.y < -2) return false;
  let w = p.weapon;
  p.combo = p.chain > 0 ? (p.combo % 3) + 1 : 1;
  p.chain = w === 3 ? 1.21 : 0.82;
  act(
    w === 2 ? 'twin' : w === 3 ? 'pound' : 'cut',
    w === 2 ? (p.demon ? 0.224 : 0.304) : w === 3 ? (p.combo === 3 ? 0.89 : 0.68) : 0.37,
  );
  return true;
}
function skill(p) {
  if (p.weapon === 2) {
    if (!p.demon && p.st < 18) return tell('Recover stamina');
    p.demon = !p.demon;
    ring(p.x, p.y - 62, 118, '#ff4f71', 0.28);
    burst(p.x, p.y - 69, 24, '#ff447c', 314);
    tell(p.demon ? 'Demon Mode' : 'Normal stance');
    return;
  }
  if (p.weapon === 5) {
    act('guard', 1.45);
    return;
  }
  if (!spend(19)) return;
  if (p.weapon === 4) {
    act('fan', 0.6);
    return;
  }
  act('spin', 1.04);
}
function unleash(p) {
  if (p.artCD > 0) return tell('Art ready in ' + artSeconds(p.artCD));
  if (p.ls && !p.spirit) return tell('Land three slashes to build Spirit');
  if (!spend(28)) return tell('Recover stamina');
  if (p.ls) p.spirit--;
  p.artCD = ART_RECOVERY;
  p.sheathed = false;
  p.level = 3;
  p.f = Math.sign(session.boss.x - p.x) || p.f;
  const { activation, duration } = ARMS[p.weapon];
  act(activation, duration);
  if (p.ls || p.weapon === 3) {
    p.vy = p.ls ? -793 : -652;
    p.y = -1;
    p.inv = 0.47;
  }
  p.glint = 0.34;
  burst(p.x, -51, 21, ARMS[p.weapon].color, 210);
  tell(ARMS[p.weapon].art, 1.1);
}
function weaponStep(p, a, u, dir, dt) {
  if (a === 'fan' || a === 'pierce') {
    if (!p.struck && u > (a === 'fan' ? 0.32 : 0.64)) {
      p.struck = true;
      shoot(p, a === 'fan' ? 'spread' : 'pierce', 3);
    }
    return;
  }
  const data = swings[a];
  if (!data) return;
  let [count, first, amount, reach] = data,
    i = p.hits || 0;
  let vel =
    {
      helm: 236,
      spin: 207,
      meteor: 164,
      dance: 116,
      rush: 185,
      judgment: 38,
      twin: 124,
      cut: 143,
      riposte: 310,
    }[a] || 63;
  if (abs(p.x - session.boss.x) > 230 || dir) p.x += dt * p.f * vel * (u > 0.75 ? 0.36 : 1);
  if (a === 'helm' && u > 0.48 && p.y < 0) p.vy = 1050;
  while (i < count && u >= first + (i * (0.97 - first)) / count) {
    if (a === 'meteor' || a === 'judgment') {
      slam(p.x + p.f * 128, 174);
      p.glint = 0.25;
    }
    if (a === 'dance' || a === 'twin' || a === 'spin') p.combo = (i % 2) + 1;
    if (a === 'rush' && i === 3) p.inv = 0.4;
    let last = i === count - 1;
    strike(
      amount * (p.demon ? 1.28 : 1) * (p.combo === 3 ? 1.36 : 1),
      reach + (p.demon ? 20 : 0),
      !last && isHeavy(a) ? 'arc' : a,
    );
    if (a === 'helm' || a === 'dance')
      crescent(p.x + p.f * 54, p.y - 101 + i * 7, p.f, 137, ARMS[p.weapon].color, 1.6 - i * 0.57, last);
    p.hits = ++i;
  }
}

function startSlash() {
  let p = session.player;
  p.sheathed = false;
  if (p.weapon >= 2 && extraSlash(p)) return;
  if (p.y < -2) {
    act('plunge', 0.73);
    p.vy = 620;
    return;
  }
  if (!p.ls) {
    act('charge', 3);
    p.charge = p.boostT > 0 ? p.boost : 0;
    p.boost = p.boostT = 0;
    p.level = levelOf(p.charge);
  } else {
    p.combo = p.chain > 0 ? (p.combo % 3) + 1 : 1;
    p.chain = 0.97;
    act('slash', p.combo === 3 ? 0.46 : 0.327);
  }
}

function special() {
  let p = session.player;
  p.sheathed = false;
  if (p.weapon >= 2) {
    skill(p);
    return;
  }
  if (!spend(p.ls ? 18 : 14)) return;
  if (p.ls) {
    act('counter', 0.37);
    p.glint = 0.32;
  } else {
    p.boost = [0.24, 0.67, 1.16, 1.19][p.action === 'charge' ? p.level : 0];
    p.boostT = 1.22;
    act('tackle', 0.34);
    p.glint = 0.33;
    p.level = 0;
    dust(p.x, 7);
  }
}

function release() {
  let p = session.player;
  p.level = releaseLevel(p.charge);
  p.combo = 1;
  act('slash', [0.46, 0.56, 0.66, 0.78][p.level]);
}

export { unleash, special, startSlash, release, weaponStep };
