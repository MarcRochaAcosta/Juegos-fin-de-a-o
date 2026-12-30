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

test('el personaje solo llega a su dueño, y cuando se lo pone en la frente', () => {
  const { guests: [a, b], act, card, screen } = setup('Ana', 'Bea');
  assert.equal(card(a, a).name, undefined);
  act(a, { type: 'up', up: true });
  assert.ok(card(a, a).name);
  assert.equal(card(b, a).name, undefined);
  assert.equal(screen().cards[0].name, undefined);
  assert.equal(screen().cards[0].up, true);
  act(a, { type: 'up', up: false });
  assert.equal(card(a, a).name, undefined);
  act(a, { type: 'guessed' });
  assert.ok(card(b, a).name && screen().cards[0].name);
});

test('no se repite ninguno, ni entre rondas ni al agotar la lista', () => {
  const seen = new Set();
  const all = [['A', ''], ['B', ''], ['C', '']];
  assert.equal(new Set([1, 2, 3].map(() => draw([], seen, all).name)).size, 3);
  assert.equal(draw(['A', 'B'], seen, all).name, 'C');

  const { guests: [a], act, host, card } = setup('Ana', 'Bea', 'Caro');
  const names = [];
  for (let i = 0; i < 8; i++) { act(a, { type: 'up', up: true }); names.push(card(a, a).name); host({ type: 'newRound' }); }
  assert.equal(new Set(names).size, names.length);
});

test('puntos 3, 2, 1, 1 según el orden de acierto', () => {
  const { room, guests, act, screen } = setup('Ana', 'Bea', 'Caro', 'Dani');
  for (const p of guests) act(p, { type: 'guessed' });
  assert.deepEqual(guests.map((p) => room.players.get(p.id).score), [3, 2, 1, 1]);
  assert.equal(screen().finished, true);
});

test('nadie puntúa dos veces ni marca el acierto de otro; el PC sí puede', () => {
  const { room, guests: [a, b, c], act, host } = setup('Ana', 'Bea', 'Caro');
  const scores = () => [a, b, c].map((p) => room.players.get(p.id).score);
  act(a, { type: 'guessed', id: b.id }); // cuenta como suyo, no de Bea
  act(a, { type: 'guessed' });
  assert.deepEqual(scores(), [3, 0, 0]);
  host({ type: 'guessed', id: b.id });
  host({ type: 'guessed', id: b.id });
  assert.deepEqual(scores(), [3, 2, 0]);
  act(c, { type: 'pass' });
  act(c, { type: 'guessed' });
  assert.deepEqual(scores(), [3, 2, 0]);
});

test('quien llega tarde recibe personaje y un desconectado no bloquea la ronda', () => {
  const { room, guests: [a], act, card, state, enter } = setup('Ana');
  const late = enter('Tarde');
  assert.equal(card(a, late).status, 'playing');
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
