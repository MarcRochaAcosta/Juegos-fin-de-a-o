import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Room } from '../room.js';
import bingo, { CELLS, HIELO_MS, SPIN_MS, cuantas } from './bingo.js';
import { bolas, especiales, retos } from './bingo-bolas.js';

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
  assert.equal(cuantas(10), bolas.length, 'con diez van todas al bombo');
});

test('cada bola tiene su efecto, y cada especial también', async () => {
  delete globalThis.BroadcastChannel; globalThis.window ??= globalThis; globalThis.addEventListener ??= () => {}; globalThis.localStorage ??= { getItem: () => null, setItem() {} };
  const { EFECTOS, suenaA } = await import('../../docs/sonido-bolas.js');
  for (const b of bolas) assert.ok(EFECTOS.includes(suenaA(b.emoji)), `${b.emoji} ${b.text}`);
  for (const k of Object.keys(especiales)) assert.ok(EFECTOS.includes(k), k);
});

test('los cartones no comparten ninguna casilla al repartir, ni con diez personas', (t) => {
  for (const n of [5, 10]) {
    const { guests, view } = setup(t, ...Array.from({ length: n }, (_, i) => `J${i}`));
    const c = guests.map((p) => new Set(view(p).card.cells.map((x) => x.text)));
    let peor = 0;
    c.forEach((x, i) => c.slice(i + 1).forEach((y) => { peor = Math.max(peor, [...x].filter((k) => y.has(k)).length); }));
    assert.equal(peor, 0, `${n} personas: ${peor} iguales`);
    t.mock.timers.reset();
  }
});

test('las bolas especiales salen todas y hacen lo que dicen', (t) => {
  const s = setup(t, 'Ana', 'Bea', 'Pol');
  const { guests, view, host, screen, act } = s;
  const vistas = {}; let previo = null;
  for (let k = 0; k < 4000 && Object.keys(vistas).length < Object.keys(especiales).length; k++) {
    if (!screen().left || screen().phase === 'ended') host({ type: 'newGame' });
    const antes = guests.map((p) => view(p).card);
    s.draw();
    const { news, drawn } = screen();
    const ahora = guests.map((p) => view(p).card);
    for (const c of ahora) { assert.equal(c.cells.length, CELLS); assert.equal(new Set(c.cells.map((x) => x.text)).size, CELLS); }
    if (news.kind === 'crazy' && news.n !== previo) {
      previo = news.n; vistas[news.cual] = (vistas[news.cual] ?? 0) + 1;
      assert.ok(news.joke && !/undefined|null/.test(news.joke), news.joke);
      const dif = ahora.map((c, i) => c.marks.length - antes[i].marks.length);
      if (news.cual === 'fregona') assert.ok(dif.every((d) => d <= 0 && d >= -2) && dif.some((d) => d < 0));
      if (news.cual === 'robin') assert.deepEqual([...dif].sort((a, b) => a - b), [-1, 0, 1]);
      if (news.cual === 'aguinaldo') assert.equal(dif.reduce((a, b) => a + b), 1);
      if (news.cual === 'inspeccion') assert.equal(Math.min(...dif), -1);
      if (news.cual === 'comodin') {
        const i = ahora.findIndex((c) => !c.helado && c.cells.some((x, q) => !c.marks.includes(q) && !drawn.some((d) => d.text === x.text)));
        const cell = ahora[i].cells.findIndex((x, q) => !ahora[i].marks.includes(q) && !drawn.some((d) => d.text === x.text));
        act(guests[i], { type: 'mark', cell });
        assert.ok(view(guests[i]).card.marks.includes(cell)); assert.equal(view(guests[i]).card.comodin, ahora[i].comodin - 1);
      }
      if (news.cual === 'hielo') {
        const i = ahora.findIndex((c, q) => c.helado && !antes[q].helado);
        if (i >= 0) { s.markAll(guests[i]); assert.equal(view(guests[i]).card.marks.length, ahora[i].marks.length); t.mock.timers.tick(HIELO_MS); assert.equal(view(guests[i]).card.helado, false); }
      }
    }
    guests.forEach((p, i) => { if (k % (i + 1) === 0 && view(p).card.marks.length < 9) view(p).card.cells.forEach((x, q) => { if (screen().drawn.some((d) => d.text === x.text)) act(p, { type: 'mark', cell: q }); }); });
  }
  assert.deepEqual(Object.keys(vistas).sort(), Object.keys(especiales).sort());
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
  for (let i = 0; i < 900 && screen().left; i++) draw(); // incluye bolas especiales
  assert.equal(screen().drawn.length, cuantas(2));
  assert.equal(new Set(screen().drawn.map((d) => d.text)).size, cuantas(2));
  assert.ok(screen().missing[a.id] > 0, 'la pantalla no chiva lo que no han marcado');
  t.mock.timers.tick(HIELO_MS);
  markAll(a);
  markAll(b);
  assert.equal(screen().missing[a.id], 0);
  assert.equal(view(a).card.marks.length, CELLS);
  act(a, { type: 'claim', kind: 'line' });
  act(b, { type: 'claim', kind: 'line' }); // ya está cantada
  act(b, { type: 'claim', kind: 'bingo' });
  act(a, { type: 'claim', kind: 'bingo' });
  assert.deepEqual([score(a), score(b)], [3, 8]);
  assert.equal(screen().phase, 'ended');
  const before = view(a).card.key;
  host({ type: 'newGame' });
  assert.equal(screen().phase, 'waiting');
  assert.equal(screen().left, cuantas(2), 'el bombo vuelve a estar lleno');
  assert.equal(screen().drawn.length, 0);
  assert.notEqual(view(a).card.key, before);
  assert.equal(view(a).card.marks.length, 0);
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
  const row = () => [0, 1, 2].some((r) => [0, 1, 2, 3, 4].every((k) => view(a).card.marks.includes(r * 5 + k)));
  while (!row()) {
    draw(); markAll(a);
    // Con menos de cinco seguidas no hay línea: se canta en falso.
    if (!row() && view(a).card.marks.length > 6) { act(a, { type: 'claim', kind: 'line' }); assert.equal(view(a).line, null); t.mock.timers.tick(6000); }
  }
  const before = view(a).drawn.length;
  host({ type: 'draw' });
  act(a, { type: 'claim', kind: 'line' });
  assert.equal(view(a).spinning, false);
  assert.equal(view(a).news.kind, 'line');
  t.mock.timers.tick(SPIN_MS * 2);
  assert.equal(view(a).drawn.length, before);
  assert.equal(view(a).news.kind, 'line');
});

test('nadie se queda congelado para siempre, aunque haya un cambiazo por medio', (t) => {
  const { guests, view, draw, screen, act, host } = setup(t, 'Ana', 'Bea', 'Pol');
  let juntos = 0; let hielo = false;
  for (let k = 0; k < 3000 && juntos < 3; k++) {
    if (!screen().left) host({ type: 'newGame' });
    draw();
    const { news } = screen();
    if (news.cual === 'hielo') hielo = guests.some((p) => view(p).card.helado);
    if (news.cual === 'cambiazo' && hielo) juntos += 1;
    for (const p of guests) view(p).card.cells.forEach((x, q) => { if (view(p).card.marks.length < 6 && screen().drawn.some((d) => d.text === x.text)) act(p, { type: 'mark', cell: q }); });
    if (k % 12 === 0) { t.mock.timers.tick(HIELO_MS); hielo = false; assert.ok(guests.every((p) => !view(p).card.helado)); }
  }
});

test('el bombo lleva bolas según cuánta gente juega', (t) => {
  for (const [n, son] of [[1, 50], [2, 50], [4, 100], [7, 175], [10, 250]]) {
    const { screen } = setup(t, ...Array.from({ length: n }, (_, i) => `J${i}`));
    assert.equal(screen().left, son, `${n} personas`);
    t.mock.timers.reset();
  }
  const { room, guests, view, screen, draw, host } = setup(t, 'Ana', 'Bea', 'Pol');
  const entra = (n) => { const p = room.addGuest(n); room.setOnline(p.id, true); room.request(p.id, 'bingo'); room.accept(p.id); return p; };
  room.remove(guests[2].id);
  assert.equal(screen().left, 50, 'si alguien se va antes de empezar, sobran las suyas');
  draw();
  const nil = entra('Nil');
  assert.equal(screen().left + screen().drawn.length, 75, 'quien llega tarde trae las suyas');
  room.remove(guests[1].id); entra('Mar');
  assert.equal(screen().left + screen().drawn.length, 75, 'entrar y salir no infla el bombo');
  for (let i = 0; i < 900 && screen().left; i++) draw();
  const salidas = new Set(screen().drawn.map((b) => b.text));
  assert.equal(salidas.size, 75);
  for (const p of [guests[0], nil]) assert.ok(view(p).card.cells.every((c) => salidas.has(c.text)), 'todo cartón se puede acabar');
  host({ type: 'newGame' });
  assert.equal(screen().left, 75);
});
