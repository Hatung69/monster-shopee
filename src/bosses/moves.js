import { session } from '../game/state.js';
import { dust, gust, scar } from '../effects/feedback.js';
import { bossModel } from './registry.js';
function topple(t, cause = 'topple') {
  let b = session.boss;
  b.chain = 0;
  b.stagger = 0;
  setMove('down', t);
  b.downCause = cause;
  if (b.y === 0) {
    gust(b.x);
    dust(b.x, 21);
    scar(b.x, 94, false);
  }
}
function setMove(name, seconds) {
  let b = session.boss;
  bossModel().transition?.(b, session.rig, name);
  b.moveSequence = (b.moveSequence ?? 0) + 1;
  b.move = name;
  b.downCause = '';
  b.t = 0;
  b.d = seconds;
  b.done = b.land = false;
  if (session.party) b.hitHunters = [];
  b.from = b.x;
  b.alt = b.y;
  b.target = session.player.x;
  bossModel().interrupt(b);
}

export { topple, setMove };
