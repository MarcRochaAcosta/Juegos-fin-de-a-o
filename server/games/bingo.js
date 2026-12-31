// Bingo sin números: el bombo gira en el PC y cada móvil tiene su cartón.
import { bolas, retos } from './bingo-bolas.js';

export const CELLS = 12; // 4 filas de 3
const COLUMNS = 3;
export const POOL = 40; // bolas distintas en cada partida
export const SPIN_MS = 3000;
const PAUSE = { ball: 8000, crazy: 13000, line: 10000 }; // en automático
const FALSE_BLOCK_MS = 6000;
export const POINTS = { line: 2, bingo: 5 };
const CRAZY_FROM = 5; // primera bola loca, como pronto, tras 5 bolas
const CRAZY_CHANCE = 0.2;

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Las bolas de partidas anteriores van al final de la cola, para que cada
// partida traiga cosas nuevas.
let recent = [];
function pickPool() {
  const fresh = shuffle(bolas.filter((b) => !recent.includes(b)));
  const pool = [...fresh, ...recent].slice(0, POOL);
  recent = [...recent.filter((b) => !pool.includes(b)), ...pool].slice(-Math.floor(bolas.length * 0.7));
  return pool;
}

export default {
  id: 'bingo',
  name: 'Bingo cañí',
  description: 'Sin números: memes y famosos con guasa.',

  create({ players, addPoints, after }) {
    let g;
    let auto = false;
    let nextTimer = null;
    let spinTimer = null;
    let serial = 0; // identifica cartones y novedades
    let mazo = []; // retos por salir: no se repite ninguno hasta que hayan salido todos
    const cards = new Map(); // idJugador -> { key, cells, marks, wrong, blockedUntil }

    const nameOf = (id) => players().find((p) => p.id === id)?.name ?? 'Alguien';
    const deal = (id) => cards.set(id, {
      key: ++serial, cells: shuffle(g.pool).slice(0, CELLS), marks: new Set(), wrong: null, blockedUntil: 0,
    });
    const announce = (kind, extra) => { g.news = { n: ++serial, kind, ...extra }; };

    function reset() {
      clearTimeout(nextTimer);
      clearTimeout(spinTimer);
      auto = false;
      const pool = pickPool();
      g = { phase: 'waiting', pool, bag: shuffle(pool), drawn: [], spinning: false, news: null, line: null, bingo: null, calm: 0 };
      cards.clear();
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

    function crazy() {
      const what = shuffle(cards.size > 1 ? ['mix', 'swap', 'dare'] : ['mix', 'dare'])[0];
      if (what === 'mix') {
        for (const c of cards.values()) {
          const order = shuffle(c.cells.map((_, i) => i));
          c.marks = new Set(order.flatMap((from, to) => (c.marks.has(from) ? [to] : [])));
          c.cells = order.map((i) => c.cells[i]);
          c.key = ++serial;
        }
        announce('crazy', { emoji: '🌪️', text: '¡Terremoto!', joke: 'Se han mezclado las casillas de todos los cartones.' });
      } else if (what === 'swap') {
        const ids = shuffle([...cards.keys()]);
        const old = ids.map((id) => cards.get(id));
        ids.forEach((id, i) => cards.set(id, { ...old[(i + 1) % ids.length], key: ++serial, wrong: null, blockedUntil: 0 }));
        announce('crazy', { emoji: '🔄', text: '¡Cambiazo!', joke: 'Vuestro cartón ahora lo tiene otro. Mirad el nuevo.' });
      } else {
        if (!mazo.length) mazo = shuffle(retos);
        announce('crazy', { emoji: '🤪', text: '¡Reto!', joke: mazo.pop() });
      }
    }

    const hasLine = (c) => [...Array(CELLS / COLUMNS).keys()].some((r) =>
      [...Array(COLUMNS).keys()].every((k) => c.marks.has(r * COLUMNS + k)));

    function claim(id, kind) {
      const c = cards.get(id);
      if (!c || g.phase !== 'playing' || !(kind in POINTS) || g[kind] || Date.now() < c.blockedUntil) return;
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
      if (!c || g.phase !== 'playing' || !Number.isInteger(cell) || !c.cells[cell]) return;
      if (g.drawn.includes(c.cells[cell])) c.marks.add(cell);
      else c.wrong = { cell, n: ++serial };
    }

    return {
      onJoin(id) { if (!cards.has(id)) deal(id); },
      onLeave(id) { cards.delete(id); },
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
          card: c && { key: c.key, cells: c.cells.map(({ emoji, text }) => ({ emoji, text })), marks: [...c.marks], wrong: c.wrong },
        };
      },
    };
  },
};
