// El vídeo de «cómo se juega». No es un archivo: se representa en directo en el
// PC, con las fichas de quienes van a jugar, voz, música y subtítulos.
//
// Un guion (docs/videos/<juego>.js) es una lista de escenas. Cada escena monta su
// decorado y devuelve los pasos: [frase, al empezar, al llegar a cada «|»…, opciones].
import { anoNuevo } from './aspecto.js';
import { h } from './dom.js';
import { party } from './fiesta.js';
import { retrato } from './retrato.js';
import { sound } from './sonido.js';
import { FONDOS } from './videos/fondos.js';

const ANCHO = 1600; const ALTO = 900; // el plató; luego se escala a la pantalla
const SALIDA = 'cubic-bezier(0.23, 1, 0.32, 1)';
const VAIVEN = 'cubic-bezier(0.77, 0, 0.175, 1)';
const MUELLE = 'linear(0, 0.35 12%, 0.86 26%, 1.07 38%, 1.09 46%, 1.02 62%, 0.995 78%, 1)';
const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
const POR_LETRA = 63; // milisegundos por letra, leyendo en voz alta

const barajar = (l) => l.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const vestido = (o) => ({ color: '#ff9440', acento: '#f0b23e', simbolo: 'feliz', foto: null, grito: '', cuerpo: 'peon', dibujo: 'liso', acabado: 'laca', gorro: 'nada', gafas: 'nada', cuello: 'nada', baile: 'saltos', estela: 'nada', sonido: 'campana', ...o });
export const EXTRAS = {
  abuela: { name: 'La abuela', aspecto: vestido({ color: '#e9b7ff', simbolo: '👵', cuerpo: 'campana', dibujo: 'lunares', acento: '#fff3dc', cuello: 'medalla' }) },
  cunado: { name: 'El cuñado', aspecto: vestido({ color: '#e0a878', simbolo: 'chulo', cuerpo: 'persona', cuello: 'corbata', acento: '#2f7fe0', gafas: 'bigote' }) },
  becario: { name: 'El becario', aspecto: vestido({ color: '#4fd0e6', simbolo: 'susto', cuerpo: 'persona', dibujo: 'rayas', gorro: 'fiesta' }) },
  capibara: { name: 'Un capibara', aspecto: vestido({ color: '#c99368', simbolo: '🍊', cuerpo: 'tio', gafas: 'nada' }) },
  marc: { name: 'Marc', aspecto: vestido({ color: '#ffd23f', simbolo: 'chulo', cuerpo: 'persona', gorro: 'chistera', cuello: 'pajarita', acento: '#c41127', acabado: 'metal' }) },
};

let hoja = null; // los estilos del vídeo se cargan la primera vez que hace falta
const estilos = () => (hoja ??= new Promise((r) => { const l = h('link', { rel: 'stylesheet', href: new URL('./video.css', import.meta.url).href, onload: r, onerror: r }); document.head.append(l); }));

// guion: { escenas, cierre }. alAcabar se llama una vez, al terminar o al saltarlo.
export async function ponVideo(juego, { gente, boton = '¡A jugar!', alAcabar }) {
  let guion;
  let vivo = true;
  let puesto = null;
  const control = { cierra() { if (vivo) { vivo = false; puesto?.(); } } };
  const acaba = () => { if (!vivo) return; control.cierra(); alAcabar?.(); };
  // Si algo falla, se juega sin vídeo: nunca puede dejar la partida colgada.
  const voz = Promise.race([sound.carga(juego), new Promise((r) => setTimeout(r, 3000))]);
  Promise.all([import(`./videos/${juego}.js`), estilos(), voz]).then(([m]) => {
    if (!vivo) return;
    guion = m.default;
    puesto = monta(guion, { gente, boton, acaba });
  }).catch((err) => { console.error(err); acaba(); });
  return control;
}

function monta(guion, { gente, boton, acaba }) {
  const reparto = barajar(gente).map((p) => ({ ...p, n: p.name }));
  const suplentes = barajar([EXTRAS.cunado, EXTRAS.abuela, EXTRAS.becario, EXTRAS.capibara]).map((p) => ({ ...p, n: p.name.toLowerCase() }));
  const prota = [...reparto, ...suplentes].slice(0, 5);

  const mundo = h('div', { class: 'vd-mundo' });
  const encima = h('div', { class: 'vd-encima' }); // lo que la cámara no mueve
  const caja = h('div', { class: 'vd-caja' }, mundo, encima);
  const subs = h('p', { class: 'vd-subs', 'aria-live': 'polite' });
  const capitulos = h('div', { class: 'vd-capitulos' }, guion.escenas.map((_, i) => h('button', { 'aria-label': `Escena ${i + 1}`, onclick: () => pon(i) }, h('i'))));
  const saltar = h('button', { class: 'vd-saltar', onclick: acaba }, 'Saltar vídeo');
  const plato = h('div', { class: 'vd-plato' }, caja, subs);
  const raiz = h('div', { class: 'video', role: 'dialog', 'aria-label': 'Vídeo: cómo se juega' }, plato, capitulos, saltar);
  document.body.append(raiz);
  document.body.classList.add('con-video');

  const encaja = () => plato.style.setProperty('--k', String(Math.min(innerWidth / ANCHO, innerHeight / ALTO)));
  const teclas = (e) => {
    if (e.key === 'Escape') acaba();
    else if (e.key === 'ArrowRight' && actual < guion.escenas.length) pon(actual + 1);
    else if (e.key === 'ArrowLeft') pon(Math.max(0, actual - 1));
    else return;
    e.preventDefault();
  };
  encaja();
  addEventListener('resize', encaja);
  addEventListener('keydown', teclas);

  let actual = 0;
  let turno = 0; // cambia al saltar de escena: lo que quedaba a medias se descarta
  let relojes = new Set();
  const luego = (ms, fn) => { const r = setTimeout(() => { relojes.delete(r); fn(); }, ms); relojes.add(r); return r; };

  /* ---------- Lo que puede usar una escena ---------- */
  const anima = (el, pasos, ms, easing = SALIDA, delay = 0) => el.animate(pasos, { duration: calma ? Math.min(ms, 200) : ms, easing, delay, fill: 'both' });
  const ENTRADAS = {
    pop: [[{ transform: 'scale(0.55)', opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }], 620, MUELLE],
    golpe: [[{ transform: 'scale(2.4) rotate(-5deg)', opacity: 0, filter: 'blur(8px)' }, { transform: 'none', opacity: 1, filter: 'none' }], 420, SALIDA],
    izq: [[{ transform: 'translateX(-1300px)' }, { transform: 'none' }], 760, SALIDA],
    der: [[{ transform: 'translateX(1300px)' }, { transform: 'none' }], 760, SALIDA],
    abajo: [[{ transform: 'translateY(900px)' }, { transform: 'none' }], 760, MUELLE],
    arriba: [[{ transform: 'translateY(-900px)' }, { transform: 'none' }], 760, MUELLE],
    suave: [[{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], 420, SALIDA],
  };
  function cosa(el, { x = ANCHO / 2, y = ALTO / 2, r = 0, s = 1, o = 1, z, entra, tarda = 0, donde = mundo, clase = '' } = {}) {
    let st = { x, y, r, s, o };
    const tf = (e) => `translate(${e.x}px, ${e.y}px) translate(-50%, -50%) rotate(${e.r}deg) scale(${e.s})`;
    const dentro = h('div', { class: 'vd-dentro' }, el);
    const fuera = h('div', { class: `vd-cosa ${clase}` }, dentro);
    fuera.style.transform = tf(st); fuera.style.opacity = o;
    if (z !== undefined) fuera.style.zIndex = z;
    donde.append(fuera);
    const c = {
      el, fuera, dentro,
      get x() { return st.x; }, get y() { return st.y; },
      mueve(hasta, ms = 700, { suave = VAIVEN, tarda: t = 0 } = {}) { const de = st; st = { ...st, ...hasta }; anima(fuera, [{ transform: tf(de), opacity: de.o }, { transform: tf(st), opacity: st.o }], ms, suave, t); return c; },
      entra(como = 'pop', t = 0) { const [p, ms, curva] = ENTRADAS[como]; anima(dentro, p, ms, curva, t); return c; },
      sale(como = 'pop', ms = 260) { const [p] = ENTRADAS[como]; anima(dentro, [{ transform: 'none', opacity: 1 }, { ...p[0], filter: 'none', opacity: 0 }], ms, SALIDA).onfinish = () => fuera.remove(); return c; },
      baila(clase2) { dentro.className = `vd-dentro ${clase2 ? `vd-${clase2}` : ''}`; return c; },
      bote() { anima(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.18, 0.86)', offset: 0.25 }, { transform: 'scale(0.94, 1.1)', offset: 0.6 }, { transform: 'scale(1)' }], 380, 'ease-out'); return c; },
      quita() { fuera.remove(); },
    };
    if (entra) c.entra(entra, tarda);
    return c;
  }

  const e = {
    p: prota, todos: reparto.length ? reparto : prota, extras: EXTRAS, ano: anoNuevo(), sound, luego, cosa,
    fondo(nombre) { const f = h('div', { class: `vd-fondo vd-f-${nombre}` }); f.innerHTML = FONDOS[nombre] ?? ''; mundo.prepend(f); return f; },
    texto: (t, clase, donde) => cosa(h('p', { class: `vd-texto ${clase}` }, t), donde),
    emoji: (t, tam, donde) => cosa(h('span', { class: 'vd-emoji', style: `font-size:${tam}px` }, t), donde),
    img: (n, ancho, donde) => cosa(h('img', { src: `img/${n}.webp`, alt: '', style: `width:${ancho}px`, draggable: 'false' }), donde),
    // Una ficha. `cara` le cambia la expresión (salvo a quien lleva su foto: tiene más gracia).
    actor(quien, { alto = 380, cara, sinNombre = true, ...donde } = {}) {
      const cuerpo = h('div', { class: 'vd-actor', style: `height:${alto}px;width:${alto * 88 / 146}px;--a:${alto}px` });
      const c = cosa(cuerpo, donde);
      let foto = null;
      c.cara = (nueva) => { const a = quien.aspecto; const r = retrato(nueva && a && a.simbolo !== 'foto' ? { ...quien, aspecto: { ...a, simbolo: nueva, gafas: 'nada' } } : quien, { entero: true }); if (foto) foto.replaceWith(r); else cuerpo.append(r); foto = r; return c; };
      c.cara(cara);
      let bocata = null;
      c.dice = (t, clase = '') => { bocata?.remove(); bocata = t ? h('p', { class: `vd-bocata ${clase}` }, t) : null; if (bocata) { cuerpo.append(bocata); anima(bocata, [{ transform: 'translateX(-50%) scale(0.6)', opacity: 0 }, { transform: 'translateX(-50%)', opacity: 1 }], 420, MUELLE); c.bote(); } return c; };
      let tarjeta = null;
      c.frente = (t, clase = '') => { tarjeta?.remove(); tarjeta = t ? h('div', { class: `vd-frente ${clase}` }, h('b', {}, t)) : null; if (tarjeta) cuerpo.append(tarjeta); return c; };
      if (!sinNombre) cuerpo.append(h('span', { class: 'vd-nombre' }, quien.name));
      return c;
    },
    movil({ ancho = 300, tumbado = false, ...donde } = {}, ...dentro) {
      const pantalla = h('div', { class: 'vd-pantalla' }, dentro);
      const c = cosa(h('div', { class: `vd-movil ${tumbado ? 'tumbado' : ''}`, style: `--m:${ancho}px` }, pantalla), donde);
      c.pantalla = (...n) => { pantalla.replaceChildren(...n.flat().filter(Boolean)); return c; };
      c.p = pantalla;
      return c;
    },
    dedo(donde) {
      const c = cosa(h('span', { class: 'vd-emoji vd-dedo', style: 'font-size:120px' }, '👆'), { z: 9, ...donde });
      c.toca = () => { anima(c.dentro, [{ transform: 'none' }, { transform: 'translateY(-16px) scale(0.86)', offset: 0.4 }, { transform: 'none' }], 360, 'ease-out'); const o = cosa(h('i', { class: 'vd-onda' }), { x: c.x, y: c.y - 58, z: 8 }); luego(700, () => o.quita()); sound.pop(); return c; };
      return c;
    },
    camara({ x = ANCHO / 2, y = ALTO / 2, s = 1 }, ms = 900) { const de = getComputedStyle(mundo).transform; mundo.getAnimations().forEach((a) => a.cancel()); anima(mundo, [{ transform: de === 'none' ? 'matrix(1,0,0,1,0,0)' : de }, { transform: `matrix(${s},0,0,${s},${(ANCHO / 2 - x) * s},${(ALTO / 2 - y) * s})` }], ms, SALIDA); },
    sacude() { if (!calma) anima(caja, [0, -14, 12, -9, 6, 0].map((d, i) => ({ transform: `translate(-50%, -50%) scale(var(--k)) translate(${d}px, ${i % 2 ? d / 2 : -d / 2}px)` })), 380, 'linear'); },
    destello() { const f = h('div', { class: 'vd-destello' }); raiz.append(f); f.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 450, fill: 'both' }).onfinish = () => f.remove(); },
    congela(si = true) { caja.classList.toggle('congelado', si); },
    gris(si = true) { caja.classList.toggle('gris', si); },
    subsEn(sitio) { subs.dataset.sitio = sitio; },
    party: (n) => party(n),
    // El rótulo de los videojuegos cuando la lías.
    pillado(t = 'TE HAN PILLADO') { e.gris(); sound.banda(false); sound.golpazo(); e.camara({ y: 430, s: 1.12 }, 2600); e.texto(t, 'pillado', { donde: encima, entra: 'golpe' }); },
    cumplida(t, sub) { sound.fanfare(); cosa(h('div', { class: 'vd-cumplida' }, h('b', {}, t), sub && h('span', {}, sub)), { donde: encima, y: 330, entra: 'suave' }); },
    encima,
  };

  /* ---------- Subtítulos y voz ---------- */
  function limpia() {
    turno += 1;
    for (const r of relojes) clearTimeout(r);
    relojes = new Set();
    sound.hush();
    mundo.getAnimations().forEach((a) => a.cancel());
    mundo.replaceChildren(); encima.replaceChildren(); subs.replaceChildren();
    caja.className = 'vd-caja'; subs.dataset.sitio = '';
  }

  // Dice una frase con sus subtítulos y resuelve cuando termina.
  function di(frase, senales, { voz = 'narrador', dicho } = {}) {
    return new Promise((fin) => {
      const mio = turno;
      const avisos = []; // en qué palabra toca cada señal
      const palabras = [];
      let letras = 0;
      for (const trozo of frase.split(/(\s+|\|)/)) {
        if (trozo === '|') avisos.push(palabras.length);
        else if (trozo.trim()) { palabras.push({ t: trozo, i: letras }); letras += trozo.length + 1; }
      }
      // De siete en siete palabras, como los vídeos del móvil.
      const paginas = [];
      const porPagina = palabras.length <= 9 ? 9 : Math.ceil(palabras.length / Math.ceil(palabras.length / 7));
      for (let i = 0; i < palabras.length; i += porPagina) paginas.push(palabras.slice(i, i + porPagina).map((p) => h('span', {}, p.t)));
      const spans = paginas.flat();
      subs.className = `vd-subs ${voz}`;
      let pagina = -1; let va = -1; let toca = 0;
      const llega = (n) => {
        for (; va < n; ) { va += 1; while (toca < avisos.length && avisos[toca] <= va) senales[toca++]?.(); }
        const p = Math.floor(va / porPagina);
        if (p !== pagina && paginas[p]) { pagina = p; subs.replaceChildren(...paginas[p].flatMap((s) => [s, ' '])); }
        spans.forEach((s, i) => { s.className = i === va ? 'ya' : i < va ? 'dicha' : ''; });
      };
      const paso = POR_LETRA / sound.ritmo(voz);
      const largo = letras * paso + 260;
      let ritmo = palabras.map((p, i) => luego(p.i * paso + (i ? 120 : 0), () => llega(i)));
      let hecho = false;
      const acabar = () => {
        if (hecho || mio !== turno) return;
        hecho = true;
        for (const r of ritmo) clearTimeout(r);
        llega(palabras.length - 1);
        while (toca < senales.length) senales[toca++]?.();
        fin();
      };
      // La voz manda: si va diciendo por dónde va, los subtítulos la siguen.
      const hablado = palabras.map((p) => p.t).join(' ');
      const desde = performance.now();
      const habla = sound.cuenta(dicho ?? hablado, {
        voz,
        alHablar: (i) => {
          if (dicho || mio !== turno || hecho) return;
          for (const r of ritmo) clearTimeout(r);
          ritmo = [];
          const n = palabras.findLastIndex((p) => p.i <= i);
          if (n > va) llega(n);
        },
        // Si la voz se corta nada más empezar, se deja tiempo para leer.
        alAcabar: (mal) => { const va2 = performance.now() - desde; if (mal || (habla === true && va2 < largo * 0.35)) luego(largo - va2, acabar); else acabar(); },
      });
      luego(habla === true ? largo * 1.9 + 3000 : habla ? habla + 1500 : largo, acabar);
    });
  }

  const espera = (ms) => new Promise((r) => luego(ms, r));
  // Si una escena falla, se pasa a la siguiente.
  function pon(i) {
    const este = turno + 1;
    ponEscena(i).catch((err) => { console.error(err); if (i < guion.escenas.length) { if (turno === este) pon(i + 1); } });
  }
  async function ponEscena(i) {
    limpia();
    const mio = turno;
    actual = i;
    [...capitulos.children].forEach((b, k) => { b.className = k < i ? 'vista' : k === i ? 'ahora' : ''; });
    raiz.classList.toggle('fin', i >= guion.escenas.length);
    sound.banda(true);
    if (i >= guion.escenas.length) return telon();
    for (const paso of guion.escenas[i](e)) {
      const fns = paso.filter((x) => typeof x === 'function');
      const op = paso.find((x) => x && typeof x === 'object') ?? {};
      const [frase] = paso;
      // La primera función va al empezar el paso; las demás, en cada «|».
      if (typeof paso[1] === 'function') fns.shift()();
      await Promise.all([frase ? di(frase, fns, op) : null, espera(op.min ?? 0)]);
      if (mio !== turno) return;
      await espera(op.pausa ?? 260);
      if (mio !== turno) return;
    }
    pon(i + 1);
  }

  // Al final se queda esperando, por si alguien tiene preguntas.
  function telon() {
    const [a] = barajar(e.p.slice(0, Math.max(1, Math.min(3, reparto.length))));
    e.fondo('teatro');
    sound.banda(false); sound.aplauso();
    const grupo = reparto.length ? reparto : prota.slice(0, 3);
    const paso = Math.min(210, 1300 / grupo.length);
    grupo.forEach((p, i) => { const c = e.actor(p, { alto: grupo.length > 6 ? 230 : 290, x: 800 + (i - (grupo.length - 1) / 2) * paso, y: 565, entra: 'abajo', tarda: i * 70 }); c.baila(p === a ? 'respira' : 'bota'); c.dentro.style.setProperty('--d', `${-i * 170}ms`); if (p === a) { c.cara('mareo'); luego(1500, () => c.dice('…')); } });
    cosa(h('h2', { class: 'letters vd-final' }, '¿Se ha entendido?'), { y: 205, entra: 'golpe' });
    const texto = guion.cierre?.(a) ?? `${a.n}, asiente si me oyes.`;
    const botones = h('div', { class: 'vd-botones' }, h('button', { class: 'primary', onclick: acaba }, boton), h('button', { onclick: () => pon(0) }, `Otra vez, que ${a.n} no lo pilla`));
    cosa(botones, { donde: encima, y: 818, entra: 'suave', tarda: 500 });
    subs.dataset.sitio = 'arriba';
    luego(700, () => di(`¿Se ha entendido? ${texto}`, []));
    botones.firstChild.focus({ preventScroll: true });
  }

  pon(0);
  return () => {
    limpia();
    sound.banda(false);
    removeEventListener('resize', encaja);
    removeEventListener('keydown', teclas);
    document.body.classList.remove('con-video');
    raiz.classList.add('fuera');
    setTimeout(() => raiz.remove(), 380);
  };
}
