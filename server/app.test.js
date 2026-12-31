import assert from 'node:assert/strict';
import { randomBytes, scryptSync } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { WebSocket } from 'ws';
import { EMOJIS, OPCIONES } from '../docs/aspecto.js';
import { createApp } from './app.js';
import { createFotos } from './fotos.js';
import { games as deVerdad } from './games/index.js';
import { Room } from './room.js';

// Un juego mínimo, solo para estas pruebas: gana quien pulsa antes.
const timbre = {
  id: 'timbre', name: 'Timbre', description: '',
  create({ addPoints }) {
    let open = false; const presses = [];
    return {
      onAction(quien, { type }) {
        if (type === 'press' && quien.id && open) presses.push({ id: quien.id });
        if (quien.isAdmin && type === 'open') open = true;
        if (quien.isAdmin && type === 'correct') addPoints(presses[0].id, 1);
      },
      view: () => ({ open, presses }),
    };
  },
};
const games = new Map([...deVerdad, [timbre.id, timbre]]);

let app, room, port;
const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'fotos-'));
const open = [];

before(async () => {
  const salt = randomBytes(16).toString('hex');
  const admin = { user: 'Jefe', salt, hash: scryptSync('clave-de-prueba', salt, 32).toString('hex') };
  room = new Room({ games, onChange: () => app?.broadcast() });
  app = createApp({ room, admin, fotos: createFotos(carpeta) });
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  port = app.server.address().port;
});
after(() => { open.forEach((c) => c.ws.terminate()); app.close(); fs.rmSync(carpeta, { recursive: true, force: true }); });

async function client(origin = 'https://marcrochaacosta.github.io') {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, { origin });
  const c = { ws, log: [], waiting: [], send: (m) => ws.send(JSON.stringify(m)) };
  c.until = (fn) => new Promise((resolve, reject) => {
    const found = c.log.find(fn);
    if (found) return resolve(found);
    const timer = setTimeout(() => reject(new Error(`sin respuesta; último: ${JSON.stringify(c.log.at(-1))}`)), 2000);
    c.waiting.push({ fn, resolve: (m) => { clearTimeout(timer); resolve(m); } });
  });
  c.next = (fn) => { c.log.length = 0; return c.until(fn); };
  ws.on('message', (d) => {
    const m = JSON.parse(d);
    c.log.push(m);
    c.waiting = c.waiting.filter((w) => !(w.fn(m) && (w.resolve(m), true)));
  });
  open.push(c);
  await new Promise((resolve, reject) => { ws.on('open', resolve); ws.on('error', reject); });
  return c;
}
async function guest(name) {
  const c = await client();
  c.send({ t: 'guest', name });
  c.me = await c.until((m) => m.t === 'welcome');
  return c;
}
async function boss() {
  const c = await client();
  c.send({ t: 'login', user: 'jefe', password: 'clave-de-prueba' });
  c.me = await c.until((m) => m.t === 'welcome');
  return c;
}

test('rechaza webs desconocidas', async () => {
  await assert.rejects(client('https://otra-web.com'));
});

test('nombres: vacío y repetido', async () => {
  await guest('Lucía');
  for (const name of ['  ', 'lucia', null]) {
    const c = await client();
    c.send({ t: 'guest', name });
    assert.ok((await c.until((m) => m.t === 'error')).message);
  }
});

test('pedir permiso, aceptar y jugar en partidas distintas a la vez', async () => {
  const [a, b, c, host] = [await guest('Ana'), await guest('Bea'), await guest('Caro'), await boss()];
  assert.equal(host.me.role, 'host');
  a.send({ t: 'request', game: 'timbre' });
  b.send({ t: 'request', game: 'timbre' });
  c.send({ t: 'request', game: 'headbanz' });
  await host.until((m) => m.players?.filter((p) => p.request).length === 3);
  assert.equal(room.tables.size, 0, 'nadie entra sin permiso');

  host.send({ t: 'host', do: 'acceptAll' });
  await a.until((m) => m.game?.id === 'timbre');
  await c.until((m) => m.game?.id === 'headbanz');

  host.send({ t: 'host', do: 'action', game: 'timbre', action: { type: 'open' } });
  await b.until((m) => m.game?.state.open);
  b.send({ t: 'action', action: { type: 'press' } });
  await a.until((m) => m.game?.state.presses?.length === 1);
  a.send({ t: 'action', action: { type: 'press' } });
  const s = await b.until((m) => m.game?.state.presses?.length === 2);
  assert.deepEqual(s.game.state.presses.map((p) => p.id), [b.me.you, a.me.you]);
  host.send({ t: 'host', do: 'action', game: 'timbre', action: { type: 'correct' } });
  await a.until((m) => m.players?.find((p) => p.name === 'Bea')?.score === 1);

  host.send({ t: 'host', do: 'end', game: 'timbre' });
  await a.next((m) => m.t === 'state' && m.game === null);
  assert.equal(room.players.get(c.me.you).gameId, 'headbanz', 'la otra partida sigue');
});

test('rechazar avisa al jugador y no le deja entrar', async () => {
  const [c, host] = [await guest('Rita'), await boss()];
  c.send({ t: 'request', game: 'headbanz' });
  await host.until((m) => m.players?.some((p) => p.name === 'Rita' && p.request));
  host.send({ t: 'host', do: 'reject', id: c.me.you });
  assert.equal((await c.until((m) => m.t === 'rejected')).game, 'headbanz');
  assert.equal(room.players.get(c.me.you).gameId, null);
});

test('un invitado no puede aceptarse, puntuarse ni jugar sin permiso', async () => {
  const c = await guest('Curioso');
  c.send({ t: 'request', game: 'timbre' });
  c.send({ t: 'host', do: 'acceptAll' });
  c.send({ t: 'host', do: 'points', id: c.me.you, points: 99 });
  c.send({ t: 'action', action: { type: 'press' } });
  c.send({ t: 'ping', sent: 1 });
  await c.until((m) => m.t === 'pong');
  const me = room.players.get(c.me.you);
  assert.deepEqual([me.score, me.gameId], [0, null]);
});

test('al reconectar conserva puntos, y nadie ve los tokens', async () => {
  const [c, host] = [await guest('Dani'), await boss()];
  room.addPoints(c.me.you, 3);
  const isDani = (m) => m.players?.find((p) => p.name === 'Dani')?.score === 3;
  for (const s of [await c.until(isDani), await host.until(isDani)]) {
    assert.ok(!JSON.stringify(s).includes(c.me.token));
    assert.ok(!JSON.stringify(s).includes(host.me.token));
  }
  c.ws.terminate();
  const again = await client();
  again.send({ t: 'resume', token: c.me.token, v: '' });
  assert.equal((await again.until((m) => m.t === 'welcome')).you, c.me.you);
  assert.equal(room.players.get(c.me.you).score, 3);
});

test('el invitado expulsado sale y no puede volver con su sesión', async () => {
  const [c, host] = [await guest('Eva'), await boss()];
  host.send({ t: 'host', do: 'kick', id: c.me.you });
  await c.until((m) => m.t === 'bye');
  const again = await client();
  again.send({ t: 'resume', token: c.me.token, v: '' });
  await again.until((m) => m.t === 'expired');
});

test('cerrar la sesión de admin invalida su token; la pantalla recibe enlace y QR', async () => {
  const host = await boss();
  app.setPublicHost('algo.trycloudflare.com');
  const inv = await host.until((m) => m.t === 'invite' && m.link);
  assert.equal(inv.link, 'https://algo.trycloudflare.com');
  assert.match(inv.qr, /^<svg/);
  host.send({ t: 'leave' });
  await host.until((m) => m.t === 'bye');
  const again = await client();
  again.send({ t: 'resume', token: host.me.token, v: '' });
  await again.until((m) => m.t === 'expired');
});

test('tras reiniciar el servidor, cada uno sigue en su partida', () => {
  const r1 = new Room({ games });
  const p = r1.addGuest('Nil');
  r1.request(p.id, 'headbanz');
  r1.accept(p.id);
  const token = r1.addHost();
  const r2 = new Room({ games, saved: JSON.parse(JSON.stringify(r1)) });
  assert.ok(r2.isHostToken(token));
  r2.setOnline(p.id, true);
  assert.equal(r2.viewForPlayer(p.id).game.state.cards.length, 1);
});

test('bloquea tras cinco contraseñas incorrectas', async () => {
  const c = await client();
  for (let i = 0; i < 5; i++) c.send({ t: 'login', user: 'Jefe', password: `mal${i}` });
  c.send({ t: 'login', user: 'Jefe', password: 'clave-de-prueba' });
  await c.until((m) => m.t === 'error' && m.message.startsWith('Demasiados'));
});

test('en cada juego caben 10; quien lleva rato fuera cede su plaza', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const sala = new Room({ games });
  const gente = Array.from({ length: 12 }, (_, i) => {
    const p = sala.addGuest(`J${i}`);
    sala.setOnline(p.id, true);
    return p;
  });
  assert.equal(new Set(gente.slice(0, 10).map((p) => p.color)).size, 10);
  for (const p of gente) sala.request(p.id, 'bingo');
  sala.acceptAll();
  assert.equal(gente.filter((p) => p.gameId === 'bingo').length, 10);
  assert.equal(sala.viewForHost().games.find((g) => g.id === 'bingo').full, true);
  assert.throws(() => sala.accept(gente[10].id), /10/);
  // Un móvil bloqueado un momento no pierde su sitio; uno que se fue hace rato, sí.
  sala.setOnline(gente[3].id, false);
  assert.throws(() => sala.accept(gente[10].id));
  t.mock.timers.tick(61_000);
  sala.accept(gente[10].id);
  assert.equal(gente[10].gameId, 'bingo');
  assert.equal(gente[3].gameId, null);
});

const traje = async (c, fn) => (await c.until((m) => m.t === 'aspectos' && m.de[c.me.you] && fn(m.de[c.me.you]))).de[c.me.you];

test('el vestidor: se guarda lo válido, se ignora lo demás y lo ven todos', async () => {
  const [c, otro] = [await guest('Modas'), await guest('Mirón')];
  await traje(c, (l) => l.cuerpo === 'peon');
  c.send({ t: 'vestir', aspecto: { color: '#FF0000', gorro: 'corona', gafas: '<script>', cuerpo: 'constructor', simbolo: '💣', grito: '  ¡A   tope!  ', foto: 'x', puntos: 9 } });
  const l = await traje(c, (x) => x.gorro === 'corona' && x.grito === '¡A tope!'); // la corona puede tocar de salida
  assert.equal(l.grito, '¡A tope!');
  assert.deepEqual([l.gafas, l.cuerpo, l.foto, l.puntos], ['nada', 'peon', null, undefined]);
  assert.ok(EMOJIS.includes(l.simbolo));
  assert.equal(room.players.get(c.me.you).color, l.color);
  await otro.until((m) => m.t === 'aspectos' && m.de[c.me.you]?.gorro === 'corona');
  const s = await otro.until((m) => m.t === 'state');
  assert.equal(s.players[0].aspecto, undefined, 'no se repite en cada estado');
});

test('el vestidor: dos personas no llevan el mismo símbolo y los colores se leen', async () => {
  const [a, b] = [await guest('Uno'), await guest('Dos')];
  const de = (c) => room.players.get(c.me.you).aspecto;
  assert.notEqual(de(a).simbolo, de(b).simbolo);
  b.send({ t: 'vestir', aspecto: { simbolo: de(a).simbolo, color: '#000000', baile: 'giro' } });
  assert.match((await b.until((m) => m.t === 'error')).message, /ya lo lleva Uno/);
  assert.notEqual(de(b).simbolo, de(a).simbolo);
  assert.equal(de(b).baile, 'giro', 'lo demás sí se pone');
  assert.ok(parseInt(de(b).color.slice(1, 3), 16) > 90, 'el negro se aclara');
  for (const simbolo of ['feliz', 'inicial']) {
    for (const c of [a, b]) c.send({ t: 'vestir', aspecto: { simbolo } });
    for (const c of [a, b]) await traje(c, (l) => l.simbolo === simbolo);
  }
});

test('el vestidor: foto propia, y solo si es un JPEG pequeño', async () => {
  const c = await guest('Selfi');
  c.send({ t: 'vestir', aspecto: { simbolo: 'foto' } });
  c.send({ t: 'foto', datos: Buffer.from('<svg onload=alert(1)>'.repeat(9)).toString('base64') });
  await c.until((m) => m.t === 'error');
  assert.notEqual(room.players.get(c.me.you).aspecto.simbolo, 'foto');
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), randomBytes(900), Buffer.from([0xff, 0xd9])]);
  room.players.get(c.me.you).aspecto.simbolo = 'feliz';
  await new Promise((r) => setTimeout(r, 850));
  c.send({ t: 'foto', datos: jpg.toString('base64') });
  const { foto } = await traje(c, (l) => l.simbolo === 'foto');
  const r = await fetch(`http://127.0.0.1:${port}/foto/${foto}.jpg`);
  assert.equal(r.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(Buffer.from(await r.arrayBuffer()), jpg);
  for (const mala of ['../admin.json', '..%2f..%2fadmin.json', 'a'.repeat(24)]) assert.equal((await fetch(`http://127.0.0.1:${port}/foto/${mala}`)).status, 404);
  c.send({ t: 'leave' });
  await c.until((m) => m.t === 'bye');
  await new Promise((r2) => setTimeout(r2, 50));
  assert.equal(fs.readdirSync(carpeta).length, 0, 'al irse se borra');
});

test('cambiar de nombre, y volver con el traje de la otra vez', async () => {
  const [a] = [await guest('Pepa'), await guest('Pepe')];
  a.send({ t: 'renombrar', name: 'pepe' });
  await a.until((m) => m.t === 'error');
  a.send({ t: 'renombrar', name: 'Pepita' });
  await a.until((m) => m.players?.some((p) => p.id === a.me.you && p.name === 'Pepita'));
  const c = await client();
  c.send({ t: 'guest', name: 'Vuelve', aspecto: { gorro: 'barretina', color: '#ff7d9c', simbolo: 'chulo' } });
  c.me = await c.until((m) => m.t === 'welcome');
  const l = await traje(c, () => true);
  assert.deepEqual([l.gorro, l.color, l.simbolo], ['barretina', '#ff7d9c', 'chulo']);
  assert.ok(Object.entries(OPCIONES).every(([k, v]) => Object.hasOwn(v, l[k])));
});

test('antes de jugar: se espera, se pone el vídeo y se juega; al acabar, vuelta a empezar', () => {
  const sala = new Room({ games });
  const p = sala.addGuest('Vera');
  sala.setOnline(p.id, true);
  sala.request(p.id, 'headbanz');
  sala.accept(p.id);
  const movil = () => sala.viewForPlayer(p.id).game.sala;
  assert.equal(movil(), 'espera');
  sala.ponSala('headbanz', 'video');
  assert.equal(movil(), 'video');
  assert.equal(sala.viewForHost().salas.headbanz, 'video');
  sala.ponSala('headbanz', 'otra-cosa'); // se ignora
  sala.ponSala('no-existe', 'juego');
  assert.equal(movil(), 'video');
  sala.ponSala('headbanz', 'juego');
  assert.equal(movil(), 'juego');
  sala.endGame('headbanz');
  assert.equal(sala.viewForHost().salas.headbanz, undefined);
  sala.request(p.id, 'headbanz');
  sala.accept(p.id);
  assert.equal(movil(), 'espera');
});
