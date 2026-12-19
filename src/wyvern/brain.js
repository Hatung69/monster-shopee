import { encounter } from '../content/balance.ts';
import { attacks, attackDuration, pickAttack } from './patterns.ts';
import { session } from '../game/state.js';
import { dust, gust, notice, scar } from '../effects/feedback.js';
import { abs, clamp, min, rnd } from '../core/math.ts';

function topple(t) {
  let b = session.boss;
  b.chain = 0;
  setMove('down', t);
  if (b.y === 0) {
    gust(b.x);
    dust(b.x, 21);
    scar(b.x, 94, false);
  }
}
function setMove(name, seconds) {
  let b = session.boss;
  b.move = name;
  b.t = 0;
  b.d = seconds;
  b.done = b.land = false;
  if (session.party) b.hitHunters = [];
  b.from = b.x;
  b.alt = b.y;
  b.target = session.player.x;
  b.scorch = 0;
  b.rainTargets.length = 0;
}

// Choose a new intent only after recovery. Once the wind-up locks, the player can evade it.
function chooseMove() {
  let p = session.player,
    b = session.boss,
    dist = abs(p.x - b.x),
    behind = (p.x - b.x) * b.f > 66,
    ratio = b.hp / b.max;
  if (ratio < 0.75 && !b.aggressive) {
    b.aggressive = true;
    b.energy += 12;
    gust(b.x);
  }
  if (ratio < encounter.finalRushAt && !b.finalRush) {
    b.finalRush = true;
    b.energy = encounter.energy;
    b.roarCD = 0;
  }
  if (ratio <= encounter.enrageAt && (!b.rage || b.roarCD <= 0)) {
    b.rage = true;
    b.roarCD = encounter.roarInterval;
    setMove('roar', 2.25 / encounter.attackSpeed);
    return;
  }
  if (b.energy <= 8) {
    b.energy = encounter.energy;
    b.tired = 3.18;
    if (ratio < 0.26 && dist < 580) {
      setMove('retreat', 1.2);
      b.f = p.x < b.x ? 1 : -1;
    } else setMove('pant', 2.42);
    notice('EXHAUSTED', 1.14, '#99fff2');
    return;
  }
  if (behind && dist < 365 && !b.broken.tail && b.history[0] !== 'tail') {
    attack('tail');
    return;
  }
  if (behind) {
    setMove('turn', 0.45);
    return;
  }
  b.f = p.x < b.x ? 1 : -1;
  let recent = b.history;
  if (dist > 760 && b.move !== 'walk' && (b.broken.wings || recent[0] === 'fire')) {
    setMove('walk', 1.24);
    return;
  }
  if (b.step++ === 0) {
    attack('bite');
    return;
  }
  attack(
    pickAttack(
      {
        distance: dist,
        brokenTail: b.broken.tail,
        grounded: b.broken.wings || b.wingCD > 0,
        healing: p.heal > 0 || p.action === 'drink',
        finalRush: b.finalRush,
        recent,
      },
      rnd(),
    ),
  );
}
function attack(name) {
  const b = session.boss;
  const duration = attackDuration(name, b.rage, b.finalRush, b.broken.head);
  b.history.unshift(name);
  b.history.length = min(b.history.length, 4);
  b.energy -= attacks[name].cost;
  if (name === 'dive') b.wingCD = 10;
  b.lunge = clamp(abs(b.x - session.player.x) - 247, 69, 302);
  setMove(name, duration);
}

export { topple, setMove, chooseMove, attack };
