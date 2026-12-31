// La gramola del PC: qué canción suena, pasar a la siguiente, el estilo y el volumen.
import { h } from './dom.js';
import { ESTILOS, musica } from './musica.js';
import { sound } from './sonido.js';

export function gramola() {
  const titulo = h('span', { class: 'g-titulo' });
  const otra = h('button', { class: 'quiet g-tema', onclick: () => {
    if (!sound.on) { sound.toggle(); return; }
    if (musica.estilo === 'nada') { musica.estilo = 'mezcla'; return; }
    if (musica.estado === 'suena') musica.salta();
  } }, h('i', { class: 'g-barras', 'aria-hidden': 'true' }, h('b'), h('b'), h('b'), h('b')), titulo);
  const estilo = h('select', { 'aria-label': 'Estilo de música', onchange: (e) => { musica.estilo = e.target.value; e.target.blur(); } }, Object.entries(ESTILOS).map(([k, t]) => h('option', { value: k }, t)));
  estilo.value = musica.estilo;
  const volumen = h('input', { type: 'range', min: 0, max: 1, step: 0.05, 'aria-label': 'Volumen de la música', title: 'Volumen de la música', oninput: (e) => { musica.volumen = Number(e.target.value); } });
  volumen.value = musica.volumen;
  const mudo = h('button', { class: 'quiet', onclick: () => sound.toggle() });
  const el = h('div', { class: 'gramola' }, otra, estilo, volumen, mudo);
  const pinta = () => {
    const e = musica.estado;
    el.dataset.estado = e; estilo.value = musica.estilo;
    titulo.textContent = { suena: musica.titulo, muda: 'Sonido quitado: toca para ponerlo', nada: 'Sin música', bloqueada: 'Toca aquí y empieza la música', cedida: 'Suena en otra ventana: toca para traerla', calla: 'Silencio…' }[e];
    otra.title = e === 'suena' ? 'Poner otra canción' : '';
    mudo.textContent = sound.on ? 'Quitar sonido' : 'Poner sonido';
  };
  musica.alCambiar(pinta); pinta();
  return el;
}
