// La Ruta de las Uvas: un viaje del pueblo a las campanadas de Barcelona con dados especiales.
// Todos lanzan a la vez, las fichas se mueven una tras otra en la tele y después
// juegan todos al minijuego. Cuando alguien llega a la meta queda una última ronda,
// que vale doble. Gana quien reúna más campanas; las uvas desempatan.
import { DADOS, ESPECIALES, MAPA, MEMES, META, PARADAS, SALIDAS } from './tablero-mapa.js';
import { MINIJUEGOS } from './tablero-minijuegos.js';

const PRECIO = 10; // uvas que cuesta una campana en una puerta
const MAX_COMPRA = 2; // campanas por puerta
const CAMBIO = 15; // al acabar, cada tantas uvas son otra campana
const LLEGADA = [3, 2, 1]; // campanas por llegar a la meta; del 3.º en adelante, 1
const MAX_RONDAS = 24; // por si nadie llega nunca
const UVAS_INICIO = 10;
const MAX_DADOS = 3;
const PREMIOS = [10, 7, 5, 4, 3, 2]; // uvas por puesto en el minijuego; del 6.º en adelante, 2
const PUNTOS_FINAL = [5, 3, 2]; // puntos para la clasificación general
export const T = { intro: 15_000, dados: 25_000, trasDados: 1600, explica: 14_000, cuenta: 3500, resultado: 7000, premio: 4200 };
export const FICHAS = ['💃', '🐂', '🍾', '🎸', '🥘', '🦐', '🐓', '👵', '🧀', '🌶️', '🥖', '🦔'];

const elige = (lista) => lista[Math.floor(Math.random() * lista.length)];
const barajar = (lista) => {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
};

export default {
  id: 'tablero',
  name: 'La Ruta de las Uvas',
  description: 'Un viaje lleno de memes del pueblo a las campanadas de Barcelona, con minijuegos para todos.',

  create({ players, addPoints, after }) {
    const fichas = new Map(); // id -> emoji
    let g = null; // partida en marcha; null mientras se espera
    let fase = 'espera'; // espera | intro | dados | turno | explica | mini | resultado | premios | fin
    let hasta = null; // cuándo se pasa solo a lo siguiente
    let reloj = null;
    let siguiente = null;
    let pausa = false;
    let mini = null; // { def, juego, t0, listos, ensayo }
    let resultado = null;
    let bolsa = []; // minijuegos por salir, para no repetir
    let serie = 0;

    const gente = () => players();
    const enLinea = () => gente().filter((p) => p.online).map((p) => p.id);
    const nombre = (id) => gente().find((p) => p.id === id)?.name ?? 'alguien';

    // Pasa a otra fase. `fn` se ejecuta al acabar el tiempo o cuando Marc salta.
    function pasar(nueva, ms, fn) {
      clearTimeout(reloj);
      fase = nueva;
      siguiente = fn ?? null;
      hasta = ms && fn ? Date.now() + ms : null;
      if (hasta) reloj = after(ms, fn);
    }

    function ponFicha(id) {
      if (fichas.has(id)) return;
      const usadas = new Set(fichas.values());
      fichas.set(id, elige(FICHAS.filter((f) => !usadas.has(f))) ?? FICHAS[0]);
    }

    /* ---------- Partida ---------- */
    const nuevo = (uvas, pos) => ({ uvas, campanas: 0, pos, llegada: 0, dados: [elige(ESPECIALES)], tirada: null, minis: 0, carbon: 0, atras: 0, memes: 0 });

    function empezar(desde) {
      const ids = gente().map((p) => p.id);
      if (ids.length < 2) return;
      g = { ronda: 0, final: 0, desde, llegados: 0, zonas: new Set([Math.floor(desde / 10)]), empuje: [], j: new Map(ids.map((id) => [id, nuevo(UVAS_INICIO, desde)])), orden: barajar(ids), turno: null, cola: [], mazo: [], fin: null };
      publicar();
      pasar('intro', T.intro, ronda); // la cámara recorre el camino
    }

    // La tele enseña los marcadores de antes del turno hasta que la ficha llega.
    function publicar() {
      g.visto = new Map([...g.j].map(([id, x]) => [id, { uvas: x.uvas, campanas: x.campanas, pos: x.pos, llegada: x.llegada, dados: [...x.dados] }]));
    }

    const ultima = () => g.final > 0 && g.ronda === g.final;

    function ronda() {
      g.ronda += 1;
      g.turno = null;
      for (const x of g.j.values()) x.tirada = null;
      if (g.ronda >= MAX_RONDAS && !g.final) g.final = g.ronda;
      // Quien va por detrás recibe un dado especial, para que nadie se descuelgue.
      g.empuje = [];
      if (g.ronda > 1) {
        const cola = [...g.j].filter(([, x]) => x.pos < META).sort((a, b) => a[1].pos - b[1].pos);
        const delante = Math.max(...[...g.j.values()].map((x) => x.pos));
        for (const [id, x] of cola.slice(0, g.j.size > 5 ? 2 : 1)) if (x.dados.length < MAX_DADOS && x.pos < delante) { x.dados.push(elige(ESPECIALES)); g.empuje.push(id); }
      }
      publicar();
      pasar('dados', pausa ? null : T.dados, aMover);
    }

    function tirar(id, dado, numero) {
      const x = g?.j.get(id);
      if (fase !== 'dados' || !x || x.tirada || !Object.hasOwn(DADOS, dado)) return;
      if (dado !== 'normal' && !x.dados.includes(dado)) return;
      const d = DADOS[dado];
      let caras;
      if (d.elegir) {
        if (!d.caras.includes(numero)) return;
        caras = [numero];
      } else caras = Array.from({ length: d.veces ?? 1 }, () => elige(d.caras));
      if (dado !== 'normal') x.dados.splice(x.dados.indexOf(dado), 1);
      x.tirada = { dado, caras, total: caras.reduce((a, b) => a + b, 0) };
      publicar();
      if (!pausa) revisarDados();
    }
    function revisarDados() {
      if (fase === 'dados' && enLinea().every((id) => !g.j.has(id) || g.j.get(id).tirada)) pasar('dados', T.trasDados, aMover);
    }

    function aMover() {
      for (const [id, x] of g.j) if (!x.tirada) tirar(id, 'normal');
      g.cola = g.orden.filter((id) => g.j.has(id));
      turno();
    }

    // Resuelve el turno entero de golpe y deja escrito qué se ve y cuándo.
    function turno() {
      if (g.turno) publicar();
      const id = g.cola.shift();
      if (!id) return aMinijuego();
      const x = g.j.get(id);
      if (!x) return turno();
      const ritmo = g.j.size > 5 ? 0.8 : 1;
      const pasos = []; // { t, a } la ficha llega a la casilla `a` en el momento t
      const avisos = []; // { t, tipo, texto, uvas: { id: cambio } }
      let t = 900 * ritmo;
      const { total, dado: tipo } = x.tirada;
      const salto = (total > 6 ? 190 : 260) * ritmo;
      const doble = ultima() ? 2 : 1;
      const avisa = (que, ms, mas = {}) => { avisos.push({ t: Math.round(t), tipo: que, ...mas }); t += ms * ritmo; };
      const cambia = (quien, n) => { const y = g.j.get(quien); const real = Math.max(-y.uvas, n); y.uvas += real; return real; };
      const desde = g.visto.get(id).pos;

      // En cada puerta se compran campanas, y quien abre una zona la presenta.
      const puerta = (pos) => {
        const z = pos / 10;
        if (!g.zonas.has(z)) { g.zonas.add(z); avisa('zona', 2300, { z }); }
        const n = Math.min(MAX_COMPRA, Math.floor(x.uvas / PRECIO));
        if (n) { cambia(id, -n * PRECIO); x.campanas += n; avisa('campana', 2300, { n, de: pos, uvas: { [id]: -n * PRECIO } }); } else avisa('pobre', 1200, { faltan: PRECIO - x.uvas });
      };
      const llega = () => {
        x.llegada = ++g.llegados;
        const n = LLEGADA[x.llegada - 1] ?? LLEGADA.at(-1);
        x.campanas += n;
        const primera = !g.final;
        if (primera) g.final = g.ronda + 1;
        avisa('llega', primera ? 4800 : 2800, { n, puesto: x.llegada, primera });
      };
      // Para los viajes que no son del dado: compra en las puertas que se salta hacia delante.
      const viaja = (n) => {
        const antes = x.pos;
        x.pos = Math.min(META, Math.max(g.desde, x.pos + n));
        x.atras += Math.max(0, antes - x.pos);
        return () => { for (let p = antes + 1; p <= x.pos; p++) if (MAPA[p] === 'puerta') puerta(p); if (x.pos === META) llega(); };
      };

      if (x.pos === META) {
        // Ya ha llegado a la plaza: lo que saque son uvas.
        avisa('campeando', 1500, { uvas: { [id]: cambia(id, total) } });
      } else {
        if (total === 6 || total === 7) avisa('seis', 1000, { uvas: { [id]: cambia(id, 2) } });
        if (tipo === 'oro') avisa('oro', 700, { uvas: { [id]: cambia(id, total) } });
        for (let i = 0; i < total && x.pos < META; i++) {
          x.pos += 1;
          t += salto;
          pasos.push({ t: Math.round(t), a: x.pos });
          if (tipo === 'ladron') {
            const pillados = [...g.j].filter(([otro, y]) => otro !== id && y.pos === x.pos && x.pos < META && y.uvas > 0);
            if (pillados.length) {
              const uvas = {};
              for (const [otro] of pillados) { uvas[otro] = cambia(otro, -2); uvas[id] = (uvas[id] ?? 0) - uvas[otro]; }
              cambia(id, uvas[id]);
              avisa('ladron', 800, { uvas });
            }
          }
          if (MAPA[x.pos] === 'puerta') puerta(x.pos);
        }
        t += 250 * ritmo;
        const casilla = MAPA[x.pos];
        if (casilla === 'meta') llega();
        if (casilla === 'uva') avisa('uva', 1000, { uvas: { [id]: cambia(id, 3 * doble) } });
        if (casilla === 'carbon') { x.carbon += 1; avisa('carbon', 1200, { uvas: { [id]: cambia(id, -3 * doble) } }); }
        if (casilla === 'dado') {
          if (x.dados.length < MAX_DADOS) { const d = elige(ESPECIALES); x.dados.push(d); avisa('dado', 1600, { dado: d }); } else avisa('uva', 1000, { uvas: { [id]: cambia(id, 4) } });
        }
        if (casilla === 'tren') {
          const otra = MAPA.indexOf('tren', x.pos + 1);
          if (otra > 0) { const sigue = viaja(otra - x.pos); avisa('tren', 2600, { a: x.pos }); sigue(); } else avisa('retraso', 1900, { uvas: { [id]: cambia(id, 5) } });
        }
        if (casilla === 'meme' || Object.hasOwn(PARADAS, casilla)) {
          x.memes += 1;
          const uvas = {};
          const suma = (quien, n) => { const real = cambia(quien, n); uvas[quien] = (uvas[quien] ?? 0) + real; return real; };
          const mas = {};
          let sigue = null;
          const otros = () => [...g.j.keys()].filter((o) => o !== id);
          const j = {
            uvas: () => x.uvas,
            dar: (n) => suma(id, n),
            pedir: (n) => { for (const o of otros()) { if (n > 0) suma(id, -suma(o, -n)); else suma(o, -suma(id, n)); } },
            todos: (n) => { for (const o of g.j.keys()) suma(o, n); },
            pareja: (n) => { const o = elige(otros()); if (!o) return null; suma(id, n); suma(o, n); return nombre(o); },
            robar: (n) => {
              const [o] = elige([...g.j].filter(([o2, y]) => o2 !== id && y.uvas > 0).sort((a, b) => b[1].uvas - a[1].uvas).slice(0, 3)) ?? [];
              if (!o) return null;
              const real = -suma(o, -n);
              suma(id, real);
              return { n: real, quien: nombre(o) };
            },
            mover: (n) => { sigue = viaja(n); mas.a = x.pos; },
            cambiar: () => {
              const o = elige(otros().filter((o2) => g.j.get(o2).pos !== x.pos && g.j.get(o2).pos < META));
              if (!o) return null;
              const y = g.j.get(o);
              [x.pos, y.pos] = [y.pos, x.pos];
              Object.assign(mas, { a: x.pos, otros: { [o]: y.pos }, aire: true });
              return nombre(o);
            },
            // Vuelta a la última puerta. Devuelve cuántas casillas son.
            volver: () => { const antes = x.pos; const n = antes % 10; if (n) { sigue = viaja(-n); mas.a = x.pos; } return antes - x.pos; },
            // Todos los que siguen en camino pasan al sitio del siguiente.
            girar: () => {
              const rueda = [...g.j].filter(([, y]) => y.pos < META).sort((a, b) => a[1].pos - b[1].pos);
              if (new Set(rueda.map(([, y]) => y.pos)).size < 2) return false;
              const sitios = rueda.map(([, y]) => y.pos);
              mas.otros = {};
              rueda.forEach(([o, y], i) => { y.pos = sitios[(i + 1) % sitios.length]; if (o === id) mas.a = y.pos; else mas.otros[o] = y.pos; });
              mas.a = x.pos; mas.aire = true;
              return true;
            },
            // Quien esté a menos de `radio` casillas retrocede `n`. Devuelve cuántas personas corren.
            asusta: (n, radio) => {
              const aqui = x.pos; mas.otros = {};
              for (const [o, y] of g.j) if (o !== id && y.pos < META && Math.abs(y.pos - aqui) <= radio) { const antes = y.pos; y.pos = Math.max(g.desde, antes - n); y.atras += antes - y.pos; mas.otros[o] = y.pos; }
              sigue = viaja(-n); mas.a = x.pos;
              return 1 + Object.keys(mas.otros).length;
            },
            dado: () => { if (x.dados.length < MAX_DADOS) { mas.dado = elige(ESPECIALES); x.dados.push(mas.dado); } else suma(id, 4); },
            campana: () => { x.campanas += 1; mas.gratis = true; },
          };
          let titulo;
          let texto;
          if (casilla === 'meme') {
            if (!g.mazo.length) g.mazo = barajar(MEMES.flatMap((s) => Array(s.veces).fill(s)));
            const carta = g.mazo.pop();
            titulo = carta.t; texto = carta.hace(j);
          } else texto = PARADAS[casilla](j);
          avisa('meme', 4200, { en: casilla, titulo, texto, uvas, ...mas });
          sigue?.();
        }
      }
      g.turno = { n: ++serie, id, tirada: x.tirada, desde, t0: Date.now(), pasos, avisos, quedan: g.cola.length };
      pasar('turno', Math.round(t + 250), turno);
    }

    /* ---------- Minijuegos ---------- */
    function sacarMini(n) {
      if (ultima()) return 'uvas'; // el viaje siempre acaba con las doce uvas
      const vale = (id) => id !== 'uvas' && MINIJUEGOS.get(id).min <= n;
      if (!bolsa.some(vale)) {
        const previo = mini?.def.id;
        bolsa = barajar([...MINIJUEGOS.keys()]);
        if (bolsa.at(-1) === previo) bolsa.unshift(bolsa.pop());
      }
      const i = bolsa.findLastIndex(vale);
      return bolsa.splice(i, 1)[0];
    }

    function aMinijuego() {
      if (g) g.turno = null;
      explicar(sacarMini(enLinea().length || 1), false);
    }

    function explicar(id, ensayo) {
      mini = { def: MINIJUEGOS.get(id), juego: null, t0: null, listos: new Set(), ensayo, ids: [] };
      resultado = null;
      pasar('explica', T.explica, jugar);
    }

    function jugar() {
      const este = mini;
      este.t0 = Date.now() + T.cuenta;
      este.ids = gente().map((p) => p.id).filter((id) => !g || g.j.has(id));
      let acabando = false;
      const vivo = (fn) => () => { if (mini === este && fase === 'mini') fn(); };
      este.juego = este.def.crear({
        ids: este.ids, t0: este.t0, ahora: () => Date.now(), azar: Math.random,
        dentro: () => { const on = new Set(enLinea()); return este.ids.filter((id) => on.has(id)); },
        // Durante la cuenta atrás los plazos se cuentan desde t0.
        luego: (ms, fn) => after(Math.max(0, este.t0 - Date.now()) + ms, vivo(fn)),
        acabar: (ms = 900) => { if (acabando) return; acabando = true; pasar('mini', ms, repartir); },
      });
      pasar('mini', T.cuenta + este.def.ms, repartir);
    }

    function repartir() {
      const puntos = [...mini.juego.puntos()].filter(([id]) => mini.ids.includes(id));
      const jugaron = puntos.filter(([, n]) => n !== null).sort((a, b) => b[1] - a[1]);
      const doble = g && ultima() ? 2 : 1;
      const lista = puntos.map(([id, n]) => {
        if (n === null) return { id, puesto: null, uvas: 0 };
        const puesto = jugaron.findIndex(([, m]) => m === n) + 1; // los empatados comparten puesto
        const uvas = mini.def.equipos ? (puesto === 1 ? 6 : 2) : PREMIOS[puesto - 1] ?? 2;
        return { id, puesto, uvas: uvas * doble };
      }).sort((a, b) => (a.puesto ?? 99) - (b.puesto ?? 99));
      if (g && !mini.ensayo) {
        for (const r of lista) {
          const x = g.j.get(r.id);
          if (!x) continue;
          x.uvas += r.uvas;
          if (r.puesto === 1) x.minis += 1;
        }
        // El orden del minijuego decide quién mueve antes en la ronda siguiente.
        g.orden = [...lista.map((r) => r.id), ...g.orden.filter((id) => !lista.some((r) => r.id === id))];
        publicar();
      }
      resultado = { id: mini.def.id, lista, doble: doble > 1, ensayo: mini.ensayo, final: mini.juego.final?.() ?? null };
      pasar('resultado', T.resultado, () => {
        if (mini.ensayo) return volver();
        if (ultima()) return premios();
        ronda();
      });
    }

    function volver() { mini = null; resultado = null; g = null; pasar('espera'); }

    /* ---------- Final ---------- */
    function premios() {
      const mejor = (clave) => {
        const m = Math.max(...[...g.j.values()].map((x) => x[clave]));
        return m > 0 ? [...g.j].filter(([, x]) => x[clave] === m).map(([id]) => id) : [];
      };
      g.premios = barajar([
        { tipo: 'minis', ids: mejor('minis') },
        { tipo: 'carbon', ids: mejor('carbon') },
        { tipo: 'atras', ids: mejor('atras') },
        { tipo: 'memes', ids: mejor('memes') },
      ].filter((p) => p.ids.length)).slice(0, 2);
      // Lo primero, cambiar las uvas que han sobrado.
      const cambios = [...g.j].map(([id, x]) => [id, Math.floor(x.uvas / CAMBIO)]).filter(([, n]) => n > 0);
      if (cambios.length) g.premios.unshift({ tipo: 'cambio', ids: cambios.map(([id]) => id), n: Object.fromEntries(cambios) });
      g.visibles = 0;
      const abre = () => {
        if (g.visibles >= g.premios.length) return final();
        const p = g.premios[g.visibles];
        for (const id of p.ids) if (g.j.has(id)) { const x = g.j.get(id); const n = p.n?.[id] ?? 1; x.campanas += n; if (p.n) x.uvas -= n * CAMBIO; }
        g.visibles += 1;
        publicar();
        pasar('premios', T.premio, abre);
      };
      pasar('premios', 2600, abre);
    }

    function final() {
      const orden = [...g.j].sort(([, a], [, b]) => b.campanas - a.campanas || b.uvas - a.uvas);
      const igual = (a, b) => a.campanas === b.campanas && a.uvas === b.uvas;
      g.fin = orden.map(([id, x]) => {
        const puesto = orden.findIndex(([, y]) => igual(x, y)) + 1;
        const puntos = PUNTOS_FINAL[puesto - 1] ?? 0;
        if (puntos) addPoints(id, puntos);
        return { id, puesto, puntos };
      });
      pasar('fin');
    }

    /* ---------- Lo que ve cada pantalla ---------- */
    const miniBase = () => ({ id: mini.def.id, t0: mini.t0, fin: hasta, ensayo: mini.ensayo });

    return {
      onJoin(id) {
        ponFicha(id);
        if (!g || g.j.has(id) || g.fin) return;
        // Quien llega tarde empieza con las uvas medias de los demás.
        const media = [...g.j.values()].reduce((s, x) => s + x.uvas, 0) / (g.j.size || 1);
        // …y a la altura del que va el último.
        const pos = Math.min(META - 1, ...[...g.j.values()].map((x) => x.pos));
        g.j.set(id, nuevo(Math.round(media), pos));
        g.orden.push(id);
        publicar();
      },
      onLeave(id) {
        fichas.delete(id);
        if (!g) return;
        g.j.delete(id);
        g.visto.delete(id);
        if (g.j.size < 2) { clearTimeout(reloj); volver(); } else if (!pausa) revisarDados();
      },
      onEnd() { clearTimeout(reloj); },

      onAction(who, a) {
        if (who.isAdmin) {
          if (a.type === 'empezar' && fase === 'espera' && SALIDAS.includes(a.desde)) empezar(a.desde);
          if (a.type === 'ensayo' && fase === 'espera' && MINIJUEGOS.has(a.mini) && gente().length >= MINIJUEGOS.get(a.mini).min) explicar(a.mini, true);
          if (a.type === 'saltar' && siguiente && fase !== 'mini') { clearTimeout(reloj); siguiente(); }
          if (a.type === 'pausa' && g && !g.fin) {
            pausa = a.on === true;
            if (fase === 'dados') { clearTimeout(reloj); hasta = null; if (!pausa) { pasar('dados', T.dados, aMover); revisarDados(); } }
          }
          if (a.type === 'volver' && (fase === 'fin' || mini?.ensayo)) volver();
          return;
        }
        if (a.type === 'ficha' && fase === 'espera' && FICHAS.includes(a.ficha) && ![...fichas.values()].includes(a.ficha)) fichas.set(who.id, a.ficha);
        if (a.type === 'tirar') tirar(who.id, a.dado, a.numero);
        if (a.type === 'listo' && fase === 'explica' && !mini.listos.has(who.id)) {
          mini.listos.add(who.id);
          if (enLinea().every((id) => mini.listos.has(id))) pasar('explica', 500, jugar);
        }
        if (a.type === 'mini' && fase === 'mini' && mini.ids.includes(who.id)) mini.juego.accion(who.id, a);
      },

      view(viewer) {
        for (const p of gente()) ponFicha(p.id);
        const base = {
          fase, hasta, ficha: Object.fromEntries(fichas),
          ...(g && { ronda: g.ronda, ultima: ultima(), precio: PRECIO, meta: META }),
          ...(mini && { mini: miniBase() }),
          ...(resultado && fase === 'resultado' && { resultado }),
          ...(g?.fin && { fin: g.fin }),
        };
        const datos = (id) => { const v = g.visto.get(id); return v && { ...v, tirada: g.j.get(id)?.tirada ?? null }; };
        if (viewer === null) {
          return {
            ...base, wide: fase !== 'espera', pausa, mapa: MAPA, opciones: SALIDAS, minijuegos: [...MINIJUEGOS.values()].map(({ id, min }) => ({ id, min })),
            ...(g && { j: Object.fromEntries([...g.j.keys()].map((id) => [id, datos(id)])), orden: g.orden, desde: g.desde, empuje: g.empuje, cambio: CAMBIO, turno: fase === 'turno' ? g.turno : null }),
            ...(mini && { listos: [...mini.listos], juego: fase === 'mini' || fase === 'resultado' ? mini.juego.tele() : null }),
            ...(g?.premios && (fase === 'premios' || fase === 'fin') && { premios: g.premios.slice(0, g.visibles) }),
          };
        }
        return {
          ...base, fichas: FICHAS,
          ...(g && { yo: datos(viewer) ?? null, caras: DADOS, turno: fase === 'turno' ? { n: g.turno.n, id: g.turno.id, faltan: g.cola.indexOf(viewer) + 1 } : null }),
          ...(mini && { listo: mini.listos.has(viewer), juego: fase === 'mini' && mini.ids.includes(viewer) ? mini.juego.movil(viewer) : null }),
          ...(g?.premios && fase === 'premios' && { premios: g.premios.slice(0, g.visibles) }),
        };
      },
    };
  },
};
