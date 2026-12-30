import { connect, serverUrl } from './net.js';
import { dot, h } from './dom.js';

const $ = (id) => document.getElementById(id);
let me = null; // { id, isAdmin }
let state = null;
let mounted = null; // { id, ui }
let lastRender = {};

/* ---------- Entrada ---------- */
const grapes = [4, 3, 3, 2].flatMap((n, row) =>
  Array.from({ length: n }, (_, i) => [100 + (i - (n - 1) / 2) * 40 + (row === 2 ? 8 : 0), 52 + row * 33]));
document.querySelector('.grapes').innerHTML =
  '<path d="M100 40C100 20 108 10 122 4" fill="none" stroke="#8a6a45" stroke-width="6" stroke-linecap="round"/>' +
  grapes.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="21.5" fill="#b9dc62" stroke="#1c0f26" stroke-width="3"/><circle cx="${x - 7}" cy="${y - 7}" r="4.5" fill="#f3fbd8"/>`).join('');

function tickCountdown() {
  const now = new Date();
  const left = Math.floor((new Date(now.getFullYear() + 1, 0, 1) - now) / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  const days = Math.floor(left / 86400);
  $('countdown').textContent = `${days ? `${days} d ` : ''}${pad(Math.floor(left / 3600) % 24)}:${pad(Math.floor(left / 60) % 60)}:${pad(left % 60)}`;
}
tickCountdown();
setInterval(tickCountdown, 1000);

function selectTab(which) {
  for (const t of ['guest', 'admin']) {
    $(`tab-${t}`).setAttribute('aria-selected', String(t === which));
    $(`form-${t}`).hidden = t !== which;
  }
  showError(null);
}
$('tab-guest').onclick = () => selectTab('guest');
$('tab-admin').onclick = () => selectTab('admin');

function showError(text) {
  $('error').textContent = text ?? '';
  $('error').hidden = !text;
}
function showStatus(text) {
  $('status').textContent = text ?? '';
  $('status').hidden = !text;
}
function show(screen) {
  $('entry').hidden = screen !== 'entry';
  $('room').hidden = screen !== 'room';
}

function submit(form, build) {
  form.onsubmit = (e) => {
    e.preventDefault();
    showError(null);
    if (!net?.send(build(new FormData(form)))) showError('Aún no hay conexión con el servidor. Espera un momento y vuelve a probar.');
  };
}
submit($('form-guest'), (f) => ({ t: 'guest', name: f.get('name') }));
submit($('form-admin'), (f) => ({ t: 'login', user: f.get('user'), password: f.get('password') }));

/* ---------- Conexión ---------- */
const handlers = {
  welcome(m) {
    me = { id: m.you, isAdmin: m.isAdmin };
    $('form-admin').reset();
    showStatus(null);
  },
  state(m) { state = m; if (me) render(); },
  expired() { me = null; unmountGame(); show('entry'); showStatus(null); },
  error(m) { me ? showStatus(m.message) : showError(m.message); },
  bye(m) {
    if (!m.reason) return location.reload();
    if (m.reason.includes('sacado')) net.forget();
    unmountGame();
    $('room').replaceChildren(h('div', { class: 'panel' }, h('h2', {}, m.reason),
      h('button', { class: 'primary', onclick: () => location.reload() }, 'Volver a entrar')));
  },
};

let net = null;
if (serverUrl) {
  net = connect({
    onMessage: (m) => handlers[m.t]?.(m),
    onStatus: (s) => showStatus(s === 'open' ? null : me ? 'Conexión perdida. Reconectando…' : 'Buscando la sala… Si tarda, pide a Marc el enlace más reciente.'),
  });
} else {
  $('access').hidden = true;
  $('no-server').hidden = false;
}

$('leave').onclick = () => {
  if (!me.isAdmin && !confirm('Si sales, pierdes tus puntos. ¿Salir?')) return;
  net.forget();
  if (!net.send({ t: 'leave' })) location.reload();
};

/* ---------- Sala ---------- */
const admin = (action, extra = {}) => net.send({ t: 'admin', do: action, ...extra });

// Repinta una zona solo si sus datos han cambiado, para no perder clics a medias.
function paint(zone, data, build) {
  const key = JSON.stringify(data);
  if (lastRender[zone] === key) return;
  lastRender[zone] = key;
  $(zone).replaceChildren(...build().filter(Boolean));
}

function render() {
  show('room');
  const mine = state.players.find((p) => p.id === me.id);
  if (!mine) return;
  $('me').textContent = mine.name;
  paint('players', [state.players, state.game?.id], buildPlayers);
  if (state.game) renderGame();
  else {
    unmountGame();
    paint('stage', [state.games, state.invite], buildLobby);
  }
}

function buildPlayers() {
  const sorted = [...state.players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'es'));
  return [
    h('div', { class: 'row between' },
      h('h2', {}, 'Clasificación'),
      me.isAdmin && h('button', { class: 'quiet', onclick: () => confirm('¿Poner todos los puntos a cero?') && admin('resetScores') }, 'Poner a cero')),
    h('ol', {}, sorted.map((p) => h('li', { class: p.online ? '' : 'off' },
      dot(p),
      h('span', { class: 'name' }, p.name, p.id === me.id ? ' (tú)' : '', p.online ? '' : ' · desconectado'),
      me.isAdmin && h('button', { class: 'quiet', 'aria-label': `Quitar un punto a ${p.name}`, onclick: () => admin('points', { id: p.id, points: -1 }) }, '−'),
      h('span', { class: 'score digits' }, String(p.score)),
      me.isAdmin && h('button', { class: 'quiet', 'aria-label': `Dar un punto a ${p.name}`, onclick: () => admin('points', { id: p.id, points: 1 }) }, '+'),
      me.isAdmin && h('button', { class: 'quiet', style: p.isAdmin ? 'visibility:hidden' : '', 'aria-label': `Sacar a ${p.name}`, onclick: () => confirm(`¿Sacar a ${p.name} de la sala?`) && admin('kick', { id: p.id }) }, '✕')))),
  ];
}

function buildLobby() {
  if (!me.isAdmin) {
    return [h('h2', {}, 'Ya estás dentro'), h('p', { class: 'muted' }, 'Cuando Marc elija un juego, aparecerá aquí solo.')];
  }
  return [
    h('h2', {}, 'Elige un juego'),
    ...state.games.map((g) => h('div', { class: 'game-pick' },
      h('div', {}, h('strong', {}, g.name), h('p', { class: 'muted' }, g.description)),
      h('button', { class: 'primary', onclick: () => admin('start', { game: g.id }) }, 'Empezar'))),
    h('div', { class: 'invite' },
      h('strong', {}, 'Invitar a los amigos'),
      state.invite
        ? [h('code', {}, state.invite), h('button', { onclick: copyInvite }, 'Copiar enlace')]
        : h('p', { class: 'muted' }, 'El enlace aparecerá aquí cuando funcione. Con JUGAR.bat abierto, puede tardar varios minutos.')),
  ];
}

async function copyInvite(e) {
  const button = e.currentTarget;
  try { await navigator.clipboard.writeText(state.invite); button.textContent = 'Enlace copiado'; }
  catch { button.textContent = 'No se pudo copiar: selecciona el texto'; }
}

/* ---------- Juego en curso ---------- */
function unmountGame() {
  if (!mounted) return;
  mounted.ui?.unmount?.();
  mounted = null;
  lastRender.stage = null;
}

async function renderGame() {
  const { id } = state.game;
  if (mounted?.id !== id) {
    unmountGame();
    if (!/^[a-z0-9-]+$/.test(id)) return;
    const slot = mounted = { id, ui: null };
    lastRender.stage = null;
    const root = h('div');
    $('stage').replaceChildren(...[root, me.isAdmin && h('button', { class: 'quiet', onclick: () => admin('end') }, 'Terminar juego')].filter(Boolean));
    try {
      const game = await import(`./games/${id}.js`);
      if (mounted !== slot) return; // el juego cambió mientras cargaba
      slot.ui = game.mount(root, { me, send: (action) => net.send({ t: 'action', action }), serverNow: net.serverNow });
    } catch (err) {
      console.error(err);
      root.textContent = 'No se ha podido cargar el juego. Recarga la página.';
      return;
    }
  }
  if (state.game) mounted?.ui?.update(state.game.state, state.players);
}
