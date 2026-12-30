// Parte visual del Pulsador. Plantilla para juegos nuevos:
//   mount(root, { me, send, serverNow }) crea la pantalla una vez y devuelve
//   update(estado, jugadores), que se llama cada vez que cambia algo.
import { h } from '../dom.js';

export function mount(root, { me, send }) {
  const title = h('h2', { 'aria-live': 'polite' });
  const button = h('button', { class: 'buzz-button' }, '¡Yo!');
  const order = h('ol');
  const press = () => { if (!button.disabled) send({ type: 'press' }); };
  // pointerdown responde antes que click; el teclado sigue funcionando con click.
  button.addEventListener('pointerdown', press);
  button.addEventListener('click', (e) => { if (e.detail === 0) press(); });

  const open = h('button', { class: 'primary', onclick: () => send({ type: 'open' }) }, 'Abrir pulsador');
  const correct = h('button', { onclick: () => send({ type: 'correct' }) }, 'Acierto: +1');
  const wrong = h('button', { onclick: () => send({ type: 'wrong' }) }, 'Fallo: pasa turno');

  // La pantalla principal maneja la ronda, pero no pulsa.
  root.append(h('div', { class: 'buzz' }, title, me.id && button, order,
    me.isAdmin && h('div', { class: 'row' }, open, correct, wrong)));

  return {
    update(state, players) {
      const nameOf = (id) => players.find((p) => p.id === id)?.name ?? '';
      const first = state.presses[0];
      const pressed = state.presses.some((p) => p.id === me.id);
      title.textContent = first
        ? (first.id === me.id ? '¡Te toca responder!' : `Responde ${nameOf(first.id)}`)
        : state.open ? '¡Pulsa si lo sabes!' : 'Atentos a la pregunta…';
      button.disabled = !state.open || pressed;
      open.textContent = state.open ? 'Reiniciar pulsador' : 'Abrir pulsador';
      correct.disabled = wrong.disabled = !first;
      order.replaceChildren(...state.presses.map((p, i) =>
        h('li', {}, nameOf(p.id), i ? h('span', { class: 'muted digits' }, ` +${(p.delay / 1000).toFixed(2)} s`) : '')));
    },
  };
}
