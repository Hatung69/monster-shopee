import { memoryStore } from './memory-store.js';
import { createWsServer } from './ws-server.js';

const port = Number(process.env.PORT ?? 8080);
const origins = (process.env.COOP_ALLOWED_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const gateway = createWsServer(memoryStore(), { build: 'coop-v2', fresh: true, origins });
gateway.server.listen(port, '0.0.0.0', () => console.log('Co-op is listening on port ' + port));

function stop() {
  gateway.server.close();
  void gateway.close();
}

process.once('SIGTERM', stop);
process.once('SIGINT', stop);
