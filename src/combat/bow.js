import { zones } from './zones.js';
import {
  activeEncounter,
  controls,
  feedback,
  session,
  hunterMember,
  withHunter,
} from '../game/state.js';
import { abs, cos, sin } from '../core/math.ts';
import { damage } from './damage.js';
import { aimRay, rayInterval, pierceCuts } from './ranged.js';
import { bow } from '../content/weapons.ts';

// Keyboard-only and headless matches retain their forward-facing fallback.
function bowTarget(p) {
  if (controls.keys.aimPoint) return controls.keys.aimPoint;
  const candidates = zones().filter((z) => (z.x - p.x) * p.f > 0);
  const { roles } = activeEncounter().profile;
  const key = controls.keys.w
    ? roles.high
    : controls.keys.s
      ? roles.rear
      : (session.boss.x - p.x) * session.boss.f <= -40
        ? roles.rear
        : roles.head;
  return (
    candidates.find((z) => z.key === key) ||
    candidates.find((z) => z.key === 'body') || { x: p.x + p.f * 650, y: p.y - 92 }
  );
}
function bowSight(p) {
  return p.weapon === 4 && !p.sheathed && ['rest', 'draw', 'loose', 'fan', 'pierce'].includes(p.action);
}

function bowReady(p) {
  return bowSight(p) && p.action !== 'loose' && !p.struck;
}

function pointBow(p, mark) {
  const ray = aimRay(p, mark, bow.originHeight);
  p.f = ray.facing;
  p.aimAngle = ray.pitch;
  return ray;
}

function shoot(p, kind, level) {
  const mark = (kind === 'shot' && controls.keys.releasePoint) || bowTarget(p);
  const ray = pointBow(p, mark);
  const pow = kind === 'pierce' ? bow.piercer.first : kind === 'spread' ? 48 : bow.shotPower[level];
  for (let i = kind === 'spread' ? -2 : 0; i <= (kind === 'spread' ? 2 : 0); i++) {
    const dir = ray.angle + i * bow.spreadStep;
    session.bolts.push({
      x: ray.x,
      y: ray.y,
      dir,
      kind,
      lv: level,
      life: bow.lifetime,
      power: pow,
      hits: new Set(),
      ...(kind === 'pierce' ? { remaining: 0, cuts: 0 } : {}),
      target: mark.key,
      from: p.x,
      aim: mark,
      hunterId: p.id,
    });
  }
  p.x -= cos(ray.angle) * (level * 5 + 5);
  p.glint = 0.11;
  const life = kind === 'pierce' ? 0.56 : kind === 'spread' ? 0.5 : 0.24 + level * 0.075;
  feedback.fx.push({
    type: 'bow',
    move: kind,
    x: ray.x + cos(ray.angle) * 64,
    y: ray.y + sin(ray.angle) * 64,
    angle: ray.angle,
    level,
    life,
    max: life,
  });
}

function arrowHits(x, y, dx, dy, length, bolt) {
  const hits = [];
  for (const zone of zones()) {
    if (bolt?.kind !== 'pierce' && bolt?.hits.has(zone.key)) continue;
    const segment = rayInterval(x, y, dx, dy, zone, zone.r * 0.81);
    if (!segment || segment.distance > length) continue;
    // Only the keyboard fallback selects a specific part.
    if (bolt?.target && bolt.target !== zone.key && bolt.kind !== 'pierce') {
      if (zone.key === activeEncounter().profile.roles.high) continue;
      if (bolt.kind === 'shot' && Math.hypot(bolt.aim.x - x, bolt.aim.y - y) > 66) continue;
    }
    hits.push({ ...zone, ...segment });
  }
  // Keep the order of overlapping parts when a step starts inside both.
  return hits.sort((a, b) => a.entry - b.entry);
}

function projectiles(dt) {
  for (let v of session.bolts) {
    let len = Math.min(dt, v.life) * bow.speed,
      dx = cos(v.dir),
      dy = sin(v.dir);
    v.life -= dt;
    let hits = arrowHits(v.x, v.y, dx, dy, len, v);
    const piercing = v.kind === 'pierce';
    if (piercing) {
      const result = pierceCuts(hits, len, v.remaining ?? 0, bow.piercer.spacing);
      v.remaining = result.remaining;
      hits = result.cuts;
    }
    for (const h of hits) {
      if (session.boss.hp <= 0) break;
      const x = v.x + dx * h.distance;
      const y = v.y + dy * h.distance;
      let power = v.power;
      if (piercing) {
        const index = v.cuts ?? 0;
        if (index) power = bow.piercer.repeat;
        Object.assign(h, { x, y, cutIndex: index, coated: v.hits.has(h.key) });
        v.cuts = index + 1;
        const life = 0.5;
        feedback.fx.push({ type: 'bow', move: 'cut', x, y, angle: v.dir, index, life, max: life });
      }
      v.hits.add(h.key);
      withHunter(hunterMember(v.hunterId), () =>
        damage(h, power * (abs(x - v.from) > bow.effectiveRange ? 0.71 : 1), v.kind, { x, y }),
      );
      if (!piercing) {
        v.life = 0;
        break;
      }
    }
    v.x += dx * len;
    v.y += dy * len;
  }
  session.bolts = session.bolts.filter((v) => v.life > 0);
}

export { shoot, bowTarget, bowSight, bowReady, pointBow, arrowHits, projectiles };
