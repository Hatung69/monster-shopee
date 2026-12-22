import { session } from '../game/state.js';
import { createBossState } from '../game/boss-state.ts';

// The gate is always to the left. Breathing, attack anticipation, and spring recoil animate these joints.
function skeleton(b, time) {
  const recoil = b.reaction > 0 ? Math.sin(b.reaction * 34) * b.reaction : 0;
  const breath = Math.sin(time * 2.2);
  const cy = -133 + breath * 2.4 + b.reaction * 10 - recoil * 6;
  const tilt = recoil * 0.14 + Math.sin(time * 1.1) * 0.015;
  const headKick = recoil * 0.26;
  const hx = -83 + recoil * 11,
    hy = cy - 79 - Math.abs(recoil) * 5;
  const tail = Array.from({ length: 11 }, (_, i) => {
    const wave =
      Math.sin(time * 1.9 - i * 0.42) * (1.2 + i * 1.35) +
      (b.reaction > 0 ? Math.sin(b.reaction * 28 - i * 0.55) * b.reaction * (4 + i * 2.1) : 0);
    return {
      x: 68 + i * 31,
      y: -93 + Math.sin(i * 0.4) * 22 + wave,
      r: 64 - i * 3.9,
    };
  });
  const joint = tail.at(-1);
  const angle = -0.24 + 0.14 * Math.sin(time * 1.9 - 5) + recoil * 0.22;
  tail.push({ x: joint.x + 48 * Math.cos(angle), y: joint.y + 48 * Math.sin(angle), r: 49 });
  return {
    air: 0,
    fall: 0,
    cx: 0,
    cy,
    tilt,
    headKick,
    recoil,
    hx,
    hy,
    tail,
    mouth: { x: b.x + hx - 49, y: hy + 23 },
  };
}
export const dummy = {
  create: createBossState,
  skeleton,
  zones() {
    const { x } = session.boss,
      rig = session.rig;
    return [
      ...[-1, 1].map((side) => ({ key: 'body', x: x + side * 55, y: -39, r: 38 })),
      { key: 'body', x, y: rig.cy, r: 99 },
      { key: 'head', x: x + rig.hx, y: rig.hy, r: 73 },
      { key: 'body', x: x + 60, y: rig.cy - 24, r: 42 },
      { key: 'body', x: x - 121, y: rig.cy + 6, r: 32 },
      ...rig.tail.map((t) => ({ key: 'body', x: x + t.x, y: t.y, r: t.r })),
    ];
  },
  head: (rig, offset = 0) => ({ x: session.boss.x + rig.hx, y: rig.hy + offset }),
  spineWaypoints(reverse) {
    const r = session.rig,
      x = session.boss.x;
    const points = [
      { x: x + r.hx - 48, y: r.hy - 35 },
      { x, y: r.hy - 50 },
      { x: x + 80, y: r.cy - 74 },
      ...[r.tail[3], r.tail.at(-1)].map((t) => ({ x: x + t.x, y: t.y - t.r })),
    ];

    return reverse ? points.reverse() : points;
  },
};
