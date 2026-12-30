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

export const dot = (player) => h('span', { class: 'dot', style: `--c:${player.color}` });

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
