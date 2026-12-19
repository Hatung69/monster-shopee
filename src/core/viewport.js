import { activeEncounter, feedback, session, viewport } from '../game/state.js';
import { canvas } from './canvas.js';
import { abs, clamp, max, min, mix } from './math.ts';

// Viewport scaling and title tableau.
function resize() {
  let w = innerWidth,
    h = innerHeight;
  viewport.dpr = Math.min(
    viewport.lowFX ? 1.18 : 2,
    devicePixelRatio || 1,
    (viewport.lowFX ? 1330 : 2350) / Math.max(w, h),
  );
  canvas.width = Math.round(w * viewport.dpr);
  canvas.height = Math.round(h * viewport.dpr);
  viewport.unit = min(w / 1600, h / 850);
  viewport.W = w / viewport.unit;
  viewport.H = h / viewport.unit;
  viewport.dirty = true;
  document.documentElement.style.setProperty('--u', min(w / 1550, h / 822) + 'px');
}

function cameraStep(dt) {
  const { cameraLeft, cameraRight } = activeEncounter();
  let p = session.player,
    b = session.boss,
    d = abs(p.x - b.x),
    target = clamp((p.x + b.x) * 0.5 + 72 * b.f, cameraLeft, cameraRight);
  if (b.move === 'ram') target = mix(target, b.x + b.aimDir * 75, 0.35);
  if (p.action === 'mount' || p.action === 'hook') target = mix(target, b.x - 42 * b.f, 0.72);
  if (p.action === 'charge' && p.level > 1) target = mix(target, p.x, 0.16);
  if (session.mode === 'ending' && b.hp <= 0) target = mix(target, b.x - 96 * b.f, 0.76);
  let z = 1 + 0.12 * clamp((980 - d) / 690 + (p.action === 'charge' ? 0.39 : 0)) * (1 - session.rig.air);
  viewport.cam.x = mix(viewport.cam.x, target, 1 - Math.exp(-dt * 5.4));
  viewport.cam.z = mix(viewport.cam.z, z, 1 - Math.exp(-dt * 4.5));
  let gy = viewport.H * 0.752;
  let span = max(abs(viewport.cam.x - b.x) + 515, abs(viewport.cam.x - p.x) + 162);
  let fit = min(
    viewport.W / 1410,
    viewport.H / 891,
    viewport.W / (span * 2.02 * viewport.cam.z),
    (gy - 32) / (viewport.cam.z * (534 + max(0, -b.y))),
  );
  viewport.cam.base =
    session.elapsed <= 0.06 ? fit : min(fit * 1.05, mix(viewport.cam.base, fit, 1 - Math.exp(-dt * 7)));
  viewport.cam.gy = gy + min(26, 70 * feedback.focus.time);
}

export { resize, cameraStep };
