import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Room } from '../room.js';
import tablero, { FICHAS } from './tablero.js';
import { DADOS, ESPECIALES, MAPA, SUERTE } from './tablero-mapa.js';
import { MINIJUEGOS } from './tablero-minijuegos.js';

function setup(t, cuantos) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  const room = new Room({ games: new Map([[tablero.id, tablero]]) });
  const gente = Array.from({ length: cuantos }, (_, i) => {
    const p = room.addGuest(`J${i}`);
    room.setOnline(p.id, true);
    room.request(p.id, 'tablero');
    room.accept(p.id);
    return p;
  });
  const ve = (p) => room.viewForPlayer(p.id).game.state;
  const tele = () => room.viewForHost().tables.tablero;
  const hace = (p, a) => room.action(p.id, a);
  const marc = (a) => room.hostAction('tablero', a);
  const pasa = (ms) => t.mock.timers.tick(ms);
  return { room, gente, ve, tele, hace, marc, pasa };
}

// Un jugador de mentira: hace algo razonable en cada minijuego.
function juega({ ve, hace }, p, i) {
  const s = ve(p);
  if (!s.juego || Date.now() < s.mini.t0) {
    if (s.mini?.id === 'petardo') hace(p, { type: 'mini', coge: true });
    return;
  }
  const manda = (a) => hace(p, { type: 'mini', ...a });
  const { juego } = s;
  const pasado = Date.now() - s.mini.t0;
  ({
    uvas() { const k = juego.golpes.findIndex((g) => Math.abs(g - Date.now()) <= 60); if (k >= 0) manda({ k, dif: i * 25 }); },
    cava() { if (!juego.puesto) manda({ n: 1 + (i % 2) }); },
    contar() { if (juego.abierto && juego.dicho === null) manda({ n: 15 + i }); },
    petardo() { if (pasado > 3000 + i * 900) manda({ coge: false }); },
    luces() { if (juego.fase === 'repite' && !juego.fuera) manda({ luz: Math.floor(Math.random() * 4) }); },
    abuela() { manda({ corre: juego.mira === 'no' || i === 1 }); },
    cuerda() { manda({ n: 1 }); },
    rifa() { if (juego.dicho === null) manda({ n: 1 + (i % juego.hasta) }); },
    brindis() { if (juego.palabra && juego.toque === null) manda({ k: juego.k, ms: 250 + i * 30 }); },
  })[s.mini.id]();
}

test('el tablero, los dados y la suerte están bien montados', () => {
  assert.equal(MAPA.filter((c) => c === 'ave').length, 2);
  assert.equal(MAPA[0], 'sol');
  assert.ok(FICHAS.length >= 10);
  assert.equal(ESPECIALES.length, 5);
  assert.ok(SUERTE.every((s) => s.veces > 0));
});

for (const [cuantos, rondas] of [[2, 5], [10, 12]]) {
  test(`partida entera de ${cuantos} personas y ${rondas} rondas`, (t) => {
    const s = setup(t, cuantos);
    const { gente, ve, tele, hace, marc, pasa, room } = s;
    marc({ type: 'empezar', rondas });
    const vistos = new Set();
    let vueltas = 0;
    while (tele().fase !== 'fin') {
      assert.ok(++vueltas < 60_000, `atascado en ${tele().fase}`);
      const v = tele();
      if (v.mini) vistos.add(v.mini.id);
      for (const x of Object.values(v.j)) {
        assert.ok(x.uvas >= 0 && x.pos >= 0 && x.pos < MAPA.length && x.dados.length <= 3);
      }
      assert.ok(v.campanas.every((c) => MAPA[c] === 'uva'));
      assert.equal(new Set(v.campanas).size, v.campanas.length);
      gente.forEach((p, i) => {
        if (v.fase === 'dados' && !ve(p).yo.tirada && i % 3) hace(p, { type: 'tirar', dado: ve(p).yo.dados[0] ?? 'normal', numero: 6 });
        if (v.fase === 'explica') hace(p, { type: 'listo' });
        if (v.fase === 'mini') juega(s, p, i);
      });
      pasa(100);
    }
    const { fin, j } = tele();
    assert.equal(fin.length, cuantos);
    for (let i = 1; i < fin.length; i++) {
      const [a, b] = [j[fin[i - 1].id], j[fin[i].id]];
      assert.ok(a.campanas > b.campanas || (a.campanas === b.campanas && a.uvas >= b.uvas));
    }
    assert.equal(room.players.get(fin[0].id).score, 5);
    if (cuantos === 10) assert.equal(vistos.size, MINIJUEGOS.size);
    marc({ type: 'volver' });
    assert.equal(tele().fase, 'espera');
  });
}

for (const id of MINIJUEGOS.keys()) {
  test(`minijuego ${id}: funciona suelto, aunque nadie toque nada`, (t) => {
    const s = setup(t, 10);
    const antes = JSON.stringify(s.gente.map((p) => p.score));
    for (const activos of [true, false]) {
      s.marc({ type: 'ensayo', mini: id });
      s.gente.forEach((p) => s.hace(p, { type: 'listo' }));
      let n = 0;
      while (s.tele().fase !== 'resultado') {
        assert.ok(++n < 1300, 'no acaba');
        if (activos) s.gente.forEach((p, i) => juega(s, p, i));
        s.pasa(100);
      }
      const { lista } = s.tele().resultado;
      assert.equal(lista.length, 10);
      assert.ok(lista.some((r) => r.puesto === 1) === activos || (!activos && id === 'cuerda'));
      s.marc({ type: 'saltar' });
      assert.equal(s.tele().fase, 'espera');
    }
    assert.equal(JSON.stringify(s.gente.map((p) => p.score)), antes);
  });
}

test('el petardo no chiva cuándo explota', (t) => {
  const s = setup(t, 2);
  s.marc({ type: 'ensayo', mini: 'petardo' });
  s.gente.forEach((p) => s.hace(p, { type: 'listo' }));
  s.pasa(600);
  assert.deepEqual(Object.keys(s.tele().juego).sort(), ['cogido', 'pum', 'soltado']);
  assert.deepEqual(Object.keys(s.ve(s.gente[0]).juego).sort(), ['cogido', 'pum', 'soltado']);
});

test('un móvil no puede usar dados que no tiene, tirar dos veces ni mandar en la partida', (t) => {
  const { gente: [a, b], ve, hace, marc, tele } = setup(t, 2);
  hace(a, { type: 'empezar', rondas: 5 });
  assert.equal(tele().fase, 'espera');
  marc({ type: 'empezar', rondas: 5 });
  const falta = ESPECIALES.find((d) => !ve(a).yo.dados.includes(d));
  for (const dado of [falta, '__proto__', undefined]) hace(a, { type: 'tirar', dado, numero: 6 });
  assert.equal(ve(a).yo.tirada, null);
  hace(a, { type: 'tirar', dado: 'normal' });
  const { total } = ve(a).yo.tirada;
  assert.ok(DADOS.normal.caras.includes(total));
  hace(a, { type: 'tirar', dado: 'normal' });
  assert.equal(ve(a).yo.tirada.total, total);
  assert.equal(ve(b).yo.tirada, null);
});

test('se puede llegar tarde, irse a medias y pausar', (t) => {
  const s = setup(t, 3);
  const { room, gente, marc, tele, pasa } = s;
  marc({ type: 'empezar', rondas: 5 });
  marc({ type: 'pausa', on: true });
  pasa(120_000);
  assert.equal(tele().fase, 'dados');
  const tarde = room.addGuest('Tarde');
  room.setOnline(tarde.id, true);
  room.request(tarde.id, 'tablero');
  room.accept(tarde.id);
  assert.equal(Object.keys(tele().j).length, 4);
  marc({ type: 'pausa', on: false });
  pasa(26_000);
  assert.equal(tele().fase, 'turno');
  room.leaveGame(gente[0].id);
  room.setOnline(gente[1].id, false);
  for (let i = 0; i < 400 && tele().fase !== 'mini'; i++) pasa(100);
  assert.equal(tele().fase, 'mini');
  room.leaveGame(gente[1].id);
  room.leaveGame(gente[2].id);
  assert.equal(tele().fase, 'espera');
});
