import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Room } from '../room.js';
import headbanz, { draw } from './headbanz.js';
import personajes from './headbanz-personajes.js';

function setup(...names) {
  const room = new Room({ games: new Map([[headbanz.id, headbanz]]), adminName: 'Jefe' });
  const admin = room.addAdmin();
  const guests = names.map((n) => room.addGuest(n));
  for (const p of [admin, ...guests]) room.setOnline(p.id, true);
  room.startGame('headbanz');
  const state = (p) => room.viewFor(p.id).game.state;
  const card = (viewer, owner) => state(viewer).cards.find((c) => c.id === owner.id);
  const act = (p, action) => room.action(p.id, action);
  return { room, admin, guests, state, card, act };
}

test('la lista de personajes no tiene repetidos', () => {
  const names = personajes.map(([n]) => n.toLowerCase());
  assert.equal(new Set(names).size, names.length);
  assert.ok(personajes.every(([n, who]) => n && who));
});

test('cada uno ve los demás personajes pero nunca el suyo', () => {
  const { guests: [a, b], card, state } = setup('Ana', 'Bea');
  const secret = card(b, a).name;
  assert.ok(secret);
  assert.equal(card(a, a).name, undefined);
  assert.ok(!JSON.stringify(state(a)).includes(secret));
});

test('no se repite ninguno, ni entre rondas ni al agotar la lista', () => {
  const seen = new Set();
  const all = [['A', ''], ['B', ''], ['C', '']];
  assert.equal(new Set([1, 2, 3].map(() => draw([], seen, all).name)).size, 3);
  assert.equal(draw(['A', 'B'], seen, all).name, 'C');

  const { admin, guests: [a], act, card } = setup('Ana', 'Bea', 'Caro');
  const names = [];
  for (let i = 0; i < 8; i++) { names.push(card(admin, a).name); act(admin, { type: 'newRound' }); }
  assert.equal(new Set(names).size, names.length);
});

test('puntos 3, 2, 1, 1 según el orden de acierto', () => {
  const { room, admin, guests, act, state } = setup('Ana', 'Bea', 'Caro');
  for (const p of [...guests, admin]) {
    act(p, { type: 'claim' });
    act(p === admin ? guests[0] : admin, { type: 'judge', id: p.id, ok: true });
  }
  assert.deepEqual([...guests, admin].map((p) => room.players.get(p.id).score), [3, 2, 1, 1]);
  assert.equal(state(admin).finished, true);
});

test('nadie se valida a sí mismo ni puntúa dos veces', () => {
  const { room, admin, guests: [a, b], act, card } = setup('Ana', 'Bea');
  act(b, { type: 'judge', id: a.id, ok: true }); // sin haber pulsado «Lo tengo»
  act(a, { type: 'claim' });
  act(a, { type: 'judge', id: a.id, ok: true });
  assert.equal(room.players.get(a.id).score, 0);
  act(b, { type: 'judge', id: a.id, ok: false });
  assert.equal(card(a, a).misses, 1);
  assert.equal(card(a, a).name, undefined);
  act(a, { type: 'claim' });
  act(b, { type: 'judge', id: a.id, ok: true });
  act(admin, { type: 'judge', id: a.id, ok: true });
  assert.equal(room.players.get(a.id).score, 3);
  assert.ok(card(a, a).name);
});

test('quien llega tarde recibe personaje y un desconectado no bloquea la ronda', () => {
  const { room, admin, guests: [a], act, card, state } = setup('Ana');
  const late = room.addGuest('Tarde');
  room.setOnline(late.id, true);
  assert.ok(card(admin, late).name);
  act(admin, { type: 'pass' });
  act(a, { type: 'pass' });
  assert.equal(state(admin).finished, false);
  room.setOnline(late.id, false);
  assert.equal(state(admin).finished, true);
});

test('un invitado no puede cambiar de ronda', () => {
  const { guests: [a], act, state } = setup('Ana');
  act(a, { type: 'newRound' });
  assert.equal(state(a).round, 1);
});
