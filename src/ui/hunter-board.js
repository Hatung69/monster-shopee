import { showQuests } from './quest-board.js';
import { $, c, end, layer, save } from '../core/canvas.js';
import { encounterIds, getEncounter } from '../content/encounters.ts';
import { activeEncounter, preparing, session } from '../game/state.js';
import { arenaView, prepareArena } from '../game/arena.js';
import { bossView } from '../bosses/views.js';

export function stars(count) {
  const row = document.createElement('span');
  row.className = 'stars';
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', count + (count === 1 ? ' star' : ' stars'));
  for (let i = 0; i < count; i++) row.append(document.createElement('i'));
  return row;
}

function mapArt(pair) {
  const view = arenaView(pair);
  const image = view.thumbnail?.(pair) ?? view.mapBase(pair);
  const canvas = layer(300, 105, () => c.drawImage(image, 0, 0, 300, 105), 2);
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

export function targetArt(pair, resolution = 5, poseTime = session.time) {
  const view = bossView(pair);
  const canvas = layer(
    100,
    105,
    () => {
      save(100, 109, 0, 0.225);
      view.titleBoss(poseTime, pair);
      end();
    },
    resolution,
  );
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

// Keep the buttons in place when changing a selection so focus and scroll survive.
function option(pair, isMap) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = isMap ? 'frame-tile map-tile' : 'game-frame target-card';
  const name = document.createElement('strong');
  name.textContent = isMap ? pair.name : pair.bossName;
  button.setAttribute('aria-label', name.textContent);
  button.setAttribute('data-id', isMap ? pair.arena : pair.id);
  button.append(isMap ? mapArt(pair) : targetArt(pair), name);
  if (isMap) {
    button.setAttribute('data-biome', pair.biome ?? pair.landscape);
    button.append(document.createElement('i'));
  } else {
    button.setAttribute('data-boss', pair.boss);
    if (pair.profile.element) button.setAttribute('data-element', pair.profile.element);
    const rating = stars(pair.profile.stars);
    button.setAttribute('aria-description', rating.getAttribute('aria-label'));
    name.className = 'frame-ribbon';
    const gem = document.createElement('i');
    gem.className = 'frame-gem';
    button.append(gem, rating);
  }
  button.addEventListener('click', () => {
    if (!preparing('board')) return;
    if (isMap ? pair.arena === activeEncounter().arena : pair.id === session.encounterId) return;
    session.encounterId = pair.id;
    if (isMap) {
      prepareArena();
      listTargets();
      $('bossList').scrollTop = 0;
    }
    updateSelection();
  });
  return button;
}

function listTargets() {
  const { arena } = activeEncounter();
  const targets = encounterIds.map(getEncounter).filter((pair) => pair.arena === arena);
  $('bossList').replaceChildren(...targets.map((pair) => option(pair, false)));
}

function updateSelection() {
  const { arena, id, profile, bossName } = activeEncounter();
  for (const [list, selected] of [
    ['mapList', arena],
    ['bossList', id],
  ]) {
    for (const button of $(list).children) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-id') === selected));
    }
  }
  showQuests(id);
  $('targetName').textContent = bossName;
  $('targetHP').textContent = profile.hp.toLocaleString('en-US') + ' HP';
  $('targetStars').replaceChildren(stars(profile.stars));
}

export function showEncounter() {
  const maps = new Map();
  for (const pair of encounterIds.map(getEncounter)) {
    if (!maps.has(pair.arena)) maps.set(pair.arena, pair);
  }
  $('mapList').replaceChildren(...Array.from(maps.values(), (pair) => option(pair, true)));
  listTargets();
  updateSelection();
  // Returning from the Armory should reveal the chosen entry, even on a long board.
  for (const list of [$('mapList'), $('bossList')]) {
    if (list.scrollHeight > list.clientHeight) {
      const chosen = list.querySelector('button[aria-pressed=true]');
      if (chosen instanceof HTMLElement)
        list.scrollTop = chosen.offsetTop - (list.clientHeight - chosen.offsetHeight) / 2;
    }
  }
}
