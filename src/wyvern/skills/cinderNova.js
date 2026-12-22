import {rebuildRig} from '../../bosses/registry.js';
import {topple} from '../../bosses/moves.js';
import {zones} from '../../combat/zones.js';
import {damage} from '../../combat/damage.js';
import { feedback, session } from '../../game/state.js';
import { abs, max } from '../../core/math.ts';
import { notice,focusShot,juice, burst, dust, gust, ring, scar, slam, terrainImpact } from '../../effects/feedback.js';
import { phases } from '../patterns.ts';
import { hitHunters } from '../../bosses/controller.js';

export const cinderNova = {
 onDamage(b,p,hit,amount){
 const k=hit.key;
   if (b.t / b.d < phases.cinderNova.detonate) {
    const coreWeight = k === 'body' || k === 'head' ? 1.35 : 1;
    b.novaDamage = (b.novaDamage ?? 0) + amount * coreWeight;
    if (b.novaDamage >= (b.novaThreshold ?? 950)) {
      b.novaDamage = 0;
      topple(4.2, 'nova');
      rebuildRig();
      const coreZone = zones().find((z) => z.key === 'body') ?? hit;
      notice('CORE SHATTERED!', 1.55, '#8cf6ff', 'CINDER NOVA INTERRUPTED');
      burst(coreZone.x, coreZone.y, 38, '#8cf6ff', 620, 'shard');
      burst(coreZone.x, coreZone.y, 26, '#fff4b0', 510);
      ring(coreZone.x, coreZone.y, 290, '#8cf6ff', 0.45, 0.65);
      ring(coreZone.x, coreZone.y, 190, '#ffffff', 0.34, 0.72);
      focusShot(0.55, 0.25);
      juice(coreZone.x, coreZone.y, 20, 0.14, p.f, true);
      feedback.flash = 0.34;
      damage(coreZone, 420, 'wall', { x: coreZone.x, y: coreZone.y });
    }
  }
 },

  impact(b, p, u, before, dt) {
    const { chargeStart, detonate, range } = phases.cinderNova;
    if (u >= chargeStart && u < detonate) {
      const k = (u - chargeStart) / (detonate - chargeStart);
      feedback.shake = max(feedback.shake, 1.5 + 4.5 * k * k);
      return;
    }
    if (u >= detonate && !b.land) {
      b.land = true;
      gust(b.x);
      slam(b.x, 420);
      scar(b.x, 540, true);
      terrainImpact('fireRain', b.x, 420, true);
      ring(b.x, -42, 1220, '#ff641c', 0.88, 0.18);
      ring(b.x, -86, 920, '#c05cff', 0.78, 0.3);
      ring(b.x, -125, 640, '#fffad0', 0.62, 0.52);
      for (const side of [-1, 1]) {
        dust(b.x + side * 320, 34);
        scar(b.x + side * 340, 220, true);
      }
      burst(b.x, -120, 64, '#ff8e38', 920, 'shard');
      burst(b.x, -160, 40, '#c866ff', 820);
      burst(b.x, -105, 32, '#fff9cc', 740);
      feedback.shake = 28;
      feedback.flare = 0.94;
      feedback.flash = 0.68;
      feedback.impact = { x: b.x, y: -145, power: 28, dir: -b.f };
      hitHunters(b, (h) => abs(h.x - b.x) < range, 58, b.x, 'cinderNova', true);
    }
  },
};
