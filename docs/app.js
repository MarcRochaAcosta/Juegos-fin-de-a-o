// Entrada: identificarse como invitado o admin y abrir la pantalla que toca.
import { countdown } from './countdown.js';
import { h } from './dom.js';
import { createHost } from './host.js';
import { connect, serverUrl } from './net.js';
import { createPlayer } from './player.js';

const $ = (id) => document.getElementById(id);
let screen = null; // pantalla del jugador o del PC, una vez dentro

const grapes = [4, 3, 3, 2].flatMap((n, row) =>
  Array.from({ length: n }, (_, i) => [100 + (i - (n - 1) / 2) * 40 + (row === 2 ? 8 : 0), 52 + row * 33]));
document.querySelector('.grapes').innerHTML =
  '<path d="M100 40C100 20 108 10 122 4" fill="none" stroke="#8a6a45" stroke-width="6" stroke-linecap="round"/>' +
  grapes.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="21.5" fill="#b9dc62" stroke="#1c0f26" stroke-width="3"/><circle cx="${x - 7}" cy="${y - 7}" r="4.5" fill="#f3fbd8"/>`).join('');
countdown($('countdown'));

function selectTab(which) {
  for (const t of ['guest', 'admin']) {
    $(`tab-${t}`).setAttribute('aria-selected', String(t === which));
    $(`form-${t}`).hidden = t !== which;
  }
  showError(null);
}
$('tab-guest').onclick = () => selectTab('guest');
$('tab-admin').onclick = () => selectTab('admin');
// En el propio PC lo normal es abrir la pantalla principal.
if (location.hostname === 'localhost') selectTab('admin');

function showError(text) { $('error').textContent = text ?? ''; $('error').hidden = !text; }
function showStatus(text) { $('status').textContent = text ?? ''; $('status').hidden = !text; }
function show(which) { $('entry').hidden = which !== 'entry'; $('room').hidden = which !== 'room'; }

function submit(form, build) {
  form.onsubmit = (e) => {
    e.preventDefault();
    showError(null);
    if (!net?.send(build(new FormData(form)))) showError('Aún no hay conexión con el servidor. Espera un momento y vuelve a probar.');
  };
}
submit($('form-guest'), (f) => ({ t: 'guest', name: f.get('name') }));
submit($('form-admin'), (f) => ({ t: 'login', user: f.get('user'), password: f.get('password') }));

const handlers = {
  welcome(m) {
    $('form-admin').reset();
    showStatus(null);
    // Al reconectar se conserva la pantalla que ya estaba abierta.
    screen ??= m.role === 'host' ? createHost($('room'), { net }) : createPlayer($('room'), { net, me: m.you });
  },
  state(m) { if (screen) { show('room'); screen.update(m); } },
  invite(m) { screen?.setInvite?.(m); },
  rejected(m) { screen?.onRejected?.(m.game); },
  expired() { screen = null; show('entry'); showStatus(null); },
  error(m) { screen ? showStatus(m.message) : showError(m.message); },
  bye(m) {
    if (!m.reason) return location.reload();
    screen = null;
    $('room').className = 'room';
    $('room').replaceChildren(h('div', { class: 'panel' }, h('h2', {}, m.reason),
      h('button', { class: 'primary', onclick: () => location.reload() }, 'Volver a entrar')));
  },
};

let net = null;
if (serverUrl) {
  net = connect({
    onMessage: (m) => handlers[m.t]?.(m),
    onStatus: (s) => showStatus(s === 'open' ? null : screen ? 'Conexión perdida. Reconectando…' : 'Buscando la sala… Si tarda, pide a Marc el enlace más reciente.'),
  });
} else {
  $('access').hidden = true;
  $('no-server').hidden = false;
}
