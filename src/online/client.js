import { $ } from '../core/canvas.js';
import { mix } from '../core/math.ts';
import { controls, feedback, session, viewport, withHunter } from '../game/state.js';
import { clearInput, moveDir } from '../input/buffer.js';
import { motionState, animateHunter } from '../hunter/motion.js';
import { skeleton } from '../wyvern/skeleton.js';
import { panels } from '../ui/panels.js';
import { result } from '../ui/results.js';
import { createHostMatch } from './host-match.js';
import { createSnapshotPlayback } from './playback.js';
import { createHunterPrediction } from './prediction.js';
import { heldBits, maxGuestWaitMs, roomAlphabet, roomPattern } from './room-wire.js';

let socket;
let selection;
let room;
let memberId;
let roster = [];
let authority;
let retry;
let heartbeat;
let attempts = 0;
let joinedSocket = false;
let frames = [];
let started = false;
let playing = false;
const motion = new Map();
const resumeKey = 'monster-shopee-coop';
const relay = import.meta.env?.VITE_COOP_RELAY_URL;
let host;
let startTimer;
let controlTimer;
let lastSnapshot;
let controlSeq = 0;
let guestPrediction = createHunterPrediction();
let guestPlayback = createSnapshotPlayback();

function onlineHunt() {
  return playing;
}

function onlineRoom() {
  return !!selection;
}

function send(data) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data));
}

function sendInput(command) {
  if (!playing) return;
  if (host) host.match.input(0, command);
  else if (relay) {
    const action =
      command.kind === 'clear' ||
      command.kind === 'wheel' ||
      (command.kind === 'down' && !['a', 'd', 's'].includes(command.key))
        ? command
        : undefined;
    sendControls(action, command);
  } else send({ type: 'input', command });
}

function sendControls(action = undefined, command = undefined) {
  if (
    !playing ||
    !joinedSocket ||
    host ||
    socket?.readyState !== WebSocket.OPEN ||
    socket.bufferedAmount > 2048
  )
    return;
  const latest = frames.at(-1);
  const now = performance.now();
  const waited = Math.round(now - (latest?.received ?? now));
  if (latest?.view.mode !== 'play' || waited > maxGuestWaitMs) return;
  const clear = action?.kind === 'clear';
  const seq = ++controlSeq;
  if (command && latest.view.inputAcks) guestPrediction.enqueue(command, seq, now);
  send({
    type: 'controls',
    seq,
    frame: latest.view.frame,
    waited,
    move: clear ? 0 : moveDir(),
    held: clear ? 0 : heldBits(controls.keys),
    action,
  });
}

function clearOnlineInput() {
  if (playing) sendInput({ kind: 'clear' });
  clearInput();
}

function remember(value) {
  try {
    if (value) sessionStorage.setItem(resumeKey, JSON.stringify(value));
    else sessionStorage.removeItem(resumeKey);
  } catch {}
}

function label(text) {
  $('coopStatus').textContent = text;
  if (playing) $('coopLive').textContent = text;
}

function updateLobby() {
  $('coopStart').hidden = !room || memberId !== 0 || started;
  $('coopCancel').hidden = !selection;
  $('coopInvite').hidden = !relay || !joinedSocket || memberId !== 0 || started;
  for (const id of ['coopCreate', 'coopJoin', 'start']) {
    const button = /** @type {HTMLButtonElement} */ ($(id));
    button.disabled = !!selection;
  }
  if (room)
    label(
      'Room ' +
        room +
        ' · ' +
        roster.length +
        '/4 hunters' +
        (started && !playing ? ' · Loading hunt' : ''),
    );
}

function leaveOnline() {
  if (!selection) return;
  const previous = socket;
  selection = socket = room = authority = undefined;
  host = undefined;
  joinedSocket = false;
  frames = [];
  guestPrediction = createHunterPrediction();
  guestPlayback = createSnapshotPlayback();
  motion.clear();
  roster = [];
  attempts = 0;
  playing = started = false;
  session.party = null;
  session.paused = false;
  clearInput();
  clearTimeout(retry);
  clearInterval(heartbeat);
  clearInterval(controlTimer);
  clearTimeout(startTimer);
  startTimer = undefined;
  if (previous) previous.close();
  if (!relay) remember(null);
  $('coopLive').hidden = true;
  $('again').hidden = false;
  label('');
  updateLobby();
}

function showHunt() {
  playing = started = true;
  viewport.cam = { x: 927, z: 1, base: 1, gy: 0 };
  $('coopLive').hidden = false;
  $('again').hidden = true;
}

function startHost(members) {
  if (host || selection?.type !== 'create') return;
  clearTimeout(startTimer);
  startTimer = undefined;
  host = createHostMatch(members, crypto.getRandomValues(new Uint32Array(1))[0]);
  lastSnapshot = -3;
  showHunt();
  updateLobby();
  session.paused = false;
  host.match.present(session, feedback, viewport.lowFX);
  panels();
  if (joinedSocket) updatePartyLabel();
  else label('Hosting locally');
}

function startWithoutRelay() {
  const previous = socket;
  socket = undefined;
  joinedSocket = false;
  previous?.close();
  roster = [{ id: 0, weapon: selection.weapon }];
  startHost(roster);
}

function updatePartyLabel() {
  const text = 'Room ' + room + ' · ' + roster.length + '/' + (session.party?.length || 4) + ' online';
  if (playing)
    $('coopLive').textContent = session.player?.hp <= 0 ? 'Hunter down · waiting for your party' : text;
}

function connectRelay() {
  const url = new URL(relay, location.href);
  if (url.protocol === 'http:' || url.protocol === 'https:')
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.pathname = url.pathname.replace(/\/$/, '') + '/' + room;
  url.searchParams.set('weapon', selection.weapon);
  if (selection.type === 'create') url.searchParams.set('create', '1');
  const ws = new WebSocket(url);
  socket = ws;
  const connecting = setTimeout(() => ws.close(), 6000);
  ws.addEventListener('message', ({ data }) => {
    if (socket !== ws) return;
    const packet = JSON.parse(data);
    if (packet.type === 'joined') {
      clearTimeout(connecting);
      joinedSocket = true;
      memberId = packet.id;
      roster = packet.roster;
      updateLobby();
      if (memberId !== 0) controlTimer = setInterval(sendControls, 50);
    } else if (packet.type === 'roster') {
      roster = packet.roster;
      host?.setRoster(roster);
      if (playing) updatePartyLabel();
      else updateLobby();
    } else if (packet.type === 'begin' && memberId === 0) {
      roster = packet.roster;
      startHost(roster);
    } else if (packet.type === 'controls' && host) host.receive(packet);
    else if (
      packet.type === 'snapshot' &&
      memberId > 0 &&
      packet.view.hunters.some(({ id }) => id === memberId)
    ) {
      if (packet.view.frame > (frames.at(-1)?.view.frame ?? -1)) {
        const received = performance.now();
        const own = packet.view.hunters.find(({ id }) => id === memberId);
        if (own.input)
          guestPrediction.receive(packet.view, own, received, packet.view.inputAcks?.[memberId]);
        frames.push({ view: packet.view, received });
        if (frames.length > 8) frames.shift();
      }
      if (!playing) showHunt();
      updatePartyLabel();
      viewport.dirty = true;
    }
  });
  ws.addEventListener('close', () => {
    clearTimeout(connecting);
    if (socket !== ws) return;
    socket = undefined;
    joinedSocket = false;
    clearInterval(controlTimer);
    const lostRoom = playing;
    if (host) {
      host.setRoster([]);
      label('Relay disconnected · Hunt continues locally');
    } else if (selection.type === 'create') {
      updateLobby();
      if (startTimer) startWithoutRelay();
      else label('Relay unavailable · Start Hunt to play locally');
    } else {
      leaveOnline();
      session.mode = 'title';
      panels();
      viewport.dirty = true;
      label(lostRoom ? 'Connection to the host ended' : 'Room unavailable');
    }
  });
}

function connect() {
  const ws = new WebSocket(
    (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/ws',
  );
  socket = ws;
  joinedSocket = false;
  const connecting = setTimeout(() => ws.close(), 7000);
  ws.addEventListener('open', () => {
    clearTimeout(connecting);
    if (socket === ws) send(selection);
  });
  ws.addEventListener('message', ({ data }) => {
    if (socket !== ws) return;
    const packet = JSON.parse(data);
    if (packet.type === 'joined') {
      joinedSocket = true;
      room = packet.room;
      memberId = packet.member.id;
      started = packet.started;
      attempts = 0;
      roster = packet.roster;
      selection = { type: 'join', room, weapon: packet.member.weapon, token: packet.token };
      remember(selection);
      /** @type {HTMLInputElement} */ ($('coopCode')).value = room;
      clearInterval(heartbeat);
      heartbeat = setInterval(() => send({ type: 'heartbeat' }), 1000);
      updateLobby();
    } else if (packet.type === 'roster') {
      roster = packet.members;
      updateLobby();
    } else if (packet.type === 'left' || packet.type === 'roomClosed') {
      const wasClosed = packet.type === 'roomClosed' && memberId !== 0;
      leaveOnline();
      if (wasClosed) label('The host closed the room');
    } else if (packet.type === 'snapshot') {
      if (packet.authority !== authority) {
        authority = packet.authority;
        frames = [];
      }
      if (frames.at(-1)?.view.frame !== packet.view.frame) {
        frames.push({ view: packet.view, received: performance.now() });
        if (frames.length > 8) frames.shift();
      }
      if (!playing) {
        showHunt();
      }
      const own = packet.view.hunters.find(({ id }) => id === memberId);
      $('coopLive').textContent =
        own.hp > 0
          ? 'Room ' + room + ' · ' + packet.online.length + '/' + packet.view.hunters.length + ' online'
          : 'Hunter down · waiting for your party';
      viewport.dirty = true;
    } else if (packet.type === 'error') {
      if (!joinedSocket && !playing) leaveOnline();
      label(packet.message);
    }
  });
  ws.addEventListener('close', () => {
    clearTimeout(connecting);
    if (ws !== socket) return;
    clearInterval(heartbeat);
    heartbeat = undefined;
    clearInput();
    if (selection?.token && attempts < 8) {
      label('Reconnecting to room ' + selection.room);
      retry = setTimeout(connect, Math.min(4000, 250 * 2 ** attempts++));
    } else if (playing) {
      label('Connection lost · Esc to leave the hunt');
    } else {
      leaveOnline();
      label('Co-op unavailable on this server');
    }
  });
}

function applyOnlineView(dt) {
  if (host) {
    const previous = session.mode;
    host.advance(dt);
    const match = host.match;
    match.present(session, feedback, viewport.lowFX);
    const finished = session.mode === 'result' && previous !== 'result';
    if (
      joinedSocket &&
      roster.length > 1 &&
      (finished || (match.frame - lastSnapshot >= 3 && !socket.bufferedAmount))
    ) {
      send({ type: 'snapshot', view: host.snapshot() });
      lastSnapshot = match.frame;
    }
    if (finished) {
      session.paused = false;
      clearInput();
      result();
    } else if (previous !== session.mode) panels();
    return;
  }
  if (!playing || !frames.length) return;
  const newest = frames.at(-1);
  const now = performance.now();
  const target = relay
    ? guestPlayback.sample(frames[0].view.frame, newest.view.frame, newest.received, now)
    : newest.view.frame - 3 + Math.min(3, (now - newest.received) * 0.06);
  const after = frames.findIndex(({ view }) => view.frame >= target);
  const a = frames[Math.max(0, after - 1)].view;
  const b = frames[Math.max(0, after)].view;
  const blend = a === b ? 0 : (target - a.frame) / (b.frame - a.frame);
  const view = newest.view.mode === 'result' ? newest.view : blend >= 1 ? b : a;
  const previous = session.mode;
  session.mode = view.mode;
  session.time = mix(a.time, b.time, blend);
  session.elapsed = view.elapsed;
  session.finishTime = view.finishTime;
  session.stats = view.stats;
  session.bolts = view.bolts;
  session.partDebris = view.partDebris;
  session.snare = view.snare;
  session.boss = { ...view.boss, x: mix(a.boss.x, b.boss.x, blend), y: mix(a.boss.y, b.boss.y, blend) };
  if (a.boss.move === b.boss.move) session.boss.t = mix(a.boss.t, b.boss.t, blend);
  session.rig = skeleton(session.boss, session.time, false, view.aimY);
  Object.assign(feedback, view.effects);
  // The local motion pass may emit footstep particles on top of the received effects.
  feedback.fx = view.effects.fx.slice();
  const own = relay && newest.view.hunters.find(({ id }) => id === memberId);
  const predicted = own && !session.paused ? guestPrediction.sample(now) : null;
  session.party = view.hunters.map((hunter, i) => {
    const h =
      own && hunter.id === memberId
        ? { ...own, ...predicted, trace: predicted?.trace ?? [] }
        : {
            ...hunter,
            x: mix(a.hunters[i].x, b.hunters[i].x, blend),
            y: mix(a.hunters[i].y, b.hunters[i].y, blend),
            trace: [],
          };
    h.motion = motion.get(h.id) ?? motionState(h);
    motion.set(h.id, h.motion);
    return { hunter: h, controls: { keys: { w: h.aimUp, s: h.aimDown } } };
  });
  session.player = session.party.find(({ hunter }) => hunter.id === memberId).hunter;
  for (const member of session.party) withHunter(member, () => animateHunter(member.hunter, dt));
  if (previous !== session.mode && previous !== 'result') {
    if (session.mode === 'result') {
      session.paused = false;
      clearInput();
      result();
    } else panels();
  }
}

function bindOnline() {
  if (!['http:', 'https:'].includes(location.protocol)) return;
  $('coopPanel').hidden = false;
  const code = /** @type {HTMLInputElement} */ ($('coopCode'));
  code.maxLength = relay ? 12 : 6;
  code.value =
    new URLSearchParams(location.search).get('room')?.slice(0, code.maxLength).toUpperCase() ?? '';
  function join(type) {
    if (selection) return;
    const roomCode = code.value.trim().toUpperCase();
    if (type === 'join' && !(relay ? roomPattern : /^[A-Z2-9]{6}$/).test(roomCode)) {
      label('Enter a valid room code');
      return;
    }
    selection =
      type === 'join'
        ? { type, room: roomCode, weapon: session.weapon }
        : { type, weapon: session.weapon };
    if (relay) {
      controlSeq = 0;
      memberId = type === 'create' ? 0 : undefined;
      room =
        type === 'create'
          ? Array.from(
              crypto.getRandomValues(new Uint8Array(12)),
              (byte) => roomAlphabet[byte % roomAlphabet.length],
            ).join('')
          : roomCode;
      roster = type === 'create' ? [{ id: 0, weapon: session.weapon }] : [];
      code.value = room;
      updateLobby();
      label('Connecting');
      connectRelay();
      return;
    }
    label('Connecting');
    updateLobby();
    connect();
  }
  $('coopCreate').addEventListener('click', () => join('create'));
  $('coopJoin').addEventListener('click', () => join('join'));
  $('coopStart').addEventListener('click', () => {
    if (!relay) send({ type: 'begin' });
    else if (!joinedSocket) startWithoutRelay();
    else if (!startTimer && !started) {
      startTimer = setTimeout(startWithoutRelay, 2500);
      send({ type: 'begin' });
    }
  });
  $('coopInvite').addEventListener('click', async () => {
    const link = new URL(location.href);
    link.searchParams.set('room', room);
    try {
      await navigator.clipboard.writeText(link.href);
      label('Invite link copied');
    } catch {
      label('Share room code ' + room);
    }
  });
  $('coopCancel').addEventListener('click', () => {
    if (relay || !joinedSocket || socket?.readyState !== WebSocket.OPEN) {
      leaveOnline();
      return;
    }
    const current = socket;
    send({ type: 'leave' });
    setTimeout(() => {
      if (current === socket) leaveOnline();
    }, 1500);
  });
  code.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter') join('join');
  });
  if (relay) return;
  try {
    const saved = JSON.parse(sessionStorage.getItem(resumeKey) ?? 'null');
    if (
      saved?.type === 'join' &&
      typeof saved.token === 'string' &&
      (!code.value || code.value === saved.room)
    ) {
      selection = saved;
      updateLobby();
      label('Rejoining room ' + saved.room);
      connect();
    }
  } catch {}
}

export { applyOnlineView, bindOnline, clearOnlineInput, leaveOnline, onlineHunt, onlineRoom, sendInput };
