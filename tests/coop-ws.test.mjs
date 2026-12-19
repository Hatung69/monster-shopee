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

async function gateway(store) {
  const service = createWsServer(store);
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
    input: (kind, key) => send({ type: 'input', command: { kind, key } }),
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
    const third = await join({ ...first, url: first.url + '?view=2' }, { ...joinRoom, weapon: 3 });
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
    assert.equal(initial.view.encounterId, 'verdant-hollow');
    const compact = await third.wait((p) => snapshot(p) && p.view.frame === initial.view.frame);
    const own = compact.view.hunters.find(({ id }) => id === vacant);
    assert.deepEqual(
      own,
      initial.view.hunters.find(({ id }) => id === vacant),
    );
    assert.equal(compact.view.hunters[0].input, undefined);
    assert.equal(compact.view.hunters[0].weapon, initial.view.hunters[0].weapon);
    assert(
      Buffer.byteLength(JSON.stringify(compact)) < Buffer.byteLength(JSON.stringify(initial)) * 0.85,
    );
    const initialX = initial.view.hunters[1].x;
    mate.send({ type: 'input', seq: 1, command: { kind: 'down', key: 'd' } });
    const moved = await host.wait((p) => snapshot(p) && p.view.hunters[1].x > initialX + 12);
    assert.deepEqual(moved.inputAcks[mateInfo.member.id], { connection: mateInfo.connection, seq: 1 });
    mate.input('up', 'd');
    const replicated = await mate.wait((p) => snapshot(p) && p.view.frame === moved.view.frame);
    assert.deepEqual(replicated.view, moved.view);
    mate.send({ type: 'input', command: { kind: 'down', key: 'primary', damage: 9999 } });
    await mate.wait((p) => p.type === 'error' && p.message === 'Invalid message');

    mate.socket.close();
    await once(mate.socket, 'close');
    const replacement = await join(second, { ...joinRoom, token: mateInfo.token, weapon: 5 });
    assert.deepEqual((await replacement.wait(joined)).member, mateInfo.member);
    const before = await replacement.wait((p) => snapshot(p) && p.view.frame > moved.view.frame + 35);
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

test('A room keeps simulating while its snapshot exchange is waiting for Redis', async () => {
  const store = memoryStore();
  let heldFrame;
  const slowStore = {
    ...store,
    async exchange(...args) {
      const next = await store.exchange(...args);
      const packet = args[4];
      if (heldFrame === undefined && packet?.view.mode === 'play') {
        heldFrame = packet.view.frame;
        await sleep(610);
      }
      return next;
    },
  };
  const worker = await gateway(slowStore);
  let host;
  try {
    host = await client(worker.url, { type: 'create', weapon: 0 });
    await host.wait((p) => p.type === 'joined');
    host.send({ type: 'begin' });
    const before = await host.wait((p) => p.type === 'snapshot' && p.view.frame === heldFrame);
    host.send({ type: 'input', seq: 1, command: { kind: 'down', key: 'g' } });
    host.send({
      type: 'input',
      seq: 2,
      command: { kind: 'down', key: 'd' },
      steering: { seq: 2, a: false, d: true, shift: false, lastDir: 1 },
    });
    const after = await host.wait((p) => p.type === 'snapshot' && p.view.frame > heldFrame);
    assert(after.view.frame - heldFrame >= 24);
    const dropped = await host.wait((p) => p.type === 'snapshot' && p.inputAcks[0]?.seq === 2);
    assert.notEqual(dropped.view.hunters[0].action, 'set');
    assert.equal(dropped.view.snare, null);
    const moving = await host.wait(
      (p) => p.type === 'snapshot' && p.view.hunters[0].x > before.view.hunters[0].x + 5,
    );
    assert.equal(moving.view.hunters[0].input.keys.d, true);
    const steering = { seq: 3, a: false, d: false, shift: false, lastDir: 1 };
    host.send({ type: 'heartbeat', steering });
    host.send({ type: 'heartbeat', steering: { ...steering, seq: 2, d: true } });
    // The input acknowledgment can arrive before the simulation takes the next step.
    const released = await host.wait(
      (p) =>
        p.type === 'snapshot' &&
        p.view.frame > moving.view.frame &&
        p.view.hunters[0].input.keys.d === false &&
        p.view.hunters[0].moving === false,
    );
    const settled = await host.wait(
      (p) => p.type === 'snapshot' && p.view.frame >= released.view.frame + 8,
    );
    assert.equal(settled.view.hunters[0].input.keys.d, false);
    assert.equal(settled.view.hunters[0].moving, false);
  } finally {
    host?.socket.terminate();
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
