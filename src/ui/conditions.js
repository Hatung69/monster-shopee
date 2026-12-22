import { extraConditions } from '../content/attributes.ts';
import { $, c, save, end, grad, halo, oval, path, rect } from '../core/canvas.js';
import { clamp, sin, TAU } from '../core/math.ts';
import { hunterConditions } from '../content/balance.ts';
import { session, activeEncounter } from '../game/state.js';
import { chargeDamageReduction } from '../combat/rules.ts';
import { chargeBlade, dualBlades, greatSword } from '../content/weapons.ts';
import { panelCanvas } from './primitives.js';

const power = { warm: true, color: '#ff5948', glow: '#ff1c0c' };
const gold = { warm: true, color: '#ffdf53', glow: '#ff9e0d' };
const burn = { warm: true, color: '#ff8a33', glow: '#ff340b' };
const venom = { color: '#e78aff', glow: '#be21ff' };
const electric = { color: '#fff54a', glow: '#ffca00' };
const daze = { warm: true, color: '#ffbf42', glow: '#ff890d' };
const roots = { color: '#a6ff57', glow: '#4ad914' };
const blood = { warm: true, color: '#ff5474', glow: '#ed003a' };
const blind = { color: '#fffbd2', glow: '#ffe96b' };
const impact = { warm: true, color: '#ffa365', glow: '#ff5918' };
const fatigue = { color: '#83ddff', glow: '#139aff' };

const windShape = 'M-11 -7H11L7 -3H-8Z M-8 -1H8L4 3H-5Z M-5 5H5L2 9H-2Z';
const fireShape = 'M0 -13Q3 -7 0 -2Q6 -3 6 -8Q15 6 3 11Q5 3 0 2Q-4 5 -3 11Q-14 5 -7 -5L-6 0Z';
const icons = {
  recovery: [{ color: '#6aff92', glow: '#00ed64' }, 'M-4 -11H4V-4H11V4H4V11H-4V4H-11V-4H-4Z'],
  fire: [burn, fireShape],
  bleed: [burn, 'M0 -12 Q-13 3 -6 9 Q0 15 6 9 Q13 3 0 -12Z'],
  lastStand: [power, fireShape],
  poison: [
    venom,
    'M-10 2Q-13 -11 0 -11Q13 -11 10 2L6 5 6 10 2 10 2 7 0 7 0 10 -3 10 -3 7 -5 7 -5 4Z M-7 -3L-6 2 -2 1 -2 -1Z M7 -3L2 -1 2 1 6 2Z',
  ],
  shock: [electric, 'M1 -12L10 -12 2 -2 9 -2 -7 13 -2 3 -10 3Z'],
  stun: [daze, 'M0 -12L3 -4 12 -4 5 2 7 11 0 6 -8 11 -5 2 -12 -4 -3 -4Z'],
  trap: [roots, 'M-9 11L-4 1Q-13 0 -11 -10Q-3 -9 -2 -2Q0 -10 11 -11Q10 0 2 2L9 5Q2 12 -3 6L-6 12Z'],
  attack: [power, 'M-12 9L-6 3 -10 -1 -7 -4 -4 -1 5 -11 11 -12 10 -5 1 4 4 7 1 10 -3 6 -9 12Z'],
  hammer: [power, 'M0 -12L11 0 5 0 5 10 -5 10 -5 0 -11 0Z'],
  armor: [gold, 'M0 -12L10 -8 9 2 5 8 0 12 -6 7 -10 0 -10 -8Z M0 -8L0 8 6 0 7 -5Z'],
  wound: [blood, 'M-12 9L-4 -10 -5 1Z M-6 12L4 -12 1 2Z M1 11L12 -9 8 2Z'],
  head: [
    blood,
    'M-12 -11L-4 -6 0 -8 5 -6 12 -11 9 1 5 4 4 10 -4 10 -6 4 -10 1Z M-7 -3L-5 1 -1 2 -3 -2Z M7 -3L3 -2 1 2 5 1Z',
  ],
  wings: [blood, 'M-10 10L-8 -2 0 -10 13 -11 6 -5 11 -5 4 1 7 1 0 7 1 3Z'],
  tail: [blood, 'M-10 -9Q-8 7 4 5L2 1 12 3 6 12 5 8Q-11 10 -12 -3Z M-6 -8L1 -9 -3 -3 2 -3 -2 1Z'],
  rage: [power, 'M-12 -10L-4 -5 0 -11 4 -5 12 -10 8 4 0 11 -8 4Z M-7 -3L-4 2 -1 2Z M7 -3L1 2 4 2Z'],
  flash: [
    blind,
    'M0 -13L3 -4 10 -9 5 -2 13 0 4 3 9 10 2 5 0 13 -3 4 -10 9 -5 2 -13 0 -4 -3 -9 -10 -2 -5Z',
  ],
  down: [impact, 'M-11 -8L0 -3 11 -8 11 -2 0 4 -11 -2Z M-11 6H11V10H-11Z'],
  blade: [power, 'M-11 8L-5 2 -9 -2 -6 -4 -3 -1 6 -11 12 -12 10 -5 1 3 4 6 2 9 -2 5 -8 12Z'],
  inv: [
    gold,
    'M0 -13Q2 -3 12 0Q2 2 0 13Q-2 2 -12 0Q-2 -3 0 -13Z M7 -12L9 -9 12 -8 9 -7 7 -4 6 -7 3 -8 6 -9Z',
  ],
  counter: [gold, 'M-12 0L-3 -10 -3 -4 6 -4 10 0 -3 0 -3 6Z M-9 5L3 5 3 1 12 6 3 12 3 9 -6 9Z'],
  boost: [power, 'M-11 0L0 -12 11 0 5 0 0 -5 -5 0Z M-11 11L0 -1 11 11 5 11 0 6 -5 11Z'],
  wind: [fatigue, windShape],
  speed: [gold, windShape],
  debuff: [venom, 'M0 -11L10 -7 8 4 0 12 -8 4 -10 -7Z M-4 -3L4 5 M4 -3L-4 5'],
};
export function iconTone(key) {
  return icons[key][0];
}

export function toneFill(tone, top, bottom) {
  return tone.warm
    ? grad(0, top, 0, bottom, '#ffffff', '#fff9ea', tone.color, tone.color)
    : grad(0, top, 0, bottom, '#fff8df', tone.color, tone.color);
}

function glowingSymbol(key, tone) {
  const symbol = icons[key][1];
  if (key === 'attack') {
    for (let j = 0; j < 6; j++) {
      const phase = (session.time * 1.35 + j * 0.618) % 1;
      const x = (j % 2 ? 1 : -1) * (9 + 2.5 * sin(j * 4 + phase * 3));
      save(x, 11 - 22 * phase, 0.14);
      c.globalAlpha *= sin(phase * Math.PI);
      halo(0, 0, 6, '#ff180d', 0.95);
      path('M0 -5L1.25 -1 0 4 -1.25 -1Z', '#ff4834');
      end();
    }
    halo(0, 0, 16, '#ff1a0a', 0.69);
    path(symbol, grad(-7, 7, 9, -9, '#ff4736', '#ff2012', '#ff6d4f'), '#ff9580', 0.9);
    path('M-3 1L9 -10 6 -4 -1 3Z M-9 -1L-7 -3 2 7Z', '#fff7da');
    return;
  }
  halo(0, 0, 16, tone.glow, 0.42);
  path(symbol, toneFill(tone, -12, 12), tone.color, 0.7);
}

export function badge(key, x, y, size = 1, tone = iconTone(key)) {
  save(x, y, 0, size);
  oval(0, 0, 16, 16, '#100f1d', tone.color, 2);
  glowingSymbol(key, tone);
  end();
}
export function hunterStates(p) {
  if (p.hp <= 0) return [];
  const list = [];
  const add = (icon, name, time = null, duration = null) => list.push({ icon, name, time, duration });
  const left = Math.max(0, p.duration - p.at);
  if (p.recovery > 0) add('recovery', 'Health Regen', p.recovery, hunterConditions.recovery.duration);
  if (p.burn > 0) add('fire', 'Burning', p.burn, hunterConditions.burn.duration);
  if (p.poison > 0) add('poison', 'Poison', p.poison, hunterConditions.poison.duration);
  if (p.dizzy > 0) add('stun', 'Stunned', p.dizzy, hunterConditions.stun);
  if (p.static > 0) add('shock', 'Paralyzed', p.static, hunterConditions.paralysis);
  if (p.ward > 0) add('attack', 'Attack Up', p.ward, p.wardSpan);
  if (p.buffs?.attack?.seconds > 0)
    add('attack', 'Attack Seed', p.buffs.attack.seconds, p.buffs.attack.duration);
  if (p.buffs?.['attack:drug']?.seconds > 0)
    add('attack', 'Demondrug', p.buffs['attack:drug'].seconds, p.buffs['attack:drug'].duration);
  if (p.buffs?.defense?.seconds > 0)
    add('armor', 'Armor Seed', p.buffs.defense.seconds, p.buffs.defense.duration);
  if (p.buffs?.stamina?.seconds > 0)
    add('speed', 'Dash Juice', p.buffs.stamina.seconds, p.buffs.stamina.duration);
  if (p.debuffs?.attack?.seconds > 0)
    add('debuff', 'Attack Down', p.debuffs.attack.seconds, p.debuffs.attack.duration);
  if (p.debuffs?.defense?.seconds > 0)
    add('debuff', 'Defense Down', p.debuffs.defense.seconds, p.debuffs.defense.duration);
  if (p.action === 'perfectCounter') add('counter', 'Shockwave Counter', left, p.duration);
  if (p.boostT > 0) add('boost', 'Charge Boost', p.boostT, hunterConditions.boostDuration);
  if (p.demon) add('rage', 'Demon Mode');
  if (p.action === 'hurt') add('down', p.heavy ? 'Knockback' : 'Flinch', left, p.duration);
  if (p.action === 'guard') add('armor', 'Guard');
  if (p.action === 'tackle') add('armor', 'Tackle', left, p.duration);
  if (p.action === 'spine') add('blade', 'Heavenly Blade Dance', left, p.duration);
  if (p.action === 'dance') add('blade', 'Demon Dance', left, p.duration);
  if (p.action === 'counter' || p.action === 'dbCounter') add('blade', 'Counter', left, p.duration);
  if (p.action === 'golf' && p.pre) add('blade', 'Hammer Counter', left, p.duration);
  if (p.inv > 0) add('inv', 'Invulnerable', p.inv, p.invSpan);
  if (chargeDamageReduction(p)) {
    const until =
      p.action === 'dance'
        ? dualBlades.dance.armorEnd
        : p.action === 'saed'
          ? chargeBlade.saed.armorEnd
          : p.action === 'judgment'
            ? greatSword.judgment.hit
            : p.action === 'slash'
              ? greatSword.slash[p.level].hit
              : 0;
    add(
      'armor',
      p.weapon === 2 ? 'Demon Armor' : 'Charge Armor',
      until ? until * p.duration - p.at : null,
      until ? until * p.duration : null,
    );
  }
  if (p.sprinting || p.sheathed) add('speed', p.sprinting ? 'Sprint' : 'Sheathed');
  return list;
}
export function bossStates(b) {
  if (b.hp <= 0) return [];
  const list = [];
  const add = (icon, name, time = null, duration = null) => list.push({ icon, name, time, duration });
  const { profile } = activeEncounter();
  const left = Math.max(0, b.d - b.t);
  if (b.burn > 0) add('fire', 'Burning', b.burn, extraConditions.burn.duration);
  if (b.bleed > 0) add('bleed', 'Bleeding', b.bleed, extraConditions.bleed.duration);
  if (b.poison > 0) add('poison', 'Poison', b.poison, profile.poison.duration);
  if (b.para > 0) add('shock', 'Paralyzed', b.para, profile.paralysis.duration);
  if (b.debuffs?.defense?.seconds > 0)
    add('debuff', 'Defense Down', b.debuffs.defense.seconds, b.debuffs.defense.duration);
  if (b.debuffs?.attack?.seconds > 0)
    add('debuff', 'Attack Down', b.debuffs.attack.seconds, b.debuffs.attack.duration);
  if (b.caught > 0) add(b.trapKind === 'shock' ? 'shock' : 'trap', 'Trapped', b.caught, b.trapSpan);
  if (b.tranq > 0 && b.tranqTimer > 0) add('debuff', `Tranq ${b.tranq}/2`, b.tranqTimer, 30);
  if (b.move === 'down') {
    if (b.downCause === 'sleep') add('down', 'Sleeping', left, b.d);
    else if (b.downCause === 'stun') add('stun', 'Stunned', left, b.d);
    else if (b.downCause === 'flash') add('flash', 'Blinded', left, b.d);
    else if (!b.para && !b.caught) add('down', 'Toppled', left, b.d);
  }
  if (b.move === 'retreat') add('wind', 'Retreat', left, b.d);
  if (b.move === 'pant') add('wind', 'Exhausted', left, b.d);
  if (b.rage) add('rage', 'Enraged');
  if (b.hp / b.max < 0.25) add('down', 'Limping');
  if (b.finalRush) add('lastStand', 'Last Stand');
  for (const [part, time] of Object.entries(b.wound))
    if (time > 0)
      add(
        ['head', 'wings', 'tail'].includes(part) ? part : 'wound',
        part[0].toUpperCase() + part.slice(1) + ' wound',
        time,
        b.woundSpan?.[part] || profile.wound.duration,
      );
  return list;
}

export function remainingFraction({ time, duration }) {
  return time == null ? null : duration > 0 ? clamp(time / duration) : 1;
}

export function drawStates(id, states, bottom = false) {
  const el = $(id);
  el.hidden = !states.length;
  if (!states.length) {
    el.setAttribute('aria-label', '');
    return;
  }
  const columns = Math.min(6, states.length);
  const rows = Math.ceil(states.length / columns);
  const cell = 42;
  const canvas = /** @type {HTMLCanvasElement} */ (el.firstElementChild);
  if (canvas.width !== columns * cell * 2) canvas.width = columns * cell * 2;
  if (canvas.height !== rows * cell * 2) canvas.height = rows * cell * 2;
  el.style.setProperty('--columns', String(columns));
  el.style.setProperty('--rows', String(rows));
  panelCanvas(id, columns * cell, rows * cell);
  for (const [i, state] of states.entries()) {
    const tone = iconTone(state.icon);
    const row = Math.floor(i / columns);
    save(((i % columns) + 0.5) * cell, (0.5 + (bottom ? rows - 1 - row : row)) * cell);
    const fraction = remainingFraction(state);
    oval(0, 1, 19, 19, '#0b1418dc');
    oval(0, 0, 15, 15, '#120f1c', tone.color + '66', 1);
    glowingSymbol(state.icon, tone);
    if (state.icon === 'recovery') {
      for (let j = 0; j < 3; j++) {
        const angle = session.time * 2 + (j * TAU) / 3;
        const x = 12 * Math.cos(angle),
          y = 12 * sin(angle);
        halo(x, y, 6, tone.glow, 0.83);
        oval(x, y, 1.4, 1.4, '#ffffcc');
      }
    }
    if (fraction > 0) {
      const start = -TAU / 4;
      c.beginPath();
      c.arc(0, 0, 17.5, start, start + TAU * fraction);
      c.strokeStyle = tone.glow + '80';
      c.lineWidth = 6;
      c.stroke();
      c.strokeStyle = tone.warm ? grad(0, -18, 0, 18, '#fffdf0', tone.color, tone.color) : tone.color;
      c.lineWidth = 3;
      c.stroke();
    }
    end();
  }
  el.setAttribute(
    'aria-label',
    states.map((s) => s.name + (s.time == null ? '' : ' ' + s.time.toFixed(1) + 's')).join(', '),
  );
}
export function statusPulse(p, width) {
  const now = session.time;
  for (const [key, color, shift] of /** @type {[string,string,number][]} */ ([
    ['burn', '#ff3018', 0],
    ['poison', '#ab24ff', Math.PI],
  ])) {
    if (!(p[key] > 0)) continue;
    const glow = 0.5 + 0.5 * sin(now * 8 + shift);
    save();
    c.globalAlpha = 0.25 + glow * 0.75;
    rect(0, 0, width, 18, color);
    c.beginPath();
    c.rect(0, 0, width, 18);
    c.clip();
    for (let i = 0; i < 10; i++) {
      const x = (now * 55 + i * 43) % 355;
      halo(x, 9, 16, color, 0.75);
    }
    end();
  }
}
