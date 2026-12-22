import { background, getForestLayers, grass, thicket } from './forest.js';
import { viewport } from '../../../game/state.js';
import { sin } from '../../../core/math.ts';
import { c, end, grad, icon, layer, oval, rect, save } from '../../../core/canvas.js';
import { hunter } from '../../../hunter/draw.js';
import { overlook } from '../../overlook.js';
import { foliageBorder } from './objects.js';
import { embers, fallingPetals, vignette } from '../../shared/atmosphere.js';

const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

function titleHunter(weapon) {
  oval(0, 4, 45, 6, '#0d111cbe');
  return hunter(
    {
      action: 'rest',
      at: 0,
      duration: 1,
      ls: weapon === 1,
      spirit: 0,
      y: 0,
      inv: 0,
      level: 0,
      scarf: 0,
      weapon,
      weaponIds: viewport.previewWeaponIds,
    },
    true,
  );
}

// Portraits use a fixed crop so a window resize never stretches the actor.
function preview(height) {
  const bg = getForestLayers();
  if (!bg.portrait) {
    bg.portrait = layer(
      100,
      84,
      () => {
        for (const plane of [bg.sky, bg.far, bg.wood, bg.rays, bg.canopy])
          c.drawImage(plane, -26, 0, 152, 84);
        c.drawImage(bg.ground, -67, 62, 235, 44);
        for (let i = 0; i < 22; i++) grass(i * 5, 68, 0.09 + 0.04 * sin(i));
        for (let i = 0; i < 7; i++) thicket(i * 18, 85, 0.09 + 0.05 * sin(i), i);
      },
      10,
    );
  }
  c.drawImage(bg.portrait, 0, height - 84, 100, 84);
}

// Build a separate wide crop for the list without changing the active arena.
let mapStrip;
function thumbnail() {
  if (!mapStrip) {
    const bg = getForestLayers();
    mapStrip = layer(
      300,
      105,
      () => {
        for (const plane of [bg.sky, bg.far, bg.wood, bg.rays, bg.canopy])
          c.drawImage(plane, 0, -31, 300, 143);
        c.drawImage(bg.ground, 0, 75, 300, 56);
        for (let i = 0; i < 6; i++) {
          c.drawImage(bg.ferns[i], i * 53 - 32, 48, 83, 57);
        }
      },
      2,
    );
  }
  return mapStrip;
}

function hunterPortrait() {
  icon('hunterArt', () => {
    preview(82);
    const [x, scale] = [
      [56, 0.23],
      [54, 0.253],
      [45, 0.336],
      [56, 0.26],
      [47, 0.33],
      [40, 0.33],
    ][viewport.previewWeapon];
    save(x, 67, 0, scale);
    titleHunter(viewport.previewWeapon);
    end();
  });
}

function forestTitle(_titleBoss) {
  if (viewport.titlePage === 'home') return overlook(!!reducedMotion?.matches);
  background(0, true);
  const { W, H } = viewport;
  if (viewport.titlePage === 'armory') hunterPortrait();
  c.drawImage(getForestLayers().ground, -50, H * 0.82, W + 100, H * 0.38);
  rect(0, H * 0.836, W, H * 0.164, grad(0, H * 0.836, 0, H, '#021d1200', '#02170dbb'));
  for (let j = 0; j < 10; j++) thicket(j * 123 - 45, H + 74, 1.16 + sin(j * 8) * 0.54, j);
  for (let j = 0; j < 8; j++) thicket(W - j * 77, H + 60, 1.15 + sin(j * 3.91) * 0.52, j + 2);
  foliageBorder(true);
  fallingPetals(true);
  vignette();
  embers(true);
}

export { forestTitle, preview, thumbnail, hunterPortrait };
