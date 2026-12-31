// Servidor HTTP (sirve docs/) + WebSocket (sincronización en tiempo real).
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { WebSocketServer } from 'ws';
import qrcode from 'qrcode-generator';
import { DOCS_DIR, originAllowed } from './config.js';
import { LoginLimiter, checkAdmin } from './auth.js';
import { RoomError } from './room.js';

// Cambia cada vez que se arranca con alguna página distinta.
const VERSION = (() => {
  const suma = createHash('sha1');
  for (const f of fs.readdirSync(DOCS_DIR, { recursive: true }).sort()) if (/\.(js|css|html)$/.test(f)) suma.update(fs.readFileSync(path.join(DOCS_DIR, f)));
  return suma.digest('hex').slice(0, 10);
})();
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.json': 'application/json' };
const MAX_MSG_PER_SECOND = 40;
const MIN_GAP_MS = 40; // como mucho, 25 envíos por segundo

export function createApp({ room, admin, fotos }) {
  const server = http.createServer((req, res) => (req.url.startsWith('/foto/') ? serveFoto(fotos, req, res) : serveStatic(req, res)));
  const wss = new WebSocketServer({
    server, path: '/ws', maxPayload: 16 * 1024,
    verifyClient: ({ origin }) => originAllowed(origin),
  });
  const limiter = new LoginLimiter();
  const sockets = new Map(); // idJugador -> ws
  const hosts = new Set(); // pantallas principales abiertas
  let invite = { link: null, qr: null };

  const send = (ws, msg) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(msg));

  // Junta los cambios seguidos en un solo envío y a cada pantalla solo le manda lo
  // que cambia para ella: un minijuego de pulsar rápido no satura los móviles.
  let queued = false;
  let lastSent = 0;
  function sendState(ws, view) {
    const text = JSON.stringify({ t: 'state', ...view });
    if (ws.lastState === text || ws.readyState !== ws.OPEN) return;
    ws.lastState = text;
    ws.send(text);
  }
  // El aspecto de cada uno va aparte y solo cuando alguien se cambia: en los
  // minijuegos se mandan muchos estados por segundo y no hace falta repetirlo.
  let trajes = '';
  function sendAspectos(ws) {
    if (ws.lastAspectos === trajes || ws.readyState !== ws.OPEN) return;
    ws.lastAspectos = trajes;
    ws.send(trajes);
  }
  function broadcast() {
    if (queued) return;
    queued = true;
    setTimeout(() => {
      queued = false;
      lastSent = Date.now();
      trajes = JSON.stringify({ t: 'aspectos', de: room.aspectos() });
      for (const [id, ws] of sockets) { sendAspectos(ws); sendState(ws, room.viewForPlayer(id)); }
      if (hosts.size) {
        const view = room.viewForHost();
        for (const ws of hosts) { sendAspectos(ws); sendState(ws, view); }
      }
    }, Math.max(0, lastSent + MIN_GAP_MS - Date.now()));
  }

  function joinPlayer(ws, player) {
    const old = sockets.get(player.id);
    if (old && old !== ws) {
      old.playerId = null;
      send(old, { t: 'bye', reason: 'Has abierto la sala en otra pestaña o dispositivo.' });
      old.close();
    }
    ws.playerId = player.id;
    sockets.set(player.id, ws);
    send(ws, { t: 'welcome', role: 'player', you: player.id, token: player.token });
    room.setOnline(player.id, true);
  }

  function joinHost(ws, token) {
    ws.hostToken = token;
    hosts.add(ws);
    send(ws, { t: 'welcome', role: 'host', token });
    send(ws, { t: 'invite', ...invite });
    broadcast();
  }

  function drop(id, reason) {
    const ws = sockets.get(id);
    if (!ws) return;
    sockets.delete(id);
    ws.playerId = null;
    send(ws, { t: 'bye', reason, forget: true });
    ws.close();
  }

  const hostActions = {
    accept: (m) => room.accept(m.id),
    acceptAll: () => room.acceptAll(),
    sala: (m) => room.ponSala(m.game, m.sala),
    reject: (m) => {
      const game = room.reject(m.id);
      if (game && sockets.has(m.id)) send(sockets.get(m.id), { t: 'rejected', game });
    },
    end: (m) => room.endGame(m.game),
    action: (m) => room.hostAction(m.game, m.action),
    points: (m) => room.addPoints(m.id, m.points),
    resetScores: () => room.resetScores(),
    kick: (m) => { room.remove(m.id); sobran(); drop(m.id, 'Marc te ha sacado de la sala.'); },
  };
  const sobran = () => fotos.conserva(room.fotosEnUso());
  const playerActions = {
    vestir: (id, m) => room.vestir(id, m.aspecto),
    renombrar: (id, m) => room.renombrar(id, m.name),
    foto: (id, m, ws) => {
      if (Date.now() - (ws.ultimaFoto ?? 0) < 800) return;
      ws.ultimaFoto = Date.now();
      const foto = fotos.guarda(m.datos);
      if (!foto) throw new RoomError('No he podido leer esa imagen. Prueba con otra.');
      room.ponFoto(id, foto);
      sobran();
    },
    request: (id, m) => room.request(id, m.game),
    cancel: (id) => room.cancelRequest(id),
    leaveGame: (id) => room.leaveGame(id),
    action: (id, m) => room.action(id, m.action),
    leave: (id) => { drop(id, null); room.remove(id); sobran(); },
  };

  function handle(ws, m) {
    if (m.t === 'ping') return send(ws, { t: 'pong', sent: m.sent, now: Date.now() });

    if (ws.playerId) {
      if (Object.hasOwn(playerActions, m.t)) playerActions[m.t](ws.playerId, m, ws);
      return;
    }
    if (ws.hostToken) {
      if (m.t === 'host' && Object.hasOwn(hostActions, m.do)) hostActions[m.do](m);
      if (m.t === 'leave') {
        room.removeHost(ws.hostToken);
        send(ws, { t: 'bye', reason: null, forget: true });
        ws.close();
      }
      return;
    }

    if (m.t === 'resume') {
      // Una página abierta desde antes de un cambio: que se recargue y siga donde estaba.
      // La de GitHub no lleva versión y se queda como está.
      if (ws.propia && m.v !== '' && m.v !== VERSION) { send(ws, { t: 'bye', reason: null, nueva: true }); return ws.close(); }
      if (room.isHostToken(m.token)) return joinHost(ws, m.token);
      const player = room.byToken(m.token);
      return player ? joinPlayer(ws, player) : send(ws, { t: 'expired' });
    }
    if (m.t === 'guest') return joinPlayer(ws, room.addGuest(m.name, m.aspecto));
    if (m.t === 'login') {
      if (limiter.blocked(ws.ip)) throw new RoomError('Demasiados intentos. Espera un minuto.');
      if (!checkAdmin(admin, m.user, m.password)) {
        limiter.fail(ws.ip);
        throw new RoomError('Usuario o contraseña incorrectos.');
      }
      limiter.reset(ws.ip);
      joinHost(ws, room.addHost());
    }
  }

  wss.on('connection', (ws, req) => {
    // Con el túnel todo llega desde localhost; Cloudflare indica la dirección real.
    ws.ip = req.headers['cf-connecting-ip'] ?? req.socket.remoteAddress;
    ws.propia = !/github\.io$/.test(req.headers.origin ?? '');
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
      hosts.delete(ws);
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
    setPublicHost(host) {
      const link = host ? `https://${host}` : null;
      if (link === invite.link) return;
      invite = { link, qr: link && qrSvg(link) };
      for (const ws of hosts) send(ws, { t: 'invite', ...invite });
    },
    close() { for (const ws of wss.clients) ws.terminate(); wss.close(); server.close(); },
  };
}

function qrSvg(text) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr.createSvgTag({ cellSize: 8, margin: 16, scalable: true });
}

function serveFoto(fotos, req, res) {
  const foto = fotos.lee(req.url.slice(6).replace(/\.jpg$/, ''));
  if (!foto) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=86400, immutable', 'Access-Control-Allow-Origin': '*' }).end(foto);
}

function serveStatic(req, res) {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = path.join(DOCS_DIR, pathname);
  if (!file.startsWith(DOCS_DIR + path.sep) || pathname.includes('\0')) { res.writeHead(404).end(); return; }
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404).end('No encontrado'); return; }
    if (file.endsWith('.html')) body = String(body).replace('name="version" content=""', `name="version" content="${VERSION}"`);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(body);
  });
}
