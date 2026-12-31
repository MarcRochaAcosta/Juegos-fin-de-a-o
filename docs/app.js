// Entrada: identificarse como invitado o admin y abrir la pantalla que toca.
import { countdown, waitForMidnight } from './countdown.js';
import { h } from './dom.js';
import { bulbs } from './luces.js';
import { createCurtain } from './telon.js';
import { createHost } from './host.js';
import { musica } from './musica.js';
import { connect, serverUrl } from './net.js';
import { createPlayer } from './player.js';
import { aplicaAjustes, aspectoGuardado } from './vestidor.js';

const $ = (id) => document.getElementById(id);
let screen = null; // pantalla del jugador o del PC, una vez dentro

aplicaAjustes();
const curtain = createCurtain($('telon'));
bulbs($('sign'));
waitForMidnight();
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
if (location.hostname === 'localhost') { selectTab('admin'); musica.capa('base', 'menu'); musica.enciende(); }

function showError(text) { $('error').textContent = text ?? ''; $('error').hidden = !text; }
function showStatus(text) { $('status').textContent = text ?? ''; $('status').hidden = !text; }

// Al entrar se abre el telón; al salir se vuelve a cerrar.
let shown = null;
function show(which) {
  if (shown === which) return;
  const entry = $('entry');
  if (which === 'room') {
    $('room').hidden = false;
    curtain.open(true);
    entry.classList.add('leaving');
    setTimeout(() => { if (shown === 'room') entry.hidden = true; }, shown ? 950 : 0);
    scrollTo(0, 0);
  } else {
    entry.classList.remove('leaving');
    entry.hidden = false;
    $('room').hidden = true;
    curtain.open(false);
  }
  shown = which;
}

function submit(form, build) {
  form.onsubmit = (e) => {
    e.preventDefault();
    showError(null);
    if (!net?.send(build(new FormData(form)))) showError('Aún no hay conexión con el servidor. Espera un momento y vuelve a probar.');
  };
}
submit($('form-guest'), (f) => ({ t: 'guest', name: f.get('name'), aspecto: aspectoGuardado() }));
submit($('form-admin'), (f) => ({ t: 'login', user: f.get('user'), password: f.get('password') }));

let statusTimer = null;
let aspectos = {};
let ultimo = null; // último estado de la sala
function pinta(m) {
  if (!screen) return;
  // Quien acaba de entrar espera a que llegue también su aspecto.
  m.players = m.players.map((p) => ({ ...p, aspecto: aspectos[p.id] ?? p.aspecto }));
  show('room');
  screen.update(m);
}
const handlers = {
  welcome(m) {
    $('form-admin').reset();
    showStatus(null);
    // Al reconectar se conserva la pantalla que ya estaba abierta.
    if (m.role !== 'host') musica.apaga(); // en los móviles no hay música: la pone el PC
    screen ??= m.role === 'host' ? createHost($('room'), { net }) : createPlayer($('room'), { net, me: m.you });
  },
  // El aspecto llega aparte, solo cuando alguien se cambia; aquí se junta con cada persona.
  aspectos(m) { aspectos = m.de; if (ultimo) pinta(ultimo); },
  state(m) { ultimo = m; pinta(m); },
  invite(m) { screen?.setInvite?.(m); },
  rejected(m) { screen?.onRejected?.(m.game); },
  expired() { screen = ultimo = null; show('entry'); showStatus(null); },
  error(m) {
    if (!screen) return showError(m.message);
    if (screen.onError?.(m.message)) return;
    showStatus(m.message);
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => showStatus(null), 4000);
  },
  bye(m) {
    if (!m.reason) return location.reload();
    screen = ultimo = null;
    show('room');
    $('room').className = 'room';
    $('room').replaceChildren(h('div', { class: 'ticket-wrap access' }, h('div', { class: 'ticket' }, h('h2', {}, m.reason),
      h('button', { class: 'primary', onclick: () => location.reload() }, 'Volver a entrar'))));
  },
};

let net = null;
if (serverUrl) {
  net = connect({
    onMessage: (m) => handlers[m.t]?.(m),
    onStatus: (s, returning) => {
      // Quien ya estaba dentro va directo a la sala, sin ver la portada.
      if (!screen && !returning) show('entry');
      showStatus(s === 'open' ? null : screen ? 'Conexión perdida. Reconectando…' : 'Buscando la sala… Si tarda, pide a Marc el enlace más reciente.');
    },
  });
} else {
  show('entry');
  $('access').hidden = true;
  $('no-server').hidden = false;
}
