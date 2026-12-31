import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Room } from '../room.js';
import bingo, { CELLS, POOL, SPIN_MS } from './bingo.js';
import { bolas, retos } from './bingo-bolas.js';

function setup(t, ...names) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  const room = new Room({ games: new Map([[bingo.id, bingo]]) });
  const guests = names.map((n) => {
    const p = room.addGuest(n);
    room.setOnline(p.id, true);
    room.request(p.id, 'bingo');
    room.accept(p.id);
    return p;
  });
  const view = (p) => room.viewForPlayer(p.id).game.state;
  const screen = () => room.viewForHost().tables.bingo;
  const act = (p, action) => room.action(p.id, action);
  const host = (action) => room.hostAction('bingo', action);
  const draw = () => { host({ type: 'draw' }); t.mock.timers.tick(SPIN_MS); };
  const markAll = (p) => { for (let i = 0; i < CELLS; i++) act(p, { type: 'mark', cell: i }); };
  const score = (p) => room.players.get(p.id).score;
  return { room, guests, view, screen, act, host, draw, markAll, score };
}

test('las bolas no se repiten y caben en la casilla', () => {
  assert.equal(new Set(bolas.map((b) => b.text.toLowerCase())).size, bolas.length);
  for (const b of bolas) assert.ok(b.emoji && b.joke && b.text.length <= 25, b.text);
  assert.ok(bolas.length >= POOL * 2);
});

test('los retos no se repiten y todos llevan trago', () => {
  assert.ok(retos.length >= 16);
  assert.equal(new Set(retos).size, retos.length);
  for (const r of retos) assert.ok(/trago|bebe/.test(r) && r.length <= 100, r);
});

test('cada jugador tiene su cartón, sin casillas repetidas', (t) => {
  const { guests: [a, b], view } = setup(t, 'Ana', 'Bea');
  const cells = (p) => view(p).card.cells.map((c) => c.text);
  assert.equal(new Set(cells(a)).size, CELLS);
  assert.notDeepEqual(cells(a), cells(b));
});

test('la bola no se conoce hasta que el bombo se para', (t) => {
  const { guests: [a], view, host, screen } = setup(t, 'Ana');
  host({ type: 'draw' });
  assert.equal(view(a).spinning, true);
  assert.equal(view(a).drawn.length, 0);
  host({ type: 'draw' }); // pulsar dos veces no saca dos
  t.mock.timers.tick(SPIN_MS);
  assert.equal(screen().drawn.length, 1);
  assert.equal(screen().news.kind, 'ball');
});

test('no se puede marcar lo que no ha salido, y cantar en falso no puntúa', (t) => {
  const { guests: [a], view, act, draw, markAll, score, screen } = setup(t, 'Ana');
  markAll(a);
  assert.equal(view(a).card.marks.length, 0);
  draw();
  act(a, { type: 'claim', kind: 'bingo' });
  assert.equal(screen().news.kind, 'false');
  assert.equal(score(a), 0);
  assert.equal(screen().phase, 'playing');
});

test('una partida entera: línea, bingo, puntos y partida nueva', (t) => {
  const { guests: [a, b], view, act, host, draw, markAll, score, screen } = setup(t, 'Ana', 'Bea');
  for (let i = 0; i < 200 && screen().left; i++) draw(); // incluye bolas locas
  assert.equal(screen().drawn.length, POOL);
  assert.equal(new Set(screen().drawn.map((d) => d.text)).size, POOL);
  assert.equal(screen().missing[a.id], CELLS, 'la pantalla no chiva lo que no han marcado');
  markAll(a);
  markAll(b);
  assert.equal(screen().missing[a.id], 0);
  assert.equal(view(a).card.marks.length, CELLS);
  act(a, { type: 'claim', kind: 'line' });
  act(b, { type: 'claim', kind: 'line' }); // ya está cantada
  act(b, { type: 'claim', kind: 'bingo' });
  act(a, { type: 'claim', kind: 'bingo' });
  assert.deepEqual([score(a), score(b)], [2, 5]);
  assert.equal(screen().phase, 'ended');
  const before = screen().drawn.map((d) => d.text);
  host({ type: 'newGame' });
  assert.equal(screen().phase, 'waiting');
  const now = new Set(view(a).card.cells.map((c) => c.text));
  assert.ok(before.every((x) => !now.has(x)), 'la segunda partida trae bolas nuevas');
});

test('en automático saca bolas solo y se puede parar', (t) => {
  const { host, screen } = setup(t, 'Ana');
  host({ type: 'auto', on: true });
  for (let i = 0; i < 60; i++) t.mock.timers.tick(1000);
  const n = screen().drawn.length;
  assert.ok(n >= 3, `han salido ${n}`);
  host({ type: 'auto', on: false });
  t.mock.timers.tick(SPIN_MS);
  const stopped = screen().drawn.length;
  for (let i = 0; i < 60; i++) t.mock.timers.tick(1000);
  assert.equal(screen().drawn.length, stopped);
});

test('un jugador no puede sacar bolas ni empezar otra partida', (t) => {
  const { guests: [a], act, screen } = setup(t, 'Ana');
  act(a, { type: 'draw' });
  act(a, { type: 'auto', on: true });
  t.mock.timers.tick(SPIN_MS);
  assert.equal(screen().phase, 'waiting');
});

test('cantar línea con el bombo girando lo para, y la bola no sale', (t) => {
  const { guests: [a], view, act, host, draw, markAll } = setup(t, 'Ana');
  const row = () => [0, 1, 2, 3].some((r) => [0, 1, 2].every((k) => view(a).card.marks.includes(r * 3 + k)));
  while (!row()) { draw(); markAll(a); }
  const before = view(a).drawn.length;
  host({ type: 'draw' });
  act(a, { type: 'claim', kind: 'line' });
  assert.equal(view(a).spinning, false);
  assert.equal(view(a).news.kind, 'line');
  t.mock.timers.tick(SPIN_MS * 2);
  assert.equal(view(a).drawn.length, before);
  assert.equal(view(a).news.kind, 'line');
});
