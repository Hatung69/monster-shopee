import { catalog } from '../content/catalog.ts';
import { solo } from '../game/solo.ts';
import { questRewards } from '../game/inventory.ts';
import { unlocked } from '../game/quests.ts';
import { seconds } from '../core/math.ts';
import { $ } from '../core/canvas.js';
import { preparing } from '../game/state.js';

let selection;
export function selectedQuest(id) {
  const quests = catalog.quests.all().filter((q) => q.encounterId === id);
  return (
    quests.find((q) => q.id === selection) ??
    quests.find((q) => unlocked(q, solo.profile.clears)) ??
    quests[0]
  );
}

function rewards(q) {
  const table = questRewards(q.id);
  if (!table) return '';
  const drops = (list) =>
    list
      ?.map(
        (d) =>
          catalog.items.get(d.item).name +
          ' ×' +
          d.min +
          (d.max === d.min ? '' : '–' + d.max) +
          (d.chance < 1 ? ' (' + Math.round(d.chance * 100) + '%)' : ''),
      )
      .join(', ');
  return [
    table.gold && table.gold + ' G',
    drops(table.completion),
    drops(table.hunt),
    table.bonus && 'Bonus + ' + drops(table.bonus),
    ...Object.entries(table.breaks ?? {}).map(([part, list]) => drops(list) + ' (' + part + ')'),
    table.sever && drops(table.sever) + ' (sever)',
    !solo.profile.clears[q.id] && table.firstClear && 'First clear + ' + drops(table.firstClear),
  ]
    .filter(Boolean)
    .join(' · ');
}

export function showQuests(id) {
  const profile = solo.profile;
  const list = $('questList');
  const buttons = [];
  function select(q) {
    selection = q?.id;
    for (const button of buttons)
      button.setAttribute('aria-pressed', String(button.getAttribute('data-quest') === selection));
    /** @type {HTMLButtonElement} */ ($('start')).disabled = !!q && !unlocked(q, profile.clears);
    const loot = $('questLoot');
    loot.textContent = q ? rewards(q) : '';
    loot.hidden = !loot.textContent;
  }
  for (const quest of catalog.quests.all()) {
    if (quest.encounterId !== id) continue;
    const row = document.createElement('button');
    row.type = 'button';
    row.setAttribute('data-quest', quest.id);
    const title = document.createElement('strong'),
      detail = document.createElement('small'),
      badge = document.createElement('span');
    title.textContent = quest.name;
    const objective = quest.objective;
    const limit = quest.faintLimit ?? 1;
    const locked = !unlocked(quest, profile.clears);
    const best = profile.bestTimesMs[quest.id];
    const wins = profile.clears[quest.id] ?? 0;
    detail.textContent = locked
      ? 'Clear ' +
        quest.requirements
          .filter((key) => !profile.clears[key])
          .map((key) => catalog.quests.get(key).name)
          .join(' + ')
      : [
          objective.type === 'break' ? 'Break ' + objective.part + ' and slay' : 'Slay the target',
          quest.timeLimit && seconds(quest.timeLimit),
          limit === 1 ? 'No faints' : 'Fail at ' + limit + ' faints',
          best !== undefined && 'Best ' + seconds(best / 1000),
        ]
          .filter(Boolean)
          .join(' · ');
    badge.textContent = locked ? 'Locked' : wins ? 'Cleared ×' + wins : 'Open';
    row.setAttribute('data-state', locked ? 'locked' : wins ? 'cleared' : 'open');
    row.append(title, detail, badge);
    row.addEventListener('click', () => {
      if (preparing('board')) {
        select(quest);
        row.blur?.();
      }
    });
    buttons.push(row);
  }
  list.replaceChildren(...buttons);
  list.hidden = !buttons.length;
  select(selectedQuest(id));
}
