// Reloj hasta las uvas y la sorpresa de medianoche.
import { h } from './dom.js';
import { bigParty } from './fiesta.js';

const pad = (n) => String(n).padStart(2, '0');
const nextYear = () => new Date(new Date().getFullYear() + 1, 0, 1);

export function countdown(el) {
  const digits = h('span', { class: 'clock-digits', 'aria-hidden': 'true' });
  const spoken = h('span', { class: 'clock-label' });
  el.append(digits, spoken);
  let before = '';
  function tick() {
    const left = Math.floor((nextYear() - new Date()) / 1000);
    const days = Math.floor(left / 86400);
    const text = `${pad(Math.floor(left / 3600) % 24)}:${pad(Math.floor(left / 60) % 60)}:${pad(left % 60)}`;
    spoken.textContent = days > 0 ? `y ${days} ${days === 1 ? 'día' : 'días'} para las uvas` : 'para las uvas';
    if (text.length !== before.length) digits.replaceChildren(...[...text].map((c) => (c === ':' ? h('i', {}, ':') : h('b', {}, h('span', {}, c)))));
    else [...text].forEach((c, i) => { if (c !== before[i]) digits.children[i].replaceChildren(h('span', {}, c)); });
    before = text;
  }
  tick();
  setInterval(tick, 1000);
}

export function celebrate(year = new Date().getFullYear()) {
  const close = () => box.remove();
  const box = h('button', { class: 'midnight', onclick: close }, h('b', { class: 'letters' }, `¡Feliz ${year}!`), h('span', {}, 'Toca para seguir jugando'));
  document.body.append(box);
  bigParty();
  navigator.vibrate?.([120, 80, 120, 80, 300]);
  setTimeout(close, 20000);
}

// A las 00:00 lo celebran todas las pantallas a la vez.
export function waitForMidnight() {
  let year = new Date().getFullYear();
  setInterval(() => {
    const now = new Date();
    if (now.getFullYear() !== year) { year = now.getFullYear(); celebrate(year); }
  }, 250);
}
