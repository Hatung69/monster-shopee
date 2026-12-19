import { charge } from '../content/balance.ts';
import {
  $,
  INK,
  UI_FONT,
  WHITE,
  c,
  end,
  grad,
  label,
  line,
  main,
  oval,
  path,
  poly,
  rect,
  save,
  setTarget,
} from '../core/canvas.js';
import { PI, TAU, abs, clamp, floor, seconds } from '../core/math.ts';
import { wear } from '../hunter/armor.js';
import { gem, hudText, panelCanvas } from './primitives.js';
import { ARMS, ART_RECOVERY, artSeconds } from '../content/weapons.ts';
import { MAX_HP } from '../content/balance.ts';
import { edge, tiers } from '../combat/status.js';
import { activeEncounter, controls, feedback, session } from '../game/state.js';
import { moveDir } from '../input/buffer.js';
import { sensorHud } from './radar.js';
import { supplies } from './supplies.js';

function ribbons(x, y, w, h, v, trail, fill) {
  save(x, y);
  const cut = (d, k) => [-6, k, w - 12, k, w + 7 - d, h * 0.5, w - 13, h - k, -5, h - k];
  poly(cut(0, -3), '#1b1e18', INK, 2);
  poly(cut(3, -1.2), '#ebd798');
  poly(cut(6, 0.2), '#182122');
  save();
  let p = new Path2D();
  p.moveTo(0, 2);
  p.lineTo(w - 13, 2);
  p.lineTo(w - 4, h * 0.5);
  p.lineTo(w - 14, h - 2);
  p.lineTo(0, h - 2);
  p.closePath();
  c.clip(p);
  rect(0, 0, trail * w, h, '#df4727');
  rect(0, 0, w * v, h, fill);
  rect(0, 2, w * v, h * 0.26, '#fff5d947');
  rect(0, h - 5, w * v, 4, '#09201447');
  rect(w * v - 3, 0, 3, h, '#fbfff1');
  for (let i = 1; i < 8; i++) line([(w * i) / 8, h - 1, (w * i) / 8, h - 6], '#09211e81', 1.5);
  end();
  end();
}
function portrait(x, y) {
  save(x, y);
  let gold = grad(0, -43, 0, 43, '#fffaab', '#eebd68', '#785629', '#efcc88');
  for (let i = 0; i < 8; i++) {
    save(0, 0, PI * i * 0.25);
    poly([-7, -39, 0, -48 + (i % 2) * 5, 7, -39, 0, -32], gold, INK, 2);
    end();
  }
  oval(0, 0, 40, 40, '#132f28', INK, 3);
  oval(0, 0, 38, 38, grad(0, -38, 0, 38, '#0b2625', '#457157'), gold, 3);
  save();
  c.beginPath();
  c.arc(0, 0, 35, 0, TAU);
  c.clip();
  wear('mug', 0, 5, 0, 0.263);
  end();
  gem(0, 39, 5, '#a2fc65');
  end();
}
function hunterHud(p) {
  panelCanvas('gear', 460, 162);
  let tint =
    p.weapon >= 2
      ? ARMS[p.weapon].color
      : p.ls
        ? ['#a0bcbb', '#f6ffff', '#ffe049', '#ff4828'][p.spirit]
        : p.charge > charge.warning
          ? '#ff491b'
          : ['#719196', '#ffb34a', '#ff4826', '#ffffc9'][p.level];
  let a = grad(37, 0, 450, 0, '#081d1ceb', '#061711bb', '#061c1400');
  poly([18, 24, 100, 1, 285, 8, 446, 32, 415, 45, 451, 52, 301, 73, 402, 91, 322, 113, 37, 108], a);
  hudText('Hunter', 94, 25, 21, WHITE);
  label(
    p.hp + ' / ' + MAX_HP,
    417,
    26,
    17,
    p.hp < 40 ? '#ffabad' : WHITE,
    'right',
    'bold ',
    UI_FONT,
    3.2,
  );
  ribbons(
    78,
    33,
    355,
    18,
    p.hp / MAX_HP,
    p.trail / MAX_HP,
    grad(0, 0, 0, 18, '#d7ff9d', '#8be763', '#23a769'),
  );
  ribbons(78, 60, 291, 12, p.st / 100, 0, grad(0, 0, 0, 12, '#fff4a1', '#f9dd36', '#d98d25'));
  // The weapon display mirrors the X wheel selection.
  poly(
    [49, 85, 217, 75, 340, 83, 319, 109, 143, 116, 72, 111],
    grad(52, 0, 359, 0, '#101e19', '#12281fc9', '#0c211d00'),
  );
  c.drawImage(/** @type {HTMLCanvasElement} */ ($(ARMS[p.weapon].id).firstElementChild), 74, 77, 42, 42);
  hudText(ARMS[p.weapon].name, 119, 104, p.weapon === 5 ? 15 : 18.5);
  let bar = p.ls
    ? p.spirit === 3
      ? 1
      : p.spiritHits / 3
    : p.weapon >= 2
      ? 1 - p.artCD / ART_RECOVERY
      : p.action === 'charge'
        ? clamp(p.charge / charge.full)
        : 0;
  for (let j = 0; j < 3; j++) {
    let on = (p.ls ? p.spirit : p.weapon >= 2 && p.weapon !== 4 ? floor(bar * 3) : p.level) > j;
    save();
    if (on) {
      c.shadowColor = tint;
      c.shadowBlur = 18;
    }
    gem(255 + j * 25, 96, 7.2, on ? tint : '#0b2427', on ? WHITE : '#dea854');
    end();
  }
  save(243, 110);
  path('M0 1Q42 2 90 -4L82 2Q52 6 0 5Z', '#0b1b22', '#d5c596', 1);
  save();
  c.beginPath();
  c.rect(0, -6, 90 * bar, 14);
  c.clip();
  path('M0 1Q42 2 90 -4L82 2Q52 6 0 5Z', tint);
  end();
  end();
  rect(333, 85, 43, 21, '#061916bc');
  label('X', 354, 101, 15, '#f8da9e', 'center', 'bold ', UI_FONT, 2);
  let col = ['#ef6239', '#ffd55e', '#91f54a', '#62ecff'][tiers(p)];
  path('M80 127L85 120 330 120 345 124 308 137 89 137Z', '#041716', '#d4bc87', 1);
  save();
  c.beginPath();
  c.rect(85, 120, (249 * edge(p)) / 100, 16);
  c.clip();
  for (let [i, h] of ['#fc693a', '#ffdb57', '#98ef66', '#3ddbe9'].entries()) {
    let x = [86, 121, 183, 265][i];
    poly([x + 4, 123, x + [35, 62, 82, 70][i], 123, x + [30, 57, 77, 45][i], 133, x, 133], h);
  }
  end();
  c.drawImage(/** @type {HTMLCanvasElement} */ ($('stoneGlyph')), 341, 110, 34, 34);
  label(p.weapon === 4 ? 'T  Coat' : 'T  Sharpen', 376, 133, 16, col, 'left', 'bold ', UI_FONT, 3);
  let status = [
    p.poison ? 'Poison' : '',
    p.burn ? 'Burning' : '',
    p.ward ? 'Attack up' : '',
    p.demon ? 'Demon Mode' : '',
    p.static ? 'Paralyzed' : '',
    p.sprinting ? 'Sprint' : p.sheathed ? 'Sheathed' : '',
  ].filter(Boolean);
  if (status.length)
    label(
      status.join('   ·   '),
      89,
      157,
      16,
      p.burn || p.poison ? '#ff9774' : '#99ffe3',
      'left',
      'bold ',
      UI_FONT,
      3,
    );
  portrait(47, 50);
}
function drawHUD() {
  let p = session.player,
    b = session.boss;
  function write(node, v) {
    if (node.textContent !== v) node.textContent = v;
  }
  function slot(id, name, n = 0, lit = false) {
    const el = $(id),
      cls = n > 0 ? 'charging' : lit ? 'lit' : '';
    if (el.className !== cls) el.className = cls;
    write(el.lastElementChild, n > 0 ? name + ' ' + Math.ceil(n) + 's' : name);
  }
  let tip = feedback.hintTime > 0 ? feedback.hint : '',
    mounted = p.action === 'mount';
  const normal = ARMS[p.weapon].primary;
  const special = p.weapon === 2 && p.demon ? 'End Demon Mode' : ARMS[p.weapon].secondary;
  const air = p.y < 0 && p.weapon !== 4 && !mounted && p.action === 'rest';
  slot(
    'mainHit',
    mounted ? 'Strike ' + p.mountHits + '/3' : air ? 'Plunging Slash' : normal,
    0,
    controls.keys.primary,
  );
  slot('altHit', mounted ? 'Wall slam' : special, 0, controls.keys.secondary);
  // Follow simulation time so hitstop, wheels and pause also stop or slow the readout.
  const art = $('art'),
    state = p.artCD > 0 ? 'charging' : '';
  if (art.className !== state) art.className = state;
  write($('artName'), ARMS[p.weapon].art);
  write($('artTime'), state ? artSeconds(p.artCD) : '');
  if (state) $('artLine').style.transform = 'scaleX(' + clamp(p.artCD / ART_RECOVERY).toFixed(3) + ')';
  slot('hook', 'Hook', p.hookCD);
  slot('trap', session.snare ? 'Set' : 'Trap ×' + p.traps);
  if (mounted) {
    const { left, right } = activeEncounter();
    let dir = moveDir(),
      ok = !dir || abs((dir > 0 ? right - 129 : left + 129) - b.x) <= 985;
    if (!ok) slot('altHit', 'Launch');
    tip = 'A / D  Steer    ·    Space  Drop';
  }
  if (p.action === 'hone') tip = p.weapon === 4 ? 'Coating arrows…' : 'Sharpening…';
  if (p.action === 'stunned') tip = 'Stunned';
  if (p.action === 'draw') tip = 'W  Wings    ·    S  Tail    ·    Release to fire';
  if (p.action === 'charge' && p.level === 3)
    tip = p.charge > charge.over ? 'Overcharged' : 'Release now!';
  write($('tip'), tip);

  hunterHud(session.player);
  sensorHud(session.boss, session.player);
  supplies(session.player);
  setTarget(main);
  let clock = $('clock').lastElementChild,
    value = seconds(session.elapsed);
  if (clock.textContent !== value) clock.textContent = value;
}

export { drawHUD };
