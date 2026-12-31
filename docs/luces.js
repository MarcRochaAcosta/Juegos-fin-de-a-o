// Bombillas alrededor de un rótulo, como en un teatro. Se encienden por turnos.
import { h } from './dom.js';

export function bulbs(el, { gap = 30, inset = 13 } = {}) {
  const ring = h('span', { class: 'bulbs', 'aria-hidden': 'true' });
  ring._suyo = true; // las bombillas las coloca esta función, no quien repinta
  el.append(ring);
  let key = '';
  function place() {
    const w = el.clientWidth - inset * 2;
    const t = el.clientHeight - inset * 2;
    if (w <= 0 || t <= 0 || key === `${w}x${t}`) return;
    key = `${w}x${t}`;
    const nx = Math.max(2, Math.round(w / gap));
    const ny = Math.max(1, Math.round(t / gap));
    const spots = [];
    for (let i = 0; i < nx; i++) spots.push([(i / nx) * w, 0]);
    for (let i = 0; i < ny; i++) spots.push([w, (i / ny) * t]);
    for (let i = 0; i < nx; i++) spots.push([w - (i / nx) * w, t]);
    for (let i = 0; i < ny; i++) spots.push([0, t - (i / ny) * t]);
    ring.replaceChildren(...spots.map(([x, y], i) =>
      h('i', { style: `left:${inset + x}px;top:${inset + y}px;--d:${-(i % 3) * 0.4}s` })));
  }
  new ResizeObserver(place).observe(el);
  return el;
}
