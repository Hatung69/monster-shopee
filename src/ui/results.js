import { catalog } from '../content/catalog.ts';
import { session } from '../game/state.js';
import { getEncounter } from '../content/encounters.ts';
import { summarizeHunt } from '../game/solo.ts';
import { $ } from '../core/canvas.js';
import { floor, seconds } from '../core/math.ts';
import { panels } from './panels.js';

// The result tally uses actual hit damage, including the capped killing blow.
const partMarks = {
  head: 'M2 2 9 6 12 3 15 6 22 2 19 15 12 22 5 15Z M6 9 8 13 11 14 10 11Z M18 9 16 13 13 14 14 11Z',
  wings: 'M1 21 6 8 12 4 23 2 17 9 11 10 17 12 9 15 13 17Z',
  tail: 'M1 16Q13 19 14 8L10 6 22 2 20 15 17 12Q13 22 1 19Z',
  body: 'M3 5 12 2 21 5 18 16 12 22 6 16Z M7 8 12 17 17 8 12 13Z',
};
/** @param {ReturnType<typeof summarizeHunt> & {newRank?:number,newMastery?:number,failure?:string,firstClear?:boolean, run?:import("../game/profile.ts").HuntPlan,rewards?:ReturnType<typeof import('../game/inventory.ts').settleInventory>}} [summary] */
function result(summary = summarizeHunt(session)) {
  const { broken, damage, elapsed, dodges, mounts, outcome, captured } = summary;
  const encounter = getEncounter(summary.encounterId);
  const won = outcome === 'won';
  const total = Object.values(damage).reduce((sum, n) => sum + n, 0);
  const fmt = (n) => n.toLocaleString('en-US');
  const put = (id, value) => ($(id).textContent = value);
  $('result').className = 'overlay ' + (won ? 'victory' : 'defeat');
  put('resultTarget', encounter.bossName);
  const rewards = summary.rewards;
  const entries = [];
  if (summary.run?.quest) entries.push(summary.run.quest.name);
  if (captured && won) entries.push('Captured');
  if (summary.failure) entries.push(summary.failure);
  if (summary.firstClear) entries.push('First clear');
  if (summary.newRank) entries.push('HR ' + summary.newRank);
  if (summary.newMastery) entries.push('Mastery ' + summary.newMastery);
  if (rewards) {
    if (rewards.gold) entries.push('+' + rewards.gold + ' G');
    for (const [id, n] of Object.entries(rewards.items))
      entries.push(catalog.items.get(id).name + ' ×' + n);
    if (Object.keys(rewards.overflow).length) entries.push('Box full · excess lost');
  }
  $('huntLoot').hidden = !entries.length;
  put('huntLoot', entries.join('   ·   '));
  put('verdict', won ? (captured ? 'MONSTER CAPTURED' : 'QUEST COMPLETE') : 'QUEST FAILED');
  put('huntDuration', seconds(elapsed));
  put('partCount', Object.values(broken).filter(Boolean).length + ' / ' + Object.keys(broken).length);
  const { sever } = encounter.profile.roles;
  put('tailBadge', !sever ? '—' : broken[sever] ? 'Yes' : 'No');
  $('tailBadge').className = broken[sever] ? 'severed' : '';
  put('dodges', dodges);
  put('mounts', mounts);
  put('damageTotal', fmt(total));
  const diag = summary.diagnostics;
  const metrics = $('combatMetrics');
  if (metrics) {
    if (diag && diag.hits > 0) {
      const parts = [
        `${fmt(diag.dps)} DPS`,
        `${diag.hits} hits`,
        `${diag.critRate}% crit`,
        `Max ${fmt(diag.maxHit)}`,
      ];
      if (diag.byCategory.element > 0) parts.push(`Elem ${fmt(diag.byCategory.element)}`);
      if (diag.byCategory.status > 0) parts.push(`Status ${fmt(diag.byCategory.status)}`);
      if (diag.byCategory.item > 0) parts.push(`Item ${fmt(diag.byCategory.item)}`);
      metrics.textContent = parts.join('   ·   ');
      metrics.hidden = false;
    } else {
      metrics.textContent = '';
      metrics.hidden = true;
    }
  }
  // Allocate rounding remainders so the displayed shares add up to 100.
  const rows = Object.entries(damage).map(([key, value]) => {
    const pct = total ? (100 * value) / total : 0;
    return { key, value, pct, share: floor(pct) };
  });
  if (total) {
    const left = 100 - rows.reduce((n, row) => n + row.share, 0);
    const order = rows.slice().sort((a, b) => b.pct - b.share - (a.pct - a.share));
    for (let i = 0; i < left; i++) order[i].share++;
  }
  $('breakdown').innerHTML = rows
    .map(({ key, value, pct, share }, i) => {
      return (
        '<div class="zone ' +
        key +
        '"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="' +
        (partMarks[key] ?? partMarks.body) +
        '"/></svg>' +
        '<span>' +
        key +
        '</span><div class="track"><i style="width:' +
        pct +
        '%;animation-delay:' +
        (125 + i * 65) +
        'ms"></i></div>' +
        '<b>' +
        fmt(value) +
        '</b><small>' +
        share +
        '%</small></div>'
      );
    })
    .join('');
  panels();
}

export { result };
