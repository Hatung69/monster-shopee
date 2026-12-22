import { arenaView } from '../game/arena.js';
import { bossView } from '../bosses/views.js';
import { hunterPortrait } from '../world/arenas/verdant/forest-title.js';
import { session, viewport } from '../game/state.js';
import { end, icon, save } from '../core/canvas.js';
import { blaze, bloom } from '../wyvern/flames.js';

const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

// The button covers the roots of both plumes. Leave the label and the gear row clear.
function huntFire() {
  save(50, 0, 0, 100 / 480);
  for (const side of [-1, 1]) {
    save(0, 0, 0, side, 1);
    const seed = 4 + side * 2;
    bloom(141, 86, 106, 69, 0, 0.91);
    blaze(165, 89, 0.57, seed, 0.86, 0.48);
    blaze(142, 68, 0.41, seed + 2, 0.76, 0.32);
    if (!viewport.lowFX) {
      blaze(183, 95, 0.36, seed + 1, 0.72, 0.64);
      blaze(116, 65, 0.28, seed + 3, 0.66, 0.47);
    }
    end();
  }
  bloom(0, 122, 225, 27, 0, 0.72 + 0.13 * Math.sin(session.time * 4));
  end();
}

export function villagePreviews() {
  if (viewport.titlePage === 'armory') {
    hunterPortrait();
    return;
  }
  if (viewport.titlePage !== 'board') return;
  const terrain = arenaView();
  const { titleBoss } = bossView();
  if (!reducedMotion?.matches) icon('huntFire', huntFire);
  icon('bossArt', () => {
    terrain.preview?.(84);
    save(43, 68, 0, 0.094);
    titleBoss();
    end();
  });
}

export function titleScene() {
  const terrain = arenaView();
  const { titleBoss } = bossView();
  terrain.title(titleBoss);
  if (viewport.titlePage === 'board') villagePreviews();
}
