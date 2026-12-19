import { session } from '../game/state.js';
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
function result() {
  session.mode = 'result';
  const b = session.boss,
    won = b.hp <= 0;
  const total = Object.values(session.stats).reduce((sum, n) => sum + n, 0);
  const fmt = (n) => n.toLocaleString('en-US');
  const put = (id, value) => ($(id).textContent = value);
  $('result').className = 'overlay ' + (won ? 'victory' : 'defeat');
  put('rank', 'Arch-Tempered');
  put('verdict', won ? 'QUEST COMPLETE' : 'QUEST FAILED');
  put('huntDuration', seconds(session.elapsed));
  put('partCount', Object.values(b.broken).filter(Boolean).length + ' / 3');
  put('tailBadge', b.broken.tail ? 'Yes' : 'No');
  $('tailBadge').className = b.broken.tail ? 'severed' : '';
  put('dodges', session.player.evades);
  put('mounts', session.player.rides);
  put('damageTotal', fmt(total));
  // Allocate rounding remainders so the displayed shares add up to 100.
  const rows = Object.entries(session.stats).map(([key, value]) => {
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
        partMarks[key] +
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
