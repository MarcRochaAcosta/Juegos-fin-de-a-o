// Lo más de casa: masías, castellers, el tió, la calçotada, Rodalies y Barcelona en Cap d'Any.
import { esfera, letra } from '../piezas.js';
import { escaneado } from './mapa-material.js';
import { pieza } from './mapa-molde.js';
import { barretina, bocadillo, cartel, humo, maceta, ojos, persona } from './mapa-figuras.js';

const grupo = (T, ...hijos) => { const g = new T.Group(); g.add(...hijos.filter(Boolean)); return g; };
const pon = (o, x, y, z, giro = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = giro; o.scale.setScalar(s); return o; };
const tic = (g, fn) => { g.userData.tick = fn; return g; };
const seis = Math.PI * 2;

/* ---------- Casas ---------- */
// Tejado de teja a dos aguas con su cumbrera y su alero.
function tejado(b, w, d, y, alto, vuelo = 0.1) {
  const L = Math.hypot(d / 2, alto) + vuelo, a = Math.atan2(alto, d / 2);
  for (const l of [-1, 1]) b.en([0, y + alto, 0], { giro: l > 0 ? 0 : Math.PI, rx: 0 }, () => b.en([0, 0, 0], { rx: a }, () => b.caja('#c0633e', [0, -0.035, L / 2], [w + vuelo * 2, 0.07, L])));
  b.con('teja', () => b.cil('#a9532f', [-(w / 2 + vuelo), y + alto + 0.02, 0], [0.05, 0.05, w + vuelo * 2], [0, 0, -Math.PI / 2], false, 10));
}
// Ventana con marco, contraventanas y luz dentro. Mira a +z.
function ventana(b, x, y, z, w, h, { marco = '#d8c3a0', hoja = '#4a6b4a', luz = '#ffd08a', abierta = true, reja = false } = {}) {
  b.losa(marco, [x, y - 0.03, z], [w + 0.07, h + 0.06, 0.03]); b.losa(luz, [x, y, z + 0.008], [w, h, 0.03], null, true); b.losa('#5a4030', [x, y, z + 0.02], [0.014, h, 0.03]); b.losa('#5a4030', [x, y + h * 0.55, z + 0.02], [w, 0.014, 0.03]);
  if (abierta) for (const l of [-1, 1]) b.con('madera', () => b.losa(hoja, [x + l * (w * 0.78), y - 0.01, z + 0.02], [w * 0.48, h + 0.02, 0.022]));
  b.losa(marco, [x, y - 0.055, z + 0.02], [w + 0.12, 0.035, 0.07]);
  if (reja) { for (let i = 0; i < 5; i++) b.losa('#2a2226', [x - w * 0.6 + i * w * 0.3, y - 0.02, z + 0.13], [0.01, 0.13, 0.01]); b.losa('#2a2226', [x, y + 0.1, z + 0.13], [w * 1.3, 0.013, 0.013]); b.losa('#b9ad98', [x, y - 0.05, z + 0.08], [w * 1.4, 0.03, 0.14]); }
}
// Portal de medio punto con sus dovelas.
function portal(b, x, z, r, alto, { hoja = '#6b3f24', piedra = '#d9c6a2', n = 9 } = {}) {
  b.con('madera', () => { b.losa(hoja, [x, 0, z], [r * 2, alto, 0.04]); b.cil(hoja, [x, alto, z - 0.02], [r, r, 0.04], [Math.PI / 2, 0, 0], false, 24); });
  b.con('sillar', () => { for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI; b.caja(piedra, [x + Math.cos(a) * r, alto + Math.sin(a) * r, z + 0.012], [(Math.PI * r) / n * 1.18, r * 0.62, 0.05], [0, 0, a - Math.PI / 2]); } for (const l of [-1, 1]) for (let i = 0; i < 3; i++) b.caja(piedra, [x + l * r * 1.24, (i * alto) / 3, z + 0.01], [r * 0.52, alto / 3 - 0.008, 0.05]); });
  b.esf('#c9a24a', [x + r * 0.35, alto * 0.75, z + 0.03], 0.018);
}
export const masia = (b, x, y, z, { giro = 0, s = 1, w = 1.7, h = 1.05, d = 1.2, hoja = '#3f6b52', muro = 'piedra', color = '#c9ad84', hiedra = true, era = false } = {}) => b.en([x, y, z], { giro, escala: s }, () => {
  // La fachada mira al camino y el tejado cae a los lados, como en las masías de verdad.
  b.con(muro, () => { b.caja(color, [0, -0.35, 0], [w, h + 0.35, d]); b.prisma(color, [0, h - 0.01, 0], [w - 0.03, w * 0.2, d - 0.03]); });
  b.con('sillar', () => { for (const l of [-1, 1]) for (let i = 0; i < 5; i++) b.caja('#d9c6a2', [l * (w / 2 - 0.05), -0.02 + i * h * 0.2, d / 2 - 0.05], [i % 2 ? 0.17 : 0.12, h * 0.185, 0.13]); });
  const L = Math.hypot(w / 2, w * 0.2) + 0.13, a = Math.atan2(w * 0.2, w / 2);
  for (const l of [-1, 1]) b.en([0, h + w * 0.2, 0], { giro: (l * Math.PI) / 2 }, () => b.en([0, 0, 0], { rx: a }, () => b.caja('#c0633e', [0, -0.04, L / 2], [d + 0.24, 0.075, L]))); b.con('teja', () => b.cil('#a9532f', [0, h + w * 0.2 + 0.015, -(d + 0.24) / 2], [0.05, 0.05, d + 0.24], [Math.PI / 2, 0, 0], false, 10));
  const f = d / 2; portal(b, 0, f + 0.01, 0.17, 0.36); ventana(b, 0, h * 0.72, f, 0.2, 0.25, { hoja, reja: true }); for (const l of [-1, 1]) { ventana(b, l * w * 0.32, h * 0.72, f, 0.15, 0.2, { hoja }); ventana(b, l * w * 0.32, h * 0.2, f, 0.15, 0.17, { hoja, abierta: false }); }
  b.con('teja', () => b.cil('#8a5a30', [0, h + w * 0.08, f + 0.005], [0.07, 0.07, 0.02], [Math.PI / 2, 0, 0])); b.con(muro, () => b.caja(color, [w * 0.27, h + 0.04, -d * 0.2], [0.2, 0.48, 0.2])); b.caja('#c0633e', [w * 0.27, h + 0.5, -d * 0.2], [0.27, 0.05, 0.27]);
  if (hiedra) for (let i = 0; i < 9; i++) b.hojas('arbol', [-w * 0.42 + (i % 3) * 0.12 - 0.02, 0.08 + i * 0.095, f + 0.05 + (i % 2) * 0.02], [0.3, 0.3], [0, 0.1 * (i % 3), i * 1.3], { color: '#b8d08a', mira: [0, 0.4, 1] });
  maceta(b, w * 0.18, 0, f + 0.13); if (era) maceta(b, -w * 0.17, 0, f + 0.13);
});
// Casita de pescadores, blanca y azul.
export const casaCosta = (b, x, y, z, { giro = 0, s = 1, w = 0.95, h = 1.2, d = 0.9, hoja = '#2f6fb0', color = '#f4f0e6' } = {}) => b.en([x, y, z], { giro, escala: s }, () => {
  b.con('yeso', () => b.caja(color, [0, -0.3, 0], [w, h + 0.3, d])); b.con('yeso', () => b.en([0, 0, 0], { giro: Math.PI / 2 }, () => b.prisma(color, [0, h - 0.01, 0], [d - 0.02, d * 0.22, w - 0.03]))); tejado(b, w, d, h, d * 0.22, 0.07);
  const f = d / 2; portal(b, -w * 0.2, f + 0.005, 0.12, 0.3, { hoja, piedra: '#e9e2d2', n: 7 }); ventana(b, w * 0.24, 0.18, f, 0.17, 0.2, { hoja, marco: '#e9e2d2' }); ventana(b, -w * 0.2, h * 0.62, f, 0.15, 0.24, { hoja, marco: '#e9e2d2', reja: true }); ventana(b, w * 0.24, h * 0.62, f, 0.15, 0.24, { hoja, marco: '#e9e2d2' }); maceta(b, w * 0.02, 0, f + 0.1);
});
// Románico del Pirineo: campanario de ventanas dobles y ábside redondo.
export const romanica = (b, x, y, z, s = 1, giro = 0) => b.en([x, y, z], { escala: s, giro }, () => {
  b.con('piedra', () => { b.caja('#bfa581', [0.85, -0.35, -0.1], [1.7, 1.25, 1.0]); b.en([0.85, 0.9, -0.1], { giro: Math.PI / 2 }, () => b.prisma('#bfa581', [0, -0.02, 0], [0.98, 0.32, 1.68])); b.cil('#bfa581', [1.75, -0.35, -0.1], [0.4, 0.42, 1.0]); b.caja('#bfa581', [-0.4, -0.35, 0], [0.84, 3.15, 0.84]); });
  b.en([0.85, 0, -0.1], {}, () => tejado(b, 1.7, 1.0, 0.9, 0.32, 0.08)); b.con('teja', () => b.cono('#c0633e', [1.75, 0.64, -0.1], [0.47, 0.28]));
  // Cada piso con su cornisa y su ventana de dos ojos
  for (let p = 0; p < 4; p++) { const h = 0.75 + p * 0.52; b.con('sillar', () => b.caja('#d9c6a2', [-0.4, h - 0.1, 0], [0.9, 0.05, 0.9])); for (const [gx, gz, g] of [[0, 1, 0], [-1, 0, -Math.PI / 2]]) b.en([-0.4 + gx * 0.425, h, gz * 0.425], { giro: g }, () => { for (const l of [-1, 1]) { b.losa('#2b1f22', [l * 0.1, 0.02, 0], [0.13, 0.2, 0.02]); b.cil('#2b1f22', [l * 0.1, 0.22, -0.01], [0.065, 0.065, 0.02], [Math.PI / 2, 0, 0], false, 16); } b.con('marmol', () => b.cil('#e6dcc6', [0, 0, 0.012], [0.02, 0.024, 0.24])); for (let i = 0; i < 7; i++) b.con('sillar', () => b.losa('#d9c6a2', [-0.33 + i * 0.11, 0.335, 0], [0.055, 0.05, 0.03])); }); }
  b.con('sillar', () => b.caja('#d9c6a2', [-0.4, 2.77, 0], [0.94, 0.07, 0.94])); b.con('teja', () => b.cono('#c0633e', [-0.4, 2.83, 0], [0.68, 0.62], [0, Math.PI / 4, 0], false, 4)); b.cil('#3a3034', [-0.4, 3.4, 0], [0.012, 0.012, 0.34]); b.losa('#3a3034', [-0.4, 3.6, 0], [0.16, 0.025, 0.02]);
  b.con('madera', () => b.torno('#b98a2e', [-0.3, 2.35, 0.47], [[0, 0.16], [0.04, 0.15], [0.055, 0.05], [0.085, 0], [0, 0]], { n: 14 })); portal(b, 0.55, 0.41, 0.17, 0.34); for (const i of [1.05, 1.42]) { b.losa('#ffc67a', [i, 0.4, 0.405], [0.07, 0.24, 0.02], null, true); b.cil('#ffc67a', [i, 0.64, 0.395], [0.035, 0.035, 0.02], [Math.PI / 2, 0, 0], true, 12); }
});
// Montserrat: agujas redondeadas, el monasterio a sus pies y el cremallera.
export const montserrat = (b, x, y, z, s = 1) => b.en([x, y, z], { escala: s }, () => {
  b.con('acantilado', () => { for (let i = 0; i < 17; i++) { const k = i / 16, px = (k - 0.5) * 4.6, h = 2.1 + Math.sin(k * Math.PI) * 1.7 + Math.sin(i * 5.3) * 0.5, r = 0.36 + Math.abs(Math.sin(i * 3.1)) * 0.16, pz = Math.sin(i * 2.7) * 0.34; b.torno(['#d3bb9a', '#c7ad8c', '#dcc8aa'][i % 3], [px, -0.6, pz], [[r * 1.7, 0], [r * 1.35, h * 0.35], [r * 1.12, h * 0.62], [r * 0.95, h * 0.82], [r * 0.62, h * 0.96], [0, h * 1.02]], { n: 16 }); } });
  b.con('sillar', () => { b.caja('#e0cfae', [-0.4, 0.2, 0.75], [1.5, 0.62, 0.4]); b.caja('#e0cfae', [0.55, 0.2, 0.78], [0.5, 0.95, 0.4]); }); b.con('teja', () => b.caja('#b98a68', [-0.4, 0.82, 0.75], [1.56, 0.05, 0.46])); for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) b.losa(i % 3 ? '#ffcf8a' : '#4a3a34', [-1.03 + i * 0.14, 0.33 + j * 0.23, 0.945], [0.05, 0.11, 0.02], null, i % 3 > 0); for (let i = 0; i < 3; i++) b.losa('#ffcf8a', [0.4 + i * 0.15, 0.75, 0.975], [0.06, 0.18, 0.02], null, true);
});

/* ---------- Gente ---------- */
export function castellers(T) {
  // Un 3 de 5 con su pinya, el enxaneta y la mano arriba.
  const cam = '#7a1f3a', bl = '#efe9dc'; const uno = (b, x, y, z, giro, op = {}, s = 0.82) => b.en([x, y, z], { giro, escala: s }, () => { persona(b, { ropa: cam, pantalon: bl, pelo: ['#3a2418', '#1f1718', '#7a4a2a', '#c79a5a'][Math.abs(Math.round(x * 31 + z * 17)) % 4], tejido: 'tela', brazos: 'frente', basto: true, ...op }); b.con('tela', () => b.torno('#17131a', [0, 0.235, 0], [[0.15, 0], [0.172, 0.02], [0.172, 0.1], [0.15, 0.12]], { n: 10, aplasta: 0.8 })); });
  const pinya = pieza(T, (b) => { for (let i = 0; i < 15; i++) { const a = (i / 15) * seis; uno(b, Math.sin(a) * 0.95, 0, Math.cos(a) * 0.95, a + Math.PI, { brazos: 'arriba', melena: i % 4 === 1 }); } for (let i = 0; i < 8; i++) { const a = (i / 8) * seis + 0.3; uno(b, Math.sin(a) * 0.55, 0.05, Math.cos(a) * 0.55, a + Math.PI, { brazos: 'arriba' }); } });
  const torre = pieza(T, (b) => { for (let p = 0; p < 3; p++) for (let i = 0; i < 3; i++) { const a = (i / 3) * seis + p * 0.25; uno(b, Math.sin(a) * 0.19, 0.42 + p * 0.56, Math.cos(a) * 0.19, a + Math.PI, { melena: p === 2 }, 0.76 - p * 0.04); } for (const l of [-1, 1]) uno(b, l * 0.12, 2.08, 0, -l * 1.57, {}, 0.6); uno(b, 0, 2.5, 0, 0, { brazos: 'arriba', melena: true }, 0.5); b.con('tela', () => b.esf('#e8e2d4', [0, 2.93, 0], [0.095, 0.08, 0.095])); });
  const g = grupo(T, pinya, torre); return tic(g, (t) => { torre.rotation.z = Math.sin(t * 1.9) * 0.014 + Math.sin(t * 9) * 0.004; torre.rotation.x = Math.sin(t * 1.4) * 0.01; pinya.position.y = Math.sin(t * 2.6) * 0.006; });
}
export function sardana(T) {
  const c = ['#b3122a', '#e8dcc4', '#2f5f8f', '#d9a42e', '#4f7a4a', '#e8dcc4', '#8a3a5a', '#3a3440']; const N = 7;
  const g = pieza(T, (b) => { for (let i = 0; i < N; i++) { const a = (i / N) * seis; b.en([Math.sin(a) * 0.95, 0, Math.cos(a) * 0.95], { giro: a + Math.PI, escala: 0.92 }, () => { persona(b, { ropa: c[i], pelo: ['#4a2a1a', '#e2ddd8', '#1f1718', '#b5532a'][i % 4], melena: i % 2 === 0, falda: i % 2 === 0, brazos: 'lados', barretina: i === 1 || i === 5, tejido: 'tela', pantalon: '#2a2430' }); for (const s of [-1, 1]) b.con('tela', () => b.esf('#e9e0cc', [s * 0.092, 0.06, 0.02], [0.067, 0.03, 0.09])); }); } });
  const f = grupo(T, g); return tic(f, (t) => { g.rotation.y = Math.sin(t * 0.55) * 1.1; g.position.y = Math.abs(Math.sin(t * 4.4)) * 0.05; });
}
export function tio(T) {
  // El tió: tronco con cara, barretina, dos patas y su mantita.
  const palo = pieza(T, (b) => {
    b.con('corteza', () => { b.torno('#8a6547', [0, 0.52, 0.95], [[0.36, 0], [0.38, 0.3], [0.36, 0.8], [0.38, 1.3], [0.35, 1.75]], { rot: [-Math.PI / 2, 0, 0] }); b.tubo('#7a563c', [[0.17, 0.3, 0.6], [0.24, 0, 0.72]], 0.06, 0.045); b.tubo('#7a563c', [[-0.17, 0.3, 0.6], [-0.24, 0, 0.72]], 0.06, 0.045); b.tubo('#7a563c', [[0.2, 0.75, 0.0], [0.42, 0.95, 0.05]], 0.06, 0.05); });
    b.con('madera', () => { b.cil('#e0b57c', [0, 0.52, 0.93], [0.345, 0.345, 0.035], [Math.PI / 2, 0, 0], false, 30); for (const r of [0.12, 0.2, 0.28]) b.toro('#b98450', [0, 0.52, 0.966], [r, 0.006]); b.cil('#e0b57c', [0.42, 0.95, 0.05], [0.05, 0.05, 0.02], [0, 0, -0.8]); });
    for (const s of [-1, 1]) { b.esf('#fffaf0', [s * 0.12, 0.6, 0.965], [0.062, 0.075, 0.035]); b.esf('#1a0d12', [s * 0.112, 0.595, 0.99], [0.034, 0.042, 0.022]); b.esf('#ffffff', [s * 0.1, 0.615, 1.01], 0.011); b.esf('#d9675a', [s * 0.21, 0.47, 0.965], [0.05, 0.04, 0.02]); b.con('pelo', () => b.esf('#4a2f20', [s * 0.12, 0.7, 0.97], [0.06, 0.013, 0.02], [0, 0, -s * 0.2])); }
    b.esf('#c9544a', [0, 0.5, 0.99], [0.05, 0.045, 0.05]); b.tubo('#5a1f1a', [[-0.13, 0.41, 0.97], [-0.06, 0.355, 0.985], [0.06, 0.355, 0.985], [0.13, 0.41, 0.97]], 0.014, 0.014); b.en([0, 0.82, 0.72], { escala: 1.55, rx: 0.12 }, () => barretina(b, 0, 0, 0));
    // Manta de cuadros
    b.con('tela', () => { b.torno('#a8182a', [0, 0.5, 0.02], [[0.42, 0], [0.44, 0.04], [0.43, 0.35], [0.45, 0.7], [0.4, 0.85], [0.2, 0.88], [0, 0.88]], { rot: [-Math.PI / 2, 0, 0], aplasta: 1 }); for (const z of [-0.12, -0.36, -0.62]) b.toro('#f1e6cc', [0, 0.5, z], [0.437, 0.016]); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 1.1 - 0.15; b.losa('#1d2a3a', [Math.cos(a) * 0.442, 0.5 + Math.sin(a) * 0.442, -0.34], [0.03, 0.02, 0.72], [0, 0, a - Math.PI / 2]); } });
  });
  const nino = pieza(T, (b) => { persona(b, { ropa: '#2f6f9f', pelo: '#7a4a2a', brazos: 'arriba' }); b.con('madera', () => b.tubo('#9b6a3e', [[0.27, 0.85, 0.06], [0.3, 1.0, 0.3], [0.26, 1.02, 0.55]], 0.024, 0.02)); }); pon(nino, -0.9, 0, 0.35, 1.45, 0.92);
  const uvas = pieza(T, (b) => { for (let i = 0; i < 9; i++) b.esf('#9cc23a', [Math.sin(i * 2.4) * 0.16, 0.06 + (i % 3) * 0.05, Math.cos(i * 2.4) * 0.12], 0.055); b.caja('#c41127', [0.3, 0, 0.05], [0.2, 0.17, 0.2], [0, 0.4, 0]); b.losa('#f0c04a', [0.3, 0.0, 0.05], [0.04, 0.178, 0.206], [0, 0.4, 0]); }); uvas.position.set(0, 0, -1.15);
  const g = grupo(T, palo, nino, uvas, pon(bocadillo(T, ['¡Caga, tió!'], 1.5), -0.75, 1.62, 0.35));
  return tic(g, (t) => { const k = Math.max(0, Math.sin(t * 4.6)); nino.rotation.x = k * 0.5; const e = Math.max(0, Math.sin(t * 4.6 - 0.9)) ** 4; palo.scale.set(1 + e * 0.05, 1 - e * 0.07, 1); uvas.scale.setScalar(0.8 + e * 0.35); });
}
export function caganer(T) {
  const g = pieza(T, (b) => {
    // En cuclillas, muy tranquilo, detrás de unas piedras
    for (const s of [-1, 1]) { b.con('tela', () => b.tubo('#1f2c4a', [[s * 0.13, 0.3, -0.06], [s * 0.2, 0.34, 0.2], [s * 0.17, 0.06, 0.13]], 0.095, 0.07)); b.esf('#6b4a2e', [s * 0.18, 0.035, 0.19], [0.065, 0.04, 0.115]); b.esf('#e8b08a', [s * 0.085, 0.27, -0.13], [0.115, 0.11, 0.115]); }
    b.con('tela', () => { b.torno('#f4efe4', [0, 0, 0], [[0, 0.3], [0.15, 0.3], [0.17, 0.4], [0.17, 0.55], [0.15, 0.64], [0.08, 0.69], [0, 0.7]], { aplasta: 0.84 }); b.torno('#b3141f', [0, 0, 0], [[0.15, 0.31], [0.175, 0.33], [0.175, 0.4], [0.16, 0.42]], { aplasta: 0.86 }); for (const s of [-1, 1]) b.tubo('#f4efe4', [[s * 0.14, 0.61, 0], [s * 0.25, 0.46, 0.13], [s * 0.18, 0.39, 0.25]], 0.062, 0.046); }); for (const s of [-1, 1]) b.esf('#e8b08a', [s * 0.17, 0.39, 0.28], 0.05);
    b.en([0, 0.08, 0.02], {}, () => { b.esf('#e8b08a', [0, 0.79, 0], [0.165, 0.18, 0.168]); b.esf('#e8b08a', [0, 0.76, 0.175], [0.03, 0.034, 0.032]); b.con('pelo', () => b.esf('#3a2418', [0, 0.82, -0.04], [0.175, 0.13, 0.16])); for (const s of [-1, 1]) { b.esf('#d9675a', [s * 0.09, 0.725, 0.135], [0.036, 0.026, 0.014]); b.esf('#1a0d12', [s * 0.064, 0.8, 0.155], [0.024, 0.008, 0.01], [0, 0, s * 0.2]); } b.esf('#7a2a28', [0, 0.69, 0.15], [0.03, 0.012, 0.012]); barretina(b, 0, 0.89, -0.01); b.con('madera', () => { b.tubo('#5a3a22', [[0.04, 0.695, 0.16], [0.09, 0.67, 0.27]], 0.011, 0.011); b.cil('#5a3a22', [0.095, 0.66, 0.29], [0.03, 0.025, 0.055]); }); });
    b.con('tierra', () => { for (const [r, h] of [[0.115, 0], [0.085, 0.05], [0.055, 0.095], [0.025, 0.135]]) b.toro('#6a4224', [0, h + 0.03, -0.24], [r * 0.7, 0.045], [Math.PI / 2, 0, 0]); b.cono('#6a4224', [0, 0.14, -0.24], [0.035, 0.08]); });
  });
  const h = humo(T, 3, '#e8f0c0', 0.5); h.position.set(0, 0.25, -0.24); g.add(h, pon(bocadillo(T, '¡Ocupado!', 1.15), 0.5, 1.45, 0.05)); return tic(g, (t) => { h.userData.tick(t); g.children[0].rotation.x = Math.sin(t * 2.1) * 0.018; });
}
export function calcotada(T) {
  const g = pieza(T, (b) => {
    const calcot = (x, y, z, giro, L = 0.55) => b.en([x, y, z], { giro, rz: 0 }, () => { b.tubo('#f3efe0', [[0, 0, 0], [0, 0.005, L * 0.4]], 0.03, 0.026, { n: 7 }); b.tubo('#6f9a3a', [[0, 0.005, L * 0.4], [0.01, 0.03, L * 0.75], [-0.02, 0.0, L]], 0.026, 0.012, { n: 7 }); });
    // Fuego con parrilla
    b.con('madera', () => { for (let i = 0; i < 6; i++) b.cil('#5a3a26', [Math.sin(i) * 0.12, 0.06, Math.cos(i) * 0.12], [0.03, 0.035, 0.42], [1.45, i * 1.05, 0]); }); for (let i = 0; i < 9; i++) b.cono(i % 2 ? '#ff8a1f' : '#ffd23f', [Math.sin(i * 2.4) * 0.2, 0.08, Math.cos(i * 2.4) * 0.2], [0.055, 0.22 + (i % 3) * 0.07], null, true, 7);
    for (let i = 0; i < 9; i++) b.losa('#3a3034', [-0.4 + i * 0.1, 0.44, 0], [0.012, 0.012, 0.8]); for (const l of [-1, 1]) { b.losa('#3a3034', [0, 0.44, l * 0.4], [0.84, 0.018, 0.018]); for (const m of [-1, 1]) b.losa('#3a3034', [l * 0.4, 0, m * 0.4], [0.02, 0.45, 0.02]); } for (let i = 0; i < 11; i++) calcot(-0.35 + i * 0.07, 0.475, -0.28 + (i % 3) * 0.03, 0.06 * ((i % 3) - 1));
    // Quien se lo come mirando al cielo, con babero
    b.en([0.95, 0, -0.05], { giro: -0.35 }, () => { persona(b, { ropa: '#3f6f9f', pelo: '#2a1a16', brazos: 'arriba', barba: true }); b.con('tela', () => b.caja('#f6f1e6', [0, 0.3, 0.135], [0.25, 0.27, 0.015], [-0.08, 0, 0])); b.esf('#c4502a', [0.04, 0.42, 0.155], [0.03, 0.035, 0.01]); b.esf('#c4502a', [-0.05, 0.36, 0.155], [0.018, 0.025, 0.01]); b.en([0.27, 0.93, 0.08], { rx: 1.9, giro: Math.PI + 0.9 }, () => calcot(0, 0, 0, 0, 0.5)); });
    b.con('teja', () => b.torno('#a5532f', [-0.72, 0, 0.35], [[0, 0], [0.14, 0], [0.21, 0.08], [0.2, 0.09], [0.13, 0.03], [0, 0.03]])); b.esf('#c4502a', [-0.72, 0.055, 0.35], [0.165, 0.03, 0.165]);
  });
  const h = humo(T, 4, '#ffffff', 1.1); h.position.set(0, 0.6, 0); g.add(h, pon(bocadillo(T, ['¡Más romesco!'], 1.55), 0.72, 1.62, 0)); return tic(g, (t) => h.userData.tick(t));
}
export function nassos(T) {
  const g = pieza(T, (b) => {
    persona(b, { ropa: '#2a2f45', pantalon: '#2a2f45', pelo: '#e6e2dc', brazos: 'cadera', tejido: 'terciopelo' }); b.con('tela', () => { b.caja('#f4efe4', [0, 0.36, 0.115], [0.1, 0.2, 0.03]); b.caja('#b3141f', [0, 0.545, 0.115], [0.12, 0.05, 0.04]); });
    b.con('terciopelo', () => { b.cil('#1d1a26', [0, 0.955, 0], [0.26, 0.26, 0.022]); b.torno('#1d1a26', [0, 0.96, 0], [[0.165, 0], [0.155, 0.12], [0.17, 0.27], [0, 0.275]]); b.toro('#b3141f', [0, 0.99, 0], [0.163, 0.016], [Math.PI / 2, 0, 0]); });
    // Narices por todas partes
    for (let i = 0; i < 24; i++) { const u = 0.62 - (i / 24) * 1.35, a = (i * 2.39996) % 3.2 - 1.6, q = Math.sqrt(1 - Math.min(0.98, u * u)); const x = Math.sin(a) * q, z = Math.cos(a) * q; if (z < 0.1 || (Math.abs(x) < 0.52 && u > -0.05 && u < 0.24)) continue; b.en([x * 0.165, 0.79 + u * 0.18, z * 0.168], { giro: Math.atan2(x, z) }, () => { b.esf('#dc9a78', [0, 0.012, 0.01], [0.02, 0.034, 0.018]); b.esf('#d98a70', [0, -0.012, 0.024], [0.027, 0.021, 0.024]); for (const s of [-1, 1]) b.esf('#c97a60', [s * 0.02, -0.016, 0.012], 0.013); }); }
    b.con('madera', () => b.tubo('#3a2418', [[0.34, 0, 0.12], [0.33, 0.45, 0.1], [0.3, 0.6, 0.1], [0.24, 0.58, 0.1]], 0.016, 0.016));
  });
  g.add(pon(bocadillo(T, ['¿Hueles eso?', 'Es Año Nuevo'], 1.65), 0.78, 1.72, 0)); return tic(g, (t) => { g.children[0].rotation.z = Math.sin(t * 1.7) * 0.03; g.children[0].rotation.y = Math.sin(t * 0.8) * 0.3; });
}
export function diable(T) {
  const g = pieza(T, (b) => {
    persona(b, { ropa: '#8f1420', pantalon: '#1d1518', pelo: '#1d1518', piel: '#b8402e', brazos: 'arriba', barba: true, tejido: 'tela' });
    b.con('tela', () => { b.torno('#1d1518', [0, 0, 0], [[0.17, 0.5], [0.21, 0.4], [0.3, 0.08]], { aplasta: 0.8, n: 14 }); for (let i = 0; i < 6; i++) b.cono('#e0a020', [Math.sin(i * 1.05) * 0.24, 0.12, Math.cos(i * 1.05) * 0.2], [0.045, 0.2]); }); for (const s of [-1, 1]) b.tubo('#e9dcc0', [[s * 0.1, 0.93, 0.05], [s * 0.19, 1.03, 0.06], [s * 0.17, 1.17, 0.05]], 0.035, 0.008);
    b.con('madera', () => b.tubo('#4a2f20', [[0.27, 0.35, 0.09], [0.27, 1.5, 0.05]], 0.02, 0.02)); for (const x of [-0.17, 0, 0.17]) b.cil('#a83020', [0.27 + x, 1.5, 0.05], [0.03, 0.03, 0.2]); b.cil('#4a2f20', [0.08, 1.5, 0.05], [0.018, 0.018, 0.38], [0, 0, -Math.PI / 2]);
  });
  const N = 90, geo = new T.BufferGeometry(), p = new Float32Array(N * 3); geo.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.Points(geo, new T.PointsMaterial({ color: '#ffc04a', size: 0.09, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); m.frustumCulled = false; g.add(m);
  return tic(g, (t) => { g.children[0].rotation.y = Math.sin(t * 2.2) * 0.4; g.children[0].position.y = Math.abs(Math.sin(t * 5)) * 0.07; for (let i = 0; i < N; i++) { const k = (t * (0.9 + (i % 7) * 0.12) + i * 0.137) % 1, a = i * 2.39996 + t * 3.2, r = k * (0.55 + (i % 5) * 0.14); p[i * 3] = 0.27 + ((i % 3) - 1) * 0.17 + Math.cos(a) * r; p[i * 3 + 1] = 1.72 + Math.sin(a) * r * 0.6 - k * k * 1.2; p[i * 3 + 2] = 0.05 + Math.sin(a * 1.7) * r * 0.7; } geo.attributes.position.needsUpdate = true; m.material.opacity = 0.75 + Math.sin(t * 23) * 0.25; });
}

/* ---------- Por el camino ---------- */
export function valla(T) {
  // Silueta del burro catalán, con gorro de Papá Noel.
  const map = letra(T, 512, 420, (x) => {
    const n = '#17121a'; x.fillStyle = n; x.strokeStyle = n; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(92, 190); x.bezierCurveTo(150, 160, 250, 176, 318, 172); x.bezierCurveTo(346, 150, 362, 118, 380, 100); x.bezierCurveTo(392, 88, 410, 92, 420, 104); x.lineTo(472, 158); x.bezierCurveTo(486, 176, 470, 196, 450, 190); x.bezierCurveTo(430, 184, 414, 176, 402, 176); x.bezierCurveTo(392, 210, 374, 246, 356, 268); x.lineTo(358, 392); x.lineTo(334, 392); x.lineTo(326, 292); x.lineTo(312, 392); x.lineTo(288, 392); x.lineTo(290, 280); x.bezierCurveTo(250, 296, 200, 292, 170, 276); x.lineTo(160, 392); x.lineTo(136, 392); x.lineTo(132, 300); x.lineTo(110, 392); x.lineTo(86, 392); x.lineTo(98, 286); x.bezierCurveTo(76, 250, 74, 214, 92, 190); x.fill();
    for (const [a, c] of [[388, 340], [404, 392]]) { x.beginPath(); x.moveTo(a, 104); x.quadraticCurveTo(c - 6, 60, c, 16); x.quadraticCurveTo(a + 26, 50, a + 16, 104); x.fill(); }
    x.lineWidth = 9; x.beginPath(); x.moveTo(94, 196); x.bezierCurveTo(58, 214, 60, 262, 58, 292); x.stroke(); x.beginPath(); x.ellipse(57, 306, 9, 20, 0, 0, 7); x.fill();
    x.fillStyle = '#c4182a'; x.beginPath(); x.moveTo(380, 100); x.quadraticCurveTo(430, 24, 486, 66); x.quadraticCurveTo(452, 62, 428, 108); x.fill(); x.fillStyle = '#f4f0e6'; x.beginPath(); x.arc(488, 72, 14, 0, 7); x.fill(); x.strokeStyle = '#f4f0e6'; x.lineWidth = 17; x.beginPath(); x.moveTo(380, 104); x.lineTo(430, 114); x.stroke();
  });
  const m = new T.Mesh(new T.PlaneGeometry(2.3, 1.89), new T.MeshStandardMaterial({ map, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.6 })); m.position.y = 1.2; m.castShadow = true;
  return grupo(T, m, pieza(T, (b) => { for (const x of [-0.6, 0.45]) { b.cil('#4a4358', [x, -0.2, -0.1], [0.03, 0.03, 1.4]); b.cil('#4a4358', [x, -0.1, -0.7], [0.025, 0.025, 1.35], [0.5, 0, 0]); } }));
}
export function peatge(T) {
  const g = pieza(T, (b) => {
    b.con('yeso', () => b.caja('#e9e4d8', [-0.45, 0, 0], [0.62, 1.05, 0.7])); b.losa('#ffd89a', [-0.45, 0.48, 0.335], [0.44, 0.34, 0.04], null, true); b.losa('#ffd89a', [-0.12, 0.48, 0], [0.04, 0.34, 0.5], null, true); b.caja('#2f5f9f', [0.1, 1.05, 0], [2.1, 0.17, 1.0]); for (const x of [0.95, -0.95]) b.cil('#8d9098', [x, 0, 0], [0.04, 0.045, 1.05]);
    b.en([-0.45, 0.1, 0.1], { escala: 0.88 }, () => persona(b, { ropa: '#e0a020', pelo: '#3a2418', brazos: 'frente', basto: true })); b.caja('#c9a020', [-0.02, 0, 0.32], [0.16, 0.5, 0.16]);
  });
  const barra = pieza(T, (b) => { b.con('yeso', () => { for (let i = 0; i < 7; i++) b.losa(i % 2 ? '#f4f0e6' : '#c4182a', [0.1 + i * 0.16, -0.03, 0], [0.16, 0.06, 0.05]); }); }); barra.position.set(-0.02, 0.46, 0.32); g.add(barra);
  g.add(pon(cartel(T, 1.9, 0.44, ['PEATGE · AP-7'], { fondo: '#1f4f9f', tinta: '#ffffff', borde: '#ffffff' }), 0.1, 1.46, 0.3), pon(cartel(T, 1.0, 0.3, 'Solo efectivo', { fondo: '#ffd23f', tinta: '#2a0a10' }), 0.52, 0.9, 0.52)); return tic(g, (t) => { barra.rotation.z = Math.max(0, Math.sin(t * 0.9)) ** 3 * 1.3; });
}
export function error404(T) {
  const g = pieza(T, (b) => { b.con('liso', () => { b.caja('#b9b2a4', [0, 0.62, -0.1], [1.9, 1.5, 0.5]); b.caja('#a8a193', [0, 0.72, 0.13], [1.7, 1.3, 0.08]); b.caja('#b9b2a4', [0, 0, -0.1], [0.7, 0.62, 0.42]); b.caja('#b9b2a4', [0, 0, 0.1], [1.3, 0.1, 0.8]); b.caja('#c9c2b4', [0, 0.02, 0.75], [1.5, 0.09, 0.45], [0.06, 0, 0]); for (let f = 0; f < 4; f++) for (let i = 0; i < 13; i++) b.losa(i === 12 ? '#c4182a' : '#efe9dc', [-0.63 + i * 0.105, 0.1, 0.6 + f * 0.1], [0.085, 0.035, 0.08]); }); });
  const pant = (n) => cartel(T, 1.56, 1.16, '', { fondo: '#1330b8', luz: true, px: 200, pinta: (x, W, H) => { x.fillStyle = '#1330b8'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `800 ${H * 0.36}px "Bricolage Grotesque",sans-serif`; x.fillText(n ? '4O4' : '404', W / 2 + n * 6, H * 0.3); x.font = `800 ${H * 0.105}px "Bricolage Grotesque",sans-serif`; x.fillText('Casilla no encontrada', W / 2, H * 0.58); x.fillText(n ? 'Vuelve a la puerta _' : 'Vuelve a la puerta', W / 2, H * 0.74); if (n) for (let i = 0; i < 9; i++) { x.fillStyle = ['#ff3b6a', '#3bffd0', '#ffe14d'][i % 3]; x.fillRect(((i * 97) % 100) / 100 * W, ((i * 53) % 100) / 100 * H, W * 0.3, 5); } } });
  const a = pon(pant(0), 0, 1.37, 0.18), c = pon(pant(1), 0, 1.37, 0.182); g.add(a, c); return tic(g, (t) => { c.visible = Math.sin(t * 7) > 0.55 || t % 2.3 < 0.12; });
}
export function rodalies(T) {
  // El panel de la estación, la gente que espera y el retraso que no para de crecer.
  const g = pieza(T, (b) => {
    b.con('sillar', () => b.caja('#c9c0b0', [0, -0.15, 0.15], [2.3, 0.3, 1.1])); b.con('yeso', () => b.losa('#e8c53a', [0, 0.15, 0.62], [2.3, 0.006, 0.08])); for (const x of [-0.95, 0.95]) b.cil('#e8721f', [x, 0.1, -0.2], [0.04, 0.05, 1.75]); b.caja('#e8721f', [0, 1.75, -0.05], [2.4, 0.08, 0.95]); b.caja('#17141c', [0, 1.02, -0.18], [1.75, 0.68, 0.1]);
    b.con('madera', () => { b.caja('#8a5a34', [-0.35, 0.34, 0.1], [0.95, 0.05, 0.28]); for (const x of [-0.72, 0.02]) b.caja('#4a4248', [x, 0.14, 0.1], [0.05, 0.2, 0.24]); });
    b.en([0.62, 0.15, 0.22], { escala: 0.86, giro: -0.2 }, () => persona(b, { ropa: '#5a6b8a', pelo: '#4a2a1a', melena: true, brazos: 'cadera', triste: true })); b.en([-0.55, 0.15, 0.32], { escala: 0.86, giro: 0.15 }, () => persona(b, { ropa: '#8a5a3a', pelo: '#d8d4ce', brazos: 'abajo', triste: true, barba: true }));
    // Telarañas: llevan un rato
    b.caja('#7a3a2a', [0.95, 0.15, 0.4], [0.3, 0.24, 0.16]); b.tubo('#4a2418', [[0.87, 0.39, 0.4], [0.95, 0.46, 0.4], [1.03, 0.39, 0.4]], 0.012, 0.012);
  });
  const pant = [47, 62, 95].map((m) => { const c = pon(cartel(T, 1.66, 0.6, [['R1 · Barcelona', 0.9, '#ffb03a'], [`Retraso: ${m} min`, 1.1, '#ff5a3a']], { fondo: '#100c14', luz: true, fuente: '"Bricolage Grotesque",sans-serif', peso: '800' }), 0, 1.36, -0.12); g.add(c); return c; });
  g.add(pon(cartel(T, 1.6, 0.3, 'Rodalies', { fondo: '#e8721f', tinta: '#ffffff' }), 0, 1.98, 0.35)); return tic(g, (t) => pant.forEach((p, i) => { p.visible = Math.floor(t / 1.7) % 3 === i; }));
}
export function metro(T) {
  const g = pieza(T, (b) => { b.con('sillar', () => { b.caja('#b9ae9c', [0, -0.15, 0], [1.2, 0.3, 1.35]); }); b.caja('#1d1820', [0, 0.13, 0.1], [0.85, 0.05, 1.05]); for (const s of [-1, 1]) { b.con('sillar', () => b.caja('#cfc5b2', [s * 0.52, 0.15, 0], [0.09, 0.42, 1.28])); for (let i = 0; i < 7; i++) b.losa('#3a3a44', [s * 0.52, 0.57, -0.52 + i * 0.17], [0.02, 0.14, 0.02]); b.losa('#3a3a44', [s * 0.52, 0.7, 0], [0.03, 0.03, 1.2]); b.cil('#3a3a44', [s * 0.52, 0.1, 0.6], [0.035, 0.04, 1.55]); } b.con('sillar', () => { b.caja('#cfc5b2', [0, 0.15, -0.6], [1.06, 0.42, 0.09]); for (let i = 0; i < 4; i++) b.caja('#a79c8a', [0, 0.06 + (3 - i) * 0.035, 0.52 - i * 0.24], [0.84, 0.045, 0.22]); }); b.caja('#c4182a', [0, 1.58, 0.6], [1.25, 0.26, 0.08]); });
  g.add(pon(cartel(T, 0.95, 0.95, '', { fondo: null, px: 230, brilla: 0.7, pinta: (x, W, H) => { x.translate(W / 2, H / 2); x.fillStyle = '#c4182a'; x.beginPath(); x.moveTo(0, -H * 0.48); x.lineTo(W * 0.48, 0); x.lineTo(0, H * 0.48); x.lineTo(-W * 0.48, 0); x.closePath(); x.fill(); x.fillStyle = '#fff'; x.font = `800 ${H * 0.44}px "Bricolage Grotesque",sans-serif`; x.fillText('M', 0, H * 0.02); x.setTransform(1, 0, 0, 1, 0, 0); } }), 0, 2.3, 0.62), pon(cartel(T, 1.18, 0.22, 'CATALUNYA', { fondo: null, tinta: '#ffffff', fuente: '"Bricolage Grotesque",sans-serif', peso: '800' }), 0, 1.71, 0.645)); return g;
}
export function grossa(T) {
  const g = pieza(T, (b) => { b.con('terciopelo', () => b.cil('#7a1022', [0, -0.1, 0], [0.98, 1.04, 0.34], null, false, 32)); for (let i = 0; i < 20; i++) b.esf('#fff1c4', [Math.cos(i * 0.314) * 1.0, 0.16, Math.sin(i * 0.314) * 1.0], 0.036, null, true); for (const s of [-1, 1]) b.con('liso', () => { b.tubo('#c79a3a', [[s * 0.72, 0.24, 0.25], [s * 0.72, 0.95, 0], [s * 0.72, 0.24, -0.25]], 0.035, 0.035); }); b.en([0.98, 0.24, 0.5], { giro: -0.5, escala: 0.9 }, () => persona(b, { ropa: '#1d2a4a', falda: true, pelo: '#b5532a', melena: true, brazos: 'arriba', tejido: 'terciopelo' })); });
  const bombo = pieza(T, (b) => { for (let i = 0; i < 7; i++) b.toro('#d9a83a', [0, 0, 0], [0.52, 0.013], [0, (i * Math.PI) / 7, 0]); for (const k of [-0.3, 0, 0.3]) b.toro('#d9a83a', [0, k, 0], [Math.sqrt(0.27 - k * k), 0.012], [Math.PI / 2, 0, 0]); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.12 + (i % 5) * 0.065; b.esf(['#f4efe2', '#c4182a', '#e0b23a'][i % 3], [Math.cos(a) * r, -0.32 + (i % 4) * 0.09, Math.sin(a) * r], 0.072); } }); const eje = new T.Group(); eje.rotation.z = Math.PI / 2; eje.add(bombo); eje.position.y = 0.98; g.add(eje);
  g.add(pon(cartel(T, 1.9, 0.7, [['LA GROSSA', 1.1], ["de Cap d'Any", 0.8, '#b3122a']], { fondo: '#ffe9a8', tinta: '#7a1022', borde: '#c79a3a' }), 0, 2.05, 0)); return tic(g, (t) => { bombo.rotation.y = t * 1.3; });
}
export const barca = (b, x, y, z, giro = 0, c = '#2f6fa8', s = 1) => b.en([x, y, z], { giro, escala: s, rz: 0.1 }, () => b.con('tablas', () => { for (let i = 0; i <= 10; i++) { const k = i / 10, w = Math.sin(Math.PI * (0.12 + k * 0.76)) * 0.3, px = (k - 0.5) * 1.5, sube = (k - 0.5) ** 2 * 0.5; for (const l of [-1, 1]) { b.losa('#eee8da', [px, 0.02 + sube, l * w * 0.82], [0.17, 0.16, 0.035], [l * 0.35, l * -Math.cos(Math.PI * (0.12 + k * 0.76)) * 0.44, 0]); b.losa(c, [px, 0.17 + sube, l * w], [0.17, 0.09, 0.04], [l * 0.2, l * -Math.cos(Math.PI * (0.12 + k * 0.76)) * 0.44, 0]); } b.losa('#a9825a', [px, 0.04 + sube, 0], [0.15, 0.03, w * 1.5]); } for (const k of [-0.3, 0.1, 0.4]) b.losa('#c09a6a', [k, 0.19, 0], [0.12, 0.025, 0.46]); }));

/* ---------- Barcelona ---------- */
// Finca del Eixample con balcones, y luz en casi todas las casas.
export const eixample = (b, x, y, z, { w = 1.7, pisos = 5, color = '#d9b98c', d = 1, semilla = 1, tienda = '#7a1f2a', giro = 0, s = 1 } = {}) => b.en([x, y, z], { giro, escala: s }, () => {
  const H = 0.62 + pisos * 0.52, n = Math.round(w / 0.42), f = d / 2; const az = (i) => { const q = Math.sin(i * 12.9 + semilla * 78.2) * 43758.5; return q - Math.floor(q); };
  b.con('yeso', () => b.caja(color, [0, -0.4, 0], [w, H + 0.4, d])); b.con('sillar', () => { b.caja('#d8cbb2', [0, -0.4, 0.01], [w + 0.03, 0.96, d + 0.02]); b.caja('#e6dac2', [0, H, 0], [w + 0.16, 0.09, d + 0.16]); b.caja('#e6dac2', [0, 0.55, 0], [w + 0.08, 0.05, d + 0.1]); for (let i = 0; i < n + 2; i++) b.caja('#e6dac2', [-w / 2 + (i * w) / (n + 1), H + 0.09, f + 0.02], [0.07, 0.16, 0.07]); });
  for (let i = 0; i < n; i++) {
    const px = -w / 2 + ((i + 0.5) * w) / n; if (i === Math.floor(n / 2)) portal(b, px, f + 0.025, 0.12, 0.3, { n: 7 }); else { b.losa('#ffcf8a', [px, 0.04, f + 0.015], [w / n * 0.72, 0.34, 0.03], null, true); b.con('tela', () => b.losa(tienda, [px, 0.36, f + 0.11], [w / n * 0.8, 0.03, 0.22], [0.45, 0, 0])); }
    for (let p = 0; p < pisos; p++) { const h = 0.68 + p * 0.52; const e = az(i * 7 + p * 3); const luz = e > 0.3; b.con('sillar', () => b.losa('#e6dac2', [px, h - 0.02, f + 0.005], [0.24, 0.4, 0.03])); b.losa(luz ? (e > 0.7 ? '#ffe0a8' : '#f2b566') : '#2f2a38', [px, h, f + 0.014], [0.16, 0.33, 0.03], null, luz); b.con('madera', () => { for (const l of [-1, 1]) b.losa('#4f5f4a', [px + l * 0.115, h, f + 0.03], [0.065, 0.33, 0.015]); }); b.losa('#cfc2aa', [px, h - 0.05, f + 0.1], [0.34, 0.035, 0.19]); for (let q = 0; q < 6; q++) b.losa('#221c20', [px - 0.15 + q * 0.06, h - 0.02, f + 0.19], [0.009, 0.13, 0.009]); b.losa('#221c20', [px, h + 0.11, f + 0.19], [0.33, 0.014, 0.014]); if (e > 0.86) b.hojas('hierba', [px, h - 0.02, f + 0.17], [0.3, 0.2], [0, 0, 0], { mira: [0, 0.6, 1] }); }
  }
});
export const sagradaFamilia = (b, x, y, z, s = 1) => b.en([x, y, z], { escala: s }, () => {
  const aguja = (px, pz, h, r, c = '#d2b48a') => { const P = []; for (let i = 0; i <= 9; i++) { const k = i / 9; P.push([r * (1 - k ** 2.3) + 0.035, k * h]); } b.con('sillar', () => b.torno(c, [px, 0, pz], [...P, [0, h]], { n: 14 })); for (let f = 0; f < 9; f++) { const k = 0.3 + f * 0.068, R = r * (1 - k ** 2.3) + 0.03; for (let i = 0; i < 7; i++) { const a = (i / 7) * seis + f * 0.2; if (Math.cos(a) < -0.2) continue; b.losa('#3a2a26', [px + Math.sin(a) * R, k * h, pz + Math.cos(a) * R], [0.045, h * 0.045, 0.03], [0, a, 0]); } } b.esf('#e6c25a', [px, h + 0.05, pz], [0.07, 0.09, 0.07]); b.esf('#c4502a', [px, h + 0.15, pz], [0.05, 0.06, 0.05]); b.esf('#f1ead6', [px, h + 0.23, pz], 0.05); for (const a of [0, 1.57]) b.losa('#f1ead6', [px, h + 0.28, pz], [0.16, 0.03, 0.03], [0, a, 0.78]); };
  b.con('sillar', () => { b.caja('#cbb088', [0, -0.4, -0.4], [2.3, 1.7, 1.6]); for (const [px, h, w] of [[0, 1.55, 0.62], [-0.68, 1.15, 0.48], [0.68, 1.15, 0.48]]) { b.cono('#d9bf98', [px, 0, 0.42], [w * 0.75, h], [0, Math.PI / 4, 0], false, 4); } });
  for (const [px, w, h] of [[0, 0.2, 0.62], [-0.68, 0.15, 0.45], [0.68, 0.15, 0.45]]) { b.losa('#ffca80', [px, 0, 0.8 - (w > 0.18 ? 0 : 0.09)], [w, h * 0.72, 0.05], null, true); b.cono('#ffca80', [px, h * 0.72, 0.8 - (w > 0.18 ? 0 : 0.09)], [w * 0.5, w * 0.8], null, true, 4); }
  for (const [px, h] of [[-0.98, 2.9], [-0.36, 3.45], [0.36, 3.45], [0.98, 2.9]]) aguja(px, 0.15, h, 0.29); for (const [px, h] of [[-0.75, 3.3], [0.75, 3.3]]) aguja(px, -0.9, h, 0.3, '#c9ab82'); aguja(0, -0.55, 4.5, 0.42, '#dcc49e');
  // La cruz de la torre más alta y la grúa de siempre
  b.losa('#fff4d8', [0, 4.72, -0.55], [0.07, 0.42, 0.07], null, true); b.losa('#fff4d8', [0, 4.88, -0.55], [0.32, 0.07, 0.07], null, true);
  b.con('liso', () => { for (const [a, c] of [[-0.05, -0.05], [0.05, -0.05], [-0.05, 0.05], [0.05, 0.05]]) b.losa('#e0b020', [1.45 + a, -0.2, -0.6 + c], [0.02, 4.6, 0.02]); for (let i = 0; i < 16; i++) b.losa('#e0b020', [1.45, i * 0.28, -0.55], [0.15, 0.015, 0.015], [0, 0, i % 2 ? 0.9 : -0.9]); b.losa('#e0b020', [0.95, 4.4, -0.6], [2.3, 0.05, 0.05]); b.losa('#e0b020', [1.05, 4.56, -0.6], [1.9, 0.02, 0.02], [0, 0, 0.0]); b.losa('#8a8478', [1.95, 4.2, -0.6], [0.26, 0.22, 0.16]); b.losa('#4a4248', [0.2, 3.7, -0.6], [0.01, 0.72, 0.01]); b.esf('#ff3b30', [1.45, 4.66, -0.6], 0.04, null, true); });
});
export const torreVeneciana = (b, x, y, z, s = 1) => b.en([x, y, z], { escala: s }, () => {
  b.con('sillar', () => { b.caja('#e0d2b6', [0, -0.3, 0], [0.92, 0.72, 0.92]); b.caja('#e0d2b6', [0, 0.42, 0], [0.8, 0.06, 0.8]); }); b.con('ladrillo', () => b.caja('#a8553c', [0, 0.45, 0], [0.62, 2.7, 0.62])); b.con('sillar', () => { for (const k of [-1, 1]) for (const l of [-1, 1]) b.losa('#c98a68', [k * 0.29, 0.48, l * 0.29], [0.08, 2.65, 0.08]); b.caja('#e0d2b6', [0, 3.15, 0], [0.76, 0.08, 0.76]); });
  for (let i = 0; i < 4; i++) b.losa('#2a1c20', [0, 0.85 + i * 0.55, 0.312], [0.05, 0.22, 0.01]);
  b.con('sillar', () => { for (const k of [-1, 1]) for (const l of [-1, 1]) b.cil('#ece0c8', [k * 0.27, 3.22, l * 0.27], [0.05, 0.055, 0.55]); for (const l of [-1, 1]) for (const g of [0, 1]) b.cil('#ece0c8', [g ? l * 0.27 : 0, 3.22, g ? 0 : l * 0.27], [0.035, 0.04, 0.55]); b.caja('#e0d2b6', [0, 3.76, 0], [0.76, 0.09, 0.76]); }); b.esf('#ffc97a', [0, 3.5, 0], 0.14, null, true); b.con('teja', () => b.cono('#8f4a34', [0, 3.85, 0], [0.5, 0.78], [0, Math.PI / 4, 0], false, 4)); b.esf('#e6c25a', [0, 4.65, 0], 0.045);
});
// La Font Màgica, que cambia de color al ritmo.
export function font(T) {
  const g = pieza(T, (b) => { b.con('sillar', () => { b.torno('#d9ccb2', [0, 0, 0], [[1.28, -0.2], [1.3, 0.18], [1.2, 0.2], [1.17, 0.09], [0, 0.09]], { n: 40 }); b.torno('#d9ccb2', [0, 0, 0], [[0.3, 0.05], [0.26, 0.3], [0.62, 0.42], [0.66, 0.47], [0.58, 0.47], [0, 0.4]], { n: 32 }); }); b.con('liso', () => { b.cil('#2f8fae', [0, 0.1, 0], [1.17, 1.17, 0.03], null, false, 40); b.cil('#3fa0bc', [0, 0.42, 0], [0.58, 0.58, 0.02], null, false, 32); }); });
  const map = letra(T, 32, 128, (x) => { const l = x.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.25, 'rgba(255,255,255,.75)'); l.addColorStop(1, 'rgba(255,255,255,.9)'); x.fillStyle = l; x.fillRect(0, 0, 32, 128); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(0,0,0,${0.25 + (i % 3) * 0.2})`; x.fillRect((i * 13) % 32, 0, 2, 128); } });
  const geo = new T.CylinderGeometry(0.75, 1, 1, 12, 1, true).translate(0, 0.5, 0); const ch = [];
  const pone = (n, r, h, w, y, fase) => { for (let i = 0; i < n; i++) { const a = (i / n) * seis; const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map, color: '#ff8fd0', transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, opacity: 0.3 })); m.position.set(Math.sin(a) * r, y, Math.cos(a) * r); m.rotation.set(Math.cos(a) * -0.25 * (r > 0 ? 1 : 0), 0, Math.sin(a) * 0.25 * (r > 0 ? 1 : 0)); g.add(m); ch.push({ m, h, w, fase }); } }; pone(1, 0, 2.1, 0.13, 0.42, 0); pone(6, 0.4, 1.15, 0.06, 0.42, 1); pone(10, 0.95, 0.7, 0.05, 0.12, 2);
  const c = new T.Color(); return tic(g, (t) => ch.forEach(({ m, h, w, fase }) => { const k = 0.72 + 0.28 * Math.sin(t * 2.1 + fase * 1.6); m.scale.set(w, h * k, w); m.material.color.copy(c.setHSL((t * 0.06 + fase * 0.16) % 1, 0.95, 0.52)); m.material.map.offset.y = 0; }));
}
// El palacio de Montjuïc con el reloj de las campanadas.
export function palau(T, texto) {
  const g = pieza(T, (b) => {
    b.con('liso', () => { for (let i = 0; i < 5; i++) b.caja('#ddd2bd', [0, -0.35, 0.95 - i * 0.12], [2.6 + (4 - i) * 0.16, 0.35 + i * 0.07, 0.5]); });
    b.con('sillar', () => {
      b.caja('#d8bf94', [0, -0.35, 0], [4.3, 1.75, 1.25]); b.caja('#e6d3ae', [0, 1.38, 0], [4.42, 0.1, 1.36]); b.caja('#d8bf94', [0, -0.35, 0.18], [1.6, 2.5, 1.3]); b.caja('#e6d3ae', [0, 2.12, 0.18], [1.74, 0.1, 1.44]); b.prisma('#e6d3ae', [0, 2.2, 0.18], [1.7, 0.34, 1.36]);
      for (const l of [-1, 1]) { b.caja('#d8bf94', [l * 1.9, 1.3, -0.1], [0.62, 0.95, 0.62]); b.caja('#e6d3ae', [l * 1.9, 2.24, -0.1], [0.72, 0.07, 0.72]); b.torno('#c9ab7c', [l * 1.9, 2.3, -0.1], [[0.32, 0], [0.3, 0.14], [0.2, 0.3], [0.05, 0.4], [0.03, 0.62], [0, 0.63]]); }
      for (let i = 0; i < 6; i++) for (const l of [-1, 1]) b.cil('#ece0c6', [l * (0.98 + i * 0.22), 0.1, 0.66], [0.038, 0.044, 1.24]); for (const x of [-0.7, -0.42, 0.42, 0.7]) b.cil('#ece0c6', [x, 0.05, 0.88], [0.05, 0.058, 1.15]); b.caja('#e6d3ae', [0, 1.2, 0.86], [1.62, 0.09, 0.2]);
      b.cil('#d8bf94', [0, 2.1, -0.35], [0.62, 0.66, 0.42], null, false, 28); b.torno('#7f9a8c', [0, 2.5, -0.35], [[0.66, 0], [0.64, 0.16], [0.52, 0.42], [0.3, 0.62], [0.1, 0.7], [0.1, 0.9], [0, 0.92]], { n: 32 });
    });
    for (let i = 0; i < 6; i++) for (const l of [-1, 1]) for (const y of [0.18, 0.8]) b.losa(i % 4 === 2 ? '#3a2f34' : '#ffcb82', [l * (1.09 + i * 0.22), y, 0.62], [0.09, y > 0.5 ? 0.38 : 0.46, 0.03], null, i % 4 !== 2); for (const x of [-0.56, 0, 0.56]) b.losa('#ffcb82', [x, 0.02, 0.83], [0.17, 0.75, 0.03], null, true); for (let i = 0; i < 10; i++) b.losa('#ffcb82', [Math.sin(i * 0.628) * 0.64, 2.2, -0.35 + Math.cos(i * 0.628) * 0.64], [0.09, 0.22, 0.03], [0, i * 0.628, 0], true);
    b.cil('#d9a83a', [0, 3.35, -0.35], [0.02, 0.02, 0.55]);
  });
  const cara = esfera(T, 0.46); cara.position.set(0, 1.72, 0.87); g.add(cara);
  const bola = pieza(T, (b) => b.esf('#ffd875', [0, 0, 0], 0.13, null, true)); bola.position.set(0, 3.75, -0.35); g.add(bola);
  // Los nueve haces de luz que salen por detrás
  const haz = letra(T, 64, 256, (x) => { const l = x.createLinearGradient(0, 256, 0, 0); l.addColorStop(0, 'rgba(190,215,255,.55)'); l.addColorStop(1, 'rgba(190,215,255,0)'); x.fillStyle = l; x.beginPath(); x.moveTo(26, 256); x.lineTo(38, 256); x.lineTo(64, 0); x.lineTo(0, 0); x.fill(); }); const haces = []; for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.PlaneGeometry(1.1, 6).translate(0, 3, 0), new T.MeshBasicMaterial({ map: haz, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, opacity: 0.3, fog: false })); m.position.set((i - 4) * 0.36, 1.4, -0.75); m.rotation.z = -(i - 4) * 0.2; g.add(m); haces.push(m); }
  const neon = letra(T, 1024, 190, (x) => { x.font = '128px Shrikhand, serif'; x.shadowColor = '#ff7a1f'; x.shadowBlur = 26; x.fillStyle = '#fff1c4'; for (let i = 0; i < 3; i++) x.fillText(texto, 512, 104, 990); }); const luz = new T.Mesh(new T.PlaneGeometry(2.7, 0.5), new T.MeshBasicMaterial({ map: neon, transparent: true, toneMapped: false, depthWrite: false })); luz.position.set(0, 2.72, 0.6); g.add(luz);
  g.userData = { esfera: cara, bola, haces }; return g;
}
export const torreGlories = (b, x, y, z, s = 1) => b.en([x, y, z], { escala: s }, () => { b.con('marmol', () => b.torno('#4a4f78', [0, -0.3, 0], [[0.5, 0], [0.55, 0.6], [0.56, 1.6], [0.5, 2.6], [0.36, 3.3], [0.16, 3.7], [0, 3.8]])); for (let f = 0; f < 19; f++) { const k = f * 0.185, R = k < 1.9 ? 0.56 : 0.56 * Math.sqrt(Math.max(0, 1 - ((k - 1.7) / 1.95) ** 2)); for (let i = 0; i < 14; i++) { const a = (i / 14) * seis + f * 0.11; if (Math.cos(a) < -0.1) continue; const q = Math.sin(i * 17 + f * 31) * 0.5 + 0.5; b.losa(q > 0.66 ? '#ff5f7a' : q > 0.4 ? '#6f8fff' : '#4ad0e0', [Math.sin(a) * (R - 0.005), k, Math.cos(a) * (R - 0.005)], [0.085, 0.085, 0.03], [0, a, 0], true); } } });
// La salamandra de mosaico del parque Güell, con flotador de fin de año.
export function drac(T) {
  const g = pieza(T, (b) => {
    b.con('sillar', () => { b.caja('#ddd2bd', [0, -0.2, 0], [1.9, 0.36, 1.0]); b.caja('#ddd2bd', [0, 0.16, -0.05], [1.65, 0.1, 0.8]); });
    const eje = [[-0.95, 0.42, -0.18], [-0.6, 0.4, 0.1], [-0.2, 0.44, 0.02], [0.2, 0.47, -0.02], [0.55, 0.5, 0.06], [0.8, 0.55, 0.12]]; const c = ['#2f8fae', '#e0a83a', '#3f9a6a', '#e9e2d2', '#c4502a', '#2f5fa8', '#8fbf5a']; b.con('marmol', () => { b.tubo('#3f8fa0', eje.slice(0, 3), 0.05, 0.17); b.tubo('#3f8fa0', eje.slice(2), 0.17, 0.13); b.esf('#3f8fa0', [0.88, 0.57, 0.14], [0.2, 0.13, 0.17]); for (const [x, z, s] of [[-0.15, 0.03, 1], [0.42, 0.02, 1]]) for (const l of [-1, 1]) b.tubo('#4fa06a', [[x, 0.42, z + l * 0.1], [x + 0.08, 0.38, z + l * 0.27], [x + 0.17 * s, 0.28, z + l * 0.33]], 0.05, 0.045); });
    // Trocitos de cerámica por todo el lomo
    const P = (k) => { const f = k * (eje.length - 1), i = Math.min(eje.length - 2, Math.floor(f)), q = f - i; return eje[i].map((v, e) => v + (eje[i + 1][e] - v) * q); }; for (let i = 0; i < 120; i++) { const k = 0.08 + (i / 120) * 0.9, [x, y, z] = P(k), r = (k < 0.4 ? 0.05 + k * 0.32 : 0.175 - (k - 0.4) * 0.06), a = ((i * 2.39996) % Math.PI) * 0.86 + 0.22; b.caja(c[(i * 5) % 7], [x, y + Math.sin(a) * r, z + Math.cos(a) * r], [0.065, 0.022, 0.055], [Math.PI / 2 - a, 0, 0]); } for (const l of [-1, 1]) { b.esf('#f4efe2', [0.95, 0.66, 0.14 + l * 0.09], 0.04); b.esf('#1a0d12', [0.98, 0.67, 0.14 + l * 0.1], 0.022); } b.en([0.86, 0.68, 0.14], { escala: 0.75 }, () => barretina(b, 0, 0, 0));
  }); return g;
}
export function burbuja(T, texto, w) { return bocadillo(T, texto, w); }
export { escaneado, ojos };
