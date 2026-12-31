// Pantalla principal (el PC): invitar, conceder permisos y seguir las partidas.
// La puede ver todo el mundo, así que aquí nunca llegan secretos.
import { antesala } from './antesala.js';
import { countdown } from './countdown.js';
import { ask, dot, h, painter, propImage } from './dom.js';
import { createShowcase } from './escaparate.js';
import { abreGala } from './gala.js';
import { gramola } from './gramola.js';
import { musica } from './musica.js';
import { retrato } from './retrato.js';
import { sound } from './sonido.js';
import { createStage } from './stage.js';
import { ponVideo } from './video.js';

const AMBIENTE = { headbanz: 'charla', pulsador: 'charla' };

export function createHost(root, { net }) {
  const paint = painter();
  const act = (what, extra = {}) => net.send({ t: 'host', do: what, ...extra });
  const clock = h('p', { class: 'clock' });
  countdown(clock);
  musica.enciende();
  sound.prepara();
  const requests = h('section', { class: 'requests ticket-wrap', 'aria-live': 'polite' });
  const grid = h('div', { class: 'game-grid' });
  const games = h('section', { class: 'showcase' }, grid);
  const table = h('section', { class: 'stage' });
  const invite = h('section', { class: 'invite ticket-wrap' });
  const list = h('section', { class: 'players' });
  root.className = 'host';
  root.replaceChildren(
    h('header', { class: 'bar' },
      h('strong', {}, 'Juegos de Fin de Año'),
      clock,
      h('div', { class: 'row' }, gramola(), h('button', { class: 'quiet', onclick: async () => await ask('¿Cerrar la sesión de admin en esta pantalla?', 'Cerrar sesión') && net.leave() }, 'Cerrar sesión'))),
    h('div', { class: 'host-main' }, requests, games, table),
    h('aside', { class: 'host-side' }, invite, list));

  // La pantalla del PC no se apaga aunque nadie toque el ratón en un buen rato.
  let despierta = null;
  async function desvela() {
    if (document.hidden || (despierta && !despierta.released)) return;
    try { despierta = await navigator.wakeLock?.request('screen'); } catch { /* con poca batería no se puede: da igual */ }
  }
  document.addEventListener('visibilitychange', desvela);
  setInterval(desvela, 30_000);
  desvela();

  const tableBar = h('div', { class: 'table-bar' });
  const slot = h('div');
  const previa = h('div');
  table.append(tableBar, previa, slot);

  let openGame = null; // partida que se está mostrando en grande
  let last = null;
  let scores = new Map();
  let knocking = new Set(); // quién estaba ya pidiendo entrar
  let showcase = null;

  // Los objetos en 3D de la sala. Si el PC no puede con ellos, quedan sus fotos.
  async function openShowcase() {
    if (showcase) return;
    const canvas = h('canvas', { 'aria-hidden': 'true' });
    const mine = showcase = { destroy() { canvas.remove(); } };
    games.prepend(canvas);
    try {
      const ready = await createShowcase(canvas, grid);
      if (showcase !== mine) return ready.destroy();
      showcase = { destroy() { ready.destroy(); canvas.remove(); } };
      grid.classList.add('live');
    } catch (err) { console.warn(err); canvas.remove(); }
  }
  function closeShowcase() { showcase?.destroy(); showcase = null; grid.classList.remove('live'); }
  const stage = createStage(slot, (id) => ({
    me: { id: null, isAdmin: true }, serverNow: net.serverNow, send: (action) => act('action', { game: id, action }),
    visto: () => last?.salas?.[id] === 'juego', // ¿se ha puesto ya el vídeo en esta partida?
    estrena: (luego) => estrena(id, luego),
    directo: () => act('sala', { game: id, sala: 'juego' }),
  }));
  const open = (id) => { openGame = id; update(last); };

  // El vídeo de cómo se juega. Mientras dura, los móviles dicen «mirad la tele».
  let video = null; // { id, control }
  const dentro = (id) => last.players.filter((p) => p.gameId === id);
  function cierraVideo() { const v = video; video = null; v?.control?.cierra(); }
  async function proyecta(id, boton, alAcabar) {
    if (video) return;
    const mio = video = { id, control: null };
    const control = await ponVideo(id, { gente: dentro(id), boton, alAcabar: () => { if (video === mio) video = null; alAcabar?.(); } });
    if (video === mio) mio.control = control; else control.cierra();
  }
  function estrena(id, luego) {
    act('sala', { game: id, sala: 'video' });
    proyecta(id, '¡A jugar!', () => { act('sala', { game: id, sala: 'juego' }); luego?.(); });
  }

  // La entrada de cada persona: sale su ficha bailando y dice lo suyo.
  let conocidos = null;
  const cola = [];
  let entrando = false;
  function recibe() {
    const p = cola.shift();
    if (!p || openGame) { cola.length = 0; entrando = false; return; }
    entrando = true;
    const r = retrato(p, { entero: true });
    r.classList.add(`baila-${p.aspecto?.baile}`);
    const cartel = h('div', { class: 'llegada', role: 'status' }, r, h('div', {}, h('p', {}, '¡Ha llegado!'), h('h2', { class: 'letters' }, p.name), p.aspecto?.grito && h('p', { class: 'grito' }, p.aspecto.grito)));
    document.body.append(cartel);
    sound.firma(p.aspecto?.sonido);
    const dura = cola.length > 2 ? 2000 : 3300; // si llegan muchos de golpe, más deprisa
    setTimeout(() => cartel.classList.add('fuera'), dura);
    setTimeout(() => { cartel.remove(); recibe(); }, dura + 400);
  }

  function buildRequests(asking, state) {
    if (!asking.length) return null;
    const gameOf = (p) => state.games.find((g) => g.id === p.request) ?? {};
    return h('div', { class: 'ticket' },
      h('div', { class: 'row between' },
        h('h2', {}, asking.length === 1 ? 'Alguien quiere entrar' : `${asking.length} personas quieren entrar`),
        asking.length > 1 && asking.some((p) => !gameOf(p).full) && h('button', { class: 'primary', onclick: () => act('acceptAll') }, 'Aceptar a todos')),
      h('ul', {}, asking.map((p) => h('li', { 'data-k': p.id },
        dot(p),
        h('span', { class: 'name' }, h('strong', {}, p.name), ` quiere jugar a ${gameOf(p).name}`, gameOf(p).full && h('small', {}, ` Está lleno: ${gameOf(p).max} como mucho.`)),
        h('button', { class: 'primary', disabled: Boolean(gameOf(p).full), onclick: () => act('accept', { id: p.id }) }, 'Aceptar'),
        h('button', { onclick: () => act('reject', { id: p.id }) }, 'Rechazar')))));
  }

  function buildGames(state) {
    return state.games.map((g, i) => {
      const inside = state.players.filter((p) => p.gameId === g.id);
      return h('article', { class: 'game-card', 'data-k': g.id, style: `--i:${i * 90}ms` },
        h('div', { class: 'prop', 'data-prop': g.id }, propImage(g.id)),
        h('h3', {}, g.name),
        h('p', { class: 'muted' }, g.description),
        inside.length
          ? h('p', { class: 'chips' }, h('span', { class: 'chip muted' }, `${inside.length} de ${g.max}`), inside.map((p) => h('span', { class: p.online ? 'chip' : 'chip off', 'data-k': p.id }, dot(p), p.name)))
          : h('p', { class: 'chips muted' }, 'Todavía no hay nadie dentro.'),
        inside.length > 0 && h('button', { class: 'primary', onclick: () => open(g.id) }, 'Ver partida'));
    });
  }

  function buildTableBar(game, repetible) {
    return [
      h('button', { class: 'quiet', onclick: () => open(null) }, '← Todos los juegos'),
      h('h2', { class: 'letters' }, game.name),
      h('div', { class: 'tb-acciones' },
        repetible && h('button', { class: 'quiet', onclick: () => proyecta(game.id, 'Seguir jugando') }, 'Ver el vídeo'),
        h('button', { class: 'quiet', onclick: async () => await ask(`¿Terminar la partida de ${game.name}? Todos volverán a elegir juego.`, 'Terminar') && act('end', { game: game.id }) }, 'Terminar')),
    ];
  }

  function buildList(state) {
    const sorted = [...state.players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'es'));
    if (!sorted.length) return [h('h2', {}, 'Clasificación'), h('p', { class: 'muted' }, 'Aquí irán apareciendo tus amigos cuando abran el enlace.')];
    return [
      h('div', { class: 'row between' }, h('h2', {}, 'Clasificación'),
        h('button', { class: 'gold ga-abre', disabled: sorted[0].score <= 0 || sorted.length < 2, onclick: () => abreGala(last.players) }, 'Podio final')),
      h('ol', {}, sorted.map((p, i) => h('li', { 'data-k': p.id, class: `${p.online ? '' : 'off'} ${i === 0 && p.score > 0 ? 'lead' : ''}` },
        dot(p),
        h('span', { class: 'name' }, p.name, !p.online && h('small', {}, 'Fuera')),
        h('button', { class: 'quiet', 'aria-label': `Quitar un punto a ${p.name}`, onclick: () => act('points', { id: p.id, points: -1 }) }, '−'),
        h('span', { class: scores.has(p.id) && p.score > scores.get(p.id) ? 'score digits up' : 'score digits' }, String(p.score)),
        h('button', { class: 'quiet', 'aria-label': `Dar un punto a ${p.name}`, onclick: () => act('points', { id: p.id, points: 1 }) }, '+'),
        h('button', { class: 'quiet', 'aria-label': `Sacar a ${p.name}`, onclick: async () => await ask(`¿Sacar a ${p.name} de la sala? Perderá sus puntos.`, 'Sacar') && act('kick', { id: p.id }) }, '✕')))),
      h('div', { class: 'row' },
        h('button', { class: 'quiet', onclick: async () => await ask('¿Poner todos los puntos a cero?', 'A cero') && act('resetScores') }, 'Poner a cero')),
    ];
  }

  async function copy(e, link) {
    const button = e.currentTarget;
    try { await navigator.clipboard.writeText(link); button.textContent = 'Enlace copiado'; }
    catch { button.textContent = 'No se pudo copiar: selecciona el texto'; }
    setTimeout(() => { button.textContent = 'Copiar enlace'; }, 2500);
  }

  function setInvite({ link, qr }) {
    paint(invite, link, () => h('div', { class: 'ticket' }, link ? [
      h('h2', {}, 'Entra desde el móvil'),
      h('img', { src: `data:image/svg+xml,${encodeURIComponent(qr)}`, alt: 'Código QR con el enlace para entrar' }),
      h('code', {}, link.replace('https://', '')),
      h('div', { class: 'cut' }, h('button', { class: 'gold', onclick: (e) => copy(e, link) }, 'Copiar enlace')),
    ] : [
      h('h2', {}, 'Preparando el enlace…'),
      h('p', { class: 'muted' }, 'El enlace y el código QR aparecerán aquí cuando funcionen. Con JUGAR.bat abierto, puede tardar varios minutos.'),
    ]));
  }
  setInvite({ link: null });

  function update(state) {
    last = state;
    const asking = state.players.filter((p) => p.request);
    document.title = `${asking.length ? `(${asking.length}) ` : ''}Juegos de Fin de Año`;
    if (asking.some((p) => !knocking.has(p.id))) { sound.knock(); if (!openGame) setTimeout(() => sound.jaime('oye', { cada: 20_000 }), 450); }
    knocking = new Set(asking.map((p) => p.id));
    requests.hidden = !asking.length;
    paint(requests, [asking, state.games.map((g) => g.full)], () => buildRequests(asking, state), 'piden');

    if (openGame && !state.tables[openGame]) openGame = null;
    if (video && video.id !== openGame) cierraVideo();
    // En la sala, fiesta; en los juegos de hablar, bajita. La Ruta pone la suya según el momento.
    musica.capa('base', !openGame || state.salas?.[openGame] !== 'juego' ? 'menu' : AMBIENTE[openGame] ?? 'mapa');
    games.hidden = Boolean(openGame);
    table.hidden = !openGame;
    root.classList.toggle('playing', Boolean(openGame));
    // Un juego puede pedir la pantalla entera mientras se juega.
    root.classList.toggle('wide', Boolean(openGame && state.tables[openGame].wide));
    if (openGame) {
      closeShowcase();
      const game = state.games.find((g) => g.id === openGame);
      const gente = dentro(openGame);
      const id = openGame;
      // La Ruta tiene su propia salida, con el mapa; los demás esperan aquí.
      const falta = id !== 'tablero' && state.salas?.[id] !== 'juego';
      const repetible = !falta && (id !== 'tablero' || ['espera', 'fin'].includes(state.tables[id].fase));
      paint(tableBar, [game, repetible], () => buildTableBar(game, repetible), id);
      previa.hidden = !falta;
      if (falta) {
        stage.clear();
        paint(previa, [id, gente.map((p) => [p.name, p.aspecto, p.online])], () => antesala(game, gente, { jugar: () => estrena(id), directo: () => act('sala', { game: id, sala: 'juego' }) }), id);
      } else stage.show(id, state.tables[id], gente);
    } else {
      stage.clear();
      paint(previa, null, () => null);
      paint(grid, [state.games, state.players.map((p) => [p.name, p.aspecto, p.online, p.gameId])], () => buildGames(state), 'juegos');
      openShowcase();
    }
    list.classList.toggle('muchos', state.players.length > 6);
    root.classList.toggle('llena', state.players.length > 6);
    paint(list, state.players.map(({ id, name, aspecto, score, online }) => [id, name, aspecto, score, online]), () => buildList(state), 'lista');
    scores = new Map(state.players.map((p) => [p.id, p.score]));
    if (conocidos) for (const p of state.players) if (!conocidos.has(p.id)) cola.push(p);
    conocidos = new Set(state.players.map((p) => p.id));
    if (cola.length && !entrando) recibe();
  }

  return { update, setInvite };
}
