// Los dibujos del vestidor. Medidas en «puntos» desde el centro de la cabeza, que
// tiene 30 de radio, con la `y` hacia abajo. Con ellos se hacen tanto el retrato
// plano (retrato.js) como la pieza en 3D (ficha-3d.js), así que siempre se parecen.
const n = (v) => +v.toFixed(2);
export const ovalo = (x, y, a, b = a) => { const k = 0.5523; return `M${n(x - a)} ${n(y)} C${n(x - a)} ${n(y - b * k)} ${n(x - a * k)} ${n(y - b)} ${n(x)} ${n(y - b)} C${n(x + a * k)} ${n(y - b)} ${n(x + a)} ${n(y - b * k)} ${n(x + a)} ${n(y)} C${n(x + a)} ${n(y + b * k)} ${n(x + a * k)} ${n(y + b)} ${n(x)} ${n(y + b)} C${n(x - a * k)} ${n(y + b)} ${n(x - a)} ${n(y + b * k)} ${n(x - a)} ${n(y)} Z`; };
export const corazon = (x, y, s) => `M${n(x)} ${n(y + s)} C${n(x - s * 1.7)} ${n(y - s * 0.1)} ${n(x - s * 0.95)} ${n(y - s * 1.2)} ${n(x)} ${n(y - s * 0.38)} C${n(x + s * 0.95)} ${n(y - s * 1.2)} ${n(x + s * 1.7)} ${n(y - s * 0.1)} ${n(x)} ${n(y + s)} Z`;
const caja = (x, y, w, h) => `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`;
export const estrella = (x, y, r) => `M${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; return `${n(x + Math.cos(a) * q)} ${n(y + Math.sin(a) * q)}`; }).join(' L')} Z`;

/* ---------- Caras: [trazo, relleno, línea, grosor] ---------- */
const TINTA = '#2b0a10';
const ojo = (x, y = -4) => [[ovalo(x, y, 3.7, 5.2), TINTA], [ovalo(x + 1.2, y - 2, 1.3, 1.6), '#ffffff']];
const linea = (d, w = 2.4) => [d, null, TINTA, w];
const MOFLETES = [[ovalo(-17.5, 6.5, 4.6, 3.2), 'rgba(255,70,90,0.38)'], [ovalo(17.5, 6.5, 4.6, 3.2), 'rgba(255,70,90,0.38)']];
const espiral = (x) => { let d = ''; for (let i = 0; i <= 26; i++) { const a = i * 0.62, r = i * 0.24; d += `${i ? 'L' : 'M'}${n(x + Math.cos(a) * r)} ${n(-4 + Math.sin(a) * r)} `; } return d; };
export const DIBUJO_CARA = {
  feliz: [...MOFLETES, ...ojo(-9), ...ojo(9), ['M-10.5 5 C-5 7 5 7 10.5 5 C10 14 5 17.5 0 17.5 C-5 17.5 -10 14 -10.5 5 Z', TINTA], [ovalo(0, 14.2, 5, 2.8), '#ff6b7a']],
  guino: [...MOFLETES, ...ojo(-9), linea('M4.5 -3 Q9.5 -8.5 14.5 -3'), linea('M-7 8 Q2 15.5 10 6'), linea('M-13.5 -13 Q-9 -16 -5 -13', 2)],
  risa: [linea('M-14.5 -7 L-6 -3 L-14 0.5'), linea('M14.5 -7 L6 -3 L14 0.5'), ['M-13 4.5 L13 4.5 C12.5 15 6 19.5 0 19.5 C-6 19.5 -12.5 15 -13 4.5 Z', TINTA], ['M-11.6 4.5 L11.6 4.5 L11 8 L-11 8 Z', '#ffffff'], [ovalo(0, 16, 6, 2.9), '#ff6b7a'], [ovalo(-19.5, 5, 3, 4.4), '#59c8ff'], [ovalo(19.5, 5, 3, 4.4), '#59c8ff']],
  chulo: [...ojo(-9, -3), ...ojo(9, -3), [caja(-14, -10, 10, 5.6), 'rgba(43,10,16,0.32)'], [caja(4, -10, 10, 5.6), 'rgba(43,10,16,0.32)'], linea('M-14.5 -4.2 L-3.8 -4.2'), linea('M3.8 -4.2 L14.5 -4.2'), linea('M-15 -12 L-4 -10.5', 2.8), linea('M4 -13 Q10 -18 15.5 -13', 2.8), linea('M-5 9.5 Q4 12 10.5 5')],
  amor: [...MOFLETES, [corazon(-9.5, -4.5, 6.4), '#e8173c'], [corazon(9.5, -4.5, 6.4), '#e8173c'], ['M-9 6 C-4 8 4 8 9 6 C8 14 4 16.5 0 16.5 C-4 16.5 -8 14 -9 6 Z', TINTA], [ovalo(0, 13.6, 4.2, 2.3), '#ff6b7a']],
  pillo: [...MOFLETES, linea('M-14 -2.5 Q-9 -8.5 -4 -2.5'), ...ojo(9), linea('M-9 5.5 Q0 11 9 5.5'), ['M-1 8.2 L7.6 6.6 C9.5 12.5 8 17.5 4 17.5 C0 17.5 -1.6 13 -1 8.2 Z', '#ff5c78', TINTA, 1.2], ['M3.2 8.6 L3.8 13', null, '#c22d4c', 1.2]],
  susto: [[ovalo(-9.5, -4, 6.6, 7.6), '#ffffff', TINTA, 1.6], [ovalo(9.5, -4, 6.6, 7.6), '#ffffff', TINTA, 1.6], [ovalo(-9, -3.4, 2, 2.4), TINTA], [ovalo(9, -3.4, 2, 2.4), TINTA], linea('M-16 -15.5 Q-10.5 -19.5 -5.5 -16.5'), linea('M16 -15.5 Q10.5 -19.5 5.5 -16.5'), [ovalo(0, 12, 4.8, 6), TINTA]],
  mareo: [[ovalo(-17.5, 7, 6, 4), 'rgba(255,50,70,0.55)'], [ovalo(17.5, 7, 6, 4), 'rgba(255,50,70,0.55)'], linea(espiral(-9.5), 1.7), linea(espiral(9.5), 1.7), linea('M-10 11.5 Q-6.5 7.5 -3 11.5 Q0.5 15.5 4 11.5 Q7 8 10 11.5')],
};

/* ---------- Lo que se pone en la cara: piezas que se curvan sobre la cabeza ---------- */
// `t`: trazo; `h`: agujeros; `c`: color ('acento' = el de cada uno); `g`: grosor; `s`: cuánto sobresale; `m`: material
const LENTE = 'M-20.5 -11 L-2.6 -11 C-1.8 1 -5 7 -11.5 7 C-18.4 7 -21.6 1 -20.5 -11 Z', LENTE2 = 'M20.5 -11 L2.6 -11 C1.8 1 5 7 11.5 7 C18.4 7 21.6 1 20.5 -11 Z';
export const DIBUJO_GAFAS = {
  sol: [{ t: LENTE, c: '#1a0d14', g: 1.6, s: 2, m: 'cristal' }, { t: LENTE2, c: '#1a0d14', g: 1.6, s: 2, m: 'cristal' }, { t: caja(-24, -13, 48, 3.2), c: 'acento', g: 2.4, s: 2 }],
  corazon: [{ t: corazon(-10.8, -3.4, 9), c: '#ff2f6d', g: 1.8, s: 2, m: 'cristal' }, { t: corazon(10.8, -3.4, 9), c: '#ff2f6d', g: 1.8, s: 2, m: 'cristal' }, { t: caja(-4, -8.4, 8, 2.4), c: '#ffd0de', g: 2, s: 2 }],
  pixel: [{ t: 'M-24 -10 L24 -10 L24 -7 L21 -7 L21 -4 L18 -4 L18 -1 L15 -1 L15 2 L6 2 L6 -1 L3 -1 L3 -7 L-3 -7 L-3 -1 L-6 -1 L-6 2 L-15 2 L-15 -1 L-18 -1 L-18 -4 L-21 -4 L-21 -7 L-24 -7 Z', c: '#0c0709', g: 1.4, s: 2 }, ...[[-15, -7], [-12, -4], [-9, -7], [9, -7], [12, -4], [6, -4]].map(([x, y]) => ({ t: caja(x, y, 3, 3), c: '#ffffff', g: 0.5, s: 3.5 }))],
  antifaz: [{ t: 'M-26 -13 C-14 -15 -6 -11 0 -9 C6 -11 14 -15 26 -13 C27 -2 20 5 12 4 C6 3 4 0 0 0 C-4 0 -6 3 -12 4 C-20 5 -27 -2 -26 -13 Z', h: [ovalo(-10, -4.4, 5.2, 4.4), ovalo(10, -4.4, 5.2, 4.4)], c: 'acento', g: 1.6, s: 1.6 }],
  bigote: [{ t: 'M0 4.5 C-4 1.5 -10 2.5 -13.5 7.5 C-16.5 11 -20.5 10 -22 6 C-23 13.5 -14 18 -7 15 C-3.5 13.5 -1.2 11.5 0 9.5 C1.2 11.5 3.5 13.5 7 15 C14 18 23 13.5 22 6 C20.5 10 16.5 11 13.5 7.5 C10 2.5 4 1.5 0 4.5 Z', c: '#3a1a10', g: 3, s: 1.4 }],
  payaso: [{ bola: [0, 1.5, 7], c: '#f0142e' }],
  parche: [{ t: 'M-18 -11 L-2.6 -9.4 C-2 2 -6 6 -10.4 6 C-16 6 -19 0 -18 -11 Z', c: '#170c10', g: 1.6, s: 2 }, { cinta: [-13, -4], c: '#170c10' }],
};

/* ---------- Gorros, solo para el retrato: `atras` va detrás de la cabeza ---------- */
export const DIBUJO_GORRO = {
  fiesta: [['M-15 -24 L0 -63 L15 -24 Q0 -18.5 -15 -24 Z', 'acento'], ['M-11.6 -33 L11.6 -33 L13.6 -27.6 L-13.6 -27.6 Z', '#fff3dc'], ['M-7.6 -43.4 L7.6 -43.4 L9.7 -38 L-9.7 -38 Z', '#fff3dc'], ['M-3.6 -53.6 L3.6 -53.6 L5.6 -48.4 L-5.6 -48.4 Z', '#fff3dc'], [ovalo(0, -63, 5), '#f6c453']],
  barretina: [['M-25 -17 C-31 -46 0 -62 22 -45 C35 -35 40 -22 34 -8 C31 -3 24 -4 25 -10 C26 -17 24 -22 20 -26 L25 -17 Z', '#d3142c'], ['M-26.4 -10 Q0 -25 26.4 -10 L24.6 -19.6 Q0 -34 -24.6 -19.6 Z', '#1b0f14']],
  noel: [['M-25 -17 C-28 -46 4 -62 24 -46 C35 -37 38 -24 35 -12 L27 -13 C28 -20 25 -25 21 -27 L25 -17 Z', '#d3142c'], ['M-28 -10 Q0 -26 28 -10 L27 -20.5 Q0 -37 -27 -20.5 Z', '#fffaf0'], [ovalo(31, -8, 6.4), '#fffaf0']],
  corona: [['M-19 -21 L-22.5 -46 L-11 -34 L0 -51 L11 -34 L22.5 -46 L19 -21 Q0 -15.5 -19 -21 Z', '#f6c453'], [ovalo(-10.5, -26, 2.6), '#e8173c'], [ovalo(0, -25, 3), '#2f7fe0'], [ovalo(10.5, -26, 2.6), '#e8173c'], [ovalo(-22.5, -47, 2.6), '#fff3dc'], [ovalo(0, -52, 2.6), '#fff3dc'], [ovalo(22.5, -47, 2.6), '#fff3dc']],
  chistera: [['M-15.5 -24 L-18 -58 Q0 -63 18 -58 L15.5 -24 Z', '#26161c'], ['M-16.2 -33 L16.2 -33 L15.5 -25 L-15.5 -25 Z', 'acento'], [ovalo(0, -23.5, 27, 5.6), '#26161c']],
  diablo: { atras: [['M-24 -14 C-33 -26 -30 -42 -20 -49 C-23 -38 -18 -31 -9 -26 Z', '#d3142c'], ['M24 -14 C33 -26 30 -42 20 -49 C23 -38 18 -31 9 -26 Z', '#d3142c']] },
  gato: { atras: [['M-27 -8 L-25 -45 L-4 -27 Z', 'color'], ['M27 -8 L25 -45 L4 -27 Z', 'color'], ['M-23 -19 L-22 -38 L-10 -27 Z', '#ff9fb8'], ['M23 -19 L22 -38 L10 -27 Z', '#ff9fb8']] },
  aureola: [[ovalo(0, -42, 19, 5.6), null, '#c98a14', 6], [ovalo(0, -42, 19, 5.6), null, '#ffe27a', 3.6]],
  corcho: [['M-9.5 -24 L-9.5 -40 C-17 -43 -16 -57 0 -58.5 C16 -57 17 -43 9.5 -40 L9.5 -24 Q0 -21 -9.5 -24 Z', '#d9ab6c'], ['M-10 -37 Q0 -33.6 10 -37', null, '#8a5c28', 1.8], ['M-13 -49 Q0 -44.6 13 -49 M0 -58 L0 -35', null, '#cfd6df', 1.7]],
  cascos: { atras: [['M-31 -2 C-33 -46 33 -46 31 -2', null, '#26161c', 6.4]], delante: [[ovalo(-30, 1, 6.6, 10.4), 'acento'], [ovalo(30, 1, 6.6, 10.4), 'acento']] },
};

/* ---------- Lo que se pone al cuello (el cuello está en y = 27) ---------- */
export const DIBUJO_CUELLO = {
  pajarita: [['M0 28 C-5 22 -13 20 -16 21 L-16 37 C-12 37 -5 34 0 30 C5 34 12 37 16 37 L16 21 C13 20 5 22 0 28 Z', 'acento'], [ovalo(0, 29, 3.8, 4.4), 'acento', 'rgba(38,6,12,0.35)', 1.2]],
  corbata: [['M-4.6 27 L4.6 27 L3 33.4 L7 53 L0 61 L-7 53 L-3 33.4 Z', 'acento'], ['M-3 33.4 L3 33.4', null, 'rgba(38,6,12,0.4)', 1.4]],
  bufanda: [['M6 30 L15 29 L18 55 L8.4 56.4 Z', 'acento'], ['M-17 25 Q0 34 17 25 L17.6 32.6 Q0 43 -17.6 32.6 Z', 'acento', 'rgba(38,6,12,0.28)', 1.1], ['M8.6 50.5 L17.4 49.3', null, '#fff3dc', 2.4]],
  capa: { atras: [['M-12 27 C-22 40 -30 56 -33 69 Q0 76 33 69 C30 56 22 40 12 27 Z', 'acento']], delante: [[ovalo(-8.4, 29, 2.8), '#f6c453'], [ovalo(8.4, 29, 2.8), '#f6c453']] },
  medalla: [['M-11 26 L0 42 L11 26', null, '#c41127', 3.6], [ovalo(0, 45.5, 6.6), '#f6c453', '#a8691a', 1.4], [estrella(0, 45.5, 3.7), '#a8691a']],
  uvas: Array.from({ length: 12 }, (_, i) => { const a = ((i + 0.5) / 12) * Math.PI; return [ovalo(-Math.cos(a) * 17, 26 + Math.sin(a) * 10, 3.4), '#a6cc38', 'rgba(60,85,10,0.55)', 0.8]; }),
  espumillon: [...Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [estrella(-Math.cos(a) * 17, 26 + Math.sin(a) * 8, 5.6), i % 2 ? 'acento' : '#fff3dc']; })],
};

/* ---------- Cuerpos: perfil [radio, altura] de cada pieza torneada ---------- */
export const PERFIL = {
  peon: [[0, 0], [0.33, 0], [0.36, 0.05], [0.33, 0.12], [0.22, 0.24], [0.15, 0.42], [0.14, 0.52], [0.19, 0.57], [0, 0.6]],
  persona: [[0, 0.13], [0.17, 0.13], [0.24, 0.19], [0.26, 0.3], [0.23, 0.42], [0.15, 0.54], [0.1, 0.58], [0, 0.6]],
  campana: [[0, 0], [0.38, 0], [0.4, 0.05], [0.33, 0.12], [0.28, 0.24], [0.26, 0.38], [0.21, 0.5], [0.11, 0.57], [0, 0.6]],
  botella: [[0, 0], [0.27, 0], [0.3, 0.04], [0.3, 0.29], [0.26, 0.38], [0.15, 0.47], [0.125, 0.54], [0.15, 0.57], [0, 0.6]],
  copa: [[0, 0], [0.31, 0], [0.29, 0.04], [0.07, 0.09], [0.055, 0.19], [0.16, 0.26], [0.27, 0.38], [0.31, 0.55], [0.27, 0.56], [0, 0.56]],
  cohete: [[0, 0.05], [0.15, 0.05], [0.21, 0.12], [0.27, 0.27], [0.265, 0.4], [0.2, 0.52], [0.12, 0.58], [0, 0.6]],
  fantasma: [[0, 0], [0.37, 0], [0.35, 0.06], [0.32, 0.16], [0.27, 0.32], [0.21, 0.48], [0.12, 0.58], [0, 0.6]],
  tio: [[0, 0.1], [0.12, 0.11], [0.2, 0.16], [0.24, 0.24], [0.255, 0.32], [0.24, 0.4], [0.2, 0.48], [0.12, 0.53], [0, 0.54]],
};
// Piezas sueltas del cuerpo en el retrato (en 3D se hacen aparte).
export const EXTRA_CUERPO = {
  persona: { atras: [['M-13 36 C-25 34 -31 28 -30 20', null, 'color', 8], ['M13 36 C25 34 31 28 30 20', null, 'color', 8], [ovalo(-30, 18, 5.4), '#fff3dc'], [ovalo(30, 18, 5.4), '#fff3dc'], [ovalo(-9.5, 64, 9, 5.4), '#3a1a22'], [ovalo(9.5, 64, 9, 5.4), '#3a1a22']] },
  botella: { delante: [['M-14 47 L14 47 L14 60 L-14 60 Z', '#fff3dc'], [estrella(0, 53.5, 5), 'acento']] },
  cohete: { atras: [['M-15 46 L-30 66 L-13 62 Z', 'acento'], ['M15 46 L30 66 L13 62 Z', 'acento']], delante: [[ovalo(0, 44, 7), '#bfe9ff', 'acento', 3]] },
  tio: { atras: [['M-13 54 L-17 69', null, '#7a4a26', 6], ['M13 54 L17 69', null, '#7a4a26', 6]], delante: [['M-20 41 C-21 27 21 27 20 41 C14 37 -14 37 -20 41 Z', 'acento']] },
  copa: { delante: [['M-19 40 Q0 36 19 40', null, 'rgba(255,255,255,0.7)', 1.6]] },
};

/* ---------- Estampados: un azulejo de 16 × 16 que se repite. El quinto dato es la opacidad ---------- */
export const ESTAMPADO = {
  rayas: [[caja(0, 0, 16, 7), 'acento']],
  listas: [[caja(0, 0, 7, 16), 'acento']],
  lunares: [[ovalo(4, 4, 3), 'acento'], [ovalo(12, 12, 3), 'acento']],
  cuadros: [[caja(0, 0, 8, 16), 'acento', null, 0, 0.55], [caja(0, 0, 16, 8), 'acento', null, 0, 0.55]],
  estrellas: [[estrella(4, 4, 4), 'acento'], [estrella(12, 12, 4), 'acento']],
  corazones: [[corazon(4, 4, 3.4), 'acento'], [corazon(12, 12, 3.4), 'acento']],
  zigzag: [['M-4 12 L4 4 L12 12 L20 4', null, 'acento', 4]],
};
