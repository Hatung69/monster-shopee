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
  /** Sharpness or coating consumed by a normal hit. */
  wear: number;
}

// Stable order shared by the action controller, art tiles and both selection menus.
const ARMS = [
  {
    id: 'great',
    name: 'Great Sword',
    color: '#7cfff0',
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
    art: 'Helm Breaker',
    tip: 'Chain left clicks to build Spirit. Right-click just before impact to counter. R spends one Spirit level on an aerial finisher.',
    wear: 2.2,
    activation: 'helm',
    duration: 1.17,
    primary: 'Spirit Combo',
    secondary: 'Iai Counter',
  },
  {
    id: 'dual',
    name: 'Dual Blades',
    color: '#ff62d2',
    art: 'Blade Dance',
    tip: 'Hold left click for twin cuts. Right-click toggles Demon Mode, trading stamina for speed and reach. R unleashes a flurry.',
    wear: 1.18,
    activation: 'dance',
    duration: 1.23,
    primary: 'Twin Slash',
    secondary: 'Demon Mode',
  },
  {
    id: 'hammer',
    name: 'Hammer',
    color: '#e591ff',
    art: 'Meteor Slam',
    tip: 'Left-click to strike the head and stun. Right-click spins through three hits. R leaps into a ground slam.',
    wear: 3.7,
    activation: 'meteor',
    duration: 1.13,
    primary: 'Hammer Combo',
    secondary: 'Spinning Strike',
  },
  {
    id: 'bow',
    name: 'Bow',
    color: '#5befff',
    art: 'Dragon Piercer',
    tip: 'Hold left click to draw, then release. While drawing, aim with W for wings or S for the tail. Right-click fires a spread. R pierces multiple parts.',
    wear: 2.4,
    activation: 'pierce',
    duration: 1.07,
    primary: 'Draw & shoot',
    secondary: 'Spread Shot',
  },
  {
    id: 'shield',
    name: 'Sword & Shield',
    color: '#80c5ff',
    art: 'Perfect Rush',
    tip: 'Hold left click to slash. Hold right click to guard, then release to bash. Guard just before impact to riposte. R chains a shield rush.',
    wear: 2,
    activation: 'rush',
    duration: 1.08,
    primary: 'Sword Combo',
    secondary: 'Guard & bash',
  },
] as const satisfies readonly WeaponDefinition[];
export type WeaponId = (typeof ARMS)[number]['id'];
export type Swing = readonly [hitCount: number, firstHit: number, damage: number, reach: number];

const ART_RECOVERY = 8.5;
const artSeconds = (t: number) => (Math.ceil(t * 10) / 10).toFixed(1) + 's';
const swings = {
  twin: [2, 0.48, 31, 122],
  pound: [1, 0.54, 171, 170],
  cut: [1, 0.35, 89, 132],
  bash: [1, 0.37, 107, 118],
  riposte: [1, 0.28, 239, 173],
  spin: [3, 0.22, 84, 175],
  dance: [9, 0.11, 46, 164],
  rush: [4, 0.18, 117, 158],
  meteor: [1, 0.764, 428, 217],
  helm: [5, 0.59, 110, 184],
  judgment: [1, 0.57, 512, 216],
} as const satisfies Record<string, Swing>;
export type SwingId = keyof typeof swings;

export { ARMS, artSeconds, ART_RECOVERY, swings };
