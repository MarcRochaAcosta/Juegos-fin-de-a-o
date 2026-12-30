import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Room } from '../room.js';
import tablero, { FICHAS } from './tablero.js';
import { DADOS, ESPECIALES, MAPA, MEMES, META, PARADAS, SALIDAS } from './tablero-mapa.js';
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

test('el camino, los dados y los memes están bien montados', () => {
  assert.equal(MAPA.length, 60);
  assert.equal(MAPA.filter((c) => c === 'tren').length, 2);
  assert.deepEqual([MAPA[0], MAPA[META]], ['salida', 'meta']);
  for (let i = 10; i < META; i += 10) assert.equal(MAPA[i], 'puerta');
  const comunes = ['salida', 'meta', 'puerta', 'uva', 'carbon', 'dado', 'tren', 'meme'];
  for (const c of MAPA) assert.ok(comunes.includes(c) || Object.hasOwn(PARADAS, c), c);
  for (const c of Object.keys(PARADAS)) assert.ok(MAPA.includes(c), c);
  assert.ok(FICHAS.length >= 10);
  assert.equal(ESPECIALES.length, 5);
  assert.ok(MEMES.every((s) => s.veces > 0 && s.t));
});

for (const [cuantos, desde] of [[2, 30], [3, 20], [10, 0]]) {
  test(`partida entera de ${cuantos} personas desde la casilla ${desde}`, (t) => {
    const s = setup(t, cuantos);
    const { gente, ve, tele, hace, marc, pasa, room } = s;
    marc({ type: 'empezar', desde });
    assert.ok(SALIDAS.includes(desde));
    assert.equal(tele().fase, 'intro');
    let ultimas = 0;
    const vistos = new Set();
    let vueltas = 0;
    while (tele().fase !== 'fin') {
      assert.ok(++vueltas < 60_000, `atascado en ${tele().fase}`);
      const v = tele();
      if (v.mini) vistos.add(v.mini.id);
      if (v.ultima && v.fase === 'mini') { ultimas += 1; assert.equal(v.mini.id, 'uvas'); }
      if (v.turno) {
        // La ficha acaba donde dice el guion y nunca vuelve antes de la salida.
        for (const a of [...v.turno.pasos, ...v.turno.avisos]) if (a.a !== undefined) assert.ok(a.a >= desde && a.a <= META);
        assert.ok(v.turno.avisos.every((a, i, l) => !i || a.t >= l[i - 1].t));
      }
      for (const x of Object.values(v.j)) {
        assert.ok(x.uvas >= 0 && x.pos >= 0 && x.pos < MAPA.length && x.dados.length <= 3);
      }
      gente.forEach((p, i) => {
        if (v.fase === 'dados' && !ve(p).yo.tirada && i % 3) hace(p, { type: 'tirar', dado: ve(p).yo.dados[0] ?? 'normal', numero: 6 });
        if (v.fase === 'explica') hace(p, { type: 'listo' });
        if (v.fase === 'mini') juega(s, p, i);
      });
      pasa(100);
    }
    const { fin, j } = tele();
    assert.ok(ultimas > 0);
    assert.ok(Object.values(j).some((x) => x.pos === META && x.llegada === 1));
    assert.equal(fin.length, cuantos);
    for (let i = 1; i < fin.length; i++) {
      const [a, b] = [j[fin[i - 1].id], j[fin[i].id]];
      assert.ok(a.campanas > b.campanas || (a.campanas === b.campanas && a.uvas >= b.uvas));
    }
    assert.equal(room.players.get(fin[0].id).score, 5);
    if (cuantos === 10) assert.ok(vistos.size >= 7);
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
  hace(a, { type: 'empezar', desde: 0 });
  assert.equal(tele().fase, 'espera');
  marc({ type: 'empezar', desde: 7 });
  assert.equal(tele().fase, 'espera');
  marc({ type: 'empezar', desde: 0 });
  marc({ type: 'saltar' });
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
  marc({ type: 'empezar', desde: 0 });
  marc({ type: 'saltar' });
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

test('las paradas que castigan hacen lo que dicen', () => {
  // Herramientas de mentira que apuntan lo que se les pide.
  const apunta = (mas = {}) => { const hecho = []; const h = (n, r) => (...a) => { hecho.push([n, ...a]); return typeof r === 'function' ? r(...a) : r; }; return { hecho, uvas: () => mas.uvas ?? 10, dar: h('dar', (n) => Math.max(n, -(mas.uvas ?? 10))), mover: h('mover'), todos: h('todos'), pedir: h('pedir'), girar: h('girar', mas.girar ?? true), volver: h('volver', mas.volver ?? 4), asusta: h('asusta', mas.asusta ?? 3), cambiar: h('cambiar', mas.cambiar === undefined ? 'Noa' : mas.cambiar), campana: h('campana'), dado: h('dado'), robar: h('robar', null), pareja: h('pareja', null) }; };
  const prueba = (tipo, mas) => { const j = apunta(mas); const texto = PARADAS[tipo](j); assert.ok(texto.length > 10); assert.ok(!/undefined|null|NaN/.test(texto), texto); return j.hecho; };
  assert.deepEqual(prueba('caganer'), [['dar', -3], ['mover', -1]]);
  assert.deepEqual(prueba('peatge', { uvas: 9 }), [['dar', -4]]);
  assert.deepEqual(prueba('peatge', { uvas: 3 }), [['mover', -4]]);
  assert.deepEqual(prueba('rodalies'), [['mover', -4]]);
  assert.deepEqual(prueba('error'), [['volver']]);
  assert.deepEqual(prueba('sardana'), [['girar']]);
  assert.deepEqual(prueba('correfoc'), [['asusta', 3, 4]]);
  assert.deepEqual(prueba('nassos'), [['cambiar']]);
  for (const mas of [{ girar: false }, { volver: 0 }, { asusta: 1 }, { asusta: 2 }, { cambiar: null }, { uvas: 0 }]) for (const tipo of Object.keys(PARADAS)) prueba(tipo, mas);
  for (const m of MEMES) for (const mas of [{}, { uvas: 0 }, { girar: false, volver: 1, cambiar: null }]) assert.ok(!/undefined|null|NaN/.test(m.hace(apunta(mas))));
});

test('cuando se mueve más de una persona, el guion lo cuenta y nadie se pierde', (t) => {
  const vistos = new Set();
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  for (let k = 0; k < 40 && vistos.size < 4; k++) {
    const room = new Room({ games: new Map([[tablero.id, tablero]]) });
    const gente = Array.from({ length: 5 }, (_, i) => { const p = room.addGuest(`J${i}`); room.setOnline(p.id, true); room.request(p.id, 'tablero'); room.accept(p.id); return p; });
    const tele = () => room.viewForHost().tables.tablero;
    room.hostAction('tablero', { type: 'empezar', desde: 0 });
    let n = 0; let antes = null;
    while (tele().fase !== 'fin' && ++n < 4000) {
      const v = tele();
      if (v.fase === 'dados') for (const p of gente) room.action(p.id, { type: 'tirar', dado: 'normal' });
      if (v.fase === 'turno' && v.turno.n !== antes) {
        antes = v.turno.n;
        const av = v.turno.avisos.find((a) => a.otros);
        if (av) {
          vistos.add(av.titulo ?? av.en);
          for (const [id, pos] of Object.entries(av.otros)) { assert.ok(id !== v.turno.id && v.j[id]); assert.ok(Number.isInteger(pos) && pos >= 0 && pos < META, `${av.en} ${pos}`); }
          assert.ok(av.a >= 0 && av.a <= META);
          // Al cambiar de sitio nadie inventa casillas nuevas.
          if (['sardana', 'nassos', 'restauracion'].includes(av.en)) {
            const mio = v.turno.pasos.at(-1).a;
            const ids = Object.keys(av.otros);
            assert.deepEqual([av.a, ...ids.map((id) => av.otros[id])].sort(), [mio, ...ids.map((id) => v.j[id].pos)].sort());
          }
        }
      }
      if (['turno', 'mini'].includes(v.fase)) t.mock.timers.tick(1000); else room.hostAction('tablero', { type: 'saltar' });
    }
    room.hostAction('tablero', { type: 'volver' });
  }
  assert.ok(vistos.size >= 3, [...vistos].join());
});
