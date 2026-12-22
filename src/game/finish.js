import { hunterAction } from '../content/hunter-actions.ts';
import { solo } from './solo.ts';
import { questFailure } from './quests.ts';
import { bossModel } from '../bosses/registry.js';
import { session, withHunter } from './state.js';
import { burst, focusShot } from '../effects/feedback.js';
import { clearInput } from '../input/buffer.js';
import { settleHelmSpirit } from '../hunter/actions.js';
import { setMove } from '../bosses/moves.js';

function finish(killed, captured = false) {
  if (session.mode !== 'play') return;
  session.captured = !!captured;
  const won =
    killed &&
    !questFailure(
      session.soloRun?.quest,
      session.elapsed,
      session.faints,
      session.boss.broken,
      session.captured,
    );
  session.outcome = won ? 'won' : 'lost';
  session.mode = 'ending';
  // Commit before the first cinematic frame. Node matches have no local run.
  if (session.soloRun && session.soloRun === solo.active) solo.settle(session.soloRun, session, session.outcome);
  focusShot(1.18, 0.32);
  session.finishTime = 2.18;
  bossModel().finish(session.boss);
  const settle = () => {
    clearInput();
    settleHelmSpirit(session.player);
    if (session.party && session.player.hp <= 0) return;
    session.player.action = won ? hunterAction.rest : 'hurt';
    session.player.at = 0;
    if (won) session.player.vx = 0;
  };
  if (session.party) {
    for (const member of session.party) withHunter(member, settle);
  } else settle();
  if (killed && session.captured) {
    burst(session.boss.x, session.boss.y - 90, 42, '#ffb6f2', 320);
    setMove('down', 4);
    session.boss.downCause = 'sleep';
  } else if (killed) {
    burst(session.boss.x, session.boss.y - 120, 55, '#ffe890', 460, 'shard');
    setMove('dead', 3);
  } else {
    session.boss.move = 'roar';
    session.boss.t = 0;
    session.boss.d = 2;
  }
}

export { finish };
