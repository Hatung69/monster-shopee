import { TAU, max } from './math.ts';
import { INK, GOLD, WHITE } from './colors.js';

const $ = (id) => document.getElementById(id),
  canvas = /** @type {HTMLCanvasElement} */ ($('scene')),
  main = canvas.getContext('2d', { alpha: false });
let c = main;
const UI_FONT = '"Google Sans",sans-serif';
export const DISPLAY_FONT = '"ADLaM Display",' + UI_FONT;

function grad(x, y, u, v, ...stops) {
  let g = c.createLinearGradient(x, y, u, v);
  stops.forEach((h, i) => g.addColorStop(i / (stops.length - 1), h));
  return g;
}

function rect(x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}

function save(x = 0, y = 0, r = 0, s = 1, sy = s) {
  c.save();
  c.translate(x, y);
  if (r) c.rotate(r);
  if (s !== 1 || sy !== 1) c.scale(s, sy);
}

function end() {
  c.restore();
}
const paths = new Map();
function paint(p, f, s, w) {
  if (f) {
    c.fillStyle = f;
    c.fill(p);
  }
  if (s) {
    c.strokeStyle = s;
    c.lineWidth = w;
    c.stroke(p);
  }
}

function path(d, f, s, w = 1) {
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  paint(p, f, s, w);
}

function poly(a, f, s, w = 1, close = true) {
  c.beginPath();
  c.moveTo(a[0], a[1]);
  for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]);
  if (close) c.closePath();
  if (f) {
    c.fillStyle = f;
    c.fill();
  }
  if (s) {
    c.strokeStyle = s;
    c.lineWidth = w;
    c.stroke();
  }
}

function line(a, s, w = 1) {
  poly(a, null, s, w, false);
}

function oval(x, y, w, h, col, stroke, sw = 1, r = 0) {
  c.beginPath();
  c.ellipse(x, y, max(0.01, w), max(0.01, h), r, 0, TAU);
  if (col) {
    c.fillStyle = col;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = sw;
    c.stroke();
  }
}

const halos = new Map();
function haloSprite(color) {
  let sprite = halos.get(color);
  if (sprite) return sprite;
  if (halos.size >= 64) halos.clear();
  sprite = layer(
    128,
    128,
    () => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, color);
      g.addColorStop(1, color.slice(0, 7) + '00');
      rect(0, 0, 128, 128, g);
    },
    1,
  );
  halos.set(color, sprite);
  return sprite;
}

function halo(x, y, r, color, strength = 1) {
  if (r <= 0 || strength <= 0) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= strength;
  if (typeof color === 'string' && color.startsWith('#') && color.length >= 7) {
    c.drawImage(haloSprite(color), x - r, y - r, r * 2, r * 2);
  } else {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    rect(x - r, y - r, r * 2, r * 2, g);
  }
  end();
}

/**
 * @param {string | CanvasGradient} [color]
 * @param {CanvasTextAlign} [align]
 */
function label(
  t,
  x,
  y,
  size,
  color = WHITE,
  align = 'left',
  font = 'bold ',
  family = UI_FONT,
  stroke = 0,
) {
  c.font = font + size + 'px ' + family;
  c.textAlign = align;
  c.fillStyle = color;
  if (stroke) {
    c.lineWidth = stroke;
    c.strokeStyle = '#1c100b';
    c.strokeText(t, x, y);
  }
  c.fillText(t, x, y);
}

function layer(w, h, draw, ratio = 1) {
  let a = document.createElement('canvas');
  a.width = Math.ceil(w * ratio);
  a.height = Math.ceil(h * ratio);
  let old = c;
  c = a.getContext('2d');
  c.scale(ratio, ratio);
  c.lineJoin = 'round';
  draw();
  c = old;
  return a;
}

function icon(id, draw) {
  let a = /** @type {HTMLCanvasElement} */ ($(id));
  if (!a.getContext) a = a.querySelector('canvas');
  c = a.getContext('2d');
  c.clearRect(0, 0, a.width, a.height);
  c.save();
  c.scale(a.width / 100, a.width / 100);
  draw();
  end();
  c = main;
}

function setTarget(context) {
  c = context;
}

export {
  grad,
  save,
  path,
  end,
  c,
  line,
  oval,
  poly,
  halo,
  layer,
  $,
  GOLD,
  paint,
  rect,
  INK,
  WHITE,
  UI_FONT,
  icon,
  paths,
  canvas,
  label,
  main,
  setTarget,
};

export function along(a, b, fn) {
  let dx = b.x - a.x,
    dy = b.y - a.y;
  save(a.x, a.y, Math.atan2(dy, dx));
  fn(Math.hypot(dx, dy));
  end();
}
