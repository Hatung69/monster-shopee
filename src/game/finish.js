import { session, withHunter } from './state.js';
import { burst, focusShot } from '../effects/feedback.js';
import { clearInput } from '../input/buffer.js';
import { setMove } from '../wyvern/brain.js';

function finish(won) {
  if (session.mode !== 'play') return;
  session.mode = 'ending';
  focusShot(1.18, 0.32);
  session.finishTime = 2.18;
  session.boss.rainTargets.length = session.boss.fireballs.length = 0;
  const settle = () => {
    clearInput();
    if (session.party && session.player.hp <= 0) return;
    session.player.action = won ? 'rest' : 'hurt';
    session.player.at = 0;
    if (won) session.player.vx = 0;
  };
  if (session.party) {
    for (const member of session.party) withHunter(member, settle);
  } else settle();
  if (won) {
    burst(session.boss.x, session.boss.y - 120, 55, '#ffe890', 460, 'shard');
    setMove('dead', 3);
  } else {
    session.boss.move = 'roar';
    session.boss.t = 0;
    session.boss.d = 2;
  }
}

// Menu actions share state transitions with their keyboard shortcuts.

export { finish };
