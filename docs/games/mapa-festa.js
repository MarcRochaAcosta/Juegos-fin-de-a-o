// La Festa Major y la Fira: la barra, los gigantes, la noria y todo lo que marea.
import { pieza } from './mapa-molde.js';
import { bocadillo, cartel, humo, persona } from './mapa-figuras.js';

const grupo = (T, ...hijos) => { const g = new T.Group(); g.add(...hijos.filter(Boolean)); return g; };
const pon = (o, x, y, z, giro = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = giro; o.scale.setScalar(s); return o; };
const tic = (g, fn) => { g.userData.tick = fn; return g; };
const seis = Math.PI * 2;
const LUCES = ['#ffd24a', '#ff5a7a', '#6fe0ff', '#a6f04a'];
// Vaso con su bebida y su espuma.
const cana = (b, x, y, z, s = 1, color = '#f2b02c') => b.en([x, y, z], { escala: s }, () => { b.cil(color, [0, 0, 0], [0.05, 0.04, 0.13]); b.esf('#fff7e4', [0, 0.14, 0], [0.056, 0.03, 0.056]); });

/* ---------- Festa Major ---------- */
export function barra(T) {
  const g = pieza(T, (b) => {
    b.con('madera', () => { b.caja('#8a4a26', [0, 0, 0.35], [2.3, 0.56, 0.36]); b.caja('#c98a4a', [0, 0.56, 0.37], [2.46, 0.06, 0.5]); for (const x of [-1.12, 1.12]) for (const z of [-0.42, 0.5]) b.cil('#6b3f24', [x, 0, z], [0.04, 0.05, 1.65]); });
    b.con('tela', () => { for (let i = 0; i < 9; i++) b.caja(i % 2 ? '#f4efe2' : '#c4182a', [-1.12 + i * 0.28, 1.62, 0.05], [0.28, 0.06, 1.35], [0.22, 0, 0]); for (let i = 0; i < 9; i++) b.esf(i % 2 ? '#f4efe2' : '#c4182a', [-1.12 + i * 0.28, 1.48, 0.7], [0.14, 0.1, 0.03]); });
    // Barriles, grifo y una fila de vasos que no se acaba nunca
    b.con('liso', () => { b.cil('#b9bcc4', [0.5, 0.62, 0.3], [0.035, 0.05, 0.3]); b.cil('#e0b23a', [0.5, 0.88, 0.42], [0.025, 0.025, 0.14], [1.3, 0, 0]); for (const x of [-0.7, -0.2]) b.cil('#9aa0aa', [x, 0, -0.35], [0.2, 0.2, 0.52]); });
    for (let i = 0; i < 9; i++) cana(b, -0.95 + i * 0.16, 0.62, 0.42 + (i % 2) * 0.09, 0.95);
    b.en([0.1, 0.1, -0.08], { escala: 0.98 }, () => persona(b, { ropa: '#1d1a26', pelo: '#2a1a16', barba: true, brazos: 'cadera' }));
    b.en([-1.0, 0, 0.98], { giro: 2.5, escala: 0.92 }, () => persona(b, { ropa: '#e0a020', pelo: '#7a3a1a', melena: true, brazos: 'arriba' }));
    b.en([1.0, 0, 0.95], { giro: -2.7, escala: 0.92, rz: 0.12 }, () => persona(b, { ropa: '#2f7fa8', pelo: '#1f1718', brazos: 'arriba' }));
  });
  g.add(pon(cartel(T, 1.7, 0.4, 'Barra lliure', { fondo: '#fff3dc', tinta: '#b3122a', borde: '#f0b23e', brilla: 0.5 }), 0, 2.0, 0.5), pon(bocadillo(T, ['«L’última', 'i marxem»'], 1.4), 1.0, 1.72, 1.0)); return g;
}
export function gegants(T) {
  // El rey y la reina, de tres metros, con quien los lleva asomando por debajo.
  const uno = (rey) => pieza(T, (b) => {
    const c = rey ? '#8f1420' : '#2f4f8f';
    b.con('terciopelo', () => { b.torno(c, [0, 0.22, 0], [[0.52, 0], [0.5, 0.1], [0.36, 0.8], [0.27, 1.15], [0.33, 1.45], [0.3, 1.62], [0.13, 1.74], [0, 1.76]], { aplasta: 0.85, n: 26 }); for (const s of [-1, 1]) b.tubo(c, [[s * 0.28, 1.8, 0], [s * 0.46, 1.42, 0.04], [s * 0.4, 1.1, 0.14]], 0.12, 0.08); });
    b.toro('#e0b23a', [0, 0.26, 0], [0.5, 0.035], [Math.PI / 2, 0, 0]); b.toro('#e0b23a', [0, 1.36, 0], [0.3, 0.03], [Math.PI / 2, 0, 0]);
    b.con('tela', () => { for (let i = 0; i < 4; i++) b.caja(i % 2 ? '#e8c53a' : '#c4182a', [-0.12 + i * 0.08, 0.6, 0.35], [0.08, 0.85, 0.03], [-0.16, 0, 0]); });
    for (const s of [-1, 1]) b.esf('#e9b48e', [s * 0.4, 1.04, 0.16], 0.075);
    b.esf('#e9b48e', [0, 2.16, 0], [0.25, 0.29, 0.25]); b.esf('#e9b48e', [0, 2.12, 0.25], [0.045, 0.06, 0.05]);
    for (const s of [-1, 1]) { b.esf('#ffffff', [s * 0.1, 2.2, 0.215], [0.05, 0.05, 0.03]); b.esf('#22140f', [s * 0.1, 2.2, 0.24], [0.026, 0.034, 0.02]); b.esf('#d9675a', [s * 0.15, 2.07, 0.19], [0.05, 0.04, 0.02]); } b.esf('#a3222a', [0, 2.0, 0.225], [0.07, 0.02, 0.02]);
    b.con('pelo', () => { b.esf(rey ? '#3a2418' : '#7a3a1a', [0, 2.27, -0.06], [0.275, 0.22, 0.25]); if (rey) b.esf('#3a2418', [0, 1.97, 0.12], [0.17, 0.14, 0.14]); else for (const s of [-1, 1]) b.tubo('#7a3a1a', [[s * 0.22, 2.2, 0], [s * 0.3, 1.95, 0.06], [s * 0.24, 1.65, 0.2]], 0.075, 0.05); });
    b.con('marmol', () => b.cil('#f0c04a', [0, 2.42, -0.02], [0.22, 0.2, 0.11])); for (let i = 0; i < 7; i++) { const a = (i / 7) * seis; b.cono('#f0c04a', [Math.sin(a) * 0.19, 2.52, -0.02 + Math.cos(a) * 0.19], [0.045, 0.15]); }
    for (const s of [-1, 1]) { b.con('tela', () => b.cil('#f4efe4', [s * 0.12, 0.04, 0.02], [0.05, 0.05, 0.24])); b.esf('#c4182a', [s * 0.12, 0.03, 0.06], [0.06, 0.035, 0.1]); }
  });
  const r = pon(uno(true), -0.55, 0, 0, 0.12), q = pon(uno(false), 0.6, 0, 0.05, -0.12);
  const nino = pon(pieza(T, (b) => { persona(b, { ropa: '#48b06a', brazos: 'arriba', pelo: '#4a2a1a' }); }), 1.35, 0, 0.4, -0.6, 0.62);
  return tic(grupo(T, r, q, nino), (t) => { for (const [i, o] of [r, q].entries()) { o.rotation.y = (i ? -0.12 : 0.12) + Math.sin(t * 1.3 + i * 3.1) * 0.75; o.position.y = Math.abs(Math.sin(t * 2.6 + i)) * 0.06; o.rotation.z = Math.sin(t * 2.6 + i) * 0.03; } nino.position.y = Math.abs(Math.sin(t * 5)) * 0.12; });
}
export function escenario(T) {
  const g = pieza(T, (b) => {
    b.con('tablas', () => b.caja('#5a4438', [0, 0, 0], [2.9, 0.34, 1.25])); for (const x of [-1.35, 1.35]) for (const z of [-0.5, 0.5]) b.cil('#8d9098', [x, 0.3, z], [0.035, 0.035, 1.75]); for (const z of [-0.5, 0.5]) b.caja('#8d9098', [0, 2.02, z], [2.8, 0.07, 0.07]); b.con('tela', () => b.caja('#2a1836', [0, 0.34, -0.56], [2.6, 1.6, 0.05]));
    for (const x of [-1.15, 1.15]) for (let i = 0; i < 2; i++) { b.caja('#1a1720', [x, 0.34 + i * 0.46, 0.25], [0.44, 0.45, 0.36]); b.cil('#4a4654', [x, 0.56 + i * 0.46, 0.43], [0.15, 0.15, 0.03], [Math.PI / 2, 0, 0]); }
    for (let i = 0; i < 7; i++) b.esf(LUCES[i % 4], [-1.2 + i * 0.4, 1.95, 0.56], 0.065, null, true);
    // Batería y guitarra
    b.cil('#c4182a', [-0.35, 0.34, -0.3], [0.2, 0.2, 0.22]); b.cil('#c4182a', [-0.05, 0.6, -0.34], [0.12, 0.12, 0.12]); b.cil('#e0b23a', [-0.62, 0.92, -0.3], [0.17, 0.17, 0.012], [0.15, 0, 0.1]); b.cil('#8d9098', [-0.62, 0.34, -0.3], [0.012, 0.012, 0.58]);
    b.cil('#8d9098', [0.1, 0.34, 0.42], [0.012, 0.09, 0.6]); b.esf('#22202a', [0.1, 1.0, 0.44], [0.045, 0.055, 0.045]);
  });
  const canta = pon(pieza(T, (b) => { persona(b, { ropa: '#ff5fb7', pelo: '#1f1718', melena: true, brazos: 'arriba', pantalon: '#1d1518' }); b.cil('#22202a', [0.27, 0.88, 0.06], [0.03, 0.02, 0.14]); }), 0.1, 0.34, 0.12, 0, 0.95), toca = pon(pieza(T, (b) => { persona(b, { ropa: '#2a2430', pelo: '#c79a5a', melena: true, brazos: 'frente', gafas: true }); b.esf('#e0a020', [0.08, 0.36, 0.2], [0.16, 0.12, 0.04]); b.caja('#5a3a22', [-0.2, 0.42, 0.21], [0.4, 0.035, 0.03], [0, 0, -0.3]); }), 0.72, 0.34, 0.0, -0.3, 0.95);
  g.add(pon(cartel(T, 2.5, 0.42, ['Orquestra Raïm & Roll'], { fondo: '#1d1230', tinta: '#ffe14d', luz: true }), 0, 2.32, 0.55));
  return tic(grupo(T, g, canta, toca), (t) => { canta.rotation.z = Math.sin(t * 4.4) * 0.12; canta.position.y = 0.34 + Math.abs(Math.sin(t * 4.4)) * 0.1; toca.rotation.x = Math.sin(t * 8.8) * 0.13; });
}
export function xinxin(T) {
  const N = 5; const gs = Array.from({ length: N }, (_, i) => pieza(T, (b) => { persona(b, { ropa: ['#c4182a', '#2f7fa8', '#e0a020', '#48b06a', '#8a3fd6'][i], pelo: ['#3a2418', '#c79a5a', '#1f1718', '#7a3a1a', '#d8d4ce'][i], melena: i % 2 === 1, brazos: 'arriba' }); for (const s of [-1, 1]) cana(b, s * 0.27, 0.9, 0.06, 0.95, i % 2 ? '#f6dc7a' : '#a3222a'); }));
  gs.forEach((o, i) => { const a = (i / N) * seis; pon(o, Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62, a + Math.PI, 0.9); });
  const mesa = pieza(T, (b) => { b.con('madera', () => { b.cil('#8a4a26', [0, 0, 0], [0.05, 0.07, 0.5]); b.cil('#c98a4a', [0, 0.5, 0], [0.26, 0.26, 0.04]); }); for (let i = 0; i < 4; i++) cana(b, Math.sin(i * 1.57) * 0.14, 0.54, Math.cos(i * 1.57) * 0.14, 0.9); });
  return tic(grupo(T, mesa, ...gs, pon(bocadillo(T, 'Xin-xin!', 1.2), 0.75, 1.62, 0.2)), (t) => gs.forEach((o, i) => { const k = Math.max(0, Math.sin(t * 2.2)) ** 6; const a = (i / N) * seis; o.position.set(Math.sin(a) * (0.62 - k * 0.12), k * 0.13, Math.cos(a) * (0.62 - k * 0.12)); }));
}
export function aigua(T) {
  const g = pieza(T, (b) => {
    b.con('sillar', () => { b.torno('#cbbd9e', [0, 0, 0], [[0, 0], [0.62, 0], [0.66, 0.22], [0.6, 0.24], [0.56, 0.12], [0, 0.12]], { n: 28 }); b.cil('#bfae8c', [0, 0.1, 0], [0.16, 0.2, 0.95]); b.torno('#cbbd9e', [0, 1.02, 0], [[0.2, 0], [0.24, 0.08], [0.1, 0.2], [0, 0.32]]); });
    b.con('liso', () => { b.cil('#4aa8d8', [0, 0.15, 0], [0.56, 0.56, 0.03]); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; b.tubo('#8d6a2a', [[Math.sin(a) * 0.15, 0.78, Math.cos(a) * 0.15], [Math.sin(a) * 0.3, 0.8, Math.cos(a) * 0.3], [Math.sin(a) * 0.33, 0.72, Math.cos(a) * 0.33]], 0.022, 0.022); b.tubo('#9ad8f4', [[Math.sin(a) * 0.33, 0.7, Math.cos(a) * 0.33], [Math.sin(a) * 0.36, 0.45, Math.cos(a) * 0.36], [Math.sin(a) * 0.38, 0.18, Math.cos(a) * 0.38]], 0.018, 0.026); } });
    b.en([-0.95, 0, 0.35], { giro: 1.1, escala: 0.9 }, () => { persona(b, { ropa: '#f4efe2', pelo: '#4a2a1a', brazos: 'frente' }); b.cil('#9ad8f4', [0, 0.46, 0.3], [0.045, 0.036, 0.12]); });
  });
  g.add(pon(cartel(T, 1.25, 0.36, ['Font del seny'], { fondo: '#2f8fd6', tinta: '#ffffff', borde: '#ffffff' }), 0, 1.6, 0.05)); return g;
}
export function ruleta(T, sectores) {
  const g = pieza(T, (b) => { b.con('madera', () => { for (const s of [-1, 1]) b.tubo('#7a3f1e', [[s * 0.75, 0, 0.1], [s * 0.2, 1.35, -0.1]], 0.06, 0.05); b.caja('#8a4a26', [0, 0, 0.05], [1.7, 0.12, 0.5]); }); b.toro('#f0c04a', [0, 1.35, 0], [1.02, 0.07]); for (let i = 0; i < 16; i++) { const a = (i / 16) * seis; b.esf(LUCES[i % 4], [Math.sin(a) * 1.02, 1.35 + Math.cos(a) * 1.02, 0.07], 0.05, null, true); } b.cono('#c4182a', [0, 2.58, 0.12], [0.1, 0.26], [Math.PI, 0, 0]); });
  const n = sectores.length; const disco = cartel(T, 1.96, 1.96, '', { fondo: null, px: 200, brilla: 0.55, pinta: (x, W) => { const R = W / 2; x.translate(R, R); sectores.forEach((s, i) => { x.fillStyle = s.color; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, (i / n) * seis - 1.571 - Math.PI / n, ((i + 1) / n) * seis - 1.571 - Math.PI / n); x.fill(); x.save(); x.rotate((i / n) * seis); x.font = `${R * 0.3}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; x.fillText(s.icono, 0, -R * 0.68); x.restore(); }); x.fillStyle = '#f0c04a'; x.beginPath(); x.arc(0, 0, R * 0.17, 0, 7); x.fill(); x.setTransform(1, 0, 0, 1, 0, 0); } });
  disco.position.set(0, 1.35, 0.06); return tic(grupo(T, g, disco), (t) => { const k = t % 7; disco.rotation.z = -(k < 4.5 ? (1 - (1 - k / 4.5) ** 3) * 18 : 18) - Math.floor(t / 7) * 1.3; });
}
export function resaca(T) {
  const g = pieza(T, (b) => {
    b.con('madera', () => { b.caja('#8a5a34', [0, 0.26, 0], [1.3, 0.05, 0.4]); b.caja('#8a5a34', [0, 0.45, -0.2], [1.3, 0.24, 0.05]); for (const x of [-0.55, 0.55]) b.caja('#4a4248', [x, 0, 0], [0.06, 0.28, 0.36]); });
    b.con('liso', () => { for (let i = 0; i < 5; i++) b.cil(['#1c4a2a', '#6a3a1e', '#1c4a2a'][i % 3], [-0.6 + i * 0.27, 0.0, 0.42 + (i % 2) * 0.12], [0.045, 0.06, 0.22], i === 3 ? [1.5, 0.4, 0] : null); });
    // Bolsa de hielo en la cabeza y gafas de sol a las siete de la mañana
    b.en([-0.15, 0.14, 0.02], {}, () => { persona(b, { ropa: '#1d1a26', pelo: '#3a2418', brazos: 'cadera', gafas: true, triste: true }); b.con('liso', () => { b.esf('#8fd0f0', [0.02, 1.02, 0], [0.15, 0.09, 0.13]); b.cil('#ffffff', [0.02, 1.1, 0], [0.05, 0.06, 0.05]); }); b.con('tela', () => b.caja('#e8e2d4', [0, 0.52, 0.12], [0.1, 0.05, 0.05])); });
  });
  const z = [0, 1, 2].map((i) => pon(cartel(T, 0.3, 0.3, 'Z', { fondo: null, tinta: '#bfe6ff', luz: true }), 0.2, 1.3, 0.1)); g.add(...z, pon(bocadillo(T, ['No torno a', 'beure mai més'], 1.6), 0.7, 1.75, 0));
  return tic(g, (t) => z.forEach((o, i) => { const k = (t * 0.4 + i / 3) % 1; o.position.set(0.05 - k * 0.5, 1.2 + k * 0.7, 0.1); o.scale.setScalar(0.4 + k * 0.8); }));
}
// Mesas largas de la cena popular.
export const taula = (b, x, y, z, largo = 2.6, giro = 0) => b.en([x, y, z], { giro }, () => { b.con('madera', () => { b.caja('#c98a4a', [0, 0.38, 0], [largo, 0.05, 0.5]); for (const s of [-1, 1]) { b.caja('#a8683a', [0, 0.2, s * 0.46], [largo, 0.04, 0.17]); for (const e of [-1, 1]) b.caja('#8a4a26', [e * (largo / 2 - 0.2), 0, s * 0.3], [0.06, 0.38, 0.06]); } }); b.con('tela', () => b.caja('#f4efe4', [0, 0.43, 0], [largo * 0.98, 0.01, 0.36])); for (let i = 0; i < largo * 4; i++) { const px = -largo / 2 + 0.2 + i * 0.25; if (i % 3 === 0) b.cil('#a5532f', [px, 0.44, 0.05], [0.09, 0.07, 0.04]); else cana(b, px, 0.44, (i % 2 ? 1 : -1) * 0.1, 0.8, i % 2 ? '#a3222a' : '#f2b02c'); } });
export function foguera(T) {
  const g = pieza(T, (b) => { b.con('madera', () => { for (let i = 0; i < 9; i++) { const a = (i / 9) * seis; b.tubo('#5a3a26', [[Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42], [Math.sin(a) * 0.05, 0.85, Math.cos(a) * 0.05]], 0.05, 0.035); } }); for (let i = 0; i < 9; i++) { const a = i * 2.4; b.esf('#8a7a68', [Math.sin(a) * 0.62, 0.03, Math.cos(a) * 0.62], [0.12, 0.08, 0.1]); } });
  const f = [0, 1, 2].map((k) => pieza(T, (b) => { for (let i = k; i < 12; i += 3) b.cono(i % 2 ? '#ff7a1f' : '#ffd23f', [Math.sin(i * 2.4) * 0.2, 0.05, Math.cos(i * 2.4) * 0.2], [0.15, 0.75 + (i % 4) * 0.2], null, true, 7); }));
  const h = humo(T, 4, '#ffcfa0', 1.6); h.position.y = 1.1; return tic(grupo(T, g, ...f, h), (t) => { h.userData.tick(t); f.forEach((o, i) => o.scale.set(1, 0.85 + Math.sin(t * 11 + i * 2.1) * 0.2, 1)); });
}

/* ---------- La Fira ---------- */
export function noria(T) {
  const base = pieza(T, (b) => { for (const s of [-1, 1]) for (const l of [-1, 1]) b.tubo('#e9e4f4', [[l * 1.05, 0, s * 0.34], [0, 2.35, s * 0.3]], 0.06, 0.05); b.caja('#7a2fc4', [0, 0, 0], [2.6, 0.16, 1.0]); b.caja('#f0c04a', [0, 0.16, 0.42], [2.6, 0.07, 0.08]); });
  const N = 10, R = 1.95; const rueda = pieza(T, (b) => { for (const z of [-0.24, 0.24]) { b.toro('#ff5fb7', [0, 0, z], [R, 0.045]); b.toro('#ffe14d', [0, 0, z], [R * 0.62, 0.03]); } for (let i = 0; i < N; i++) { const a = (i / N) * seis; for (const z of [-0.24, 0.24]) b.cil('#e9e4f4', [0, 0, z], [0.022, 0.022, R], [0, 0, a]); for (let k = 1; k < 6; k++) b.esf(LUCES[(i + k) % 4], [-Math.sin(a) * R * k * 0.2, Math.cos(a) * R * k * 0.2, 0.28], 0.05, null, true); } b.cil('#f0c04a', [0, 0, -0.34], [0.17, 0.17, 0.68], [Math.PI / 2, 0, 0]); });
  const cabinas = Array.from({ length: N }, (_, i) => pieza(T, (b) => { const c = ['#e8563f', '#3f8fd6', '#f2b32c', '#48b06a', '#8a3fd6'][i % 5]; b.con('liso', () => { b.torno(c, [0, -0.5, 0], [[0, 0], [0.17, 0.02], [0.23, 0.2], [0.22, 0.22], [0, 0.2]], { n: 14 }); b.cono(c, [0, -0.13, 0], [0.26, 0.16]); b.cil('#ffffff', [0, -0.3, 0], [0.015, 0.015, 0.2]); }); b.esf('#e8b08a', [0.05, -0.22, 0.04], 0.06); }));
  const gira = grupo(T, rueda, ...cabinas); gira.position.y = 2.35;
  return tic(grupo(T, base, gira), (t) => { const a = t * 0.24; rueda.rotation.z = a; cabinas.forEach((c, i) => { const q = a + (i / N) * seis; c.position.set(-Math.sin(q) * R, Math.cos(q) * R, 0); c.rotation.z = Math.sin(t * 1.6 + i) * 0.08; }); });
}
export function russa(T) {
  // Vía cerrada con su bajada, su rizo y un vagón que grita.
  const P = [[-2.9, 0.5, 0.45], [-2.5, 1.2, -0.45], [-1.5, 2.5, -0.5], [-0.7, 2.6, -0.35], [-0.1, 0.8, -0.1], [0.55, 0.45, 0.1], [1.15, 1.2, 0.2], [0.75, 1.95, 0.1], [0.3, 1.25, -0.02], [0.9, 0.5, -0.25], [2.1, 1.5, -0.45], [2.8, 1.35, 0.1], [2.2, 0.6, 0.5], [0, 0.4, 0.6], [-1.8, 0.38, 0.62]];
  const curva = new T.CatmullRomCurve3(P.map((p) => new T.Vector3(...p)), true); const o = new T.Vector3(), d = new T.Vector3(), l = new T.Vector3();
  const via = pieza(T, (b) => { const q = curva.getSpacedPoints(90); b.basto = true; for (const s of [-1, 1]) for (let k = 0; k < 6; k++) b.tubo('#ff5a3a', q.slice(k * 15, k * 15 + 16).map((p, i) => { const t = curva.getTangentAt(((k * 15 + i) % 90) / 90); l.set(-t.z, 0, t.x).normalize().multiplyScalar(s * 0.1); return [p.x + l.x, p.y, p.z + l.z]; }), 0.024); q.forEach((p, i) => { if (i % 4 === 0 && i < 90) b.cil('#efe9f8', [p.x, -0.1, p.z], [0.022, 0.03, p.y + 0.08], null, false, 6); if (i % 3 === 0) b.esf(LUCES[(i / 3) % 4], [p.x, p.y - 0.07, p.z], 0.035, null, true); }); });
  const coche = (c) => pieza(T, (b) => { b.con('liso', () => { b.caja(c, [0, 0.02, 0], [0.24, 0.16, 0.36]); b.esf(c, [0, 0.09, 0.18], [0.12, 0.08, 0.08]); }); for (const s of [-1, 1]) { b.esf('#e8b08a', [s * 0.055, 0.27, 0], 0.055); b.tubo('#3f8fd6', [[s * 0.07, 0.16, 0], [s * 0.1, 0.34, 0]], 0.02, 0.018); } });
  const tren = ['#ffe14d', '#3f8fd6', '#48b06a'].map(coche);
  const g = grupo(T, via, ...tren, pon(cartel(T, 1.7, 0.36, 'La Dragona Khan’t', { fondo: '#1d1230', tinta: '#ff8f5a', luz: true }), -0.2, 0.55, 0.95));
  return tic(g, (t) => tren.forEach((c, i) => { let u = (t * 0.11 + Math.sin(t * 0.69) * 0.03 - i * 0.021) % 1; if (u < 0) u += 1; curva.getPointAt(u, o); curva.getTangentAt(u, d); c.position.copy(o); c.lookAt(l.copy(o).add(d)); }));
}
export function cotxes(T) {
  const base = pieza(T, (b) => { b.con('liso', () => { b.caja('#3a3450', [0, 0, 0], [2.7, 0.12, 1.5]); b.caja('#f0c04a', [0, 0.02, 0.74], [2.74, 0.16, 0.07]); b.caja('#f0c04a', [0, 0.02, -0.74], [2.74, 0.16, 0.07]); }); for (const x of [-1.3, 1.3]) for (const z of [-0.7, 0.7]) b.cil('#ff5fb7', [x, 0, z], [0.04, 0.05, 1.25]); b.con('tela', () => { for (let i = 0; i < 10; i++) b.caja(i % 2 ? '#f4efe2' : '#7a2fc4', [-1.22 + i * 0.27, 1.25, -0.34], [0.27, 0.05, 0.85]); }); for (let i = 0; i < 11; i++) b.esf(LUCES[i % 4], [-1.3 + i * 0.26, 1.24, 0.1], 0.045, null, true); });
  const uno = (c, r) => pieza(T, (b) => { b.con('liso', () => { b.esf('#1a1720', [0, 0.08, 0], [0.28, 0.07, 0.34]); b.esf(c, [0, 0.16, 0], [0.24, 0.13, 0.3]); b.cil('#8d9098', [0, 0.1, -0.24], [0.012, 0.012, 0.95]); }); b.en([0, 0.02, -0.04], { escala: 0.62 }, () => persona(b, { ropa: r, brazos: 'frente', pelo: '#3a2418', basto: true })); });
  const cs = [uno('#e8563f', '#f4efe2'), uno('#3f8fd6', '#e0a020'), uno('#48b06a', '#8a3fd6')];
  return tic(grupo(T, base, ...cs), (t) => cs.forEach((c, i) => { const a = t * (1.1 + i * 0.13) + i * 2.1; c.position.set(Math.sin(a) * 0.85, 0.12, Math.sin(a * 2 + i) * 0.34); c.rotation.y = Math.atan2(Math.cos(a) * 0.85, Math.cos(a * 2 + i) * 0.68) + Math.sin(t * 9 + i) * 0.08; }));
}
export function tunel(T) {
  const g = pieza(T, (b) => {
    b.con('ladrillo', () => { b.caja('#4a3a56', [0, 0, 0], [2.1, 1.5, 1.0]); for (const x of [-0.95, 0.95]) b.cil('#3f3049', [x, 0, 0.35], [0.24, 0.27, 1.9]); }); b.con('teja', () => { for (const x of [-0.95, 0.95]) b.cono('#2a1a36', [x, 1.9, 0.35], [0.36, 0.75], [0, 0, x * 0.06]); b.prisma('#2a1a36', [0, 1.48, 0], [2.0, 0.5, 1.1]); });
    // La boca de la bruja es la entrada
    b.esf('#5a8a3a', [0, 0.86, 0.5], [0.46, 0.52, 0.16]); b.esf('#120a16', [0, 0.42, 0.58], [0.34, 0.42, 0.12]); for (let i = 0; i < 5; i++) b.cono('#f4efe2', [-0.22 + i * 0.11, 0.8, 0.66], [0.04, 0.12], [Math.PI, 0, 0]); for (const s of [-1, 1]) { b.esf('#ffe14d', [s * 0.17, 1.08, 0.63], [0.09, 0.075, 0.04], null, true); b.esf('#120a16', [s * 0.15, 1.07, 0.67], [0.03, 0.05, 0.02]); } b.esf('#6a9a44', [0, 0.93, 0.68], [0.06, 0.11, 0.09]); b.con('tela', () => { b.cil('#1a1226', [0, 1.3, 0.52], [0.5, 0.5, 0.03]); b.cono('#1a1226', [0, 1.32, 0.5], [0.28, 0.75], [0.1, 0, 0.15]); });
    b.caja('#8d9098', [0, 0, 0.95], [0.4, 0.03, 0.7]);
  });
  const f = pon(pieza(T, (b) => { b.con('tela', () => b.torno('#eef2ff', [0, 0, 0], [[0.22, 0], [0.19, 0.25], [0.17, 0.42], [0.1, 0.54], [0, 0.57]], { n: 16 })); for (const s of [-1, 1]) b.esf('#17101a', [s * 0.065, 0.4, 0.155], [0.03, 0.045, 0.02]); b.esf('#17101a', [0, 0.29, 0.175], [0.035, 0.05, 0.02]); }), 0, 0.1, 0.8);
  g.add(pon(cartel(T, 1.6, 0.34, 'Túnel del terror', { fondo: '#120a16', tinta: '#a6f04a', luz: true }), 0, 2.15, 0.6)); return tic(grupo(T, g, f), (t) => { const k = Math.max(0, Math.sin(t * 1.4)); f.position.set(Math.sin(t * 3) * 0.12, 0.08 + Math.sin(t * 4) * 0.04, 0.35 + k * 0.85); f.rotation.y = Math.sin(t * 2.3) * 0.4; });
}
export function grua(T) {
  const g = pieza(T, (b) => {
    b.con('liso', () => { b.caja('#f2b32c', [-0.55, 0.22, 0], [0.62, 0.62, 0.6]); b.caja('#f2b32c', [0.45, 0.22, 0], [1.4, 0.16, 0.56]); b.losa('#8fd0f0', [-0.75, 0.5, 0.305], [0.26, 0.24, 0.02]); b.losa('#8fd0f0', [-0.865, 0.5, 0], [0.02, 0.24, 0.46]); for (const x of [-0.6, 0.35, 0.85]) for (const z of [-0.27, 0.27]) b.cil('#1a1720', [x, 0.17, z - 0.05], [0.17, 0.17, 0.1], [Math.PI / 2, 0, 0]); b.tubo('#c4182a', [[0.0, 0.38, 0], [0.55, 1.05, 0], [1.15, 1.2, 0]], 0.06, 0.045); b.caja('#ffb03a', [-0.55, 0.84, 0], [0.3, 0.1, 0.12], null, true); });
    b.cil('#3a3034', [1.13, 0.78, 0], [0.012, 0.012, 0.42]);
  });
  const coche = pon(pieza(T, (b) => { b.con('liso', () => { b.caja('#e8563f', [0, 0, 0], [0.95, 0.22, 0.46]); b.caja('#e8563f', [-0.04, 0.22, 0], [0.5, 0.18, 0.42]); b.losa('#bfe6ff', [-0.04, 0.25, 0.215], [0.42, 0.12, 0.01]); for (const x of [-0.3, 0.3]) for (const z of [-0.2, 0.2]) b.cil('#1a1720', [x, 0.02, z - 0.04], [0.11, 0.11, 0.08], [Math.PI / 2, 0, 0]); }); }), 1.35, 0.45, 0, 0);
  const quien = pon(pieza(T, (b) => persona(b, { ropa: '#48b06a', pelo: '#3a2418', brazos: 'arriba', triste: true })), 2.2, 0, 0.35, -1.1, 0.92);
  return tic(grupo(T, g, coche, quien, pon(bocadillo(T, ['¡Que eran', 'dos minutos!'], 1.4), 2.0, 1.75, 0.3)), (t) => { coche.rotation.z = 0.32 + Math.sin(t * 2.1) * 0.07; quien.position.y = Math.abs(Math.sin(t * 6)) * 0.1; });
}

/* ---------- Repartidos por el camino ---------- */
export function chupitos(T) {
  const g = pieza(T, (b) => { b.con('madera', () => { b.cil('#7a4a2a', [0, 0, 0], [0.28, 0.32, 0.5]); for (const y of [0.1, 0.36]) b.toro('#4a4248', [0, y + 0.02, 0], [0.315, 0.018], [Math.PI / 2, 0, 0]); }); b.con('liso', () => { b.torno('#2a5a34', [0.08, 0.5, -0.06], [[0, 0], [0.1, 0], [0.1, 0.24], [0.035, 0.34], [0.035, 0.46], [0, 0.46]]); b.losa('#f4efe2', [0.08, 0.58, 0.04], [0.13, 0.11, 0.01]); for (let i = 0; i < 4; i++) { const a = i * 0.7 + 2.4; b.cil('#c9622a', [Math.sin(a) * 0.17, 0.5, Math.cos(a) * -0.17 + 0.02], [0.035, 0.026, 0.08]); } }); });
  g.add(pon(bocadillo(T, ['Ratafia', 'de l’àvia'], 1.05), 0, 1.45, 0)); return g;
}
export function microReto(T) {
  const g = pieza(T, (b) => { b.con('terciopelo', () => b.cil('#a11224', [0, 0, 0], [0.42, 0.46, 0.16])); b.toro('#f0c04a', [0, 0.16, 0], [0.42, 0.025], [Math.PI / 2, 0, 0]); b.cil('#8d9098', [0, 0.16, 0], [0.014, 0.03, 0.78]); b.esf('#22202a', [0, 1.0, 0.03], [0.075, 0.09, 0.075]); b.cil('#22202a', [0, 0.86, 0], [0.04, 0.03, 0.12]); for (let i = 0; i < 6; i++) { const a = (i / 6) * seis; b.esf(LUCES[i % 4], [Math.sin(a) * 0.45, 0.08, Math.cos(a) * 0.45], 0.035, null, true); } });
  const c = pon(cartel(T, 0.95, 0.34, '¡Reto!', { fondo: '#ffe14d', tinta: '#b3122a', borde: '#b3122a', brilla: 0.5 }), 0, 1.42, 0); g.add(c); return tic(g, (t) => { c.rotation.z = Math.sin(t * 3) * 0.08; });
}
export function control(T) {
  const g = pieza(T, (b) => {
    b.con('liso', () => { b.caja('#f4f6fa', [-0.5, 0.12, -0.25], [1.25, 0.26, 0.5]); b.caja('#f4f6fa', [-0.55, 0.38, -0.25], [0.68, 0.22, 0.46]); b.losa('#1f4f9f', [-0.5, 0.2, 0.005], [1.25, 0.08, 0.01]); b.losa('#2a3448', [-0.55, 0.41, -0.015], [0.58, 0.15, 0.01]); for (const x of [-0.9, -0.1]) b.cil('#1a1720', [x, 0.13, -0.04], [0.13, 0.13, 0.08], [Math.PI / 2, 0, 0]); });
    b.en([0.45, 0, 0.1], {}, () => { persona(b, { ropa: '#c9e23a', pantalon: '#1f2f4f', pelo: '#2a1a16', brazos: 'frente' }); b.con('tela', () => { b.cil('#1f2f4f', [0, 0.92, -0.01], [0.17, 0.18, 0.07]); b.losa('#1f2f4f', [0, 0.92, 0.17], [0.24, 0.015, 0.1]); }); b.caja('#22202a', [0, 0.46, 0.31], [0.1, 0.06, 0.12]); b.cil('#ffffff', [0, 0.49, 0.36], [0.014, 0.014, 0.12], [1.57, 0, 0]); });
    for (const x of [-1.2, 0.95]) { b.cono('#ff7a2a', [x, 0, 0.4], [0.11, 0.32]); b.toro('#ffffff', [x, 0.13, 0.4], [0.075, 0.014], [Math.PI / 2, 0, 0]); }
  });
  const az = pieza(T, (b) => b.caja('#3f9aff', [-0.72, 0.6, -0.25], [0.2, 0.07, 0.12], null, true)), ro = pieza(T, (b) => b.caja('#ff4a3a', [-0.42, 0.6, -0.25], [0.2, 0.07, 0.12], null, true)); g.add(az, ro, pon(bocadillo(T, ['Bufi, sisplau'], 1.4), 0.65, 1.5, 0.1));
  return tic(g, (t) => { az.visible = Math.sin(t * 9) > 0; ro.visible = !az.visible; });
}
