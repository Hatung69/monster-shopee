import Redis from 'ioredis';

const ttl = 1800;
const leaseMs = 3000;

// Hash values are private membership records. Only the public roster leaves the server.
const roster =
  "local roster={} local entries=redis.call('HVALS',KEYS[1]) " +
  "for _, entry in ipairs(entries) do if entry~='started' then table.insert(roster,cjson.decode(entry)) end end ";
const join =
  "if redis.call('EXISTS',KEYS[1])==0 then return false end " +
  "local member=redis.call('HGET',KEYS[1],ARGV[1]) " +
  "local started=redis.call('HEXISTS',KEYS[1],'_')==1 " +
  "if not member then local count=redis.call('HLEN',KEYS[1]) " +
  "if started or count>=4 or ARGV[3]~='1' then return false end " +
  roster +
  'local used={} for _, p in ipairs(roster) do used[p.id]=true end ' +
  'local id=1 while used[id] do id=id+1 end ' +
  'member=cjson.encode({id=id,weapon=tonumber(ARGV[2])}) ' +
  "redis.call('HSET',KEYS[1],ARGV[1],member) redis.call('INCR',KEYS[2]) " +
  "redis.call('EXPIRE',KEYS[2],ARGV[4]) end " +
  roster +
  "local revision=tonumber(redis.call('GET',KEYS[2]) or '0') " +
  'return cjson.encode({member=cjson.decode(member),started=started,roster=roster,revision=revision})';
const leaveLobby =
  "if redis.call('HEXISTS',KEYS[1],'_')==1 then return false end " +
  "local member=redis.call('HGET',KEYS[1],ARGV[1]) if not member then return false end " +
  "if cjson.decode(member).id==0 then redis.call('DEL',KEYS[1],KEYS[2],KEYS[3],KEYS[4],KEYS[5]) " +
  'return cjson.encode({closed=true}) end ' +
  "redis.call('HDEL',KEYS[1],ARGV[1]) " +
  "local revision=redis.call('INCR',KEYS[5]) redis.call('EXPIRE',KEYS[5],ARGV[2]) " +
  roster +
  'return cjson.encode({roster=roster,revision=revision})';
const start =
  "if redis.call('HEXISTS',KEYS[1],'_')==1 then return 0 end " +
  "local member=redis.call('HGET',KEYS[1],ARGV[1]) " +
  'if not member or cjson.decode(member).id~=0 then return 0 end ' +
  roster +
  'do local event=cjson.decode(ARGV[2]) event.roster=roster ' +
  "redis.call('RPUSH',KEYS[2],cjson.encode(event)) end " +
  "redis.call('HSET',KEYS[1],'_','started') redis.call('EXPIRE',KEYS[2],ARGV[3]) return 1";
const exchange =
  "if redis.call('GET',KEYS[2])~=ARGV[1] then return false end " +
  "redis.call('PEXPIRE',KEYS[2],ARGV[2]) redis.call('EXPIRE',KEYS[1],ARGV[3]) " +
  "redis.call('EXPIRE',KEYS[3],ARGV[3]) " +
  "redis.call('EXPIRE',KEYS[6],ARGV[3]) " +
  'local offset=tonumber(ARGV[5]) ' +
  "if ARGV[4]~='' then redis.call('SET',KEYS[4],ARGV[4],'EX',ARGV[3]) " +
  "redis.call('LTRIM',KEYS[3],offset,-1) offset=0 else redis.call('EXPIRE',KEYS[4],ARGV[3]) end " +
  "if ARGV[6]~='' then redis.call('PUBLISH',KEYS[5],ARGV[6]) end " +
  "return redis.call('LRANGE',KEYS[3],offset,offset+255)";

function redisStore(url, namespace = 'local') {
  const config = { maxRetriesPerRequest: 1, connectTimeout: 3000, commandTimeout: 2000 };
  const db = new Redis(url, config);
  const sub = new Redis(url, config);
  const listeners = new Map();
  db.on('error', (error) => console.error('Redis room connection:', error.code ?? error.name));
  sub.on('error', (error) => console.error('Redis subscription:', error.code ?? error.name));
  sub.on('message', (channel, payload) => {
    for (const listener of listeners.get(channel)?.callbacks ?? []) listener(JSON.parse(payload));
  });
  const prefix = 'monster:' + namespace + ':';
  const keys = (code) =>
    ['members', 'lease', 'events', 'saved', 'feed', 'revision'].map(
      (key) => prefix + '{' + code + '}:' + key,
    );
  const decode = (json) => (json ? JSON.parse(json) : null);
  return {
    leaseMs,
    async create(code, token, weapon) {
      const [members, , , , , revision] = keys(code);
      const member = { id: 0, weapon };
      const ok = await db.eval(
        "if redis.call('EXISTS',KEYS[1])==1 then return 0 end " +
          "redis.call('HSET',KEYS[1],ARGV[1],ARGV[2]) redis.call('EXPIRE',KEYS[1],ARGV[3]) " +
          "redis.call('SET',KEYS[2],1,'EX',ARGV[3]) return 1",
        2,
        members,
        revision,
        token,
        JSON.stringify(member),
        ttl,
      );
      return ok ? { member, started: false, roster: [member], revision: 1 } : null;
    },
    async join(code, token, weapon, allowNew = true) {
      const [members, , , , , revision] = keys(code);
      return decode(await db.eval(join, 2, members, revision, token, weapon, allowNew ? '1' : '0', ttl));
    },
    async leaveLobby(code, token) {
      const [members, lease, events, saved, , revision] = keys(code);
      return decode(await db.eval(leaveLobby, 5, members, lease, events, saved, revision, token, ttl));
    },
    async start(code, token, event) {
      const [members, , events] = keys(code);
      return !!(await db.eval(start, 2, members, events, token, JSON.stringify(event), ttl));
    },
    async watch(code, fn) {
      const channel = keys(code)[4];
      let entry = listeners.get(channel);
      if (!entry) {
        entry = { callbacks: new Set(), ready: sub.subscribe(channel) };
        listeners.set(channel, entry);
      }
      entry.callbacks.add(fn);
      try {
        await entry.ready;
      } catch (error) {
        if (listeners.get(channel) === entry) listeners.delete(channel);
        throw error;
      }
      return () => {
        entry.callbacks.delete(fn);
        if (!entry.callbacks.size && listeners.get(channel) === entry) {
          listeners.delete(channel);
          void sub.unsubscribe(channel).catch(() => {});
        }
      };
    },
    notify: (code, data) => db.publish(keys(code)[4], JSON.stringify(data)),
    append(code, event) {
      const [members, , events] = keys(code);
      return db.eval(
        "if redis.call('EXISTS',KEYS[1])==0 or redis.call('LLEN',KEYS[2])>=4096 then return 0 end " +
          "redis.call('RPUSH',KEYS[2],ARGV[1]) redis.call('EXPIRE',KEYS[2],ARGV[2]) return 1",
        2,
        members,
        events,
        JSON.stringify(event),
        ttl,
      );
    },
    async claim(code, owner) {
      const [members, lease] = keys(code);
      return !!(await db.eval(
        "if redis.call('EXISTS',KEYS[1])==0 then return false end " +
          "return redis.call('SET',KEYS[2],ARGV[1],'PX',ARGV[2],'NX')",
        2,
        members,
        lease,
        owner,
        leaseMs,
      ));
    },
    load: async (code) => decode(await db.get(keys(code)[3])),
    async exchange(code, owner, saved, consumed, data) {
      const events = await db.eval(
        exchange,
        6,
        ...keys(code),
        owner,
        leaseMs,
        ttl,
        saved ? JSON.stringify(saved) : '',
        consumed,
        data ? JSON.stringify(data) : '',
      );
      return events ? events.map(decode) : null;
    },
    async close() {
      db.disconnect();
      sub.disconnect();
    },
  };
}

export { redisStore };
