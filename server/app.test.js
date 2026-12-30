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
  room = new Room({ games, adminName: 'Jefe', onChange: () => app?.broadcast() });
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

test('nombres: vacío, repetido y reservado', async () => {
  await guest('Lucía');
  for (const name of ['  ', 'lucia', 'JEFE', null]) {
    const c = await client();
    c.send({ t: 'guest', name });
    assert.ok((await c.until((m) => m.t === 'error')).message);
  }
});

test('partida completa sincronizada entre admin y dos invitados', async () => {
  const [a, b, admin] = [await guest('Ana'), await guest('Bea'), await boss()];
  assert.equal(admin.me.isAdmin, true);
  admin.send({ t: 'admin', do: 'start', game: 'pulsador' });
  await Promise.all([a, b].map((c) => c.until((m) => m.game?.id === 'pulsador')));
  admin.send({ t: 'action', action: { type: 'open' } });
  await a.until((m) => m.game?.state.open);
  b.send({ t: 'action', action: { type: 'press' } });
  await a.until((m) => m.game?.state.presses.length === 1);
  a.send({ t: 'action', action: { type: 'press' } });
  const s = await b.until((m) => m.game?.state.presses.length === 2);
  assert.deepEqual(s.game.state.presses.map((p) => p.id), [b.me.you, a.me.you]);
  admin.send({ t: 'action', action: { type: 'correct' } });
  await a.until((m) => m.players?.find((p) => p.name === 'Bea')?.score === 1);
  admin.send({ t: 'admin', do: 'end' });
  await a.next((m) => m.t === 'state' && m.game === null);
});

test('un invitado no puede usar las acciones de admin', async () => {
  const c = await guest('Curioso');
  c.send({ t: 'admin', do: 'points', id: c.me.you, points: 99 });
  c.send({ t: 'admin', do: 'start', game: 'pulsador' });
  c.send({ t: 'ping', sent: 1 });
  await c.until((m) => m.t === 'pong');
  assert.equal(room.players.get(c.me.you).score, 0);
  assert.equal(room.game, null);
});

test('al reconectar conserva puntos, y nadie ve los tokens', async () => {
  const c = await guest('Dani');
  room.addPoints(c.me.you, 3);
  const s = await c.until((m) => m.players?.find((p) => p.name === 'Dani')?.score === 3);
  assert.ok(!JSON.stringify(s).includes(c.me.token));
  c.ws.terminate();
  const again = await client();
  again.send({ t: 'resume', token: c.me.token });
  assert.equal((await again.until((m) => m.t === 'welcome')).you, c.me.you);
  assert.equal(room.players.get(c.me.you).score, 3);
});

test('el invitado expulsado sale y no puede volver con su sesión', async () => {
  const [c, admin] = [await guest('Eva'), await boss()];
  admin.send({ t: 'admin', do: 'kick', id: c.me.you });
  await c.until((m) => m.t === 'bye');
  const again = await client();
  again.send({ t: 'resume', token: c.me.token });
  await again.until((m) => m.t === 'expired');
});

test('bloquea tras cinco contraseñas incorrectas', async () => {
  const c = await client();
  for (let i = 0; i < 5; i++) c.send({ t: 'login', user: 'Jefe', password: `mal${i}` });
  c.send({ t: 'login', user: 'Jefe', password: 'clave-de-prueba' });
  await c.until((m) => m.t === 'error' && m.message.startsWith('Demasiados'));
});
