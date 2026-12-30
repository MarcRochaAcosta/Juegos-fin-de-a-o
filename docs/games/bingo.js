// Bingo cañí. En el PC: bombo, bola en grande y control de la partida.
// En el móvil: el cartón para marcar y cantar.
import { h, painter } from '../dom.js';
import { createDrum } from './bingo-bombo.js';
import { createSound } from './bingo-sonido.js';

const CLAIMS = { line: 'línea', bingo: 'bingo' };
const SUSPENSE = ['Redoble…', 'Silencio en la sala…', 'Que nadie respire…', 'Huele a croqueta…', 'Venga, venga, venga…', 'Aún no la mires…'];
const ABUCHEOS = ['Abucheo general.', 'Qué vergüenza, por favor.', 'Le puede la emoción.', 'Que alguien le revise las gafas.', 'Se le apunta para fregar los platos.'];
const pick = (list, n) => list[n % list.length];

function describe(news) {
  if (news.kind === 'false') return { title: `¡${news.who} ha cantado ${CLAIMS[news.claim]} en falso!`, text: pick(ABUCHEOS, news.n), bad: true };
  if (news.kind === 'line') return { title: `¡Línea de ${news.who}!`, text: `+${news.points} puntos. Seguimos para bingo.` };
  if (news.kind === 'bingo') return { title: `¡Bingo de ${news.who}!`, text: `+${news.points} puntos. Los demás, a recoger las migas.` };
  return null;
}

export const mount = (root, options) => (options.me.isAdmin ? mountScreen(root, options) : mountCard(root, options));

/* ---------- Pantalla del PC ---------- */
function mountScreen(root, { send }) {
  const paint = painter();
  const sound = createSound();
  const canvas = h('canvas', { class: 'bg-drum', role: 'img', 'aria-label': 'Bombo del bingo' });
  const result = h('div', { class: 'bg-result', 'aria-live': 'polite' });
  const banner = h('div');
  const controls = h('div', { class: 'row bg-controls' });
  const missing = h('div');
  const history = h('div');
  root.append(h('div', { class: 'bg' },
    h('div', { class: 'bg-top' }, h('div', { class: 'bg-machine' }, canvas, controls), h('div', { class: 'bg-side' }, banner, result)),
    missing, history));
  const drum = createDrum(canvas, { onHit: sound.clack });
  let soundOn = true;
  let seen = null;
  let shown = null; // última bola o bola loca, para que un aviso no la borre
  let last = null;

  function announce(news) {
    if (news.kind === 'ball' || news.kind === 'crazy') {
      sound.ding();
      sound.say(`${news.kind === 'crazy' ? '¡Bola loca! ' : ''}${news.text}. ${news.joke}`);
      return;
    }
    const d = describe(news);
    if (d.bad) sound.boo(); else sound.fanfare();
    sound.say(`${d.title} ${d.text.replace(/^\+(\d+)/, '$1')}`);
  }

  function buildResult(state) {
    if (state.spinning) return h('p', { class: 'bg-suspense' }, pick(SUSPENSE, state.drawn.length));
    if (!shown) return [h('h2', {}, 'Todo listo'), h('p', { class: 'muted' }, 'Cada uno tiene su cartón en el móvil. Quien no lo quiera puede cambiarlo antes de la primera bola.')];
    return h('div', { class: shown.kind === 'crazy' ? 'bg-ball crazy' : 'bg-ball' },
      h('span', { class: 'bg-emoji', 'aria-hidden': 'true' }, shown.emoji),
      h('h2', {}, shown.text),
      shown.joke && h('p', {}, shown.joke));
  }

  function buildControls(state) {
    const again = () => (state.phase !== 'playing' || confirm('¿Empezar otra partida con cartones nuevos?')) && send({ type: 'newGame' });
    if (state.phase === 'ended') return h('button', { class: 'primary', onclick: again }, 'Otra partida');
    return [
      h('button', { class: 'primary', disabled: state.spinning || !state.left, onclick: () => send({ type: 'draw' }) },
        !state.left ? 'No quedan bolas' : state.phase === 'waiting' ? 'Sacar la primera bola' : 'Sacar bola'),
      h('button', { 'aria-pressed': String(state.auto), onclick: () => send({ type: 'auto', on: !state.auto }) }, state.auto ? 'Parar automático' : 'Automático'),
      h('button', { class: 'quiet', onclick: () => { soundOn = sound.toggle(); update(last.state, last.players); } }, soundOn ? 'Quitar sonido' : 'Poner sonido'),
      state.phase === 'playing' && h('button', { class: 'quiet', onclick: again }, 'Otra partida'),
    ];
  }

  function update(state, players) {
    last = { state, players };
    const fresh = state.news && state.news.n !== seen;
    if (state.news && (state.news.kind === 'ball' || state.news.kind === 'crazy')) shown = state.news;
    else if (!shown && state.drawn.length) shown = { kind: 'ball', ...state.drawn.at(-1) };
    if (state.phase === 'waiting') shown = null;
    // Al abrir la pantalla a media partida no se repite lo que ya sonó.
    if (fresh && seen !== null) announce(state.news);
    seen = state.news?.n ?? 0;

    drum.setBalls(state.inside);
    drum.spin(state.spinning);
    const note = state.news && describe(state.news);
    paint(banner, note && state.news.n, () => note && h('div', { class: note.bad ? 'bg-banner bad' : 'bg-banner' }, h('h2', {}, note.title), h('p', {}, note.text)));
    paint(result, [state.spinning, state.spinning ? state.drawn.length : shown?.n ?? shown?.text ?? null], () => buildResult(state));
    paint(controls, [state.phase, state.spinning, state.left > 0, state.auto, soundOn], () => buildControls(state));

    const close = players.map((p) => ({ name: p.name, color: p.color, left: state.missing[p.id] })).filter((p) => p.left !== undefined).sort((a, b) => a.left - b.left);
    paint(missing, state.phase === 'waiting' ? null : close, () => state.phase !== 'waiting' && [
      h('h3', {}, 'Casillas que les faltan por marcar'),
      h('ul', { class: 'bg-left' }, close.map((p) => h('li', { class: p.left <= 2 ? 'hot' : '', style: `--c:${p.color}` }, h('strong', { class: 'digits' }, String(p.left)), p.name)))]);
    paint(history, state.drawn, () => state.drawn.length > 0 && [
      h('h3', {}, `Han salido ${state.drawn.length}`),
      h('ul', { class: 'bg-history' }, [...state.drawn].reverse().map((b) => h('li', {}, `${b.emoji} ${b.text}`)))]);
  }

  return { update, unmount() { drum.destroy(); sound.stop(); } };
}

/* ---------- Cartón del móvil ---------- */
function mountCard(root, { me, send }) {
  const paint = painter();
  const top = h('div', { class: 'bg-strip', 'aria-live': 'polite' });
  const grid = h('div', { class: 'bg-grid' });
  const actions = h('div', { class: 'bg-actions' });
  const list = h('ul', { class: 'bg-history' });
  const summary = h('summary');
  root.append(h('div', { class: 'bg' }, top, grid, actions, h('details', { class: 'bg-details' }, summary, list)));
  let cells = [];
  let wrongSeen = null;
  let hint = null; // aviso al tocar una casilla que no ha salido
  let hintTimer = null;
  let last = null;

  function buildTop(state) {
    if (hint) return h('p', { class: 'error' }, hint);
    if (state.phase === 'waiting') return h('p', {}, 'Marca tú lo que vaya saliendo. Línea es una fila de lado a lado; bingo, el cartón entero.');
    if (state.spinning) return h('p', { class: 'muted' }, 'El bombo está girando…');
    const d = state.news && describe(state.news);
    if (d) return [h('strong', {}, d.title), h('p', {}, d.text)];
    if (state.news?.kind === 'crazy') return [h('strong', {}, `${state.news.emoji} ${state.news.text}`), h('p', {}, state.news.joke)];
    const ball = state.drawn.at(-1);
    return ball && h('strong', {}, `${ball.emoji} ${ball.text}`);
  }

  function buildActions(state) {
    if (state.phase === 'waiting') return h('button', { onclick: () => send({ type: 'newCard' }) }, 'Quiero otro cartón');
    if (state.phase === 'ended') return h('p', { class: 'muted hb-center' }, state.bingo === me.id ? '¡Has ganado! Marc prepara la siguiente.' : 'Partida terminada. Marc prepara la siguiente.');
    return [
      h('button', { disabled: Boolean(state.line), onclick: () => send({ type: 'claim', kind: 'line' }) }, state.line ? 'Línea ya cantada' : '¡Línea!'),
      h('button', { class: 'primary', onclick: () => send({ type: 'claim', kind: 'bingo' }) }, '¡Bingo!'),
    ];
  }

  function update(state) {
    last = state;
    const { card } = state;
    if (!card) return;
    paint(grid, card.key, () => {
      cells = card.cells.map((c, i) => h('button', { class: 'bg-cell', onclick: () => send({ type: 'mark', cell: i }) },
        h('span', { 'aria-hidden': 'true' }, c.emoji), h('b', {}, c.text)));
      return cells;
    });
    cells.forEach((el, i) => {
      const on = card.marks.includes(i);
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', String(on));
    });
    if (card.wrong && card.wrong.n !== wrongSeen) {
      wrongSeen = card.wrong.n;
      const el = cells[card.wrong.cell];
      el.classList.remove('no');
      void el.offsetWidth; // reinicia la animación si se toca dos veces
      el.classList.add('no');
      hint = `«${card.cells[card.wrong.cell].text}» todavía no ha salido.`;
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => { hint = null; cells.forEach((c) => c.classList.remove('no')); update(last); }, 1800);
    }
    paint(top, [hint, state.phase, state.spinning, state.news?.n, state.drawn.length], () => buildTop(state));
    paint(actions, [state.phase, state.line, state.bingo], () => buildActions(state));
    summary.textContent = `Ya han salido (${state.drawn.length})`;
    summary.parentElement.hidden = !state.drawn.length;
    paint(list, state.drawn, () => [...state.drawn].reverse().map((b) => h('li', {}, `${b.emoji} ${b.text}`)));
  }

  return { update, unmount() { clearTimeout(hintTimer); } };
}
