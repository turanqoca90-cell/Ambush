'use strict';
// Project Ambush server (rooms + networked match build, 0.15.0): ONE file, no npm dependencies (own tiny WebSocket).
// Run: node server.js   (PORT env var is used on Render, default 3000)
const http = require('http'), crypto = require('crypto'), fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 3000;
const INDEX = path.join(__dirname, 'index.html');

// ---- shared game rules: read straight out of index.html so server and client can never disagree ----
function loadShared() {
  const html = fs.readFileSync(INDEX, 'utf8');
  const a = html.indexOf('// ==SHARED-START=='), b = html.indexOf('// ==SHARED-END==');
  if (a < 0 || b < a) throw new Error('SHARED markers missing in index.html');
  return new Function(html.slice(a, b) + '\nreturn {TICK_RATE,Match,HEROES};')();
}
const S = loadShared();

const SLOTS = 12, TEAM = 6, MAX_ROOMS = 200, MAX_PER_IP = 8, MAX_PAYLOAD = 2048, MAX_MSGS_PER_SEC = 120;
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

// ---------------------------------------------------------------- HTTP
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (url === '/' || url === '/index.html') {
    fs.readFile(INDEX, (err, buf) => {
      if (err) { res.writeHead(500); res.end('index.html missing'); return; }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(buf);
    });
  } else if (url === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('ok ' + statLine());
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found');
  }
});

// ---------------------------------------------------------------- WebSocket (RFC 6455, text frames only)
const clients = new Set(), ipCount = new Map();
const clientIp = req => (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '?';

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key || (req.headers.upgrade || '').toLowerCase() !== 'websocket') { socket.destroy(); return; }
  const origin = req.headers.origin;
  if (origin) { try { if (new URL(origin).host !== req.headers.host) { socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); socket.destroy(); return; } } catch { socket.destroy(); return; } }
  const ip = clientIp(req);
  if ((ipCount.get(ip) || 0) >= MAX_PER_IP) { socket.write('HTTP/1.1 429 Too Many Requests\r\n\r\n'); socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + GUID).digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  socket.setNoDelay(true);
  ipCount.set(ip, (ipCount.get(ip) || 0) + 1);
  const c = { socket, ip, buf: Buffer.alloc(0), closed: false, msgs: 0, lastSeen: Date.now(), player: null, room: null };
  clients.add(c);
  socket.on('data', chunk => { try { onData(c, chunk); } catch (e) { console.error('data error', e); kill(c); } });
  socket.on('error', () => {});
  socket.on('close', () => cleanup(c));
});

function kill(c) { if (c.closed) return; c.closed = true; try { c.socket.destroy(); } catch {} cleanup(c); }
function cleanup(c) {
  if (!clients.has(c)) return;
  c.closed = true; clients.delete(c);
  const n = (ipCount.get(c.ip) || 1) - 1; if (n <= 0) ipCount.delete(c.ip); else ipCount.set(c.ip, n);
  leaveRoom(c);
}
function frame(op, payload) {
  const len = payload.length;
  let h;
  if (len < 126) h = Buffer.from([128 | op, len]);
  else { h = Buffer.alloc(4); h[0] = 128 | op; h[1] = 126; h.writeUInt16BE(len, 2); }
  return Buffer.concat([h, payload]);
}
function send(c, obj) {
  if (c.closed) return;
  if (c.socket.writableLength > 262144) { kill(c); return; } // client not reading: drop it
  c.socket.write(frame(1, Buffer.from(JSON.stringify(obj))));
}
function onData(c, chunk) {
  c.buf = Buffer.concat([c.buf, chunk]);
  while (c.buf.length >= 2 && !c.closed) {
    const b0 = c.buf[0], b1 = c.buf[1], fin = !!(b0 & 128), op = b0 & 15, masked = !!(b1 & 128);
    let len = b1 & 127, off = 2;
    if (len === 126) { if (c.buf.length < 4) break; len = c.buf.readUInt16BE(2); off = 4; }
    else if (len === 127) { kill(c); return; }
    if (!masked || len > MAX_PAYLOAD) { kill(c); return; }
    if (c.buf.length < off + 4 + len) break;
    const mask = c.buf.subarray(off, off + 4), data = Buffer.alloc(len);
    for (let i = 0; i < len; i++) data[i] = c.buf[off + 4 + i] ^ mask[i & 3];
    c.buf = c.buf.subarray(off + 4 + len);
    onFrame(c, op, fin, data);
  }
  if (c.buf.length > MAX_PAYLOAD + 16) kill(c);
}
function onFrame(c, op, fin, data) {
  c.lastSeen = Date.now();
  if (op === 1 && fin) {
    if (++c.msgs > MAX_MSGS_PER_SEC) { kill(c); return; }
    try { onMessage(c, data.toString('utf8')); } catch (e) { console.error('message error', e); }
  } else if (op === 8) { try { c.socket.write(frame(8, Buffer.alloc(0))); } catch {} kill(c); }
  else if (op === 9) { try { c.socket.write(frame(10, data)); } catch {} }
  else if (op === 10) { if (data.length === 8) { const r = Date.now() - data.readDoubleBE(0); if (r >= 0 && r < 5000) c.rtt = c.rtt === undefined ? r : c.rtt * .8 + r * .2; } }
  else kill(c); // binary / fragmented messages are not used by the game
}
setInterval(() => { for (const c of clients) c.msgs = 0; }, 1000);
setInterval(() => {
  const now = Date.now();
  for (const c of clients) {
    if (now - c.lastSeen > 50000) { kill(c); continue; }
    try { c.socket.write(frame(9, Buffer.alloc(0))); } catch {}
  }
}, 20000);

setInterval(() => { const b = Buffer.alloc(8); b.writeDoubleBE(Date.now()); for (const c of clients) if (c.room && c.room.match) { try { c.socket.write(frame(9, b)); } catch {} } }, 1000); // measure each player's ping

// ---------------------------------------------------------------- rooms / lobby
// A room has 12 slots: 0-5 = team A, 6-11 = team B. A slot holds null, a human or an AI.
const rooms = new Map();
const cleanName = n => String(n || '').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 12) || 'Player';
function makeCode() {
  for (let t = 0; t < 50; t++) {
    let s = ''; for (let i = 0; i < 5; i++) s += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
    if (!rooms.has(s)) return s;
  }
  return null;
}
const humans = room => room.slots.filter(p => p && !p.ai);
function sendLobby(room) {
  const m = { t: 'lobby', code: room.code, host: room.host, s: room.slots.map(p => p ? { i: p.id, n: p.n, ai: p.ai ? 1 : 0, h: p.hero } : null) };
  for (const p of humans(room)) send(p.c, m);
}
function freeSlot(room) { // team with fewer players first, then the other
  const cnt = [0, 0]; room.slots.forEach((p, i) => { if (p) cnt[i < TEAM ? 0 : 1]++; });
  const order = cnt[0] <= cnt[1] ? [0, 1] : [1, 0];
  for (const t of order) for (let i = t * TEAM; i < (t + 1) * TEAM; i++) if (!room.slots[i]) return i;
  return -1;
}
function addHuman(room, c, name, hero) {
  if (room.match) { send(c, { t: 'err', m: 'That match has already started.' }); return; }
  const i = freeSlot(room);
  if (i < 0) { send(c, { t: 'err', m: 'That room is full (12 slots).' }); return; }
  const p = { id: room.nextId++, n: name, ai: false, c, hero: Object.hasOwn(S.HEROES, hero) ? hero : 'ninja' };
  room.slots[i] = p; if (room.host === null) room.host = p.id;
  c.player = p; c.room = room;
  send(c, { t: 'joined', id: p.id, code: room.code });
  sendLobby(room);
}
function leaveRoom(c) {
  const room = c.room, p = c.player;
  c.room = null; c.player = null;
  if (!room || !p) return;
  const i = room.slots.indexOf(p);
  if (room.match) { const u = room.match.byId(p.id); if (u) room.match.toAI(u); } // an AI with the same hero takes over the leaver's unit
  else if (i >= 0) room.slots[i] = null;
  const hs = humans(room);
  if (!hs.length) { rooms.delete(room.code); return; }
  if (room.match) { if (room.host === p.id) room.host = hs[0].id; return; }
  if (room.host === p.id) room.host = hs[0].id; // host left: next human takes over
  sendLobby(room);
}
const slotOk = i => Number.isInteger(i) && i >= 0 && i < SLOTS;

function onMessage(c, text) {
  let m; try { m = JSON.parse(text); } catch { kill(c); return; }
  if (!m || typeof m !== 'object') return;
  if (m.t === 'ping') { if (typeof m.c === 'number') send(c, { t: 'pong', c: m.c }); return; }
  if (m.t === 'create' || m.t === 'join') {
    if (c.player) return;
    if (m.t === 'create') {
      if (rooms.size >= MAX_ROOMS) { send(c, { t: 'err', m: 'The server is full right now. Try again soon.' }); return; }
      const code = makeCode(); if (!code) { send(c, { t: 'err', m: 'Could not make a room code.' }); return; }
      const room = { code, slots: Array(SLOTS).fill(null), host: null, nextId: 1 };
      rooms.set(code, room); addHuman(room, c, cleanName(m.n), m.h);
    } else {
      const room = rooms.get(String(m.c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5));
      if (!room) { send(c, { t: 'err', m: 'No room with that code.' }); return; }
      addHuman(room, c, cleanName(m.n), m.h);
    }
    return;
  }
  const room = c.room, me = c.player; if (!room || !me) return;
  if (m.t === 'leave') { leaveRoom(c); return; }
  if (m.t === 'hero') { // pick your hero (lobby only, anyone)
    if (!room.match && typeof m.h === 'string' && Object.hasOwn(S.HEROES, m.h)) { me.hero = m.h; sendLobby(room); }
    return;
  }
  if (room.match) { // match running: only input and actions are accepted
    const u = room.match.byId(me.id); if (!u) return;
    if (m.t === 'in') {
      const x = +m.x, y = +m.y; if (!isFinite(x) || !isFinite(y)) return;
      const l = Math.hypot(x, y), k = l > 1 ? 1 / l : 1;
      u.inq.push({ s: m.s | 0, x: x * k, y: y * k }); if (u.inq.length > 10) u.inq.shift();
    } else if (m.t === 'act' && 'abucd'.includes(m.k) && m.k.length === 1 && (m.a === 'auto' || (typeof m.a === 'number' && isFinite(m.a)))) {
      if (u.q.length < 4) u.q.push([m.k, m.a]);
    }
    return;
  }
  if (room.host !== me.id) return; // everything below is host-only
  if (m.t === 'move') { // move to an empty slot, or swap with an occupied one
    if (!slotOk(m.a) || !slotOk(m.b) || m.a === m.b || !room.slots[m.a]) return;
    [room.slots[m.a], room.slots[m.b]] = [room.slots[m.b], room.slots[m.a]]; sendLobby(room);
  } else if (m.t === 'add') { // add an AI
    if (!slotOk(m.i) || room.slots[m.i]) return;
    room.botN = (room.botN || 0) + 1;
    room.slots[m.i] = { id: 'b' + room.botN, n: 'Bot ' + room.botN, ai: true, hero: 'ninja' }; sendLobby(room);
  } else if (m.t === 'bothero') { // pick the hero of an AI
    if (!slotOk(m.i)) return;
    const p = room.slots[m.i]; if (!p || !p.ai) return;
    if (typeof m.h === 'string' && Object.hasOwn(S.HEROES, m.h)) { p.hero = m.h; sendLobby(room); }
  } else if (m.t === 'del') { // remove an AI, or kick another human
    if (!slotOk(m.i)) return;
    const p = room.slots[m.i]; if (!p || p === me) return;
    room.slots[m.i] = null;
    if (!p.ai) { p.c.room = null; p.c.player = null; send(p.c, { t: 'kicked' }); }
    sendLobby(room);
  } else if (m.t === 'start') {
    const side = a => room.slots.slice(a, a + TEAM).some(Boolean);
    if (!side(0) || !side(TEAM)) return; // both teams need at least one player
    const slots = []; room.slots.forEach((p, i) => { if (p) slots.push({ id: p.id, n: p.n, team: i < TEAM ? 0 : 1, ai: p.ai, hero: p.hero }); });
    room.match = new S.Match(slots); room.tickN = 0;
    for (const p of humans(room)) send(p.c, { t: 'start', id: p.id });
  }
}

// ---------------------------------------------------------------- match loop
// The simulation clock only moves when a tick runs, so a loop that runs late makes the WHOLE game slow motion
// (bow draws, cooldowns, dashes all take longer in real time). This loop is tied to the wall clock instead:
// if it falls behind it runs extra ticks to catch up (max MAX_CATCHUP per pass), and sends ONE snapshot per pass.
const TICK_MS = 1000 / S.TICK_RATE, MAX_CATCHUP = 4;
let nextTick = Date.now(), stTicks = 0, stBusy = 0, stMax = 0, stDropped = 0, stLast = Date.now(), stTps = 0, stAvg = 0;
function statLine() { return 'ticks/s=' + stTps.toFixed(1) + ' avg=' + stAvg.toFixed(1) + 'ms max=' + stMax.toFixed(0) + 'ms dropped=' + stDropped + ' rooms=' + rooms.size + ' clients=' + clients.size; }
function endMatch(room) { room.match = null; for (const p of humans(room)) send(p.c, { t: 'end' }); sendLobby(room); }
function stepRooms() { // one simulation tick for every running match
  for (const room of rooms.values()) {
    const m = room.match; if (!m) continue;
    for (const p of humans(room)) { const u = m.byId(p.id); if (u) u.lag = Math.min(250, (p.c.rtt || 0) + 100); }
    try { m.tick(); } catch (e) { console.error('match error', e); endMatch(room); continue; }
    if (m.done) endMatch(room);
  }
}
function sendSnaps() {
  for (const room of rooms.values()) {
    const m = room.match; if (!m) continue;
    for (const p of humans(room)) { const u = m.byId(p.id); if (u) send(p.c, m.snap(u.team, p.id)); }
    m.ev = [];
  }
}
setInterval(() => {
  const t0 = Date.now();
  if (nextTick > t0) return;
  let n = 0;
  while (nextTick <= t0 && n < MAX_CATCHUP) { stepRooms(); nextTick += TICK_MS; n++; }
  if (nextTick <= t0) { stDropped += Math.floor((t0 - nextTick) / TICK_MS) + 1; nextTick = t0 + TICK_MS; } // hopelessly behind: drop the backlog instead of spiralling
  sendSnaps();
  const dt = Date.now() - t0; stTicks += n; stBusy += dt; if (dt > stMax) stMax = dt;
  if (t0 - stLast >= 5000) {
    stTps = stTicks * 1000 / (t0 - stLast); stAvg = stTicks ? stBusy / stTicks : 0;
    if (rooms.size && (stTps < 27 || stAvg > 15 || stMax > 60)) console.warn('slow match loop: ' + statLine());
    stTicks = stBusy = stMax = 0; stLast = t0;
  }
}, 5);

server.listen(PORT, () => console.log('Project Ambush listening on port ' + PORT));
