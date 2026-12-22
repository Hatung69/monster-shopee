import { along, INK, c, end, grad, halo, line, oval, paint, path, poly, save } from '../core/canvas.js';
import { clamp, mix, sin } from '../core/math.ts';
import { session, viewport } from '../game/state.js';
import { blaze } from './flames.js';
import { spike } from './carapace.js';

function bone(a, b, w, n, far = false) {
  along(a, b, (l) => {
    poly(
      [-w * 0.4, 0, 0, -w, l, -n, l + n * 0.45, 0, l, n, 0, w],
      far ? '#321b32' : '#241421',
      INK,
      3.2,
    );
    poly([0, w, l, n, l, -n * 0.24, l * 0.51, n * 0.22, 0, 0], far ? '#100d19' : '#100e17');
    poly([-2, -w, l + 3, -n, l * 0.42, -n * 0.46, l * 0.16, -w * 0.27], far ? '#904050' : '#574045');
    line([0, -w, l * 0.66, -mix(w, n, 0.66), l, -n], far ? '#cb7152' : '#d4996a', 1.8);
  });
}

export function wing(z, broken, hit, heat = 0, fury = false, nova = 0) {
  let { base: a, elbow: e, wrist: w, tips: T, far } = z;
  if (!broken && heat > 0) {
    const seed = far ? 5.6 : 2.3;
    blaze(w.x, w.y - 19, far ? 0.74 : 0.98, seed, heat, 0.31, fury);
    const tip = T[0];
    const jointX = mix(w.x, tip.x, 0.56),
      jointY = mix(w.y, tip.y, 0.56) - 34;
    blaze(jointX, jointY - 8, far ? 0.43 : 0.66, seed + 3.1, heat, 0.31, fury);
  }
  const g = grad(
    w.x,
    w.y,
    w.x + (far ? -105 : 145),
    a.y,
    ...(far
      ? ['#190e19', '#400e1c', '#771529', '#660d23', '#15111b']
      : ['#200f1d', '#571022', '#a01a2b', '#681324', '#200e19']),
  );
  for (let i = 0; i < T.length; i++) {
    let p = T[i],
      q = T[i + 1] || { x: a.x + 61, y: a.y + 45 },
      v = new Path2D();
    v.moveTo(w.x, w.y);
    v.lineTo(mix(w.x, p.x, 0.56), mix(w.y, p.y, 0.56) - (i === 0 ? 34 : 21));
    v.lineTo(p.x, p.y);
    let mx = (p.x + q.x) / 2 + (far ? 23 : -31),
      my = (p.y + q.y) / 2 - 49;
    if (i === 4) {
      mx = (p.x + q.x) * 0.5;
      my = p.y - 61;
    }
    if (broken) {
      v.lineTo(mix(p.x, w.x, 0.28), mix(p.y, w.y, 0.28));
      v.lineTo(mix(mx, w.x, 0.7), mix(my, w.y, 0.7));
      v.lineTo(mix(mx, q.x, 0.59), mix(my, q.y, 0.59));
      v.lineTo(mix(q.x, w.x, 0.49), mix(q.y, w.y, 0.49));
      v.lineTo(q.x, q.y);
    } else v.quadraticCurveTo(mx, my, q.x, q.y);
    if (i !== 4) v.lineTo(mix(w.x, q.x, 0.56), mix(w.y, q.y, 0.56) - 21);
    v.lineTo(w.x, w.y);
    v.closePath();
    paint(v, hit ? '#ffefc3' : g, INK, 3);
    save();
    c.clip(v);
    // The cast shadow along each finger follows the fold of its membrane.
    const foldX = mix(w.x, p.x, 0.56),
      foldY = mix(w.y, p.y, 0.56) - (i === 0 ? 34 : 21);
    poly(
      [
        w.x,
        w.y,
        foldX,
        foldY,
        p.x,
        p.y,
        mix(p.x, q.x, 0.16),
        mix(p.y, q.y, 0.16),
        mix(foldX, q.x, 0.14),
        mix(foldY, q.y, 0.14),
      ],
      '#47132f69',
    );
    poly(
      [w.x, w.y, mix(p.x, q.x, 0.33), mix(p.y, q.y, 0.33), mix(p.x, q.x, 0.72), mix(p.y, q.y, 0.72)],
      '#ffac431f',
    );
    if (!broken) {
      const hem = new Path2D();
      hem.moveTo(p.x, p.y);
      hem.quadraticCurveTo(mx, my, q.x, q.y);
      paint(hem, null, '#48132db3', 17);
      paint(hem, null, far ? '#a33a37' : '#ffbe35', 6);
      paint(hem, null, INK, 3);
    }
    let vein = mix(0.42, 0.67, 0.5 + 0.5 * sin(session.time * 0.88 + i));
    if (!far && !viewport.lowFX)
      halo(mix(p.x, w.x, vein), mix(p.y, w.y, vein), 134, '#ff941f', 0.1 + 0.14 * heat);
    for (let j = 0; j < (viewport.lowFX ? 2 : 6); j++) {
      let u = (j + 0.7) / 7,
        s = 0.64 + 0.17 * sin(j * 81 + i),
        x = mix(w.x, mix(p.x, q.x, u), s),
        y = mix(w.y, mix(p.y, q.y, u), s);
      let ex = mix(p.x, q.x, u + 0.06),
        ey = mix(p.y, q.y, u + 0.06);
      line([x, y, mix(x, ex, 0.54), mix(y, ey, 0.54) - 5, ex, ey], '#4c16395f', 1.17);
      line([mix(x, ex, 0.54), mix(y, ey, 0.54) - 5, ex + 11, ey - 8], '#ffb32c58', 0.9);
    }
    for (let j = 1; j < (viewport.lowFX ? 4 : 9); j++) {
      let f = j / 9,
        x = mix(p.x, q.x, f),
        y = mix(p.y, q.y, f);
      poly([w.x, w.y, x, y, mix(x, q.x, 0.12), mix(y, q.y, 0.12)], j % 2 ? '#41142237' : '#ffbd501f');
      if (j % 3 === 0)
        line(
          [x, y, mix(x, w.x, 0.27) - 7, mix(y, w.y, 0.27), mix(x, w.x, 0.59), mix(y, w.y, 0.59)],
          '#41192370',
          1.5,
        );
    }
    // Ocelli in the membranes stretch with their two supporting wing fingers.
    if (!broken && i < 4) {
      let ex = mix(w.x, (p.x + q.x) * 0.5, 0.64),
        ey = mix(w.y, (p.y + q.y) * 0.5, 0.64) - 8;
      let theta = Math.atan2(ey - w.y, ex - w.x);
      let len = Math.hypot(ex - w.x, ey - w.y),
        sw = far ? 0.72 : 1;
      save(ex, ey, theta, sw, sw);
      let k = clamp(len / (far ? 126 : 155), 0.4, 1.33);
      const pulse = 0.5 + 0.5 * sin(session.time * (fury ? 9 : 3) - i * 0.9);
      c.scale(k, (fury ? 1.13 : 0.93) + 0.13 * sin(i * 2));
      if (heat || nova > 0)
        halo(0, 0, fury || nova > 0 ? 88 : 55, nova > 0.35 ? '#fff8cc' : '#ff6206', 0.37 + 0.29 * heat + 0.13 * pulse + 0.45 * nova);
      path(
        'M-93 0Q-38 -4 -9 -17L-19 -7 28 -24 14 -12 58 -6 35 0 51 13 6 9 19 25Q-22 6 -93 0Z',
        nova > 0.45 ? '#fff2b0d4' : '#641734bd',
      );
      path(
        'M-63 0Q-21 -2 4 -13L-4 -6 29 -9 19 -3 37 0 14 7 19 13Z',
        nova > 0.35 ? '#ffffff' : heat ? '#ffdc39' : '#b9773d',
      );
      path('M-32 0Q-5 -10 22 -2L9 4 0 6Z', nova > 0.55 ? '#fff7d4' : '#250f1c');
      if (heat || nova > 0) halo(-3, 0, 29 + 22 * nova, nova > 0.35 ? '#ffffff' : '#ffbb04', 0.45 + 0.2 * pulse + 0.4 * nova);
      path('M-20 0L3 -4 16 -1 3 3Z', nova > 0.2 ? '#ffffff' : heat ? '#ffffda' : '#c68b52');
      if (fury || nova > 0.2) {
        path('M-63 0L-9 -10 -21 -5Z M-45 4L10 11 -2 8Z M21 -6L40 0 22 4 31 0Z', '#ffffff');
        path('M-7 0L2 -4 4 0 2 4Z', nova > 0.4 ? '#fff6bd' : '#a22d03');
      }
      path('M-62 3Q-12 8 4 21L-17 12Z M-56 -5L-9 -21 -26 -12Z', '#ffbb5966');
      for (let j = 0; j < 3; j++) oval(-36 - j * 11, -9 + j * 1.7, 3.2 - j * 0.5, 1.6, '#ffd686');
      end();
    }
    if (broken || i === 2) {
      for (let j = 1; j < 4; j++) {
        let x = mix(mx, w.x, j * 0.081),
          y = mix(my, w.y, j * 0.081);
        poly([x - 6, y - 9, x + 9, y - 1, x + 7, y + 10, x - 2, y], broken ? '#271824' : '#69222a99');
      }
    }
    end();
  }
  for (let i = 4; i >= 0; i--) {
    let p = T[i],
      f = far ? -1 : 1;
    let mid = { x: mix(w.x, p.x, 0.56), y: mix(w.y, p.y, 0.56) - (i === 0 ? 34 : 21) };
    bone(w, mid, i === 0 ? 20 : 10, i === 0 ? 13 : 5, far);
    bone(mid, p, i === 0 ? 12 : 5, 1, far);
    if (!far && heat > 0) {
      save();
      c.globalAlpha *= 0.47 + 0.49 * heat;
      line([w.x, w.y, mid.x, mid.y, p.x, p.y], '#ff991526', 7);
      line([w.x, w.y, mid.x, mid.y, p.x, p.y], '#ffdb58', 1.6);
      end();
    }
    save(mid.x, mid.y, Math.atan2(p.y - w.y, p.x - w.x), i === 0 ? 1 : 0.6);
    path('M-13 -7L-2 -14 12 -8 17 1 4 8 -12 6Z', far ? '#652332' : '#c47629', INK, 2);
    path('M-12 -6L-1 -13 10 -8 -3 -6 -8 0Z', '#ff9650');
    end();
    if (i === 0) {
      along(w, mid, (l) => {
        poly([0, -11, l, -8, l, 4, 13, 3], far ? '#882231' : '#29202b');
        for (let j = 1; j < 5; j++) {
          const u = (l * j) / 5;
          poly([u - 11, -10, u + 6, -9, u - 6, 1, u - 14, 3, u - 4, -5], far ? '#641d32' : '#46323d');
          line([u - 10, 1, u + 2, -8], far ? '#ae5237' : '#ff8a42', 1.4);
        }
        line([0, -10, l, -9], far ? '#cf6a48' : '#ffc836', 2.3);
      });
      along(mid, p, (l) => {
        poly([l * 0.36, -7, l, 0, l * 0.49, -1, l * 0.21, -4], far ? '#ba6556' : '#ffd187');
      });
      for (let j = 0; j < 5; j++) {
        const v = 0.14 + j * 0.16;
        save(mix(w.x, mid.x, v), mix(w.y, mid.y, v) - 10, 0, f, 1);
        spike(0, 0, 0.44 - j * 0.039, 0.18, far);
        end();
      }
    }
  }
  let m = { x: a.x + 65, y: a.y + 48 };
  poly([a.x, a.y, e.x, e.y, w.x, w.y, m.x, m.y], g, INK, 3);
  poly([m.x, m.y, e.x, e.y, w.x, w.y, mix(w.x, m.x, 0.63), mix(w.y, m.y, 0.58)], '#4b152e80');
  for (let j = 1; j < 5; j++) {
    const t = j / 5;
    const tx = mix(a.x, m.x, t),
      ty = mix(a.y, m.y, t);
    const baseX = mix(e.x, w.x, 0.15 + t * 0.46),
      baseY = mix(e.y, w.y, 0.15 + t * 0.46);
    poly([baseX, baseY, tx, ty, tx + 6, ty + 3], j % 2 ? '#5c14316e' : '#ff994137');
  }
  bone(a, e, 36, 27, far);
  bone(e, w, 27, 18, far);
  along(a, e, (l) => {
    poly([0, -26, l * 0.63, -23, l, -12, l * 0.6, 6, 4, 21], far ? '#742334' : '#221a26');
    poly([0, -23, l * 0.73, -21, l * 0.35, -13, 0, 2], far ? '#ad4738' : '#53434c');
    for (let i = 0; i < 3; i++) {
      const x = l * (0.21 + 0.22 * i);
      line([x - 6, -19, x + 3, -1, x - 1, 12], '#41152a', 3);
      line([x - 4, -17, x + 4, -5], far ? '#bf5837' : '#ffb451', 1.6);
    }
  });
  along(e, w, (l) => {
    poly([-6, -13, l, -11, l, 3, l * 0.72, 9, l * 0.4, 5, 0, 17], far ? '#84232e' : '#860a22', INK, 2);
    poly([-4, -11, l, -9, l * 0.67, -6, l * 0.28, 2], far ? '#a5413b' : '#c6162e');
    for (let j = 0; j < 5; j++) {
      let x = l * (0.09 + j * 0.18),
        v = 21 - j * 1.5;
      poly(
        [x - 9, -v, x + 7, -v - 4, x + 24, -v + 1, x + 8, -v * 0.46, x - 9, -v * 0.1],
        far ? '#692032' : '#930f25',
        INK,
        1.4,
      );
      line([x - 7, -v, x + 6, -v - 4, x + 21, -v + 1], far ? '#cf6a48' : '#ffc836', 1.25);
      line([x - 1, 3, x + 18, -6, x + 11, 2], far ? '#212535' : '#202437', 1.38);
    }
  });
  save(e.x, e.y, 0, far ? -1 : 1, 1);
  path('M-27 0L-22 -25 2 -36 28 -30 17 -9 30 -12 12 11 -9 19Z', far ? '#662235' : '#6d0b20', INK, 2.6);
  path('M-24 -5L-20 -23 1 -34 25 -29 -1 -21Z', far ? '#963842' : '#b80f25');
  path('M-17 -24L3 -34 21 -30 3 -30Z', far ? '#d77e55' : '#ffbe77');
  path('M-14 1L11 -9 25 -11 10 6 -11 14Z', '#0e101b');
  path('M-13 4L9 -4 17 -5 3 3Z', far ? '#b74c44' : '#ff952c');
  end();
  save(w.x, w.y, 0, far ? -1 : 1, 1);
  path('M-19 0Q-25 -31 11 -58Q-1 -34 12 -9L29 0 7 19Z', '#18121d', INK, 3);
  path('M-17 -13Q-12 -35 11 -57Q0 -37 2 -22Z', '#ffd053');
  path('M-16 18L-21 -1 -12 -29 1 -32 6 -28 8 -11 35 -29 27 -8 12 8 8 22Z', '#731b27', INK, 3);
  path('M-19 0L-12 -29 1 -32 -5 -22 -5 -5 7 -13 1 1Z', far ? '#a5413b' : '#c6162e');
  path('M-13 -28L0 -33 -5 -28Z M17 -16L35 -29 29 -19Z', '#ffe079');
  path('M-15 6L-2 -8 14 -4 24 2 5 14 -7 16Z', '#752134', INK, 2);
  path('M-9 4L-2 -5 15 -1 4 0Z', '#ff9955');
  path('M-12 7L4 5 11 2 3 10Z', '#ffce58');
  if (!far && heat > 0) halo(0, 3, 27, '#ff5313', 0.39 * heat);
  end();
}
