import { bow } from './weapons/bow.ts';
import { greatSword, greatSwordAura } from './weapons/great-sword.ts';
import { longSword } from './weapons/long-sword.ts';
import { dualBlades } from './weapons/dual-blades.ts';
import { hammer } from './weapons/hammer.ts';
import { chargeBlade } from './weapons/charge-blade.ts';
export interface WeaponDefinition {
  id: string;
  name: string;
  color: `#${string}`;
  art: string;
  primary: string;
  secondary: string;
  activation: SwingId | 'pierce';
  duration: number;
  tip: string;
  /** Base durability cost of a normal hit, in capacity units. */
  wear: number;
}

// Stable order shared by the action controller, art tiles and both selection menus.
const ARMS = [
  {
    id: 'great',
    name: 'Great Sword',
    color: greatSwordAura,
    art: 'True Charge',
    tip: 'Hold left click to the third flare and release. Right-click to tackle through a hit. R delivers a heavy overhead cut.',
    wear: 4,
    activation: 'judgment',
    duration: 1.4,
    primary: 'Charge Slash',
    secondary: 'Shoulder Tackle',
  },
  {
    id: 'long',
    name: 'Long Sword',
    color: '#ff7656',
    art: 'Spirit Helm Breaker',
    tip: 'Chain three distinct Spirit Roundslashes. Right-click just before impact for Iai Spirit Slash. R uses Spirit to plunge and returns the gauge to white.',
    wear: 2.2,
    activation: 'helm',
    duration: 1.17,
    primary: 'Spirit Roundslash',
    secondary: 'Iai Spirit Slash',
  },
  {
    id: 'dual',
    name: 'Dual Blades',
    color: '#ff62d2',
    art: 'Demon Dance',
    tip: "Chain four distinct twin-blade strikes. Right-click just before impact to counter and shred across the Wyvern's back. R unleashes armored 360° Demon Dance.",
    wear: 1.18,
    activation: 'dance',
    duration: 1.42,
    primary: 'Twin Combo',
    secondary: 'Shrouded Counter',
  },
  {
    id: 'hammer',
    name: 'Hammer',
    color: '#e591ff',
    art: 'Meteor Slam',
    tip: 'Chain three increasingly heavy slams. Hold right click up to Lv. 3, then meet an attack with your upswing to counter. R leaps forward and shatters the ground.',
    wear: 3.7,
    activation: 'meteor',
    duration: 1.28,
    primary: 'Hammer Combo',
    secondary: 'Golf Swing',
  },
  {
    id: 'bow',
    name: 'Bow',
    color: '#5befff',
    art: 'Dragon Piercer',
    tip: 'Aim with the mouse. Strafe with A / D. Hold left click for three charge levels. Right-click fires a spread. R cuts more times on longer paths through the target.',
    wear: 2.4,
    activation: 'pierce',
    duration: 1.07,
    primary: 'Draw & shoot',
    secondary: 'Spread Shot',
  },
  {
    id: 'chargeBlade',
    name: 'Charge Blade',
    color: '#ffca44',
    art: 'SAED',
    tip: 'Chain two heavy sword slashes into a shield thrust. Hold right click to Guard continuously (draining stamina by hit weight), or time a Perfect Guard to unleash a shockwave counter. R morphs into a giant axe for a paralyzing SAED chain.',
    wear: 2.1,
    activation: 'saed',
    duration: 1.56,
    primary: 'Phial Combo',
    secondary: 'Guard',
  },
] as const satisfies readonly WeaponDefinition[];
export type WeaponId = (typeof ARMS)[number]['id'];
export type Swing = readonly [hitCount: number, firstHit: number, damage: number, reach: number];

const ART_RECOVERY = 5;
const artSeconds = (t: number) => (Math.ceil(t * 10) / 10).toFixed(1) + 's';
const swings = {
  twin: [2, 0.27, 32, 138],
  cbCombo: [1, 0.35, 98, 154],
  perfectCounter: [1, 0.04, chargeBlade.guard.counterDamage, chargeBlade.guard.counterReach],
  dance: [11, 0.13, 44, 176],
  saed: [1, chargeBlade.saed.hit, chargeBlade.saed.damage, chargeBlade.saed.reach],
  meteor: [1, hammer.meteor.hit, hammer.meteor.damage, hammer.meteor.reach],
  helm: [5, 0.59, 110, 184],
  judgment: [1, greatSword.judgment.hit, greatSword.judgment.damage, greatSword.judgment.reach],
} as const satisfies Record<string, Swing>;
export type SwingId = keyof typeof swings;

export {
  bow,
  ARMS,
  artSeconds,
  ART_RECOVERY,
  chargeBlade,
  dualBlades,
  greatSword,
  hammer,
  longSword,
  swings,
};
