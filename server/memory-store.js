function memoryStore({ leaseMs = 3000, now = Date.now } = {}) {
  const rooms = new Map();
  const listeners = new Map();
  const ttl = 30 * 60_000;
  function get(code) {
    const room = rooms.get(code);
    if (room?.expiry > now()) return room;
    rooms.delete(code);
  }
  function roster(room) {
    return [...room.members.values()];
  }
  function publish(code, data) {
    for (const fn of listeners.get(code) ?? []) fn(structuredClone(data));
  }
  return {
    async create(code, token, weapon) {
      if (get(code)) return null;
      if (rooms.size >= 200) {
        for (const code of rooms.keys()) get(code);
        if (rooms.size >= 200) throw new Error('Room capacity reached');
      }
      const member = { id: 0, weapon };
      rooms.set(code, {
        members: new Map([[token, member]]),
        started: false,
        events: [],
        saved: null,
        expiry: now() + ttl,
        owner: null,
        lease: 0,
      });
      return { member, started: false, roster: [member] };
    },
    async join(code, token, weapon, allowNew = true) {
      const room = get(code);
      if (!room) return null;
      let member = room.members.get(token);
      if (!member) {
        if (!allowNew || room.started || room.members.size >= 4) return null;
        const used = new Set(roster(room).map(({ id }) => id));
        member = { id: [1, 2, 3].find((id) => !used.has(id)), weapon };
        room.members.set(token, member);
      }
      return { member, started: room.started, roster: roster(room) };
    },
    async leaveLobby(code, token) {
      const room = get(code);
      const member = room?.members.get(token);
      if (!member || room.started) return null;
      if (member.id === 0) {
        rooms.delete(code);
        return { closed: true };
      }
      room.members.delete(token);
      return { roster: roster(room) };
    },
    async start(code, token, event) {
      const room = get(code);
      if (!room || room.started || room.members.get(token)?.id !== 0) return false;
      room.started = true;
      room.events.push({ ...event, roster: roster(room) });
      return true;
    },
    async watch(code, fn) {
      if (!listeners.has(code)) listeners.set(code, new Set());
      listeners.get(code).add(fn);
      return () => {
        const set = listeners.get(code);
        set?.delete(fn);
        if (!set?.size) listeners.delete(code);
      };
    },
    async notify(code, data) {
      publish(code, data);
    },
    async append(code, event) {
      const room = get(code);
      if (!room || room.events.length >= 4096) return 0;
      room.events.push(structuredClone(event));
      return 1;
    },
    async claim(code, owner) {
      const room = get(code);
      if (!room || room.lease > now()) return false;
      room.owner = owner;
      room.lease = now() + leaseMs;
      return true;
    },
    async read(code, offset) {
      const room = get(code);
      return room ? structuredClone(room.events.slice(offset, offset + 256)) : [];
    },
    async load(code) {
      return structuredClone(get(code)?.saved ?? null);
    },
    async commit(code, owner, saved, consumed, data) {
      const room = get(code);
      if (!room || room.owner !== owner || room.lease <= now()) return false;
      room.lease = now() + leaseMs;
      room.expiry = now() + ttl;
      if (saved) {
        room.saved = structuredClone(saved);
        room.events.splice(0, consumed);
      }
      if (data) publish(code, data);
      return true;
    },
    async close() {},
  };
}

export { memoryStore };
