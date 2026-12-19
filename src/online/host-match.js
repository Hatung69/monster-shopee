import { createPartyMatch } from '../game/party-match.js';
import { MATCH_STEP } from '../game/match.js';
import { heldKeys, inputIdleMs, maxGuestWaitMs } from './room-wire.js';

const maxActionMs = 525;
const maxHeldMs = 550;
const baselineLifetimeMs = 2000;

function createHostMatch(roster, seed, now = () => performance.now()) {
  const match = createPartyMatch(roster, seed);
  const guests = new Map(
    roster
      .filter(({ id }) => id !== 0)
      .map(({ id }) => [
        id,
        {
          seq: 0,
          ack: 0,
          baseline: Infinity,
          baselineAt: 0,
          received: undefined,
          held: 0,
          move: 0,
          actions: new Map(),
          clear: false,
        },
      ]),
  );
  const published = new Map();
  let elapsed = 0;

  function snapshot() {
    const view = match.snapshot(true);
    published.set(view.frame, now());
    if (published.size > 16) published.delete(published.keys().next().value);
    const inputAcks = Object.fromEntries(Array.from(guests, ([id, guest]) => [id, guest.ack]));
    return { ...view, inputAcks };
  }

  function receive({ id, seq, frame, held, move, action, waited = 0 }) {
    const guest = guests.get(id);
    if (!guest || seq <= guest.seq) return;
    guest.seq = seq;
    const reference = published.get(frame);
    const received = now();
    if (reference === undefined) return;
    const clientWait = Number.isInteger(waited) && waited >= 0 && waited <= maxGuestWaitMs ? waited : 0;
    const transit = Math.max(0, received - reference - clientWait);
    if (transit > maxHeldMs) return;
    // Keep a recent estimate of the ordinary path without following individual spikes.
    if (transit <= guest.baseline || received - guest.baselineAt > baselineLifetimeMs) {
      guest.baseline = transit;
      guest.baselineAt = received;
    }
    const heldBudget = Math.min(maxHeldMs, Math.max(400, guest.baseline + 130));
    const actionBudget = Math.min(maxActionMs, Math.max(300, guest.baseline + 85));
    if (transit > heldBudget) return;
    Object.assign(guest, { received, held, move });
    if (action?.kind === 'clear') {
      guest.clear = true;
      guest.actions.clear();
    } else if (action && transit <= actionBudget) {
      const expires = reference + clientWait + actionBudget;
      guest.actions.set(action.kind + ':' + action.key, { action, expires });
    }
  }

  function controls(id, guest, time) {
    if (guest.received === undefined) return;
    if (time - guest.received > inputIdleMs) {
      match.input(id, { kind: 'cancel' });
      guest.actions.clear();
      guest.clear = false;
      guest.received = undefined;
      return;
    }
    if (guest.clear) match.input(id, { kind: 'cancel' });
    match.input(id, { kind: 'held', keys: { a: guest.move < 0, d: guest.move > 0 } });
    for (const { action, expires } of guest.actions.values())
      if (time <= expires) match.input(id, action);
    const keys = Object.fromEntries(heldKeys.map((key, bit) => [key, !!(guest.held & (1 << bit))]));
    match.input(id, { kind: 'held', keys });
    guest.actions.clear();
    guest.clear = false;
  }

  function setRoster(roster) {
    const ids = new Set(roster.map(({ id }) => id));
    for (const id of guests.keys()) {
      if (ids.has(id)) continue;
      match.input(id, { kind: 'depart' });
      guests.delete(id);
    }
  }

  function advance(dt) {
    elapsed = Math.min(0.1, elapsed + dt);
    const time = now();
    while (elapsed >= MATCH_STEP && match.mode !== 'result') {
      for (const [id, guest] of guests) {
        controls(id, guest, time);
        guest.ack = guest.seq;
      }
      match.step();
      elapsed -= MATCH_STEP;
    }
  }

  return { match, receive, setRoster, advance, snapshot };
}

export { createHostMatch };
