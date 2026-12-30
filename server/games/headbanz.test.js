import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Room } from '../room.js';
import headbanz, { draw } from './headbanz.js';
import personajes from './headbanz-personajes.js';

function setup(...names) {
  const room = new Room({ games: new Map([[headbanz.id, headbanz]]) });
  const enter = (name) => {
    const p = room.addGuest(name);
    room.setOnline(p.id, true);
    room.request(p.id, 'headbanz');
    room.accept(p.id);
    return p;
  };
  const guests = names.map(enter);
  const state = (p) => room.viewForPlayer(p.id).game.state;
  const card = (viewer, owner) => state(viewer).cards.find((c) => c.id === owner.id);
  const act = (p, action) => room.action(p.id, action);
  const host = (action) => room.hostAction('headbanz', action);
  const screen = () => room.viewForHost().tables.headbanz;
  return { room, guests, state, card, act, host, enter, screen };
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

test('la pantalla del PC no enseña personajes hasta que se aciertan', () => {
  const { guests: [a, b], act, screen } = setup('Ana', 'Bea');
  assert.ok(screen().cards.every((c) => !c.name));
  act(a, { type: 'claim' });
  act(b, { type: 'judge', id: a.id, ok: true });
  assert.deepEqual(screen().cards.map((c) => Boolean(c.name)), [true, false]);
});

test('no se repite ninguno, ni entre rondas ni al agotar la lista', () => {
  const seen = new Set();
  const all = [['A', ''], ['B', ''], ['C', '']];
  assert.equal(new Set([1, 2, 3].map(() => draw([], seen, all).name)).size, 3);
  assert.equal(draw(['A', 'B'], seen, all).name, 'C');

  const { guests: [a, b], host, card } = setup('Ana', 'Bea', 'Caro');
  const names = [];
  for (let i = 0; i < 8; i++) { names.push(card(b, a).name); host({ type: 'newRound' }); }
  assert.equal(new Set(names).size, names.length);
});

test('puntos 3, 2, 1, 1 según el orden de acierto', () => {
  const { room, guests, act, screen } = setup('Ana', 'Bea', 'Caro', 'Dani');
  guests.forEach((p, i) => {
    act(p, { type: 'claim' });
    act(guests[(i + 1) % 4], { type: 'judge', id: p.id, ok: true });
  });
  assert.deepEqual(guests.map((p) => room.players.get(p.id).score), [3, 2, 1, 1]);
  assert.equal(screen().finished, true);
});

test('nadie se valida a sí mismo ni puntúa dos veces', () => {
  const { room, guests: [a, b, c], act, card } = setup('Ana', 'Bea', 'Caro');
  act(b, { type: 'judge', id: a.id, ok: true }); // sin haber pulsado «Lo tengo»
  act(a, { type: 'claim' });
  act(a, { type: 'judge', id: a.id, ok: true });
  assert.equal(room.players.get(a.id).score, 0);
  act(b, { type: 'judge', id: a.id, ok: false });
  assert.equal(card(a, a).misses, 1);
  assert.equal(card(a, a).name, undefined);
  act(a, { type: 'claim' });
  act(b, { type: 'judge', id: a.id, ok: true });
  act(c, { type: 'judge', id: a.id, ok: true });
  assert.equal(room.players.get(a.id).score, 3);
  assert.ok(card(a, a).name);
});

test('quien llega tarde recibe personaje y un desconectado no bloquea la ronda', () => {
  const { room, guests: [a], act, card, state, enter } = setup('Ana');
  const late = enter('Tarde');
  assert.ok(card(a, late).name);
  act(a, { type: 'pass' });
  assert.equal(state(a).finished, false);
  room.setOnline(late.id, false);
  assert.equal(state(a).finished, true);
});

test('al salir el último se cierra la partida', () => {
  const { room, guests: [a] } = setup('Ana');
  room.leaveGame(a.id);
  assert.equal(room.tables.size, 0);
});

test('un invitado no puede cambiar de ronda', () => {
  const { guests: [a], act, state } = setup('Ana');
  act(a, { type: 'newRound' });
  assert.equal(state(a).round, 1);
});
