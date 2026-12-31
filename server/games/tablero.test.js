import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Room } from '../room.js';
import tablero, { PUNTOS_FINAL, RITMOS, T } from './tablero.js';
import { DADOS, ESPECIALES, MAPA, MEMES, META, PARADAS, RETOS, RULETA, SALIDAS } from './tablero-mapa.js';
import { MINIJUEGOS } from './tablero-minijuegos.js';
import { PROBABLES, PROBABLES_DE, TROLAS } from './tablero-preguntas.js';
import { CASILLAS, JUEGOS_TXT, RULETA as RULETA_TXT, ZONAS } from '../../docs/games/tablero-datos.js';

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
  // Abre un minijuego de ensayo: animación, explicación y todos listos.
  const abre = (mini) => { marc({ type: 'ensayo', mini }); assert.equal(tele().fase, 'momento'); pasa(T.momento); assert.equal(tele().fase, 'explica'); gente.forEach((p) => hace(p, { type: 'listo' })); };
  return { room, gente, ve, tele, hace, marc, pasa, abre };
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
    cava() { if (!juego.puesto && (juego.calma !== 'si' || i === 3)) manda({ n: 1 + (i % 2) }); },
    contar() { if (juego.abierto && juego.dicho === null) manda({ n: 15 + i }); },
    petardo() { const va = Date.now() - juego.desde; if (juego.soltado === null && !juego.cogido && va < 2000) manda({ coge: true }); else if (va > 2600 + i * 900) manda({ coge: false }); },
    luces() { if (juego.fase === 'repite' && !juego.fuera) manda({ luz: Math.floor(Math.random() * 4) }); },
    abuela() { manda({ corre: juego.mira === 'no' || i === 1 }); },
    cuerda() { manda({ n: 1 }); },
    rifa() { if (juego.dicho === null) manda({ k: juego.ronda, n: 1 + (i % juego.hasta) }); },
    brindis() { if (juego.palabra && juego.toque === null) manda({ k: juego.k, ms: 250 + i * 30 }); },
    cana() { if (juego.abierto && juego.nivel === null) { manda({ k: juego.ronda, coge: true }); if (pasado % 1000 < 100) manda({ k: juego.ronda, ms: 1500 + i * 40 }); } },
    patata() { if (juego.tengo && Math.random() < 0.5) manda({ a: juego.vivos[i % juego.vivos.length] }); },
    votos() { if (juego.abierto && !juego.voto) manda({ k: juego.ronda, a: juego.ids[i % 3] }); },
    trola() { if (juego.abierto && juego.dicho === null) manda({ k: juego.ronda, v: i % 2 === 0 }); },
    topos() { juego.cosas.forEach((c, k) => { if (pasado >= c.t && pasado < c.t + c.dura && !juego.hechas.includes(k) && (c.que !== 'carbon' || i === 9)) manda({ k }); }); },
  })[s.mini.id]();
}

test('el camino, los dados y los memes están bien montados', () => {
  assert.equal(MAPA.length, 80);
  assert.equal(ZONAS.length, MAPA.length / 10);
  assert.equal(MAPA.filter((c) => c === 'tren').length, 4);
  for (const c of MAPA) assert.ok(CASILLAS[c]?.nombre && CASILLAS[c].icono, `falta el dibujo de ${c}`);
  for (const id of MINIJUEGOS.keys()) assert.ok(JUEGOS_TXT[id]?.como, id);
  assert.deepEqual(RULETA_TXT.map((s) => s.id), RULETA.map((s) => s.id));
  assert.equal(new Set(RETOS.map((r) => r.t)).size, RETOS.length);
  for (const l of [PROBABLES, PROBABLES_DE]) { assert.equal(new Set(l).size, l.length); assert.ok(l.length >= 20 && l.every((q) => /^¿.+\?$/.test(q) && q.length <= 80)); }
  assert.ok(PROBABLES_DE.every((q) => q.includes('{A}')) && PROBABLES.every((q) => !q.includes('{')));
  assert.ok(RETOS.length >= 16 && RETOS.every((r) => r.s >= 10 && r.s <= 40 && r.t.length <= 100));
  assert.equal(new Set(PROBABLES).size, PROBABLES.length);
  assert.ok(TROLAS.filter((x) => !x.v).length >= 12 && TROLAS.every((x) => typeof x.v === 'boolean' && x.t && x.x));
  assert.deepEqual([MAPA[0], MAPA[META]], ['salida', 'meta']);
  for (let i = 10; i < META; i += 10) assert.equal(MAPA[i], 'puerta');
  const comunes = ['salida', 'meta', 'puerta', 'uva', 'carbon', 'dado', 'tren', 'meme', 'reto', 'ruleta'];
  for (const c of MAPA) assert.ok(comunes.includes(c) || Object.hasOwn(PARADAS, c), c);
  for (const c of Object.keys(PARADAS)) assert.ok(MAPA.includes(c), c);
  assert.equal(ESPECIALES.length, 5);
  assert.ok(MEMES.every((s) => s.veces > 0 && s.t));
});

for (const [cuantos, desde] of [[2, 50], [3, 20], [10, 0]]) {
  test(`partida entera de ${cuantos} personas desde la casilla ${desde}`, (t) => {
    const s = setup(t, cuantos);
    const { gente, ve, tele, hace, marc, pasa, room } = s;
    marc({ type: 'empezar', desde });
    assert.ok(SALIDAS.includes(desde));
    assert.equal(tele().fase, 'intro');
    let ultimas = 0;
    const vistos = new Set();
    const locas = new Set();
    let retos = 0;
    let vueltas = 0;
    let esperas = 0;
    while (tele().fase !== 'fin') {
      assert.ok(++vueltas < 60_000, `atascado en ${tele().fase}`);
      const v = tele();
      if (v.mini) vistos.add(v.mini.id);
      if (v.loca) locas.add(v.loca);
      if (v.reto?.estado === 'elige') { retos += 1; const p = gente.find((x) => x.id === v.reto.id); hace(p, { type: 'reto', hago: retos % 3 !== 0 }); }
      if (tele().reto?.estado === 'hace') for (const p of gente) hace(p, { type: 'reto', vale: Math.random() < 0.6 });
      if (v.ultima && v.fase === 'mini') { ultimas += 1; assert.equal(v.mini.id, 'uvas'); }
      if (v.turno) {
        // La ficha acaba donde dice el guion y nunca vuelve antes de la salida.
        for (const a of [...v.turno.pasos, ...v.turno.avisos]) if (a.a !== undefined) assert.ok(a.a >= desde && a.a <= META);
        assert.ok(v.turno.avisos.every((a, i, l) => !i || a.t >= l[i - 1].t));
      }
      for (const x of Object.values(v.j)) {
        assert.ok(x.uvas >= 0 && x.pos >= 0 && x.pos < MAPA.length && x.dados.length <= 3);
      }
      // El minijuego no sale solo: espera a que Marc lo abra.
      if (v.fase === 'recuento') { if (!esperas++) { pasa(600_000); assert.equal(tele().fase, 'recuento'); } assert.equal(v.recuento.length, cuantos); marc({ type: 'saltar' }); assert.equal(tele().fase, 'momento'); }
      gente.forEach((p, i) => {
        if (v.fase === 'dados' && !ve(p).yo.tirada && i % 3) hace(p, { type: 'tirar', dado: ve(p).yo.dados[0] ?? 'normal', numero: 6 });
        if (v.fase === 'explica') hace(p, { type: 'listo' });
        if (v.fase === 'mini') juega(s, p, i);
      });
      pasa(100);
    }
    if (process.env.MIDE) console.log(cuantos, desde, 'rondas', tele().ronda, 'min', ((Date.now() - 1_600_000) / 60_000).toFixed(1), 'retos', retos, 'tragos', Object.values(tele().j).map((x) => x.tragos).join(' '));
    const { fin, j } = tele();
    assert.ok(locas.size > 0);
    assert.ok(Object.values(j).some((x) => x.tragos > 0));
    assert.ok(ultimas > 0);
    assert.ok(Object.values(j).some((x) => x.pos === META && x.llegada === 1));
    assert.equal(fin.length, cuantos);
    for (let i = 1; i < fin.length; i++) {
      const [a, b] = [j[fin[i - 1].id], j[fin[i].id]];
      assert.ok(a.campanas > b.campanas || (a.campanas === b.campanas && a.uvas >= b.uvas));
    }
    assert.equal(room.players.get(fin[0].id).score, PUNTOS_FINAL[desde][0]);
    assert.ok(fin.every((f) => f.puntos >= 1));
    if (cuantos === 10) assert.ok(vistos.size >= 7 && retos > 0, `${vistos.size} minijuegos, ${retos} retos`);
    marc({ type: 'volver' });
    assert.equal(tele().fase, 'espera');
  });
}

for (const id of MINIJUEGOS.keys()) {
  test(`minijuego ${id}: funciona suelto, aunque nadie toque nada`, (t) => {
    const s = setup(t, 10);
    const antes = JSON.stringify(s.gente.map((p) => p.score));
    for (const activos of [true, false]) {
      s.abre(id); const t0 = Date.now();
      let n = 0;
      while (s.tele().fase !== 'resultado') {
        assert.ok(++n < 1800, 'no acaba');
        if (activos) s.gente.forEach((p, i) => juega(s, p, i));
        s.pasa(100);
      }
      if (process.env.MIDE) console.log(id, activos ? 'jugando' : 'sin tocar', ((Date.now() - t0) / 1000).toFixed(0), 's');
      const { lista } = s.tele().resultado;
      assert.equal(lista.length, 10);
      assert.ok(lista.some((r) => r.puesto === 1) === activos || (!activos && id === 'cuerda'));
      s.marc({ type: 'saltar' });
      assert.equal(s.tele().fase, 'espera');
    }
    assert.equal(JSON.stringify(s.gente.map((p) => p.score)), antes);
  });
}

test('ni el turrón ni la trola se chivan antes de tiempo', (t) => {
  const s = setup(t, 4);
  s.abre('patata');
  s.pasa(500); s.pasa(3600);
  assert.deepEqual(Object.keys(s.tele().juego).sort(), ['desde', 'fuera', 'pases', 'pum', 'quien', 'vidas', 'vivos']);
  s.pasa(200_000); s.marc({ type: 'saltar' });
  while (s.tele().fase !== 'espera') { s.pasa(1000); }
  s.abre('trola');
  s.pasa(500); s.pasa(3600);
  assert.ok(s.tele().juego.abierto && s.tele().juego.frase);
  assert.equal(s.tele().juego.verdad, null); assert.equal(s.tele().juego.x, null); assert.equal(s.tele().juego.dicho, null);
  assert.equal(s.ve(s.gente[0]).juego.verdad, null);
});

test('en un reto solo decide quien ha caído y votan los demás', (t) => {
  const s = setup(t, 4);
  s.marc({ type: 'empezar', desde: 0 });
  let n = 0;
  for (; n < 30_000 && s.tele().fase !== 'reto'; n++) {
    if (s.tele().fase === 'dados') for (const p of s.gente) s.hace(p, { type: 'tirar', dado: 'normal' });
    if (['recuento', 'explica'].includes(s.tele().fase)) s.marc({ type: 'saltar' });
    if (s.tele().fase === 'fin') { s.marc({ type: 'volver' }); s.marc({ type: 'empezar', desde: 0 }); }
    s.pasa(500);
  }
  const { reto, j } = s.tele();
  const quien = s.gente.find((p) => p.id === reto.id); const resto = s.gente.filter((p) => p !== quien);
  s.hace(resto[0], { type: 'reto', hago: true });
  assert.equal(s.tele().reto.estado, 'elige');
  s.hace(quien, { type: 'reto', hago: true });
  assert.equal(s.tele().reto.estado, 'hace');
  s.hace(quien, { type: 'reto', vale: true });
  assert.deepEqual(s.tele().votos, {});
  resto.forEach((p, i) => s.hace(p, { type: 'reto', vale: i > 0 }));
  assert.equal(s.tele().reto.estado, 'bien');
  assert.equal(s.tele().j[quien.id].uvas, j[quien.id].uvas + 8);
  s.pasa(4200 * RITMOS.tranquilo + 100);
  assert.notEqual(s.tele().fase, 'reto');
});

test('uvas al vuelo y la rifa no se chivan de lo que hay que contar ni de los números', (t) => {
  const s = setup(t, 4);
  s.abre('contar');
  let vistas = 0;
  while (s.tele().fase !== 'resultado') {
    const j = s.tele().juego; const m = s.ve(s.gente[0]).juego;
    if (s.tele().fase === 'mini' && j.ronda > 1 && !j.abierto && j.solucion === null) { vistas += 1; assert.equal(j.que, null); assert.equal(m.que, null); }
    s.pasa(500);
  }
  assert.ok(vistas > 20);
  s.marc({ type: 'saltar' });
  s.abre('rifa'); for (let i = 0; i < 9; i++) s.pasa(500);
  s.hace(s.gente[0], { type: 'mini', k: 1, n: 5 });
  assert.equal(s.tele().juego.dicho, null); assert.deepEqual(s.tele().juego.dichos, [s.gente[0].id]);
});

test('el petardo no chiva cuándo explota', (t) => {
  const s = setup(t, 2);
  s.abre('petardo');
  s.pasa(600);
  assert.deepEqual(Object.keys(s.tele().juego).sort(), ['cogido', 'desde', 'pum', 'ronda', 'rondas', 'soltado', 'suma']);
  assert.deepEqual(Object.keys(s.ve(s.gente[0]).juego).sort(), ['cogido', 'desde', 'pum', 'ronda', 'rondas', 'soltado', 'suma']);
});

test('un móvil no puede usar dados que no tiene, tirar dos veces ni mandar en la partida', (t) => {
  const { gente, ve, hace, marc, tele } = setup(t, 2);
  let [a, b] = gente;
  hace(a, { type: 'empezar', desde: 0 });
  assert.equal(tele().fase, 'espera');
  marc({ type: 'empezar', desde: 7 });
  assert.equal(tele().fase, 'espera');
  marc({ type: 'empezar', desde: 0 });
  marc({ type: 'saltar' });
  // Con las mismas uvas el orden es al azar: `a` es a quien le toca.
  if (tele().toca !== a.id) [a, b] = [b, a];
  hace(b, { type: 'tirar', dado: 'normal' });
  assert.equal(ve(b).yo.tirada, null, 'nadie tira fuera de su turno');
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
  pasa(18_500);
  assert.equal(tele().fase, 'turno');
  room.leaveGame(gente[0].id);
  room.setOnline(gente[1].id, false);
  for (let i = 0; i < 1500 && tele().fase !== 'mini'; i++) { if (['recuento', 'explica'].includes(tele().fase)) marc({ type: 'saltar' }); pasa(100); }
  assert.equal(tele().fase, 'mini');
  room.leaveGame(gente[1].id);
  room.leaveGame(gente[2].id);
  assert.equal(tele().fase, 'espera');
});

test('la pausa deja acabar el turno y espera; el ritmo rápido acorta', (t) => {
  const { gente, marc, tele, hace, pasa } = setup(t, 3);
  const lanzan = () => gente.forEach((p) => hace(p, { type: 'tirar', dado: 'normal' }));
  marc({ type: 'ritmo', ritmo: '__proto__' });
  assert.equal(tele().ritmo, 'tranquilo');
  marc({ type: 'empezar', desde: 0 }); marc({ type: 'saltar' });
  assert.equal(tele().dura, 18_000);
  assert.equal(tele().cola.length, 2);
  lanzan(); pasa(3000);
  const { n } = tele().turno;
  assert.equal(tele().turno.cola.length, 2);
  marc({ type: 'pausa', on: true });
  pasa(200_000);
  assert.deepEqual([tele().fase, tele().turno.n, tele().parado], ['turno', n, true]);
  marc({ type: 'pausa', on: false });
  assert.ok(['reto', 'dados'].includes(tele().fase)); // sigue con el reto o le toca a otra persona
  assert.equal(tele().parado, false);
  marc({ type: 'ritmo', ritmo: 'rapido' });
  assert.equal(tele().ritmo, 'rapido');
});

test('las paradas que castigan hacen lo que dicen', () => {
  // Herramientas de mentira que apuntan lo que se les pide.
  const apunta = (mas = {}) => { const hecho = []; const h = (n, r) => (...a) => { hecho.push([n, ...a]); return typeof r === 'function' ? r(...a) : r; }; return { hecho, uvas: () => mas.uvas ?? 10, dar: h('dar', (n) => Math.max(n, -(mas.uvas ?? 10))), mover: h('mover'), todos: h('todos'), pedir: h('pedir'), girar: h('girar', mas.girar ?? true), volver: h('volver', mas.volver ?? 4), asusta: h('asusta', mas.asusta ?? 3), cambiar: h('cambiar', mas.cambiar === undefined ? 'Noa' : mas.cambiar), campana: h('campana'), dado: h('dado'), robar: h('robar', null), pareja: h('pareja', null), bebe: h('bebe'), beben: h('beben'), bebenOtros: h('bebenOtros'), bebeLider: h('bebeLider', mas.cambiar === undefined ? 'Noa' : mas.cambiar), tragos: () => mas.tragos ?? 3, agua: h('agua'), resaca: h('resaca'), choca: h('choca', mas.cambiar === undefined ? 'Noa' : mas.cambiar) }; };
  const prueba = (tipo, mas) => { const j = apunta(mas); const texto = PARADAS[tipo](j); assert.ok(texto.length > 10); assert.ok(!/undefined|null|NaN/.test(texto), texto); return j.hecho; };
  assert.deepEqual(prueba('caganer'), [['dar', -3], ['mover', -1]]);
  assert.deepEqual(prueba('peatge', { uvas: 9 }), [['dar', -4]]);
  assert.deepEqual(prueba('peatge', { uvas: 3 }), [['mover', -4]]);
  assert.deepEqual(prueba('rodalies'), [['mover', -4], ['bebe', 1]]);
  assert.deepEqual(prueba('error'), [['volver']]);
  assert.deepEqual(prueba('sardana'), [['girar']]);
  assert.deepEqual(prueba('correfoc'), [['asusta', 3, 4], ['bebe', 1]]);
  assert.deepEqual(prueba('nassos'), [['cambiar']]);
  assert.deepEqual(prueba('barra'), [['mover', -2], ['bebe', 2]]);
  assert.deepEqual(prueba('grua'), [['mover', -7]]);
  assert.deepEqual(prueba('cotxes'), [['choca', 4]]);
  assert.deepEqual(prueba('control', { tragos: 9 }), [['mover', -6]]);
  assert.deepEqual(prueba('control', { tragos: 0 }), [['dar', 5]]);
  for (const mas of [{ girar: false }, { volver: 0 }, { asusta: 1 }, { asusta: 2 }, { cambiar: null }, { uvas: 0 }, { tragos: 1 }]) for (const tipo of Object.keys(PARADAS)) prueba(tipo, mas);
  for (const s of RULETA) assert.ok(s.hace(apunta()).length > 10);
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
          if (av.en !== 'cotxes') assert.ok(av.a >= 0 && av.a <= META); // al embestir, quien conduce no se mueve
          // Al cambiar de sitio nadie inventa casillas nuevas.
          if (['sardana', 'nassos', 'restauracion'].includes(av.en)) {
            const mio = v.turno.pasos.at(-1).a;
            const ids = Object.keys(av.otros);
            assert.deepEqual([av.a, ...ids.map((id) => av.otros[id])].sort(), [mio, ...ids.map((id) => v.j[id].pos)].sort());
          }
        }
      }
      if (['turno', 'mini', 'reto'].includes(v.fase)) t.mock.timers.tick(1000); else room.hostAction('tablero', { type: 'saltar' });
    }
    room.hostAction('tablero', { type: 'volver' });
  }
  assert.ok(vistos.size >= 3, [...vistos].join());
});

test('las preguntas de salseo llevan nombres de la sala, y a esa persona no se la puede votar', () => {
  const ids = ['a', 'b', 'c', 'd']; const nombres = { a: 'Ana', b: 'Bea', c: 'Carla', d: 'Dani' };
  for (let k = 0; k < 40; k++) {
    const cola = []; let fin = false; let conNombre = 0;
    const j = MINIJUEGOS.get('votos').crear({ ids, azar: Math.random, nombre: (id) => nombres[id], dentro: () => ids, luego: (_, f) => cola.push(f), acabar: () => { fin = true; } });
    for (let n = 0; !fin && n < 40; n++) {
      cola.shift()();
      const v = j.movil('a'); if (!v.abierto) continue;
      assert.ok(!v.frase.includes('{'), v.frase);
      const de = ids.filter((id) => !v.ids.includes(id)); assert.ok(de.length <= 1);
      if (de.length) { conNombre += 1; assert.ok(v.frase.includes(nombres[de[0]])); j.accion('a', { k: v.ronda, a: de[0] }); assert.equal(j.movil('a').voto, null); }
      for (const id of ids) j.accion(id, { k: v.ronda, a: v.ids[0] });
      assert.deepEqual(j.tele().gana, [v.ids[0]]);
      const tele = j.tele();
      assert.deepEqual(tele.cuenta, { [v.ids[0]]: 4 });
      assert.ok(!('votos' in tele) && !('suma' in tele), 'la tele no chiva quién ha votado a quién');
      assert.equal(j.movil(v.ids[0]).votos, 4);
    }
    assert.ok(fin); assert.equal(conNombre, 3);
  }
});

test('se va de uno en uno: tira y se mueve quien menos uvas tiene, y luego el siguiente', (t) => {
  const s = setup(t, 5); const { gente, marc, tele, ve, hace, pasa } = s;
  marc({ type: 'empezar', desde: 0 }); marc({ type: 'saltar' });
  let rondas = 0; let n = 0;
  while (rondas < 4 && tele().fase !== 'fin') {
    assert.ok(++n < 20_000);
    const v = tele();
    if (v.fase === 'dados' && v.primero && !v.j[v.toca].tirada) {
      rondas += 1;
      const orden = [v.toca, ...v.cola]; const uvas = orden.map((id) => v.j[id].uvas);
      assert.equal(new Set(orden).size, 5);
      assert.deepEqual(uvas, [...uvas].sort((a, b) => a - b), 'de menos a más uvas');
      for (const [i, id] of orden.entries()) {
        while (tele().fase !== 'dados') pasa(200);
        assert.equal(tele().toca, id);
        assert.equal(tele().cola.length, 4 - i);
        for (const p of gente) { const e = ve(p); assert.equal(e.toca, id); assert.equal(e.faltan, Math.max(0, orden.indexOf(p.id) - i)); }
        // Los demás pueden aporrear el botón: solo cuenta quien tiene el turno.
        for (const p of gente) if (p.id !== id) hace(p, { type: 'tirar', dado: 'normal' });
        assert.equal(tele().j[id].tirada, null);
        hace(gente.find((p) => p.id === id), { type: 'tirar', dado: 'normal' });
        while (tele().fase === 'dados' && tele().toca === id) pasa(100);
        assert.deepEqual([tele().fase, tele().turno.id], ['turno', id]);
      }
    }
    if (['recuento', 'explica', 'resultado'].includes(v.fase)) marc({ type: 'saltar' });
    pasa(200);
  }
  assert.ok(rondas >= 3);
});

test('si a quien le toca se va o está sin conexión, la partida no se queda parada', (t) => {
  const s = setup(t, 4); const { room, gente, marc, tele, pasa } = s;
  marc({ type: 'empezar', desde: 0 }); marc({ type: 'saltar' });
  const [uno, dos] = [tele().toca, tele().cola[0]];
  room.setOnline(dos, false);
  room.leaveGame(uno);
  assert.deepEqual([tele().fase, tele().toca], ['dados', dos]);
  assert.ok(gente.some((p) => p.id === dos));
  pasa(3000);
  assert.deepEqual([tele().fase, tele().turno.id], ['turno', dos], 'a quien no está se le tira enseguida');
});
