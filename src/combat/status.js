import { isHeavy } from './rules.ts';
import { ARMS } from '../content/weapons.ts';
import { weaponEdge } from '../content/balance.ts';
import { max, min } from '../core/math.ts';
import { burst, focusShot, gust, juice, notice, ring, tell } from '../effects/feedback.js';
import { topple } from '../wyvern/brain.js';
import { feedback } from '../game/state.js';
import { act, spend } from '../hunter/actions.js';

function edge(p) {
  return p.sharps[p.weapon];
}
function tiers(p) {
  return edge(p) > 72 ? 3 : edge(p) > 39 ? 2 : edge(p) > 14 ? 1 : 0;
}
function modifyHit(p, b, h, power, k) {
  let part = h.key,
    physical = !['wall', 'trap', 'toxin', 'ride'].includes(k);
  let mod = physical ? [0.62, 0.85, 1, 1.1][tiers(p)] : 1;
  if (p.ward > 0) mod *= 1.25;
  if (b.wound[part] > 0) mod *= part === 'body' ? 1.95 : 1.25;
  if (b.move === 'pant') mod *= 1.14;
  if (physical) {
    let ranged = ['shot', 'spread', 'pierce'].includes(k);
    let id = ranged ? 4 : p.weapon;
    let old = p.sharps[id];
    p.sharps[id] = max(0, old - ARMS[id].wear * weaponEdge.wearRate * (part === 'body' ? 1.35 : 1));
    if (old > 14 && edge(p) <= 14)
      tell(p.weapon === 4 ? 'T  ·  Recoat arrows' : 'T  ·  Sharpen weapon', 2.5);
    if (id === 3 || k === 'bash' || k === 'tackle') {
      b.ko += (part === 'head' ? 1 : 0.29) * power;
      if (b.ko > 655 && b.move !== 'down') {
        b.ko = 0;
        topple(2.7);
        notice('STUN!', 1.07, '#ffee91');
      }
    }
    if (id === 2) {
      b.venom += p.demon ? 14 : 9;
      if (b.venom >= 100) {
        b.venom = 0;
        b.poison = 8;
        notice('POISON', 0.8, '#dda4ff');
      }
    }
    if (id === 5 || k === 'spread') {
      b.shock += k === 'spread' ? 7 : 11;
      if (b.shock >= 132) {
        b.shock = 0;
        b.para = 2.5;
        topple(2.5);
        notice('PARALYSIS', 1, '#bcf9ff');
      }
    }
  }
  // Localized trauma opens a timed wound. The scar persists even after the bonus fades.
  if (k !== 'toxin') {
    b.stain[part] += power;
    b.cut[part] += power;
    if (b.cut[part] >= (part === 'body' ? 550 : 840) && b.wound[part] <= 0) {
      b.cut[part] = 0;
      b.wound[part] = 12;
      p.wounds++;
      tell(part.toUpperCase() + '  ·  Wound exposed', 1.4);
      burst(h.x, h.y, 21, '#ff6a3d', 267, 'shard');
    }
  }
  if (isHeavy(k)) {
    feedback.hitCut = 0.17;
    if (feedback.focus.time < 0.25) focusShot(k === 'wall' ? 0.47 : 0.26, 0.42);
    gust(h.x);
  }
  return power * mod;
}
function afflict(p, b, n, move) {
  if (move === 'fire' || move === 'fireRain') {
    p.burn = 5;
    tell('Burning   ·   Roll twice to clear', 2);
  }
  if (move === 'tail' && !b.broken.tail && b.rage) {
    p.poison = 7;
    tell('Poison   ·   Q to cleanse');
  }
  if (move === 'roar') p.dizzy = 0.91;
  if (move === 'stomp') p.static = 0.83;
  p.buildup += n;
  if (p.buildup > 80) {
    p.buildup = 0;
    p.dizzy = 1.35;
  }
}
function avoid(p, b, n, source) {
  if (p.action === 'mount' || p.action === 'hook') return true;
  if (p.inv > 0) {
    if (p.action === 'roll' && !p.perfect && p.at < 0.185) {
      p.perfect = true;
      p.st = min(100, p.st + 23);
      p.inv = 0.68;
      p.ward = 4;
      p.evades++;
      focusShot(0.48, 0.24);
      p.glint = 0.57;
      notice('PERFECT DODGE', 0.81, '#afffff', 'ATTACK UP');
      burst(p.x, p.y - 52, 28, '#83ffff', 273);
      ring(p.x, p.y - 48, 165, '#80ffff', 0.38);
    }
    return true;
  }
  if (p.action === 'guard' && spend(12)) {
    let perfect = p.at < 0.24;
    p.inv = 0.54;
    p.glint = 0.45;
    ring(p.x + p.f * 40, p.y - 65, 87, '#99ecff', 0.27);
    burst(p.x + p.f * 44, p.y - 57, 26, '#78dfff', 298);
    if (perfect) {
      notice('PERFECT GUARD', 1, '#9fffff');
      act('riposte', 0.43);
      p.ward = 2.5;
      focusShot(0.34, 0.27);
    } else {
      p.x -= p.f * 38;
      juice(p.x, p.y - 57, 4, 0.052, p.f, false);
    }
    return true;
  }
  return false;
}

export { edge, modifyHit, avoid, afflict, tiers };
