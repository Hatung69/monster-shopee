import { canLeaveTraining } from '../game/training.js';
import { trainingDps } from '../game/diagnostics.ts';
import { battleTransform } from '../core/viewport.js';
import { returnGate } from '../content/training.ts';
import { charge } from '../content/balance.ts';
import { weaponCard } from '../content/armory.ts';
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
import { ARMS, ART_RECOVERY, artSeconds, greatSword, hammer } from '../content/weapons.ts';
import { MAX_HP } from '../content/balance.ts';
import { drawStates, hunterStates, bossStates, statusPulse } from './conditions.js';
import { edge, tiers } from '../combat/status.js';
import { activeEncounter, controls, feedback, session, viewport } from '../game/state.js';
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
  if (h === 18) statusPulse(session.player, w * v);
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
  const weapon = weaponCard(p);
  const golf = p.weapon === 3 && (p.action === 'charge' || p.action === 'golf');
  let tint = golf
    ? hammer.colors[p.level]
    : p.weapon >= 2
      ? weapon.color
      : p.ls
        ? ['#a0bcbb', '#f6ffff', '#ffe049', '#ff4828'][p.spirit]
        : p.charge > charge.warning
          ? '#ff491b'
          : p.level
            ? greatSword.chargeColors[p.level]
            : '#719196';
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
  c.drawImage(/** @type {HTMLCanvasElement} */ ($(weapon.id).firstElementChild), 74, 77, 42, 42);
  hudText(weapon.name, 119, 104, p.weapon === 5 ? 15 : 18.5);
  let bar = golf
    ? clamp(p.charge / hammer.golf.full)
    : p.ls
      ? p.spirit === 3
        ? 1
        : p.spiritHits / 3
      : p.weapon >= 2
        ? 1 - p.artCD / ART_RECOVERY
        : p.action === 'charge'
          ? clamp(p.charge / charge.full)
          : 0;
  for (let j = 0; j < 3; j++) {
    let on =
      (p.ls ? p.spirit : golf ? p.level : p.weapon >= 2 && p.weapon !== 4 ? floor(bar * 3) : p.level) >
      j;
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
  if (session.training) {
    rect(333, 85, 43, 21, '#061916bc');
    label('X', 354, 101, 15, '#f8da9e', 'center', 'bold ', UI_FONT, 2);
  }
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
  portrait(47, 50);
}
// Keep the expensive panels throttled, except on status changes or refreshes.
let previousHunter = [],
  previousBoss = [];
function changed(states, previous) {
  return (
    states.length !== previous.length ||
    states.some(
      (state, i) =>
        state.name !== previous[i].name ||
        state.time > previous[i].time ||
        state.duration !== previous[i].duration,
    )
  );
}

function drawHUD(throttle = false) {
  const leave = $('trainingLeave');
  leave.hidden = !canLeaveTraining();
  if (!leave.hidden) {
    const { sx, sy, z } = battleTransform();
    leave.style.left = ((sx + returnGate.x * z) / viewport.W) * 100 + '%';
    leave.style.top = ((sy + returnGate.promptY * z) / viewport.H) * 100 + '%';
  }
  if (session.training) {
    const damageNode = $('practiceDamage');
    const text = session.training.damageTotal.toLocaleString('en-US');
    if (damageNode.textContent !== text) damageNode.textContent = text;
    const dpsNode = $('practiceDps');
    if (dpsNode) {
      const dpsText = trainingDps(session.diagnostics).toLocaleString('en-US');
      if (dpsNode.textContent !== dpsText) dpsNode.textContent = dpsText;
    }
    const hitsNode = $('practiceHits');
    if (hitsNode) {
      const hitsText = String(session.diagnostics?.windowHits ?? 0);
      if (hitsNode.textContent !== hitsText) hitsNode.textContent = hitsText;
    }
    const lastNode = $('practiceLast');
    if (lastNode) {
      const lastText = (session.diagnostics?.lastHit ?? 0).toLocaleString('en-US');
      if (lastNode.textContent !== lastText) lastNode.textContent = lastText;
    }
    $('practiceStats').setAttribute('data-blink', String(session.training.damageFlash > 0));
  }
  let p = session.player,
    b = session.boss;
  const hunter = hunterStates(p);
  const boss = bossStates(b);
  const elapsed = session.time - viewport.lastHUD;
  if (
    throttle &&
    viewport.lastHUD &&
    elapsed >= 0 &&
    elapsed <= (viewport.lowFX ? 0.077 : 0.041) &&
    !changed(hunter, previousHunter) &&
    !changed(boss, previousBoss)
  ) {
    if (p.hp > 0 && (p.ward > 0 || p.recovery > 0)) {
      drawStates('hunterStates', hunter);
      setTarget(main);
    }
    return;
  }
  previousHunter = hunter;
  previousBoss = boss;
  viewport.lastHUD = session.time;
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
  const special = ARMS[p.weapon].secondary;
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
  if (p.action === 'stunned') tip = p.static > 0 ? 'Paralyzed' : 'Stunned';
  if (p.action === 'draw')
    tip =
      'Aim with mouse    ·    ' +
      (p.level === 3 ? 'MAX' : 'Lv. ' + p.level) +
      '    ·    Release to fire';
  if (p.action === 'charge' && p.weapon === 3)
    tip =
      'Golf Swing  ·  Lv. ' +
      p.level +
      (p.level === 3 ? ' MAX' : '') +
      '  ·  Swing into an attack to counter';
  else if (p.action === 'charge' && p.level === 3)
    tip = p.charge > charge.over ? 'Overcharged' : 'Release now!';
  const hint = $('tip');
  hint.hidden = !tip;
  write(hint, tip);
  drawStates('hunterStates', hunter);
  drawStates('bossStates', boss, true);

  hunterHud(session.player);
  if (!session.training) sensorHud(session.boss, session.player);
  supplies(session.player);
  setTarget(main);
  let clock = $('clock').lastElementChild,
    limit = session.soloRun?.quest?.timeLimit,
    value = limit
      ? seconds(Math.ceil(Math.max(0, limit - session.elapsed))) + ' left'
      : seconds(session.elapsed);
  const objective = session.soloRun?.quest?.objective;
  if (objective?.type === 'break')
    value += ' · ' + objective.part + (session.boss.broken[objective.part] ? ' ✓' : ' pending');
  if (session.soloRun?.quest?.faintLimit > 1)
    value += ' · ' + session.faints + '/' + session.soloRun.quest.faintLimit + ' faints';
  if (clock.textContent !== value) clock.textContent = value;
}

export { drawHUD };
