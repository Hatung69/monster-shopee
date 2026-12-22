import { fallDefaults, fallTiming } from '../../content/maps/falling-objects.ts';
import { handlers, requireHooks } from '../../core/handlers.js';
import { abs, clamp, pow } from '../../core/math.ts';
import { flutterLeaves, gust, notice, slam } from '../../effects/feedback.js';
import { topple } from '../../bosses/moves.js';
import { zones } from '../../combat/zones.js';
import { damage } from '../../combat/damage.js';

function fallingObjects(b, dt, hazards) {
  for (let t of hazards) {
    if (
      t.t < 0 &&
      b.move === (t.trigger ?? fallDefaults.trigger) &&
      b.t / b.d > (t.start ?? fallDefaults.start) &&
      b.t / b.d < (t.end ?? fallDefaults.end) &&
      abs(b.x - t.x) < (t.range ?? fallDefaults.range) &&
      b.f === t.sign
    ) {
      t.t = 0;
      t.y = -343;
      t.hit = false;
      gust(t.x);
      flutterLeaves(t.x, 17, 332);
    }
    if (t.t < 0 || t.t >= fallTiming.duration) continue;
    t.t += dt;
    t.y = -343 + 312 * pow(clamp(t.t / fallTiming.descent), 2);
    if (t.t >= fallTiming.impact && !t.hit) {
      t.hit = true;
      slam(t.x, 156);
      flutterLeaves(t.x, 19, 218);
      if (abs(b.x - t.x) < (t.radius ?? fallDefaults.radius) && b.y > -49 && b.move !== 'buck') {
        topple(t.topple ?? fallDefaults.topple);
        notice(t.sign > 0 ? 'ROCKFALL!' : 'TIMBER!', 1.16, '#daffa3');
        let a = zones().find((q) => q.key === 'body');
        damage(a, t.damage ?? fallDefaults.damage, 'trap');
      }
    }
  }
}

const environments = handlers('environment');
export function registerEnvironment(id, handler) {
  const entry = typeof handler === 'function' ? { update: handler } : handler;
  requireHooks(id, entry, ['update']);
  environments.register(id, entry);
}
registerEnvironment('none', {
  update() {},
  validate(map) {
    if (map.hazards.length) throw new RangeError(map.id + ': hazards require an environment');
  },
});
registerEnvironment('fallingObjects', {
  update: fallingObjects,
  validate(map) {
    if (map.hazards.some((h) => h.sign !== 1 && h.sign !== -1))
      throw new RangeError(map.id + ': invalid falling object direction');
    for (const entry of map.hazards) {
      const h = { ...fallDefaults, ...entry };
      if (
        typeof h.trigger !== 'string' ||
        !h.trigger.length ||
        ![h.start, h.end, h.damage, h.range, h.radius, h.topple].every(Number.isFinite) ||
        h.start < 0 ||
        h.start >= h.end ||
        h.end > 1 ||
        Math.min(h.damage, h.range, h.radius, h.topple) <= 0
      )
        throw new RangeError(map.id + ': invalid falling object parameters');
    }
  },
  create(h) {
    return { ...h, t: -1 };
  },
});
export function checkEnvironment(map) {
  const env = environments.get(map.environment);
  env.validate?.(map);
  return env;
}
export function createHazards(map) {
  const env = checkEnvironment(map);
  return map.hazards.map((definition) => {
    const copy = structuredClone(definition);
    return env.create ? env.create(copy, map) : copy;
  });
}
export function environmentHandler(environment) {
  return environments.get(environment).update;
}
export function environmentHit(b, dt, hazards, environment) {
  environmentHandler(environment)(b, dt, hazards);
}
