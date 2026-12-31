// La música de la pantalla del PC. Las canciones están en musica/ (compuestas para esta
// fiesta, y villancicos tradicionales). Cada momento pide su ambiente y aquí se elige qué suena.
import { contexto } from './audio.js';

// energia: 1 para charlar, 2 para la fiesta y 3 para correr.
export const CANCIONES = {
  navidad: { titulo: 'Navidad, Navidad (remix)', estilo: 'villancicos', energia: 2 },
  cava: { titulo: 'Cava i confeti', estilo: 'pop', energia: 2 },
  fum: { titulo: 'Fum, fum, fum (trap)', estilo: 'rap', energia: 2 },
  adeus: { titulo: "L'hora dels adéus (pop)", estilo: 'villancicos', energia: 2 },
  rumba: { titulo: 'La rumba de les uves', estilo: 'pop', energia: 2 },
  uva: { titulo: 'Uva tras uva', estilo: 'rap', energia: 1 },
  perreo: { titulo: 'Perreo amb barretina', estilo: 'pop', energia: 2 },
  disco: { titulo: 'Disco Sagrada', estilo: 'pop', energia: 1 },
  paz: { titulo: 'Noche de paz (lo-fi)', estilo: 'villancicos', energia: 1 },
  rodalies: { titulo: 'Flow de Rodalies', estilo: 'rap', energia: 3 },
  silvestre: { titulo: 'La Sant Silvestre', estilo: 'pop', energia: 3 },
  casa: { titulo: 'Noche de guirnaldas', estilo: 'villancicos', energia: 3 },
  nadal: { titulo: 'Bon Nadal de xaranga', estilo: 'villancicos', energia: 3 },
};
export const ESTILOS = { mezcla: 'De todo', pop: 'Pop', rap: 'Rap', villancicos: 'Villancicos', nada: 'Sin música' };

// Qué suena en cada momento y a qué volumen
const MOMENTOS = {
  menu: { plato: 'fiesta', vol: 1 }, mapa: { plato: 'fiesta', vol: 0.85 }, final: { plato: 'fiesta', vol: 1 },
  accion: { plato: 'accion', vol: 0.95 }, charla: { plato: 'calma', vol: 0.6 }, suave: { plato: 'calma', vol: 0.34 }, video: { plato: 'calma', vol: 0.38 },
  nada: null,
};
const ENERGIA = { fiesta: 2, accion: 3, calma: 1 };
const CAPAS = ['base', 'juego', 'mini', 'video']; // manda la última que diga algo

const lee = (k, si) => { try { return localStorage.getItem(k) ?? si; } catch { return si; } };
const guarda = (k, v) => { try { localStorage.setItem(k, v); } catch { /* da igual */ } };
let estilo = lee('musica', 'mezcla'); if (!ESTILOS[estilo]) estilo = 'mezcla';
let volumen = Number(lee('musica-volumen', 0.8)); if (!(volumen >= 0 && volumen <= 1)) volumen = 0.8;
let encendida = false; // solo en el PC
let muda = false; let bloqueada = false; let cedida = false; let agachada = false; let agachaFin = null;
const capas = {}; const platos = {}; const oyentes = new Set();
const canal = window.BroadcastChannel ? new BroadcastChannel('musica-fin-de-ano') : null;
const yo = Math.random();
const avisa = () => oyentes.forEach((f) => f());

// Baraja sin repetir y sin poner dos seguidas del mismo estilo, si se puede.
function lista(plato) {
  const todas = Object.keys(CANCIONES).filter((k) => estilo === 'mezcla' || CANCIONES[k].estilo === estilo);
  const lejos = (k) => Math.abs(CANCIONES[k].energia - ENERGIA[plato]);
  // En la fiesta caben también las tranquilas; en lo demás, solo las suyas.
  const min = Math.min(...todas.map(lejos)); let bolsa = todas.filter((k) => (plato === 'fiesta' ? CANCIONES[k].energia <= 2 : lejos(k) === min));
  bolsa = bolsa.map((k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const orden = [];
  while (bolsa.length) { const i = Math.max(0, bolsa.findIndex((k) => CANCIONES[k].estilo !== CANCIONES[orden.at(-1)]?.estilo)); orden.push(...bolsa.splice(i, 1)); }
  return orden;
}

function plato(nombre) {
  const p = platos[nombre] ??= { nombre, cola: [], el: null, gana: null, id: null, para: null };
  if (!p.el) {
    const ctx = contexto(); p.el = new Audio(); p.el.preload = 'auto'; p.gana = ctx.createGain(); p.gana.gain.value = 0;
    ctx.createMediaElementSource(p.el).connect(p.gana).connect(ctx.destination);
    p.el.addEventListener('ended', () => { siguiente(p); aplica(); });
    p.el.addEventListener('error', () => { if (p.el.src && (p.fallos = (p.fallos ?? 0) + 1) < 6) { siguiente(p); aplica(); } });
    p.el.addEventListener('playing', () => { p.fallos = 0; });
  }
  if (!p.id) siguiente(p);
  return p;
}
function siguiente(p) {
  if (!p.cola.length) { p.cola = lista(p.nombre); if (p.cola.length > 1 && p.cola[0] === p.id) p.cola.push(p.cola.shift()); }
  // La primera de la noche, una que conozca todo el mundo.
  if (!p.id && p.nombre === 'fiesta' && estilo === 'mezcla') p.cola = ['navidad', ...p.cola.filter((k) => k !== 'navidad')];
  p.id = p.cola.shift(); p.el.src = new URL(`./musica/${p.id}.mp3`, import.meta.url).href;
}
function funde(p, hasta, seg) {
  const g = p.gana.gain; const t = contexto().currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(hasta, t + seg);
}

const momento = () => { for (let i = CAPAS.length - 1; i >= 0; i--) if (capas[CAPAS[i]]) return MOMENTOS[capas[CAPAS[i]]]; return null; };
let actual = null; // el plato que suena
function aplica(seg = 0.9) {
  if (!encendida) return;
  const m = muda || cedida || estilo === 'nada' ? null : momento();
  const p = m && plato(m.plato);
  for (const q of Object.values(platos)) if (q !== p && q.el && !q.el.paused && !q.para) { funde(q, 0, seg); q.para = setTimeout(() => { q.para = null; q.el.pause(); }, seg * 1000 + 60); }
  actual = p;
  if (p) {
    clearTimeout(p.para); p.para = null;
    funde(p, m.vol * volumen ** 1.6 * (agachada ? 0.38 : 1), agachada ? 0.18 : seg);
    if (p.el.paused) {
      const ctx = contexto(); if (ctx.state !== 'running') ctx.resume().catch(() => {});
      p.el.play().then(() => { if (ctx.state === 'running') { ponBloqueo(false); canal?.postMessage({ mia: yo }); } else ponBloqueo(true); }, (err) => { if (err.name === 'NotAllowedError') ponBloqueo(true); });
    }
  }
  avisa();
}
function ponBloqueo(b) { if (bloqueada !== b) { bloqueada = b; avisa(); } }

// Los navegadores no dejan sonar nada hasta el primer clic o la primera tecla.
function gesto() {
  if (!encendida) return;
  const ctx = contexto();
  if (!cedida && !bloqueada && ctx.state === 'running') return;
  cedida = false; ctx.resume().then(() => { ponBloqueo(false); if (actual && !actual.el.paused) canal?.postMessage({ mia: yo }); aplica(); }, () => {});
}
for (const e of ['pointerdown', 'keydown']) addEventListener(e, gesto, { capture: true });
// Con la página abierta dos veces, solo suena la última que se ha tocado.
if (canal) {
  canal.onmessage = ({ data }) => {
    if (!encendida) return;
    if (data.mia && !cedida) { cedida = true; aplica(0.3); }
    if (data.libre && cedida) { cedida = false; aplica(); } // la que sonaba se ha cerrado: vuelve aquí
  };
  addEventListener('pagehide', () => { if (encendida && !cedida) canal.postMessage({ libre: yo }); });
}

export const musica = {
  enciende() { if (!encendida) { encendida = true; aplica(); } },
  apaga() { encendida = false; for (const q of Object.values(platos)) q.el?.pause(); },
  // Cada capa dice su momento; con null se calla y manda la de debajo.
  capa(cual, que, seg) { if ((capas[cual] ?? null) === (que ?? null)) return; capas[cual] = que ?? null; aplica(seg); },
  salta() { const p = actual; if (!p) return; siguiente(p); aplica(0.3); },
  // Baja la música mientras alguien habla.
  agacha(si) { clearTimeout(agachaFin); if (si) { if (!agachada) { agachada = true; aplica(); } } else if (agachada) agachaFin = setTimeout(() => { agachada = false; aplica(); }, 350); },
  silencio(si) { muda = si; aplica(0.25); },
  get estilo() { return estilo; },
  set estilo(e) { estilo = e; guarda('musica', e); for (const q of Object.values(platos)) { q.cola = []; if (q !== actual) q.id = null; } if (actual && e !== 'nada') { siguiente(actual); } aplica(0.3); },
  get volumen() { return volumen; },
  set volumen(v) { volumen = v; guarda('musica-volumen', v); aplica(0.08); },
  get estado() { return muda ? 'muda' : estilo === 'nada' ? 'nada' : cedida ? 'cedida' : bloqueada ? 'bloqueada' : actual ? 'suena' : 'calla'; },
  get titulo() { return actual ? CANCIONES[actual.id].titulo : ''; },
  alCambiar(f) { oyentes.add(f); return () => oyentes.delete(f); },
};
