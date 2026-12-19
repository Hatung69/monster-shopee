import { feedback, session, viewport } from '../game/state.js';
import { PI, abs, cos, min, seeded, sin } from '../core/math.ts';
import { c, end, grad, halo, layer, line, oval, paint, path, poly, rect, save } from '../core/canvas.js';
import { localPoint } from '../combat/zones.js';

let grove;
// Cached middle-distance elder boughs, rim-lit clusters and hanging flowers.
function highGrove() {
  if (grove) return grove;
  grove = layer(
    1760,
    980,
    () => {
      const R = seeded(4462);
      for (let [cx, cy, flip] of [
        [-67, 134, 1],
        [1750, -5, -1],
      ]) {
        save(cx, cy, 0, flip, 1);
        path('M-40 270Q109 44 394 91Q568 134 734 -54L686 -110Q560 75 282 -5L0 -71Z', '#062c2b');
        path('M19 175Q211 55 381 75L241 78 98 152Z', '#175044');
        for (let j = 0; j < 43; j++) {
          let a = R(0, 660),
            b = 98 - a * 0.096 + sin(a * 0.008) * 52,
            h = R(30, 206) * (1 - a / 992);
          if (j % 3 === 0) {
            let p = new Path2D();
            p.moveTo(a, b - 23);
            p.quadraticCurveTo(a + 22, b + h * 0.52, a - 14, b + h);
            paint(p, null, '#173a2d', R(1, 4));
            for (let k = 0; k < 9; k++) {
              let u = k / 9;
              save(a + 17 * sin(PI * u) - 14 * u, b + h * u, k % 2 ? 0.6 : 2.46, 1 - 0.51 * u);
              path('M0 0Q26 -13 40 7Q31 15 12 9Z', k % 3 ? '#19624c' : '#448052');
              line([2, 1, 33, 5], '#bfe16b73', 1.1);
              end();
            }
          }
          for (let k = 0; k < 9; k++) {
            let x = a + R(-50, 52),
              y = b + R(-88, 19);
            oval(x, y, R(17, 62), R(9, 29), k % 3 ? '#083932' : '#105144', null, 1, R(-0.55, 0.56));
          }
          if (j % 4 === 0)
            for (let k = 0; k < 17; k++) {
              let u = R(),
                x = a + R(-20, 21) * (1 - u) - u * 6,
                y = b + u * R(37, 136);
              save(x, y, R(-0.6, 0.54), 1.25 - u * 0.68);
              path('M0 0Q-13 8 -3 20L7 15 11 10Z', k % 2 ? '#bd5482' : '#ea85a0', '#623654', 1);
              path('M-4 8L-3 18 6 14 8 9 0 14Z', '#ffd499');
              end();
            }
        }
        end();
      }
    },
    1,
  );
  return grove;
}
function sunForest(x, w, h, offset, menu) {
  let sx = x + w * 0.57 - offset * 0.031,
    sy = h * 0.17;
  save();
  c.globalCompositeOperation = 'lighter';
  let light = 0.82 - 0.73 * feedback.storm;
  c.globalAlpha = 0.48 * light;
  halo(sx, sy, w * 0.172, '#ffd364', 0.55);
  oval(sx, sy, w * 0.043, w * 0.043, '#fff8b468');
  for (let i = 0; i < (viewport.lowFX ? 7 : 13); i++) {
    let v = i * 67,
      ox = sx + sin(v) * w * 0.255,
      span = w * (0.004 + 0.013 * abs(cos(i * 15))),
      dx = (-0.26 + 0.085 * sin(v) + 0.013 * sin(session.time * 0.63 + i)) * w;
    c.globalAlpha = light * (0.07 + 0.036 * sin(session.time * 0.88 + i));
    poly(
      [ox, 0, ox + span, 0, ox + dx + span * 1.9, h * 0.84, ox + dx, h * 0.84],
      grad(ox, 0, ox + dx, h * 0.84, '#fff4be00', '#fff9c7', '#ffea9900'),
    );
  }
  end();
  save();
  c.globalAlpha = 0.77;
  c.drawImage(highGrove(), x - w * 0.11 - offset * 0.209, 0, w * 1.22, h);
  end();
  if (feedback.sunset > 0.001) {
    save();
    c.globalAlpha = feedback.sunset * 0.57;
    rect(0, 0, viewport.W, h, grad(0, 0, 0, h, '#370e51', '#ff95418f', '#ff4f2929'));
    end();
  }
  if (feedback.storm > 0.001) {
    save();
    c.globalAlpha = feedback.storm * 0.64;
    rect(0, 0, viewport.W, viewport.H, grad(0, 0, 0, viewport.H, '#061d3f', '#204868c8', '#1d697681'));
    end();
    if (session.elapsed % 11.7 < 0.26)
      halo(
        viewport.W * 0.6,
        h * 0.21,
        viewport.W * 0.68,
        '#abe6ff',
        feedback.storm * 0.62 * abs(sin(session.time * 32)),
      );
  }
}
// A shallow stream across the front face picks up the light and wake of footsteps.
function stream(z) {
  save();
  let a = feedback.storm * 0.6;
  poly(
    [
      435, 16, 640, 8, 812, 14, 1120, 8, 1390, 17, 1550, 12, 1670, 23, 1422, 31, 1377, 49, 1187, 43,
      1054, 61, 932, 45, 746, 52, 575, 37,
    ],
    grad(0, 8, 0, 61, '#142d37c9', '#39cacebb', '#0c6c7da6', '#082d36aa'),
  );
  for (let i = 0; i < 83; i++) {
    let x = 1031 + sin(341 * i) * 521 + sin(session.time + i) * 11,
      y = 17 + ((i * 1537) % 29) * (0.64 + 0.36 * cos(x * 0.007));
    rect(x, y, 7 + (i % 6) * 5, 1.3 + sin(i + session.time * 2) * 0.66, i % 5 ? '#a1fbef78' : '#fffad5');
  }
  for (let o of [session.boss, session.player]) {
    if (o.x < 470 || o.x > 1610 || o.y < -6) continue;
    for (let j = 0; j < 3; j++) {
      let t = (session.time * 1.08 + j / 3) % 1;
      c.globalAlpha = 1 - t;
      oval(o.x, 14, t * (o === session.boss ? 144 : 71), t * 11, null, '#a3fffd', 2.4 * (1 - t));
    }
  }
  end();
}
function projectedShadows(p, b, z) {
  // Project bones onto the flat rock using the current sun direction, shortest at midday.
  save();
  c.globalAlpha = 0.35 - feedback.storm * 0.13;
  function flatten(x, y) {
    return [x - y * (0.27 - 0.61 * feedback.sunset), 7 - y * 0.114];
  }
  let old = c.globalAlpha;
  function shade(x, y, w, h) {
    oval(...flatten(x, y), w, h, '#06171e');
  }
  for (let i = 1; i < session.rig.tail.length; i++) {
    let a = session.rig.tail[i],
      r = session.rig.tail[i - 1];
    line(
      [...flatten(b.x + a.x * b.f, a.y + b.y), ...flatten(b.x + r.x * b.f, r.y + b.y)],
      '#08181f',
      a.w * 0.33,
    );
  }
  shade(b.x, b.y + session.rig.cy, 158, 13);
  shade(b.x + b.f * session.rig.hx, b.y + session.rig.hy, 72, 8);
  for (let f of [130, 45, -100, -154]) shade(b.x + f * b.f, b.y, 44, 6);
  shade(p.x, p.y - 72, 42, 9);
  c.globalAlpha = 0.19;
  for (let g of session.rig.wings) {
    let pts = [];
    for (let a of [g.base, g.wrist, ...g.tips]) pts.push(...flatten(b.x + a.x * b.f, b.y + a.y));
    poly(pts, '#07151c');
  }
  end();
}
function groundPulse(p, b) {
  if (p.action === 'charge' || p.action === 'judgment' || p.demon || p.ward > 0) {
    let col = p.demon ? '#ff2555' : p.ward ? '#35ffff' : p.level === 3 ? '#ffc334' : '#ff5825';
    save(p.x, 3, 0, 1, 0.23);
    halo(0, 0, 137, col, 0.59);
    end();
  }
  if (b.move === 'fire' || b.rage) {
    let m = localPoint(session.rig.hx - 70, session.rig.hy + 25);
    halo(m.x, m.y, 171, '#ff4d13', b.move === 'fire' ? 0.51 : 0.19);
    save(m.x, 2, 0, 1, 0.21);
    halo(0, 0, 245, '#ff651d', 0.53);
    end();
  }
  for (let v of feedback.fx)
    if (v.type === 'contact' || v.type === 'star')
      halo(v.x, v.y, v.size * 1.76, v.color, (0.45 * v.life) / v.max);
}
function fallingPetals(menu) {
  save();
  const n = 48;
  for (let i = 0; i < n; i++) {
    let v = (session.time * (0.026 + (i % 6) * 0.007) + i * 0.379) % 1;
    let x =
        viewport.W * ((i * 0.8152 + session.time * 0.021) % 1) +
        21 * sin(i + session.time) +
        feedback.wind * 41 * sin(i),
      y = viewport.H * v;
    let size = 0.38 + 0.49 * abs(sin(i * 39));
    if (!menu && i % 2) continue;
    save(
      x,
      y,
      i + session.time * (0.6 + (i % 3)),
      size,
      size * (0.15 + 0.84 * cos(i + session.time * 2.15)),
    );
    c.globalAlpha = 0.5 + 0.39 * sin(i * 37);
    path('M-11 -3Q4 -10 11 2L8 2 10 6Q-7 8 -11 -3Z', i % 4 === 0 ? '#c6ee4b' : '#ff96a5');
    line([-10, -3, 6, 4], '#ffedac', 1.75);
    end();
  }
  if (feedback.storm > 0.01 && !menu) {
    c.globalAlpha = feedback.storm;
    for (let i = 0; i < (viewport.lowFX ? 95 : 184); i++) {
      let t = (session.time * (1.28 + (i % 4) * 0.22) + i * 0.538) % 1,
        x = viewport.W * ((i * 0.717 + t * 0.116) % 1),
        y = viewport.H * t;
      line([x, y, x + 4, y + 22 + (i % 5) * 3], i % 5 ? '#cbf6ff42' : '#e6fcff87', 0.95 + (i % 3) * 0.3);
      if (t > 0.72 && t < 0.83) oval(x, viewport.cam.gy + 8, (i % 13) + 2, 2, null, '#e2ffffa9', 1);
    }
  }
  end();
}
function embers(menu) {
  save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < (viewport.lowFX ? 46 : 83); i++) {
    let x =
      (((sin(i * 77.38) * 0.5 + 0.5) * viewport.W +
        session.time * ((i % 7) + 4) * 3 +
        23 * sin(session.time * 0.67 + i)) %
        (viewport.W + 50)) -
      25;
    let y = viewport.H - ((i * 117 + session.time * (14 + (i % 42))) % (viewport.H * (menu ? 0.88 : 1)));
    if (menu && x < viewport.W * 0.4 && i % 5) continue;
    let k = (1 + sin(session.time * 2 + i) * 0.47) * (i % 6 === 1 ? 3.7 : 1.6);
    c.globalAlpha = 0.35 + 0.53 * sin(i * 124 + session.time * 2) ** 2;
    if (i % 3 === 0) halo(x, y, k * 5, feedback.heat > 0.5 ? '#ff4313' : '#b2fc27', 0.47);
    oval(x, y, k * 0.81, k, feedback.heat > 0.5 ? '#ff471b' : '#f2ff70', null, 1, 0.61);
  }
  end();
  for (let i = 0; i < 26; i++) {
    let v = (session.time * (0.061 + 0.019 * sin(i)) + i * 0.1767) % 1;
    let x =
      (i * 457 +
        viewport.W +
        sin(session.time * 1.2 + i) * 61 -
        v * 308 +
        feedback.wind * 74 * Math.sign(sin(i))) %
      viewport.W;
    let y = v * (viewport.H + 125) - 80;
    if (menu && x < viewport.W * 0.43 && y < viewport.H * 0.9) continue;
    save(x, y, session.time * 1.7 + i, 0.55 + 0.38 * sin(i * 57), sin(session.time * 3 + i) * 0.6);
    path(
      'M-18 0Q-7 -16 18 1Q-1 13 -18 0Z',
      feedback.heat > 0.5 ? '#ff8923' : i % 2 ? '#b9df4c' : '#549e37',
    );
    path('M-18 0Q-7 -16 18 1Z', '#effd965e');
    end();
  }
  if (!menu && feedback.heat > 0.2) return;
  for (let i = 0; i < 7; i++) {
    let x = viewport.W * (0.346 + 0.622 * ((i * 0.317) % 1)) + sin(session.time * 0.74 + i) * 59,
      y = viewport.H * (0.71 + 0.104 * sin(i * 25)) + sin(session.time * 1.51 + i) * 18;

    let flap = 0.55 + 0.43 * sin(session.time * 13 + i * 4);
    save(x, y, 0.51 * sin(session.time + i), 0.64 + sin(i * 43) * 0.19);
    for (let d of [-1, 1]) {
      save(0, 0, 0, d * flap, 1);
      path(
        'M0 1Q12 -20 16 -14Q19 -5 7 0Q17 9 8 10Q1 8 0 1Z',
        i % 2 ? '#66e3fb' : '#fff482',
        '#183c3c',
        1.6,
      );
      end();
    }
    end();
  }
}

function vignette() {
  let r = Math.hypot(viewport.W, viewport.H) * 0.53,
    g = c.createRadialGradient(
      viewport.W * 0.53,
      viewport.H * 0.48,
      r * 0.36,
      viewport.W * 0.53,
      viewport.H * 0.48,
      r,
    );
  g.addColorStop(0, '#03102000');
  g.addColorStop(0.76, '#03102020');
  g.addColorStop(1, '#03091490');
  rect(0, 0, viewport.W, viewport.H, g);
}

export {
  sunForest,
  fallingPetals,
  vignette,
  embers,
  stream,
  projectedShadows,
  groundPulse,
};
