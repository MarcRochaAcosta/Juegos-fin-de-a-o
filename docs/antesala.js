// Antes de jugar: quién está ya dentro, y el botón que pone el vídeo en marcha.
import { h } from './dom.js';
import { bulbs } from './luces.js';
import { retrato } from './retrato.js';

const FRASES = {
  0: 'De momento, solo tú y tu esperanza.',
  1: 'Con una persona sola esto es un monólogo.',
  2: 'Dos ya son multitud. Si falta alguien, que espabile.',
};

// La del PC: todas las fichas bailando bajo el cartel.
export function antesala(game, gente, { jugar, directo }) {
  const cartel = bulbs(h('div', { class: 'sign as-cartel' },
    h('p', {}, game.name),
    h('h2', { class: 'letters' }, '¿Estamos todos?'),
    h('p', { class: 'as-frase' }, FRASES[gente.length] ?? `Sois ${gente.length}. Nadie se va hasta que alguien llore.`)), { gap: 34, inset: 15 });
  return h('div', { class: 'antesala' }, cartel,
    h('ul', { class: 'as-gente', style: `--n:${Math.max(3, gente.length > 6 ? Math.ceil(gente.length / 2) : gente.length)}` }, gente.map((p, i) => {
      const r = retrato(p, { entero: true });
      r.classList.add(`baila-${p.aspecto?.baile}`);
      return h('li', { 'data-k': p.name, class: p.online ? '' : 'off', style: `--i:${i * 70}ms` }, r, h('b', {}, p.name));
    })),
    h('div', { class: 'row as-botones' },
      h('button', { class: 'primary grande', disabled: !gente.length, onclick: jugar }, '¡Jugar!'),
      h('button', { class: 'quiet', disabled: !gente.length, onclick: directo }, 'Jugar sin vídeo')),
    h('p', { class: 'muted' }, 'Primero, un vídeo de minuto y medio con cómo se juega. Se puede saltar.'));
}

// La del móvil: esperar a Marc o mirar la tele.
export function espera(sala, game, yo, { vestidor }) {
  if (sala === 'video') return h('div', { class: 'espera mira' }, h('span', { class: 'es-tele', 'aria-hidden': 'true' }, '📺'), h('h2', { class: 'letters' }, '¡Mirad la tele!'), h('p', {}, 'Está saliendo cómo se juega. Luego no vale decir «es que nadie me lo ha explicado».'));
  const r = retrato(yo, { entero: true });
  r.classList.add(`baila-${yo.aspecto?.baile}`);
  return h('div', { class: 'espera' }, r, h('h2', { class: 'letters' }, '¡Estás dentro!'), h('p', {}, `${game.name} empieza cuando estéis todos. Marc le da al botón, que le hace ilusión.`), h('button', { class: 'gold', onclick: vestidor }, 'Personalizar mi ficha'));
}
