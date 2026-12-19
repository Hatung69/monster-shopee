import { createServer } from 'vite';
import { createWsServer } from '../server/ws-server.js';
import { redisStore } from '../server/redis-store.js';
import { memoryStore } from '../server/memory-store.js';

const store = process.env.REDIS_URL ? redisStore(process.env.REDIS_URL, 'local') : memoryStore();
const gateway = createWsServer(store, { fresh: !process.env.REDIS_URL });
await new Promise((resolve) => gateway.server.listen(0, '127.0.0.1', resolve));
const wsPort = gateway.server.address().port;
let vite;
try {
  vite = await createServer({
    server: {
      host: '127.0.0.1',
      port: Number(process.env.COOP_WEB_PORT ?? 5173),
      proxy: {
        '/api/ws': { target: 'http://127.0.0.1:' + wsPort, ws: true },
      },
    },
  });
  await vite.listen();
  vite.printUrls();
} catch (error) {
  await gateway.close();
  gateway.server.close();
  await store.close();
  throw error;
}
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    await gateway.close();
    gateway.server.close();
    await vite.close();
    await store.close();
  });
}
