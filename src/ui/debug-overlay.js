import { c, end, label, oval, rect, save, UI_FONT } from '../core/canvas.js';
import { activeEncounter, session, viewport } from '../game/state.js';
import { zones } from '../combat/zones.js';
import { weakPoint } from '../combat/attributes.ts';
import { bombPoint } from '../hunter/field-items.js';
import { abs, clamp } from '../core/math.ts';

/**
 * World-space Hitbox Debug overlay (toggle with F3).
 * Strictly read-only: never mutates simulation state.
 */
export function drawHitboxDebug() {
  if (!viewport.debug?.hitboxes) return;
  const p = session.player;
  const b = session.boss;
  if (!p || !b) return;
  const profile = activeEncounter().profile;

  save();
  // Boss hurtboxes
  for (const z of zones()) {
    const isWeak = !!session.training || weakPoint(profile, z.key, (b.wound?.[z.key] ?? 0) > 0);
    const stroke = isWeak ? '#ffad33' : '#58e8ff';
    const fill = isWeak ? '#ffad3324' : '#58e8ff1a';
    oval(z.x, z.y, z.r, z.r, fill, stroke, 2);
    const mult = profile.multipliers?.[z.key] ?? 1;
    label(
      z.key + ' ×' + mult.toFixed(2),
      z.x,
      z.y - z.r - 6,
      13,
      stroke,
      'center',
      'bold ',
      UI_FONT,
      2.5,
    );
  }

  // Hunter hurtbox
  const hColor = p.inv > 0 ? '#7affc2' : '#ff6870';
  rect(p.x - 24, p.y - 110, 48, 110, hColor + '1f');
  c.strokeStyle = hColor;
  c.lineWidth = 2;
  c.strokeRect(p.x - 24, p.y - 110, 48, 110);
  label(
    p.action + (p.inv > 0 ? ' [INV]' : ''),
    p.x,
    p.y - 118,
    13,
    hColor,
    'center',
    'bold ',
    UI_FONT,
    2.5,
  );

  // Active snare trap
  if (session.snare) {
    oval(session.snare.x, -6, 95, 22, '#a6ff5722', '#a6ff57', 2);
    label('TRAP', session.snare.x, -34, 12, '#a6ff57', 'center', 'bold ', UI_FONT, 2);
  }

  // Active thrown bomb & blast radius
  if (p.bomb) {
    const at = bombPoint(p.bomb);
    oval(at.x, at.y, p.bomb.radius, p.bomb.radius, '#ffa53c18', '#ffa53c', 1.8);
  }

  // Active bolts
  for (const bolt of session.bolts ?? []) {
    oval(bolt.x, bolt.y, 10, 10, '#88f4ff33', '#88f4ff', 1.5);
  }
  end();
}

/**
 * Screen-space Monster AI & Status Buildup Debug overlay (toggle with F4).
 * Strictly read-only: never mutates simulation state.
 */
export function drawAiDebug() {
  if (!viewport.debug?.ai) return;
  const p = session.player;
  const b = session.boss;
  if (!p || !b) return;
  const profile = activeEncounter().profile;
  const dist = Math.round(abs(p.x - b.x));
  const behind = (p.x - b.x) * b.f > 66;
  const phase = b.finalRush
    ? 'LAST STAND'
    : b.rage
      ? 'ENRAGE'
      : b.aggressive
        ? 'AGGRESSIVE'
        : 'NORMAL';
  const hpPct = b.max > 0 ? Math.round((b.hp / b.max) * 100) : 0;
  const prog = b.d > 0 ? clamp(b.t / b.d) : 0;

  const lines = [
    `AI DEBUG [F4]  ·  ${phase}  ·  HP ${Math.ceil(b.hp)}/${b.max} (${hpPct}%)`,
    `Move: ${b.move}  (${b.t.toFixed(2)}s / ${b.d.toFixed(2)}s)  ·  Energy: ${Math.round(b.energy ?? 0)}`,
    `Dist: ${dist}px  ·  Behind: ${behind ? 'YES' : 'no'}  ·  Facing: ${b.f > 0 ? 'L' : 'R'}`,
    `Queue: ${b.comboQueue?.length ? b.comboQueue.join(' → ') : '—'}`,
    `History: ${b.history?.length ? b.history.join(', ') : '—'}`,
    `Stun: ${Math.round(b.ko ?? 0)}/${Math.round(b.koThreshold ?? profile.stunThreshold ?? 0)}  ·  Para: ${Math.round(b.shock ?? 0)}/${Math.round(b.shockThreshold ?? profile.paralysis?.threshold ?? 0)}`,
    `Poison: ${Math.round(b.venom ?? 0)}/${Math.round(b.venomThreshold ?? profile.poison?.threshold ?? 0)}  ·  Stagger: ${Math.round(b.stagger ?? 0)}`,
  ];

  const pad = 12;
  const lineH = 18;
  const boxW = 390;
  const boxH = pad * 2 + lines.length * lineH + 10;
  const x = 18;
  const y = Math.max(180, (viewport.H ?? 720) - boxH - 18);

  save();
  rect(x, y, boxW, boxH, '#071419d8');
  c.strokeStyle = '#6fe2ff88';
  c.lineWidth = 1.5;
  c.strokeRect(x, y, boxW, boxH);

  // Move progress bar
  rect(x + pad, y + pad + lineH * 2 - 4, boxW - pad * 2, 4, '#18333d');
  rect(x + pad, y + pad + lineH * 2 - 4, (boxW - pad * 2) * prog, 4, '#ffd966');

  for (let i = 0; i < lines.length; i++) {
    label(
      lines[i],
      x + pad,
      y + pad + 13 + i * lineH + (i >= 2 ? 6 : 0),
      13,
      i === 0 ? '#ffe58f' : '#d8f6ff',
      'left',
      i === 0 ? 'bold ' : '',
      UI_FONT,
      2,
    );
  }
  end();
}
