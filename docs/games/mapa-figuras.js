// Muñecos y objetos del mapa. Cada figura se modela con piezas sencillas que se
// funden en una sola malla, para que el mapa pueda estar lleno y siga yendo fluido.
import { esfera, letra } from '../piezas.js';
import { escaneado } from './mapa-material.js';
import { gajo, olvidarMoldes, pieza } from './mapa-molde.js';
export { pieza } from './mapa-molde.js';
export const olvidarFiguras = olvidarMoldes;

const EMOJI = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
// Cartel con texto que se ajusta solo al ancho. `lineas`: texto o [texto, tamaño relativo, color].
export function cartel(T, w, h, lineas, { fondo = '#fff6e1', tinta = '#2a0a10', luz = false, iguales = false, fuente = 'Shrikhand, serif', borde = null, peso = '', px = 210, giro = 0, pinta = null, brilla = 0.25 } = {}) {
  const map = letra(T, Math.round(w * px), Math.round(h * px), (x, W, H) => {
    if (fondo) { x.fillStyle = fondo; x.fillRect(0, 0, W, H); }
    if (borde) { x.strokeStyle = borde; x.lineWidth = Math.max(5, H * 0.05); const e = x.lineWidth; x.strokeRect(e, e, W - e * 2, H - e * 2); }
    pinta?.(x, W, H);
    const filas = (Array.isArray(lineas) ? lineas : [lineas]).map((l) => (Array.isArray(l) ? l : [l, 1])); if (!filas[0]?.[0]) return;
    const total = filas.reduce((s, [, t]) => s + t, 0); let y = H * 0.08; let tope = 1e9;
    if (iguales) for (const [texto, t] of filas) { if (!texto) continue; const tam = ((H * 0.84 * t) / total) * 0.84; x.font = `${peso} ${tam}px ${fuente}`; tope = Math.min(tope, tam, (tam * W * iguales) / x.measureText(texto).width); }
    for (const [texto, t, c] of filas) {
      const alto = (H * 0.84 * t) / total; let tam = alto * 0.84; x.font = `${peso} ${tam}px ${fuente}`;
      const ancho = x.measureText(texto).width; if (ancho > W * 0.88) tam *= (W * 0.88) / ancho; tam = Math.min(tam, tope);
      x.font = `${peso} ${tam}px ${fuente}`; x.fillStyle = c ?? tinta; x.save(); x.translate(W / 2, y + alto / 2 + tam * 0.05); x.rotate(giro);
      if (luz) { if (!fondo) { x.lineJoin = 'round'; x.lineWidth = tam * 0.2; x.strokeStyle = 'rgba(28,12,48,.85)'; x.strokeText(texto, 0, 0); } x.shadowColor = c ?? tinta; x.shadowBlur = tam * 0.35; x.fillText(texto, 0, 0); }
      x.fillText(texto, 0, 0); x.restore(); y += alto;
    }
  });
  const mat = luz ? new T.MeshBasicMaterial({ map, transparent: !fondo, toneMapped: false, side: T.DoubleSide, depthWrite: Boolean(fondo) }) : new T.MeshStandardMaterial({ map, roughness: 0.7, transparent: !fondo, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: brilla });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.receiveShadow = !luz;
  return m;
}
export const emoji = (T, e, tam) => cartel(T, tam, tam, '', { fondo: null, px: 200, brilla: 0.5, pinta: (x, W, H) => { x.font = `${H * 0.8}px ${EMOJI}`; x.fillText(e, W / 2, H * 0.55); } });
const grupo = (T, ...hijos) => { const g = new T.Group(); g.add(...hijos.filter(Boolean)); return g; };
const pon = (o, x, y, z, giro = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = giro; o.scale.setScalar(s); return o; };
const tic = (g, fn) => { g.userData.tick = fn; return g; };

/* ---------- Piezas de personas y animales ---------- */
const OJO = '#1a0d12';
export function ojos(b, y, z, sep = 0.09, r = 0.032) { for (const s of [-1, 1]) { b.esf(OJO, [s * sep, y, z], r); b.esf('#ffffff', [s * sep + r * 0.3, y + r * 0.4, z + r * 0.75], r * 0.34); } }
// Persona de unos 0,95 de alto, mirando a +z. `basto` quita detalle para las multitudes.
const BRAZOS = { abajo: [[0.215, 0.4, -0.015], [0.225, 0.27, 0.05]], arriba: [[0.27, 0.62, 0.02], [0.27, 0.84, 0.04]], frente: [[0.2, 0.41, 0.06], [0.13, 0.47, 0.25]], lados: [[0.24, 0.52, 0.02], [0.37, 0.64, 0.02]], cadera: [[0.29, 0.44, 0], [0.17, 0.32, 0.09]] };
export function persona(b, { piel = '#e8b08a', ropa = '#d23a2e', pelo = '#4a2a1a', pantalon = '#34406b', melena = false, brazos = 'abajo', gafas = false, calvo = false, barba = false, falda = false, tejido = 'punto', basto = false, triste = false, barretina: gorra = false } = {}) {
  const antes = b.basto; b.basto = basto || antes;
  for (const s of [-1, 1]) {
    b.con(pantalon === '#34406b' ? 'vaquero' : 'tela', () => b.tubo(pantalon, [[s * 0.075, 0.3, 0], [s * 0.085, 0.16, 0.012], [s * 0.088, 0.055, 0]], 0.078, 0.058));
    b.esf('#241a1c', [s * 0.092, 0.035, 0.035], [0.062, 0.04, 0.105]); if (!basto) b.esf('#e9e4da', [s * 0.092, 0.014, 0.035], [0.066, 0.016, 0.11]);
  }
  b.con(tejido, () => {
    if (falda) b.torno(ropa, [0, 0, 0], [[0, 0.09], [0.235, 0.09], [0.24, 0.11], [0.19, 0.24], [0.135, 0.38], [0.15, 0.48], [0.14, 0.56], [0.075, 0.605], [0, 0.61]], { n: basto ? 10 : 24, aplasta: 0.86 });
    else b.torno(ropa, [0, 0, 0], [[0, 0.225], [0.148, 0.225], [0.165, 0.25], [0.168, 0.32], [0.155, 0.41], [0.168, 0.5], [0.15, 0.565], [0.08, 0.605], [0, 0.615]], { n: basto ? 10 : 24, aplasta: 0.78 });
    for (const s of [-1, 1]) { const [c, m] = BRAZOS[brazos]; b.tubo(ropa, [[s * 0.13, 0.535, 0], [s * c[0], c[1], c[2]], [s * m[0], m[1], m[2]]], 0.06, 0.044); }
  });
  for (const s of [-1, 1]) { const m = BRAZOS[brazos][1]; const d = brazos === 'arriba' ? [0, 0.05, 0.005] : brazos === 'frente' ? [-0.01, 0.01, 0.045] : brazos === 'lados' ? [0.04, 0.025, 0] : [0, -0.045, 0.012]; b.esf(piel, [s * (m[0] + d[0]), m[1] + d[1], m[2] + d[2]], [0.046, 0.052, 0.042]); if (!basto) b.esf(piel, [s * (m[0] + d[0]) - s * 0.035, m[1] + d[1] + 0.012, m[2] + d[2] + 0.018], [0.018, 0.028, 0.018]); }
  b.cil(piel, [0, 0.58, 0], [0.058, 0.066, 0.08]);
  // Cabeza: óvalo, mejillas, orejas, nariz, cejas y boca
  b.esf(piel, [0, 0.79, 0], [0.165, 0.188, 0.168]); b.esf(piel, [0, 0.735, 0.03], [0.138, 0.105, 0.135]);
  b.esf(piel, [0, 0.77, 0.172], [0.026, 0.032, 0.03]);
  if (!basto) {
    for (const s of [-1, 1]) { b.esf(piel, [s * 0.168, 0.785, 0], [0.024, 0.042, 0.032]); b.esf('#d98a78', [s * 0.085, 0.735, 0.138], [0.032, 0.022, 0.014], [0, s * 0.5, 0]); b.con('pelo', () => b.esf(calvo ? '#6a5348' : pelo, [s * 0.066, 0.858, 0.15], [0.032, 0.009, 0.014], [0, s * 0.35, s * (triste ? 0.35 : -0.14)])); }
    b.esf('#7a2a28', [0, 0.704, 0.151], [0.038, triste ? 0.006 : 0.011, 0.012]);
  }
  if (!calvo) b.con('pelo', () => {
    b.esf(pelo, [0, 0.845, -0.03], [0.184, 0.158, 0.172]); if (!basto) for (const [x, y, z, r] of [[-0.09, 0.93, 0.085, 0.075], [0.03, 0.945, 0.095, 0.08], [0.115, 0.91, 0.07, 0.065], [-0.15, 0.86, 0.045, 0.055], [0.158, 0.85, 0.035, 0.05]]) b.esf(pelo, [x, y, z], [r, r * 0.62, r * 0.85]);
    if (melena) { b.esf(pelo, [0, 0.7, -0.1], [0.185, 0.21, 0.095]); for (const s of [-1, 1]) b.esf(pelo, [s * 0.15, 0.7, -0.02], [0.05, 0.16, 0.075]); }
  });
  if (barba) b.con('pelo', () => { b.esf(pelo, [0, 0.69, 0.07], [0.135, 0.095, 0.115]); b.esf(pelo, [0, 0.733, 0.16], [0.06, 0.018, 0.022]); });
  for (const s of [-1, 1]) { b.esf('#fbf7f0', [s * 0.066, 0.805, 0.144], [0.03, 0.034, 0.022]); b.esf(OJO, [s * 0.064, 0.803, 0.161], [0.018, 0.022, 0.012]); if (!basto) b.esf('#ffffff', [s * 0.064 + 0.007, 0.812, 0.172], 0.0065); }
  if (gafas) { b.caja('#15101c', [0, 0.775, 0.172], [0.27, 0.065, 0.03]); }
  if (gorra) barretina(b, 0, 0.9, -0.01);
  b.basto = antes;
}
// La barretina: roja, con su vuelta negra y la punta caída.
export function barretina(b, x, y, z, s = 1) {
  b.en([x, y, z], { escala: s }, () => b.con('punto', () => { b.toro('#1d1518', [0, 0.005, 0], [0.165, 0.032], [Math.PI / 2, 0, 0]); b.torno('#b3141f', [0, 0, 0], [[0.172, 0], [0.175, 0.06], [0.14, 0.14], [0.07, 0.185], [0, 0.19]]); b.tubo('#b3141f', [[-0.02, 0.13, 0.02], [0.08, 0.2, 0.05], [0.19, 0.14, 0.09], [0.225, 0.02, 0.11]], 0.105, 0.05); }));
}
function cuadrupedo(b, { color, largo = 0.5, alto = 0.34, gordo = 0.2, pata = '#5a3a28' }) {
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.cil(z ? pata : color, [x * gordo * 0.55, 0, z * largo * 0.34], [0.055, 0.05, alto]);
  b.esf(color, [0, alto + gordo * 0.6, 0], [gordo, gordo * 0.95, largo * 0.62]);
}

/* ---------- Naturaleza ---------- */
// Copa de árbol: ramilletes de hojas repartidos por una bola.
function copa(b, tipo, [x, y, z], [rx, ry, rz], n, tam, color, oscuro) {
  b.con('cesped', () => b.esf(oscuro, [x, y, z], [rx * 0.7, ry * 0.7, rz * 0.7]));
  for (let i = 0; i < n; i++) { const u = 1 - ((i + 0.5) / n) * 1.75, a = i * 2.39996 + x * 9, q = Math.sqrt(Math.max(0, 1 - u * u)); const d = [Math.cos(a) * q, u, Math.sin(a) * q]; const t = tam * (0.85 + ((i * 37) % 10) * 0.035); b.hojas(tipo, [x + d[0] * rx * 0.82, y + d[1] * ry * 0.82, z + d[2] * rz * 0.82], [t, t], [-Math.asin(d[1]) * 0.8, Math.atan2(d[0], d[2]), i * 1.7], { color, mira: [d[0], d[1] + 0.35, d[2]] }); }
}
export const arbol = (b, x, y, z, s = 1, c = '#c9dfa0') => b.en([x, y, z], { escala: s, giro: x * 3 }, () => {
  b.con('corteza', () => { b.tubo('#6e563f', [[0, -0.12, 0], [0.02, 0.25, 0.01], [-0.02, 0.55, 0], [0.02, 0.9, 0]], 0.095, 0.04); b.tubo('#6e563f', [[0, 0.42, 0], [0.16, 0.6, 0.05], [0.26, 0.78, 0.08]], 0.045, 0.02); b.tubo('#6e563f', [[0, 0.46, 0], [-0.15, 0.66, -0.04], [-0.25, 0.8, -0.04]], 0.045, 0.02); });
  copa(b, 'arbol', [0, 0.98, 0], [0.5, 0.42, 0.5], 26, 0.5, c, '#3d5220');
});
export const olivo = (b, x, y, z, s = 1) => b.en([x, y, z], { escala: s, giro: x * 5 }, () => {
  b.con('corteza', () => { b.tubo('#7d6b56', [[0.03, -0.12, 0], [-0.05, 0.1, 0.03], [0.05, 0.28, 0], [0.0, 0.48, 0]], 0.15, 0.055); b.tubo('#7d6b56', [[0, 0.22, 0], [0.14, 0.38, 0.05], [0.25, 0.52, 0.04]], 0.07, 0.028); b.tubo('#7d6b56', [[0, 0.24, 0], [-0.15, 0.42, -0.04], [-0.26, 0.55, 0]], 0.065, 0.026); });
  copa(b, 'olivo', [0.02, 0.66, 0], [0.46, 0.3, 0.42], 22, 0.44, '#ffffff', '#4a5236');
});
// Pino piñonero de la Costa Brava: tronco torcido y copa de paraguas.
export const pinonero = (b, x, y, z, s = 1, t = 0.3) => b.en([x, y, z], { escala: s, giro: x * 2.3 }, () => {
  b.con('corteza', () => { b.tubo('#8a5f44', [[-t * 0.8, -0.15, 0], [-t * 0.5, 0.35, 0.04], [0, 0.85, 0], [0.02, 1.3, 0]], 0.1, 0.05); for (const [a, l] of [[0.4, 0.4], [2.5, 0.45], [4.4, 0.38]]) b.tubo('#8a5f44', [[0, 1.02, 0], [Math.cos(a) * l * 0.5, 1.22, Math.sin(a) * l * 0.5], [Math.cos(a) * l, 1.4, Math.sin(a) * l]], 0.035, 0.018); });
  copa(b, 'olivo', [0.02, 1.48, 0], [0.74, 0.24, 0.66], 34, 0.5, [0.42, 0.72, 0.36], '#22391c');
});
export const pino = (b, x, y, z, s = 1, nieve = true) => b.en([x, y, z], { escala: s, giro: x * 3 }, () => {
  b.cil('#6a4a33', [0, -0.15, 0], [0.03, 0.09, 1.5]); b.con('cesped', () => b.cono('#1c3a26', [0, 0.16, 0], [0.3, 1.2]));
  for (let f = 0; f < 7; f++) { const k = f / 7, n = 9 - Math.floor(f * 0.7), L = 0.62 * (1 - k * 0.86); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + f * 0.7; const blanco = nieve && (i * 7 + f * 3) % 5 < 3; b.arco('abeto', [0, 0.26 + k * 1.16, 0], a, L, L * 0.86, L * 0.12, 0.42, { partes: 2, color: blanco ? [5.5, 4.3, 5.6] : [1.5, 1.5, 1.4] }); } }
  b.hojas('abeto', [0, 1.28, 0], [0.22, 0.34], [0, 0, 0], { color: nieve ? [4, 3.4, 4] : '#ffffff' }); b.hojas('abeto', [0, 1.28, 0], [0.22, 0.34], [0, 1.57, 0], { color: nieve ? [4, 3.4, 4] : '#ffffff' });
});
export const palmera = (b, x, y, z, s = 1, inclina = 0.2) => b.en([x, y, z], { escala: s, giro: x * 2.1 }, () => {
  const p = [[0, -0.12, 0], [inclina * 0.35, 0.5, 0], [inclina * 1.2, 1.05, 0], [inclina * 2.6, 1.6, 0]]; const [px, py] = p[3];
  b.con('corteza', () => { b.tubo('#9b7f5e', p, 0.105, 0.07); for (let i = 0; i < 9; i++) { const k = i / 9; b.toro('#8a6d4c', [inclina * 2.6 * k ** 1.7, k * 1.55, 0], [0.098 - k * 0.028, 0.013], [Math.PI / 2, 0, 0]); } });
  for (let i = 0; i < 9; i++) b.arco('palma', [px, py + 0.02, 0], (i / 9) * 6.283, 0.98, 0.5, 0.42, 0.72, { color: [1.15, 1.15, 0.95] }); for (let i = 0; i < 6; i++) b.arco('palma', [px, py + 0.05, 0], (i / 6) * 6.283 + 0.4, 0.8, 0.42, 0.68, 0.42);
  b.con('corteza', () => { for (const a of [0, 2, 4]) b.esf('#5b3a22', [px + Math.cos(a) * 0.07, py - 0.05, Math.sin(a) * 0.07], 0.062); });
});
export const maceta = (b, x, y, z, c = '#ff5a7a') => { b.con('teja', () => b.torno('#b8623a', [x, y, z], [[0, 0], [0.062, 0], [0.085, 0.12], [0.098, 0.125], [0.098, 0.15], [0.08, 0.15]], { n: 14 })); b.hojas('flores', [x, y + 0.1, z], [0.26, 0.24], [0, 0.2, 0], { mira: [0, 1, 0.5] }); b.hojas('flores', [x, y + 0.1, z], [0.26, 0.24], [0, 1.6, 0], { mira: [0, 1, 0.5] }); b.hojas('hierba', [x, y + 0.1, z], [0.26, 0.16], [0, 0.9, 0], { mira: [0, 1, 0.5] }); void c; };
export const farola = (b, x, y, z, s = 1, c = '#2a2338') => b.en([x, y, z], { escala: s }, () => { b.cil(c, [0, -0.1, 0], [0.03, 0.05, 1.35]); b.cil(c, [0, 0, 0], [0.07, 0.1, 0.12]); b.esf('#ffdf9a', [0, 1.36, 0], [0.11, 0.13, 0.11], null, true); b.cono(c, [0, 1.45, 0], [0.13, 0.12]); });
export const silla = (b, x, y, z, giro = 0, s = 1) => b.en([x, y, z], { giro, escala: s }, () => { for (const a of [-1, 1]) for (const c of [-1, 1]) b.cil('#ffffff', [a * 0.17, 0, c * 0.15], [0.025, 0.02, 0.26]); b.caja('#ffffff', [0, 0.25, 0], [0.42, 0.045, 0.38]); b.caja('#ffffff', [0, 0.27, -0.18], [0.42, 0.42, 0.04], [-0.14, 0, 0]); for (const a of [-1, 1]) b.caja('#ffffff', [a * 0.2, 0.42, 0], [0.04, 0.03, 0.34]); });

/* ---------- Edificios ---------- */
// Torre con ventanas encendidas. `estilo` cambia el color de la fachada.
export function torre(T, w, h, d, color, { cinta = null, semilla = 1 } = {}) {
  const f = letra(T, 128, Math.round((128 * h) / w), (x, W, H) => {
    x.fillStyle = color; x.fillRect(0, 0, W, H); const nx = 5, ny = Math.round((h / w) * 5.5);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const r = Math.sin((i + 1) * 12.9 + (j + 1) * 78.2 + semilla) * 43758.5; const e = r - Math.floor(r); x.fillStyle = e > 0.42 ? (e > 0.8 ? '#fff3c4' : '#ffc873') : 'rgba(30,18,60,.55)'; x.fillRect(10 + i * 22.4, 10 + (j * (H - 14)) / ny, 15, (H / ny) * 0.58); }
  });
  const lado = new T.MeshStandardMaterial({ map: f, roughness: 0.6, emissive: '#ffffff', emissiveMap: f, emissiveIntensity: 0.4 });
  const tapa = new T.MeshStandardMaterial({ color, roughness: 0.8 });
  const m = new T.Mesh(new T.BoxGeometry(w, h + 0.4, d).translate(0, h / 2 - 0.2, 0), [lado, lado, tapa, tapa, lado, lado]); m.castShadow = m.receiveShadow = true;
  const g = grupo(T, m); if (cinta) g.add(pieza(T, (b) => { b.caja(cinta, [0, h, 0], [w + 0.08, 0.09, d + 0.08]); b.caja('#5a5470', [w * 0.2, h + 0.06, 0], [w * 0.3, 0.22, d * 0.4]); b.cil('#5a5470', [-w * 0.25, h, 0], [0.012, 0.018, 0.55]); b.esf('#ff3b30', [-w * 0.25, h + 0.56, 0], 0.035, null, true); }));
  return g;
}

/* ---------- 1. El pueblo ---------- */
export function llama(T) {
  const lana = '#f6ead6';
  const g = pieza(T, (b) => { b.capa = 'pelo';
    cuadrupedo(b, { color: lana, largo: 0.62, alto: 0.4, gordo: 0.25, pata: '#d8c4a4' });
    for (let i = 0; i < 9; i++) b.esf(lana, [Math.cos(i * 0.7) * 0.2, 0.5 + (i % 3) * 0.09, -0.32 + i * 0.075], 0.12);
    b.cil(lana, [0, 0.62, 0.26], [0.1, 0.14, 0.52], [0.12, 0, 0]); b.esf(lana, [0, 1.2, 0.36], [0.15, 0.15, 0.17]); b.esf('#fffaf0', [0, 1.15, 0.51], [0.085, 0.075, 0.1]); b.esf('#5a3a38', [0, 1.18, 0.6], [0.03, 0.02, 0.02]);
    for (const s of [-1, 1]) b.esf(lana, [s * 0.09, 1.4, 0.31], [0.035, 0.11, 0.035], [0, 0, -s * 0.2]);
    b.esf('#e8c9a0', [0, 1.33, 0.4], [0.11, 0.07, 0.09]); ojos(b, 1.23, 0.5, 0.085, 0.03);
    b.caja('#d23a7a', [0, 0.72, 0], [0.46, 0.06, 0.34]); b.caja('#ffc63d', [0, 0.74, 0], [0.47, 0.05, 0.1]); b.toro('#2f7fe0', [0, 0.84, 0.29], [0.14, 0.03], [1.45, 0, 0]);
  });
  return tic(g, (t) => { g.rotation.z = Math.sin(t * 1.7) * 0.035; });
}
export function vaquilla(T) {
  const g = pieza(T, (b) => { b.capa = 'pelo';
    cuadrupedo(b, { color: '#33211f', largo: 0.8, alto: 0.32, gordo: 0.27, pata: '#2a1a19' });
    b.esf('#33211f', [0, 0.62, 0.24], [0.24, 0.24, 0.26]); b.esf('#3f2926', [0, 0.6, 0.56], [0.17, 0.17, 0.2]); b.esf('#c98f7a', [0, 0.52, 0.72], [0.12, 0.09, 0.08]);
    for (const s of [-1, 1]) { b.esf('#1a0d0c', [s * 0.045, 0.53, 0.79], 0.02); b.cono('#fff3dc', [s * 0.13, 0.7, 0.54], [0.045, 0.28], [0.15, 0, -s * 1.0]); b.esf('#3f2926', [s * 0.2, 0.62, 0.5], [0.09, 0.04, 0.05]); b.esf('#ffffff', [s * 0.08, 0.66, 0.7], 0.042); b.esf(OJO, [s * 0.075, 0.655, 0.735], 0.022); }
    b.toro('#f0b23e', [0, 0.47, 0.78], [0.045, 0.012]); b.cil('#33211f', [0, 0.52, -0.48], [0.02, 0.02, 0.34], [-0.9, 0, 0]);
    b.caja('#ff4f8b', [0, 0.36, 0], [0.57, 0.36, 0.2]); b.caja('#ffffff', [0, 0.45, 0], [0.58, 0.14, 0.14]);
  });
  const polvo = pieza(T, (b) => { for (let i = 0; i < 5; i++) b.esf('#e9d3a4', [Math.sin(i * 2) * 0.16, 0.08 + (i % 2) * 0.07, -0.5 - i * 0.12], 0.1 - i * 0.012); }); g.add(polvo);
  return tic(g, (t) => { const c = Math.sin(t * 0.9); g.userData.avance = Math.max(0, c); g.children[0].position.z = Math.max(0, c) ** 2 * 0.5; g.children[0].rotation.x = Math.sin(t * 11) * 0.05 * Math.max(0, c); polvo.visible = c > 0.2; polvo.scale.setScalar(0.6 + Math.max(0, c) * 0.7); });
}
export function pared(T, texto, { color = '#fffaf0', w = 1.9, tinta = '#23202a' } = {}) {
  const g = pieza(T, (b) => { b.caja(color, [0, -0.3, 0], [w, 1.12, 0.16]); b.caja('#c9603a', [0, 0.8, 0], [w + 0.12, 0.07, 0.28]); for (let i = 0; i < 3; i++) b.caja('#c98a5a', [-w * 0.34 + i * 0.2, 0.02 + (i % 2) * 0.09, 0.076], [0.17, 0.075, 0.02]); b.cil('#e33b3b', [w * 0.4, -0.02, 0.24], [0.05, 0.05, 0.16]); b.cil('#dddddd', [w * 0.4, 0.14, 0.24], [0.02, 0.045, 0.04]); });
  g.add(pon(cartel(T, w * 0.92, 0.62, texto, { fondo: null, tinta, fuente: '"Segoe Print","Comic Sans MS","Chalkboard SE",cursive', giro: -0.03, px: 260 }), 0, 0.45, 0.09));
  return g;
}
export function abuela(T, comentario) {
  const g = pieza(T, (b) => {
    silla(b, 0, 0, 0, 0, 1);
    b.esf('#5b3f8c', [0, 0.42, 0.04], [0.23, 0.22, 0.2]); b.cil('#5b3f8c', [0, 0.02, 0.17], [0.2, 0.24, 0.34]); for (let i = 0; i < 5; i++) b.esf('#ffd6e6', [Math.sin(i * 1.3) * 0.17, 0.2 + (i % 3) * 0.12, 0.3 - (i % 3) * 0.05], 0.025);
    b.esf('#f1bd95', [0, 0.78, 0.04], [0.18, 0.19, 0.17]); b.esf('#e8e6ee', [0, 0.85, -0.01], [0.2, 0.16, 0.19]); b.esf('#e8e6ee', [0, 1.02, -0.05], 0.1); ojos(b, 0.79, 0.19, 0.07, 0.024);
    for (const s of [-1, 1]) { b.toro('#7a4a2a', [s * 0.07, 0.79, 0.21], [0.048, 0.009]); b.esf('#5b3f8c', [s * 0.24, 0.44, 0.14], [0.07, 0.07, 0.15]); b.esf('#f1bd95', [s * 0.19, 0.42, 0.28], 0.055); b.esf('#ff7aa8', [s * 0.09, 0.03, 0.42], [0.06, 0.05, 0.1]); }
    b.caja('#e33b3b', [0, 0.36, 0.32], [0.26, 0.2, 0.03], [-0.5, 0, 0.15]);
  });
  if (comentario) g.add(pon(bocadillo(T, comentario), 0.55, 1.45, 0.1));
  return tic(g, (t) => { g.children[0].rotation.z = Math.sin(t * 1.3) * 0.03; });
}
export function bocadillo(T, texto, w = 1.25) {
  const filas = Array.isArray(texto) ? texto : [texto];
  return cartel(T, w, 0.28 * filas.length + 0.2, [...filas, ['', 0.35]], { iguales: 0.8, fondo: null, tinta: '#2a0a10', fuente: '"Bricolage Grotesque","Segoe UI",sans-serif', peso: '800', px: 230, brilla: 0.6, pinta: (x, W, H) => {
    const r = 34, p = 5, a = H - 26; x.beginPath(); x.moveTo(r + p, p); x.lineTo(W - r - p, p); x.arcTo(W - p, p, W - p, r + p, r); x.lineTo(W - p, a - r); x.arcTo(W - p, a, W - r - p, a, r); x.lineTo(W * 0.32, a); x.lineTo(W * 0.2, H - 3); x.lineTo(W * 0.21, a); x.lineTo(r + p, a); x.arcTo(p, a, p, a - r, r); x.lineTo(p, r + p); x.arcTo(p, p, r + p, p, r); x.closePath();
    x.fillStyle = '#ffffff'; x.fill(); x.strokeStyle = '#2a0a10'; x.lineWidth = 6; x.stroke(); } });
}
/* ---------- 2. La isla de las tentaciones ---------- */
export function corredor(T) {
  const g = new T.Group();
  const m = pieza(T, (b) => { persona(b, { ropa: '#e2ad84', pantalon: '#ffffff', pelo: '#23181a', piel: '#d99a6c', brazos: 'arriba', barba: true }); });
  g.add(m); const arena = pieza(T, (b) => { for (let i = 0; i < 6; i++) b.esf('#fbe7b8', [Math.sin(i * 2.4) * 0.14, 0.05 + (i % 3) * 0.05, -0.16 - i * 0.09], 0.07); }); g.add(arena);
  return tic(g, (t) => { const r = 1.25, a = -t * 1.7; m.position.set(Math.cos(a) * r, Math.abs(Math.sin(t * 9)) * 0.13, Math.sin(a) * r * 0.55); m.rotation.set(0.22, Math.PI - a + (Math.PI / 2) * 0 , Math.sin(t * 9) * 0.12); m.rotation.y = Math.atan2(Math.sin(a), -Math.cos(a) * 0.55); arena.position.copy(m.position).setY(0); arena.rotation.y = m.rotation.y; });
}
export function presentadora(T) {
  const g = pieza(T, (b) => { persona(b, { ropa: '#ff4f6e', pantalon: '#ff4f6e', pelo: '#e8c27a', melena: true, brazos: 'arriba' }); b.cil('#ff4f6e', [0, 0.08, 0], [0.14, 0.24, 0.3]); });
  g.add(pon(bocadillo(T, ['¡MONTOYA,', 'POR FAVOR!'], 1.5), 0.62, 1.55, 0));
  return tic(g, (t) => { g.children[0].rotation.y = Math.sin(t * 2.3) * 0.5; g.children.at(-1).scale.setScalar(1 + Math.max(0, Math.sin(t * 5)) * 0.06); });
}
export const sombrilla = (b, x, y, z, c1, c2, s = 1) => b.en([x, y, z], { escala: s, rz: 0.12, giro: x }, () => { b.cil('#f4ead8', [0, -0.1, 0], [0.025, 0.025, 1.3]); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; b.en([0, 1.02, 0], { giro: a }, () => b.pon(gajo(b.T, 'gajo', () => new b.T.ConeGeometry(0.74, 0.36, 3, 1, true, -Math.PI / 8, Math.PI / 4).translate(0, 0.18, 0)), i % 2 ? c1 : c2, [0, 0, 0], [1, 1, 1])); } b.esf(c1, [0, 1.4, 0], 0.045); });
export const toalla = (b, x, y, z, c, giro = 0) => b.en([x, y, z], { giro }, () => { b.capa = 'tela'; b.caja(c, [0, 0, 0], [0.46, 0.03, 0.9]); b.caja('#ffffff', [0, 0.005, 0.28], [0.47, 0.03, 0.08]); b.caja('#ffffff', [0, 0.005, -0.28], [0.47, 0.03, 0.08]); b.capa = null; });
export function capibaras(T) {
  const g = pieza(T, (b) => {
    b.cil('#8a5a34', [0, -0.15, 0], [0.98, 0.94, 0.55], null, false, 28); for (let i = 0; i < 20; i++) b.en([0, 0, 0], { giro: (i / 20) * 6.283 }, () => b.caja('#a56e42', [0, -0.12, 0.955], [0.26, 0.5, 0.05])); b.toro('#d9a05b', [0, 0.38, 0], [0.97, 0.05], [Math.PI / 2, 0, 0]);
    b.cil('#6fdcea', [0, 0.3, 0], [0.9, 0.9, 0.05], null, false, 28); for (let i = 0; i < 16; i++) b.esf('#ffffff', [Math.cos(i * 2.4) * (0.25 + (i % 5) * 0.12), 0.36, Math.sin(i * 2.4) * (0.25 + (i % 5) * 0.12)], 0.045 + (i % 3) * 0.015);
  });
  const capi = (s) => pieza(T, (b) => { b.capa = 'pelo'; b.en([0, 0, 0], { escala: s }, () => { b.esf('#a8744a', [0, 0.12, -0.12], [0.26, 0.24, 0.34]); b.esf('#b07c50', [0, 0.32, 0.14], [0.17, 0.17, 0.2]); b.caja('#9a6840', [0, 0.2, 0.2], [0.26, 0.2, 0.2]); b.esf('#4a2f22', [0, 0.36, 0.41], [0.075, 0.045, 0.03]); for (const l of [-1, 1]) { b.esf('#8a5a38', [l * 0.12, 0.48, 0.04], [0.045, 0.055, 0.03]); b.caja(OJO, [l * 0.135, 0.38, 0.27], [0.05, 0.018, 0.03]); } b.esf('#ff9a1f', [0, 0.57, 0.12], [0.1, 0.09, 0.1]); b.esf('#4f9a3a', [0.02, 0.665, 0.12], [0.05, 0.015, 0.03]); }); });
  const a = pon(capi(1.15), -0.25, 0.3, 0.12, 0.25), c = pon(capi(0.8), 0.42, 0.3, 0.02, -0.4); g.add(a, c);
  return tic(g, (t) => { a.position.y = 0.3 + Math.sin(t * 1.3) * 0.025; c.position.y = 0.3 + Math.sin(t * 1.3 + 1) * 0.025; });
}
export function barco(T) {
  const g = pieza(T, (b) => {
    b.caja('#2f8f5b', [0, -0.35, 0], [5.4, 0.85, 1.15]); b.cil('#2f8f5b', [2.7, -0.35, 0], [0.575, 0.5, 0.85]); b.caja('#a8322a', [0, -0.4, 0], [5.42, 0.3, 1.17]); b.caja('#25764a', [0, 0.48, 0], [5.3, 0.06, 1.05]);
    const c = ['#e8563f', '#3f8fd6', '#f2b32c', '#8a3fd6', '#48b06a', '#ff8fb8', '#f5efe2', '#d8752c']; let k = 0;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const n = 2 + ((i * 7 + j * 3) % 3); for (let y = 0; y < n; y++) b.caja(c[(k++ * 5 + y) % 8], [-1.05 + i * 0.62, 0.53 + y * 0.27, -0.34 + j * 0.34], [0.58, 0.255, 0.31]); }
    b.caja('#fffaf0', [-2.1, 0.5, 0], [0.62, 1.3, 0.95]); b.caja('#fffaf0', [-2.1, 1.65, 0], [0.7, 0.24, 1.25]); b.caja('#8fe0ff', [-1.77, 1.42, 0], [0.04, 0.16, 0.8], null, true); b.cil('#e8563f', [-2.4, 1.7, 0], [0.13, 0.15, 0.5]);
  });
  g.add(pon(cartel(T, 3.7, 0.46, 'EVER UVA', { fondo: null, tinta: '#fffdf2' }), 0.35, 0.2, 0.582));
  return tic(g, (t) => { g.rotation.z = Math.sin(t * 0.8) * 0.012; });
}
// La excavadora diminuta que intenta desatascar el barco.
export const excavadora = (b) => { b.caja('#33303f', [0, 0, 0], [0.5, 0.13, 0.36]); b.caja('#ffb91f', [-0.04, 0.13, 0], [0.36, 0.2, 0.32]); b.caja('#ffb91f', [-0.1, 0.33, 0], [0.2, 0.2, 0.26]); b.caja('#9fe6ff', [0, 0.36, 0], [0.03, 0.14, 0.2], null, true); b.caja('#e69a10', [0.12, 0.24, 0], [0.07, 0.42, 0.07], [0, 0, -0.75]); b.caja('#e69a10', [0.4, 0.5, 0], [0.06, 0.36, 0.06], [0, 0, 3.7]); b.esf('#55505f', [0.6, 0.18, 0], [0.09, 0.07, 0.1]); };
export const flotador = (b, x, y, z, giro = 0) => b.en([x, y, z], { giro }, () => { b.toro('#ff8fc0', [0, 0.06, 0], [0.3, 0.12], [Math.PI / 2, 0, 0]); b.cil('#ff8fc0', [0, 0.1, 0.3], [0.05, 0.07, 0.36], [0.15, 0, 0]); b.esf('#ff8fc0', [0, 0.5, 0.38], [0.08, 0.08, 0.1]); b.cono('#2a1a20', [0, 0.5, 0.45], [0.035, 0.11], [Math.PI / 2 + 0.4, 0, 0]); ojos(b, 0.53, 0.43, 0.05, 0.016); });

/* ---------- 3. El barrio del súper ---------- */
export function supermercado(T) {
  const g = pieza(T, (b) => {
    b.caja('#f6f4ec', [0, -0.3, 0], [3.5, 1.7, 1.5]); b.caja('#1f9a55', [0, 1.36, 0], [3.6, 0.13, 1.6]); b.caja('#1f9a55', [0, 0.78, 0.72], [3.3, 0.1, 0.5], [0.14, 0, 0]);
    for (const x of [-1.2, 1.2]) { b.caja('#bff2ff', [x, 0.1, 0.74], [0.9, 0.6, 0.04], null, true); b.caja('#f6f4ec', [x, 0.1, 0.77], [0.04, 0.6, 0.03]); }
    b.caja('#fff3b8', [0, 0, 0.74], [1.1, 0.74, 0.04], null, true); b.caja('#5a6b70', [0, 0, 0.77], [0.03, 0.74, 0.03]);
    // Pirámide de piñas a la puerta, todas del revés
    [[-0.62, 0], [-0.3, 0], [0.02, 0], [-0.46, 0.32], [-0.14, 0.32], [-0.3, 0.64]].forEach(([x, y]) => pina(b, 1.75 + x, y + 0.02, 1.08, 0.7, true));
  });
  g.add(pon(cartel(T, 2.5, 0.52, 'MERCAMOÑA', { fondo: null, tinta: '#0f7d3f' }), 0, 1.16, 0.765), pon(cartel(T, 1.7, 0.34, 'De 19 a 20 h: se liga', { fondo: '#ffe14d', tinta: '#b3122a' }), -0.95, 1.72, 0.1));
  return g;
}
export function pina(b, x, y, z, s = 1, reves = false) {
  b.en([x, y + (reves ? 0.42 * s : 0), z], { escala: s, rz: reves ? Math.PI : 0 }, () => { b.esf('#f2a83a', [0, 0.17, 0], [0.14, 0.19, 0.14]); for (let i = 0; i < 10; i++) b.esf('#c97a1e', [Math.cos(i * 2.4) * 0.125, 0.06 + i * 0.024, Math.sin(i * 2.4) * 0.125], 0.028); for (let i = 0; i < 6; i++) b.cono('#3fa35a', [Math.cos(i) * 0.035, 0.32, Math.sin(i) * 0.035], [0.035, 0.22], [Math.sin(i) * 0.5, 0, -Math.cos(i) * 0.5]); });
}
export function carros(T) {
  const carro = (c, ropa) => pieza(T, (b) => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.esf('#33303f', [x * 0.16, 0.05, z * 0.22], 0.05); b.caja('#c4c9d4', [0, 0.16, 0], [0.42, 0.04, 0.6]);
    for (const x of [-1, 1]) for (let i = 0; i < 3; i++) b.caja('#dfe3ea', [x * 0.21, 0.2 + i * 0.12, 0], [0.025, 0.03, 0.62]); for (const z of [-1, 1]) for (let i = 0; i < 3; i++) b.caja('#dfe3ea', [0, 0.2 + i * 0.12, z * 0.3], [0.42, 0.03, 0.025]); for (const x of [-1, 1]) for (const z of [-1, 0, 1]) b.caja('#dfe3ea', [x * 0.21, 0.18, z * 0.3], [0.03, 0.34, 0.03]);
    b.caja(c, [0, 0.55, -0.36], [0.46, 0.05, 0.05]); pina(b, 0, 0.24, 0.05, 1.25, true); b.en([0, 0, -0.62], {}, () => persona(b, { ropa, brazos: 'frente', melena: ropa !== '#2f7fe0', pelo: ropa === '#2f7fe0' ? '#3a2418' : '#b5532a' }));
  });
  const a = pon(carro('#1f9a55', '#2f7fe0'), -0.62, 0, 0, Math.PI / 2, 0.85), c = pon(carro('#1f9a55', '#ff7ab0'), 0.62, 0, 0, -Math.PI / 2, 0.85);
  const amor = pon(emoji(T, '💘', 0.7), 0, 1.45, 0); const g = grupo(T, a, c, amor);
  return tic(g, (t) => { const k = Math.max(0, Math.sin(t * 2.2)) ** 3; a.position.x = -0.78 + k * 0.32; c.position.x = 0.78 - k * 0.32; amor.position.y = 1.35 + k * 0.2; amor.scale.setScalar(0.7 + k * 0.6); });
}
export function kissCam(T) {
  const g = pieza(T, (b) => { for (const x of [-0.7, 0.7]) b.cil('#3a3450', [x, -0.2, 0], [0.05, 0.07, 1.3]); b.caja('#241f36', [0, 1, 0], [2.3, 1.5, 0.18]); for (let i = 0; i < 9; i++) b.esf('#ff5fa0', [-1.06 + i * 0.265, 2.52, 0.04], 0.055, null, true); });
  const pantalla = (agachados) => cartel(T, 2.1, 1.3, '', { fondo: '#3a1d6e', luz: true, px: 180, pinta: (x, W, H) => {
    const l = x.createLinearGradient(0, 0, W, H); l.addColorStop(0, '#6a2fc0'); l.addColorStop(1, '#ff5fa0'); x.fillStyle = l; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff'; x.font = `${H * 0.19}px Shrikhand, serif`; x.fillText(agachados ? '¡¡¡TIERRA!!!' : 'KISS CAM', W / 2, H * 0.15); x.font = `${H * 0.5}px ${EMOJI}`; const y = agachados ? H * 1.02 : H * 0.6; x.fillText(agachados ? '🫣' : '🥰', W * 0.35, y); x.fillText(agachados ? '😱' : '😘', W * 0.65, agachados ? H * 0.72 : y); x.font = `${H * 0.2}px ${EMOJI}`; for (const [a, c] of [[0.1, 0.3], [0.9, 0.4], [0.12, 0.8], [0.9, 0.85]]) x.fillText('💖', W * a, H * c); } });
  const si = pon(pantalla(false), 0, 1.75, 0.1), no = pon(pantalla(true), 0, 1.75, 0.1); g.add(si, no);
  return tic(g, (t) => { no.visible = t % 5 > 3; si.visible = !no.visible; });
}
// Un QR de verdad que no lleva a 100 uvas.
export function vallaQR(T, matriz) {
  const g = pieza(T, (b) => { for (const x of [-0.6, 0.6]) b.cil('#3a3450', [x, -0.2, -0.05], [0.05, 0.06, 0.8]); b.caja('#ff4f3a', [0, 0.5, 0], [1.75, 2.2, 0.12]); });
  g.add(pon(cartel(T, 1.6, 2.05, '', { fondo: '#fff6e1', px: 230, brilla: 0.55, pinta: (x, W, H) => {
    x.fillStyle = '#b3122a'; x.font = `${H * 0.115}px Shrikhand, serif`; x.fillText('¡100 UVAS', W / 2, H * 0.075); x.fillText('GRATIS!', W / 2, H * 0.18);
    const n = matriz.length, s = Math.floor((H * 0.62) / n), x0 = (W - s * n) / 2, y0 = H * 0.255; x.fillStyle = '#ffffff'; x.fillRect(x0 - s * 2, y0 - s, s * (n + 4), s * (n + 2)); x.fillStyle = '#17121a'; matriz.forEach((f, j) => [...f].forEach((c, i) => { if (c === '1') x.fillRect(x0 + i * s, y0 + j * s, s, s); }));
    x.fillStyle = '#6b3a36'; x.font = `700 ${H * 0.045}px "Bricolage Grotesque",sans-serif`; x.fillText('Que no es broma. Escanea.', W / 2, H * 0.945); } }), 0, 1.6, 0.075));
  return g;
}
export function humo(T, n, color, alto = 0.7) {
  const mat = new T.SpriteMaterial({ map: letra(T, 64, 64, (x) => { const k = x.createRadialGradient(32, 32, 2, 32, 32, 32); k.addColorStop(0, 'rgba(255,255,255,.7)'); k.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = k; x.fillRect(0, 0, 64, 64); }), color, transparent: true, depthWrite: false, opacity: 0.55 });
  const g = new T.Group(); for (let i = 0; i < n; i++) g.add(new T.Sprite(mat));
  return tic(g, (t) => g.children.forEach((s, i) => { const k = (t * 0.35 + i / n) % 1; s.position.set(Math.sin(k * 5 + i * 2) * 0.1, k * alto, 0); s.scale.setScalar((0.14 + k * 0.4) * Math.sin(k * Math.PI)); }));
}
export function papelHigienico(T) {
  const g = pieza(T, (b) => { const r = (x, y, z) => { b.cil('#ffffff', [x, y, z], [0.17, 0.17, 0.27]); b.cil('#c9a37a', [x, y + 0.262, z], [0.06, 0.06, 0.015]); b.cil('#e6e9f2', [x, y + 0.258, z], [0.12, 0.12, 0.008]); }; for (let f = 0; f < 5; f++) for (let i = 0; i < 5 - f; i++) { r(-0.7 + f * 0.175 + i * 0.35, f * 0.28, 0); if (f < 3 && i < 4 - f) r(-0.52 + f * 0.175 + i * 0.35, f * 0.28, 0.3); } });
  g.add(pon(cartel(T, 1.1, 0.34, 'RESERVA 2020', { fondo: '#ffd23f', tinta: '#2a0a10' }), 0.1, 0.42, 0.62)); return g;
}
export const patinete = (b, x, y, z, giro, caido = false) => b.en([x, y + (caido ? 0.06 : 0), z], { giro, rz: caido ? 1.45 : 0 }, () => { for (const k of [-0.3, 0.3]) b.toro('#26222f', [0, 0.08, k], [0.065, 0.028], [0, Math.PI / 2, 0]); b.caja('#3bd18a', [0, 0.1, -0.02], [0.12, 0.035, 0.56]); b.cil('#3a3450', [0, 0.1, 0.3], [0.02, 0.02, 0.72], [-0.15, 0, 0]); b.caja('#26222f', [0, 0.79, 0.19], [0.32, 0.03, 0.03]); });
export function puestoTurron(T) {
  const g = pieza(T, (b) => {
    b.caja('#0f7f7a', [0, -0.1, 0], [1.5, 0.75, 0.55]); b.caja('#f0b23e', [0, 0.62, 0], [1.6, 0.07, 0.65]); for (const x of [-0.72, 0.72]) b.cil('#f0b23e', [x, 0.65, -0.2], [0.025, 0.025, 0.85]);
    for (let i = 0; i < 6; i++) b.caja(i % 2 ? '#0f7f7a' : '#fff6e1', [-0.65 + i * 0.26, 1.42, 0.02], [0.26, 0.06, 0.72], [0.25, 0, 0]);
    for (const [x, y] of [[-0.45, 0], [-0.05, 0], [-0.25, 0.12]]) { b.caja('#4a2413', [x, 0.69 + y, 0.08], [0.36, 0.055, 0.24]); b.caja('#8fd12f', [x, 0.74 + y, 0.08], [0.35, 0.03, 0.23]); b.caja('#4a2413', [x, 0.765 + y, 0.08], [0.36, 0.035, 0.24]); }
    b.en([0.42, 0.1, -0.3], {}, () => persona(b, { ropa: '#ffffff', pelo: '#22181c', barba: true }));
  });
  g.add(pon(cartel(T, 1.4, 0.42, ['Turrón de Dubái', ['48 € la onza', 0.7, '#b3122a']], { fondo: '#fff6e1', tinta: '#0f5f5b' }), 0, 0.3, 0.285));
  // La cola que no se acaba nunca
  const cola = pieza(T, (b) => { const c = ['#e8563f', '#3f8fd6', '#f2b32c', '#8a3fd6', '#48b06a']; for (let i = 0; i < 5; i++) b.en([-1.05 - i * 0.42, 0, 0.25 + Math.sin(i) * 0.1], { giro: 1.5, escala: 0.82 }, () => persona(b, { ropa: c[i], pelo: ['#4a2a1a', '#22181c', '#b5532a', '#d8b26a', '#4a2a1a'][i], melena: i % 2 === 0, brazos: 'frente' })); }); g.add(cola);
  return tic(g, (t) => { cola.position.y = Math.abs(Math.sin(t * 2)) * 0.02; });
}
export function seisSiete(T) {
  const g = pieza(T, (b) => { b.cil('#3a3450', [0, -0.2, 0], [0.05, 0.07, 1.2]); }); const a = pon(cartel(T, 0.95, 1.1, '6', { fondo: null, tinta: '#ffe14d', luz: true }), -0.36, 1.65, 0.05), c = pon(cartel(T, 0.95, 1.1, '7', { fondo: null, tinta: '#ff5fa0', luz: true }), 0.36, 1.65, 0.05); g.add(a, c);
  return tic(g, (t) => { a.position.y = 1.65 + Math.sin(t * 7) * 0.13; c.position.y = 1.65 - Math.sin(t * 7) * 0.13; });
}

/* ---------- 4. El museo de internet ---------- */
export function museo(T) {
  const g = pieza(T, (b) => {
    b.caja('#f7eefb', [0, -0.3, -0.1], [3.6, 1.95, 1.2]); b.caja('#e2cdf0', [0, -0.1, 0.62], [3.9, 0.18, 0.7]); b.caja('#efe0f8', [0, 0.06, 0.6], [3.7, 0.08, 0.55]);
    for (let i = 0; i < 6; i++) { const x = -1.6 + i * 0.64; b.cil('#ffffff', [x, 0.12, 0.72], [0.1, 0.12, 1.3]); b.caja('#ffffff', [x, 1.4, 0.72], [0.3, 0.08, 0.3]); b.caja('#ffffff', [x, 0.12, 0.72], [0.3, 0.07, 0.3]); }
    b.caja('#e2cdf0', [0, 1.48, 0.3], [3.9, 0.28, 1.35]); b.prisma('#cfa8e6', [0, 1.76, 0.3], [3.9, 0.72, 1.3]); b.prisma('#f7eefb', [0, 1.82, 0.42], [3.3, 0.56, 1.1]); b.toro('#ff5fb7', [0, 2.0, 0.98], [0.15, 0.035]); b.esf('#ff5fb7', [0, 2.0, 0.98], [0.06, 0.06, 0.03]); b.caja('#5a3a7a', [0, 0.14, 0.52], [0.6, 0.95, 0.05]); b.caja('#c79ae0', [0, 0.14, 0.505], [3.3, 1.26, 0.04]);
  });
  g.add(pon(cartel(T, 3.1, 0.26, 'MUSEO DE INTERNET', { fondo: null, tinta: '#6a2fc0' }), 0, 1.62, 0.985));
  return g;
}
export function cuadroRestaurado(T) {
  const g = pieza(T, (b) => { b.caja('#f0b23e', [0, 0.4, 0], [1.3, 1.6, 0.12]); b.cil('#8a5a34', [-0.45, -0.1, -0.14], [0.035, 0.035, 1.3], [-0.16, 0, 0.08]); b.cil('#8a5a34', [0.45, -0.1, -0.14], [0.035, 0.035, 1.3], [-0.16, 0, -0.08]); b.caja('#8a5a34', [0, 0.34, 0.05], [1.2, 0.05, 0.2]); });
  g.add(pon(cartel(T, 1.08, 1.38, '', { px: 260, fondo: '#d6b88a', brilla: 0.4, pinta: (x, W, H) => {
    const r = (c, a, b2, w, h, g2 = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(W * a, H * b2, W * w, H * h, g2, 0, 7); x.fill(); };
    for (let i = 0; i < 60; i++) r(i % 2 ? 'rgba(150,120,80,.18)' : 'rgba(240,222,180,.25)', Math.abs(Math.sin(i * 9)), Math.abs(Math.sin(i * 5)), 0.06, 0.03, i);
    r('#7a4a34', 0.5, 0.48, 0.36, 0.34); r('#a8603a', 0.5, 0.92, 0.42, 0.2); r('#7a4a34', 0.5, 0.6, 0.33, 0.3); r('#e8bd92', 0.5, 0.47, 0.225, 0.26); r('#8f5a3e', 0.5, 0.26, 0.25, 0.09); r('#c98d66', 0.5, 0.67, 0.12, 0.05);
    r('#fff6e8', 0.41, 0.42, 0.055, 0.028); r('#fff6e8', 0.6, 0.43, 0.05, 0.03); r('#33201c', 0.425, 0.42, 0.024, 0.022); r('#33201c', 0.59, 0.435, 0.024, 0.022);
    x.strokeStyle = '#a56a48'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(W * 0.5, H * 0.4); x.quadraticCurveTo(W * 0.545, H * 0.52, W * 0.485, H * 0.535); x.stroke(); r('#8a3f38', 0.5, 0.605, 0.06, 0.022); r('#5a2422', 0.5, 0.605, 0.035, 0.009); x.beginPath(); x.moveTo(W * 0.35, H * 0.37); x.lineTo(W * 0.46, H * 0.38); x.stroke(); } }), 0, 1.2, 0.065));
  const ab = pieza(T, (b) => { b.en([0, 0, 0], { giro: -2.2 }, () => { persona(b, { ropa: '#7a9ad6', pantalon: '#5a6a9a', pelo: '#e8e6ee', brazos: 'arriba' }); b.cil('#7a4a2a', [0.3, 0.8, 0.05], [0.015, 0.015, 0.35], [0.5, 0, 0]); b.esf('#c98d66', [0.3, 1.13, 0.22], 0.04); }); }); ab.position.set(0.95, 0, 0.45); g.add(ab);
  g.add(pon(cartel(T, 1.3, 0.3, 'Recién restaurado', { fondo: '#fff6e1', tinta: '#6a2fc0' }), 0, 0.14, 0.3));
  return tic(g, (t) => { ab.rotation.y = Math.sin(t * 3) * 0.12; });
}
export function robo(T) {
  const g = pieza(T, (b) => {
    b.caja('#f7f4ec', [0, 0.18, 0], [1.5, 0.6, 0.75]); b.caja('#f7f4ec', [0.98, 0.18, 0], [0.5, 0.46, 0.72]); b.caja('#8fd6f0', [1.12, 0.42, 0], [0.25, 0.2, 0.66], [0, 0, 0.3], true); for (const x of [-0.45, 0.85]) for (const z of [-0.36, 0.36]) b.cil('#26222f', [x, 0.17, z - 0.05], [0.17, 0.17, 0.1], [Math.PI / 2, 0, 0]);
    b.caja('#ffb91f', [-0.3, 0.78, 0], [0.4, 0.14, 0.4]); b.en([-0.3, 0.9, 0], { rx: -0.42 }, () => { for (const x of [-0.14, 0.14]) b.caja('#c4c9d4', [x, 0, 0], [0.04, 2.2, 0.04]); for (let i = 0; i < 9; i++) b.caja('#c4c9d4', [0, 0.1 + i * 0.24, 0], [0.28, 0.03, 0.03]); });
  });
  const ladron = (saco) => pieza(T, (b) => { persona(b, { ropa: '#ffe14d', pantalon: '#2a2638', pelo: '#1a1722', brazos: 'arriba' }); b.caja('#1a1722', [0, 0.755, 0.05], [0.4, 0.1, 0.32]); b.caja('#dfe3ea', [0, 0.34, 0.01], [0.41, 0.05, 0.36]); if (saco) { b.esf('#a8794a', [0, 0.98, 0], [0.2, 0.18, 0.18]); b.esf('#ffd23f', [0.05, 1.14, 0.03], 0.07); } });
  const a = ladron(false), c = pon(ladron(true), 1.65, 0, 0.35, 1.2, 0.9); g.add(a, c); g.add(pon(cartel(T, 1.25, 0.3, 'Reformas Pepe', { fondo: null, tinta: '#b3122a' }), -0.02, 0.5, 0.385));
  return tic(g, (t) => { const k = (Math.sin(t * 0.7) + 1) / 2; a.position.set(-0.3, 0.95 + k * 1.75, -0.02 - k * 0.8); a.rotation.y = Math.PI; a.rotation.z = Math.sin(t * 6) * 0.06; a.scale.setScalar(0.8); c.position.y = Math.abs(Math.sin(t * 6)) * 0.05; });
}
export function estoncs(T) {
  const g = pieza(T, (b) => {
    b.caja('#12203f', [0, 0.1, 0], [2.3, 1.5, 0.1]); b.caja('#5a5470', [0, -0.2, 0], [0.16, 0.4, 0.1]);
    [[-0.9, 0.35], [-0.5, 0.62], [-0.15, 0.5], [0.3, 1.0], [0.62, 0.86], [1.25, 1.75]].forEach((p, i, l) => { if (!i) return; const [x0, y0] = l[i - 1], [x1, y1] = p; const L = Math.hypot(x1 - x0, y1 - y0); b.caja('#ff9a1f', [x0, y0, 0.12], [0.1, L + 0.05, 0.08], [0, 0, -Math.atan2(x1 - x0, y1 - y0)]); });
    b.cono('#ff9a1f', [1.17, 1.62, 0.12], [0.22, 0.36], [0, 0, -0.62]);
    b.en([-1.25, 0, 0.45], { giro: 0.35, escala: 1.15 }, () => { persona(b, { ropa: '#2b3f7a', pantalon: '#22305c', piel: '#e6e2ea', calvo: true }); b.caja('#ffffff', [0, 0.4, 0.13], [0.12, 0.16, 0.06]); b.caja('#d23a2e', [0, 0.36, 0.165], [0.045, 0.18, 0.03]); });
  });
  g.add(pon(cartel(T, 1.5, 0.42, 'ESTONCS', { fondo: null, tinta: '#ffffff' }), 0.2, 0.32, 0.07)); return g;
}
export function gatoGira(T) {
  const base = pieza(T, (b) => { b.cil('#ff5fb7', [0, -0.1, 0], [0.62, 0.68, 0.22], null, false, 28); for (let i = 0; i < 12; i++) b.esf('#fff3a0', [Math.cos(i * 0.5236) * 0.64, 0.02, Math.sin(i * 0.5236) * 0.64], 0.04, null, true); });
  const gato = pieza(T, (b) => { b.capa = 'pelo'; const c = '#f4a259', w = '#fff6e8'; b.esf(c, [0, 0.36, -0.06], [0.24, 0.28, 0.26]); b.esf(w, [0, 0.3, 0.1], [0.16, 0.2, 0.13]); b.esf(c, [0, 0.76, 0.06], [0.25, 0.22, 0.21]); b.esf(w, [0, 0.7, 0.21], [0.12, 0.085, 0.08]); b.esf('#ff8fa8', [0, 0.735, 0.29], 0.022); for (const s of [-1, 1]) { b.cono(c, [s * 0.15, 0.9, 0.04], [0.09, 0.17], [0, 0, -s * 0.2], false, 4); b.cil(w, [s * 0.1, 0, 0.14], [0.055, 0.065, 0.2]); b.esf('#8fe06a', [s * 0.1, 0.79, 0.23], 0.05); b.esf(OJO, [s * 0.1, 0.79, 0.268], [0.018, 0.036, 0.018]); for (const y of [0, 0.03]) b.caja('#ffffff', [s * 0.2, 0.69 + y, 0.23], [0.18, 0.007, 0.007], [0, s * 0.3, 0]); } for (let i = 0; i < 6; i++) b.esf(i === 5 ? w : c, [0.1 + i * 0.045, 0.16 + i * i * 0.017, -0.3 - Math.sin(i * 0.6) * 0.1], 0.055); for (let i = 0; i < 3; i++) b.esf('#d9803a', [0, 0.92 - i * 0.012, 0.13 - i * 0.09], [0.13 - i * 0.02, 0.03, 0.02]); });
  gato.position.y = 0.1; const g = grupo(T, base, gato, pon(cartel(T, 1.6, 0.4, 'O I I A I O', { fondo: null, tinta: '#fff3a0', luz: true }), 0, 1.45, 0));
  return tic(g, (t) => { const c = t % 6; gato.rotation.y = c < 4 ? t * (c < 0.6 ? 4 : 17) : 0; gato.position.y = 0.1 + (c < 4 ? Math.abs(Math.sin(t * 8)) * 0.08 : 0); });
}
export function gatoPolvoron(T) {
  const col = ['#ff4f4f', '#ff9a1f', '#ffe14d', '#5fd65a', '#3fa8ff', '#8a5fff'];
  const estela = pieza(T, (b) => { col.forEach((c, k) => { for (let i = 0; i < 9; i++) b.caja(c, [-0.55 - i * 0.3, 0.22 - k * 0.1 + (i % 2) * 0.05, 0], [0.31, 0.1, 0.06], null, true); }); });
  const g = pieza(T, (b) => { b.caja('#e8c48f', [0, -0.3, 0], [0.86, 0.6, 0.26]); b.caja('#fff6e8', [0, -0.24, 0.02], [0.7, 0.48, 0.26]); for (let i = 0; i < 9; i++) b.esf('#d9a05b', [-0.26 + (i % 3) * 0.26, -0.13 + Math.floor(i / 3) * 0.14, 0.15], 0.025); b.esf('#8f95a8', [0.5, 0, 0.08], [0.23, 0.19, 0.17]); for (const s of [-1, 1]) { b.cono('#8f95a8', [0.5 + s * 0.13, 0.12, 0.06], [0.075, 0.14], [0, 0, -s * 0.15], false, 4); b.esf(OJO, [0.5 + s * 0.09, 0.03, 0.235], 0.03); b.esf('#ff9fb8', [0.5 + s * 0.15, -0.05, 0.21], 0.03); b.cil('#8f95a8', [s * 0.26, -0.42, 0.05], [0.05, 0.05, 0.16]); } b.esf('#ff8fa8', [0.5, -0.03, 0.25], 0.018); b.cil('#8f95a8', [-0.42, 0, 0], [0.035, 0.035, 0.28], [0, 0, 0.9]); });
  g.add(estela); return tic(g, (t) => { estela.scale.y = 1 + Math.sin(t * 9) * 0.12; });
}
export function perro(T) {
  const g = pieza(T, (b) => { const c = '#e8a85a', w = '#fff3df'; b.cil('#8a5fd0', [0, -0.1, 0], [0.55, 0.62, 0.26]); b.en([0, 0.16, 0], {}, () => { b.esf(c, [0, 0.3, -0.08], [0.25, 0.3, 0.26]); b.esf(w, [0, 0.32, 0.08], [0.18, 0.24, 0.14]); for (const s of [-1, 1]) { b.cil(w, [s * 0.11, 0, 0.12], [0.06, 0.07, 0.28]); b.cono(c, [s * 0.17, 0.9, 0], [0.09, 0.2], [0, 0, -s * 0.18], false, 4); b.esf(w, [s * 0.13, 0.7, 0.13], [0.12, 0.11, 0.1]); b.esf(w, [s * 0.09, 0.9, 0.17], [0.04, 0.025, 0.03]); } b.esf(c, [0, 0.78, 0.02], [0.27, 0.24, 0.22]); b.esf(w, [0, 0.7, 0.2], [0.13, 0.1, 0.13]); b.esf(OJO, [0, 0.75, 0.325], [0.045, 0.034, 0.03]); for (const s of [-1, 1]) { b.esf('#ffffff', [s * 0.1, 0.82, 0.2], [0.05, 0.036, 0.03]); b.esf(OJO, [s * 0.085, 0.82, 0.222], 0.027); } for (let i = 0; i < 6; i++) b.esf(i > 3 ? w : c, [0.12 + Math.cos(i * 0.8) * 0.12, 0.5 + Math.sin(i * 0.8) * 0.12, -0.32], 0.075); b.toro('#d23a2e', [0, 0.55, 0.03], [0.19, 0.03], [1.35, 0, 0]); }); });
  const t1 = [['mucho uva', '#ffe14d', -0.45, 1.62], ['muy campana', '#5fe0ff', 0.55, 1.4], ['guau', '#ff8fd0', -0.6, 0.75], ['tan nochevieja', '#8fff9a', 0.3, 1.88]].map(([x, c, px, py]) => pon(cartel(T, 1.0, 0.24, x, { fondo: null, tinta: c, luz: true, fuente: '"Comic Sans MS","Chalkboard SE",cursive' }), px, py, 0.1)); g.add(...t1);
  return tic(g, (t) => t1.forEach((m, i) => { m.position.y += Math.sin(t * 2 + i * 1.7) * 0.0012; m.rotation.z = Math.sin(t * 1.4 + i) * 0.12; }));
}
// «Brainrot» ibérico: tres criaturas de cosecha propia.
export function brainrot(T) {
  const zapa = (b, c) => { for (const s of [-1, 1]) { b.cil('#e8a27a', [s * 0.12, 0.08, 0], [0.035, 0.035, 0.3]); b.esf(c, [s * 0.12, 0.07, 0.05], [0.08, 0.07, 0.15]); b.caja('#ffffff', [s * 0.12, 0, 0.05], [0.15, 0.045, 0.29]); } };
  const jamon = pieza(T, (b) => { zapa(b, '#3f8fd6'); b.esf('#b8433a', [0, 0.62, 0], [0.27, 0.36, 0.24]); b.esf('#7a2f22', [0, 0.6, -0.06], [0.28, 0.38, 0.22]); b.esf('#f6d9c0', [0, 0.62, 0.13], [0.2, 0.28, 0.14]); b.esf('#c8483e', [0, 0.62, 0.18], [0.15, 0.22, 0.12]); b.cil('#7a2f22', [0, 0.92, -0.02], [0.05, 0.1, 0.36], [0, 0, 0.12]); b.esf('#22181c', [-0.05, 1.3, -0.02], [0.055, 0.08, 0.055]); ojos(b, 0.72, 0.3, 0.085, 0.045); b.esf('#5a1a18', [0, 0.56, 0.3], [0.07, 0.035, 0.02]); });
  const croqueta = pieza(T, (b) => { zapa(b, '#ff5fa0'); b.esf('#d98a35', [0, 0.6, 0], [0.24, 0.34, 0.23]); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = -0.9 + (i / 26) * 1.8, r = Math.sqrt(1 - y * y); b.esf(i % 2 ? '#c0721f' : '#eba95a', [Math.cos(a) * r * 0.235, 0.6 + y * 0.33, Math.sin(a) * r * 0.225], 0.032); } b.cil('#22181c', [0, 0.92, 0], [0.17, 0.17, 0.02]); b.cil('#22181c', [0, 0.93, 0], [0.12, 0.12, 0.17]); b.cil('#d23a2e', [0, 0.94, 0], [0.124, 0.124, 0.04]); ojos(b, 0.68, 0.22, 0.085, 0.045); b.caja('#22181c', [0, 0.55, 0.22], [0.16, 0.03, 0.04]); b.esf('#fffbe8', [0, 0.46, 0.215], [0.06, 0.03, 0.03]); });
  const tortilla = pieza(T, (b) => { zapa(b, '#ff9ac0'); b.cil('#ff9ac0', [0, 0.3, 0], [0.12, 0.42, 0.13], null, false, 24); b.cil('#ffc4dc', [0, 0.27, 0], [0.16, 0.48, 0.07], null, false, 24); b.cil('#f2c14e', [0, 0.72, -0.09], [0.33, 0.33, 0.17], [Math.PI / 2, 0, 0], false, 28); b.toro('#c98a2a', [0, 0.72, -0.005], [0.29, 0.06]); for (let i = 0; i < 5; i++) b.esf('#fff0b8', [Math.cos(i * 1.3) * 0.17, 0.72 + Math.sin(i * 1.3) * 0.17, 0.08], [0.05, 0.035, 0.012]); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.esf('#f2c14e', [s * (0.32 + i * 0.03 - (i > 2 ? (i - 2) * 0.09 : 0)), 0.74 + i * 0.12, 0], 0.035); ojos(b, 0.77, 0.09, 0.1, 0.045); b.esf('#c4342e', [0, 0.63, 0.085], [0.055, 0.028, 0.02]); });
  const nombres = ['Jamonini Patanegrini', 'Croqueto Croquetón', 'Tortillina Cebollina'];
  const g = new T.Group(); [jamon, croqueta, tortilla].forEach((m, i) => { m.position.x = (i - 1) * 1.15; g.add(m, pon(cartel(T, 1.12, 0.25, nombres[i], { fondo: '#2a1048', tinta: ['#ffb199', '#ffd98a', '#ffc4dc'][i], borde: null, brilla: 0.7 }), (i - 1) * 1.15, 1.55 + (i % 2) * 0.27, 0)); });
  return tic(g, (t) => { jamon.position.y = Math.abs(Math.sin(t * 6)) * 0.12; jamon.rotation.z = Math.sin(t * 6) * 0.12; croqueta.rotation.y = Math.sin(t * 3) * 0.6; croqueta.position.y = Math.abs(Math.sin(t * 6 + 1)) * 0.07; tortilla.rotation.y = t * 3.2; tortilla.position.y = Math.abs(Math.sin(t * 3)) * 0.1; });
}
export function baileCaja(T) {
  // Cuatro portadores muy elegantes con una caja de polvorones a hombros.
  const c = pieza(T, (b) => { for (const x of [-0.55, 0.55]) for (const z of [-0.27, 0.27]) b.en([x, 0, z], { giro: Math.PI / 2, escala: 0.95 }, () => { persona(b, { ropa: '#1b1826', pantalon: '#1b1826', piel: '#8a5a3c', pelo: '#15121c', brazos: 'arriba', gafas: true }); b.cil('#15121c', [0, 0.97, 0], [0.16, 0.16, 0.12]); b.esf('#ffffff', [0, 0.5, 0.12], [0.05, 0.08, 0.04]); }); });
  const caja = pieza(T, (b) => { b.caja('#c98a2a', [0, 0, 0], [1.75, 0.34, 0.62]); b.caja('#f0b23e', [0, 0.32, 0], [1.82, 0.08, 0.69]); for (const x of [-0.6, 0, 0.6]) b.esf('#fff1c4', [x, 0.17, 0.32], 0.05); }); caja.add(pon(cartel(T, 1.3, 0.26, 'POLVORONES', { fondo: null, tinta: '#5a1a10' }), 0, 0.17, 0.325)); caja.position.y = 1.0;
  const g = grupo(T, c, caja); return tic(g, (t) => { const s = Math.sin(t * 4.2); c.position.x = s * 0.09; caja.position.set(s * 0.12, 1.02 + Math.abs(s) * 0.12, 0); caja.rotation.z = Math.sin(t * 4.2 + 0.6) * 0.09; c.rotation.z = s * 0.025; });
}

/* ---------- 5. La gran nevada ---------- */
export function pinguino(T) {
  const g = pieza(T, (b) => { b.esf('#1d2233', [0, 0.32, 0], [0.2, 0.31, 0.19]); b.esf('#ffffff', [0, 0.29, 0.07], [0.15, 0.25, 0.14]); b.esf('#1d2233', [0, 0.64, 0.01], [0.14, 0.14, 0.14]); for (const s of [-1, 1]) { b.esf('#ffc63d', [s * 0.1, 0.6, 0.05], [0.045, 0.065, 0.06]); b.esf('#1d2233', [s * 0.21, 0.34, 0], [0.04, 0.19, 0.09], [0, 0, s * 0.25]); b.esf('#ff9a1f', [s * 0.08, 0.02, 0.07], [0.07, 0.03, 0.11]); } b.cono('#ff9a1f', [0, 0.63, 0.12], [0.035, 0.13], [Math.PI / 2, 0, 0]); ojos(b, 0.67, 0.12, 0.05, 0.02); });
  return g;
}
export function monoPeluche(T) {
  const g = pieza(T, (b) => { b.capa = 'pelo';
    const p = '#a07a58', c = '#f3c3ac'; b.esf('#ffffff', [0, 0, 0], [0.95, 0.16, 0.75]); b.esf(p, [-0.12, 0.38, 0], [0.22, 0.26, 0.2]); b.esf(p, [-0.1, 0.8, 0.03], [0.24, 0.23, 0.21]); b.esf(c, [-0.09, 0.77, 0.15], [0.17, 0.16, 0.12]); for (const s of [-1, 1]) { b.esf(c, [-0.1 + s * 0.25, 0.81, 0], [0.065, 0.075, 0.04]); b.esf(p, [-0.12 + s * 0.17, 0.17, 0.18], [0.09, 0.09, 0.17]); b.esf('#ffffff', [-0.09 + s * 0.075, 0.82, 0.25], 0.055); b.esf(OJO, [-0.08 + s * 0.07, 0.815, 0.29], 0.037); b.esf('#ffffff', [-0.07 + s * 0.07, 0.83, 0.322], 0.013); } b.esf('#a85a4a', [-0.09, 0.68, 0.26], [0.03, 0.02, 0.02]);
    // El peluche naranja, más grande que él
    const n = '#d9692a'; b.esf(n, [0.3, 0.4, 0.1], [0.24, 0.27, 0.2]); b.esf(n, [0.34, 0.83, 0.1], [0.23, 0.22, 0.2]); b.esf('#8a4a35', [0.35, 0.79, 0.22], [0.16, 0.15, 0.11]); for (const s of [-1, 1]) { b.esf(OJO, [0.35 + s * 0.06, 0.85, 0.32], 0.024); for (let i = 0; i < 5; i++) b.esf(n, [0.3 + s * (0.22 + i * 0.05), 0.5 - i * 0.08, 0.12 + i * 0.02], 0.075); b.esf(n, [0.3 + s * 0.15, 0.17, 0.24], [0.09, 0.08, 0.16]); } b.esf('#5a2a20', [0.35, 0.72, 0.32], [0.05, 0.012, 0.01]);
    for (let i = 0; i < 6; i++) b.esf(p, [0.02 + i * 0.075, 0.5 + Math.sin(i * 0.6) * 0.05, 0.2 + Math.sin(i * 0.6) * 0.1], 0.062);
  });
  const cor = pon(emoji(T, '🧡', 0.42), 0.12, 1.4, 0.1); g.add(cor); return tic(g, (t) => { g.children[0].rotation.z = Math.sin(t * 1.4) * 0.05; const k = (t * 0.5) % 1; cor.position.y = 1.15 + k * 0.6; cor.material.opacity = Math.sin(k * Math.PI); });
}
export function divaHielo(T) {
  const g = pieza(T, (b) => { b.esf('#ffffff', [0, 0, 0], [1.05, 0.2, 0.8]); b.cil('#cfe6f8', [0, 0.02, 0], [0.62, 0.7, 0.16]); b.en([0, 0.2, 0], { escala: 1.35 }, () => { persona(b, { ropa: '#e0202f', pantalon: '#e0202f', pelo: '#e2b368', melena: true, brazos: 'arriba' }); b.cil('#e0202f', [0, 0.04, 0], [0.14, 0.26, 0.34]); b.cil('#ffffff', [0, 0.03, 0], [0.27, 0.28, 0.06]); b.cono('#e0202f', [0, 0.96, -0.02], [0.17, 0.3], [0, 0, -0.3]); b.cil('#ffffff', [0, 0.93, -0.01], [0.19, 0.19, 0.06]); b.esf('#ffffff', [0.1, 1.27, -0.02], 0.05); b.cil('#2a2638', [0.3, 0.84, 0.06], [0.03, 0.025, 0.16]); b.esf('#c4c9d4', [0.3, 1.02, 0.06], 0.05); }); });
  const hielo = new T.Mesh(new T.BoxGeometry(1.25, 1.85, 1.0, 3, 4, 3), new T.MeshPhysicalMaterial({ color: '#a8e2ff', roughness: 0.12, transparent: true, opacity: 0.36, clearcoat: 1, flatShading: true, depthWrite: false })); const p = hielo.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + Math.sin(p.getY(i) * 7) * 0.05), p.getY(i), p.getZ(i) * (1 + Math.cos(p.getX(i) * 6) * 0.05)); hielo.position.y = 1.1; hielo.renderOrder = 2;
  g.add(hielo, pon(cartel(T, 2.1, 0.5, "IT'S TIIIIME!", { fondo: null, tinta: '#ffe14d', luz: true }), 0, 2.45, 0)); return tic(g, (t) => { g.children[0].rotation.y = Math.sin(t * 1.5) * 0.18; hielo.material.opacity = 0.3 + Math.sin(t * 2) * 0.07; g.children.at(-1).scale.setScalar(1 + Math.max(0, Math.sin(t * 4)) * 0.07); });
}
export function edu(T) {
  const g = pieza(T, (b) => { b.caja('#d23a2e', [-0.5, 0, -0.1], [0.75, 1.65, 0.75]); b.caja('#a81f1f', [-0.5, 1.6, -0.1], [0.84, 0.14, 0.84]); b.caja('#ffffff', [-0.5, 1.72, -0.1], [0.8, 0.09, 0.8]); b.caja('#ffe9b0', [-0.5, 0.35, 0.265], [0.55, 1.05, 0.03], null, true); for (const y of [0.68, 1.02]) b.caja('#d23a2e', [-0.5, y, 0.285], [0.56, 0.035, 0.02]); b.caja('#d23a2e', [-0.5, 0.35, 0.285], [0.035, 1.05, 0.02]); b.en([0.35, 0, 0.2], {}, () => { persona(b, { ropa: '#3f8f5a', pelo: '#7a4a2a', brazos: 'arriba' }); b.toro('#ffffff', [0, 0.6, 0.02], [0.15, 0.045], [Math.PI / 2, 0, 0]); b.caja('#22181c', [0.27, 0.74, 0.07], [0.08, 0.2, 0.05], [0, 0, 0.3]); }); });
  g.add(pon(cartel(T, 0.66, 0.14, 'TELÉFONO', { fondo: null, tinta: '#ffffff' }), -0.5, 1.675, 0.33), pon(bocadillo(T, ['¡Hola, soy Edu!', '¡Feliz Navidad!'], 1.65), 0.9, 1.6, 0.2)); return tic(g, (t) => { g.children.at(-1).rotation.z = Math.sin(t * 5) * 0.03; });
}
export const munecoNieve = (b, x, y, z, s = 1, giro = 0) => b.en([x, y, z], { escala: s, giro }, () => { b.esf('#ffffff', [0, 0.26, 0], 0.33); b.esf('#ffffff', [0, 0.7, 0], 0.24); b.esf('#ffffff', [0, 1.03, 0], 0.18); b.cono('#ff8a1f', [0, 1.03, 0.16], [0.035, 0.22], [Math.PI / 2, 0, 0]); ojos(b, 1.09, 0.155, 0.065, 0.024); b.toro('#d23a2e', [0, 0.87, 0], [0.17, 0.045], [Math.PI / 2, 0, 0]); b.caja('#d23a2e', [0.12, 0.6, 0.2], [0.09, 0.26, 0.04], [0, 0, 0.15]); for (const l of [-1, 1]) b.cil('#6a4a33', [l * 0.2, 0.72, 0], [0.014, 0.02, 0.42], [0, 0, -l * 1.1]); b.cil('#22181c', [0, 1.17, 0], [0.2, 0.2, 0.025]); b.cil('#22181c', [0, 1.18, 0], [0.13, 0.13, 0.2]); });
export function esquiador(T) {
  const g = pieza(T, (b) => { for (const s of [-1, 1]) { b.caja('#ffd23f', [s * 0.1, 0, 0.05], [0.09, 0.03, 1.1]); b.cil('#8f95a8', [s * 0.32, 0, 0.1], [0.012, 0.012, 0.7], [-0.4, 0, 0]); } b.en([0, 0.03, 0], {}, () => { persona(b, { ropa: '#ff5a3c', pantalon: '#2f4a8a', pelo: '#ffd23f', brazos: 'frente' }); b.caja('#22181c', [0, 0.78, 0.17], [0.32, 0.1, 0.05]); b.esf('#ffd23f', [0, 1.05, 0], 0.07); }); }); return g;
}

/* ---------- 6. La plaza ---------- */
export function arbolLuces(T) {
  const g = pieza(T, (b) => { b.cil('#3a3450', [0, -0.1, 0], [0.05, 0.08, 0.4]); b.cono('#0f5a45', [0, 0.2, 0], [0.98, 3.3], null, false, 24); for (let i = 0; i < 118; i++) { const k = i / 118, a = i * 2.39996, r = 1.0 * (1 - k); b.esf(['#ffe14d', '#ff5f6e', '#6fe0ff', '#ffffff'][i % 4], [Math.cos(a) * r, 0.22 + k * 3.25, Math.sin(a) * r], 0.045, null, true); } });
  const e = pieza(T, (b) => { for (let i = 0; i < 5; i++) b.cono('#ffe14d', [0, 0, 0], [0.1, 0.34], [0, 0, (i * 6.283) / 5], true, 4); b.esf('#fff3b0', [0, 0, 0], 0.12, null, true); }); e.position.y = 3.65; g.add(e); return tic(g, (t) => { e.rotation.z = Math.sin(t) * 0.3; e.scale.setScalar(1 + Math.sin(t * 5) * 0.1); });
}
export function cunado(T) {
  const g = pieza(T, (b) => { b.en([0, 0, 0], { escala: 1.15 }, () => { persona(b, { ropa: '#3f6fb0', pantalon: '#7a5a42', pelo: '#3a2418', brazos: 'arriba', barba: true }); b.esf('#3f6fb0', [0, 0.36, 0.09], [0.19, 0.16, 0.16]); b.cil('#0f3d22', [0.32, 0.82, 0.05], [0.05, 0.05, 0.22]); b.cil('#0f3d22', [0.32, 1.02, 0.05], [0.02, 0.045, 0.12]); }); }); g.add(pon(bocadillo(T, ['Eso te lo saco yo', 'más barato'], 1.75), 0.8, 1.72, 0)); return tic(g, (t) => { g.children[0].rotation.z = Math.sin(t * 2.4) * 0.05; });
}
export function atragantado(T) {
  const g = pieza(T, (b) => { persona(b, { ropa: '#22202f', pelo: '#4a2a1a', piel: '#c9a3d6', brazos: 'frente' }); b.cono('#ffd23f', [0, 0.98, 0], [0.14, 0.3]); for (const s of [-1, 1]) b.esf('#a6cc38', [s * 0.13, 0.75, 0.13], [0.09, 0.08, 0.08]); b.esf('#a6cc38', [0, 0.72, 0.2], 0.05); b.cil('#f4ead8', [0.45, 0, 0.1], [0.03, 0.05, 0.5]); b.cil('#ffffff', [0.45, 0.48, 0.1], [0.2, 0.14, 0.06]); for (let i = 0; i < 9; i++) b.esf('#a6cc38', [0.45 + Math.cos(i * 2.4) * 0.1, 0.57 + (i % 2) * 0.05, 0.1 + Math.sin(i * 2.4) * 0.1], 0.05); }); g.add(pon(bocadillo(T, '¡Mmmf! ¡Van tres!', 1.5), 0.5, 1.45, 0)); return tic(g, (t) => { g.children[0].rotation.z = Math.sin(t * 13) * 0.03; });
}
// Público de la plaza: siluetas con gorro que saltan.
export function publico(T, n, ancho, fondo) {
  const c = ['#e8563f', '#3f8fd6', '#f2b32c', '#8a3fd6', '#48b06a', '#ff8fb8']; const gs = [0, 1, 2].map((k) => pieza(T, (b) => { for (let i = k; i < n; i += 3) { const x = (Math.abs(Math.sin(i * 12.9)) - 0.5) * ancho, z = (Math.abs(Math.sin(i * 7.7)) - 0.5) * fondo; b.en([x, 0, z], { escala: 0.62, giro: Math.sin(i) * 0.4 }, () => { persona(b, { ropa: c[i % 6], pelo: ['#4a2a1a', '#22181c', '#d8b26a'][i % 3], brazos: i % 2 ? 'arriba' : 'abajo', melena: i % 4 === 0, basto: true }); if (i % 3) b.cono(c[(i + 2) % 6], [0, 0.97, 0], [0.13, 0.3]); }); } })); const g = grupo(T, ...gs); return tic(g, (t) => gs.forEach((m, i) => { m.position.y = Math.max(0, Math.sin(t * 5 + i * 2.1)) * 0.09; }));
}
export function neon(T, texto, color, w = 2) {
  const g = pieza(T, (b) => { b.caja('#241f36', [0, -0.3, -0.06], [w + 0.15, 0.68, 0.06]); }); g.add(pon(cartel(T, w, 0.56, texto, { fondo: null, tinta: color, luz: true }), 0, 0.04, 0)); return g;
}
// Arco de cada puerta, con el nombre de la zona.
export function arco(T, texto, c1, c2) {
  const g = pieza(T, (b) => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.cil(i % 2 ? c2 : c1, [s * 1.12, -0.1 + i * 0.46, 0], [0.17, 0.18, 0.47]); for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; b.esf(i % 2 ? c1 : c2, [Math.cos(a) * 1.12, 2.2 + Math.sin(a) * 0.42, 0], [0.21, 0.2, 0.19]); } for (const s of [-1, 1]) b.esf('#f0b23e', [s * 1.12, 0, 0], [0.26, 0.1, 0.26]); });
  g.add(pon(cartel(T, 2.5, 0.52, texto, { fondo: '#fff6e1', tinta: '#b3122a', borde: '#f0b23e', brilla: 0.45 }), 0, 2.98, 0.12)); return g;
}
export function tren(T) {
  const g = pieza(T, (b) => { const w = '#fbfaf5'; b.esf(w, [0.95, 0.32, 0], [0.75, 0.27, 0.26]); b.caja(w, [-0.15, 0.06, 0], [2.0, 0.54, 0.5]); b.caja('#8a3fd6', [-0.15, 0.2, 0], [2.02, 0.07, 0.52]); b.esf('#33304a', [1.28, 0.42, 0], [0.3, 0.12, 0.2]); for (let i = 0; i < 5; i++) b.caja('#ffe9a6', [-0.95 + i * 0.36, 0.34, 0], [0.24, 0.14, 0.515], null, true); b.esf('#fff3b0', [1.6, 0.24, 0.12], 0.04, null, true); b.esf('#fff3b0', [1.6, 0.24, -0.12], 0.04, null, true); }); return g;
}
export const avion = (T) => pieza(T, (b) => { b.esf('#fff6e1', [0, 0, 0], [0.7, 0.17, 0.17]); b.caja('#d23a2e', [0, -0.02, 0], [0.24, 0.03, 1.5]); b.caja('#d23a2e', [-0.58, 0, 0], [0.16, 0.3, 0.03]); b.caja('#d23a2e', [-0.58, 0.02, 0], [0.14, 0.03, 0.5]); for (let i = 0; i < 5; i++) b.esf('#5ab4e0', [-0.25 + i * 0.13, 0.06, 0.145], 0.03); });
