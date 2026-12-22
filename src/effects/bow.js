import { c, end, halo, layer, line, oval, poly, save, WHITE } from '../core/canvas.js';
import { clamp, cos, PI, sin, TAU } from '../core/math.ts';
import { controls, session, viewport } from '../game/state.js';
import { arrowHits, bowReady, bowSight, bowTarget } from '../combat/bow.js';
import { aimRay } from '../combat/ranged.js';
import { bow } from '../content/weapons.ts';

const outline = '#092238';
const onTarget = '#83faff';
const offTarget = '#ffda61';
const beams = new Map();

function spreadLight(length, color) {
  // Feather the cone at the two outer arrow angles and fade out past the cursor.
  const width = 512;
  const height = 224;
  if (!beams.has(color)) {
    beams.set(
      color,
      layer(width, height, () => {
        const half = (2 * bow.spreadStep) / TAU;
        const light = c.createConicGradient(PI, 0, height / 2);
        light.addColorStop(0.5 - 1.2 * half, color + '00');
        light.addColorStop(0.5 - 0.75 * half, color + 'a0');
        light.addColorStop(0.5, color);
        light.addColorStop(0.5 + 0.75 * half, color + 'a0');
        light.addColorStop(0.5 + 1.2 * half, color + '00');
        c.fillStyle = light;
        c.fillRect(0, 0, width, height);
        c.globalCompositeOperation = 'destination-in';
        const falloff = c.createRadialGradient(0, height / 2, 0, 0, height / 2, width);
        falloff.addColorStop(0, '#ffffff00');
        falloff.addColorStop(0.18, '#ffffff60');
        falloff.addColorStop(0.7, '#ffffff42');
        falloff.addColorStop(1, '#ffffff00');
        c.fillStyle = falloff;
        c.fillRect(0, 0, width, height);
      }),
    );
  }
  const reach = Math.max(170, length * 1.16);
  const span = (reach * height) / width;
  c.drawImage(beams.get(color), 0, -span / 2, reach, span);
}

function guide(start, length, width, color) {
  if (length < start + 10) return;
  const track = [start, 0, length, 0];
  save();
  c.setLineDash([13, 7]);
  c.lineCap = 'round';
  line(track, '#07172aec', width + 3.3);
  line(track, color, width);
  end();
}

function reticle(x, y, color, charge, zoom) {
  save(x, y, 0, 1 / zoom);
  const r = 17 - 5 * charge;
  if (!viewport.lowFX) halo(0, 0, 33, color, 0.22 + charge * 0.24);
  oval(0, 0, r, r, null, outline, 4);
  oval(0, 0, r, r, null, color, 2);
  for (let i = 0; i < 4; i++) {
    const tick = [r - 3, 0, r + 6, 0];
    line(tick, outline, 4);
    line(tick, WHITE, 2);
    c.rotate(PI / 2);
  }
  if (charge > 0) {
    for (let i = 0; i < 3; i++) {
      const start = -PI / 2 + (i * TAU) / 3 + 0.09;
      const part = clamp(3 * charge - i);
      c.beginPath();
      c.arc(0, 0, 24, start, start + TAU / 3 - 0.18);
      c.strokeStyle = '#092238ae';
      c.lineWidth = 5;
      c.stroke();
      if (!part) continue;
      c.beginPath();
      c.arc(0, 0, 24, start, start + (TAU / 3 - 0.18) * part);
      c.strokeStyle = color;
      c.lineWidth = 3;
      c.stroke();
    }
  }
  oval(0, 0, 2.8, 2.8, WHITE, outline, 1.6);
  end();
}

function drawBowAim(p, zoom) {
  if (
    session.mode !== 'play' ||
    session.paused ||
    controls.wheelHeld ||
    !bowSight(p) ||
    (!controls.keys.aimPoint && p.action !== 'draw')
  )
    return;
  const mark = bowTarget(p);
  const { x, y, angle } = aimRay(p, mark, bow.originHeight);
  const dx = cos(angle),
    dy = sin(angle);
  const range = bow.speed * bow.lifetime;
  const distance = Math.hypot(mark.x - x, mark.y - y);
  const hit = arrowHits(x, y, dx, dy, range)[0];
  const color = hit ? onTarget : offTarget;
  if (!bowReady(p)) {
    reticle(mark.x, mark.y, color, 0, zoom);
    return;
  }
  const charge = p.action === 'draw' ? p.level / 3 : 0;
  const pierce = p.action === 'pierce';
  const length = Math.min(range, Math.max(distance - 21 / zoom, hit?.distance ?? 0));
  save(x, y, angle);
  c.globalAlpha *= p.action === 'rest' ? 0.62 : 0.95;
  if (p.action === 'fan') spreadLight(length, color);
  const level = p.action === 'fan' ? 3 : p.level;
  const start = 16 + 112 * bow.arrowScale[level] - 34 * (p.motion?.pose?.draw ?? 0);
  guide(
    Math.max(72, Math.min(start, length * 0.7)),
    pierce ? range : length,
    pierce ? 3.8 : p.action === 'fan' ? 3.6 : 2.4,
    charge === 1 ? WHITE : color,
  );
  if (hit && hit.distance > 72 && Math.abs(hit.distance - distance) * zoom > 32) {
    save(hit.distance, 0, PI / 4, 1 / zoom);
    poly([-5, -5, 5, -5, 5, 5, -5, 5], color, outline, 2);
    end();
  }
  end();
  reticle(mark.x, mark.y, color, charge, zoom);
}

export { drawBowAim };
