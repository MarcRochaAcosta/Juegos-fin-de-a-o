// Pantalla del móvil: elegir juego, pedir permiso y jugar.
import { dot, h, painter } from './dom.js';
import { createStage } from './stage.js';

export function createPlayer(root, { net, me }) {
  const paint = painter();
  const name = h('strong');
  const lobby = h('section', { class: 'stage' });
  const game = h('section', { class: 'stage' });
  const list = h('section', { class: 'players' });
  root.className = 'room';
  root.replaceChildren(
    h('header', { class: 'bar' }, name, h('button', { class: 'quiet', onclick: leave }, 'Salir')),
    lobby, game, list);
  const slot = h('div');
  game.append(slot, h('button', { class: 'quiet', onclick: leaveGame }, 'Cambiar de juego'));

  const stage = createStage(slot, () => ({
    me: { id: me, isAdmin: false }, serverNow: net.serverNow, send: (action) => net.send({ t: 'action', action }),
  }));

  let rejected = null; // último juego al que no le han dejado entrar
  let last = null;

  function leave() {
    if (confirm('Si sales, pierdes tus puntos. ¿Salir?')) net.leave();
  }
  function leaveGame() {
    if (confirm('Saldrás de esta partida y tendrás que pedir permiso para volver. Tus puntos se quedan. ¿Salir?')) net.send({ t: 'leaveGame' });
  }

  function buildLobby(state) {
    const asked = state.games.find((g) => g.id === state.request);
    return [
      h('h2', {}, asked ? 'Esperando permiso…' : '¿A qué quieres jugar?'),
      asked && h('p', { class: 'muted' }, `Has pedido entrar en ${asked.name}. Entrarás solo en cuanto Marc te acepte.`),
      state.games.map((g) => {
        const inside = state.players.filter((p) => p.gameId === g.id).length;
        const mine = g.id === state.request;
        return h('div', { class: mine ? 'game-pick asked' : 'game-pick' },
          h('div', {},
            h('strong', {}, g.name),
            h('p', { class: 'muted' }, g.description),
            rejected === g.id && h('p', { class: 'error' }, 'Marc no te ha dejado entrar esta vez.'),
            inside > 0 && h('p', { class: 'inside' }, inside === 1 ? '1 persona dentro' : `${inside} personas dentro`)),
          mine
            ? h('button', { onclick: () => net.send({ t: 'cancel' }) }, 'Cancelar')
            : h('button', { class: 'primary', onclick: () => { rejected = null; net.send({ t: 'request', game: g.id }); } }, 'Pedir entrar'));
      }),
    ];
  }

  function buildList(state) {
    const sorted = [...state.players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'es'));
    return [h('h2', {}, 'Clasificación'), h('ol', {}, sorted.map((p) => h('li', { class: p.online ? '' : 'off' },
      dot(p),
      h('span', { class: 'name' }, p.name, p.id === me ? ' (tú)' : '', p.online ? '' : ' · desconectado'),
      h('span', { class: 'score digits' }, String(p.score)))))];
  }

  return {
    update(state) {
      last = state;
      name.textContent = state.players.find((p) => p.id === me)?.name ?? '';
      lobby.hidden = Boolean(state.game);
      game.hidden = !state.game;
      if (state.game) {
        rejected = null;
        stage.show(state.game.id, state.game.state, state.players.filter((p) => p.gameId === state.game.id));
      } else {
        stage.clear();
        paint(lobby, [state.games, state.request, rejected, state.players.map((p) => p.gameId)], () => buildLobby(state));
      }
      paint(list, state.players, () => buildList(state));
    },
    onRejected(gameId) { rejected = gameId; if (last) this.update(last); },
  };
}
