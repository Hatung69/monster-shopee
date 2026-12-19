import { DurableObject } from 'cloudflare:workers';
import { ARMS } from '../src/content/weapons.ts';
import { roomPattern, validControls } from '../src/online/room-wire.js';

function send(socket, packet) {
  if (socket.readyState === 1) socket.send(JSON.stringify(packet));
}

export default {
  fetch(request, env) {
    const code = new URL(request.url).pathname.split('/').pop();
    if (!roomPattern.test(code) || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return new Response('Room WebSocket required', { status: 404 });
    const origins = (env.COOP_ORIGINS ?? '').split(',').map((origin) => origin.trim());
    if (!origins.includes(request.headers.get('Origin')))
      return new Response('Origin not allowed', { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(code), { locationHint: 'apac-se' }).fetch(request);
  },
};

export class Room extends DurableObject {
  rates = new WeakMap();

  peers() {
    return this.ctx.getWebSockets().filter((socket) => socket.readyState === 1);
  }

  members() {
    return this.peers()
      .map((socket) => {
        const { id, weapon } = socket.deserializeAttachment();
        return { id, weapon };
      })
      .sort((a, b) => a.id - b.id);
  }

  broadcast(packet) {
    for (const peer of this.peers()) send(peer, packet);
  }

  fetch(request) {
    const url = new URL(request.url);
    const create = url.searchParams.get('create') === '1';
    const weapon = Number(url.searchParams.get('weapon'));
    const host = this.ctx.getWebSockets('host').find((socket) => socket.readyState === 1);
    const used = this.members().map(({ id }) => id);
    const id = create ? 0 : [1, 2, 3].find((seat) => !used.includes(seat));
    if (
      !url.searchParams.has('weapon') ||
      !Number.isInteger(weapon) ||
      weapon < 0 ||
      weapon >= ARMS.length
    )
      return new Response('Unknown weapon', { status: 400 });
    if (create ? used.length : !host || host.deserializeAttachment().started || id === undefined)
      return new Response('Room unavailable', { status: 409 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, create ? ['host'] : []);
    server.serializeAttachment({ id, weapon, started: false });
    const roster = this.members();
    send(server, { type: 'joined', id, roster });
    this.broadcast({ type: 'roster', roster });
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(socket, message) {
    const peer = socket.deserializeAttachment();
    const second = Math.floor(Date.now() / 1000);
    let rate = this.rates.get(socket);
    if (rate?.second !== second) {
      rate = { second, count: 0 };
      this.rates.set(socket, rate);
    }
    if (
      ++rate.count > 100 ||
      typeof message !== 'string' ||
      message.length > (peer.id === 0 ? 65_536 : 512)
    ) {
      socket.close(1008, 'Invalid room packet');
      return;
    }
    let packet;
    try {
      packet = JSON.parse(message);
    } catch {
      return;
    }
    if (!packet || typeof packet !== 'object') return;
    const host = this.ctx.getWebSockets('host').find((client) => client.readyState === 1);
    if (!host) return;
    const started = host.deserializeAttachment().started;
    if (peer.id === 0 && packet.type === 'begin' && !started) {
      socket.serializeAttachment({ ...peer, started: true });
      this.broadcast({ type: 'begin', roster: this.members() });
    } else if (peer.id === 0 && packet.type === 'snapshot' && started) {
      for (const client of this.peers()) if (client !== host) client.send(message);
    } else if (
      peer.id !== 0 &&
      packet.type === 'controls' &&
      started &&
      validControls(packet, ARMS.length)
    ) {
      send(host, { ...packet, id: peer.id });
    }
  }

  webSocketClose(socket) {
    const peer = socket.deserializeAttachment();
    if (peer.id === 0) {
      for (const client of this.peers()) {
        if (client === socket) continue;
        client.close(1000, 'Host left the room');
      }
    } else this.broadcast({ type: 'roster', roster: this.members().filter(({ id }) => id !== peer.id) });
  }
}
