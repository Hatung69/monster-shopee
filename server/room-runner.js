import { randomUUID } from 'node:crypto';
import { createPartyMatch } from '../src/game/party-match.js';
import { collectControls, heldTimeoutMs } from './fresh-controls.js';

// A worker advances only rooms that have at least one socket on this gateway.
function runRoom(
  code,
  store,
  onError,
  { clock = performance, now = Date.now, build = 'local', fresh = false } = {},
) {
  const owner = randomUUID();
  let active = true;
  let owned = false;
  let timer;
  let match;
  let clients = {};
  let cursor = 0;
  let frame = 0;
  let lastCheckpoint = 0;
  let last = clock.now();
  let elapsed = 0;

  async function pump() {
    let delay = 50;
    const started = clock.now();
    try {
      if (!owned) {
        owned = await store.claim(code, owner);
        if (!owned) {
          delay = 500;
          return;
        }
        const saved = await store.load(code);
        if (saved && saved.build !== build) throw new Error('Room belongs to another deployment');
        clients = saved?.clients ?? {};
        match = saved?.match ? createPartyMatch(saved.roster, 0, saved.match) : null;
        cursor = 0;
        frame = saved?.match?.frame ?? 0;
        lastCheckpoint = 0;
        elapsed = 0;
        last = clock.now();
      }
      const stamped = now();
      const events = await store.read(code, cursor);
      cursor += events.length;
      const controls = new Map();
      for (const event of events) {
        const { id, connection, time, kind } = event;
        if (kind === 'begin' && !match) {
          match = createPartyMatch(
            event.roster.sort((a, b) => a.id - b.id),
            event.seed,
          );
        } else if (kind === 'attach') {
          controls.delete(id);
          clients[id] = { connection, time, seq: 0 };
          match?.input(id, { kind: fresh ? 'cancel' : 'clear' });
        } else if (clients[id]?.connection === connection) {
          if (kind === 'detach') {
            controls.delete(id);
            clients[id] = { connection: null, time: 0 };
            match?.input(id, { kind: fresh ? 'cancel' : 'clear' });
          } else if (time >= clients[id].time) {
            const client = clients[id];
            client.time = time;
            if (
              kind === (fresh ? 'controls' : 'input') &&
              (event.seq === undefined || event.seq > (client.seq ?? 0))
            ) {
              if (event.seq !== undefined) client.seq = event.seq;
              if (fresh) {
                if (stamped - time <= heldTimeoutMs && collectControls(controls, id, event, frame))
                  client.controlsAt = time;
              } else if (stamped - time < 4000) match?.input(id, event.command);
            }
          }
        }
      }
      for (const [id, client] of Object.entries(clients)) {
        if (fresh && client.controlsAt !== undefined && stamped - client.controlsAt > heldTimeoutMs) {
          delete client.controlsAt;
          match?.input(Number(id), { kind: 'cancel' });
        } else if (!fresh && client.connection && stamped - client.time > 4000) {
          match?.input(Number(id), { kind: 'clear' });
        }
      }
      for (const [id, batch] of controls) match?.input(id, { ...batch, kind: 'held' });
      const tickMs = 1000 / 60;
      const current = clock.now();
      elapsed += Math.min(125, current - last);
      last = current;
      const steps = Math.floor(elapsed / tickMs);
      elapsed -= steps * tickMs;
      if (match) for (let i = 0; i < steps; i++) match.step();
      if (!active) return;
      const view = match?.snapshot();
      const changed = view && frame !== view.frame;
      const data = view
        ? {
            type: 'snapshot',
            authority: owner,
            view,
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
      owned = await store.commit(code, owner, persisted, cursor, packet);
      if (owned) {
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
      if (active) timer = setTimeout(pump, Math.max(0, delay - (clock.now() - started)));
    }
  }
  timer = setTimeout(pump, 0);
  return {
    stop() {
      active = false;
      clearTimeout(timer);
    },
  };
}

export { runRoom };
