import { feedback, viewport } from '../game/state.js';
import { min, clamp, pow, sin, smooth } from '../core/math.ts';
import {
  c,
  save,
  end,
  rect,
  grad,
  DISPLAY_FONT,
  label,
  UI_FONT,
  halo,
  poly,
  line,
} from '../core/canvas.js';
import { badge, iconTone, toneFill } from './conditions.js';

const styles = {
  'PERFECT DODGE': 'speed',
  'PERFECT GUARD': 'armor',
  'GUARD BREAK!': 'wound',
  'IAI SPIRIT SLASH': 'blade',
  'HEAVENLY BLADE DANCE': 'blade',
  'HAMMER COUNTER': 'hammer',
  'STUN!': 'stun',
  POISON: 'poison',
  PARALYSIS: 'shock',
  'PART BROKEN!': 'wound',
  'TAIL SEVERED!': 'wound',
  'VINE TRAP': 'trap',
  'FLASH KNOCKDOWN': 'flash',
  BLINDED: 'flash',
  'WALL SLAM!': 'down',
  'FLINCH SHOT': 'down',
  'ROCKFALL!': 'down',
  'TIMBER!': 'trap',
  ENRAGED: 'rage',
  'LAST STAND': 'lastStand',
  EXHAUSTED: 'wind',
};
// Mirror the gems but stagger their sparks. Notice time freezes with the effect.
function drawGem(x, t, intro, side, { color, glow }) {
  const pulse = 0.5 + 0.5 * sin(t * 10);
  const flare = (1 - intro) ** 2;
  save(x, 0);
  halo(0, 0, 49, glow, 0.56 + pulse * 0.21 + flare * 0.3);
  save(0, 0, 0, 1, 0.2);
  halo(0, 0, 58, color, 0.62);
  end();

  const count = viewport.lowFX ? 9 : 18;
  for (let j = 0; j < count; j++) {
    const u = (t * (1.33 + (j % 5) * 0.24) + j * 0.618 + side * 0.08 + 1) % 1;
    const lift = j % 2 ? -1 : 1;
    const travel = 1 - (1 - u) ** 2;
    const px = -14 + 19 * sin(j * 31) + travel * (38 + (j % 4) * 9);
    const py = lift * (5 + travel * (14 + 13 * sin(j * 7.1)) + u * 7);
    const size = Math.sqrt(sin(u * Math.PI));
    save(px, py, lift * (0.76 - 0.58 * u), size);
    c.globalAlpha *= size;
    if (j % 3 === 0) {
      halo(0, 0, 10, glow, 0.83);
      poly([-4, 0, -1, -1, 0, -5, 1, -1, 4, 0, 1, 1, 0, 5, -1, 1], '#fffbe2', glow, 1);
    } else {
      const length = 5 + (j % 4) * 3;
      poly([-length, 0, 0, -1.5, 3, 0, 0, 1.5], color, '#35102691', 1.1);
      line([-length * 0.38, 0, 1, 0], '#fffbe8', 1);
    }
    end();
  }

  save(0, 0, 0, 0.95 + pulse * 0.07 + flare * 0.15);
  poly([-25, 0, 0, -15, 25, 0, 0, 15], '#210f22ac', color, 1.5);
  poly([-20, 0, 0, -11, 20, 0, 0, 11], grad(0, -11, 0, 11, '#fffef1', color, glow));
  poly([-20, 0, 0, -11, -6, 0, 0, 11], color);
  poly([-12, 0, 0, -6, 12, 0, 0, 6], '#fffdec');
  halo(0, 0, 21, color, 0.46 + pulse * 0.28);
  end();
  end();
}

export function drawNotifications() {
  if (!feedback.notices.length) return;
  const baseline = Math.max(viewport.H * 0.22, 112);
  for (const [i, v] of feedback.notices.entries()) {
    const icon = styles[v.text];
    const tone = icon ? iconTone(icon) : { color: v.color, glow: v.color };
    const { color, glow } = tone;
    const intro = clamp(v.t / 0.18),
      exit = clamp((v.d - v.t) / 0.21);
    const scale = min(1, viewport.W / 1270) * (1 + 0.13 * pow(1 - intro, 2));
    const width = min(337, 99 + v.text.length * 12);
    save(viewport.W / 2, baseline + i * 94 - (1 - intro) * 13, 0, scale);
    c.globalAlpha = exit;
    const edge = width * (0.64 + intro * 0.36);
    rect(
      -edge,
      -34,
      edge * 2,
      68,
      grad(-edge, 0, edge, 0, '#07121a00', '#061421f2', '#061421f2', '#07121a00'),
    );
    for (const side of [-1, 1]) {
      save(0, 0, 0, side, 1);
      line(
        [0, -33, edge - 42, -33, edge, -24],
        grad(0, 0, edge, 0, color + '44', color, color + '00'),
        2,
      );
      drawGem(width - 16 + 17 * (1 - smooth(intro)), v.t, intro, side, tone);
      end();
    }
    save(0, v.sub ? -6 : 0, 0, edge / 54, 1);
    halo(0, 0, 54, glow, 0.29 + 0.33 * (1 - intro));
    end();
    save();
    c.shadowColor = glow;
    c.shadowBlur = viewport.lowFX ? 5 : 9;
    const y = v.sub ? 6 : 13;
    label(
      v.text,
      0,
      y,
      min(40, 824 / v.text.length),
      toneFill(tone, y - 32, y + 3),
      'center',
      '400 ',
      DISPLAY_FONT,
      5,
    );
    end();
    if (v.sub) {
      const subIcon =
        v.sub === 'ATTACK UP' ? 'attack' : v.sub === 'SHOCKWAVE COUNTER' ? 'counter' : icon;
      const subTone = subIcon ? iconTone(subIcon) : tone;
      const w = 34 + v.sub.length * 5.8;
      poly([-w - 9, 28, -w, 13, w, 13, w + 9, 28, w, 43, -w, 43], '#07141afa', subTone.color, 1.5);
      badge(subIcon ?? 'flash', -w + 16, 28, 0.78, subTone);
      label(
        v.sub,
        13,
        35,
        19,
        subTone.warm ? toneFill(subTone, 20, 40) : subTone.color,
        'center',
        'bold ',
        UI_FONT,
      );
    } else badge(icon ?? 'flash', 0, -32, 0.86, tone);
    end();
  }
}
