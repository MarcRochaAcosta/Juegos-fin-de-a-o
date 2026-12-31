// Bingo sin números: el bombo gira en el PC y cada móvil tiene su cartón.
import { bolas, especiales, retos } from './bingo-bolas.js';

export const CELLS = 15; // apaisado: 3 filas de 5
const COLUMNS = 5; // lo que hay que llenar para cantar línea
// Cuanta más gente, más bolas normales en el bombo. Se saca hasta que alguien cante bingo.
export const POR_PERSONA = 16; // como mínimo 15, para que nadie comparta casilla
export const cuantas = (gente) => Math.min(bolas.length, POR_PERSONA * Math.max(2, gente));
export const SPIN_MS = 3000;
const PAUSE = { ball: 8000, crazy: 13000, line: 10000 }; // en automático
const FALSE_BLOCK_MS = 6000;
export const POINTS = { line: 3, bingo: 8 };
const CRAZY_FROM = 3; // entre dos bolas especiales salen al menos 3 normales
const CRAZY_CHANCE = 0.3;
export const HIELO_MS = 25_000;

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default {
  id: 'bingo',
  name: 'Bingo cañí',
  description: 'Sin números: bolas de memes y famosos, y especiales con mala leche.',

  create({ players, addPoints, after }) {
    let g;
    let auto = false;
    let nextTimer = null;
    let spinTimer = null;
    let serial = 0; // identifica cartones y novedades
    let locas = []; // bolas especiales por salir
    let mazo = []; // retos por salir: no se repite ninguno hasta que hayan salido todos
    const cards = new Map(); // idJugador -> { key, cells, marks, wrong, blockedUntil, comodin, helado }

    const nameOf = (id) => players().find((p) => p.id === id)?.name ?? 'Alguien';
    // Reparte las bolas que menos cartones tienen, para que se parezcan lo menos posible:
    // ni diez personas comparten casilla al repartir.
    function deal(id) {
      const otros = [...cards].filter(([x]) => x !== id).map(([, c]) => c.cells);
      const cells = [];
      const comunes = otros.map(() => 0); // cuántas lleva ya en común con cada cartón
      const peso = (b) => otros.reduce((n, c, i) => (c.includes(b) ? n + 100 + comunes[i] : n), 0);
      for (const bolsa = shuffle(g.juego); cells.length < CELLS;) {
        const b = bolsa.reduce((x, y) => (peso(y) < peso(x) ? y : x));
        bolsa.splice(bolsa.indexOf(b), 1); cells.push(b);
        otros.forEach((c, i) => { if (c.includes(b)) comunes[i] += 1; });
      }
      cards.set(id, { key: ++serial, cells: shuffle(cells), marks: new Set(), wrong: null, blockedUntil: 0, comodin: 0, helado: false });
    }
    // Deja en el bombo las bolas que tocan para `gente` personas. Si alguien llega a media
    // partida se añaden las suyas; si alguien se va, solo se quitan antes de empezar.
    function llena(gente) {
      const faltan = cuantas(gente) - g.juego.length;
      if (faltan > 0) {
        const nuevas = shuffle(bolas.filter((b) => !g.juego.includes(b))).slice(0, faltan);
        g.juego.push(...nuevas);
        g.bag = shuffle([...g.bag, ...nuevas]);
      } else if (faltan < 0 && g.phase === 'waiting') {
        const enCarton = new Set([...cards.values()].flatMap((c) => c.cells));
        const sobran = new Set(shuffle(g.juego.filter((b) => !enCarton.has(b))).slice(0, -faltan));
        g.juego = g.juego.filter((b) => !sobran.has(b));
        g.bag = shuffle(g.juego);
      }
    }
    const announce = (kind, extra) => { g.news = { n: ++serial, kind, ...extra }; };

    function reset() {
      clearTimeout(nextTimer);
      clearTimeout(spinTimer);
      auto = false;
      g = { phase: 'waiting', juego: [], bag: [], drawn: [], spinning: false, news: null, line: null, bingo: null, calm: 0 };
      cards.clear();
      llena(players().length);
      for (const p of players()) deal(p.id);
    }
    reset();

    function plan(ms) {
      clearTimeout(nextTimer);
      if (auto && g.phase === 'playing' && g.bag.length) nextTimer = after(ms, draw);
    }

    function draw() {
      clearTimeout(nextTimer);
      if (g.phase === 'ended' || g.spinning || !g.bag.length) return;
      g.phase = 'playing';
      g.spinning = true;
      const game = g;
      spinTimer = after(SPIN_MS, () => { if (g === game && g.phase === 'playing') reveal(); });
    }

    function reveal() {
      g.spinning = false;
      if (g.calm >= CRAZY_FROM && Math.random() < CRAZY_CHANCE) {
        g.calm = 0;
        crazy();
        plan(PAUSE.crazy);
        return;
      }
      g.calm += 1;
      const ball = g.bag.pop();
      g.drawn.push(ball);
      announce('ball', ball);
      plan(PAUSE.ball);
    }

    const alAzar = (l) => l[Math.floor(Math.random() * l.length)];
    const conMarcas = (n) => [...cards].filter(([, c]) => n(c.marks.size)).map(([id]) => id);
    const primero = () => { const m = Math.max(0, ...[...cards.values()].map((c) => c.marks.size)); return m ? alAzar(conMarcas((x) => x === m)) : null; };
    const ultimo = () => { const m = Math.min(...[...cards.values()].map((c) => c.marks.size)); return alAzar(conMarcas((x) => x === m)); };
    const borra = (c, n) => shuffle([...c.marks]).slice(0, n).map((i) => (c.marks.delete(i), c.cells[i].text));
    // Marca casillas de regalo, pero nunca la última: el bingo hay que ganárselo.
    const regala = (c, n) => shuffle(c.cells.map((_, i) => i).filter((i) => !c.marks.has(i))).slice(0, Math.max(0, Math.min(n, CELLS - 1 - c.marks.size))).map((i) => (c.marks.add(i), c.cells[i].text));

    // Cada especial hace lo suyo y devuelve la frase, o null si ahora no tiene sentido.
    const EFECTOS = {
      terremoto() {
        for (const c of cards.values()) {
          const order = shuffle(c.cells.map((_, i) => i));
          c.marks = new Set(order.flatMap((from, to) => (c.marks.has(from) ? [to] : [])));
          c.cells = order.map((i) => c.cells[i]);
          c.key = ++serial;
        }
        return 'Se han mezclado las casillas de todos los cartones.';
      },
      cambiazo() {
        if (cards.size < 2) return null;
        const ids = shuffle([...cards.keys()]);
        const old = ids.map((id) => cards.get(id));
        ids.forEach((id, i) => cards.set(id, { ...old[(i + 1) % ids.length], key: ++serial, wrong: null, blockedUntil: 0 }));
        return 'Vuestro cartón ahora lo tiene otro. Mirad el nuevo.';
      },
      fregona() {
        const n = [...cards.values()].map((c) => borra(c, 2).length).reduce((x, y) => x + y, 0);
        return n ? 'A todo el mundo se le han borrado dos marcas. Buscad cuáles y volved a marcarlas.' : null;
      },
      inspeccion() {
        const id = primero(); const c = cards.get(id); const nueva = c && shuffle(g.bag).find((b) => !c.cells.includes(b)); // al azar: la primera de la bolsa saldría la última
        if (!nueva) return null;
        const i = alAzar([...c.marks]); const vieja = c.cells[i].text;
        c.marks.delete(i); c.cells = c.cells.map((x, k) => (k === i ? nueva : x)); c.key = ++serial;
        return `A ${nameOf(id)} le embargan «${vieja}» y le dejan «${nueva.text}», que aún no ha salido.`;
      },
      hielo() {
        const id = primero(); if (!id || cards.size < 2) return null;
        // Va por marca y no por cartón: un cambiazo se lo puede haber llevado otra persona.
        const hielo = cards.get(id).helado = ++serial;
        after(HIELO_MS, () => { for (const c of cards.values()) if (c.helado === hielo) c.helado = false; });
        return `${nameOf(id)} no puede marcar ni cantar durante 25 segundos. Por ir ganando.`;
      },
      robin() {
        const rico = primero(); const pobre = ultimo();
        if (!rico || rico === pobre || cards.get(rico).marks.size === cards.get(pobre).marks.size) return null;
        borra(cards.get(rico), 1); regala(cards.get(pobre), 1);
        return `Le quita una marca a ${nameOf(rico)} y le regala una casilla a ${nameOf(pobre)}.`;
      },
      lider() { const id = primero(); return id && `${nameOf(id)} va en cabeza. Eso se paga: dos tragos, y sonriendo.`; },
      comodin() { for (const c of cards.values()) c.comodin = Math.min(2, c.comodin + 1); return 'Cada persona marca gratis la casilla que quiera. Elegid bien.'; },
      aguinaldo() { const l = conMarcas((n) => n < CELLS - 1); const id = l.length ? alAzar(l) : null; const r = id && regala(cards.get(id), 1); return id && `A ${nameOf(id)} le cae «${r[0]}» por la cara. Y encima reparte dos tragos.`; },
      farolillo() { if (cards.size < 2) return null; const id = ultimo(); const r = regala(cards.get(id), 2); return r.length ? `${nameOf(id)} va en la cola y se lleva ${r.length === 2 ? 'dos casillas' : 'una casilla'} de regalo. Ánimo.` : null; },
      dosPorUna() { if (g.bag.length < 2) return null; const dos = [g.bag.pop(), g.bag.pop()]; g.drawn.push(...dos); return `Salen dos de golpe: «${dos[0].text}» y «${dos[1].text}».`; },
      ronda: () => 'Brinda todo el mundo y un trago cada uno. Hasta Marc. Sobre todo Marc.',
      dedo() { const id = alAzar([...cards.keys()]); return `${nameOf(id)} señala a quien quiera y esa persona se bebe dos tragos.`; },
      zurda: () => 'Hasta la próxima bola especial se bebe con la mano mala. Quien falle, trago extra.',
      reto() {
        const [a, b] = shuffle([...cards.keys()]);
        for (;;) {
          if (!mazo.length) mazo = shuffle(retos);
          const r = mazo.pop();
          if ((r.includes('{A}') && !a) || (r.includes('{B}') && !b)) continue; // no hay gente para ese
          return r.replaceAll('{A}', nameOf(a)).replaceAll('{B}', nameOf(b));
        }
      },
    };
    function crazy() {
      for (let i = 0; i < 12; i++) {
        if (!locas.length) locas = shuffle(Object.entries(especiales).flatMap(([k, e]) => Array(e.veces).fill(k)));
        const cual = locas.pop();
        const joke = EFECTOS[cual]();
        if (!joke) continue; // ahora no pega: otra
        const { emoji, text, tono } = especiales[cual];
        return announce('crazy', { emoji, text, joke, tono, cual });
      }
      announce('crazy', { emoji: '🤪', text: '¡Reto!', joke: EFECTOS.reto(), tono: 'fiesta', cual: 'reto' });
    }

    const hasLine = (c) => [...Array(CELLS / COLUMNS).keys()].some((r) =>
      [...Array(COLUMNS).keys()].every((k) => c.marks.has(r * COLUMNS + k)));

    function claim(id, kind) {
      const c = cards.get(id);
      if (!c || g.phase !== 'playing' || !(kind in POINTS) || g[kind] || c.helado || Date.now() < c.blockedUntil) return;
      const right = kind === 'line' ? hasLine(c) : c.marks.size === CELLS;
      if (!right) {
        c.blockedUntil = Date.now() + FALSE_BLOCK_MS;
        announce('false', { who: nameOf(id), claim: kind, during: g.spinning });
        return;
      }
      g[kind] = id;
      addPoints(id, POINTS[kind]);
      announce(kind, { who: nameOf(id), points: POINTS[kind] });
      // Si el bombo estaba girando se para, para que se vea bien quién ha cantado.
      clearTimeout(spinTimer);
      g.spinning = false;
      if (kind === 'bingo') { g.phase = 'ended'; clearTimeout(nextTimer); auto = false; } else plan(PAUSE.line);
    }

    function mark(id, cell) {
      const c = cards.get(id);
      if (!c || g.phase !== 'playing' || c.helado || !Number.isInteger(cell) || !c.cells[cell]) return;
      if (g.drawn.includes(c.cells[cell])) c.marks.add(cell);
      else if (c.comodin && !c.marks.has(cell)) { c.comodin -= 1; c.marks.add(cell); }
      else c.wrong = { cell, n: ++serial };
    }

    return {
      onJoin(id) { if (!cards.has(id)) { llena(cards.size + 1); deal(id); } },
      onLeave(id) { cards.delete(id); llena(cards.size); },
      onEnd() { clearTimeout(nextTimer); clearTimeout(spinTimer); },

      onAction(who, action) {
        if (who.isAdmin) {
          if (action.type === 'draw') draw();
          if (action.type === 'auto') { auto = action.on === true; if (auto) draw(); else clearTimeout(nextTimer); }
          if (action.type === 'newGame') reset();
          return;
        }
        if (action.type === 'mark') mark(who.id, action.cell);
        if (action.type === 'claim') claim(who.id, action.kind);
        if (action.type === 'newCard' && g.phase === 'waiting') deal(who.id);
      },

      view(viewer) {
        const base = {
          phase: g.phase, spinning: g.spinning, news: g.news, line: g.line, bingo: g.bingo,
          drawn: g.drawn.map(({ emoji, text }) => ({ emoji, text })), left: g.bag.length,
        };
        if (viewer === null) {
          return {
            ...base, auto,
            // Las primeras de la bolsa: la próxima en salir es la última, así que no se chiva.
            inside: g.bag.slice(0, 26).map((b) => b.emoji),
            // Según lo marcado: si alguien va despistado, la pantalla no le avisa.
            missing: Object.fromEntries([...cards].map(([id, c]) => [id, CELLS - c.marks.size])),
          };
        }
        const c = cards.get(viewer);
        return {
          ...base,
          card: c && { key: c.key, cells: c.cells.map(({ emoji, text }) => ({ emoji, text })), marks: [...c.marks], wrong: c.wrong, comodin: c.comodin, helado: Boolean(c.helado) },
        };
      },
    };
  },
};
