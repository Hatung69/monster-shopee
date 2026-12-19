import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { randomUUID } from 'node:crypto';
import WebSocket from 'ws';
import { memoryStore } from '../server/memory-store.js';
import { redisStore } from '../server/redis-store.js';
import { createWsServer } from '../server/ws-server.js';

async function until(get, timeout = 8000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const result = get();
    if (result !== undefined) return result;
    await sleep(15);
  }
  throw new Error('Timed out waiting for co-op state');
}

async function gateway(store, options) {
  const service = createWsServer(store, options);
  service.server.listen(0, '127.0.0.1');
  await once(service.server, 'listening');
  let stopping;
  return {
    ...service,
    url: 'ws://127.0.0.1:' + service.server.address().port + '/api/ws',
    stop() {
      return (stopping ??= service
        .close()
        .then(() => new Promise((resolve) => service.server.close(resolve))));
    },
  };
}

async function client(url, payload) {
  const socket = new WebSocket(url);
  const packets = [];
  socket.on('message', (bytes) => packets.push(JSON.parse(bytes)));
  await once(socket, 'open');
  const send = (data) => socket.send(JSON.stringify(data));
  send(payload);
  const keepAlive = setInterval(() => send({ type: 'heartbeat' }), 900);
  socket.once('close', () => clearInterval(keepAlive));
  return {
    socket,
    packets,
    send,
    wait: (predicate) => until(() => packets.find(predicate)),
    input: (kind, key, seq) => send({ type: 'input', command: { kind, key }, seq }),
  };
}

async function exerciseCoop(createStores) {
  const stores = createStores();
  let canTakeOver = false;
  const backupStore = {
    ...stores[1],
    claim: (...args) => (canTakeOver ? stores[1].claim(...args) : false),
  };
  const workers = await Promise.all([gateway(stores[0]), gateway(backupStore)]);
  const [first, second] = workers;
  const clients = [];
  const join = async (worker, payload) => {
    const c = await client(worker.url, payload);
    clients.push(c);
    return c;
  };
  const joined = (packet) => packet.type === 'joined';
  const snapshot = (packet) => packet.type === 'snapshot';
  try {
    const host = await join(first, { type: 'create', weapon: 4 });
    const info = await host.wait(joined);
    const joinRoom = { type: 'join', room: info.room };
    const mate = await join(second, { ...joinRoom, weapon: 0 });
    const mateInfo = await mate.wait(joined);
    const departed = await join(first, { ...joinRoom, weapon: 2 });
    const vacant = (await departed.wait(joined)).member.id;
    departed.send({ type: 'leave' });
    await departed.wait(({ type }) => type === 'left');
    const third = await join(first, { ...joinRoom, weapon: 3 });
    assert.equal((await third.wait(joined)).member.id, vacant);
    const fourth = await join(second, { ...joinRoom, weapon: 5 });
    await fourth.wait(joined);
    const extra = await join(second, { ...joinRoom, weapon: 3 });
    assert.match((await extra.wait(({ type }) => type === 'error')).message, /full/);
    extra.socket.terminate();

    mate.send({ type: 'begin' });
    assert.match((await mate.wait(({ type }) => type === 'error')).message, /Only the host/);
    host.send({ type: 'begin' });
    const initial = await host.wait(snapshot);
    assert.equal(initial.view.hunters.length, 4);
    const initialX = initial.view.hunters[1].x;
    mate.input('down', 'd', 1);
    const moved = await host.wait((p) => snapshot(p) && p.view.hunters[1].x > initialX + 12);
    mate.input('up', 'd', 2);
    const replicated = await mate.wait((p) => snapshot(p) && p.view.frame === moved.view.frame);
    assert.deepEqual(replicated.view, moved.view);
    assert.deepEqual(replicated.inputAcks[1], { connection: mateInfo.connection, seq: 1 });
    const released = await mate.wait((p) => snapshot(p) && p.inputAcks[1]?.seq === 2);
    assert.equal(released.view.hunters[1].input.keys.d, false);
    mate.send({ type: 'input', command: { kind: 'down', key: 'primary', damage: 9999 } });
    await mate.wait((p) => p.type === 'error' && p.message === 'Invalid message');

    mate.socket.close();
    await once(mate.socket, 'close');
    const replacement = await join(second, { ...joinRoom, token: mateInfo.token, weapon: 5 });
    const resumed = await replacement.wait(joined);
    assert.deepEqual(resumed.member, mateInfo.member);
    assert.notEqual(resumed.connection, mateInfo.connection);
    const before = await replacement.wait(
      (p) =>
        snapshot(p) &&
        p.view.frame > moved.view.frame + 35 &&
        p.inputAcks[1]?.connection === resumed.connection,
    );
    assert.equal(before.inputAcks[1].seq, 0);
    canTakeOver = true;
    await first.stop();
    const after = await replacement.wait(
      (p) => snapshot(p) && p.authority !== before.authority && p.view.frame > before.view.frame + 5,
    );
    assert.equal(after.view.hunters.length, 4);
    assert.equal(after.view.hunters[1].weapon, mateInfo.member.weapon);
    assert.equal(after.view.mode, 'play');
  } finally {
    for (const c of clients) c.socket.terminate();
    await Promise.all(workers.map((worker) => worker.stop()));
    await Promise.all(stores.map((store) => store.close()));
  }
}

test('WebSocket rooms enforce four seats, sync across instances and recover on reconnect and owner loss', async () => {
  const store = memoryStore({ leaseMs: 350 });
  await exerciseCoop(() => [store, store]);
});

test('Dedicated rooms drop expired input bursts, accept current controls and stop stale movement', async () => {
  const store = memoryStore();
  const worker = await gateway(store, { fresh: true });
  const clients = [];
  async function connect(payload) {
    const c = await client(worker.url, payload);
    clients.push(c);
    return c;
  }
  try {
    const host = await connect({ type: 'create', weapon: 0 });
    const joined = await host.wait((p) => p.type === 'joined');
    assert.equal(joined.fresh, true);
    const allies = await Promise.all(
      [1, 2, 3].map((weapon) => connect({ type: 'join', weapon, room: joined.room })),
    );
    await Promise.all(allies.map((c) => c.wait((p) => p.type === 'joined')));
    host.send({ type: 'begin' });
    const initial = await host.wait((p) => p.type === 'snapshot' && p.view.mode === 'play');
    const current = await host.wait(
      (p) => p.type === 'snapshot' && p.view.frame >= initial.view.frame + 35,
    );
    const send = (seq, frame, move, action) =>
      host.send({
        type: 'controls',
        seq,
        frame,
        held: { move, w: false, s: false, shift: false, primary: false, secondary: false },
        action,
      });
    const snapshot = (seq) => host.wait((p) => p.type === 'snapshot' && p.inputAcks[0]?.seq === seq);
    send(1, initial.view.frame, 1);
    send(2, initial.view.frame, 0, { kind: 'down', key: ' ' });
    send(3, initial.view.frame, 0, { kind: 'down', key: 'g' });
    send(4, current.view.frame, 0);
    const recovered = await snapshot(4);
    const hunter = recovered.view.hunters[0];
    assert.equal(hunter.x, initial.view.hunters[0].x);
    assert.notEqual(hunter.action, 'set');
    assert.notEqual(hunter.action, 'roll');
    assert.equal(recovered.view.snare, null);

    send(5, recovered.view.frame, 1);
    const moving = await host.wait(
      (p) => p.type === 'snapshot' && p.inputAcks[0]?.seq === 5 && p.view.hunters[0].x > hunter.x + 5,
    );
    assert.equal(moving.view.hunters[0].input.keys.d, true);
    const sameFrame = await allies[0].wait(
      (p) => p.type === 'snapshot' && p.view.frame === moving.view.frame,
    );
    assert.deepEqual(sameFrame.view, moving.view);
    const stopped = await host.wait(
      (p) =>
        p.type === 'snapshot' &&
        p.view.frame > moving.view.frame &&
        p.view.hunters[0].input.keys.d === undefined,
    );
    assert.equal(stopped.inputAcks[0].seq, 5);

    send(6, stopped.view.frame, 0, { kind: 'down', key: 'g' });
    const trap = await snapshot(6);
    assert.equal(trap.view.hunters[0].action, 'set');
  } finally {
    for (const c of clients) c.socket.terminate();
    await worker.stop();
  }
});

test(
  'Redis shares room authority and recovers a running match across gateways',
  {
    skip: !process.env.TEST_REDIS_URL,
  },
  async () => {
    const namespace = 'test-' + randomUUID();
    await exerciseCoop(() => [
      redisStore(process.env.TEST_REDIS_URL, namespace),
      redisStore(process.env.TEST_REDIS_URL, namespace),
    ]);
  },
);
