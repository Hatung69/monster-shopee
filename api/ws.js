import { createServer } from 'node:http';
import { redisStore } from '../server/redis-store.js';
import { memoryStore } from '../server/memory-store.js';
import { createWsServer } from '../server/ws-server.js';

const namespace =
  process.env.COOP_NAMESPACE ??
  (process.env.VERCEL_ENV === 'preview'
    ? (process.env.VERCEL_DEPLOYMENT_ID ?? 'preview')
    : (process.env.VERCEL_ENV ?? 'local'));
const build = process.env.COOP_ROOM_VERSION ?? 'coop-v1';
const url = process.env.REDIS_URL;
const configured = url || !process.env.VERCEL;
const server = configured
  ? createWsServer(url ? redisStore(url, namespace) : memoryStore(), { build }).server
  : createServer((req, res) => {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Co-op requires a configured REDIS_URL');
    });

export default server;
