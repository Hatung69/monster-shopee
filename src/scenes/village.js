import { groundShadow } from '../world/village/art.js';
import { $, c, save, end, oval, path, halo } from '../core/canvas.js';
import { villageMap } from '../content/village.ts';
import { viewport } from '../game/state.js';
import { avatar, village, currentView, footprints, highlights } from '../game/village.js';
import { streetLife } from '../world/village/life.js';
import { hunter } from '../hunter/draw.js';
import { groundAt, hunterScale } from '../village/model.ts';
import { paintStreet } from '../world/village.js';
import { sunlight } from '../world/village/sky.js';
import { foreground, canopyShade } from '../world/village/land.js';

const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

// Smooth, organic sunlit dust puffs kicked up while running or braking.
function dustTrail(time) {
  for (const step of footprints) {
    const u = (time - step.time) / 0.42;
    if (u < 0 || u >= 1) continue;
    const ease = 1 - (1 - u) ** 2;
    save(step.x, step.y, 0, step.direction, 1);
    const count = step.burst ? 6 : 4;
    for (let i = 0; i < count; i++) {
      const spread = (i + 0.5) / count;
      const px = -ease * (16 + i * 7.5);
      const py = -2 - ease * (7 + (i % 3) * 6.5) + u * u * 3;
      const rx = (3.2 + ease * (6.5 + (i % 2) * 3)) * (1 - u * 0.25);
      const ry = rx * 0.62;
      c.globalAlpha = (step.burst ? 0.45 : 0.36) * (1 - u) ** 1.65 * (0.7 + 0.3 * spread);
      const puff = c.createRadialGradient(px, py, 0, px, py, rx);
      puff.addColorStop(0, '#fff2cf');
      puff.addColorStop(0.65, '#e8c488aa');
      puff.addColorStop(1, '#d8aa6a00');
      oval(px, py, rx, ry, puff);
    }
    end();
  }
}

// Subtle golden destination beacon on the cobblestones when click-to-walking to a distant station.
function walkBeacon(view, time, still) {
  const dest = village.destination;
  if (!dest || village.nearby === dest) return;
  if (dest.x < view.left - 40 || dest.x > view.left + view.span + 40) return;
  const y = groundAt(dest.x);
  const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(time * 5.2);
  save(dest.x, y);
  oval(
    0,
    0,
    26 + pulse * 6,
    6.2 + pulse * 1.4,
    null,
    `rgba(255, 224, 118, ${0.72 - pulse * 0.35})`,
    1.8,
  );
  oval(0, 0, 14, 3.6, 'rgba(255, 214, 92, 0.35)');
  const bob = still ? 0 : Math.sin(time * 4.5) * 4;
  save(0, -18 + bob);
  path('M-8 -6L0 2L8 -6L8 -1L0 7L-8 -1Z', '#ffe88a', '#6a3319', 1.4);
  end();
  end();
}

function showSpeech(view, bark) {
  const speech = $('vSpeech');
  if (!bark?.text) {
    if (!speech.hidden) speech.hidden = true;
    return;
  }
  if (speech.textContent !== bark.text) speech.textContent = bark.text;
  const x = (100 * (bark.x - view.left)) / view.span;
  speech.style.setProperty('--speaker-x', x.toFixed(3) + '%');
  speech.style.top = ((100 * bark.y) / villageMap.height).toFixed(3) + '%';
  speech.style.opacity = String(Math.min(1, bark.alpha * 2));
  if (speech.hidden) speech.hidden = false;
}

export function villageScene() {
  const view = currentView();
  const { x, facing, time } = village;
  const still = reducedMotion?.matches;
  const animT = still ? 0 : time;

  save(-view.left * view.scale, 0, 0, view.scale);
  paintStreet(view, time, viewport.lowFX, still, highlights);
  if (!viewport.lowFX) canopyShade(view, animT);

  // Rear promenade NPCs + proximity barks (cleanly behind the playable Hunter).
  showSpeech(view, streetLife(view, animT, village, false, viewport.lowFX));
  walkBeacon(view, animT, still);

  // Playable Hunter grounded cleanly on the elevated cobblestone terrace.
  const y = groundAt(x);
  const scale = hunterScale();
  const shadowScale = scale / 0.64;
  groundShadow(x + 5 * shadowScale, y, 37 * shadowScale, 8 * shadowScale, 0.25);
  groundShadow(x, y - 1.5, 24 * shadowScale, 5.6 * shadowScale, 0.46);

  if (!still && !viewport.lowFX) dustTrail(time);

  // Subtle warm village sunlight harmony around the Hunter so the sprite sits naturally in the world.
  if (!viewport.lowFX) {
    save(x, y - 48 * scale);
    c.globalCompositeOperation = 'lighter';
    halo(0, 0, 52 * shadowScale, '#ffe69e', 0.09);
    end();
  }

  save(x, y, 0, scale * facing, scale);
  hunter(avatar);
  end();

  // Front street pets on their own unobstructed lane near the cliff edge.
  streetLife(view, animT, village, true, viewport.lowFX);

  // Verdant Hollow-style swaying foreground cliff grass/ferns + framing trees ONLY at map ends.
  foreground(view, animT, viewport.lowFX);

  // Volumetric sunlight shafts, petals, pollen motes, butterflies, and soft framing vignette.
  sunlight(view, animT, viewport.lowFX);
  end();
}
