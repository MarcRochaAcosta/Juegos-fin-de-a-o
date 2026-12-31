import { retrato } from './retrato.js';

// h('button', { class: 'primary', onclick: fn }, 'Texto') crea un elemento.
// El texto siempre se inserta como texto, nunca como HTML.
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'style') el.style.cssText = value;
    else if (typeof value === 'boolean') el.toggleAttribute(key, value);
    else el.setAttribute(key, value);
  }
  el.append(...clean(children));
  return el;
}
const clean = (children) => children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false);

// La cara de cada persona, tal como se la ha puesto en el vestidor.
export const dot = (player) => { const r = retrato(player); r.classList.add('dot'); return r; };

// Imagen del objeto de un juego (hecha con el taller 3D).
export const propImage = (id) => h('img', { src: `img/${id}.webp`, alt: '', onerror: (e) => { e.currentTarget.src = 'img/otro.webp'; } });

// Repinta una zona solo si sus datos han cambiado, para no perder un toque a medias.
export function painter() {
  const last = new Map();
  return (zone, data, build) => {
    const key = JSON.stringify(data);
    if (last.get(zone) === key) return;
    last.set(zone, key);
    zone.replaceChildren(...clean([build()]));
  };
}

// Pregunta con el estilo de la casa. Devuelve true si se acepta.
export function ask(text, yes, no = 'Cancelar') {
  return new Promise((done) => {
    const box = h('dialog', { class: 'ticket-wrap', onclose: () => { box.remove(); done(box.returnValue === 'si'); }, onclick: (e) => { if (e.target === box) box.close(); } },
      h('form', { method: 'dialog', class: 'ticket' }, h('p', {}, text),
        h('div', { class: 'row' }, h('button', { class: 'quiet', value: 'no' }, no), h('button', { class: 'primary', value: 'si' }, yes))));
    document.body.append(box);
    box.showModal();
  });
}
