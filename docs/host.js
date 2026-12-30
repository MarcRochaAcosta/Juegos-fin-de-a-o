// Pantalla principal (el PC): invitar, conceder permisos y seguir las partidas.
// La puede ver todo el mundo, así que aquí nunca llegan secretos.
import { countdown } from './countdown.js';
import { dot, h, painter } from './dom.js';
import { createStage } from './stage.js';

export function createHost(root, { net }) {
  const paint = painter();
  const act = (what, extra = {}) => net.send({ t: 'host', do: what, ...extra });
  const clock = h('span', { class: 'digits' });
  countdown(clock);
  const requests = h('section', { class: 'requests', 'aria-live': 'polite' });
  const games = h('section', { class: 'stage' });
  const table = h('section', { class: 'stage' });
  const invite = h('section', { class: 'invite' });
  const list = h('section', { class: 'players' });
  root.className = 'host';
  root.replaceChildren(
    h('header', { class: 'bar' },
      h('strong', {}, 'Juegos de Fin de Año'),
      h('p', { class: 'countdown' }, clock, ' para las uvas'),
      h('button', { class: 'quiet', onclick: () => confirm('¿Cerrar la sesión de admin en esta pantalla?') && net.leave() }, 'Cerrar sesión')),
    h('div', { class: 'host-main' }, requests, games, table),
    h('aside', { class: 'host-side' }, invite, list));

  const tableBar = h('div', { class: 'row between' });
  const slot = h('div');
  table.append(tableBar, slot);

  let openGame = null; // partida que se está mostrando en grande
  let last = null;
  const stage = createStage(slot, (id) => ({
    me: { id: null, isAdmin: true }, serverNow: net.serverNow, send: (action) => act('action', { game: id, action }),
  }));
  const open = (id) => { openGame = id; update(last); };

  function buildRequests(asking, state) {
    if (!asking.length) return null;
    return [
      h('div', { class: 'row between' },
        h('h2', {}, asking.length === 1 ? 'Alguien quiere entrar' : `${asking.length} personas quieren entrar`),
        asking.length > 1 && h('button', { onclick: () => act('acceptAll') }, 'Aceptar a todos')),
      h('ul', {}, asking.map((p) => h('li', {},
        dot(p),
        h('span', { class: 'name' }, h('strong', {}, p.name), ` quiere jugar a ${state.games.find((g) => g.id === p.request)?.name}`),
        h('button', { class: 'yes', onclick: () => act('accept', { id: p.id }) }, 'Aceptar'),
        h('button', { onclick: () => act('reject', { id: p.id }) }, 'Rechazar')))),
    ];
  }

  function buildGames(state) {
    return [h('h2', {}, 'Juegos'), h('div', { class: 'game-grid' }, state.games.map((g) => {
      const inside = state.players.filter((p) => p.gameId === g.id);
      return h('article', { class: 'game-card' },
        h('h3', {}, g.name),
        h('p', { class: 'muted' }, g.description),
        inside.length
          ? h('p', { class: 'chips' }, inside.map((p) => h('span', { class: p.online ? 'chip' : 'chip off' }, dot(p), p.name)))
          : h('p', { class: 'muted' }, 'Todavía no hay nadie dentro.'),
        inside.length > 0 && h('button', { class: 'primary', onclick: () => open(g.id) }, 'Ver partida'));
    }))];
  }

  function buildTableBar(game) {
    return [
      h('button', { class: 'quiet', onclick: () => open(null) }, '← Todos los juegos'),
      h('h2', {}, game.name),
      h('button', { class: 'quiet', onclick: () => confirm(`¿Terminar la partida de ${game.name}? Todos volverán a elegir juego.`) && act('end', { game: game.id }) }, 'Terminar partida'),
    ];
  }

  function buildList(state) {
    const sorted = [...state.players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'es'));
    if (!sorted.length) return [h('h2', {}, 'Clasificación'), h('p', { class: 'muted' }, 'Aquí irán apareciendo tus amigos cuando abran el enlace.')];
    return [
      h('div', { class: 'row between' }, h('h2', {}, 'Clasificación'),
        h('button', { class: 'quiet', onclick: () => confirm('¿Poner todos los puntos a cero?') && act('resetScores') }, 'Poner a cero')),
      h('ol', {}, sorted.map((p) => h('li', { class: p.online ? '' : 'off' },
        dot(p),
        h('span', { class: 'name' }, p.name, p.online ? '' : ' · desconectado'),
        h('button', { class: 'quiet', 'aria-label': `Quitar un punto a ${p.name}`, onclick: () => act('points', { id: p.id, points: -1 }) }, '−'),
        h('span', { class: 'score digits' }, String(p.score)),
        h('button', { class: 'quiet', 'aria-label': `Dar un punto a ${p.name}`, onclick: () => act('points', { id: p.id, points: 1 }) }, '+'),
        h('button', { class: 'quiet', 'aria-label': `Sacar a ${p.name}`, onclick: () => confirm(`¿Sacar a ${p.name} de la sala? Perderá sus puntos.`) && act('kick', { id: p.id }) }, '✕')))),
    ];
  }

  async function copy(e, link) {
    const button = e.currentTarget;
    try { await navigator.clipboard.writeText(link); button.textContent = 'Enlace copiado'; }
    catch { button.textContent = 'No se pudo copiar: selecciona el texto'; }
    setTimeout(() => { button.textContent = 'Copiar enlace'; }, 2500);
  }

  function setInvite({ link, qr }) {
    paint(invite, link, () => (link ? [
      h('h2', {}, 'Entra desde el móvil'),
      h('img', { src: `data:image/svg+xml,${encodeURIComponent(qr)}`, alt: 'Código QR con el enlace para entrar' }),
      h('code', {}, link.replace('https://', '')),
      h('button', { onclick: (e) => copy(e, link) }, 'Copiar enlace'),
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
    requests.hidden = !asking.length;
    paint(requests, asking, () => buildRequests(asking, state));

    if (openGame && !state.tables[openGame]) openGame = null;
    games.hidden = Boolean(openGame);
    table.hidden = !openGame;
    if (openGame) {
      const game = state.games.find((g) => g.id === openGame);
      paint(tableBar, game, () => buildTableBar(game));
      stage.show(openGame, state.tables[openGame], state.players.filter((p) => p.gameId === openGame));
    } else {
      stage.clear();
      paint(games, [state.games, state.players.map((p) => [p.name, p.color, p.online, p.gameId])], () => buildGames(state));
    }
    paint(list, state.players.map(({ id, name, color, score, online }) => [id, name, color, score, online]), () => buildList(state));
  }

  return { update, setInvite };
}
