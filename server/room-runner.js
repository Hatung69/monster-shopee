import { randomUUID } from 'node:crypto';
import { MATCH_STEP } from '../src/game/match.js';
import { createPartyMatch } from '../src/game/party-match.js';

const snapshotMs = 50;
const stepMs = MATCH_STEP * 1000;

// A worker advances only rooms that have at least one socket on this gateway.
function runRoom(code, store, onError, { clock = performance, now = Date.now, build = 'local' } = {}) {
  const owner = randomUUID();
  let active = true;
  let owned = false;
  let timer;
  let simulation;
  let leaseUntil = 0;
  let match;
  let clients = {};
  let events = [];
  let cursor = 0;
  let frame = 0;
  let lastCheckpoint = 0;
  let last = clock.now();
  let elapsed = 0;
  let storageMs;

  function advance() {
    const current = clock.now();
    if (!active || !owned || !match || current >= leaseUntil) return;
    elapsed += Math.min(125, current - last);
    last = current;
    const steps = Math.floor(elapsed / stepMs);
    elapsed -= steps * stepMs;
    for (let i = 0; i < steps; i++) match.step();
  }

  async function pump() {
    let delay = snapshotMs;
    const started = clock.now();
    try {
      if (!owned) {
        owned = await store.claim(code, owner);
        if (!owned) {
          delay = 500;
          return;
        }
        leaseUntil = started + store.leaseMs;
        const saved = await store.load(code);
        if (saved && saved.build !== build) throw new Error('Room belongs to another deployment');
        clients = saved?.clients ?? {};
        match = saved?.match ? createPartyMatch(saved.roster, 0, saved.match) : null;
        cursor = 0;
        events = [];
        frame = saved?.match?.frame ?? 0;
        lastCheckpoint = 0;
        elapsed = 0;
        last = clock.now();
      }
      const stamped = now();
      cursor += events.length;
      for (const event of events) {
        const { id, connection, time, kind } = event;
        if (kind === 'begin' && !match) {
          match = createPartyMatch(
            event.roster.sort((a, b) => a.id - b.id),
            event.seed,
            null,
            event.encounterId,
          );
          last = clock.now();
          elapsed = 0;
        } else if (kind === 'attach') {
          clients[id] = { connection, time, seq: 0 };
          match?.input(id, { kind: 'clear' });
        } else if (clients[id]?.connection === connection) {
          if (kind === 'detach') {
            clients[id] = { connection: null, time: 0 };
            match?.input(id, { kind: 'clear' });
          } else if (time >= clients[id].time) {
            const client = clients[id];
            client.time = time;
            if (kind === 'input' && (event.seq === undefined || event.seq > (client.seq ?? 0))) {
              if (event.seq !== undefined) client.seq = event.seq;
              const immediate = event.command.kind === 'down' || event.command.kind === 'wheel';
              const maxAge = event.seq !== undefined && immediate ? 525 : 4000;
              if (stamped - time < maxAge) match?.input(id, event.command);
            }
            const steering = event.steering;
            if (steering && stamped - time < 1500 && steering.seq >= (client.steeringSeq ?? 0)) {
              client.steeringSeq = steering.seq;
              match?.input(id, { kind: 'steering', state: steering });
            }
          }
        }
      }
      for (const [id, client] of Object.entries(clients)) {
        if (client.connection && stamped - client.time > 4000) {
          match?.input(Number(id), { kind: 'clear' });
        }
      }
      if (!active) return;
      advance();
      const view = match?.snapshot(true);
      if (view && view.mode !== 'result') simulation ??= setInterval(advance, stepMs);
      else {
        clearInterval(simulation);
        simulation = undefined;
      }
      const changed = view && frame !== view.frame;
      const data = view
        ? {
            type: 'snapshot',
            authority: owner,
            view,
            storageMs,
            inputAcks: Object.fromEntries(
              Object.entries(clients).map(([id, client]) => [
                id,
                {
                  connection: client.connection,
                  seq: client.seq ?? 0,
                },
              ]),
            ),
            online: Object.entries(clients)
              .filter(([, client]) => client.connection && stamped - client.time <= 4000)
              .map(([id]) => Number(id)),
          }
        : null;
      const save =
        stamped - lastCheckpoint >= 500 ||
        (!!events.length && !match) ||
        (changed && view.mode === 'result');
      const persisted = save
        ? {
            build,
            clients,
            match: match?.checkpoint() ?? null,
            roster: view?.hunters.map(({ id, weapon }) => ({ id, weapon })) ?? [],
          }
        : null;
      const packet = changed || save ? data : null;
      const sent = clock.now();
      const next = await store.exchange(code, owner, persisted, cursor, packet);
      storageMs = Math.round(clock.now() - sent);
      owned = next !== null;
      if (owned) {
        events = next;
        leaseUntil = sent + store.leaseMs;
        if (persisted) {
          lastCheckpoint = stamped;
          cursor = 0;
        }
        if (view) frame = view.frame;
      }
      if (!match || view.mode === 'result') delay = 250;
    } catch (error) {
      owned = false;
      delay = 1000;
      onError(error);
    } finally {
      if (active)
        timer = setTimeout(
          pump,
          delay === snapshotMs ? Math.max(0, delay - (clock.now() - started)) : delay,
        );
    }
  }
  timer = setTimeout(pump, 0);
  return {
    stop() {
      active = false;
      clearTimeout(timer);
      clearInterval(simulation);
    },
  };
}

export { runRoom };
