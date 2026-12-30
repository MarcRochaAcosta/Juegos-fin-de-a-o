// La Ruta de las Uvas: tablero con dados especiales y un minijuego por ronda.
// Todos lanzan a la vez, las fichas se mueven una tras otra en la tele y después
// juegan todos al minijuego. Gana quien reúna más campanas; las uvas desempatan.
import { DADOS, ESPECIALES, MAPA, SUERTE } from './tablero-mapa.js';
import { MINIJUEGOS } from './tablero-minijuegos.js';

export const RONDAS = [5, 8, 12];
const PRECIO = 12; // uvas que cuesta una campana
const UVAS_INICIO = 10;
const MAX_DADOS = 3;
const PREMIOS = [10, 7, 5, 4, 3, 2]; // uvas por puesto en el minijuego; del 6.º en adelante, 2
const PUNTOS_FINAL = [5, 3, 2]; // puntos para la clasificación general
export const T = { dados: 25_000, trasDados: 1600, explica: 14_000, cuenta: 3500, resultado: 7000, premio: 4200 };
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
  description: 'Tablero con dados especiales y minijuegos para todos.',

  create({ players, addPoints, after }) {
    const fichas = new Map(); // id -> emoji
    let g = null; // partida en marcha; null mientras se espera
    let fase = 'espera'; // espera | dados | turno | explica | mini | resultado | premios | fin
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
    const nuevo = (uvas) => ({ uvas, campanas: 0, pos: 0, dados: [elige(ESPECIALES)], tirada: null, minis: 0, carbon: 0, pasos: 0 });

    function empezar(rondas) {
      const ids = gente().map((p) => p.id);
      if (ids.length < 2) return;
      g = { ronda: 0, rondas, j: new Map(ids.map((id) => [id, nuevo(UVAS_INICIO)])), orden: barajar(ids), campanas: [], turno: null, cola: [], mazo: [], fin: null };
      // Con mucha gente hay dos campanas a la vez, para que haya para todos.
      for (let i = 0; i < (ids.length > 5 ? 2 : 1); i++) g.campanas.push(sitioCampana());
      publicar();
      ronda();
    }

    function sitioCampana(evita = null) {
      const lejos = (a, b) => Math.min((a - b + MAPA.length) % MAPA.length, (b - a + MAPA.length) % MAPA.length);
      const libres = MAPA.map((_, i) => i).filter((i) => i > 0 && MAPA[i] === 'uva' && !g.campanas.includes(i) && (evita === null || lejos(i, evita) > 5) && g.campanas.every((c) => lejos(c, i) > 4));
      return elige(libres.length ? libres : [3, 11, 16].filter((i) => !g.campanas.includes(i)));
    }

    // La tele enseña los marcadores de antes del turno hasta que la ficha llega.
    function publicar() {
      g.visto = { campanas: [...g.campanas], j: new Map([...g.j].map(([id, x]) => [id, { uvas: x.uvas, campanas: x.campanas, pos: x.pos, dados: [...x.dados] }])) };
    }

    const ultima = () => g.ronda === g.rondas;

    function ronda() {
      g.ronda += 1;
      g.turno = null;
      for (const x of g.j.values()) x.tirada = null;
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
      const salto = (x.tirada.total > 6 ? 170 : 250) * ritmo;
      const doble = ultima() ? 2 : 1;
      const avisa = (tipo, ms, mas = {}) => { avisos.push({ t: Math.round(t), tipo, ...mas }); t += ms * ritmo; };
      const cambia = (quien, n) => { const y = g.j.get(quien); const real = Math.max(-y.uvas, n); y.uvas += real; return real; };

      if (x.tirada.dado === 'oro') avisa('oro', 700, { uvas: { [id]: cambia(id, x.tirada.total) } });
      for (let i = 0; i < x.tirada.total; i++) {
        x.pos = (x.pos + 1) % MAPA.length;
        x.pasos += 1;
        t += salto;
        pasos.push({ t: Math.round(t), a: x.pos });
        if (x.pos === 0) avisa('sol', 600, { uvas: { [id]: cambia(id, 5) } });
        if (x.tirada.dado === 'ladron') {
          const pillados = [...g.j].filter(([otro, y]) => otro !== id && y.pos === x.pos && y.uvas > 0);
          if (pillados.length) {
            const uvas = {};
            for (const [otro] of pillados) { uvas[otro] = cambia(otro, -2); uvas[id] = (uvas[id] ?? 0) - uvas[otro]; }
            cambia(id, uvas[id]);
            avisa('ladron', 800, { uvas });
          }
        }
        const c = g.campanas.indexOf(x.pos);
        if (c >= 0 && x.uvas >= PRECIO) {
          cambia(id, -PRECIO);
          x.campanas += 1;
          g.campanas[c] = -1;
          g.campanas[c] = sitioCampana(x.pos);
          avisa('campana', 2600, { uvas: { [id]: -PRECIO }, de: x.pos, a: g.campanas[c] });
        } else if (c >= 0) avisa('pobre', 1100, { faltan: PRECIO - x.uvas });
      }
      t += 250 * ritmo;
      const casilla = MAPA[x.pos];
      if (casilla === 'uva') avisa('uva', 1000, { uvas: { [id]: cambia(id, 3 * doble) } });
      if (casilla === 'carbon') { x.carbon += 1; avisa('carbon', 1100, { uvas: { [id]: cambia(id, -3 * doble) } }); }
      if (casilla === 'dado') {
        if (x.dados.length < MAX_DADOS) { const d = elige(ESPECIALES); x.dados.push(d); avisa('dado', 1500, { dado: d }); } else avisa('uva', 1000, { uvas: { [id]: cambia(id, 4) } });
      }
      if (casilla === 'cunado') {
        const ricos = [...g.j].filter(([otro, y]) => otro !== id && y.uvas > 0).sort((a, b) => b[1].uvas - a[1].uvas).slice(0, 3);
        if (ricos.length) {
          const [otro] = elige(ricos);
          const n = -cambia(otro, -5);
          cambia(id, n);
          avisa('cunado', 2400, { texto: `Tu cuñado le saca ${n} ${n === 1 ? 'uva' : 'uvas'} a ${nombre(otro)} y te las da.`, uvas: { [otro]: -n, [id]: n } });
        } else avisa('cunado', 1600, { texto: 'Tu cuñado viene a pedir, pero nadie tiene uvas.' });
      }
      if (casilla === 'ave') {
        x.pos = MAPA.findIndex((c, i) => c === 'ave' && i !== x.pos);
        avisa('ave', 1700, { a: x.pos });
      }
      if (casilla === 'suerte') {
        const uvas = {};
        const suma = (quien, n) => { const real = cambia(quien, n); uvas[quien] = (uvas[quien] ?? 0) + real; return real; };
        const mas = {};
        const otros = () => [...g.j.keys()].filter((o) => o !== id);
        if (!g.mazo.length) g.mazo = barajar(SUERTE.flatMap((s) => Array(s.veces).fill(s)));
        const texto = g.mazo.pop().hace({
          dar: (n) => suma(id, n),
          pedir: (n) => { for (const o of otros()) { if (n > 0) suma(id, -suma(o, -n)); else suma(o, -suma(id, n)); } },
          todos: (n) => { for (const o of g.j.keys()) suma(o, n); },
          mover: (n) => { x.pos = (x.pos + n + MAPA.length) % MAPA.length; mas.a = x.pos; },
          cambiar: () => {
            const o = elige(otros().filter((o2) => g.j.get(o2).pos !== x.pos));
            if (!o) return null;
            const y = g.j.get(o);
            [x.pos, y.pos] = [y.pos, x.pos];
            Object.assign(mas, { a: x.pos, otro: o, otroA: y.pos });
            return nombre(o);
          },
          dado: () => { if (x.dados.length < MAX_DADOS) { mas.dado = elige(ESPECIALES); x.dados.push(mas.dado); } else suma(id, 4); },
          campana: () => { x.campanas += 1; mas.gratis = true; },
        });
        avisa('suerte', 3600, { texto, uvas, ...mas });
      }
      g.turno = { n: ++serie, id, tirada: x.tirada, desde: g.visto.j.get(id).pos, t0: Date.now(), pasos, avisos, quedan: g.cola.length };
      pasar('turno', Math.round(t + 250), turno);
    }

    /* ---------- Minijuegos ---------- */
    function sacarMini(n) {
      const vale = (id) => MINIJUEGOS.get(id).min <= n;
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
        { tipo: 'pasos', ids: mejor('pasos') },
      ].filter((p) => p.ids.length)).slice(0, 2);
      g.visibles = 0;
      const abre = () => {
        if (g.visibles >= g.premios.length) return final();
        for (const id of g.premios[g.visibles].ids) if (g.j.has(id)) g.j.get(id).campanas += 1;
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
        g.j.set(id, nuevo(Math.round(media)));
        g.orden.push(id);
        publicar();
      },
      onLeave(id) {
        fichas.delete(id);
        if (!g) return;
        g.j.delete(id);
        g.visto.j.delete(id);
        if (g.j.size < 2) { clearTimeout(reloj); volver(); } else if (!pausa) revisarDados();
      },
      onEnd() { clearTimeout(reloj); },

      onAction(who, a) {
        if (who.isAdmin) {
          if (a.type === 'empezar' && fase === 'espera' && RONDAS.includes(a.rondas)) empezar(a.rondas);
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
          ...(g && { ronda: g.ronda, rondas: g.rondas, precio: PRECIO }),
          ...(mini && { mini: miniBase() }),
          ...(resultado && fase === 'resultado' && { resultado }),
          ...(g?.fin && { fin: g.fin }),
        };
        const datos = (id) => { const v = g.visto.j.get(id); return v && { ...v, tirada: g.j.get(id)?.tirada ?? null }; };
        if (viewer === null) {
          return {
            ...base, wide: fase !== 'espera', pausa, mapa: MAPA, opciones: RONDAS, minijuegos: [...MINIJUEGOS.values()].map(({ id, min }) => ({ id, min })),
            ...(g && { j: Object.fromEntries([...g.j.keys()].map((id) => [id, datos(id)])), orden: g.orden, campanas: g.visto.campanas, turno: fase === 'turno' ? g.turno : null }),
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
