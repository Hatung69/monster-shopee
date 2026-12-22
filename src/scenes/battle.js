import {bombPoint} from '../hunter/field-items.js';
import { environmentView } from '../world/shared/environment-view.js';
import { activeEncounter, feedback, session, viewport } from '../game/state.js';
import { TAU, abs, clamp, cos, min, sin } from '../core/math.ts';
import { arenaView } from '../game/arena.js';
import { drawNotifications } from '../ui/notifications.js';
import {
  GOLD,
  INK,
  UI_FONT,
  WHITE,
  c,
  end,
  grad,
  halo,
  label,
  oval,
  poly,
  rect,
  save,
} from '../core/canvas.js';
import { projectedShadows, groundPulse } from '../world/shared/atmosphere.js';
import { damageText, drawEffects, drawScars } from '../effects/draw.js';
import { drawHunterExtras } from '../effects/hunter-extras.js';
import { drawIaiScreenCut } from '../effects/longsword.js';
import { drawHammerTerrain } from '../effects/hammer.js';
import { drawBowAim } from '../effects/bow.js';
import { drawBolt } from '../effects/arrows.js';
import { bossView } from '../bosses/views.js';
import { bossModel } from '../bosses/registry.js';
import { drawSprint, hunter } from '../hunter/draw.js';
import { drawHUD } from '../ui/hud.js';
import { drawAiDebug, drawHitboxDebug } from '../ui/debug-overlay.js';
import { battleTransform } from '../core/viewport.js';
import { PARTY_COLORS } from '../core/colors.js';

import { hunterConditions } from '../effects/conditions.js';
function drawHunterAfterimages(h) {
  const past = h.motion?.after;
  if (!past) return;
  for (let i = min(viewport.lowFX ? 1 : 3, past.length) - 1; i >= 0; i--) {
    const sample = past[i];
    save(sample.x, sample.y, 0, sample.f, 1);
    c.globalAlpha = (h.action === 'iai' || h.action === 'spine' ? 0.24 : 0.165) - 0.046 * i;
    hunter(h, false, sample.pose);
    end();
  }
}

function stunStars() {
  const low = viewport.lowFX;
  const count = low ? 3 : 7;
  const center = bossModel().head(session.rig, -94);
  save(center.x, center.y, -0.08 * session.boss.f);
  oval(0, 0, 79, 18, null, '#ffe78485', 2);
  for (let i = 0; i < count; i++) {
    const a = session.time * 3.7 + (i * TAU) / count;
    const pulse = 0.5 + 0.5 * cos(session.time * 9 + i * 4);
    const size = 0.82 + 0.21 * sin(a) + 0.29 * pulse;
    save(79 * cos(a), 18 * sin(a) + 6 * cos(3 * a), a * 1.35, size);
    halo(0, 0, 29, '#ffac11', 0.91);
    if (!low) halo(0, 0, 44, '#ffda3e', 0.59);
    poly([0, -15, 4, -5, 15, -4, 7, 3, 9, 14, 0, 8, -9, 14, -7, 3, -15, -4, -4, -5], GOLD, INK, 1.7);
    poly([0, -11, 2, -2, 10, -3, 3, 2, 6, 9, 0, 5, -6, 9, -3, 2, -10, -3, -2, -2], '#fffbc5');
    if (!low) {
      halo(0, 0, 12, '#fff2a3', 0.7 + pulse * 0.3);
      poly([16, -16, 18, -10, 23, -8, 18, -6, 16, 0, 14, -6, 9, -8, 14, -10], WHITE);
    }
    end();
  }
  end();
}

function battle() {
  let p = session.player,
    b = session.boss,
    { z, sx, sy } = battleTransform();
  const arena = arenaView();
  if (session.training) {
    arena.backdrop(sx, sy, z, b);
    save(sx, sy, 0, z);
    drawScars();
    arena.dummy(b, session.training, session.rig);
    oval(p.x, 4, 36 + p.y * 0.05, 7, '#41241377');
  } else {
    const view = bossView();
    const { monster, warnings, drawPartDebris } = view;
    const { trapArt } = arena;
    arena.backdrop(sx, sy, z, b);
    view.backdropOverlay?.(sx, sy, z, b);
    save(sx, sy, 0, z);
    environmentView(activeEncounter().environment)(session.hazards);
    projectedShadows(p, b, view);
    if (session.snare) trapArt(session.snare.x, false);
    if (b.caught > 0) trapArt(b.trapX, true);
    groundPulse(p, b, view);
    drawScars();
    drawPartDebris(session.partDebris);
    oval(b.x, 6, 184 + b.y * 0.32, 17, '#090e18ae');
    oval(p.x, 4, 36 + p.y * 0.05, 7, '#050e19a9');
    warnings(true);
    save(b.x, b.y, 0, b.f, 1);
    monster(session.rig, b);
    end();
    if (b.caught > 0) trapArt(b.trapX, true, true);
    warnings(false);
  }
  drawHammerTerrain();
  if (b.move === 'down' && b.downCause === 'stun') stunStars();
  if (p.sprinting || p.trace.length) drawSprint(p);
  if (p.action === 'roll' || p.glint > 0) drawHunterAfterimages(p);
  if (p.heal > 0) halo(p.x, p.y - 55, 99, '#18ed84', p.heal);
  if (session.party) {
    for (const { hunter: peer } of session.party) {
      if (peer === p) continue;
      oval(peer.x, 4, 36 + peer.y * 0.05, 7, '#050e19a9');
      if (
        peer.glint > 0 &&
        (peer.action === 'iai' ||
          peer.action === 'helm' ||
          peer.action === 'spine' ||
          peer.action === 'dance')
      )
        drawHunterAfterimages(peer);
      save(peer.x, peer.y, 0, peer.f, 1);
      c.globalAlpha = peer.action === 'faint' ? 1 - 0.35 * clamp(peer.at / peer.duration) : 1;
      hunter(peer);
      hunterConditions(peer);
      end();
      label(
        peer.hp <= 0 ? 'DOWN' : 'P' + (peer.id + 1),
        peer.x,
        peer.y - 147,
        20,
        PARTY_COLORS[peer.id],
        'center',
        'bold ',
        UI_FONT,
        3,
      );
    }
  }
  save(p.x, p.y, 0, p.f, 1);
  if (p.inv > 0.3 && p.action === 'hurt' && p.hp > 0)
    c.globalAlpha = 0.84 + 0.14 * sin(session.time * 32);
  hunter(p);
  hunterConditions(p);
  end();
  drawHunterExtras(p);
  arena.extras?.(p, b);
  drawEffects(-sy / z);
  for (const bolt of session.bolts) drawBolt(bolt);
  if(p.bomb){
 const {x,y}=bombPoint(p.bomb);
 save(x,y);
 c.beginPath();c.arc(0,0,12,0,Math.PI*2);c.fillStyle='#362333';c.fill();c.lineWidth=2;c.strokeStyle='#ffbc60';c.stroke();
 c.fillStyle='#fff5aa';c.fillRect(-4,-16,6,7);c.fillRect(-6,-6,4,3);
 end();
 }
  arena.foreground();
  damageText();
  drawBowAim(p, z);
  drawHitboxDebug();
  end();
  arena.overlay();
  if (feedback.flare > 0) {
    let x = sx + feedback.impact.x * z,
      y = sy + feedback.impact.y * z;
    save(x, y);
    c.globalAlpha = clamp(feedback.flare * 3);
    const rays = viewport.lowFX ? 18 : 53;
    for (let i = 0; i < rays; i++) {
      let a = i * 2.4;
      save(0, 0, a);
      let l = 89 + abs(sin(73 * i)) * 333;
      poly([l, 0, l * 2.2, 2, l * 4, 13], i % 4 ? '#fff0b87a' : '#060b1775');
      end();
    }
    end();
  }
  if (feedback.focus.time > 0 || feedback.hitCut > 0) {
    let a = clamp(feedback.focus.time * 3 + feedback.hitCut * 4);
    save();
    c.globalAlpha = 0.69 * a;
    rect(
      0,
      0,
      viewport.W,
      viewport.H * 0.051,
      grad(0, 0, 0, viewport.H * 0.051, '#001016', '#02101500'),
    );
    rect(
      0,
      viewport.H * 0.944,
      viewport.W,
      viewport.H * 0.056,
      grad(0, viewport.H * 0.944, 0, viewport.H, '#02101500', '#001016'),
    );
    if (feedback.hitCut > 0.085) {
      let x = sx + feedback.impact.x * z,
        y = sy + feedback.impact.y * z;
      let g = c.createRadialGradient(x, y, 11, x, y, viewport.W * 0.68);
      g.addColorStop(0, '#fff1aa');
      g.addColorStop(0.12, '#ffd96011');
      g.addColorStop(0.61, '#140d21a1');
      g.addColorStop(1, '#04131fef');
      rect(0, 0, viewport.W, viewport.H, g);
    }
    end();
  }
  if (session.mode === 'ending' && b.hp <= 0) {
    const fade = clamp(2.18 - session.finishTime);
    save();
    c.globalAlpha = fade;
    rect(0, 0, viewport.W, viewport.H * 0.061, '#061117');
    rect(0, viewport.H * 0.939, viewport.W, viewport.H * 0.061, '#061117');
    for (let j = 0; j < (viewport.lowFX ? 20 : 56); j++) {
      let y = (j * 0.753 + session.time * 0.38) % 1;
      oval(
        viewport.W * (0.5 + 0.51 * sin(j * 61)),
        (1 - y) * viewport.H,
        1.4 + (j % 3),
        2.2 + (j % 3),
        '#ffdc74',
      );
    }
    end();
  }
  if (feedback.flash > 0) {
    save();
    c.globalAlpha = feedback.flash;
    rect(0, 0, viewport.W, viewport.H, '#fff9df');
    end();
  }
  if (p.red > 0) {
    save();
    c.globalAlpha = clamp(p.red * 1.65);
    const width = viewport.W * 0.19;
    const edge = c.createLinearGradient(0, 0, width, 0);
    edge.addColorStop(0, '#f20c14');
    edge.addColorStop(0.16, '#ed0710ad');
    edge.addColorStop(0.48, '#db000941');
    edge.addColorStop(1, '#cb000000');
    rect(0, 0, width, viewport.H, edge);
    c.translate(viewport.W, 0);
    c.scale(-1, 1);
    rect(0, 0, width, viewport.H, edge);
    end();
  }
  drawIaiScreenCut(feedback.iaiCut, sx, sy, z);
  drawNotifications();
  if (session.mode === 'play') drawHUD(true);
  drawAiDebug();
}

// The hunter and sensor panels render separately from the shaking camera.

export { battle };
