// El retrato plano de cada ficha: sale en las listas, los marcadores y el móvil.
// Es un SVG hecho con los mismos dibujos que la ficha en 3D, y no gasta batería.
import { METALES, anoNuevo, inicialDe } from './aspecto.js';
import { serverUrl } from './net.js';
import { DIBUJO_CARA, DIBUJO_CUELLO, DIBUJO_GAFAS, DIBUJO_GORRO, ESTAMPADO, EXTRA_CUERPO, PERFIL, ovalo } from './trazos.js';

const BASE = serverUrl ? serverUrl.replace(/^ws/, 'http').replace(/\/ws$/, '') : '';
// Una foto recién puesta aún no está en el servidor: se enseña la del propio móvil.
export const urlFoto = (id) => id.startsWith('data:image/jpeg;base64,') ? id : `${BASE}/foto/${encodeURIComponent(id)}.jpg`;
const limpio = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
let serie = 0;

const trazos = (lista, l) => (lista ?? []).map(([d, relleno, linea, w, op]) => {
  const c = (x) => (x === 'acento' ? l.acento : x === 'color' ? l.color : x);
  return `<path d="${d}" fill="${c(relleno) ?? 'none'}"${linea ? ` stroke="${c(linea)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` : ''}${op ? ` opacity="${op}"` : ''}/>`;
}).join('');
const capa = (dibujo, cual, l) => trazos(Array.isArray(dibujo) ? (cual === 'delante' ? dibujo : []) : dibujo?.[cual], l);

function silueta(perfil) {
  const lado = perfil.map(([r, y]) => [r * 75, (0.92 - y) * 75]);
  const p = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return `M${lado.map(p).join(' L')} L${[...lado].reverse().map(([x, y]) => p([-x, y])).join(' L')} Z`;
}
// El brillo de cada acabado, encima del color.
const brillo = (l, d, id) => (l.acabado === 'mate' ? '' : l.acabado === 'neon' ? `<path d="${d}" fill="#fff" opacity=".25"/>` : `<path d="${d}" fill="url(#${id}b)"/>`);
const DEGRADADO = {
  laca: '<linearGradient id="#"><stop offset=".08" stop-color="#26060c" stop-opacity=".34"/><stop offset=".3" stop-color="#fff" stop-opacity=".6"/><stop offset=".44" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#26060c" stop-opacity=".42"/></linearGradient>',
  metal: '<linearGradient id="#"><stop offset=".05" stop-color="#1a0508" stop-opacity=".6"/><stop offset=".26" stop-color="#fff" stop-opacity=".85"/><stop offset=".42" stop-color="#1a0508" stop-opacity=".35"/><stop offset=".62" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#1a0508" stop-opacity=".65"/></linearGradient>',
  perla: '<linearGradient id="#" x2="1" y2="1"><stop offset=".1" stop-color="#ff9fd8" stop-opacity=".6"/><stop offset=".38" stop-color="#fff" stop-opacity=".75"/><stop offset=".62" stop-color="#8fe3ff" stop-opacity=".6"/><stop offset=".9" stop-color="#d8b0ff" stop-opacity=".6"/></linearGradient>',
  purpurina: '<pattern id="#" width="9" height="9" patternUnits="userSpaceOnUse"><g fill="#fff"><circle cx="1.5" cy="2" r=".9"/><circle cx="6" cy="1.2" r=".55"/><circle cx="4" cy="5.4" r="1.05"/><circle cx="8" cy="7" r=".7"/><circle cx="1.6" cy="8" r=".5"/></g></pattern>',
};
DEGRADADO.gominola = DEGRADADO.laca;

function cuerpo(l, id) {
  const d = silueta(PERFIL[l.cuerpo]);
  const extra = EXTRA_CUERPO[l.cuerpo];
  const base = ['persona', 'cohete', 'tio'].includes(l.cuerpo) ? `<path d="${ovalo(0, 69, 25, 4.6)}" fill="${l.acento}"/>` : '';
  const aro = base ? '' : `<path d="M${(-(PERFIL[l.cuerpo][1][0] + 0.02) * 75).toFixed(1)} 66 Q0 71 ${((PERFIL[l.cuerpo][1][0] + 0.02) * 75).toFixed(1)} 66" fill="none" stroke="${l.acento}" stroke-width="4" stroke-linecap="round"/>`;
  const dibujo = l.dibujo === 'liso' ? '' : `<path d="${d}" fill="url(#${id}d)"/>`;
  return `${capa(DIBUJO_CUELLO[l.cuello], 'atras', l)}${base}${capa(extra, 'atras', l)}<g${l.acabado === 'gominola' ? ' opacity=".82"' : ''}><path d="${d}" fill="${l.color}"/>${dibujo}</g>${brillo(l, d, id)}${capa(extra, 'delante', l)}${aro}${capa(DIBUJO_CUELLO[l.cuello], 'delante', l)}`;
}

function gafas(l) {
  if (l.gafas === 'ano') return `<text y="4" text-anchor="middle" font-family="Shrikhand, serif" font-size="25" fill="#f6c453" stroke="#5c0a18" stroke-width="3.4" paint-order="stroke" stroke-linejoin="round" textLength="54" lengthAdjust="spacingAndGlyphs">${anoNuevo()}</text>`;
  return (DIBUJO_GAFAS[l.gafas] ?? []).map((p) => {
    const c = p.c === 'acento' ? l.acento : p.c;
    if (p.bola) return `<circle cx="${p.bola[0]}" cy="${p.bola[1]}" r="${p.bola[2]}" fill="${c}"/><circle cx="${p.bola[0] - 2.2}" cy="${p.bola[1] - 2.6}" r="1.9" fill="#fff" opacity=".75"/>`;
    if (p.cinta) return `<path d="M-28.6 ${p.cinta[0]} L28.8 ${p.cinta[1]}" stroke="${c}" stroke-width="2.6"/>`;
    const brillo = p.m === 'cristal' ? `<path d="${p.t}" fill="#fff" opacity=".2" transform="translate(0 -3) scale(1 .5)"/>` : '';
    return `<path fill-rule="evenodd" d="${p.t} ${(p.h ?? []).join(' ')}" fill="${c}"/>${brillo}`;
  }).join('');
}

function cabeza(l, nombre, id) {
  let dentro;
  if (l.simbolo === 'foto' && l.foto) dentro = `<clipPath id="${id}f"><circle r="26.6"/></clipPath><image href="${urlFoto(l.foto)}" x="-27" y="-27" width="54" height="54" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}f)"/>`;
  else if (DIBUJO_CARA[l.simbolo]) dentro = trazos(DIBUJO_CARA[l.simbolo], l);
  else if (l.simbolo === 'inicial') dentro = `<circle r="23.6" fill="#fffaf0"/><text y="12.4" text-anchor="middle" font-family="Shrikhand, serif" font-size="36" fill="#b3122a">${limpio(inicialDe(nombre))}</text>`;
  else dentro = `<circle r="23.6" fill="#fffaf0"/><text y="11" text-anchor="middle" font-size="31">${l.simbolo}</text>`;
  const gorro = DIBUJO_GORRO[l.gorro];
  return `${capa(gorro, 'atras', l)}<circle r="30" fill="${l.color}"/><circle r="30" fill="url(#${id}c)"/>${dentro}<ellipse cx="-11" cy="-19" rx="9" ry="4.6" transform="rotate(-32 -11 -19)" fill="#fff" opacity=".5"/>${gafas(l)}${capa(gorro, 'delante', l)}`;
}

// persona: { name, color, aspecto }. Con `entero` se ve también el cuerpo; con
// `busto`, la cabeza y lo que lleve encima.
export function retrato({ name = '', color, aspecto }, { entero = false, busto = false } = {}) {
  const l = aspecto ?? { color, acento: METALES[0], simbolo: 'inicial', cuerpo: 'peon', dibujo: 'liso', acabado: 'laca', gorro: 'nada', gafas: 'nada', cuello: 'nada' };
  const id = `r${serie++}`;
  const el = document.createElement('span');
  el.className = entero ? 'retrato entero' : busto ? 'retrato busto' : 'retrato';
  el.style.setProperty('--c', l.color);
  const { baile, grito, sonido, estela, ...visto } = l;
  el._firma = JSON.stringify([visto, l.simbolo === 'inicial' && name[0], entero, busto]); // con la misma firma, el dibujo es el mismo
  const defs = `<radialGradient id="${id}c" cx=".38" cy=".3" r=".8"><stop offset=".45" stop-color="#26060c" stop-opacity="0"/><stop offset="1" stop-color="#26060c" stop-opacity=".42"/></radialGradient>${entero ? (DEGRADADO[l.acabado] ?? '').replace('id="#"', `id="${id}b"`) : ''}${entero && l.dibujo !== 'liso' ? `<pattern id="${id}d" width="16" height="16" patternUnits="userSpaceOnUse">${trazos(ESTAMPADO[l.dibujo], l)}</pattern>` : ''}`;
  el.innerHTML = `<svg viewBox="${entero ? '-44 -68 88 146' : busto ? '-46 -68 92 102' : '-32 -32 64 64'}" aria-hidden="true" focusable="false"><defs>${defs}</defs>${entero ? cuerpo(l, id) : ''}${cabeza(l, name, id)}</svg>`;
  return el;
}
