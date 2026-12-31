import { retrato } from './retrato.js';

// h('button', { class: 'primary', onclick: fn }, 'Texto') crea un elemento.
// El texto siempre se inserta como texto, nunca como HTML.
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) escucha(el, key.slice(2), value);
    else if (key === 'style') el.style.cssText = value;
    else if (typeof value === 'boolean') el.toggleAttribute(key, value);
    else el.setAttribute(key, value);
  }
  el.append(...clean(children));
  return el;
}
// Quien escucha es siempre la misma función: así, al retocar un botón, basta con cambiarle lo que hace.
function escucha(el, tipo, fn) {
  if (!el._oye) el._oye = {};
  if (!(tipo in el._oye)) el.addEventListener(tipo, atiende);
  el._oye[tipo] = fn;
}
function atiende(e) { return this._oye[e.type]?.call(this, e); }

const clean = (children) => children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false);

// La cara de cada persona, tal como se la ha puesto en el vestidor.
export const dot = (player) => { const r = retrato(player); r.classList.add('dot'); return r; };

// Imagen del objeto de un juego (hecha con el taller 3D).
export const propImage = (id) => h('img', { src: `img/${id}.webp`, alt: '', onerror: (e) => { e.currentTarget.src = 'img/otro.webp'; } });

// ¿Es el mismo trozo de pantalla, con otros datos?
const encaja = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && a._firma === b._firma && a.dataset?.k === b.dataset?.k
  && (a.dataset?.k || a.nodeName === 'I' || a.classList?.[0] === b.classList?.[0]);
function retoca(a, b) {
  b._es = a; // quien guardara el nuevo, encuentra aquí el que se ve
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const [tipo, fn] of Object.entries(b._oye ?? {})) escucha(a, tipo, fn);
  if (!a._firma && !a._suyo) acopla(a, [...b.childNodes]);
}
// Deja en `padre` los hijos nuevos aprovechando los que ya había: lo que no cambia ni se toca,
// y así no parpadea ni repite su entrada. Con `data-k` se reconoce a cada uno aunque cambie de sitio.
function acopla(padre, nuevos) {
  const viejos = [...padre.childNodes];
  let i = 0;
  const quedan = nuevos.map((n) => {
    if (!(n instanceof Node)) n = document.createTextNode(String(n));
    const j = n.dataset?.k ? viejos.findIndex((v) => v && encaja(v, n)) : viejos.findIndex((v, x) => x >= i && v && encaja(v, n));
    if (j < 0) return n;
    const v = viejos[j]; viejos[j] = null;
    if (!n.dataset?.k) i = j + 1;
    retoca(v, n);
    return v;
  });
  for (const v of viejos) v?.remove();
  quedan.forEach((n, x) => {
    const hay = padre.childNodes;
    if (hay[x] === n) return;
    if (hay[x + 1] === n) padre.append(hay[x]); // baja uno: se mueve solo ese, no todos los demás
    else padre.insertBefore(n, hay[x] ?? null);
  });
}

// Repinta una zona solo si sus datos han cambiado, para no perder un toque a medias.
// `clave` dice qué se está enseñando: mientras sea la misma, se retoca lo que ya hay en pantalla.
export function painter() {
  const last = new Map();
  return (zone, data, build, clave) => {
    const key = JSON.stringify(data);
    const antes = last.get(zone);
    if (antes?.key === key) return;
    last.set(zone, { key, clave });
    const hijos = clean([build()]);
    if (clave !== undefined && antes?.clave === clave) acopla(zone, hijos); else zone.replaceChildren(...hijos);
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
