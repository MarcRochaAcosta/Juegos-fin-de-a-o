// Parte visual del Pulsador. Plantilla para juegos nuevos:
//   mount(root, { me, send, serverNow }) crea la pantalla una vez y devuelve
//   update(estado, jugadores), que se llama cada vez que cambia algo.
import { dot, h, painter } from '../dom.js';
import { party } from '../fiesta.js';
import { bulbs } from '../luces.js';
import { retrato } from '../retrato.js';
import { sound } from '../sonido.js';

export function mount(root, { me, send }) {
  const paint = painter();
  const tv = me.isAdmin;
  const title = h('div', { 'aria-live': 'polite' });
  const sign = tv ? h('div', { class: 'sign' }, title) : null;
  const image = (name, cls) => h('img', { src: `img/boton-${name}.webp`, alt: '', class: cls, draggable: 'false' });
  const button = h('button', { class: 'buzz-button', 'aria-label': 'Pulsar' }, image('apagado', 'off'), image('arriba', 'up'), image('abajo', 'down'));
  const order = h('ol');
  const press = () => { if (!button.disabled) { navigator.vibrate?.(40); send({ type: 'press' }); } };
  // pointerdown responde antes que click; el teclado sigue funcionando con click.
  button.addEventListener('pointerdown', press);
  button.addEventListener('click', (e) => { if (e.detail === 0) press(); });
  button.addEventListener('contextmenu', (e) => e.preventDefault());

  const open = h('button', { class: 'primary', onclick: () => { send({ type: 'open' }); sound.jaime('ahoraSi'); } }, 'Abrir pulsador');
  const correct = h('button', { class: 'gold', onclick: () => { party(); sound.fanfare(); setTimeout(() => { sound.jaime('acierto'); sound.jaime('unPunto', { veces: 2 }); }, 600); send({ type: 'correct' }); } }, 'Acierto: +1');
  const wrong = h('button', { onclick: () => { sound.boo(); setTimeout(() => sound.jaime('pasaTurno'), 700); send({ type: 'wrong' }); } }, 'Fallo: pasa turno');

  // La pantalla principal maneja la ronda, pero no pulsa.
  root.append(h('div', { class: tv ? 'buzz tv' : 'buzz' }, sign || title, !tv && button,
    tv && h('div', { class: 'row' }, open, correct, wrong), order));
  if (sign) bulbs(sign, { gap: 40, inset: 20 });
  let leader = null;

  return {
    unmount() { if (tv) sound.music(null); },
    update(state, players) {
      const who = (id) => players.find((p) => p.id === id);
      const nameOf = (id) => who(id)?.name ?? '';
      const first = state.presses[0];
      const pressed = state.presses.some((p) => p.id === me.id);
      const text = first
        ? (first.id === me.id ? '¡Te toca responder!' : tv ? `¡${nameOf(first.id)}!` : `Responde ${nameOf(first.id)}`)
        : state.open ? '¡Pulsa si lo sabes!' : 'Atentos a la pregunta…';
      const rapido = tv && first ? who(first.id) : null;
      paint(title, [text, rapido?.aspecto], () => {
        if (!rapido) return h('h2', { class: 'letters' }, text);
        const r = retrato(rapido, { entero: true }); r.classList.add(`baila-${rapido.aspecto?.baile}`);
        return h('div', { class: 'buzz-quien' }, r, h('div', {}, h('h2', { class: 'letters' }, text), rapido.aspecto?.grito && h('p', { class: 'grito' }, rapido.aspecto.grito)));
      });
      if (tv && first && first.id !== leader) { sound.buzz(); setTimeout(() => sound.firma(rapido?.aspecto?.sonido), 480); }
      leader = first?.id ?? null;
      if (tv) sound.music(first ? 'nada' : null, first ? 0.05 : 1); // silencio, que alguien va a contestar
      sign?.classList.toggle('hot', Boolean(first));
      button.disabled = !state.open || pressed;
      button.classList.toggle('live', state.open && !pressed);
      button.classList.toggle('hit', pressed);
      open.textContent = state.open ? 'Reiniciar pulsador' : 'Abrir pulsador';
      correct.disabled = wrong.disabled = !first;
      paint(order, state.presses.map((p) => [p.id, nameOf(p.id), who(p.id)?.aspecto, p.delay]), () => state.presses.map((p, i) =>
        h('li', { 'data-k': p.id }, who(p.id) && dot(who(p.id)), nameOf(p.id), i > 0 && h('span', { class: 'muted digits' }, `+${(p.delay / 1000).toFixed(2)} s`))), 'cola');
    },
  };
}
