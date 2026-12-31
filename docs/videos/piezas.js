// Piezas que comparten los vídeos.
import { h } from '../dom.js';
import { retrato } from '../retrato.js';

export const btn = (t, clase = '') => h('span', { class: `btn ${clase}` }, t);
export const bola = (emoji, q = '#b3122a') => h('div', { class: 'vd-bola', style: `--q:${q}` }, emoji);
export const ficha = (icono, nombre, q, { mala, t } = {}) => h('div', { class: `vd-ficha ${mala ? 'mala' : ''}`, style: `--q:${q}${t ? `;--t:${t}` : ''}` }, h('span', { class: 'vd-emoji', style: 'font-size:92px' }, icono), h('b', {}, nombre));
export const pulsa = (b, e) => { b.classList.add('pulsado'); e.luego(190, () => b.classList.remove('pulsado')); };

// La rejilla de «no / sí», con el gesto que hace falta.
export function comparacion(e, quien, no, si) {
  const fila = (cara, q, texto, y, clase) => {
    const hueco = h('div', { style: `--q:${q}` });
    const p = e.cosa(h('div', { class: 'vd-panel' }, hueco, h('div', {}, texto)), { x: 800, y });
    const a = e.actor(quien, { alto: 330, cara });
    a.fuera.remove(); hueco.append(a.el); a.el.classList.add(clase);
    return p;
  };
  const p1 = fila('susto', '#ff9d8a', no, 215, 'vd-tiembla'); const p2 = fila('chulo', '#c6e85a', si, 545, 'vd-menea');
  p1.fuera.style.opacity = p2.fuera.style.opacity = 0;
  const ver = (p) => { p.fuera.style.opacity = 1; p.entra('golpe'); };
  return {
    no() { ver(p1); e.sound.mal(); e.emoji('❌', 150, { x: 1240, y: 215, entra: 'golpe', tarda: 160 }); },
    si() { ver(p2); e.sound.bien(); e.emoji('✅', 150, { x: 1240, y: 545, entra: 'golpe', tarda: 160 }); },
  };
}

// Títulos de crédito, para cuando algo acaba fatal.
export const creditos = (...filas) => (e) => {
  e.fondo('negro'); e.sound.banda(false); e.sound.firma('triste');
  filas.forEach(([a, b], i) => { const t = e.cosa(h('div', { class: 'vd-creditos' }, h('small', {}, a), h('b', {}, b)), { y: 430, o: i ? 0 : 1, entra: i ? undefined : 'suave' }); if (i) e.luego(i * 1700, () => t.mueve({ o: 1 }, 200)); if (i < filas.length - 1) e.luego((i + 1) * 1700 - 200, () => t.mueve({ o: 0 }, 160)); });
  return [[null, null, { min: filas.length * 1700 }]];
};

// La tarjeta de título de cada juego.
export const titulo = (e, img, nombre, lema, { r1 = '#b3122a', r2 = '#8f1326', tam } = {}) => {
  const f = e.fondo('rayos'); f.style.cssText = `--r1:${r1};--r2:${r2}`;
  e.destello(); e.sound.fanfare();
  e.img(img, 560, { y: 300, entra: 'arriba' }).baila('flota');
  const t = e.texto(nombre, 'titulo', { y: 560, entra: 'golpe', tarda: 160 });
  if (tam) t.el.style.fontSize = `${tam}px`;
  if (lema) e.texto(lema, 'lema', { y: 690, entra: 'pop', tarda: 700 });
};
export { h, retrato };
