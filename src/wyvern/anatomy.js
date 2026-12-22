import { session } from '../game/state.js';
import { mix, min } from '../core/math.ts';
import { localPoint } from '../bosses/point.js';
import {
  noseMount,
  headScaleMounts,
  hornMounts,
  lostHeadScale,
  skeleton,
  headTransform,
} from './skeleton.js';
import { createWyvern } from './actor.ts';
function zones() {
  let p = session.rig,
    A = [];
  function z(key, x, y, r) {
    A.push({ ...localPoint(x, y), key, r });
  }
  const cheek = p.headPoint(-39, 0);
  const brow = p.headPoint(5, -39);
  const snout = p.headPoint(-94, 4 + 15 * Math.sin(p.jaw));
  z('head', cheek.x, cheek.y, 60);
  z('head', brow.x, brow.y, 47);
  z('head', snout.x, snout.y, 30);
  if (!session.boss.broken.head) {
    const { base, tip } = p.nose;
    for (const t of [0.18, 0.49, 0.75, 0.95])
      z('head', mix(base.x, tip.x, t), mix(base.y, tip.y, t), mix(24, 11, t));
  }
  for (let w of p.wings) {
    z('wings', w.elbow.x, w.elbow.y, 75);
    z('wings', w.wrist.x, w.wrist.y, 64);
    z('wings', w.base.x + 22, w.base.y - 24, 71);
    for (let i = 1; i < 5; i++)
      z('wings', mix(w.wrist.x, w.tips[i].x, 0.62), mix(w.wrist.y, w.tips[i].y, 0.62), 70);
    z('wings', mix(w.wrist.x, w.tips[0].x, 0.79), mix(w.wrist.y, w.tips[0].y, 0.79), 39);
  }
  for (let k = 1; k < p.tail.length; k++) {
    let a = p.tail[k];
    z(session.boss.broken.tail ? 'body' : 'tail', a.x, a.y, a.w + 29);
  }
  z('body', p.cx, p.cy, 104);
  z('body', p.cx - 123 * (1 - (p.front ?? 0)), p.cy - 6, 59);
  z('body', p.neck[3].x, p.neck[3].y, 48);
  for (const leg of Object.values(p.legs)) {
    const { shoulder, knee, ankle, foot, far } = leg;
    z('body', mix(shoulder.x, knee.x, 0.54), mix(shoulder.y, knee.y, 0.54), far ? 43 : 53);
    z('body', knee.x, knee.y, far ? 34 : 42);
    z('body', mix(knee.x, ankle.x, 0.64), mix(knee.y, ankle.y, 0.64), far ? 33 : 39);
    z('body', foot.x - 10, foot.y - 18, 30);
  }
  return A;
}

// Snapshot the attached geometry before the break replaces the rig.
function detachPart(k, b, rig) {
  const debris = (x, y, vx, vy, r = 0) => ({
    ...localPoint(x, y),
    vx: vx * b.f,
    vy,
    r,
    f: b.f,
    landed: false,
  });
  if (k === 'head') {
    for (const [i, horn] of hornMounts.entries()) {
      const { x, y } = rig.headPoint(horn.x, horn.y);
      session.partDebris.push({
        ...debris(x, y, i ? 126 : -157, -340 - 52 * i, rig.ang + horn.angle),
        kind: 'horn',
        scale: 1.12 * horn.scale,
        spin: i ? 6.8 : -8.2,
      });
    }
    const nose = rig.headPoint(noseMount.x, noseMount.y);
    session.partDebris.push({
      ...debris(nose.x, nose.y, -238, -302, rig.ang),
      kind: 'noseHorn',
      scale: 1.12,
      spin: -6.2,
    });
    const scale = headScaleMounts[lostHeadScale];
    const pt = rig.headPoint(scale.x, scale.y);
    session.partDebris.push({
      ...debris(pt.x, pt.y, -94, -252, rig.ang + scale.angle),
      kind: 'headScale',
      scale: 1.12 * scale.scale,
      spin: -9.3,
    });
  } else if (k === 'wings') {
    const wing = rig.wings[1];
    const x = mix(wing.base.x, wing.tips[0].x, 0.47);
    const y = mix(wing.base.y, wing.tips[0].y, 0.47);
    const offset = (p) => ({ x: p.x - x, y: p.y - y });
    session.partDebris.push({
      ...debris(x, y, 88, -235),
      kind: 'wing',
      spin: 3.9,
      model: {
        base: offset(wing.base),
        elbow: offset(wing.elbow),
        wrist: offset(wing.wrist),
        tips: wing.tips.map(offset),
        far: wing.far,
      },
    });
  } else {
    const a = rig.tail[3];
    session.partDebris.push({
      ...debris(a.x, a.y, 175, -430),
      kind: 'tail',
      spin: 7.1,
      points: rig.tail.slice(3).map((q) => ({ x: q.x - a.x, y: q.y - a.y, w: q.w })),
    });
  }
}

function spineWaypoints(reverse) {
  const rig = session.rig;
  const head = rig.headPoint(-24, -46);
  const tailEnd = rig.tail[min(rig.tail.length - 1, session.boss.broken.tail ? 2 : 5)];
  const pts = [
    localPoint(head.x, head.y),
    localPoint(rig.neck[2].x, rig.neck[2].y - 34),
    localPoint(rig.cx + 12, rig.cy - 86),
    localPoint(rig.tail[1].x, rig.tail[1].y - 44),
    localPoint(tailEnd.x, tailEnd.y - 32),
  ];
  return reverse ? pts.reverse() : pts;
}

export const wyvern = {
  validate(profile) {
    for (const key of ['head', 'wings', 'tail']) {
      if (!Object.hasOwn(profile.breakThreshold, key))
        throw new RangeError(profile.id + ': missing wyvern part ' + key);
    }
  },
  create: createWyvern,
  skeleton,
  zones,
  detachPart,
  spineWaypoints,
  grip: (rig) => localPoint(rig.cx - 66, rig.cy - 41),
  head: (rig, offset = 0) => localPoint(rig.hx, rig.hy + offset),
  restore(rig) {
    rig.headPoint = headTransform(rig.hx, rig.hy, rig.ang, rig.front);
  },
  serialize({ headPoint, ...data }) {
    return data;
  },
  transition(b, r, name) {
    if (r && b.move !== name && typeof r.rear === 'number') {
      b.blendFrom = {
        rear: r.rear,
        snap: r.snap,
        jaw: r.jaw,
        flap: r.flap,
        air: r.air,
        duck: r.duck ?? 0,
        skyward: r.skyward ?? 0,
        coil: r.coil,
        tailTurn: r.tailTurn,
        roar: r.roar,
        fire: r.fire,
      };
      b.blendSpan = name === 'down' ? 0.14 : 0.12;
    }
  },
  interrupt(b) {
    b.scorch = 0;
    b.novaDamage = 0;
    b.rainTargets.length = 0;
  },
  finish(b) {
    b.rainTargets.length = b.fireballs.length = 0;
    if (b.comboQueue) b.comboQueue.length = 0;
    if (b.flameZones) b.flameZones.length = 0;
    if (b.magmaVents) b.magmaVents.length = 0;
  },
  danger: (b) =>
    [
      'fire',
      'fireRain',
      'tail',
      'dive',
      'bite',
      'charge',
      'stomp',
      'roar',
      'wingBlast',
      'infernalTail',
      'magmaEruption',
      'cinderNova',
    ].includes(b.move) ||
    b.fireballs.length > 0 ||
    (b.magmaVents?.length ?? 0) > 0,
};
