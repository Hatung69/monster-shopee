import { randomInt, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { message } from './protocol.js';
import { runRoom } from './room-runner.js';
import { snapshotForHunter } from './snapshot.js';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const createCode = () => Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('');

function createWsServer(store, { build = 'local', report = console.error } = {}) {
  const workers = new Map();
  const compactViews = new WeakMap();
  const server = createServer((req, res) => {
    res.writeHead(426, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('WebSocket upgrade required');
  });
  const wss = new WebSocketServer({
    server,
    maxPayload: 2048,
    path: '/api/ws',
    verifyClient({ origin, req }) {
      if (!origin) return true;
      try {
        return new URL(origin).host === req.headers.host;
      } catch {
        return false;
      }
    },
  });
  const warn = (error) => report('Co-op operation failed:', error.message);
  function send(ws, data) {
    const limit = data.type === 'snapshot' ? 32 * 1024 : 512 * 1024;
    if (ws.readyState !== WebSocket.OPEN || ws.bufferedAmount >= limit) return;
    const id = compactViews.get(ws);
    ws.send(
      JSON.stringify(data.type === 'snapshot' && id !== undefined ? snapshotForHunter(data, id) : data),
    );
  }
  function subscribe(code, ws) {
    let worker = workers.get(code);
    if (!worker) {
      const sockets = new Set();
      const fanout = (data) => sockets.forEach((client) => send(client, data));
      const ready = store.watch(code, fanout);
      const runner = runRoom(code, store, warn, { build });
      worker = { sockets, ready, runner };
      workers.set(code, worker);
    }
    worker.sockets.add(ws);
    return worker.ready;
  }
  function unsubscribe(code, ws) {
    const worker = workers.get(code);
    if (!worker) return;
    worker.sockets.delete(ws);
    if (worker.sockets.size) return;
    workers.delete(code);
    worker.runner.stop();
    void worker.ready.then(
      (unwatch) => unwatch(),
      () => {},
    );
  }
  wss.on('connection', (ws, request) => {
    const compact = new URL(request.url, 'http://localhost').searchParams.get('view') === '2';
    let queue = Promise.resolve();
    let pending = 0;
    let windowAt = Date.now();
    let requests = 0;
    let code = '';
    let token;
    let id;
    const connection = randomUUID();
    const submitted = (kind, extra = {}) => ({ kind, id, connection, time: Date.now(), ...extra });
    function fail(message) {
      send(ws, { type: 'error', message });
    }
    const authTimeout = setTimeout(() => {
      if (!code) ws.close(1008, 'Join a room first');
    }, 8000);

    async function handle(data, received) {
      if (ws.readyState !== WebSocket.OPEN) return;
      if (!code) {
        if (data.type !== 'join' && data.type !== 'create') return fail('Join a room first');
        let joined;
        let room = data.room;
        token = data.token ?? randomUUID();
        if (data.type === 'create') {
          for (let i = 0; i < 4 && !joined; i++) {
            room = createCode();
            joined = await store.create(room, token, data.weapon);
          }
        } else joined = await store.join(room, token, data.weapon, !data.token);
        if (!joined) return fail('Room unavailable, full or already in progress');
        if (ws.readyState !== WebSocket.OPEN) return;
        code = room;
        id = joined.member.id;
        if (compact) compactViews.set(ws, id);
        await subscribe(code, ws);
        if (ws.readyState !== WebSocket.OPEN) return;
        clearTimeout(authTimeout);
        send(ws, {
          type: 'joined',
          room,
          token,
          member: joined.member,
          roster: joined.roster,
          revision: joined.revision,
          started: joined.started,
          connection,
          steeringSync: true,
        });
        await store.append(code, submitted('attach'));
        await store.notify(code, { type: 'roster', members: joined.roster, revision: joined.revision });
        return;
      }
      if (data.type === 'leave') {
        const change = await store.leaveLobby(code, token);
        if (change?.closed) await store.notify(code, { type: 'roomClosed' });
        else if (change?.roster)
          await store.notify(code, {
            type: 'roster',
            members: change.roster,
            revision: change.revision,
          });
        send(ws, { type: 'left' });
        ws.close(1000);
      } else if (data.type === 'begin') {
        if (
          id !== 0 ||
          !(await store.start(
            code,
            token,
            submitted('begin', {
              seed: randomInt(0x100000000),
              encounterId: data.encounterId,
            }),
          ))
        )
          fail('Only the host can start the hunt once');
        else await store.notify(code, { type: 'started' });
      } else if (data.type === 'input') {
        if (
          !(await store.append(
            code,
            submitted('input', {
              command: data.command,
              seq: data.seq,
              steering: data.steering,
              time: received,
            }),
          ))
        ) {
          fail('Room input queue unavailable');
          ws.close(1013);
        }
      } else if (data.type === 'heartbeat') {
        await store.append(code, submitted('heartbeat', { steering: data.steering, time: received }));
      } else fail('You already joined a room');
    }
    ws.on('error', () => ws.terminate());
    ws.on('message', (bytes, binary) => {
      const now = Date.now();
      if (now - windowAt >= 1000) {
        windowAt = now;
        requests = 0;
      }
      if (binary || ++requests > 90 || pending >= 100) {
        ws.close(1008, 'Invalid message rate');
        return;
      }
      let parsed;
      try {
        parsed = message.safeParse(JSON.parse(String(bytes)));
      } catch {
        fail('Invalid message');
        return;
      }
      if (!parsed.success) return fail('Invalid message');
      pending++;
      queue = queue
        .then(() => handle(parsed.data, now))
        .catch((error) => {
          warn(error);
          fail('Room service unavailable');
          ws.close(1011);
        })
        .finally(() => pending--);
    });
    ws.on('close', () => {
      clearTimeout(authTimeout);
      if (!code) return;
      unsubscribe(code, ws);
      void queue.then(() => store.append(code, submitted('detach'))).catch(warn);
    });
  });

  return {
    server,
    close() {
      for (const ws of wss.clients) ws.terminate();
      return new Promise((resolve) => wss.close(resolve));
    },
  };
}

export { createWsServer };
