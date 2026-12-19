import { activeEncounter, feedback, session } from '../game/state.js';
import { PI, TAU, abs, clamp, cos, easeTo, floor, max, min, rnd, sin, smooth } from '../core/math.ts';

function focusShot(t, r) {
  feedback.focus = { time: t, rate: r };
}
function weatherStep() {
  const t = session.elapsed % 116;
  feedback.storm = smooth((t - 24) / 8) * (1 - smooth((t - 58) / 11));
  feedback.sunset = smooth((t - 65) / 18) * (1 - smooth((t - 106) / 10));
}
function tell(str, t = 1.35) {
  feedback.hint = str;
  feedback.hintTime = t;
}
function slam(x, size) {
  gust(x);
  scar(x, size, false);
  dust(x, 47);
  burst(x, -5, 31, '#8a6152', 596, 'shard');
  ring(x, 0, size * 1.65, '#ffc12d', 0.41, 0.23);
  juice(x, -18, 19, 0.084, 1, true);
  feedback.flash = 0.26;
}

function gust(x) {
  if (feedback.wind < 0.5) flutterLeaves(x, 27, 420);
  feedback.wind = 1;
  feedback.windX = x;
}

function scar(x, size, burn) {
  feedback.scars.push({ x, size, burn, t: 0, seed: floor(x * 11) });
  if (feedback.scars.length > 90) feedback.scars.shift();
}

function number(value, x, y, color, size, star = false) {
  if (typeof value === 'number') {
    y = min(y - 9, session.player.y - 132);
    for (let n of feedback.numbers)
      if (n.t < 0.55 && abs(n.x - x) < 73 && abs(n.y - y) < 58) {
        x += session.player.f * 34;
        y -= 32;
      }
  }
  feedback.numbers.push({ value, x, y, color, size, star, t: 0, dx: rnd(-59, 59) });
}

function notice(text, d, color, sub = '') {
  feedback.notices.push({ text, d, color, sub, t: 0 });
  if (feedback.notices.length > 2) feedback.notices.shift();
}

function burst(x, y, n, color, vel, type = 'spark') {
  for (let i = 0; i < n; i++) {
    let a = rnd(-PI, 0),
      s = rnd(vel * 0.24, vel),
      life = rnd(0.22, 0.66);
    if (type === 'shard') life = rnd(0.64, 1.36);
    if (type === 'heal') life = rnd(0.5, 0.94);
    if (type === 'spark' && i % 3 === 0) a = rnd(0, TAU);
    feedback.fx.push({
      x: x + rnd(-6, 6),
      y,
      vx: cos(a) * s,
      vy: sin(a) * s,
      life,
      max: life,
      size: rnd(2, type === 'shard' ? 14 : 5),
      type,
      color: i % 4 ? color : '#ffedb9',
      angle: a,
    });
  }
}

function spray(x, force) {
  if (x < 460 || x > 1615) return;
  for (let j = 0; j < min(23, force + 3); j++) {
    const life = rnd(0.21, 0.58);
    feedback.fx.push({
      x: x + rnd(-23, 24),
      y: 13,
      life,
      max: life,
      vx: rnd(-156, 156),
      vy: rnd(-220, -62),
      size: rnd(1.6, 4.7),
      type: 'drop',
      color: '#acfffb',
    });
  }
}

function dust(x, n) {
  spray(x, n);
  for (let i = 0; i < n; i++) {
    let life = rnd(0.22, 0.55);
    feedback.fx.push({
      x: x + rnd(-36, 36),
      y: rnd(-9, 4),
      vx: rnd(-300, 300),
      vy: rnd(-131, -12),
      life,
      max: life,
      size: rnd(6, 30),
      type: 'dust',
      color: i % 2 ? '#d39458' : '#f6c78c',
    });
  }
}

function ring(x, y, size, color, d, ys = 1) {
  feedback.fx.push({ type: 'ring', x, y, size, color, life: d, max: d, ys });
}

function crescent(x, y, dir, r, color, angle, heavy) {
  let d = heavy ? 0.37 : 0.235;
  feedback.fx.push({
    x,
    y,
    dir,
    angle,
    size: r,
    color,
    life: d,
    max: d,
    type: 'slash',
    heavy,
    light: session.player.ls,
  });
}

// Freeze simulation on contact while shake, punch-in and impact rays continue in real time.
function juice(x, y, power, stop, dir, big) {
  feedback.hitstop = max(feedback.hitstop, stop);
  feedback.shake = max(feedback.shake, power);
  feedback.impact = { x, y, power, dir };
  feedback.punch = max(feedback.punch, power * 0.0024);
  if (big) feedback.flare = 0.22;
}

function updateEffects(dt) {
  const { left, right } = activeEncounter();
  feedback.wind = max(0, feedback.wind - dt * 1.73);
  for (let v of feedback.fx) {
    v.life -= dt;
    if (v.vx != null) {
      v.x += v.vx * dt;
      v.y += v.vy * dt;
      v.vy += dt * (v.type === 'dust' ? 56 : v.type === 'heal' ? -90 : v.type === 'shard' ? 1010 : 557);
      if (v.type === 'shard' && v.y > 0) {
        v.y = 0;
        v.vy *= -0.43;
        v.vx *= 0.74;
      }
    }
  }
  feedback.fx = feedback.fx.filter((f) => f.life > 0).slice(-500);
  if (feedback.wave && (feedback.wave.t += dt) > 0.95) feedback.wave = null;
  for (let a of feedback.scars) a.t += dt;
  feedback.numbers = feedback.numbers.filter((v) => (v.t += dt) < 0.9);
  feedback.notices = feedback.notices.filter((v) => (v.t += dt) < v.d);
  for (const q of session.partDebris) {
    if (q.landed) continue;
    const wing = q.kind === 'wing';
    const tail = q.kind === 'tail';
    const ground = wing ? -43 : tail ? -17 : (q.kind === 'headScale' ? -18 : -39) * q.scale;
    const padding = wing ? 177 : 29;
    q.vy += dt * 1010;
    const x = q.x + q.vx * dt;
    const boundedX = clamp(x, left + padding, right - padding);
    q.x = wing ? easeTo(x, boundedX, 4.5, dt) : boundedX;
    q.y += q.vy * dt;
    q.r += dt * q.spin;
    if (q.y >= ground) {
      q.landed = true;
      q.y = ground;
      const impactX = tail ? q.x + 80 * q.f : q.x;
      if (tail) {
        q.r = 0;
        for (const [i, a] of q.points.entries()) {
          a.x = i * 59;
          a.y = 2 * sin(a.x * 0.04);
        }
        q.x = clamp(q.x, left + (q.f < 0 ? 225 : 0), right - (q.f > 0 ? 225 : 0));
      }
      dust(impactX, wing ? 30 : tail ? 23 : 7);
      feedback.shake = max(feedback.shake, wing ? 8 : tail ? 6 : 3);
      if (wing || tail) scar(q.x, wing ? 123 : 67, false);
    }
  }
}

function flutterLeaves(x, n, power) {
  for (let i = 0; i < n; i++) {
    let d = rnd(0.51, 1.22);
    feedback.fx.push({
      type: 'leaf',
      x: x + rnd(-137, 137),
      y: -4,
      vx: rnd(-power, power),
      vy: rnd(-360, -104),
      angle: rnd(-2, 2),
      life: d,
      max: d,
      size: rnd(6, 17),
      color: i % 3 ? '#92d437' : '#ffc546',
    });
  }
}

export {
  tell,
  focusShot,
  burst,
  notice,
  gust,
  ring,
  juice,
  crescent,
  number,
  slam,
  flutterLeaves,
  dust,
  scar,
  updateEffects,
  weatherStep,
};
