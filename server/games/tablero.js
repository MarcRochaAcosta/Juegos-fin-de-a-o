// La Ruta de las Uvas: un viaje del pueblo a las campanadas de Barcelona con dados especiales.
// Se va de uno en uno, de quien menos uvas tiene a quien más: tira, se mueve, se ve qué le
// toca y pasa al siguiente. Después juegan todos al minijuego. Cuando alguien llega a la meta queda una última ronda,
// que vale doble. Gana quien reúna más campanas; las uvas desempatan.
import { DADOS, ESPECIALES, LOCAS, MAPA, MEMES, META, PARADAS, RETOS, RULETA, SALIDAS } from './tablero-mapa.js';
import { MINIJUEGOS } from './tablero-minijuegos.js';

const PRECIO = 10; // uvas que cuesta una campana en una puerta
const MAX_COMPRA = 2; // campanas por puerta
const CAMBIO = 15; // al acabar, cada tantas uvas son otra campana
const LLEGADA = [3, 2, 1]; // campanas por llegar a la meta; del 3.º en adelante, 1
const MAX_RONDAS = 34; // por si nadie llega nunca
const UVAS_INICIO = 10;
const MAX_DADOS = 3;
const PREMIOS = [10, 7, 5, 4, 3, 2]; // uvas por puesto en el minijuego; del 6.º en adelante, 2
const RACHA = 3; // uvas de más por ganar minijuegos seguidos, por cada uno
const RETO = { uvas: 8, tragos: 2 }; // lo que se gana por hacerlo y lo que se bebe por no hacerlo
// Puntos para la clasificación general, por puesto: cuanto más larga es la ruta, más da.
export const PUNTOS_FINAL = { 0: [15, 11, 8, 6, 5, 4, 3, 2], 20: [10, 7, 5, 4, 3, 2], 50: [6, 4, 3, 2] }; // al resto, 1
// Cuánto se alarga todo lo que hay que leer o entender.
export const RITMOS = { tranquilo: 1.5, rapido: 1 };
export const T = { intro: 15_000, dados: 11_000, trasDados: 350, ausente: 2500, momento: 6200, cuenta: 3500, resultado: 7000, premio: 4200, retoElige: 14_000, retoVota: 8000, retoFin: 4200 };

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
    let g = null; // partida en marcha; null mientras se espera
    let fase = 'espera'; // espera | intro | dados | turno | reto | recuento | momento | explica | mini | resultado | premios | fin
    let hasta = null; // cuándo se pasa solo a lo siguiente
    let reloj = null;
    let siguiente = null;
    let pausa = false;
    let parado = null; // lo que viene ahora, si la pausa lo ha dejado esperando
    let dura = null; // lo que dura la fase entera, para los relojes de la tele
    let ritmoId = 'tranquilo';
    const lento = (ms) => Math.round(ms * RITMOS[ritmoId]);
    let mini = null; // { def, juego, t0, listos, ensayo }
    let resultado = null;
    let bolsa = []; // minijuegos por salir, para no repetir
    let serie = 0;
    let retos = []; // por salir: no se repite ninguno hasta que hayan salido todos
    let locas = [];

    const gente = () => players();
    const enLinea = () => gente().filter((p) => p.online).map((p) => p.id);
    const nombre = (id) => gente().find((p) => p.id === id)?.name ?? 'alguien';

    // Pasa a otra fase. `fn` se ejecuta al acabar el tiempo o cuando Marc salta.
    function pasar(nueva, ms, fn) {
      clearTimeout(reloj);
      fase = nueva;
      siguiente = fn ?? null;
      parado = null;
      dura = ms && fn ? ms : null;
      hasta = dura && Date.now() + ms;
      // Con la pausa puesta se acaba lo que está en marcha y ahí se espera. Un minijuego no se puede parar.
      if (hasta) reloj = after(ms, () => { if (pausa && nueva !== 'mini') { parado = fn; hasta = null; } else fn(); });
    }

    /* ---------- Partida ---------- */
    const nuevo = (uvas, pos) => ({ uvas, campanas: 0, pos, llegada: 0, dados: [elige(ESPECIALES)], tirada: null, minis: 0, carbon: 0, atras: 0, memes: 0, tragos: 0, agua: 0, media: false, racha: 0 });

    function empezar(desde) {
      const ids = gente().map((p) => p.id);
      if (ids.length < 2) return;
      pausa = false;
      g = { ronda: 0, final: 0, desde, llegados: 0, zonas: new Set([Math.floor(desde / 10)]), empuje: [], j: new Map(ids.map((id) => [id, nuevo(UVAS_INICIO, desde)])), orden: barajar(ids), turno: null, cola: [], mazo: [], fin: null, loca: null, reto: null };
      publicar();
      pasar('intro', T.intro, ronda); // la cámara recorre el camino
    }

    // La tele enseña los marcadores de antes del turno hasta que la ficha llega.
    function publicar() {
      g.visto = new Map([...g.j].map(([id, x]) => [id, { uvas: x.uvas, campanas: x.campanas, pos: x.pos, llegada: x.llegada, dados: [...x.dados], tragos: x.tragos, agua: x.agua, media: x.media, racha: x.racha }]));
    }

    // Un castigo de beber. El vaso de agua te libra de uno; con barra lliure van dobles.
    // Devuelve cuántos tragos tocan de verdad.
    function beber(id, n) {
      const x = g.j.get(id);
      if (x.agua) { x.agua -= 1; return 0; }
      const real = g.loca === 'barra' ? n * 2 : n;
      x.tragos += real;
      return real;
    }

    const ultima = () => g.final > 0 && g.ronda === g.final;

    function ronda() {
      g.ronda += 1;
      g.turno = null; g.toca = null;
      for (const x of g.j.values()) x.tirada = null;
      if (g.ronda >= MAX_RONDAS && !g.final) g.final = g.ronda;
      // Quien va por detrás recibe un dado especial, para que nadie se descuelgue.
      g.empuje = [];
      if (g.ronda > 1) {
        const cola = [...g.j].filter(([, x]) => x.pos < META).sort((a, b) => a[1].pos - b[1].pos);
        const delante = Math.max(...[...g.j.values()].map((x) => x.pos));
        for (const [id, x] of cola.slice(0, g.j.size > 5 ? 2 : 1)) if (x.dados.length < MAX_DADOS && x.pos < delante) { x.dados.push(elige(ESPECIALES)); g.empuje.push(id); }
      }
      // Cada tres rondas, una con reglas propias.
      g.loca = null;
      if (g.ronda % 3 === 2 && !ultima()) {
        if (!locas.length) locas = barajar(LOCAS);
        g.loca = locas.pop();
        if (g.loca === 'lluvia') for (const x of g.j.values()) x.uvas += 5;
      }
      publicar();
      g.antes = new Map([...g.j].map(([id, x]) => [id, { uvas: x.uvas, campanas: x.campanas, tragos: x.tragos }]));
      // El orden queda fijado al empezar la ronda. A igualdad de uvas, como quedasteis en el minijuego.
      g.cola = g.orden.filter((id) => g.j.has(id)).sort((a, b) => g.j.get(a).uvas - g.j.get(b).uvas);
      g.primero = g.cola[0];
      g.inicio = Date.now();
      leToca();
    }

    // Pasa el turno: a quien le toca se le enciende el dado en el móvil.
    function leToca() {
      publicar();
      g.turno = null;
      g.toca = g.cola.shift() ?? null;
      if (!g.toca) return aMinijuego();
      if (!g.j.has(g.toca)) return leToca();
      esperaDado();
    }
    function esperaDado() {
      const presenta = g.toca === g.primero ? 1500 + (g.loca ? 3500 : 0) : 0;
      pasar('dados', pausa ? null : enLinea().includes(g.toca) ? lento(T.dados) + presenta : T.ausente + presenta, lanzaYa);
    }
    // Se acaba el tiempo, o Marc no quiere esperar más: sale un dado normal.
    function lanzaYa() {
      if (!g.j.get(g.toca)?.tirada) tirar(g.toca, 'normal');
      turno();
    }

    function tirar(id, dado, numero) {
      const x = g?.j.get(id);
      if (fase !== 'dados' || !x || id !== g.toca || x.tirada || !Object.hasOwn(DADOS, dado)) return;
      if (dado !== 'normal' && !x.dados.includes(dado)) return;
      const d = DADOS[dado];
      let caras;
      if (d.elegir) {
        if (!d.caras.includes(numero)) return;
        caras = [numero];
      } else caras = Array.from({ length: d.veces ?? 1 }, () => elige(d.caras));
      if (dado !== 'normal') x.dados.splice(x.dados.indexOf(dado), 1);
      const suma = caras.reduce((a, b) => a + b, 0);
      const mas = g.loca === 'turbo' ? 3 : 0;
      x.tirada = { dado, caras, total: (x.media ? Math.ceil(suma / 2) : suma) + mas, ...(x.media && { media: true }), ...(mas && { mas }) };
      x.media = false;
      publicar();
      // Al empezar la ronda se deja leer lo que se anuncia, aunque alguien tire enseguida.
      if (!pausa) pasar('dados', Math.max(lento(T.trasDados), g.inicio + (g.loca ? 4200 : 1500) - Date.now()), turno);
    }

    // Resuelve el turno entero de golpe y deja escrito qué se ve y cuándo.
    function turno() {
      const id = g.toca;
      const x = g.j.get(id);
      if (!x) return leToca();
      const ritmo = (g.j.size > 5 ? 0.8 : 1) * RITMOS[ritmoId];
      const pasos = []; // { t, a } la ficha llega a la casilla `a` en el momento t
      const avisos = []; // { t, tipo, texto, uvas: { id: cambio } }
      let t = 1500 * ritmo; // primero se ve a quién le toca y qué ha sacado
      const { total, dado: tipo } = x.tirada;
      const salto = (total > 6 ? 200 : 270) * ritmo;
      const doble = ultima() ? 2 : 1;
      const avisa = (que, ms, mas = {}) => { const largo = Math.round(ms * ritmo); avisos.push({ t: Math.round(t), tipo: que, ms: largo, ...mas }); t += largo; };
      // Lo que se tarda en leer un texto en la tele, aunque seáis muchos.
      const leer = (texto) => Math.max(3600, 1100 + texto.length * 38) * RITMOS[ritmoId] / ritmo;
      const cambia = (quien, n) => { const y = g.j.get(quien); const real = Math.max(-y.uvas, n); y.uvas += real; return real; };
      const desde = g.visto.get(id).pos;

      // En cada puerta se compran campanas, y quien abre una zona la presenta.
      const puerta = (pos) => {
        const z = pos / 10;
        if (!g.zonas.has(z)) { g.zonas.add(z); avisa('zona', 2600, { z }); }
        const n = Math.min(MAX_COMPRA, Math.floor(x.uvas / PRECIO));
        if (n) { cambia(id, -n * PRECIO); x.campanas += n; avisa('campana', 2600, { n, de: pos, uvas: { [id]: -n * PRECIO } }); } else avisa('pobre', 1700, { faltan: PRECIO - x.uvas });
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
        avisa('campeando', 1800, { uvas: { [id]: cambia(id, total) } });
      } else {
        if (total === 6 || total === 7) avisa('seis', 1300, { uvas: { [id]: cambia(id, 2) } });
        if (tipo === 'oro') avisa('oro', 1300, { uvas: { [id]: cambia(id, total) } });
        for (let i = 0; i < total && x.pos < META; i++) {
          x.pos += 1;
          t += salto;
          pasos.push({ t: Math.round(t), a: x.pos });
          if (tipo === 'ladron' || g.loca === 'ladrones') {
            const pillados = [...g.j].filter(([otro, y]) => otro !== id && y.pos === x.pos && x.pos < META && y.uvas > 0);
            if (pillados.length) {
              const uvas = {};
              for (const [otro] of pillados) { uvas[otro] = cambia(otro, -2); uvas[id] = (uvas[id] ?? 0) - uvas[otro]; }
              cambia(id, uvas[id]);
              avisa('ladron', 1300, { uvas });
            }
          }
          if (MAPA[x.pos] === 'puerta') puerta(x.pos);
        }
        t += 250 * ritmo;
        const casilla = MAPA[x.pos];
        if (casilla === 'meta') llega();
        if (casilla === 'uva') avisa('uva', 1500, { uvas: { [id]: cambia(id, 3 * doble) } });
        if (casilla === 'carbon') { x.carbon += 1; avisa('carbon', 1800, { uvas: { [id]: cambia(id, -3 * doble) } }); }
        if (casilla === 'dado') {
          if (x.dados.length < MAX_DADOS) { const d = elige(ESPECIALES); x.dados.push(d); avisa('dado', 2300, { dado: d }); } else avisa('uva', 1500, { lleno: true, uvas: { [id]: cambia(id, 4) } });
        }
        if (casilla === 'tren') {
          const otra = MAPA.indexOf('tren', x.pos + 1);
          if (otra > 0) { const sigue = viaja(otra - x.pos); avisa('tren', 3000, { a: x.pos }); sigue(); } else avisa('retraso', 2300, { uvas: { [id]: cambia(id, 5) } });
        }
        if (casilla === 'reto') { avisa('reto', 1700); g.reto = { id }; }
        if (casilla === 'meme' || casilla === 'ruleta' || Object.hasOwn(PARADAS, casilla)) {
          x.memes += 1;
          const uvas = {};
          const suma = (quien, n) => { const real = cambia(quien, n); uvas[quien] = (uvas[quien] ?? 0) + real; return real; };
          const mas = {};
          let sigue = null;
          const otros = () => [...g.j.keys()].filter((o) => o !== id);
          const bebe = (quien, n) => { const k = beber(quien, n); if (k) { mas.tragos ??= {}; mas.tragos[quien] = (mas.tragos[quien] ?? 0) + k; } else (mas.salvados ??= []).push(quien); };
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
            // Bebe quien ha caído, todo el mundo, todo el mundo menos tú o quien va primero.
            bebe: (n) => bebe(id, n),
            beben: (n) => { for (const o of g.j.keys()) bebe(o, n); },
            bebenOtros: (n) => { for (const o of otros()) bebe(o, n); },
            bebeLider: (n) => { const [o] = [...g.j].sort(([, a], [, b]) => b.campanas - a.campanas || b.uvas - a.uvas)[0]; bebe(o, n); return o === id ? null : nombre(o); },
            tragos: () => x.tragos,
            agua: () => { x.agua = Math.min(2, x.agua + 1); },
            resaca: () => { x.media = true; },
            // Coche de choque: quien esté más cerca sale despedido hacia atrás.
            choca: (n) => {
              const [o, y] = [...g.j].filter(([o2, y2]) => o2 !== id && y2.pos > g.desde && y2.pos < META).sort((a, b) => Math.abs(a[1].pos - x.pos) - Math.abs(b[1].pos - x.pos))[0] ?? [];
              if (!o) return null;
              const antes = y.pos; y.pos = Math.max(g.desde, antes - n); y.atras += antes - y.pos;
              mas.otros = { [o]: y.pos }; bebe(o, 1);
              return nombre(o);
            },
          };
          let titulo;
          let texto;
          if (casilla === 'meme') {
            if (!g.mazo.length) g.mazo = barajar(MEMES.flatMap((s) => Array(s.veces).fill(s)));
            const carta = g.mazo.pop();
            titulo = carta.t; texto = carta.hace(j);
          } else if (casilla === 'ruleta') {
            const k = Math.floor(Math.random() * RULETA.length);
            avisa('ruleta', 5200, { k });
            texto = RULETA[k].hace(j);
          } else texto = PARADAS[casilla](j);
          if (g.loca === 'barra' && mas.tragos) texto += ' Y con barra lliure va doble.';
          avisa('meme', leer(texto), { en: casilla, titulo, texto, uvas, ...mas });
          sigue?.();
        }
      }
      g.turno = { n: ++serie, id, tirada: x.tirada, desde, t0: Date.now(), pasos, avisos, cola: [...g.cola] };
      pasar('turno', Math.round(t + lento(450)), g.reto ? retar : leToca);
    }

    /* ---------- Retos ---------- */
    // Quien ha caído elige: hacerlo o beber. Mientras lo hace, el resto vota si vale.
    function retar() {
      if (!g.reto || !g.j.has(g.reto.id)) { g.reto = null; return leToca(); }
      publicar();
      g.turno = null;
      if (!retos.length) retos = barajar(RETOS);
      const { t, s } = retos.pop();
      // {A} es otra persona de la partida, al azar.
      const otra = elige(jurado()) ?? elige([...g.j.keys()].filter((id) => id !== g.reto.id));
      g.reto = { id: g.reto.id, n: ++serie, texto: t.replaceAll('{A}', otra ? nombre(otra) : 'alguien'), s, estado: 'elige', votos: new Map(), ...RETO };
      pasar('reto', lento(T.retoElige), () => cierraReto('pasa'));
    }
    function hazReto() {
      g.reto.estado = 'hace';
      g.reto.t0 = Date.now();
      pasar('reto', g.reto.s * 1000 + lento(T.retoVota), () => cierraReto());
    }
    const jurado = () => enLinea().filter((id) => g.j.has(id) && id !== g.reto.id);
    function cierraReto(como) {
      const r = g.reto; const x = g.j.get(r.id);
      if (!x) { g.reto = null; return leToca(); }
      const si = [...r.votos.values()].filter(Boolean).length;
      // En caso de empate, o si nadie vota, vale: que es fin de año.
      r.estado = como ?? (si * 2 >= r.votos.size ? 'bien' : 'mal');
      if (r.estado === 'bien') {
        x.uvas += RETO.uvas;
        if (x.dados.length < MAX_DADOS) { r.dado = elige(ESPECIALES); x.dados.push(r.dado); }
      } else r.beben = beber(r.id, RETO.tragos);
      publicar();
      pasar('reto', lento(T.retoFin), () => { g.reto = null; leToca(); });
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

    // Se acaban los turnos: recuento de uvas, y ahí se espera a que Marc abra el minijuego.
    function aMinijuego() {
      g.turno = null;
      publicar();
      g.recuento = [...g.j].map(([id, x]) => { const a = g.antes?.get(id) ?? x; return { id, uvas: x.uvas, campanas: x.campanas, mas: x.uvas - a.uvas, masCampanas: x.campanas - a.campanas, tragos: x.tragos - a.tragos }; })
        .sort((a, b) => b.campanas - a.campanas || b.uvas - a.uvas);
      pasar('recuento', null, () => explicar(sacarMini(enLinea().length || 1), false));
    }

    function explicar(id, ensayo) {
      mini = { def: MINIJUEGOS.get(id), juego: null, t0: null, listos: new Set(), ensayo, ids: [] };
      resultado = null;
      // Primero, la animación. La explicación espera a que todos digan «¡Listo!» o a que Marc empiece.
      pasar('momento', T.momento, () => pasar('explica', null, jugar));
    }

    const revisarListos = () => { if (enLinea().length && enLinea().every((id) => mini.listos.has(id))) pasar('explica', 500, jugar); };

    function jugar() {
      const este = mini;
      este.t0 = Date.now() + T.cuenta;
      este.ids = gente().map((p) => p.id).filter((id) => !g || g.j.has(id));
      let acabando = false;
      const vivo = (fn) => () => { if (mini === este && fase === 'mini') fn(); };
      este.juego = este.def.crear({
        ids: este.ids, t0: este.t0, ahora: () => Date.now(), azar: Math.random, nombre,
        dentro: () => { const on = new Set(enLinea()); return este.ids.filter((id) => on.has(id)); },
        // Durante la cuenta atrás los plazos se cuentan desde t0.
        luego: (ms, fn) => after(Math.max(0, este.t0 - Date.now()) + ms, vivo(fn)),
        acabar: (ms = 1800) => { if (acabando) return; acabando = true; pasar('mini', ms, repartir); },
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
        return { id, puesto, uvas: uvas * doble * (g?.loca === 'barra' && !mini.ensayo ? 2 : 1) };
      }).sort((a, b) => (a.puesto ?? 99) - (b.puesto ?? 99));
      if (g && !mini.ensayo) {
        for (const r of lista) {
          const x = g.j.get(r.id);
          if (!x) continue;
          x.uvas += r.uvas;
          // Ganar varios seguidos da premio de más.
          if (r.puesto === 1) { x.minis += 1; x.racha += 1; if (x.racha > 1) { r.racha = x.racha; r.uvas += RACHA * (x.racha - 1); x.uvas += RACHA * (x.racha - 1); } } else if (r.puesto) x.racha = 0;
        }
        // Bebe quien diga el minijuego o, si no dice nada, quien ha quedado último.
        const peor = Math.max(...lista.map((r) => r.puesto ?? 0));
        const colista = lista.filter((r) => r.puesto === peor && peor > 1);
        const beben = mini.juego.tragos?.() ?? new Map(mini.def.equipos || colista.length < 4 ? colista.map((r) => [r.id, 1]) : []);
        for (const r of lista) if (beben.get(r.id) && g.j.has(r.id)) { const k = beber(r.id, beben.get(r.id)); if (k) r.tragos = k; else r.agua = true; }
        // Desempata el orden de la ronda siguiente cuando hay las mismas uvas.
        g.orden = [...lista.map((r) => r.id), ...g.orden.filter((id) => !lista.some((r) => r.id === id))];
        publicar();
      }
      resultado = { id: mini.def.id, lista, doble: doble > 1, ensayo: mini.ensayo, final: mini.juego.final?.() ?? null };
      pasar('resultado', lento(T.resultado), () => {
        if (mini.ensayo) return volver();
        if (ultima()) return premios();
        ronda();
      });
    }

    function volver() { pausa = false; mini = null; resultado = null; g = null; pasar('espera'); }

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
        { tipo: 'tragos', ids: mejor('tragos') },
      ].filter((p) => p.ids.length)).slice(0, 3);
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
        pasar('premios', lento(T.premio), abre);
      };
      pasar('premios', 2600, abre);
    }

    function final() {
      const orden = [...g.j].sort(([, a], [, b]) => b.campanas - a.campanas || b.uvas - a.uvas);
      const igual = (a, b) => a.campanas === b.campanas && a.uvas === b.uvas;
      g.fin = orden.map(([id, x]) => {
        const puesto = orden.findIndex(([, y]) => igual(x, y)) + 1;
        const puntos = PUNTOS_FINAL[g.desde][puesto - 1] ?? 1;
        addPoints(id, puntos);
        return { id, puesto, puntos };
      });
      pasar('fin');
    }

    /* ---------- Lo que ve cada pantalla ---------- */
    const miniBase = () => ({ id: mini.def.id, t0: mini.t0, fin: hasta, ensayo: mini.ensayo });

    return {
      onJoin(id) {
        if (!g || g.j.has(id) || g.fin) return;
        // Quien llega tarde empieza con las uvas medias de los demás.
        const media = [...g.j.values()].reduce((s, x) => s + x.uvas, 0) / (g.j.size || 1);
        // …y a la altura del que va el último.
        const pos = Math.min(META - 1, ...[...g.j.values()].map((x) => x.pos));
        g.j.set(id, nuevo(Math.round(media), pos));
        g.orden.push(id);
        if (['dados', 'turno', 'reto'].includes(fase)) g.cola.push(id); // aún tira en esta ronda
        g.visto.set(id, { ...g.j.get(id), dados: [...g.j.get(id).dados] });
      },
      onLeave(id) {
        if (!g) return;
        g.j.delete(id);
        g.visto.delete(id);
        if (g.j.size < 2) { clearTimeout(reloj); volver(); } else if (fase === 'reto' && g.reto?.id === id) { clearTimeout(reloj); g.reto = null; leToca(); } else if (fase === 'explica') revisarListos(); else if (fase === 'dados' && g.toca === id) { clearTimeout(reloj); leToca(); }
      },
      onEnd() { clearTimeout(reloj); },

      onAction(who, a) {
        if (who.isAdmin) {
          if (a.type === 'empezar' && fase === 'espera' && SALIDAS.includes(a.desde)) empezar(a.desde);
          if (a.type === 'ensayo' && fase === 'espera' && MINIJUEGOS.has(a.mini) && gente().length >= MINIJUEGOS.get(a.mini).min) explicar(a.mini, true);
          if (a.type === 'saltar' && siguiente && fase !== 'mini') { clearTimeout(reloj); siguiente(); }
          if (a.type === 'ritmo' && Object.hasOwn(RITMOS, a.ritmo)) ritmoId = a.ritmo;
          if (a.type === 'pausa' && g && !g.fin) {
            pausa = a.on === true;
            const espera = parado;
            if (!pausa && espera) espera();
            else if (fase === 'dados') { clearTimeout(reloj); hasta = null; if (!pausa) { if (g.j.get(g.toca)?.tirada) turno(); else esperaDado(); } }
          }
          if (a.type === 'volver' && (fase === 'fin' || mini?.ensayo)) volver();
          return;
        }
        if (a.type === 'tirar') tirar(who.id, a.dado, a.numero);
        if (a.type === 'reto' && fase === 'reto' && g.j.has(who.id)) {
          const r = g.reto;
          if (who.id === r.id) {
            if (r.estado === 'elige' && a.hago === true) hazReto();
            else if (r.estado === 'elige' && a.hago === false) cierraReto('pasa');
          } else if (r.estado === 'hace' && typeof a.vale === 'boolean') {
            r.votos.set(who.id, a.vale); // se puede cambiar de opinión
            if (jurado().every((id) => r.votos.has(id))) cierraReto();
          }
        }
        if (a.type === 'listo' && fase === 'explica' && !mini.listos.has(who.id)) {
          mini.listos.add(who.id);
          revisarListos();
        }
        if (a.type === 'mini' && fase === 'mini' && mini.ids.includes(who.id)) mini.juego.accion(who.id, a);
      },

      view(viewer) {
        const base = {
          fase, hasta, dura,
          ...(g && { ronda: g.ronda, ultima: ultima(), precio: PRECIO, meta: META, loca: g.loca, ...(fase === 'dados' && { toca: g.toca }) }),
          ...(g?.recuento && fase === 'recuento' && { recuento: g.recuento }),
          ...(g?.reto && fase === 'reto' && { reto: { id: g.reto.id, n: g.reto.n, texto: g.reto.texto, s: g.reto.s, t0: g.reto.t0 ?? null, estado: g.reto.estado, uvas: RETO.uvas, tragos: RETO.tragos, beben: g.reto.beben ?? null, dado: g.reto.dado ?? null } }),
          ...(mini && { mini: miniBase() }),
          ...(resultado && fase === 'resultado' && { resultado }),
          ...(g?.fin && { fin: g.fin }),
        };
        const datos = (id) => { const v = g.visto.get(id); return v && { ...v, tirada: g.j.get(id)?.tirada ?? null }; };
        if (viewer === null) {
          return {
            ...base, wide: fase !== 'espera', pausa, parado: Boolean(parado), ritmo: ritmoId, mapa: MAPA, opciones: SALIDAS, minijuegos: [...MINIJUEGOS.values()].map(({ id, min }) => ({ id, min })),
            ...(g && { j: Object.fromEntries([...g.j.keys()].map((id) => [id, datos(id)])), orden: g.orden, desde: g.desde, empuje: g.empuje, cambio: CAMBIO, turno: fase === 'turno' ? g.turno : null, ...(fase === 'dados' && { cola: [...g.cola], primero: g.toca === g.primero, inicio: g.inicio }), ...(fase === 'reto' && g.reto && { votos: Object.fromEntries(g.reto.votos) }) }),
            ...(mini && { listos: [...mini.listos], juego: fase === 'mini' || fase === 'resultado' ? mini.juego.tele() : null }),
            ...(g?.premios && (fase === 'premios' || fase === 'fin') && { premios: g.premios.slice(0, g.visibles) }),
          };
        }
        return {
          ...base,
          ...(g && { yo: datos(viewer) ?? null, caras: DADOS, ...(fase === 'dados' && { faltan: g.cola.indexOf(viewer) + 1 }), turno: fase === 'turno' ? { n: g.turno.n, id: g.turno.id, faltan: g.cola.indexOf(viewer) + 1, bebe: g.turno.avisos.filter((a) => a.tragos?.[viewer]).map((a) => ({ t: g.turno.t0 + a.t, n: a.tragos[viewer] }))[0] ?? null } : null, ...(fase === 'reto' && g.reto && { voto: g.reto.votos.get(viewer) ?? null }) }),
          ...(mini && { listo: mini.listos.has(viewer), juego: fase === 'mini' && mini.ids.includes(viewer) ? mini.juego.movil(viewer) : null }),
          ...(g?.premios && fase === 'premios' && { premios: g.premios.slice(0, g.visibles) }),
        };
      },
    };
  },
};
