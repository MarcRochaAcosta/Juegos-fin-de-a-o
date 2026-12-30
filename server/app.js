// Servidor HTTP (sirve docs/) + WebSocket (sincronización en tiempo real).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { WebSocketServer } from 'ws';
import { DOCS_DIR, PAGES_URL, originAllowed } from './config.js';
import { LoginLimiter, checkAdmin } from './auth.js';
import { RoomError } from './room.js';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg', '.json': 'application/json' };
const MAX_MSG_PER_SECOND = 40;

export function createApp({ room, admin }) {
  const server = http.createServer(serveStatic);
  const wss = new WebSocketServer({
    server, path: '/ws', maxPayload: 16 * 1024,
    verifyClient: ({ origin }) => originAllowed(origin),
  });
  const limiter = new LoginLimiter();
  const sockets = new Map(); // playerId -> ws
  let publicHost = null;

  const send = (ws, msg) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(msg));
  const inviteLink = () => (publicHost ? `${PAGES_URL}?s=${publicHost}` : null);

  // Junta los cambios del mismo instante en un solo envío.
  let queued = false;
  function broadcast() {
    if (queued) return;
    queued = true;
    setImmediate(() => {
      queued = false;
      for (const [id, ws] of sockets) {
        const isAdmin = room.players.get(id)?.isAdmin;
        send(ws, { t: 'state', now: Date.now(), ...room.viewFor(id), ...(isAdmin && { invite: inviteLink() }) });
      }
    });
  }

  function join(ws, player) {
    const old = sockets.get(player.id);
    if (old && old !== ws) {
      old.playerId = null;
      send(old, { t: 'bye', reason: 'Has abierto la sala en otra pestaña o dispositivo.' });
      old.close();
    }
    ws.playerId = player.id;
    sockets.set(player.id, ws);
    send(ws, { t: 'welcome', you: player.id, token: player.token, isAdmin: player.isAdmin });
    room.setOnline(player.id, true);
  }

  function drop(id, reason) {
    const ws = sockets.get(id);
    if (!ws) return;
    sockets.delete(id);
    ws.playerId = null;
    send(ws, { t: 'bye', reason });
    ws.close();
  }

  const adminActions = {
    start: (m) => room.startGame(m.game),
    end: () => room.endGame(),
    points: (m) => room.addPoints(m.id, m.points),
    resetScores: () => room.resetScores(),
    kick: (m) => {
      if (!room.players.has(m.id) || room.players.get(m.id).isAdmin) return;
      room.remove(m.id);
      drop(m.id, 'Marc te ha sacado de la sala.');
    },
  };

  function handle(ws, m) {
    if (m.t === 'ping') return send(ws, { t: 'pong', sent: m.sent, now: Date.now() });

    if (!ws.playerId) {
      if (m.t === 'resume') {
        const player = room.byToken(m.token);
        return player ? join(ws, player) : send(ws, { t: 'expired' });
      }
      if (m.t === 'guest') return join(ws, room.addGuest(m.name));
      if (m.t === 'login') {
        if (limiter.blocked(ws.ip)) throw new RoomError('Demasiados intentos. Espera un minuto.');
        if (!checkAdmin(admin, m.user, m.password)) {
          limiter.fail(ws.ip);
          throw new RoomError('Usuario o contraseña incorrectos.');
        }
        limiter.reset(ws.ip);
        return join(ws, room.addAdmin());
      }
      return;
    }

    if (m.t === 'action') return room.action(ws.playerId, m.action);
    if (m.t === 'leave') {
      const player = room.players.get(ws.playerId);
      drop(player.id, null);
      return player.isAdmin ? room.setOnline(player.id, false) : room.remove(player.id);
    }
    if (m.t === 'admin' && room.players.get(ws.playerId)?.isAdmin && Object.hasOwn(adminActions, m.do)) {
      adminActions[m.do](m);
    }
  }

  wss.on('connection', (ws, req) => {
    // Con el túnel todo llega desde localhost; Cloudflare indica la dirección real.
    ws.ip = req.headers['cf-connecting-ip'] ?? req.socket.remoteAddress;
    ws.alive = true;
    let windowStart = 0;
    let count = 0;

    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => {});
    ws.on('message', (data) => {
      const now = Date.now();
      if (now - windowStart > 1000) { windowStart = now; count = 0; }
      if (++count > MAX_MSG_PER_SECOND) return;
      let m;
      try { m = JSON.parse(data); } catch { return; }
      if (!m || typeof m !== 'object') return;
      try {
        handle(ws, m);
      } catch (err) {
        if (!(err instanceof RoomError)) console.error('Error al procesar un mensaje:', err);
        send(ws, { t: 'error', message: err instanceof RoomError ? err.message : 'Algo ha fallado en el servidor.' });
      }
    });
    ws.on('close', () => {
      if (ws.playerId && sockets.get(ws.playerId) === ws) {
        sockets.delete(ws.playerId);
        room.setOnline(ws.playerId, false);
      }
    });
  });

  // Detecta móviles que han perdido la conexión sin avisar.
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) { ws.terminate(); continue; }
      ws.alive = false;
      ws.ping();
    }
  }, 15_000);
  server.on('close', () => clearInterval(heartbeat));

  return {
    server, broadcast,
    setPublicHost(host) { publicHost = host; broadcast(); },
    close() { for (const ws of wss.clients) ws.terminate(); wss.close(); server.close(); },
  };
}

function serveStatic(req, res) {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = path.join(DOCS_DIR, pathname);
  if (!file.startsWith(DOCS_DIR + path.sep) || pathname.includes('\0')) { res.writeHead(404).end(); return; }
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404).end('No encontrado'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(body);
  });
}
