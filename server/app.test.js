import assert from 'node:assert/strict';
import { randomBytes, scryptSync } from 'node:crypto';
import { after, before, test } from 'node:test';
import { WebSocket } from 'ws';
import { createApp } from './app.js';
import { games } from './games/index.js';
import { Room } from './room.js';

let app, room, port;
const open = [];

before(async () => {
  const salt = randomBytes(16).toString('hex');
  const admin = { user: 'Jefe', salt, hash: scryptSync('clave-de-prueba', salt, 32).toString('hex') };
  room = new Room({ games, onChange: () => app?.broadcast() });
  app = createApp({ room, admin });
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  port = app.server.address().port;
});
after(() => { open.forEach((c) => c.ws.terminate()); app.close(); });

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
  a.send({ t: 'request', game: 'pulsador' });
  b.send({ t: 'request', game: 'pulsador' });
  c.send({ t: 'request', game: 'headbanz' });
  await host.until((m) => m.players?.filter((p) => p.request).length === 3);
  assert.equal(room.tables.size, 0, 'nadie entra sin permiso');

  host.send({ t: 'host', do: 'acceptAll' });
  await a.until((m) => m.game?.id === 'pulsador');
  await c.until((m) => m.game?.id === 'headbanz');

  host.send({ t: 'host', do: 'action', game: 'pulsador', action: { type: 'open' } });
  await b.until((m) => m.game?.state.open);
  b.send({ t: 'action', action: { type: 'press' } });
  await a.until((m) => m.game?.state.presses?.length === 1);
  a.send({ t: 'action', action: { type: 'press' } });
  const s = await b.until((m) => m.game?.state.presses?.length === 2);
  assert.deepEqual(s.game.state.presses.map((p) => p.id), [b.me.you, a.me.you]);
  host.send({ t: 'host', do: 'action', game: 'pulsador', action: { type: 'correct' } });
  await a.until((m) => m.players?.find((p) => p.name === 'Bea')?.score === 1);

  host.send({ t: 'host', do: 'end', game: 'pulsador' });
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
  c.send({ t: 'request', game: 'pulsador' });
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
  again.send({ t: 'resume', token: c.me.token });
  assert.equal((await again.until((m) => m.t === 'welcome')).you, c.me.you);
  assert.equal(room.players.get(c.me.you).score, 3);
});

test('el invitado expulsado sale y no puede volver con su sesión', async () => {
  const [c, host] = [await guest('Eva'), await boss()];
  host.send({ t: 'host', do: 'kick', id: c.me.you });
  await c.until((m) => m.t === 'bye');
  const again = await client();
  again.send({ t: 'resume', token: c.me.token });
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
  again.send({ t: 'resume', token: host.me.token });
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
