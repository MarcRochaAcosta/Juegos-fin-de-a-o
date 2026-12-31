// Pantalla del móvil: elegir juego, pedir permiso y jugar.
import { espera } from './antesala.js';
import { ask, dot, h, painter, propImage } from './dom.js';
import { bulbs } from './luces.js';
import { retrato } from './retrato.js';
import { createStage } from './stage.js';
import { createVestidor } from './vestidor.js';

export function createPlayer(root, { net, me }) {
  const paint = painter();
  const vestidor = createVestidor({ net, me });
  const name = h('button', { class: 'me', 'title': 'Abrir el vestidor', onclick: () => vestidor.abre() });
  const mia = h('section', { class: 'mi-ficha' });
  const lobby = h('section', { class: 'stage' });
  const game = h('section', { class: 'stage' });
  const list = h('section', { class: 'players' });
  root.className = 'room';
  root.replaceChildren(
    h('header', { class: 'bar' }, name, h('button', { class: 'quiet', onclick: leave }, 'Salir')),
    mia, lobby, game, list);
  const slot = h('div');
  const previa = h('div');
  game.append(previa, slot, h('button', { class: 'quiet', onclick: leaveGame }, 'Cambiar de juego'));

  const stage = createStage(slot, () => ({
    me: { id: me, isAdmin: false }, serverNow: net.serverNow, send: (action) => net.send({ t: 'action', action }), vestidor: () => vestidor.abre(),
  }));

  // Mientras se juega, la pantalla del móvil no se apaga sola.
  let awake = null;
  async function keepAwake() {
    if (!last?.game || document.hidden || (awake && !awake.released)) return;
    try { awake = await navigator.wakeLock?.request('screen'); } catch { /* sin batería o sin permiso: da igual */ }
  }
  document.addEventListener('visibilitychange', keepAwake);

  let rejected = null; // último juego al que no le han dejado entrar
  let last = null;
  let myScore = null;
  let antes = null; // fase de la partida en la última pintada

  async function leave() {
    if (await ask('Si sales, pierdes tus puntos.', 'Salir', 'Me quedo')) net.leave();
  }
  async function leaveGame() {
    if (await ask('Saldrás de esta partida y tendrás que pedir permiso para volver. Tus puntos se quedan.', 'Salir', 'Me quedo')) net.send({ t: 'leaveGame' });
  }

  function buildLobby(state) {
    const asked = state.games.find((g) => g.id === state.request);
    return [
      h('h2', { class: 'letters' }, asked ? 'Llamando a la puerta…' : '¿A qué jugamos?'),
      asked && h('p', { class: 'muted' }, `Entrarás solo en ${asked.name} en cuanto Marc te acepte.`),
      state.games.map((g, i) => {
        const inside = state.players.filter((p) => p.gameId === g.id).length;
        const mine = g.id === state.request;
        const card = h('article', { class: mine ? 'pick sign asked' : asked ? 'pick dim' : 'pick', style: `--i:${i * 70}ms` },
          propImage(g.id),
          h('div', { class: 'text' },
            h('h3', {}, g.name),
            h('p', { class: 'muted' }, g.description),
            rejected === g.id && h('p', { class: 'error' }, 'Marc no te ha dejado entrar esta vez.'),
            inside > 0 && h('p', { class: 'inside' }, g.full ? `Lleno: ya son ${inside}` : `${inside} de ${g.max} dentro`)),
          mine
            ? h('button', { onclick: () => net.send({ t: 'cancel' }) }, 'Cancelar')
            : h('button', { class: 'primary', disabled: g.full, onclick: () => { rejected = null; net.send({ t: 'request', game: g.id }); } }, g.full ? 'Lleno' : 'Pedir entrar'));
        return mine ? bulbs(card, { gap: 27, inset: 12 }) : card;
      }),
    ];
  }

  function buildList(state) {
    const sorted = [...state.players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'es'));
    return [h('h2', {}, 'Clasificación'), h('ol', {}, sorted.map((p, i) => h('li', { class: `${p.online ? '' : 'off'} ${i === 0 && p.score > 0 ? 'lead' : ''}` },
      dot(p),
      h('span', { class: 'name' }, p.name, p.id === me ? ' (tú)' : '', !p.online && h('small', {}, 'Desconectado')),
      h('span', { class: p.id === me && myScore !== null && p.score > myScore ? 'score digits up' : 'score digits' }, String(p.score)))))];
  }

  return {
    update(state) {
      last = state;
      const mine = state.players.find((p) => p.id === me);
      if (mine) {
        paint(name, [mine.name, mine.color, mine.aspecto], () => [dot(mine), h('span', {}, mine.name), h('i', { 'aria-hidden': 'true' }, '✎')]);
        paint(mia, [mine.name, mine.aspecto], () => [retrato(mine, { entero: true }), h('div', {}, h('h2', {}, 'Tu ficha'), h('p', { class: 'muted' }, 'Así te verán en la tele, en todos los juegos.'), h('button', { class: 'gold', onclick: () => vestidor.abre() }, 'Personalizar'))]);
        vestidor.update(mine, state.players.filter((p) => p.id !== me));
      }
      mia.hidden = Boolean(state.game);
      // Si empieza algo que jugar, el vestidor se quita de en medio.
      const fase = state.game?.state.fase ?? null;
      if (fase !== antes && ['explica', 'mini', 'dados'].includes(fase)) vestidor.cierra();
      antes = fase;
      // Antes de empezar se espera a Marc; durante el vídeo, se mira la tele.
      const sala = state.game?.sala ?? 'juego';
      const falta = Boolean(state.game) && (sala === 'video' || (sala === 'espera' && state.game.id !== 'tablero'));
      if (sala === 'video') vestidor.cierra();
      lobby.hidden = Boolean(state.game);
      game.hidden = !state.game;
      if (state.game) {
        rejected = null;
        keepAwake();
        previa.hidden = !falta;
        if (falta && mine) {
          stage.clear();
          const g = state.games.find((x) => x.id === state.game.id);
          paint(previa, [sala, g.id, sala === 'espera' && [mine.name, mine.aspecto]], () => espera(sala, g, mine, { vestidor: () => vestidor.abre() }));
        } else stage.show(state.game.id, state.game.state, state.players.filter((p) => p.gameId === state.game.id));
      } else {
        awake?.release?.().catch(() => {});
        awake = null;
        stage.clear();
        paint(lobby, [state.games, state.request, rejected, state.players.map((p) => p.gameId)], () => buildLobby(state));
      }
      paint(list, state.players, () => buildList(state));
      myScore = mine?.score ?? null;
    },
    onError: (texto) => vestidor.avisa(texto),
    onRejected(gameId) { rejected = gameId; if (last) this.update(last); },
  };
}
