// Los minijuegos. Juegan todos a la vez, hasta 10 personas.
//
// Cada uno tiene `id`, `ms` (lo que dura como mucho), `min` (jugadores que necesita)
// y `crear({ ids, t0, ahora, luego, azar, acabar, dentro, nombre })`, que devuelve:
//   accion(id, a)  lo que manda un móvil
//   tele()         lo que se ve en el PC (lo ve todo el mundo: nada secreto)
//   movil(id)      lo que ve ese móvil
//   puntos()       Map id -> número; más es mejor, null si no ha participado
//   tragos()       (si hace falta) Map id -> tragos; si no está, bebe quien queda último
// `t0` es cuándo empieza de verdad, tras la cuenta atrás. `luego(ms, fn)` programa algo,
// `acabar()` lo termina antes de tiempo y `dentro()` son los que siguen conectados.

import { PROBABLES, PROBABLES_DE, TROLAS } from './tablero-preguntas.js';

const entre = (azar, a, b) => a + azar() * (b - a);
const barajar = (azar, lista) => {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
};
const objeto = (mapa) => Object.fromEntries(mapa);
// En las carreras, cuando ha llegado la mitad de la gente quedan 15 segundos.
const PRISA = 15_000;

/* 12 campanadas, 12 uvas; y cuando ya está, el reloj las repite más deprisa y sin aro que ayude. */
const uvas = {
  id: 'uvas', ms: 35_000, min: 1,
  crear({ ids, t0, ahora, azar }) {
    const golpes = [];
    let t = t0 + 1500;
    // La primera vuelta va a trompicones, pero el aro avisa.
    for (let i = 0; i < 12; i++) { golpes.push(Math.round(t)); t += (1450 - i * 75) * entre(azar, 0.8, 1.18); }
    // La segunda es de oído: sin aro, y por eso acelera poco a poco.
    t += 3600;
    for (let i = 0; i < 12; i++) { golpes.push(Math.round(t)); t += 1000 - i * 42; }
    const suma = new Map(ids.map((id) => [id, null]));
    const comidas = new Map(ids.map((id) => [id, new Set()]));
    const ultima = new Map();
    return {
      accion(id, a) {
        const k = a.k;
        if (!Number.isInteger(k) || !golpes[k] || !Number.isFinite(a.dif) || comidas.get(id).has(k)) return;
        if (Math.abs(ahora() - golpes[k]) > 2500) return; // llega de otro momento
        const d = Math.abs(a.dif);
        const nota = d < 70 ? 3 : d < 140 ? 2 : d < 230 ? 1 : 0;
        comidas.get(id).add(k);
        suma.set(id, (suma.get(id) ?? 0) + nota * (k > 11 ? 2 : 1)); // de oído vale el doble
        ultima.set(id, { k, nota });
      },
      tele: () => ({ golpes, suma: objeto(suma), ultima: objeto(ultima) }),
      movil: (id) => ({ golpes, suma: suma.get(id) ?? 0, ultima: ultima.get(id) ?? null }),
      puntos: () => suma,
    };
  },
};

/* Agitar (tocar) la botella hasta que salte el corcho, menos cuando mira el camarero. */
export const META_CAVA = 170;
const cava = {
  id: 'cava', ms: 50_000, min: 1,
  crear({ ids, t0, ahora, azar, acabar, dentro, luego }) {
    const van = new Map(ids.map((id) => [id, 0]));
    const hechos = new Map(); // id -> cuándo
    const pillados = new Map(); // id -> cuántas veces
    let calma = 'no'; // no | avisa | si
    let desde = 0;
    let ojos = new Set(); // a quién ha pillado en esta mirada
    const cambia = (a, ms, sigue) => { calma = a; desde = ahora(); luego(ms, sigue); };
    const libre = () => cambia('no', entre(azar, 3000, 6200), avisa);
    const avisa = () => cambia('avisa', 750, mira);
    const mira = () => { ojos = new Set(); cambia('si', entre(azar, 1400, 2400), libre); };
    luego(0, libre);
    return {
      accion(id, a) {
        const pasado = ahora() - t0;
        if (pasado < 0 || hechos.has(id) || !Number.isInteger(a.n) || a.n < 1) return;
        if (calma === 'si') {
          // Medio segundo de margen: los toques llegan del móvil agrupados.
          if (ahora() - desde > 480 && !ojos.has(id)) { ojos.add(id); pillados.set(id, (pillados.get(id) ?? 0) + 1); van.set(id, Math.max(0, van.get(id) - 14)); }
          return;
        }
        // Nadie toca más de 18 veces por segundo: lo que pase de ahí no cuenta.
        const n = Math.min(van.get(id) + Math.min(a.n, 12), Math.ceil((pasado / 1000) * 18) + 4, META_CAVA);
        van.set(id, Math.max(van.get(id), n));
        if (van.get(id) >= META_CAVA) { hechos.set(id, pasado); if (hechos.size === Math.ceil(ids.length / 2)) luego(PRISA, () => acabar()); }
        if (dentro().every((x) => hechos.has(x))) acabar();
      },
      tele: () => ({ meta: META_CAVA, calma, van: objeto(van), hechos: [...hechos.keys()], pillados: objeto(pillados) }),
      movil: (id) => ({ meta: META_CAVA, calma, va: van.get(id) ?? 0, pillado: pillados.get(id) ?? 0, puesto: [...hechos.keys()].indexOf(id) + 1 }),
      puntos: () => new Map(ids.map((id) => [id, hechos.has(id) ? 1e6 - hechos.get(id) : van.get(id) || null])),
    };
  },
};

/* Contar lo que pasa volando por la tele. Qué había que contar solo se avisa la primera vez. */
const VUELO = 10_500;
const ESTORBOS = ['🦆', '🥐', '🐈', '🍍', '⚽', '📻']; // cada una tiene su modelo en tablero-juegos-3d.js
const contar = {
  id: 'contar', ms: 78_000, min: 1,
  crear({ ids, ahora, azar, acabar, dentro, luego }) {
    const RONDAS = 3;
    const otros = barajar(azar, ESTORBOS.slice(0, 5));
    let ronda = 0;
    let cosas = [];
    let que = '🍇';
    let cuantas = 0;
    let desde = 0;
    let abierto = false;
    let cerrada = false;
    let dicho = new Map();
    const suma = new Map(ids.map((id) => [id, null]));
    const vale = (n) => [10, 7, 5, 3, 2, 1][Math.abs(n - cuantas)] ?? 0;
    function empezar() {
      ronda += 1; dicho = new Map(); abierto = false; cerrada = false; desde = ahora();
      que = ronda === 1 ? '🍇' : otros[ronda];
      cuantas = Math.floor(entre(azar, 9 + ronda * 2, 18 + ronda * 3));
      const resto = Math.floor(entre(azar, 9 + ronda * 3, 15 + ronda * 3));
      const mezcla = ['🍇', ...ESTORBOS].filter((e) => e !== que);
      cosas = barajar(azar, [...Array(cuantas).fill(que), ...Array.from({ length: resto }, (_, i) => mezcla[i % mezcla.length])])
        .map((e) => ({ e, t: Math.round(entre(azar, 0, VUELO - 2300)), y: +entre(azar, 0.1, 1).toFixed(2), z: +entre(azar, -1, 1).toFixed(2), lado: azar() < 0.5 ? 1 : -1 }));
      const esta = ronda;
      luego(VUELO, () => { abierto = true; });
      luego(VUELO + 9500, () => { if (ronda === esta && !cerrada) cerrar(); });
    }
    function cerrar() {
      abierto = false; cerrada = true;
      for (const [id, n] of dicho) suma.set(id, (suma.get(id) ?? 0) + vale(n));
      if (ronda >= RONDAS) return acabar(4200);
      luego(4200, empezar);
    }
    luego(0, empezar);
    return {
      accion(id, a) {
        if (!abierto || !Number.isInteger(a.n) || a.n < 0 || a.n > 60 || dicho.has(id)) return;
        dicho.set(id, a.n);
        if (dentro().every((x) => dicho.has(x))) cerrar();
      },
      // Lo que hay que contar no se dice hasta que ha pasado todo (menos en la primera).
      tele: () => ({ ronda, rondas: RONDAS, desde, cosas, abierto, que: abierto || cerrada || ronda === 1 ? que : null, dichos: [...dicho.keys()], solucion: cerrada ? cuantas : null, dicho: cerrada ? objeto(dicho) : null, suma: objeto(suma) }),
      movil: (id) => ({ ronda, rondas: RONDAS, abierto, que: abierto || cerrada || ronda === 1 ? que : null, dicho: dicho.get(id) ?? null, solucion: cerrada ? cuantas : null, vale: cerrada && dicho.has(id) ? vale(dicho.get(id)) : null }),
      puntos: () => suma,
    };
  },
};

/* Aguantar el petardo todo lo posible y soltarlo antes de que explote. Tres petardos. */
const petardo = {
  id: 'petardo', ms: 80_000, min: 1,
  crear({ ids, ahora, azar, acabar, luego }) {
    const RONDAS = 3;
    // Secreto: no sale en ninguna vista. Siempre hay uno corto, uno normal y uno larguísimo.
    const mechas = barajar(azar, [entre(azar, 3200, 6000), entre(azar, 6000, 11_000), entre(azar, 11_000, 17_000)]).map(Math.round);
    let ronda = 0;
    let desde = 0; // cuándo se enciende este
    let viva = false;
    let cogido = new Set();
    let soltado = new Map();
    let pum = false;
    const suma = new Map(ids.map((id) => [id, null]));
    function empezar() {
      ronda += 1; soltado = new Map(); pum = false; viva = true;
      desde = ahora() + (ronda === 1 ? 0 : 2600);
      if (ronda > 1) cogido = new Set();
      const esta = ronda; const en = desde - ahora();
      const si = (fn) => () => { if (ronda === esta && viva) fn(); };
      luego(en + 2500, si(revisar));
      luego(en + mechas[ronda - 1], si(() => { pum = true; cerrar(3400); }));
    }
    const revisar = () => { if (viva && soltado.size && !cogido.size && ahora() >= desde + 2500) cerrar(2600); };
    function cerrar(ms) {
      viva = false;
      for (const [id, t] of soltado) suma.set(id, (suma.get(id) ?? 0) + t);
      for (const id of cogido) suma.set(id, suma.get(id) ?? 0);
      if (ronda >= RONDAS) return acabar(ms);
      luego(ms, empezar);
    }
    luego(0, empezar);
    return {
      accion(id, a) {
        // Durante la cuenta atrás ya se puede poner el dedo en el primero.
        const t = ronda ? ahora() - desde : -1;
        if (pum || (ronda && !viva) || soltado.has(id)) return;
        if (a.coge === true && t < 2500) cogido.add(id);
        if (a.coge === false && cogido.has(id)) {
          cogido.delete(id);
          if (t > 0) { soltado.set(id, t); revisar(); } // antes de empezar no cuenta: puede volver a cogerlo
        }
      },
      tele: () => ({ ronda, rondas: RONDAS, desde, cogido: [...cogido], soltado: objeto(soltado), pum, suma: objeto(suma) }),
      movil: (id) => ({ ronda, rondas: RONDAS, desde, cogido: cogido.has(id), soltado: soltado.get(id) ?? null, pum, suma: suma.get(id) ?? 0 }),
      puntos: () => suma,
    };
  },
};

/* Repetir la secuencia de luces de la tele; cada tres vueltas, al revés. */
const luces = {
  id: 'luces', ms: 170_000, min: 1,
  crear({ ids, ahora, azar, acabar, dentro, luego }) {
    const orden = Array.from({ length: 12 }, () => Math.floor(azar() * 4));
    let largo = 2;
    let reves = false;
    let fase = 'espera'; // espera | mira | repite
    let desde = 0;
    let ritmo = 700;
    let vuelta = 0;
    const nivel = new Map(ids.map((id) => [id, null]));
    const tiempo = new Map(ids.map((id) => [id, 0]));
    const fuera = new Set();
    let van = new Map();

    function mirar() {
      largo += 1;
      vuelta += 1;
      reves = vuelta % 3 === 0;
      ritmo = Math.max(300, 740 - largo * 55);
      van = new Map();
      fase = 'mira';
      desde = ahora() + 700;
      luego(700 + largo * ritmo + 250, repetir);
    }
    function repetir() {
      fase = 'repite';
      desde = ahora();
      const esta = vuelta;
      luego(2600 + largo * (reves ? 1000 : 800), () => { if (vuelta === esta && fase === 'repite') cerrar(); });
    }
    function cerrar() {
      fase = 'espera';
      for (const id of ids) if ((van.get(id) ?? 0) < largo) fuera.add(id);
      const vivos = dentro().filter((id) => !fuera.has(id));
      if (!vivos.length || largo >= orden.length || (vivos.length === 1 && ids.length > 1)) return acabar(1500);
      luego(1300, mirar);
    }
    luego(300, mirar);
    return {
      accion(id, a) {
        if (fase !== 'repite' || fuera.has(id) || ![0, 1, 2, 3].includes(a.luz)) return;
        const n = van.get(id) ?? 0;
        if (n >= largo) return;
        if (nivel.get(id) === null) nivel.set(id, 0);
        if (orden[reves ? largo - 1 - n : n] !== a.luz) { fuera.add(id); } else {
          van.set(id, n + 1);
          if (n + 1 === largo) { nivel.set(id, largo); tiempo.set(id, tiempo.get(id) + ahora() - desde); }
        }
        if (dentro().every((x) => fuera.has(x) || (van.get(x) ?? 0) >= largo)) cerrar();
      },
      tele: () => ({ fase, desde, ritmo, largo, reves, luces: fase === 'mira' ? orden.slice(0, largo) : null, fuera: [...fuera], van: objeto(van) }),
      movil: (id) => ({ fase, largo, reves, va: van.get(id) ?? 0, fuera: fuera.has(id) }),
      puntos: () => new Map(ids.map((id) => [id, nivel.get(id) === null ? null : nivel.get(id) * 1e6 - tiempo.get(id)])),
    };
  },
};

/* Un, dos, tres, abuelita inglesa: correr solo cuando la abuela no mira. */
const abuela = {
  id: 'abuela', ms: 80_000, min: 1,
  crear({ ids, t0, ahora, azar, acabar, dentro, luego }) {
    const pos = new Map(ids.map((id) => [id, 0]));
    const corre = new Set();
    const pillado = new Map(); // id -> { n, hasta }
    const meta = new Map();
    let mira = 'no'; // no | avisa | si
    let desde = 0;
    const cambia = (a, ms, sigue) => { mira = a; desde = ahora(); luego(ms, sigue); };
    const tranquila = () => cambia('no', entre(azar, 900, 3600), avisa);
    // A veces hace el amago y no se gira; y cada vez avisa con menos tiempo.
    const avisa = () => cambia('avisa', entre(azar, 380, 750), azar() < 0.25 ? tranquila : mirando);
    const mirando = () => cambia('si', entre(azar, 1100, 3000), tranquila);
    luego(0, tranquila);
    let antes = t0;
    function paso() {
      const t = ahora();
      const dt = Math.min(0.3, (t - antes) / 1000);
      antes = t;
      for (const id of corre) {
        if (meta.has(id) || (pillado.get(id)?.hasta ?? 0) > t) continue;
        // 300 ms de margen: es lo que tarda el dedo (y la conexión) en reaccionar.
        if (mira === 'si' && t - desde > 300) {
          pillado.set(id, { n: (pillado.get(id)?.n ?? 0) + 1, hasta: t + 1500 });
          pos.set(id, Math.max(0, pos.get(id) - 18));
          continue;
        }
        pos.set(id, Math.min(100, pos.get(id) + dt * 5.4));
        if (pos.get(id) >= 100) { meta.set(id, t - t0); if (meta.size === Math.ceil(ids.length / 2)) luego(PRISA, () => acabar()); }
      }
      if (dentro().every((id) => meta.has(id))) return acabar(1500);
      luego(100, paso);
    }
    luego(0, paso);
    return {
      accion(id, a) { if (a.corre === true) corre.add(id); if (a.corre === false) corre.delete(id); },
      tele: () => ({ mira, pos: Object.fromEntries([...pos].map(([id, p]) => [id, +p.toFixed(1)])), corre: [...corre], pillado: Object.fromEntries([...pillado].map(([id, p]) => [id, p.n])), meta: [...meta.keys()] }),
      movil: (id) => ({ mira, va: Math.floor(pos.get(id) / 10) * 10, pillado: pillado.get(id)?.n ?? 0, puesto: [...meta.keys()].indexOf(id) + 1 }),
      puntos: () => new Map(ids.map((id) => [id, meta.has(id) ? 1e6 - meta.get(id) : Math.round(pos.get(id)) || null])),
    };
  },
};

/* Tirar de la cuerda, por equipos. Gana quien se lleva dos tirones de tres. */
const cuerda = {
  id: 'cuerda', ms: 66_000, min: 2, equipos: true,
  crear({ ids, ahora, azar, acabar, dentro, luego }) {
    const lista = barajar(azar, ids);
    const equipo = new Map(lista.map((id, i) => [id, i % 2]));
    const total = new Map(ids.map((id) => [id, 0]));
    const ganados = [0, 0];
    let ronda = 0;
    let desde = 0;
    let dados = new Map(); // toques de este tirón
    let nudo = 0; // de -100 (gana el 0) a 100 (gana el 1)
    let tira = false;
    let fin = false;
    function empezar() {
      ronda += 1; nudo = 0; tira = true; dados = new Map(); desde = ahora();
      const esta = ronda;
      luego(16_000, () => { if (ronda === esta && tira) cerrar(); });
    }
    function cerrar() {
      tira = false;
      if (Math.round(nudo)) ganados[nudo > 0 ? 1 : 0] += 1;
      if (ronda >= 3 || Math.max(...ganados) === 2) { fin = true; return acabar(2600); }
      luego(4200, empezar);
    }
    luego(0, empezar);
    const gana = () => (ganados[0] === ganados[1] ? null : ganados[1] > ganados[0] ? 1 : 0);
    return {
      accion(id, a) {
        const t = ahora() - desde;
        if (!tira || !Number.isInteger(a.n) || a.n < 1) return;
        const n = Math.min(a.n, Math.max(0, Math.ceil((t / 1000) * 16) + 4 - (dados.get(id) ?? 0)));
        if (!n) return;
        dados.set(id, (dados.get(id) ?? 0) + n);
        total.set(id, total.get(id) + n);
        // Cuenta la media del equipo: si uno tiene menos gente, no sale perdiendo.
        const mio = equipo.get(id);
        const gente = dentro().filter((x) => equipo.get(x) === mio).length || 1;
        nudo += ((mio ? 1 : -1) * n * 2.1) / gente;
        if (Math.abs(nudo) >= 100) { nudo = Math.sign(nudo) * 100; cerrar(); }
      },
      tele: () => ({ ronda, tira, ganados: [...ganados], nudo: Math.round(nudo), equipo: objeto(equipo), total: objeto(total), fin }),
      movil: (id) => ({ ronda, tira, ganados: [...ganados], equipo: equipo.get(id), nudo: Math.round(nudo / 10) * 10, fin }),
      puntos: () => new Map(ids.map((id) => [id, gana() === null ? 1 : gana() === equipo.get(id) ? 1 : 0])),
    };
  },
};

/* La rifa: cuatro sorteos. Puntúa el número más alto que no haya elegido nadie más; el último vale doble. */
const rifa = {
  id: 'rifa', ms: 76_000, min: 3,
  crear({ ids, acabar, dentro, luego }) {
    const RONDAS = 4;
    const hasta = Math.max(5, ids.length + 1);
    let ronda = 0;
    let abierto = false;
    let dicho = new Map();
    const suma = new Map(ids.map((id) => [id, null]));
    const solo = (n) => [...dicho.values()].filter((x) => x === n).length === 1;
    function empezar() {
      ronda += 1; dicho = new Map(); abierto = true;
      const esta = ronda;
      luego(13_000, () => { if (ronda === esta && abierto) cerrar(); });
    }
    function cerrar() {
      abierto = false;
      for (const [id, n] of dicho) suma.set(id, (suma.get(id) ?? 0) + (solo(n) ? n * (ronda === RONDAS ? 2 : 1) : 0));
      if (ronda >= RONDAS) return acabar(4600);
      luego(4600, empezar);
    }
    luego(0, empezar);
    return {
      accion(id, a) {
        if (!abierto || a.k !== ronda || !Number.isInteger(a.n) || a.n < 1 || a.n > hasta || dicho.has(id)) return;
        dicho.set(id, a.n);
        if (dentro().every((x) => dicho.has(x))) cerrar();
      },
      // Los números no se enseñan hasta que están todos.
      tele: () => ({ ronda, rondas: RONDAS, hasta, abierto, dichos: [...dicho.keys()], dicho: abierto || !ronda ? null : objeto(dicho), suma: objeto(suma) }),
      movil: (id) => ({ ronda, rondas: RONDAS, hasta, abierto, dicho: dicho.get(id) ?? null, vale: abierto || !dicho.has(id) ? null : solo(dicho.get(id)) ? dicho.get(id) * (ronda === RONDAS ? 2 : 1) : 0, suma: suma.get(id) ?? 0 }),
      puntos: () => suma,
    };
  },
};

/* Tocar en cuanto salga BRINDIS, y no con las palabras que se le parecen. */
const TRAMPAS = ['¡BRINDIZ!', '¡BRNIDIS!', '¡VRINDIS!', '¡BRINDOS!', '¡BRIDIS!', '¡BRINCA!', '¡BRISA!', '¡BRINDAS!', '¡BIDÓN!', '¡BRÍO!', '¡BERLÍN!', '¡BRILLA!', '¡BIRRIA!'];
const brindis = {
  id: 'brindis', ms: 105_000, min: 1,
  crear({ ids, ahora, azar, acabar, dentro, luego }) {
    const RONDAS = 7;
    let ronda = 0;
    let k = 0; // cada palabra tiene su número
    let palabra = null;
    let buena = false;
    let toques = new Map(); // id -> ms, o -1 si ha picado
    const suma = new Map(ids.map((id) => [id, null]));
    const trampas = barajar(azar, TRAMPAS);
    function empezar() {
      ronda += 1;
      toques = new Map();
      palabra = null;
      const cuantas = Math.floor(azar() * 3) + (ronda === 1 ? 0 : 1) - (ronda === 3 ? 1 : 0);
      sigue(Math.max(0, cuantas));
    }
    function sigue(quedan) {
      luego(entre(azar, 900, 3000), () => {
        k += 1;
        buena = quedan === 0;
        palabra = buena ? '¡BRINDIS!' : trampas[k % trampas.length];
        if (!buena) return void luego(850, () => { palabra = null; sigue(quedan - 1); });
        const esta = k;
        luego(2000, () => { if (k === esta && buena) cerrar(); });
      });
    }
    function cerrar() {
      buena = false;
      palabra = null;
      k += 1;
      if (ronda >= RONDAS) return acabar(1200);
      luego(1100, empezar);
    }
    luego(0, empezar);
    return {
      accion(id, a) {
        if (toques.has(id) || !palabra || a.k !== k) return;
        if (!buena) { toques.set(id, -1); suma.set(id, (suma.get(id) ?? 0) - 500); return; }
        if (!Number.isFinite(a.ms)) return;
        const ms = Math.round(Math.min(2000, Math.max(120, a.ms)));
        toques.set(id, ms);
        suma.set(id, (suma.get(id) ?? 0) + 1000 - Math.round(ms / 2));
        if (dentro().every((x) => toques.has(x))) cerrar();
      },
      tele: () => ({ ronda, rondas: RONDAS, k, palabra, buena, toques: objeto(toques), suma: objeto(suma) }),
      movil: (id) => ({ ronda, rondas: RONDAS, k, palabra, toque: toques.get(id) ?? null }),
      puntos: () => suma,
    };
  },
};

/* Tirar la caña: mantener para servir y soltar justo en la raya. */
const cana = {
  id: 'cana', ms: 66_000, min: 1,
  crear({ ids, ahora, azar, acabar, dentro, luego }) {
    const RONDAS = 5; // las dos últimas, a ciegas
    let ronda = 0;
    let abierto = false;
    let linea = 0;
    let llena = 3000; // ms que tarda en llenarse el vaso
    let desde = new Map(); // id -> cuándo ha empezado a servir
    let nivel = new Map(); // id -> hasta dónde ha llegado; más de 1 es que se ha derramado
    const suma = new Map(ids.map((id) => [id, null]));
    const vale = (n) => (n > 1 ? 0 : Math.max(0, Math.round(100 - Math.abs(n - linea) * 400)));
    const sirve = (id, n) => { nivel.set(id, +n.toFixed(3)); suma.set(id, (suma.get(id) ?? 0) + vale(n)); };
    function empezar() {
      ronda += 1; desde = new Map(); nivel = new Map(); abierto = true;
      linea = +entre(azar, 0.5, 0.93).toFixed(2);
      llena = Math.round(entre(azar, 1500, 4300 - ronda * 250));
      const esta = ronda;
      luego(8000, () => { if (ronda === esta && abierto) cerrar(); });
    }
    function cerrar() {
      abierto = false;
      for (const id of desde.keys()) if (!nivel.has(id)) sirve(id, 1.1);
      if (ronda >= RONDAS) return acabar(3200);
      luego(3400, empezar);
    }
    luego(0, empezar);
    return {
      accion(id, a) {
        if (!abierto || a.k !== ronda || nivel.has(id)) return;
        if (a.coge === true) { if (!desde.has(id)) desde.set(id, ahora()); return; }
        if (!desde.has(id) || !Number.isFinite(a.ms)) return;
        // El móvil mide lo que ha apretado; el servidor solo vigila que no sea imposible.
        const pasado = ahora() - desde.get(id);
        sirve(id, Math.min(1.1, Math.min(pasado + 350, Math.max(0, a.ms)) / llena));
        if (dentro().every((x) => nivel.has(x))) cerrar();
      },
      tele: () => ({ ronda, rondas: RONDAS, abierto, linea, llena, ciega: ronda > RONDAS - 2, desde: objeto(desde), nivel: objeto(nivel), vale: Object.fromEntries([...nivel].map(([id, n]) => [id, vale(n)])), suma: objeto(suma) }),
      // En las dos últimas el vaso solo se ve en la tele.
      movil: (id) => ({ ronda, rondas: RONDAS, abierto, linea, llena, ciega: ronda > RONDAS - 2, nivel: nivel.get(id) ?? null, vale: nivel.has(id) ? vale(nivel.get(id)) : null }),
      puntos: () => suma,
    };
  },
};

/* El turrón caliente: pasarlo antes de que explote. Quien se lo queda, fuera. */
const patata = {
  id: 'patata', ms: 170_000, min: 3,
  crear({ ids, ahora, azar, acabar, dentro, luego }) {
    const vivos = [...ids];
    // Con poca gente cada uno aguanta dos explosiones; con mucha, una y fuera.
    const vidas = new Map(ids.map((id) => [id, ids.length <= 6 ? 2 : 1]));
    const bebe = new Map();
    const fuera = []; // por orden: el primero que cae es el último
    let quien = null;
    let desde = 0;
    let vuelta = 0;
    let pases = 0;
    let pum = null;
    const da = (id) => {
      quien = id; desde = ahora();
      const esta = pases; const v = vuelta;
      // Si quien lo tiene se ha desconectado, sigue solo.
      luego(1500, () => { if (quien === id && v === vuelta && esta === pases && !dentro().includes(id)) pasa(); });
    };
    const pasa = (a) => { const otros = vivos.filter((x) => x !== quien); const id = otros.includes(a) ? a : otros[Math.floor(azar() * otros.length)]; if (!id) return; pases += 1; da(id); };
    function empezar() {
      vuelta += 1; pum = null;
      da(vivos[Math.floor(azar() * vivos.length)]);
      // La mecha es secreta: no sale en ninguna vista. Cuanta menos gente, más corta.
      const k = Math.min(1, (vivos.length - 2) / 6);
      luego(entre(azar, 3000 + k * 1400, 8200 + k * 3000), () => {
        pum = quien; quien = null;
        vidas.set(pum, vidas.get(pum) - 1); bebe.set(pum, (bebe.get(pum) ?? 0) + 1);
        if (!vidas.get(pum)) { vivos.splice(vivos.indexOf(pum), 1); fuera.push(pum); }
        if (vivos.length < 2) return acabar(3400);
        luego(3200, empezar);
      });
    }
    luego(0, empezar);
    return {
      accion(id, a) { if (id === quien && ahora() - desde > 250 && vivos.includes(a.a) && a.a !== id) pasa(a.a); },
      tele: () => ({ quien, desde, pases, vivos: [...vivos], fuera: [...fuera], pum, vidas: objeto(vidas) }),
      movil: (id) => ({ tengo: quien === id, quien, pases, vivos: vivos.filter((x) => x !== id), fuera: fuera.includes(id), pum, vidas: vidas.get(id) ?? 0 }),
      puntos: () => new Map(ids.map((id) => [id, !pases ? null : fuera.includes(id) ? fuera.indexOf(id) : 100])),
      tragos: () => (pases ? bebe : new Map()),
    };
  },
};

// Baraja que no repite hasta que ha salido todo, ni siquiera entre partidas.
const mazos = new Map();
function saca(azar, lista, n) {
  let mazo = mazos.get(lista) ?? [];
  if (mazo.length < n) mazo = [...barajar(azar, lista.filter((x) => !mazo.includes(x))), ...mazo];
  const fuera = mazo.splice(-n);
  mazos.set(lista, mazo);
  return fuera;
}

/* ¿Quién es más probable que…? Puntúa quien vota lo mismo que la mayoría; bebe la persona elegida. */
const votos = {
  id: 'votos', ms: 172_000, min: 3,
  crear({ ids, azar, acabar, dentro, luego, nombre }) {
    // La mitad llevan dentro a alguien de la sala, y cada vez a una persona distinta.
    const de = barajar(azar, ids);
    const frases = barajar(azar, [
      ...saca(azar, PROBABLES, 3).map((texto) => ({ texto, ids })),
      ...saca(azar, PROBABLES_DE, 3).map((texto, i) => { const a = de[i % de.length]; return { texto: texto.replaceAll('{A}', nombre(a)), ids: ids.filter((id) => id !== a) }; }),
    ]);
    const una = () => frases[ronda - 1];
    let ronda = 0;
    let abierto = false;
    let voto = new Map();
    let gana = null;
    let cuenta = null; // id -> votos que se ha llevado, de más a menos
    const suma = new Map(ids.map((id) => [id, null]));
    const bebe = new Map();
    function empezar() {
      ronda += 1; voto = new Map(); gana = null; cuenta = null; abierto = true;
      const esta = ronda;
      luego(16_000, () => { if (ronda === esta && abierto) cerrar(); });
    }
    function cerrar() {
      abierto = false;
      const n = new Map(); for (const a of voto.values()) n.set(a, (n.get(a) ?? 0) + 1);
      const max = Math.max(0, ...n.values());
      cuenta = new Map([...n].sort((a, b) => b[1] - a[1] || ids.indexOf(a[0]) - ids.indexOf(b[0])));
      gana = max ? [...n].filter(([, x]) => x === max).map(([id]) => id) : [];
      for (const [id, a] of voto) suma.set(id, (suma.get(id) ?? 0) + (gana.includes(a) ? 1 : 0));
      for (const id of gana) bebe.set(id, (bebe.get(id) ?? 0) + 1);
      // Tiempo para ver el recuento y para que la persona señalada se defienda.
      if (ronda >= frases.length) return acabar(10_000);
      luego(10_000, empezar);
    }
    luego(0, empezar);
    return {
      accion(id, a) {
        if (!abierto || a.k !== ronda || voto.has(id) || !una().ids.includes(a.a)) return;
        voto.set(id, a.a);
        if (dentro().every((x) => voto.has(x))) cerrar();
      },
      // El voto es secreto: a la tele solo va cuántos se lleva cada persona. Los puntos de cada
      // uno tampoco, porque dirían quién ha votado a la persona más votada; salen al final.
      tele: () => ({ ronda, rondas: frases.length, frase: una()?.texto ?? null, abierto, han: ids.filter((id) => voto.has(id)), cuenta: cuenta && objeto(cuenta), gana }),
      movil: (id) => ({ ronda, rondas: frases.length, frase: una()?.texto ?? null, abierto, ids: una()?.ids ?? ids, voto: voto.get(id) ?? null, gana, votos: cuenta ? cuenta.get(id) ?? 0 : null, suma: suma.get(id) ?? 0 }),
      puntos: () => suma,
      tragos: () => bebe,
    };
  },
};

/* Verdad o trola: acertar, y cuanto antes mejor. */
const trola = {
  id: 'trola', ms: 132_000, min: 1,
  crear({ ids, ahora, azar, acabar, dentro, luego }) {
    const frases = barajar(azar, [...saca(azar, TROLAS, 8)]);
    const TIEMPO = 9000;
    let ronda = 0;
    let abierto = false;
    let desde = 0;
    let dicho = new Map(); // id -> { v, ms }
    const suma = new Map(ids.map((id) => [id, null]));
    function empezar() {
      ronda += 1; dicho = new Map(); abierto = true; desde = ahora();
      const esta = ronda;
      luego(TIEMPO, () => { if (ronda === esta && abierto) cerrar(); });
    }
    function cerrar() {
      abierto = false;
      const { v } = frases[ronda - 1];
      for (const [id, d] of dicho) suma.set(id, (suma.get(id) ?? 0) + (d.v === v ? 1000 - Math.round((d.ms / TIEMPO) * 500) : 0));
      if (ronda >= frases.length) return acabar(6500);
      luego(6500, empezar);
    }
    luego(0, empezar);
    // La solución solo sale cuando ya no se puede contestar.
    const ve = () => { const f = frases[ronda - 1]; return { ronda, rondas: frases.length, frase: f?.t ?? null, abierto, desde, tiempo: TIEMPO, verdad: f && !abierto ? f.v : null, x: f && !abierto ? f.x : null }; };
    return {
      accion(id, a) {
        if (!abierto || a.k !== ronda || dicho.has(id) || typeof a.v !== 'boolean') return;
        dicho.set(id, { v: a.v, ms: Math.min(TIEMPO, Math.max(0, ahora() - desde)) });
        if (dentro().every((x) => dicho.has(x))) cerrar();
      },
      tele: () => ({ ...ve(), han: [...dicho.keys()], dicho: abierto ? null : Object.fromEntries([...dicho].map(([id, d]) => [id, d.v])), suma: objeto(suma) }),
      movil: (id) => ({ ...ve(), dicho: dicho.get(id)?.v ?? null }),
      puntos: () => suma,
    };
  },
};

/* Caza uvas: tocar las uvas que asoman y dejar en paz el carbón. */
const VALE = { uva: 1, oro: 3, carbon: -3 };
const topos = {
  id: 'topos', ms: 45_500, min: 1,
  crear({ ids, t0, ahora, azar }) {
    const cosas = []; const libre = Array(12).fill(0);
    for (let t = 500; t < 43_000;) {
      const k = t / 43_000; const dura = Math.round(1500 - k * 820);
      const huecos = libre.map((h, i) => (h < t ? i : -1)).filter((i) => i >= 0);
      const en = huecos[Math.floor(azar() * huecos.length)];
      const r = azar();
      if (en !== undefined) { cosas.push({ t: Math.round(t), dura, en, que: r < 0.09 ? 'oro' : r < 0.4 + k * 0.12 ? 'carbon' : 'uva' }); libre[en] = t + dura + 250; }
      t += entre(azar, 260, 620) * (1.15 - k * 0.5);
    }
    const suma = new Map(ids.map((id) => [id, null]));
    const hechas = new Map(ids.map((id) => [id, new Set()]));
    const ultima = new Map();
    return {
      accion(id, a) {
        const c = Number.isInteger(a.k) ? cosas[a.k] : null;
        if (!c || hechas.get(id).has(a.k)) return;
        const t = ahora() - t0;
        if (t < c.t - 300 || t > c.t + c.dura + 900) return;
        hechas.get(id).add(a.k);
        suma.set(id, (suma.get(id) ?? 0) + VALE[c.que]);
        ultima.set(id, { k: a.k, que: c.que });
      },
      tele: () => ({ cosas, suma: objeto(suma), ultima: objeto(ultima) }),
      movil: (id) => ({ cosas, hechas: [...hechas.get(id)], suma: suma.get(id) ?? 0 }),
      puntos: () => suma,
    };
  },
};

export const MINIJUEGOS = new Map([uvas, cava, contar, petardo, luces, abuela, cuerda, rifa, brindis, cana, patata, votos, trola, topos].map((m) => [m.id, m]));
