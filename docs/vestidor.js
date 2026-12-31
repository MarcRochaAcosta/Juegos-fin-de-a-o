// El vestidor del móvil: cada uno diseña su ficha y se ve al momento en la tele.
import { ACENTOS, CARAS, COLORES, EMOJIS, MAX_GRITO, OPCIONES, SIMBOLOS, alAzar, legible } from './aspecto.js';
import { h, painter } from './dom.js';
import { memoria } from './net.js';
import { retrato } from './retrato.js';
import { sound } from './sonido.js';

const PESTANAS = { cara: 'Cara', color: 'Color', cuerpo: 'Cuerpo', gorro: 'Gorro', gafas: 'Gafas', cuello: 'Cuello', baile: 'Baile', voz: 'Voz', movil: 'Tu móvil' };
const TEMAS = { granate: ['Granate', '#84182a'], medianoche: ['Medianoche', '#1d3a86'], bosque: ['Bosque', '#1c6b4a'], uva: ['Uva', '#6a2a93'], carbon: ['Carbón', '#3a3338'] };
const GRITOS = ['¡Visca!', '¡Ole ahí!', 'Esto está ganado', 'Que no cunda el pánico', '¡Por la abuela!', 'Yo venía por el cava'];
const PINTURAS = ['#26060c', '#c41127', '#ff9440', '#ffd23f', '#8fce5a', '#2f7fe0', '#8a3fd6', '#ff7d9c', '#8a5a34', '#fffaf0'];
const LADO = 176; // tamaño al que se manda la foto
const vibra = (p) => navigator.vibrate?.(p);

/* ---------- Ajustes que solo afectan a este móvil ---------- */
const deVerdad = navigator.vibrate?.bind(navigator);
export function aplicaAjustes() {
  const tema = memoria.get('tema');
  if (tema && tema !== 'granate' && Object.hasOwn(TEMAS, tema)) document.documentElement.dataset.tema = tema; else delete document.documentElement.dataset.tema;
  if (deVerdad) Object.defineProperty(navigator, 'vibrate', { configurable: true, value: memoria.get('vibra') === 'no' ? () => false : deVerdad });
}
export function aspectoGuardado() {
  try { return JSON.parse(memoria.get('aspecto')) ?? undefined; } catch { return undefined; }
}

// La imagen, en un JPEG que pese poco.
function aJpeg(origen) {
  const c = h('canvas', { width: LADO, height: LADO });
  c.getContext('2d').drawImage(origen, 0, 0, LADO, LADO);
  for (let q = 0.86; q > 0.2; q -= 0.12) { const d = c.toDataURL('image/jpeg', q).split(',')[1]; if (d.length < 15_600) return d; }
  return null;
}

export function createVestidor({ net, me }) {
  const paint = painter();
  let l = null; // el aspecto que se está tocando
  let yo = null;
  let otros = [];
  let ventana = null;
  let pestana = 'cara';
  let modo = null; // 'foto' o 'dibujo', dentro de la pestaña de la cara
  let tocado = 0; // último cambio hecho aquí: durante un momento manda este móvil
  let espera = null;
  let aviso = null;
  let avisoFin = null;
  let taller = null; // lo que se está encuadrando o dibujando: { c, vacio() }
  let pendiente = null; // foto que aún no ha confirmado el servidor
  let sucios = null; // cambios hechos sin conexión
  let reintento = null;

  const maniqui = h('button', { class: 'v-maniqui', 'aria-label': 'Ver bailar a tu ficha', onclick: () => actua() });
  const nombre = h('strong', { class: 'v-nombre' });
  const barra = h('div', { class: 'v-tabs', role: 'tablist' });
  const panel = h('div', { class: 'v-panel', role: 'tabpanel' });
  const pie = h('footer', { class: 'v-pie' });
  // Vive fuera de las pestañas: si se repintan con la cámara abierta, la foto no se pierde.
  const selector = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => eligeFoto(selector.files[0]) });
  const nota = h('p', { class: 'v-nota', role: 'status', hidden: true });

  const manda = (cambio) => { memoria.set('aspecto', JSON.stringify({ ...l, foto: null })); tocado = Date.now(); if (cambio.simbolo && cambio.simbolo !== 'foto') pendiente = null; if (!net.send({ t: 'vestir', aspecto: cambio })) sucios = { ...sucios, ...cambio }; setTimeout(sincroniza, 900); };
  function pon(cambio) { l = { ...l, ...cambio }; vibra(12); manda(cambio); pinta(); }
  function pinta() {
    if (!ventana || !l) return;
    paint(maniqui, [l, yo.name], () => h('span', { class: 'v-tarima' }, retrato({ name: yo.name, aspecto: l }, { entero: true })));
    paint(nombre, yo.name, () => yo.name);
    paint(barra, pestana, () => Object.entries(PESTANAS).map(([k, t]) => h('button', { role: 'tab', 'aria-selected': String(k === pestana), onclick: (e) => { pestana = k; modo = null; e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); pinta(); panel.scrollTop = 0; } }, t)));
    const { grito, ...sinGrito } = l;
    if (modo) paint(panel, [pestana, modo], () => (modo === 'dibujo' ? pizarra() : encuadre()));
    else paint(panel, [pestana, sinGrito, usados(), memoria.get('tema'), memoria.get('vibra')], () => PANEL[pestana]());
    ventana.classList.toggle('en-taller', Boolean(modo));
    paint(pie, modo, () => (modo
      ? [h('button', { onclick: () => { modo = imagen = null; pinta(); } }, 'Cancelar'), h('button', { class: 'primary', onclick: usa }, modo === 'foto' ? 'Ponérmela' : 'Ponérmelo')]
      : h('button', { class: 'primary', onclick: () => ventana.close() }, 'Listo')));
  }
  // Baila, suena y dice lo suyo, como hará en la tele.
  function actua(conSonido = true) {
    const r = maniqui.querySelector('.retrato');
    if (!r) return;
    r.classList.remove(...[...r.classList].filter((c) => c.startsWith('baila-')));
    void r.offsetWidth;
    r.classList.add(`baila-${l.baile}`);
    if (conSonido) sound.firma(l.sonido);
    clearTimeout(espera);
    maniqui.querySelector('.v-bocadillo')?.remove();
    if (l.grito) maniqui.firstChild.append(h('span', { class: 'v-bocadillo' }, l.grito));
    espera = setTimeout(() => { r.classList.remove(`baila-${l.baile}`); maniqui.querySelector('.v-bocadillo')?.remove(); }, 2600);
  }
  const usados = () => otros.map((p) => p.aspecto?.simbolo).filter((s) => EMOJIS.includes(s));

  /* ---------- Piezas del panel ---------- */
  const titulo = (t) => h('h3', {}, t);
  const opcion = (campo, valor, dentro, { texto = null, no = false, al = null } = {}) => h('button', { class: 'v-op', disabled: no, 'aria-pressed': String(l[campo] === valor), 'aria-label': texto ?? OPCIONES[campo]?.[valor] ?? valor, onclick: () => { pon({ [campo]: valor }); al?.(); } }, dentro, texto && h('span', {}, texto));
  // Cada opción se enseña puesta en la ficha de uno.
  const probadas = (campo, talla) => h('div', { class: `v-rejilla ${talla}` }, Object.entries(OPCIONES[campo]).map(([k, t]) => opcion(campo, k, retrato({ name: yo.name, aspecto: { ...l, [campo]: k } }, { [talla]: true }), { texto: t })));
  function colores(campo, lista) {
    const suyo = !lista.includes(l[campo]);
    const libre = h('input', { type: 'color', value: l[campo], 'aria-label': 'Otro color',
      oninput: (e) => { const c = campo === 'color' ? legible(e.target.value) : e.target.value; l = { ...l, [campo]: c }; libre.parentElement.style.setProperty('--c', c); paint(maniqui, [l, yo.name], () => h('span', { class: 'v-tarima' }, retrato({ name: yo.name, aspecto: l }, { entero: true }))); },
      onchange: (e) => pon({ [campo]: campo === 'color' ? legible(e.target.value) : e.target.value }) });
    return h('div', { class: 'v-colores' }, lista.map((c) => h('button', { style: `--c:${c}`, 'aria-label': `Color ${c}`, 'aria-pressed': String(l[campo] === c), onclick: () => pon({ [campo]: c }) })),
      h('label', { class: suyo ? 'si' : '', style: suyo ? `--c:${l[campo]}` : '' }, libre));
  }
  const PANEL = {
    cara() {
      const cogidos = usados();
      const sello = (s) => retrato({ name: yo.name, aspecto: { ...l, simbolo: s, gorro: 'nada', gafas: 'nada' } });
      return [
        h('div', { class: 'v-propias' },
          h('button', { onclick: () => { selector.value = ''; selector.click(); } }, '📸 Tu foto'),
          h('button', { onclick: () => { modo = 'dibujo'; pinta(); } }, '✏️ Dibújala')),
        titulo('Con cara'),
        h('div', { class: 'v-rejilla cabezas' }, l.foto && opcion('simbolo', 'foto', sello('foto'), { texto: 'La tuya' }), opcion('simbolo', 'inicial', sello('inicial'), { texto: 'Tu inicial' }), Object.entries(CARAS).map(([k, t]) => opcion('simbolo', k, sello(k), { texto: t }))),
        ...Object.entries(SIMBOLOS).flatMap(([t, lista]) => [titulo(t), h('div', { class: 'v-rejilla emojis' }, lista.map((e) => opcion('simbolo', e, h('i', {}, e), { no: cogidos.includes(e) })))]),
        cogidos.length > 0 && h('p', { class: 'muted' }, 'Los apagados ya los lleva alguien.'),
      ];
    },
    color: () => [titulo('Tu color'), colores('color', COLORES), titulo('Los adornos'), colores('acento', ACENTOS), titulo('Estampado'), probadas('dibujo', 'entero'), titulo('Material'), probadas('acabado', 'entero')],
    cuerpo: () => [titulo('¿Qué eres?'), probadas('cuerpo', 'entero')],
    gorro: () => [titulo('En la cabeza'), probadas('gorro', 'busto')],
    gafas: () => [titulo('En la cara'), probadas('gafas', 'busto')],
    cuello: () => [titulo('Al cuello'), probadas('cuello', 'entero')],
    baile: () => [
      titulo('Tu baile cuando ganas'),
      h('div', { class: 'v-rejilla entero' }, Object.entries(OPCIONES.baile).map(([k, t]) => { const r = retrato({ name: yo.name, aspecto: l }, { entero: true }); r.classList.add(`baila-${k}`); return opcion('baile', k, r, { texto: t, al: () => actua(false) }); })),
      titulo('Lo que sueltas al moverte'),
      h('div', { class: 'v-rejilla emojis' }, Object.entries(OPCIONES.estela).map(([k, t]) => opcion('estela', k, h('i', { class: k === 'nada' ? 'nada' : '' }, t)))),
    ],
    voz() {
      const escribe = h('input', { id: 'v-grito', maxlength: MAX_GRITO, value: l.grito, autocomplete: 'off', enterkeyhint: 'done', placeholder: 'Escribe lo que quieras',
        oninput: (e) => { l = { ...l, grito: e.target.value }; clearTimeout(aviso); aviso = setTimeout(() => manda({ grito: l.grito }), 500); } });
      const llama = h('input', { id: 'v-llama', maxlength: 16, value: yo.name, autocomplete: 'nickname', enterkeyhint: 'done', onchange: (e) => { if (e.target.value.trim() !== yo.name) net.send({ t: 'renombrar', name: e.target.value }); } });
      return [
        h('label', { for: 'v-llama' }, 'Tu nombre', llama),
        h('label', { for: 'v-grito' }, 'Tu frase', escribe),
        h('p', { class: 'muted' }, 'Sale en un bocadillo en la tele cuando llegas, en tu turno y cuando ganas.'),
        h('div', { class: 'v-frases' }, GRITOS.map((g) => h('button', { class: 'small', onclick: () => { escribe.value = g; pon({ grito: g }); actua(false); } }, g))),
        titulo('Tu sonido'),
        h('div', { class: 'v-lista' }, Object.entries(OPCIONES.sonido).map(([k, t]) => opcion('sonido', k, `${k === l.sonido ? '🔊' : '🔈'} ${t}`, { al: () => sound.firma(k) }))),
      ];
    },
    movil() {
      const tema = memoria.get('tema') ?? 'granate'; const quieto = memoria.get('vibra') === 'no';
      const cambia = (k, v) => { memoria.set(k, v); aplicaAjustes(); vibra(30); pinta(); };
      return [titulo('El color de tu pantalla'),
        h('div', { class: 'v-lista' }, Object.entries(TEMAS).map(([k, [t, c]]) => h('button', { class: 'v-op', 'aria-pressed': String(tema === k), onclick: () => cambia('tema', k) }, h('i', { class: 'v-muestra', style: `--c:${c}` }), t))),
        deVerdad && titulo('Vibración'),
        deVerdad && h('div', { class: 'v-lista' }, h('button', { class: 'v-op', 'aria-pressed': String(!quieto), onclick: () => cambia('vibra', null) }, 'Que vibre'), h('button', { class: 'v-op', 'aria-pressed': String(quieto), onclick: () => cambia('vibra', 'no') }, 'Quieto')),
        h('p', { class: 'muted' }, 'Esto solo cambia tu móvil.')];
    },
  };

  /* ---------- Foto y dibujo propios ---------- */
  let imagen = null;
  function usa() {
    if (taller.vacio()) return di('Dibuja algo primero.');
    const datos = aJpeg(taller.c);
    if (!datos) return di('Esa imagen no se puede usar. Prueba con otra.');
    pendiente = { datos, antes: yo.aspecto.foto, enviada: 0 };
    l = { ...l, simbolo: 'foto', foto: `data:image/jpeg;base64,${datos}` }; // se ve al momento
    modo = imagen = null; pestana = 'cara';
    pinta(); panel.scrollTop = 0; envia();
  }
  // Insiste hasta que el servidor confirma que la tiene.
  function envia() {
    clearTimeout(reintento);
    if (!pendiente) return;
    if (Date.now() - pendiente.enviada > 3000) {
      if (net.send({ t: 'foto', datos: pendiente.datos })) pendiente.enviada = Date.now();
      else if (!pendiente.avisado) { pendiente.avisado = true; di('Se ha cortado la conexión. En cuanto vuelva, se pone sola.'); }
    }
    reintento = setTimeout(envia, 2000);
  }
  async function eligeFoto(archivo) {
    if (!archivo) return;
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    const abierta = await new Promise((r) => { img.onload = () => r(img.naturalWidth > 0); img.onerror = () => r(false); img.src = url; });
    // Se reduce una vez: las fotos de los móviles son enormes y al moverlas iría a tirones.
    if (abierta) {
      const k = Math.min(1, 1200 / Math.min(img.naturalWidth, img.naturalHeight));
      imagen = h('canvas', { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
      imagen.getContext('2d').drawImage(img, 0, 0, imagen.width, imagen.height);
    }
    URL.revokeObjectURL(url);
    if (!abierta) return di('No he podido abrir esa foto. Prueba con otra.');
    if (ventana) { modo = 'foto'; pinta(); panel.scrollTop = 0; }
  }
  // Colocar la cara dentro del círculo: se arrastra y se acerca.
  function encuadre() {
    const N = 480; const c = h('canvas', { width: N, height: N, class: 'v-lienzo' }); const x = c.getContext('2d');
    const w = imagen.width, t = imagen.height; const base = N / Math.min(w, t);
    let z = 1, cx = w / 2, cy = t * (t > w ? 0.44 : 0.5), antes = null;
    const dibuja = () => {
      const e = base * z; const m = N / 2 / e;
      cx = Math.min(w - m, Math.max(m, cx)); cy = Math.min(t - m, Math.max(m, cy));
      x.drawImage(imagen, N / 2 - cx * e, N / 2 - cy * e, w * e, t * e);
    };
    c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); antes = [e.clientX, e.clientY]; };
    c.onpointermove = (e) => { if (!antes) return; const k = N / c.clientWidth / (base * z); cx -= (e.clientX - antes[0]) * k; cy -= (e.clientY - antes[1]) * k; antes = [e.clientX, e.clientY]; dibuja(); };
    c.onpointerup = c.onpointercancel = () => { antes = null; };
    dibuja();
    taller = { c, vacio: () => false };
    return h('div', { class: 'v-taller' }, h('p', {}, 'Mueve la foto hasta que tu cara quede dentro.'), c,
      h('input', { type: 'range', min: 1, max: 4, step: 0.02, value: 1, 'aria-label': 'Acercar', oninput: (e) => { z = Number(e.target.value); dibuja(); } }),
      h('p', { class: 'muted' }, 'La foto se queda en el PC de Marc y se borra cuando sales.'));
  }
  function pizarra() {
    const N = 480; const c = h('canvas', { width: N, height: N, class: 'v-lienzo' }); const x = c.getContext('2d');
    const rayas = []; let raya = null, tinta = PINTURAS[0], grueso = 16;
    const punto = (e) => { const b = c.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * N, ((e.clientY - b.top) / b.height) * N]; };
    const dibuja = () => {
      x.fillStyle = l.color; x.fillRect(0, 0, N, N); x.lineCap = x.lineJoin = 'round';
      for (const r of rayas) { x.strokeStyle = r.tinta; x.lineWidth = r.grueso; x.beginPath(); r.p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); if (r.p.length === 1) x.lineTo(r.p[0][0] + 0.1, r.p[0][1]); x.stroke(); }
    };
    c.onpointerdown = (e) => { if (raya) return; c.setPointerCapture(e.pointerId); raya = { id: e.pointerId, tinta, grueso, p: [punto(e)] }; rayas.push(raya); dibuja(); };
    c.onpointermove = (e) => { if (raya?.id !== e.pointerId) return; const varios = e.getCoalescedEvents?.() ?? []; for (const q of varios.length ? varios : [e]) raya.p.push(punto(q)); dibuja(); };
    c.onpointerup = c.onpointercancel = (e) => { if (raya?.id === e.pointerId) raya = null; };
    dibuja();
    taller = { c, vacio: () => !rayas.length };
    const pinceles = h('div', { class: 'v-colores' }, PINTURAS.map((p) => h('button', { style: `--c:${p}`, 'aria-label': `Pintar con ${p}`, 'aria-pressed': String(p === tinta), onclick: (e) => { tinta = p; for (const b of pinceles.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } })));
    return h('div', { class: 'v-taller' }, h('p', {}, 'Dibuja con el dedo dentro del círculo.'), c, pinceles,
      h('div', { class: 'row' }, h('input', { type: 'range', min: 6, max: 60, value: grueso, 'aria-label': 'Grosor del pincel', oninput: (e) => { grueso = Number(e.target.value); } }), h('button', { onclick: () => { rayas.pop(); dibuja(); } }, 'Deshacer')));
  }

  function di(texto) {
    nota.textContent = texto; nota.hidden = false;
    clearTimeout(avisoFin); avisoFin = setTimeout(() => { nota.hidden = true; }, 3800);
  }
  function sincroniza() {
    if (!yo?.aspecto || pendiente || sucios || Date.now() - tocado < 800) return;
    if (JSON.stringify(yo.aspecto) !== JSON.stringify(l)) { l = yo.aspecto; pinta(); }
  }

  return {
    get abierto() { return Boolean(ventana); },
    abre() {
      if (ventana || !yo?.aspecto) return;
      l = yo.aspecto;
      ventana = h('dialog', { class: 'vestidor', 'aria-label': 'Vestidor', onclose: () => { ventana.remove(); ventana = null; modo = null; clearTimeout(espera); } },
        h('header', { class: 'v-escena' }, h('span', { class: 'v-foco' }), nombre, maniqui,
          h('button', { class: 'v-azar', 'aria-label': 'Sorpréndeme', onclick: () => { const s = alAzar({ cogidos: usados() }); delete s.foto; delete s.grito; modo = null; pon(s); actua(); } }, '🎲')),
        barra, panel, nota, selector, pie);
      document.body.append(ventana);
      ventana.showModal();
      pinta();
      panel.scrollTop = 0;
    },
    // Si empieza la partida a medio dibujo, se queda puesto lo que haya.
    cierra() { if (ventana && modo && !taller.vacio()) usa(); ventana?.close(); },
    update(mio, resto) {
      const otroNombre = yo && mio && yo.name !== mio.name;
      yo = mio; otros = resto;
      if (sucios && net.send({ t: 'vestir', aspecto: sucios })) { sucios = null; tocado = Date.now(); setTimeout(sincroniza, 900); }
      if (pendiente && mio?.aspecto?.foto && mio.aspecto.foto !== pendiente.antes) { pendiente = null; tocado = 0; clearTimeout(reintento); }
      else if (pendiente) envia();
      if (!ventana) return;
      sincroniza();
      if (otroNombre) pinta(); else if (!modo) pinta();
    },
    // Devuelve true si el aviso se ha enseñado aquí dentro.
    avisa(texto) { if (/imagen/.test(texto)) pendiente = null; if (!ventana) return false; tocado = 0; sincroniza(); di(texto); return true; },
  };
}
