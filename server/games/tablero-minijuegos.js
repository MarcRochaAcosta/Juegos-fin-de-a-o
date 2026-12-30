// Los minijuegos. Juegan todos a la vez, hasta 10 personas.
//
// Cada uno tiene `id`, `ms` (lo que dura como mucho), `min` (jugadores que necesita)
// y `crear({ ids, t0, ahora, luego, azar, acabar, dentro })`, que devuelve:
//   accion(id, a)  lo que manda un móvil
//   tele()         lo que se ve en el PC (lo ve todo el mundo: nada secreto)
//   movil(id)      lo que ve ese móvil
//   puntos()       Map id -> número; más es mejor, null si no ha participado
// `t0` es cuándo empieza de verdad, tras la cuenta atrás. `luego(ms, fn)` programa algo,
// `acabar()` lo termina antes de tiempo y `dentro()` son los que siguen conectados.

const entre = (azar, a, b) => a + azar() * (b - a);
const barajar = (azar, lista) => {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
};
const objeto = (mapa) => Object.fromEntries(mapa);

/* 12 campanadas, 12 uvas: tocar justo cuando suena cada una. */
const uvas = {
  id: 'uvas', ms: 17_500, min: 1,
  crear({ ids, t0, ahora, azar }) {
    let t = t0 + 1500;
    const golpes = Array.from({ length: 12 }, (_, i) => { const at = Math.round(t); t += (1450 - i * 70) * entre(azar, 0.86, 1.14); return at; });
    const suma = new Map(ids.map((id) => [id, null]));
    const comidas = new Map(ids.map((id) => [id, new Set()]));
    const ultima = new Map();
    return {
      accion(id, a) {
        const k = a.k;
        if (!Number.isInteger(k) || !golpes[k] || !Number.isFinite(a.dif) || comidas.get(id).has(k)) return;
        if (Math.abs(ahora() - golpes[k]) > 2500) return; // llega de otro momento
        const d = Math.abs(a.dif);
        const nota = d < 80 ? 3 : d < 160 ? 2 : d < 270 ? 1 : 0;
        comidas.get(id).add(k);
        suma.set(id, (suma.get(id) ?? 0) + nota);
        ultima.set(id, { k, nota });
      },
      tele: () => ({ golpes, suma: objeto(suma), ultima: objeto(ultima) }),
      movil: (id) => ({ golpes, suma: suma.get(id) ?? 0, ultima: ultima.get(id) ?? null }),
      puntos: () => suma,
    };
  },
};

/* Agitar (tocar) la botella hasta que salte el corcho. */
export const META_CAVA = 75;
const cava = {
  id: 'cava', ms: 16_000, min: 1,
  crear({ ids, t0, ahora, acabar, dentro }) {
    const van = new Map(ids.map((id) => [id, 0]));
    const hechos = new Map(); // id -> cuándo
    return {
      accion(id, a) {
        const pasado = ahora() - t0;
        if (pasado < 0 || hechos.has(id) || !Number.isInteger(a.n) || a.n < 1) return;
        // Nadie toca más de 18 veces por segundo: lo que pase de ahí no cuenta.
        const n = Math.min(van.get(id) + a.n, Math.ceil((pasado / 1000) * 18) + 4, META_CAVA);
        van.set(id, Math.max(van.get(id), n));
        if (van.get(id) >= META_CAVA) hechos.set(id, pasado);
        if (dentro().every((x) => hechos.has(x))) acabar();
      },
      tele: () => ({ meta: META_CAVA, van: objeto(van), hechos: [...hechos.keys()] }),
      movil: (id) => ({ meta: META_CAVA, va: van.get(id) ?? 0, puesto: [...hechos.keys()].indexOf(id) + 1 }),
      puntos: () => new Map(ids.map((id) => [id, hechos.has(id) ? 1e6 - hechos.get(id) : van.get(id) || null])),
    };
  },
};

/* Contar las uvas que pasan volando por la tele. */
const VUELO = 10_000;
const ESTORBOS = ['🦆', '🥐', '🐈', '🍍', '⚽', '📻']; // cada una tiene su modelo en tablero-juegos-3d.js
const contar = {
  id: 'contar', ms: VUELO + 9_000, min: 1,
  crear({ ids, t0, ahora, azar, acabar, dentro, luego }) {
    const cuantas = Math.floor(entre(azar, 11, 27));
    const otras = Math.floor(entre(azar, 8, 16));
    const cosas = barajar(azar, [...Array(cuantas).fill('🍇'), ...Array.from({ length: otras }, (_, i) => ESTORBOS[i % ESTORBOS.length])])
      .map((e) => ({ e, t: Math.round(entre(azar, 0, VUELO - 2300)), y: +entre(azar, 0.1, 1).toFixed(2), z: +entre(azar, -1, 1).toFixed(2), lado: azar() < 0.5 ? 1 : -1 }));
    const dicho = new Map();
    let abierto = false;
    luego(VUELO, () => { abierto = true; });
    return {
      accion(id, a) {
        if (!abierto || !Number.isInteger(a.n) || a.n < 0 || a.n > 60 || dicho.has(id)) return;
        dicho.set(id, a.n);
        if (dentro().every((x) => dicho.has(x))) acabar();
      },
      tele: () => ({ cosas, abierto, dichos: [...dicho.keys()] }),
      movil: (id) => ({ abierto, dicho: dicho.get(id) ?? null }),
      final: () => ({ solucion: cuantas, dicho: objeto(dicho) }),
      puntos: () => new Map(ids.map((id) => [id, dicho.has(id) ? -Math.abs(dicho.get(id) - cuantas) : null])),
    };
  },
};

/* Aguantar el petardo todo lo posible y soltarlo antes de que explote. */
const petardo = {
  id: 'petardo', ms: 22_000, min: 1,
  crear({ ids, t0, ahora, azar, acabar, luego, dentro }) {
    const mecha = Math.round(entre(azar, 5_000, 15_000)); // secreto: no sale en ninguna vista
    const cogido = new Set();
    const soltado = new Map();
    let pum = false;
    const revisar = () => { if (!pum && soltado.size && dentro().every((id) => soltado.has(id))) acabar(1200); };
    luego(2500, revisar);
    luego(mecha, () => { pum = true; acabar(2600); });
    return {
      accion(id, a) {
        const t = ahora() - t0;
        if (pum || soltado.has(id) || t < -3500) return;
        if (a.coge === true && t < 2500) cogido.add(id);
        if (a.coge === false && cogido.has(id)) {
          cogido.delete(id);
          if (t > 0) { soltado.set(id, t); revisar(); } // antes de empezar no cuenta: puede volver a cogerlo
        }
      },
      tele: () => ({ cogido: [...cogido], soltado: objeto(soltado), pum }),
      movil: (id) => ({ cogido: cogido.has(id), soltado: soltado.get(id) ?? null, pum }),
      puntos: () => new Map(ids.map((id) => [id, soltado.get(id) ?? (cogido.has(id) ? 0 : null)])),
    };
  },
};

/* Repetir la secuencia de luces de la tele. */
const luces = {
  id: 'luces', ms: 95_000, min: 1,
  crear({ ids, ahora, azar, acabar, dentro, luego }) {
    const orden = Array.from({ length: 9 }, () => Math.floor(azar() * 4));
    let largo = 2;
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
      ritmo = Math.max(380, 760 - largo * 55);
      van = new Map();
      fase = 'mira';
      desde = ahora() + 700;
      luego(700 + largo * ritmo + 250, repetir);
    }
    function repetir() {
      fase = 'repite';
      desde = ahora();
      const esta = vuelta;
      luego(2600 + largo * 850, () => { if (vuelta === esta && fase === 'repite') cerrar(); });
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
        if (orden[n] !== a.luz) { fuera.add(id); } else {
          van.set(id, n + 1);
          if (n + 1 === largo) { nivel.set(id, largo); tiempo.set(id, tiempo.get(id) + ahora() - desde); }
        }
        if (dentro().every((x) => fuera.has(x) || (van.get(x) ?? 0) >= largo)) cerrar();
      },
      tele: () => ({ fase, desde, ritmo, largo, luces: fase === 'mira' ? orden.slice(0, largo) : null, fuera: [...fuera], van: objeto(van) }),
      movil: (id) => ({ fase, largo, va: van.get(id) ?? 0, fuera: fuera.has(id) }),
      puntos: () => new Map(ids.map((id) => [id, nivel.get(id) === null ? null : nivel.get(id) * 1e6 - tiempo.get(id)])),
    };
  },
};

/* Un, dos, tres, abuelita inglesa: correr solo cuando la abuela no mira. */
const abuela = {
  id: 'abuela', ms: 45_000, min: 1,
  crear({ ids, t0, ahora, azar, acabar, dentro, luego }) {
    const pos = new Map(ids.map((id) => [id, 0]));
    const corre = new Set();
    const pillado = new Map(); // id -> { n, hasta }
    const meta = new Map();
    let mira = 'no'; // no | avisa | si
    let desde = 0;
    const cambia = (a, ms, sigue) => { mira = a; desde = ahora(); luego(ms, sigue); };
    const tranquila = () => cambia('no', entre(azar, 1500, 3800), avisa);
    const avisa = () => cambia('avisa', 650, mirando);
    const mirando = () => cambia('si', entre(azar, 1300, 2600), tranquila);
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
          pos.set(id, Math.max(0, pos.get(id) - 30));
          continue;
        }
        pos.set(id, Math.min(100, pos.get(id) + dt * 12.5));
        if (pos.get(id) >= 100) meta.set(id, t - t0);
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

/* Tirar de la cuerda, por equipos. */
const cuerda = {
  id: 'cuerda', ms: 18_000, min: 2, equipos: true,
  crear({ ids, t0, ahora, azar, acabar, dentro }) {
    const lista = barajar(azar, ids);
    const equipo = new Map(lista.map((id, i) => [id, i % 2]));
    const total = new Map(ids.map((id) => [id, 0]));
    let nudo = 0; // de -100 (gana el 0) a 100 (gana el 1)
    let fin = false;
    return {
      accion(id, a) {
        const t = ahora() - t0;
        if (fin || t < 0 || !Number.isInteger(a.n) || a.n < 1) return;
        const n = Math.min(a.n, Math.max(0, Math.ceil((t / 1000) * 16) + 4 - total.get(id)));
        if (!n) return;
        total.set(id, total.get(id) + n);
        // Cuenta la media del equipo: si uno tiene menos gente, no sale perdiendo.
        const mio = equipo.get(id);
        const gente = dentro().filter((x) => equipo.get(x) === mio).length || 1;
        nudo += ((mio ? 1 : -1) * n * 1.9) / gente;
        if (Math.abs(nudo) >= 100) { nudo = Math.sign(nudo) * 100; fin = true; acabar(1400); }
      },
      tele: () => ({ nudo: Math.round(nudo), equipo: objeto(equipo), total: objeto(total), fin }),
      movil: (id) => ({ equipo: equipo.get(id), nudo: Math.round(nudo / 10) * 10, fin }),
      puntos: () => new Map(ids.map((id) => [id, Math.round(nudo) === 0 ? 1 : (nudo > 0) === (equipo.get(id) === 1) ? 1 : 0])),
    };
  },
};

/* La rifa: gana el número más alto que no haya elegido nadie más. */
const rifa = {
  id: 'rifa', ms: 16_000, min: 3,
  crear({ ids, acabar, dentro }) {
    const hasta = Math.max(5, ids.length + 1);
    const dicho = new Map();
    return {
      accion(id, a) {
        if (!Number.isInteger(a.n) || a.n < 1 || a.n > hasta || dicho.has(id)) return;
        dicho.set(id, a.n);
        if (dentro().every((x) => dicho.has(x))) acabar(600);
      },
      tele: () => ({ hasta, dichos: [...dicho.keys()] }),
      movil: (id) => ({ hasta, dicho: dicho.get(id) ?? null }),
      final: () => ({ dicho: objeto(dicho) }),
      puntos() {
        const veces = (n) => [...dicho.values()].filter((x) => x === n).length;
        return new Map(ids.map((id) => [id, !dicho.has(id) ? null : veces(dicho.get(id)) === 1 ? dicho.get(id) : 0]));
      },
    };
  },
};

/* Tocar en cuanto salga BRINDIS, y no con las palabras que se le parecen. */
const TRAMPAS = ['¡BRINCA!', '¡BRISA!', '¡BRINDAS!', '¡BIDÓN!', '¡BRÍO!', '¡BERLÍN!', '¡BRILLA!', '¡BIRRIA!'];
const brindis = {
  id: 'brindis', ms: 42_000, min: 1,
  crear({ ids, ahora, azar, acabar, dentro, luego }) {
    const RONDAS = 4;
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
      luego(entre(azar, 1300, 3000), () => {
        k += 1;
        buena = quedan === 0;
        palabra = buena ? '¡BRINDIS!' : trampas[k % trampas.length];
        if (!buena) return void luego(1000, () => { palabra = null; sigue(quedan - 1); });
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
        if (!buena) { toques.set(id, -1); suma.set(id, (suma.get(id) ?? 0) - 300); return; }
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

export const MINIJUEGOS = new Map([uvas, cava, contar, petardo, luces, abuela, cuerda, rifa, brindis].map((m) => [m.id, m]));
