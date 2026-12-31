// Bingo cañí. En el PC: bombo en 3D, bola en grande y control de la partida.
// En el móvil: el cartón para marcar y cantar, apaisado: tres franjas de cinco casillas.
import { ask, dot, h, painter } from '../dom.js';
import { bigParty, party } from '../fiesta.js';
import { bulbs } from '../luces.js';
import { retrato } from '../retrato.js';
import { musica } from '../musica.js';
import { suenaBola } from '../sonido-bolas.js';
import { sound } from '../sonido.js';
import { createDrumStage } from './bingo-3d.js';
import { createDrum } from './bingo-bombo.js';

const CELLS = 15;
const FILA = 5;

const CLAIMS = { line: 'línea', bingo: 'bingo' };
const SUSPENSE = ['Redoble…', 'Silencio en la sala…', 'Que nadie respire…', 'Huele a croqueta…', 'Venga, venga, venga…', 'Aún no la mires…'];
const ABUCHEOS = ['Abucheo general.', 'Qué vergüenza, por favor.', 'Le puede la emoción.', 'Que alguien le revise las gafas.', 'Se le apunta para fregar los platos.'];
// Lo que se bebe por cantar en falso.
const TRAGOS = { line: 'un trago', bingo: 'dos tragos' };
const pick = (list, n) => list[n % list.length];

function describe(news) {
  if (news.kind === 'false') return { title: `¡${news.who} ha cantado ${CLAIMS[news.claim]} en falso!`, text: `${pick(ABUCHEOS, news.n)} Castigo: ${TRAGOS[news.claim]}.`, bad: true };
  if (news.kind === 'line') return { title: `¡Línea de ${news.who}!`, text: `+${news.points} puntos. Seguimos para bingo.` };
  if (news.kind === 'bingo') return { title: `¡Bingo de ${news.who}!`, text: `+${news.points} puntos. Los demás, a recoger las migas.` };
  return null;
}

export const mount = (root, options) => (options.me.isAdmin ? mountScreen(root, options) : mountCard(root, options));

/* ---------- Pantalla del PC ---------- */
function mountScreen(root, { send }) {
  const paint = painter();
  const canvas = h('canvas', { role: 'img', 'aria-label': 'Bombo del bingo' });
  const anchor = h('div', { style: 'width:100%' }); // aquí se para la bola grande
  const text = h('div', { class: 'bg-text', 'aria-live': 'polite' });
  const banner = h('div');
  const controls = h('div', { class: 'row bg-controls' });
  const missing = h('ul', { class: 'bg-left' });
  const history = h('ul', { class: 'bg-history' });
  const show = h('div', { class: 'bg-show' }, canvas, controls, h('div', { class: 'bg-side' }, anchor, text), banner);
  root.append(h('div', { class: 'bg' }, show, h('div', { class: 'bg-foot' }, missing, history)));

  let drum = null;
  let gone = false;
  let seen = null;
  let shown = null; // última bola o bola loca, para que un aviso no la borre
  let last = null;
  let voice = null;
  const later = (ms, fn) => { clearTimeout(voice); voice = setTimeout(fn, ms); };

  createDrumStage(canvas, anchor, { onHit: sound.clack, onLand: sound.ding }).catch((err) => {
    // Sin 3D: el bombo plano de siempre.
    console.warn(err);
    const flat = h('canvas', { style: 'inset:0 auto auto 4%;width:42%;height:auto;aspect-ratio:1' });
    canvas.replaceWith(flat);
    const simple = createDrum(flat, { onHit: sound.clack });
    return { ...simple, show(ball) { anchor.replaceChildren(...(ball ? [h('span', { class: 'bg-emoji2d' }, ball.emoji)] : [])); } };
  }).then((ready) => {
    if (gone) return ready.destroy();
    drum = ready;
    if (last) paintDrum(last, false);
  });

  function paintDrum(state, animate) {
    if (!drum) return;
    drum.setBalls(state.inside);
    drum.spin(state.spinning);
    if (!state.spinning) drum.show(shown && { ...shown, id: shown.n ?? shown.text }, animate);
  }

  function announce(news) {
    if (news.kind === 'ball' || news.kind === 'crazy') {
      // Aquí no habla nadie: cada bola suena a lo que es. La música se aparta un momento.
      if (news.kind === 'crazy') { sound.whoosh(); if (news.tono === 'bien') party(0.5); }
      later(news.kind === 'crazy' ? 650 : 420, () => { if (!sound.on) return; musica.agacha(true); suenaBola(news); later(1500, () => musica.agacha(false)); });
      return;
    }
    const d = describe(news);
    if (d.bad) sound.boo(); else sound.fanfare();
    if (news.kind === 'line') party();
    if (news.kind === 'bingo') bigParty();
    later(900, () => { if (d.bad) sound.cae(); else sound.aplauso(); });
  }

  function buildText(state) {
    text.classList.toggle('crazy', !state.spinning && shown?.kind === 'crazy');
    text.dataset.tono = (!state.spinning && shown?.tono) || '';
    if (state.spinning) return h('p', { class: 'bg-suspense' }, pick(SUSPENSE, state.drawn.length));
    if (!shown) return [h('h2', { class: 'letters' }, '¡Todo listo!'), h('p', {}, 'Cartón en horizontal: cinco seguidas hacen línea. Quien no quiera el suyo puede cambiarlo antes de la primera bola. Y cuando toque beber vale todo: cava, mosto o agua del grifo.')];
    return [shown.tono && h('p', { class: 'bg-tono' }, { mal: 'Bola de fastidiar', bien: 'Bola de la suerte', fiesta: 'Bola de fiesta' }[shown.tono]), h('h2', { class: 'letters' }, shown.text), shown.joke && h('p', {}, shown.joke)];
  }

  function buildControls(state) {
    const again = async () => (state.phase !== 'playing' || await ask('¿Empezar otra partida con cartones nuevos?', 'Otra partida')) && send({ type: 'newGame' });
    if (state.phase === 'ended') return h('button', { class: 'primary', onclick: again }, 'Otra partida');
    return [
      h('button', { class: 'primary', disabled: state.spinning || !state.left, onclick: () => send({ type: 'draw' }) },
        !state.left ? 'No quedan bolas' : state.phase === 'waiting' ? 'Sacar la primera bola' : 'Sacar bola'),
      h('button', { 'aria-pressed': String(state.auto), onclick: () => send({ type: 'auto', on: !state.auto }) }, state.auto ? 'Parar automático' : 'Automático'),
      state.phase === 'playing' && h('button', { class: 'quiet', onclick: again }, 'Otra partida'),
    ];
  }

  function update(state, players) {
    last = state;
    const fresh = Boolean(state.news) && state.news.n !== seen && seen !== null;
    const isBall = state.news?.kind === 'ball' || state.news?.kind === 'crazy';
    if (isBall) shown = state.news;
    else if (!shown && state.drawn.length) shown = { kind: 'ball', ...state.drawn.at(-1) };
    if (state.phase === 'waiting') shown = null;
    // Al abrir la pantalla a media partida no se repite lo que ya sonó.
    if (fresh) announce(state.news);
    if (state.spinning && !state.news?.during) { clearTimeout(voice); musica.agacha(false); }
    seen = state.news?.n ?? 0;

    paintDrum(state, fresh && isBall);
    const note = state.news && (!state.spinning || state.news.during) && describe(state.news);
    paint(banner, note && state.news.n, () => {
      if (!note) return null;
      const canta = players.find((p) => p.name === state.news.who);
      const r = canta && retrato(canta, { entero: true });
      if (r) r.classList.add(note.bad ? 'baila-tembleque' : `baila-${canta.aspecto?.baile}`);
      if (canta && fresh && !note.bad) setTimeout(() => sound.firma(canta.aspecto?.sonido), 900);
      return bulbs(h('div', { class: note.bad ? 'bg-banner sign bad' : 'bg-banner sign' }, r, h('div', {}, h('h2', { class: 'letters' }, note.title), h('p', {}, note.text), !note.bad && canta?.aspecto?.grito && h('p', { class: 'grito' }, canta.aspecto.grito))));
    });
    paint(text, [state.spinning, state.spinning ? state.drawn.length : shown?.n ?? shown?.text ?? null], () => buildText(state));
    paint(controls, [state.phase, state.spinning, state.left > 0, state.auto], () => buildControls(state), 'mandos');

    const close = players.map((p) => ({ id: p.id, name: p.name, color: p.color, aspecto: p.aspecto, left: state.missing[p.id] })).filter((p) => p.left !== undefined).sort((a, b) => a.left - b.left);
    paint(missing, close, () => close.map((p) => h('li', { 'data-k': p.id, class: p.left <= 2 ? 'hot' : '' }, h('span', { class: 'quien' }, dot(p), p.name),
      h('span', { class: 'grapes12', role: 'img', 'aria-label': `${CELLS - p.left} de ${CELLS}` }, Array.from({ length: CELLS }, (_, i) => h('i', { class: i < CELLS - p.left ? 'on' : '' }))))), 'faltan');
    paint(history, state.drawn, () => [...state.drawn].reverse().slice(state.spinning || !isBall ? 0 : 1).slice(0, 10).map((b) => h('li', { 'data-k': b.text }, `${b.emoji} ${b.text}`)), 'salidas');
  }

  return { update, unmount() { gone = true; clearTimeout(voice); musica.agacha(false); drum?.destroy(); } };
}

/* ---------- Cartón del móvil ---------- */
function mountCard(root, { me, send }) {
  const paint = painter();
  const top = h('div', { class: 'bg-strip', 'aria-live': 'polite' });
  const grid = h('div', { class: 'bg-grid' });
  const count = h('p');
  const cuenta = h('p', { class: 'bg-cuenta' });
  const actions = h('div', { class: 'bg-actions' });
  const list = h('ul', { class: 'bg-history' });
  const summary = h('summary');
  // Apaisado aunque el móvil tenga el giro bloqueado; quien lo prefiera de pie, tiene el botón.
  let tumbado = true;
  try { tumbado = localStorage.getItem('bingo-de-pie') !== 'si'; } catch { /* sin memoria: apaisado */ }
  const gira = h('button', { class: 'quiet bg-gira', onclick: () => {
    tumbado = !tumbado;
    try { localStorage.setItem('bingo-de-pie', tumbado ? 'no' : 'si'); } catch { /* da igual */ }
    caja.classList.toggle('tumbado', tumbado);
    if (last) update(last);
  } });
  const caja = h('div', { class: `bg bg-movil${tumbado ? ' tumbado' : ''}` }, top,
    h('div', { class: 'ticket-wrap' }, h('div', { class: 'ticket bg-card' }, h('header', {}, h('h3', {}, 'Bingo cañí'), count), grid)),
    actions, h('div', { class: 'bg-pie' }, cuenta, h('details', { class: 'bg-details' }, summary, list), gira));
  root.append(caja);
  let cells = [];
  let wrongSeen = null;
  let newsSeen = null;
  let hint = null; // aviso al tocar una casilla que no ha salido
  let hintTimer = null;
  let last = null;
  let gente = [];

  function buildTop(state) {
    if (state.card.helado) return [h('strong', {}, '🥶 ¡Congelado!'), h('p', {}, 'Un ratito sin marcar ni cantar. Por ir ganando.')];
    if (hint) return h('p', { class: 'error' }, hint);
    if (state.card.comodin && !state.spinning) return [h('strong', { class: 'gold' }, state.card.comodin > 1 ? '🃏 Tienes dos comodines' : '🃏 Tienes un comodín'), h('p', {}, 'Toca la casilla que quieras, aunque no haya salido.')];
    if (state.phase === 'waiting') return h('p', {}, 'Marca tú lo que vaya saliendo. ' + `Línea son cinco seguidas de ${tumbado ? 'lado a lado' : 'arriba abajo'}; bingo, el cartón entero.`);
    if (state.spinning && !state.news?.during) return h('p', { class: 'muted' }, 'El bombo está girando…');
    const d = state.news && describe(state.news);
    if (d) return [h('strong', { class: d.bad ? '' : 'gold' }, d.title), h('p', {}, d.text)];
    if (state.news?.kind === 'crazy') return [h('strong', { class: 'gold' }, `${state.news.emoji} ${state.news.text}`), h('p', {}, state.news.joke)];
    const ball = state.drawn.at(-1);
    return ball && h('strong', {}, `${ball.emoji} ${ball.text}`);
  }

  function buildActions(state) {
    if (state.phase === 'waiting') return h('button', { class: 'small', onclick: () => send({ type: 'newCard' }) }, 'Quiero otro cartón');
    if (state.phase === 'ended') return h('p', { class: 'muted hb-center' }, state.bingo === me.id ? '¡Has ganado! Marc prepara la siguiente.' : 'Partida terminada. Marc prepara la siguiente.');
    return [
      h('button', { class: state.line ? 'small' : 'gold', disabled: Boolean(state.line) || state.card.helado, onclick: () => send({ type: 'claim', kind: 'line' }) }, state.line ? 'Línea ya cantada' : '¡Línea!'),
      h('button', { class: 'primary', disabled: state.card.helado, onclick: () => send({ type: 'claim', kind: 'bingo' }) }, '¡Bingo!'),
    ];
  }

  function update(state, players = gente) {
    last = state; gente = players;
    const yo = players.find((p) => p.id === me.id);
    const { card, news } = state;
    if (!card) return;
    paint(grid, card.key, () => {
      cells = card.cells.map((c, i) => h('button', { class: Math.floor(i / FILA) % 2 ? 'bg-cell par' : 'bg-cell', style: `--n:${i}`, onclick: () => { navigator.vibrate?.(12); send({ type: 'mark', cell: i }); } },
        h('span', { 'aria-hidden': 'true' }, c.emoji), h('b', { style: `--w:${Math.max(...c.text.split(' ').map((w) => w.length))}` }, c.text)));
      return cells;
    });
    // Cada casilla se marca con el sello de uno.
    cells.forEach((el, i) => {
      const on = card.marks.includes(i);
      const clave = on && yo ? JSON.stringify(yo.aspecto) : '';
      if ((el.dataset.sello ?? '') !== clave) { el.dataset.sello = clave; el.querySelector('.sello')?.remove(); if (clave) { const s = dot(yo); s.classList.add('sello'); el.append(s); } }
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', String(on));
    });
    grid.classList.toggle('helado', card.helado); grid.classList.toggle('comodin', card.comodin > 0 && !card.helado);
    count.textContent = cuenta.textContent = `${card.marks.length} de ${CELLS} uvas`;
    gira.textContent = tumbado ? '⟲ De pie' : '⟲ En horizontal';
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
    // Confeti solo en el móvil de quien ha cantado bien.
    if (news && news.n !== newsSeen) {
      if (newsSeen !== null && news.kind === 'line' && state.line === me.id) party();
      if (newsSeen !== null && news.kind === 'bingo' && state.bingo === me.id) bigParty();
      if (newsSeen !== null && news.kind === 'crazy') navigator.vibrate?.([60, 50, 60, 50, 160]);
    }
    newsSeen = news?.n ?? 0;
    paint(top, [tumbado, hint, card.helado, card.comodin, state.phase, state.spinning, news?.n, state.drawn.length], () => buildTop(state));
    paint(actions, [state.phase, state.line, state.bingo, card.helado], () => buildActions(state));
    summary.textContent = `Ya han salido (${state.drawn.length})`;
    summary.parentElement.hidden = !state.drawn.length;
    paint(list, state.drawn, () => [...state.drawn].reverse().map((b) => h('li', {}, `${b.emoji} ${b.text}`)));
  }

  return { update, unmount() { clearTimeout(hintTimer); } };
}
