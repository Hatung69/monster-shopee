import { activeEncounter, feedback, session } from '../../game/state.js';
import { abs, clamp, max } from '../../core/math.ts';
import { terrainImpact, burst, dust, ring, scar } from '../../effects/feedback.js';
import { localPoint } from '../../bosses/point.js';
import { phases } from '../patterns.ts';
import { hitHunters } from '../../bosses/controller.js';
function launchFireRain(b, p, before, u) {
  const { lock, launch, impact, stagger, range, spacing } = phases.fireRain;
  if (before < lock && u >= lock) {
    const target = p.x + clamp(p.run * 0.13, -85, 85);
    const count = b.finalRush ? 7 : b.rage ? 5 : 3;
    const gap = b.finalRush ? 174 : spacing;
    const step = b.finalRush ? 0.038 : stagger;
    const width = (count - 1) * gap;
    const arena = activeEncounter();
    const left = clamp(target - width * 0.5, arena.left + range, arena.right - range - width);
    const lockedAt = session.time - (b.t - b.d * lock);
    b.rainTargets = Array.from({ length: count }, (_, i) => left + i * gap)
      .sort((a, b) => abs(a - target) - abs(b - target))
      .map((x, i) => ({ x, lockedAt, impactAt: lockedAt + b.d * (impact - lock + i * step) }));
  }
  if (before >= launch || u < launch) return;
  const mouth = session.rig.mouth;
  const { x, y } = localPoint(mouth.x, mouth.y);
  for (const [i, target] of b.rainTargets.entries()) {
    b.fireballs.push({
      ...target,
      fromX: x,
      fromY: y,
      launchedAt: session.time,
      lift: 317 + i * 32,
    });
  }
  b.fireballs.sort((a, b) => a.impactAt - b.impactAt);
  b.rainTargets.length = 0;
  ring(x, y, 126, '#ffb558', 0.34, 0.72);
  burst(x, y, 22, '#ff993c', 440);
  if (b.rage) {
    ring(x, y, 152, '#b84dff', 0.38, 0.66);
    burst(x, y, 14, '#c062ff', 390);
  }
  feedback.shake = max(feedback.shake, 7);
}

export function landFireballs(b) {
  const { range, damage } = phases.fireRain;
  while (b.fireballs.length && session.time >= b.fireballs[0].impactAt) {
    const { x } = b.fireballs.shift();
    scar(x, range * 1.25, true);
    terrainImpact('fireRain', x, range * 1.38, b.rage);
    ring(x, -6, range * 2.15, '#ff8e38', 0.48, 0.2);
    ring(x, -14, range * 1.45, '#fff0a4', 0.34, 0.38);
    dust(x, 16);
    burst(x, -14, 26, '#ff7127', 470, 'shard');
    burst(x, -24, 14, '#ffe17a', 360);
    if (b.rage) {
      ring(x, -10, range * 2.35, '#b646ff', 0.52, 0.24);
      burst(x, -26, 16, '#c25eff', 410);
    }
    feedback.shake = max(feedback.shake, 12);
    hitHunters(b, (h) => abs(h.x - x) < range && h.y > -104, damage, x, 'fireRain');
    if (session.mode !== 'play') return;
  }
}

export const fireRain = {
  impact(b, p, u, before, dt) {
    launchFireRain(b, p, before, u);
  },
};
