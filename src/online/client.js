import { $ } from '../core/canvas.js';
import { mix } from '../core/math.ts';
import { controls, feedback, session, viewport, withHunter } from '../game/state.js';
import { clearInput, moveDir } from '../input/buffer.js';
import { motionState, animateHunter } from '../hunter/motion.js';
import { skeleton } from '../wyvern/skeleton.js';
import { panels } from '../ui/panels.js';
import { result } from '../ui/results.js';
import { createHunterPrediction } from './prediction.js';
import { createSnapshotPlayback } from './playback.js';

let socket;
let selection;
let room;
let memberId;
let connection;
let roster = [];
let authority;
let retry;
let heartbeat;
let controlTimer;
let fresh = false;
let attempts = 0;
let joinedSocket = false;
let frames = [];
let started = false;
let playing = false;
let prediction = createHunterPrediction();
let inputSeq = 0;
let playback = createSnapshotPlayback();
const motion = new Map();
const remote = import.meta.env?.VITE_COOP_WS_URL;
const resumeKey = remote ? 'monster-shopee-coop:' + remote : 'monster-shopee-coop';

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
  if (!playing || !joinedSocket || socket?.readyState !== WebSocket.OPEN) return;
  if (fresh) sendControls(command);
  else {
    const seq = ++inputSeq;
    prediction.enqueue(command, seq, performance.now());
    send({ type: 'input', command, seq });
  }
}

function sendControls(command = undefined) {
  if (!playing || !joinedSocket || socket?.readyState !== WebSocket.OPEN || socket.bufferedAmount)
    return;
  const newest = frames.at(-1);
  const now = performance.now();
  if (newest?.view.mode !== 'play' || now - newest.received > 300) return;
  const keys = command?.kind === 'clear' ? {} : controls.keys;
  const seq = ++inputSeq;
  const action =
    command?.kind === 'clear' ||
    command?.kind === 'wheel' ||
    (command?.kind === 'down' && !['a', 'd', 's'].includes(command.key))
      ? command
      : undefined;
  if (command) prediction.enqueue(command, seq, now);
  send({
    type: 'controls',
    seq,
    frame: newest.view.frame,
    held: {
      move: command?.kind === 'clear' ? 0 : moveDir(),
      w: !!keys.w,
      s: !!keys.s,
      shift: !!keys.shift,
      primary: !!keys.primary,
      secondary: !!keys.secondary,
    },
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
  frames = [];
  prediction = createHunterPrediction();
  playback = createSnapshotPlayback();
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
  if (previous) previous.close();
  remember(null);
  $('coopLive').hidden = true;
  $('again').hidden = false;
  label('');
  updateLobby();
}

function connect() {
  const ws = new WebSocket(
    remote || (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/ws',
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
      fresh = packet.fresh === true;
      connection = packet.connection;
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
      clearInterval(controlTimer);
      if (fresh) controlTimer = setInterval(sendControls, 50);
      updateLobby();
    } else if (packet.type === 'roster') {
      roster = packet.members;
      updateLobby();
    } else if (packet.type === 'left' || packet.type === 'roomClosed') {
      const wasClosed = packet.type === 'roomClosed' && memberId !== 0;
      leaveOnline();
      if (wasClosed) label('The host closed the room');
    } else if (packet.type === 'snapshot') {
      const own = packet.view.hunters.find(({ id }) => id === memberId);
      if (!own) return;
      if (packet.authority !== authority) {
        if (authority) prediction = createHunterPrediction();
        authority = packet.authority;
        frames = [];
        playback = createSnapshotPlayback();
      }
      if (packet.view.frame > (frames.at(-1)?.view.frame ?? -1)) {
        const received = performance.now();
        frames.push({ view: packet.view, received });
        const ack = packet.inputAcks?.[memberId];
        if (connection && ack?.connection === connection)
          prediction.receive(packet.view, own, received, ack.seq);
        if (frames.length > 8) frames.shift();
      }
      if (!playing) {
        playing = started = true;
        viewport.cam = { x: 927, z: 1, base: 1, gy: 0 };
        $('coopLive').hidden = false;
        $('again').hidden = true;
      }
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
    clearInterval(controlTimer);
    heartbeat = undefined;
    joinedSocket = false;
    prediction = createHunterPrediction();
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
  if (!playing || !frames.length) return;
  const newest = frames.at(-1);
  const now = performance.now();
  const target = playback.sample(frames[0].view.frame, newest.view.frame, newest.received, now);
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
  const own = newest.view.hunters.find(({ id }) => id === memberId);
  const predicted = joinedSocket && !session.paused ? prediction.sample(now) : null;
  session.party = view.hunters.map((hunter, i) => {
    const h =
      hunter.id === memberId
        ? {
            ...own,
            ...predicted,
            trace: predicted?.trace ?? [],
          }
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
  code.value = new URLSearchParams(location.search).get('room')?.slice(0, 6).toUpperCase() ?? '';
  function join(type) {
    if (selection) return;
    const roomCode = code.value.trim().toUpperCase();
    if (type === 'join' && !/^[A-Z2-9]{6}$/.test(roomCode)) {
      label('Enter a six-character room code');
      return;
    }
    selection =
      type === 'join'
        ? { type, room: roomCode, weapon: session.weapon }
        : { type, weapon: session.weapon };
    label('Connecting');
    updateLobby();
    connect();
  }
  $('coopCreate').addEventListener('click', () => join('create'));
  $('coopJoin').addEventListener('click', () => join('join'));
  $('coopStart').addEventListener('click', () => send({ type: 'begin' }));
  $('coopCancel').addEventListener('click', () => {
    if (!joinedSocket || socket?.readyState !== WebSocket.OPEN) {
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
