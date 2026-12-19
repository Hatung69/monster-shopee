import { session, viewport } from '../game/state.js';
import { localPoint } from '../combat/zones.js';
import { GOLD, c, end, grad, halo, line, oval, path, poly, rect, save } from '../core/canvas.js';
import { PI, TAU, clamp, cos, min, mix, sin, windowEase } from '../core/math.ts';
import { chargeDistance, diveLanding, fireSpan } from '../wyvern/controller.js';
import { fireballPoint, phases } from '../wyvern/patterns.ts';
import { drawSprite } from './sprite-art.js';

function fireRainMarks(b) {
  const range = phases.fireRain.range;
  for (const target of [...b.rainTargets, ...b.fireballs]) {
    const k = clamp((session.time - target.lockedAt) / (target.impactAt - target.lockedAt));
    save(target.x, -3);
    c.globalAlpha = clamp(0.44 + k * 1.65);
    oval(0, 0, range, 17, '#c7202259', '#ff6940', 3);
    oval(0, 0, range * (1 - k), 16 * (1 - k), null, '#ffdf8e', 2.7);
    poly([-10, -32, 10, -32, 0, -19], '#ffd293', '#8d2d23', 2);
    end();
  }
}

function fireRainArt(b, mouth, u) {
  const { lock, launch } = phases.fireRain;
  if (b.move === 'fireRain' && u < launch + 0.14) {
    const charge = windowEase(u, 0.04, lock, launch, launch + 0.14);
    const jet = windowEase(u, launch - 0.014, launch + 0.022, launch + 0.055, launch + 0.14);
    save(mouth.x, mouth.y, -0.2 * b.f);
    c.globalAlpha = charge;
    halo(0, -15, 85, '#ff5f21', 0.78);
    oval(0, 0, 9 + charge * 13, 7 + charge * 10, '#fff1aa');
    if (jet > 0) {
      const h = 245 * jet;
      poly([-19, -2, -43, -h * 0.35, -17, -h * 0.88, 8, -h, 41, -h * 0.58, 21, -14], '#e54c26c9');
      poly([-12, -2, -23, -h * 0.37, 6, -h * 0.82, 23, -h * 0.58, 13, -13], '#ff9b27');
      poly([-8, -2, -9, -h * 0.28, 6, -h * 0.58, 7, -h * 0.24, 8, -4], '#fff0ab');
    }
    end();
  }
  for (const ball of b.fireballs) {
    if (session.time >= ball.impactAt) continue;
    const point = fireballPoint(ball, session.time);
    const points = viewport.lowFX ? 3 : 6;
    let past = fireballPoint(ball, session.time - 0.035);
    const angle = Math.atan2(point.y - past.y, point.x - past.x);
    for (let i = points; i > 0; i--) {
      const t = i / (points + 1);
      past = fireballPoint(ball, session.time - t * 0.22);
      save(past.x, past.y);
      c.globalAlpha = (1 - t) * 0.6;
      oval(0, 0, 23 - t * 15, 16 - t * 8, i % 2 ? '#ff6a25' : '#a13130', null, 1, angle);
      end();
    }
    save(point.x, point.y, angle);
    halo(0, 0, 60, '#fe6325', 0.72);
    if (!drawSprite('fire-rain-fireball', (session.time - ball.launchedAt) * 1000)) {
      path('M18 0Q13 -21 -17 -14L-42 -19 -29 -5 -49 0 -24 11Q8 25 18 0Z', '#ec4922', '#772824', 2.7);
      path('M15 0Q7 -15 -10 -10L-25 -5 -16 0 -25 7Q5 17 15 0Z', '#ff9e34');
      oval(4, 0, 9, 6, '#fff6b0');
    }
    end();
  }
}

function warnings(back) {
  let b = session.boss,
    m = b.move,
    u = b.t / b.d;
  const { eye, mouth: jaw } = session.rig;
  const face = localPoint(eye.x, eye.y);
  const mouth = localPoint(jaw.x, jaw.y);
  const reduced = viewport.lowFX;
  if (back) {
    fireRainMarks(b);
    if (m === 'stomp' && u < phases.stomp.impact) {
      const k = clamp(u / phases.stomp.impact);
      oval(b.x, 0, phases.stomp.range, 26, '#fd4b1b52', '#ff6733', 3);
      oval(b.x, 0, phases.stomp.range * (1 - k), 18 * (1 - k), null, '#ffe57a', 3);
      for (const side of [-1, 1]) {
        const x = b.x + side * (214 - 151 * k);
        poly([x - 14, -38, x + 14, -38, x, -20], '#ffd084', '#9c331f', 2);
      }
    }
    if (m === 'charge' && u < phases.charge.dash) {
      save(b.x, -5, 0, -b.f, 1);
      let w = chargeDistance(b) + 196;
      c.globalAlpha = 0.55 + 0.45 * clamp(u / phases.charge.lock);
      rect(0, -14, w, 25, grad(0, -14, 0, 11, '#ff250000', '#f921078c', '#fee69c'));
      for (let j = 0; j < 8; j++) {
        let x = ((j * 0.125 + session.time * 0.79) % 1) * w;
        poly([x - 18, -11, x + 11, 0, x - 18, 8, x - 10, -1], '#ffe68b');
      }
      end();
    }
    if (m === 'dive' && u < phases.dive.impact) {
      let k = u / phases.dive.impact,
        hitRadius = phases.dive.range,
        r = mix(364, hitRadius, clamp(u / phases.dive.lock));
      save(diveLanding(b), 1);
      c.globalAlpha = clamp(k * 4);
      oval(0, 0, r, 23, '#ff172d55', u >= phases.dive.lock ? '#ff8b53' : '#ff3432', 3);
      oval(0, 0, r * (1 - k), 25 * (1 - k), null, '#ff9250', 4);
      for (let j of [-1, 1])
        poly([j * r, -34, j * (r + 23), -67, j * (r - 23), -67], '#ff3d27', '#731725', 2);
      halo(0, -5, 78 + 65 * k, '#ff1720', 0.54);
      end();
    }
    if (m === 'roar' && u < phases.roar.impact) {
      const k = u / phases.roar.impact;
      oval(b.x, 0, 570, 34, '#ae242c29', '#df5c55a6', 2.5);
      oval(b.x, 0, 570 * (1 - k), 31 * (1 - k), null, '#ffc479', 3);
    }
    if (m === 'dive') {
      halo(b.x, b.y - 157, 248, '#60efff', 0.29);
    }
    return;
  }
  fireRainArt(b, mouth, u);
  if ((m === 'bite' && u < phases.bite.active) || (m === 'charge' && u < phases.charge.dash)) {
    let bright = clamp(u * 3);
    save(face.x, face.y);
    c.scale(b.f, 1);
    c.globalCompositeOperation = 'lighter';
    poly([-67, 0, 0, -4, 82 + u * 120, -23, 11, 3, 0, 6], '#ff7520b7');
    halo(0, 0, 38 + u * 26, '#ff900e', bright);
    oval(0, 0, 7, 4, '#fffedc');
    line([-4, -22, 2, 22], '#ffcc78', 2);
    end();
  }
  if (m === 'bite' && u >= phases.bite.active && u < phases.bite.end) {
    const k = (u - phases.bite.active) / (phases.bite.end - phases.bite.active);
    save(mouth.x, mouth.y, 0, -b.f, 1);
    c.globalAlpha = (1 - k) * 0.88;
    path('M-65 -25Q21 -55 95 -5Q28 -22 -3 -8L-40 9Q-11 -6 -28 -14Z', '#ff9d527f');
    path('M-56 -26Q18 -49 79 -10Q10 -37 -56 -26Z', '#fff0b1');
    end();
  }
  if (m === 'charge' && u >= phases.charge.dash && u < phases.charge.end) {
    const alpha = windowEase(u, phases.charge.dash, 0.47, 0.62, phases.charge.end);
    save(b.x, b.y, 0, -b.f, 1);
    c.globalAlpha = alpha * 0.82;
    for (let i = 0; i < (reduced ? 5 : 11); i++) {
      const k = (i * 0.431 + session.time * 4.5) % 1;
      const x = 82 - k * 430;
      const y = -33 - ((i * 59) % 262);
      poly([x - 126 * k, y + 8, x, y, x + 21, y + 2, x - 18, y + 7], i % 3 ? '#ff8130' : '#ffe3a0');
    }
    end();
  }
  if (m === 'dive' && u >= phases.dive.drop && u < phases.dive.impact) {
    const k = (u - phases.dive.drop) / (phases.dive.impact - phases.dive.drop);
    save(b.x, b.y - 106, 0, b.f, 1);
    c.globalAlpha = sin(k * PI) * 0.76;
    for (let i = 0; i < (reduced ? 4 : 9); i++) {
      const x = ((i * 93) % 403) - 192;
      const y = -38 - ((i * 0.316 + session.time * 4) % 1) * 280;
      poly([x - 26, y - 116, x + 7, y - 9, x + 13, y + 43, x - 6, y - 2], i % 3 ? '#ff7835' : '#ffdf9f');
    }
    end();
  }
  if (m === 'tail' && u < phases.tail.end) {
    save(b.x, b.y - 35);
    c.scale(b.f, 1);
    let r = b.broken.tail ? 154 : 366;
    c.globalAlpha = clamp(u * 4);
    c.globalCompositeOperation = 'lighter';
    const sweep = clamp((u - phases.tail.sweep) / (phases.tail.impact - phases.tail.sweep));
    for (let j = 0; j < (reduced ? 2 : 3); j++) {
      c.beginPath();
      const start = u < phases.tail.sweep ? PI * 0.99 : TAU - sweep * PI;
      c.ellipse(
        0,
        0,
        r - 5 * j,
        65 + 6 * j,
        0,
        start,
        u < phases.tail.sweep ? TAU + 0.23 : start + 0.81,
      );
      c.lineWidth = sweep ? 11 - j * 2 : j === 0 ? 3 : 1.4;
      c.strokeStyle = j ? '#ff481eb3' : '#ff9828';
      c.stroke();
    }
    let tip = session.rig.tail[session.rig.tail.length - 1];
    halo(tip.x, tip.y + 35, 64, '#ff4712', 0.88);
    end();
  }
  const { active, end: fireEnd } = phases.fire;
  if (m === 'fire' && u < fireEnd + 0.045) {
    let k = clamp(u / active);
    save(mouth.x, mouth.y);
    c.scale(-b.f, 1);
    if (u < active) {
      for (let i = 0; i < (reduced ? 15 : 31); i++) {
        let a = i * 7.43 + u * 3,
          t = (i * 0.328 + session.time * 1.92) % 1;
        let x = cos(a) * 147 * t,
          y = sin(a) * 130 * t;
        line([x, y, x * 1.16, y * 1.16], i % 4 ? '#ff8232' : GOLD, 3 * t);
        oval(x, y, 2, 2, '#fff495');
      }
    }
    c.globalAlpha = 1 - clamp((u - fireEnd) / 0.045);
    halo(0, 0, 45 + 99 * k, '#ff550e', k);
    oval(0, 0, 8 + 16 * k, 6 + 12 * k, '#fff9b1');
    if (u >= active && u < fireEnd) {
      let len = fireSpan().len;
      const samples = reduced ? 18 : 34;
      for (let j = 0; j < 3; j++) {
        let A = [],
          B = [],
          rad = [66, 43, 23][j];
        for (let i = 0; i <= samples; i++) {
          let t = i / samples,
            x = t * len,
            y = (-mouth.y - 36) * min(1, t * 3),
            r =
              rad *
              (0.16 + sin(t * PI) * 0.83 + 0.25 * sin(t * 46 - session.time * 34 + j)) *
              (1 - t * 0.63);
          A.push(x, y - r);
          B.unshift(x, y + r);
        }
        poly([...A, ...B], ['#ef3719c7', '#ff891d', '#fff78a'][j]);
      }
      for (let i = 0; i < (reduced ? 14 : 32); i++) {
        let t = (i * 0.134 + session.time * 1.92) % 1,
          x = t * len,
          y = (-mouth.y - 36) * min(1, t * 3);
        let r = (0.5 + 0.5 * sin(i * 14 + session.time * 9)) * 28 + 11,
          off = sin(i * 419) * 38;
        poly(
          [x - r, y + off, x, y + off - r * 0.42, x + r * 2.3, y + off, x, y + off + r * 0.5],
          i % 2 ? '#ff6314a5' : '#ffcf55bc',
        );
        if (!reduced && i % 5 === 1) halo(x, y, 91, '#ff6512', 0.46);
      }
      poly([0, -10, len * 0.12, 5, len * 0.31, -mouth.y - 42, len * 0.16, 24, 0, 10], '#fffacd');
    }
    end();
  }
}

// Keep the action centered, leaving room above the wings for a dive.

export { warnings };
