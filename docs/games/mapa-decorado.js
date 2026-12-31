// Qué hay en cada rincón del mapa. Para añadir algo: `pon(figura, x, z, giro, tamaño)`.
// Los tramos del camino pasan por z≈7,5 (abajo), z≈0,5 (en medio) y z≈−6,7 (arriba).
import { glowTexture } from '../tres.js';
import { letra } from '../piezas.js';
import { azar, MAR } from './mapa-terreno.js';
import * as C from './mapa-catalunya.js';
import * as F from './mapa-figuras.js';
import * as M from './mapa-festa.js';
import { ARTE, escaneado } from './mapa-material.js';
import { RULETA, ZONAS } from './tablero-datos.js';

// Lleva a un vídeo musical muy conocido. Si alguien lo escanea, es culpa suya.
const QR = ['11111110001011001101101111111', '10000010100010111101101000001', '10111010001001101001001011101', '10111010001011110111101011101', '10111010110010100001001011101', '10000010010101000011001000001', '11111110101010101010101111111', '00000000010001101111100000000', '10101010000100110100000010010', '00000100011100110100001001001', '01010011101001000100011010111', '01100100000100010110100000010', '00010011100010001000001101011', '11101100011001011010111001001', '11001110111000111010010111011', '00001001010101101101011001010', '00001010110010110100011101011', '01111101110010110101111001101', '10011010001011000110101100011', '01000000101010010111111011010', '10011111111100001000111110000', '00000000101101011111100010111', '11111110001100111011101011011', '10000010010111101110100011010', '10111010101110110010111110010', '10111010000111110000100110100', '10111010100011000101000111001', '10000010001100010001100000010', '11111110100100001000111001011'];

export function crearDecorado(T, camino, mapa) {
  const g = new T.Group();
  const S = (x, z) => camino.suelo(x, z);
  const vivos = []; // figuras con movimiento propio
  const paradas = {}; // tipo de casilla -> su decorado
  const pon = (f, x, z, giro = 0, s = 1, y = null) => {
    f.position.set(x, y ?? S(x, z), z); f.rotation.y = giro; f.scale.setScalar(s);
    const caja = new T.Group(); caja.add(f); g.add(caja);
    if (f.userData.tick) {
      // Si la propia figura se mueve o gira, se envuelve para no perder su sitio.
      const sitio = new T.Group(); sitio.position.copy(f.position); sitio.rotation.copy(f.rotation); sitio.scale.copy(f.scale);
      f.position.set(0, 0, 0); f.rotation.set(0, 0, 0); f.scale.setScalar(1); sitio.add(f); caja.add(sitio); vivos.push(f.userData.tick);
      sitio.userData.base = s; return sitio;
    }
    f.userData.base = s;
    return f;
  };
  // Objeto escaneado de la realidad, apoyado en el suelo.
  const real = (nombre, talla, x, z, giro = 0, op = {}) => pon(escaneado(T, nombre, talla, op), x, z, giro, 1, op.y ?? null);
  const alto = (n, talla) => { const c = ARTE.modelos[n].caja; return (talla * (c[4] - c[1])) / Math.max(c[3] - c[0], c[4] - c[1], c[5] - c[2]); };
  const parada = (tipo, o) => { paradas[tipo] = o; return o; };
  const cartelito = (texto, w, op = {}) => { const o = F.pieza(T, (b) => { b.cil('#7a5230', [0, -0.2, -0.03], [0.035, 0.045, 0.8]); b.caja('#8a5f38', [0, 0.42, 0], [w + 0.08, 0.42, 0.05]); }); const c = F.cartel(T, w, 0.36, texto, { fondo: '#fff6e1', ...op }); c.position.set(0, 0.63, 0.03); o.add(c); return o; };
  // Lo que no se mueve se funde en una malla por zona.
  const fijo = (fn) => g.add(F.pieza(T, fn));
  const faros = [];
  const en = (b, fn, x, z, ...r) => { if (fn === F.farola) faros.push([x, S(x, z) + 1.36 * (r[0] ?? 1), z]); return fn(b, x, S(x, z), z, ...r); };

  /* ---------- 1. El poble ---------- */
  fijo((b) => {
    en(b, C.masia, -14.35, 5.35, { giro: 0.4, s: 1.12, era: true }); en(b, C.masia, -7.0, 5.0, { giro: -0.08, s: 0.98, w: 1.5, hoja: '#7a3a2a', color: '#d0b890' }); en(b, C.masia, -5.35, 4.75, { giro: 0.06, s: 0.86, w: 1.35, h: 1.2, muro: 'yeso', color: '#dcc49a', hoja: '#3f5f7a', hiedra: false });
    en(b, C.romanica, -11.55, 4.9, 0.95);
    for (const [x, z, s] of [[-16.6, 7.5, 1], [-16.4, 10.2, 1.05], [-14.7, 11.2, 0.95], [-16.7, 5.2, 0.9], [-1.3, 11.0, 0.95], [-5.6, 11.3, 0.9]]) en(b, F.olivo, x, z, s);
    for (const [x, z, s] of [[-9.85, 4.9, 0.95], [-3.75, 4.85, 0.95], [-12.95, 4.55, 0.85], [-0.75, 4.5, 0.85]]) en(b, F.arbol, x, z, s);
    // Talanqueras del encierro
    for (let i = 0; i < 3; i++) { const x = -1.35 + i * 0.75, z = 6.05; b.en([x, S(x, z), z], {}, () => { b.cil('#a8743f', [0, -0.1, 0], [0.04, 0.045, 0.6]); if (i < 2) for (const y of [0.2, 0.42]) b.caja('#c08f5c', [0.375, y, 0], [0.75, 0.07, 0.04]); }); }
    for (const x of [-10.35, -6.2, -3.0]) en(b, F.farola, x, 6.1, 0.95);
    // Muro de piedra seca al borde del prado
    b.con('piedra', () => { for (let i = 0; i < 13; i++) { const x = -13.4 + i * 0.42, z = 11.35 + Math.sin(i * 0.5) * 0.12; b.caja(['#b59d78', '#a58d6a', '#c2ab86'][i % 3], [x, S(x, z) - 0.1, z], [0.44, 0.4 + (i % 2) * 0.05, 0.26], [0, Math.sin(i) * 0.1, 0]); } });
  });
  parada('llama', pon(F.llama(T), -9.0, 5.75, 0.35, 1.02)); pon(F.bocadillo(T, 'OLA K ASE', 1.3), -8.3, 5.75, 0, 0.95, S(-9, 5.7) + 1.7);
  parada('emosido', pon(F.pared(T, 'EMOSIDO ENGAÑADO', { w: 2.2 }), -4.5, 6.45, 0.08, 1.02));
  parada('tio', pon(C.tio(T), -7.4, 9.75, 0.5, 0.92)); parada('caganer', pon(C.caganer(T), -2.35, 6.05, -0.15, 0.98));
  parada('vaquilla', pon(F.vaquilla(T), 0.35, 5.3, -0.55, 1));
  parada('castell', pon(C.castellers(T), -11.0, 10.35, 0.2, 0.86));
  pon(F.abuela(T, ['¿Que has menjat', 'bé, fill meu?']), -12.95, 5.95, 0.15, 0.95);
  pon(C.valla(T), -15.7, 2.7, 0.3, 1.05);
  // Dos sillas de plástico y mucha nostalgia
  real('plastic_monobloc_chair_01', 0.72, -4.1, 10.1, 0.55); real('plastic_monobloc_chair_01', 0.72, -3.1, 10.1, -0.55); real('garden_gnome', 0.62, -15.15, 7.0, 0.5); real('wine_barrel_01', 0.55, -12.95, 7.0, 0.2, { y: S(-8.1, 5.6) }); real('wine_barrel_01', 0.55, -8.0, 5.65, 0.4);
  pon(cartelito('Debí comer más uvas', 1.7), -3.6, 10.95); pon(cartelito('Aquí no hay cobertura', 1.7), -15.2, 9.6, 0.25);

  /* ---------- 2. La Costa Brava de las tentaciones ---------- */
  fijo((b) => {
    for (const [x, z, s, i] of [[6.2, 9.0, 0.95, 0.12], [1.2, 9.7, 0.95, 0.24], [15.2, 10.1, 1.05, 0.2]]) en(b, F.palmera, x, z, s, i);
    for (const [x, z, s, i] of [[2.5, 5.3, 1.05, 0.3], [7.0, 4.75, 1.15, 0.24], [13.4, 4.0, 1, 0.3]]) en(b, F.pinonero, x, z, s, i);
    en(b, C.casaCosta, 5.55, 4.7, { giro: 0.05 }); en(b, C.casaCosta, 9.95, 4.6, { giro: 0.06, h: 1.45, w: 1.0 }); en(b, C.casaCosta, 11.05, 4.7, { giro: -0.06, hoja: '#2f7f8f' }); en(b, C.casaCosta, 12.0, 4.4, { giro: -0.12, h: 1.35, w: 0.85, hoja: '#b3523a', color: '#ecd9b8' });
    en(b, F.sombrilla, 7.0, 10.1, '#c4453a', '#f4ead2', 0.86); en(b, F.sombrilla, 10.3, 10.0, '#2f7fa8', '#f4ead2', 0.86); en(b, F.sombrilla, 2.3, 10.0, '#d99a2a', '#f4ead2', 0.84);
    en(b, F.toalla, 7.9, 9.6, '#2f9a90', 0.15); en(b, F.toalla, 8.55, 9.65, '#d9709a', 0.05); en(b, F.toalla, 9.2, 9.65, '#d99a2a', -0.05); en(b, F.toalla, 10.95, 9.45, '#6a4fa0', -0.2);
    en(b, C.barca, 13.9, 9.7, 0.7, '#2f6fa8', 1.05); en(b, C.barca, 3.2, 10.55, 0.25, '#a83a2a', 0.95);
    b.en([5.3, S(5.3, 9.9), 9.9], {}, () => b.con('arena', () => { b.caja('#d8b67c', [0, 0, 0], [0.6, 0.22, 0.5]); for (const x of [-0.26, 0.26]) for (const z of [-0.2, 0.2]) { b.cil('#d8b67c', [x, 0, z], [0.1, 0.12, 0.36]); b.cono('#cda76a', [x, 0.36, z], [0.12, 0.16]); } }));
    F.flotador(b, 5.4, MAR + 0.02, 12.6, 0.5);
    b.en([10.7, S(10.7, 9.75), 9.75], { giro: 0.35, escala: 0.95 }, () => F.excavadora(b));
    for (const x of [3.1, 5.0]) { const y = S(x, 5.95); b.cil('#7a5230', [x, y, 5.95], [0.035, 0.045, 0.75]); b.esf('#ff9a2e', [x, y + 0.86, 5.95], [0.08, 0.14, 0.08], null, true); b.esf('#ffe14d', [x, y + 0.82, 5.97], [0.05, 0.08, 0.06], null, true); }
  });
  parada('montoya', pon(F.presentadora(T), 4.1, 5.9, 0, 1.05)); pon(F.corredor(T), 4.3, 9.35, 0, 0.9); parada('sardana', pon(C.sardana(T), 15.2, 5.25, 0, 0.82));
  real('rubber_duck_toy', 1.5, 9.3, 12.9, -0.5, { y: MAR - 0.12 }); real('ocean_buoy', 1.9, 1.6, 13.1, 0.4, { y: MAR - 0.5 }); real('lifebuoy', 0.62, 6.55, 5.6, 0.2);
  // Rocas de la costa
  for (const [n, t, x, z, g] of [['namaqualand_boulder_03', 2.6, 17.3, 12.9, 0.4], ['namaqualand_boulder_02', 2.1, 0.3, 11.9, 1.2], ['namaqualand_boulder_05', 1.5, -2.2, 12.5, 2.4], ['namaqualand_boulder_03', 2.4, -17.9, 9.6, 2.0], ['namaqualand_boulder_02', 1.7, -9.3, 12.7, 0.2], ['namaqualand_boulder_05', 1.2, 15.6, 11.6, 0.9], ['namaqualand_boulder_05', 1.6, -18.1, 2.0, 1.9], ['namaqualand_boulder_02', 1.9, 19.6, -4.9, 1.0], ['namaqualand_boulder_03', 2.5, 32.4, 1.0, 2.6], ['namaqualand_boulder_02', 2.2, 31.8, 9.6, 0.6], ['namaqualand_boulder_05', 1.6, 24.4, 13.3, 1.9], ['namaqualand_boulder_03', 2.2, 27.6, -5.0, 0.2]]) real(n, t, x, z, g, { y: MAR - 0.35, tinte: '#c9b6a2' });
  parada('capibara', pon(F.capibaras(T), 8.55, 5.35, 0, 0.95));
  parada('barco', pon(F.barco(T), 14.2, 13.2, 0.12, 1, MAR + 0.1));
  pon(cartelito(['Reservado', ['desde las 6:00', 0.8, '#b3122a']], 1.25), 9.3, 10.35, -0.1);

  /* ---------- 3. El barrio del súper ---------- */
  fijo((b) => {
    for (const x of [13.9, 10.0, 7.4]) en(b, F.farola, x, -0.95, 1.1);
    en(b, F.patinete, 6.9, 2.4, 0.5, true); en(b, F.patinete, 7.35, 2.75, -0.4); en(b, F.patinete, 2.7, 2.5, 1.9, true);
    // Torre de la luz con velas por si acaso
    b.en([4.5, S(4.5, -1.6), -1.6], {}, () => { for (const s of [-1, 1]) for (const k of [-1, 1]) b.cil('#8f8fa8', [s * 0.38, -0.1, k * 0.38], [0.025, 0.035, 2.5], [-k * 0.13, 0, s * 0.13], false, 6); for (const [y, w] of [[0.7, 0.62], [1.35, 0.46], [2.0, 0.3]]) { b.caja('#8f8fa8', [0, y, 0], [w, 0.04, w]); } b.caja('#8f8fa8', [0, 2.05, 0], [1.6, 0.05, 0.06]); b.caja('#8f8fa8', [0, 1.6, 0], [1.2, 0.05, 0.06]); for (const x of [-0.75, 0.75, -0.55, 0.55]) b.cil('#6fe0ff', [x, Math.abs(x) > 0.6 ? 1.88 : 1.43, 0], [0.04, 0.04, 0.18], null, true); for (let i = 0; i < 5; i++) { const x = -0.6 + i * 0.3; b.cil('#fff6e1', [x, 0, 0.75], [0.055, 0.06, 0.2 + (i % 2) * 0.1]); b.esf('#ffb03a', [x, 0.29 + (i % 2) * 0.1, 0.75], [0.03, 0.06, 0.03], null, true); } });
    for (const [x, z] of [[8.3, 2.75], [3.9, 2.9]]) { b.con('sillar', () => b.caja('#c4bbab', [x, S(x, z) - 0.05, z], [0.5, 0.2, 0.5])); en(b, F.arbol, x, z, 0.72); }
  });
  fijo((b) => { [[14.75, -2.2, 1.25, 4, '#d9b48c', 0.8], [9.75, -2.65, 1.25, 4, '#c98f74', 0.76], [7.65, -2.7, 1.25, 5, '#d8c4a0', 0.76], [3.2, -2.7, 1.25, 4, '#b9a88a', 0.76], [-0.3, -2.7, 1.25, 4, '#d6a889', 0.76]].forEach(([x, z, w, pisos, color, s], i) => en(b, C.eixample, x, z, { w, pisos, color, s, semilla: i * 4 + 2, tienda: ['#7a1f2a', '#2f5f4a', '#3a4a7a'][i % 3] })); });
  pon(F.supermercado(T), 12.2, -1.75, -0.05, 0.92); parada('pina', pon(F.carros(T), 10.1, 2.25, 0, 0.9));
  pon(F.papelHigienico(T), 14.4, 2.85, -0.15, 0.78); pon(F.puestoTurron(T), 12.3, 2.75, 0, 0.78);
  parada('calcots', pon(C.calcotada(T), 8.35, -1.35, 0, 0.92)); parada('peatge', pon(C.peatge(T), 5.15, 3.1, -0.12, 0.56)); real('metal_trash_can', 0.8, 2.2, 2.6, 0.3); real('boombox', 0.42, 3.05, 2.35, -0.3); pon(F.kissCam(T), 6.2, -1.95, 0.05, 0.86);
  parada('apagon', pon(F.bocadillo(T, ['¿A ti también se', 'te ha ido la luz?'], 1.7), 4.75, -1.5, 0, 0.95, S(4.5, -1.6) + 2.75));
  parada('premio', pon(F.vallaQR(T, QR), 1.45, -1.55, 0.02, 0.95)); pon(F.seisSiete(T), 2.95, -1.3, 0, 0.8);

  /* ---------- 4. El museo de internet ---------- */
  pon(F.museo(T), -5.7, -2.35, 0, 0.92); parada('ladrones', pon(F.robo(T), -5.9, -0.85, 0, 0.82));
  parada('restauracion', pon(F.cuadroRestaurado(T), -2.75, -1.1, 0.06, 0.95));
  parada('estoncs', pon(F.estoncs(T), -9.45, -1.8, 0.08, 0.98)); parada('gato', pon(F.gatoGira(T), -11.55, -2.05, 0.1, 1.05));
  pon(F.perro(T), -7.5, -1.3, 0.05, 0.82); parada('error', pon(C.error404(T), -12.5, 1.5, 0.25, 0.62)); real('ClassicConsole_01', 1.2, -7.6, 2.4, 0.15); real('marble_bust_01', 0.75, -3.35, 2.45, 0.1, { y: S(-3.35, 2.45) + 0.36 }); real('WetFloorSign_01', 0.5, -4.2, -0.95, 0.4); real('Television_01', 0.62, -7.6, 2.42, 0.1, { y: S(-7.6, 2.4) + alto('ClassicConsole_01', 1.2) - 0.01 }); real('Camera_01', 0.42, -5.0, 2.45, 0.4, { y: S(-5, 2.45) + 0.36 }); pon(F.brainrot(T), -15.4, -0.3, 0.45, 0.88);
  const polvoron = F.gatoPolvoron(T); polvoron.scale.setScalar(0.85); g.add(polvoron); vivos.push(polvoron.userData.tick);
  fijo((b) => {
    // Pedestales con reliquias: el cursor, el router y el pollo de goma
    b.en([-1.0, S(-1.0, 2.4), 2.4], {}, () => { b.cil('#ffffff', [0, 0, 0], [0.24, 0.28, 0.4]); b.cono('#1a1722', [0.02, 0.45, 0], [0.14, 0.32], [0, 0, 0.5], false, 3); });
    b.con('liso', () => { for (const x of [-3.35, -5.0]) b.caja('#ece4d8', [x, S(x, 2.45) - 0.05, 2.45], [0.5, 0.41, 0.42]); });
    for (const x of [-1.6, -7.2, -10.6]) en(b, F.farola, x, x < -10 ? 1.4 : 2.0, 0.6, '#6a2fc0');
  });
  pon(cartelito('No tocar (ya está roto)', 1.75), -9.0, 2.55, 0);

  /* ---------- La Festa Major, en la península ---------- */
  fijo((b) => {
    for (const [x, z, s] of [[19.6, 4.75, 0.95], [24.2, 4.6, 0.85], [31.0, 3.4, 0.9], [30.9, 8.9, 0.95], [16.3, 10.9, 0.8]]) en(b, F.arbol, x, z, s);
    for (const [x, z, l, g] of [[18.2, 9.35, 2.7, 0.03]]) M.taula(b, x, S(x, z), z, l, g);
    for (const [x, z] of [[17.0, 6.15], [22.0, 6.5], [26.4, 5.5], [30.0, 6.6]]) en(b, F.farola, x, z, 1.05);
    en(b, C.masia, 26.4, 4.35, { giro: -0.1, s: 0.86, w: 1.5, muro: 'yeso', color: '#e0c49a', hoja: '#a83a3a' });
    // Gente cenando y banderitas de lado a lado
    for (const [x, z, g, c] of [[17.5, 9.95, Math.PI, '#c4182a'], [18.4, 9.98, Math.PI, '#2f7fa8'], [19.3, 9.95, 2.9, '#e0a020'], [17.9, 8.72, 0, '#48b06a'], [18.9, 8.72, 0.2, '#8a3fd6']]) b.en([x, S(x, z), z], { giro: g, escala: 0.85 }, () => F.persona(b, { ropa: c, brazos: 'frente', basto: true, melena: z < 9.5 }));
    const tira = (a, c, n) => { const p = []; for (let i = 0; i <= n; i++) { const k = i / n; p.push([a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k - Math.sin(k * Math.PI) * 0.45, a[2] + (c[2] - a[2]) * k]); } b.tubo('#3a2430', p, 0.012, 0.012, { n: 4 }); p.forEach((q, i) => { if (i && i < n) b.cono(['#c4182a', '#f0c04a', '#2f7fa8', '#48b06a', '#ff5fb7'][i % 5], [q[0], q[1], q[2]], [0.09, 0.2], [Math.PI, 0, 0], false, 3); }); };
    for (const [x0, x1] of [[16.9, 20.6], [21.9, 27.4]]) { for (const [x, z] of [[x0, 6.35], [x1, 9.4]]) b.cil('#8a4a26', [x, S(x, z) - 0.1, z], [0.035, 0.05, 2.75]); tira([x0, S(x0, 6.35) + 2.6, 6.35], [x1, S(x1, 9.4) + 2.6, 9.4], 18); }
  });
  parada('barra', pon(M.barra(T), 18.0, 5.15, 0.05, 0.95)); parada('gegants', pon(M.gegants(T), 20.75, 5.75, 0, 0.92)); pon(M.escenario(T), 22.75, 5.15, -0.05, 0.86); parada('xinxin', pon(M.xinxin(T), 23.9, 9.35, 0, 0.98)); pon(M.foguera(T), 21.3, 10.5, 0, 0.95);
  parada('aigua', pon(M.aigua(T), 26.5, 9.0, 0, 0.98)); parada('ruleta', pon(M.ruleta(T, RULETA), 29.35, 7.75, -0.5, 0.98)); parada('resaca', pon(M.resaca(T), 30.35, 5.35, -0.5, 0.95)); pon(F.publico(T, 14, 2.3, 0.8), 22.7, 6.55, 3.14, 0.9);
  pon(cartelito('Aparcament festa: ple', 1.75), 16.2, 9.3, 0.1);

  /* ---------- La Fira ---------- */
  parada('russa', pon(M.russa(T), 26.3, -1.95, 0, 0.9)); parada('cotxes', pon(M.cotxes(T), 24.95, 3.2, 0, 0.62)); parada('tunel', pon(M.tunel(T), 22.0, -1.55, 0.05, 0.98)); parada('noria', pon(M.noria(T), 18.9, -2.35, 0.1, 0.98)); parada('grua', pon(M.grua(T), 16.3, 2.25, 0.1, 0.78));
  fijo((b) => {
    for (const [x, z] of [[29.8, 2.2], [20.5, -0.75], [17.1, -1.1]]) en(b, F.farola, x, z, 1.05, '#7a2fc4');
    // Puestos de tiro y de algodón de azúcar
    for (const [x, z, c, g] of [[19.75, 3.1, '#ff5fb7', 0], [18.45, 3.1, '#3f8fd6', 0], [30.2, 0.4, '#48b06a', -0.7]]) b.en([x, S(x, z), z], { giro: g, escala: 0.7 }, () => { b.con('madera', () => { b.caja('#a8683a', [0, 0, 0.1], [1.4, 0.55, 0.45]); for (const s of [-1, 1]) b.cil('#8a4a26', [s * 0.66, 0, 0.3], [0.03, 0.04, 1.35]); }); b.con('tela', () => { for (let i = 0; i < 7; i++) b.caja(i % 2 ? '#f4efe2' : c, [-0.63 + i * 0.21, 1.3, 0.05], [0.21, 0.05, 0.95], [0.25, 0, 0]); }); for (let i = 0; i < 6; i++) { b.cil('#ffffff', [-0.5 + i * 0.2, 0.55, 0.1], [0.01, 0.01, 0.18]); b.esf(i % 2 ? '#ffb3d9' : '#b3e4ff', [-0.5 + i * 0.2, 0.8, 0.1], [0.085, 0.11, 0.085]); } b.en([0, 0.05, -0.25], { escala: 0.95 }, () => F.persona(b, { ropa: '#ffffff', brazos: 'frente', basto: true })); });
  });
  pon(F.publico(T, 9, 2.4, 0.5), 27.3, -0.35, 0, 0.9); pon(cartelito(['Mínimo', ['12 uvas de altura', 0.75, '#b3122a']], 1.5), 28.9, 0.7, -0.4);
  parada('control', pon(M.control(T), 6.05, -4.75, 0, 0.92));
  // En cada casilla de reto, un micro; en cada ratafia, su barril. El que mira a la gente es el de delante.
  mapa.forEach((tipo, i) => { if (tipo !== 'reto' && tipo !== 'chupito') return; const [x, , z] = camino.punto(i), [dx, dz] = camino.rumbo(i); const l = (dx > 0 ? 1 : -1) * (i === 43 ? -1 : 1); const px = x - dz * l * 1.32, pz = z + dx * l * 1.32; pon(tipo === 'reto' ? M.microReto(T) : M.chupitos(T), px, pz, 0, 0.82); });

  /* ---------- 5. La gran nevada ---------- */
  fijo((b) => {
    for (const [x, z, s] of [[-15.6, -4.3, 0.95], [-16.4, -5.8, 1.1], [-16.1, -7.6, 0.9], [-12.2, -8.4, 1], [-11.5, -4.3, 0.8], [-9.0, -4.6, 0.7], [-8.9, -9.6, 1.05], [-5.9, -9.3, 1], [-5.7, -4.5, 0.75], [-3.3, -4.4, 0.8], [-12.0, -9.7, 0.9], [-3.2, -9.7, 0.85]]) en(b, F.pino, x, z, s);
    en(b, F.munecoNieve, -8.8, -8.4, 0.85, 0.2); en(b, F.munecoNieve, -13.6, -7.3, 0.7, 0.4); en(b, F.munecoNieve, -7.2, -4.7, 0.6, -0.2);
  });
  real('covered_car', 1.55, -10.1, -4.55, 1.35, { tinte: new T.Color(3.4, 3.7, 4.6) }); for (const [n, t, x, z, g] of [['namaqualand_boulder_03', 1.6, -13.0, -9.0, 0.3], ['namaqualand_boulder_02', 1.3, -6.6, -10.4, 1.3]]) real(n, t, x, z, g, { tinte: '#c4cad4' });
  const ping = parada('pinguino', pon(F.pinguino(T), -14.3, -7.2, 0, 1.25));
  vivos.push((t) => { const k = (t * 0.045) % 1; const x = -14.3 + Math.sin(k * 7) * 0.15, z = -6.9 - k * 3.6; ping.position.set(x, S(x, z), z); ping.rotation.set(0, Math.PI + Math.sin(t * 1.2) * 0.25, Math.sin(t * 6) * 0.13); ping.scale.setScalar(1.25 * Math.min(1, k * 12, (1 - k) * 12) + 0.001); });
  pon(cartelito('Pero ¿por qué?', 1.3), -15.1, -6.6, 0.3); parada('mono', pon(F.monoPeluche(T), -10.5, -8.7, 0.1, 1));
  parada('hielo', pon(F.divaHielo(T), -7.3, -8.9, 0.05, 0.92)); parada('edu', pon(F.edu(T), -4.6, -7.9, 0.1, 0.98)); parada('cunado', pon(F.cunado(T), -2.7, -8.0, 0.1, 0.95));
  const esqui = pon(F.esquiador(T), -10, -11, 0, 0.7);
  vivos.push((t) => { const k = (t * 0.09) % 1; const x = -8.6 - k * 3.2, z = -11.6 + k * 2.6; esqui.position.set(x + Math.sin(k * 18) * 0.35, S(x, z) + 0.05, z); esqui.rotation.set(0.25, -0.8 + Math.cos(k * 18) * 0.5, 0); });

  /* ---------- 6. Barcelona, 31 de diciembre ---------- */
  fijo((b) => {
    en(b, C.montserrat, -1.5, -12.0, 0.98); en(b, C.sagradaFamilia, 4.9, -11.3, 0.98);
    en(b, C.eixample, 2.0, -11.0, { w: 1.7, pisos: 4, color: '#d9b48c', semilla: 31 }); en(b, C.eixample, 7.6, -11.4, { w: 1.7, pisos: 4, color: '#c98f74', semilla: 45, tienda: '#2f5f4a' }); en(b, C.torreGlories, 16.6, -10.9, 0.95);
    en(b, C.torreVeneciana, 9.35, -9.35, 0.92); en(b, C.torreVeneciana, 15.0, -9.35, 0.92);
  });
  parada('rodalies', pon(C.rodalies(T), 0.95, -8.75, 0.12, 0.8)); parada('metro', pon(C.metro(T), 2.95, -8.5, 0.05, 0.86)); parada('nassos', pon(C.nassos(T), 4.35, -8.15, 0.05, 1.05)); parada('grossa', pon(C.grossa(T), 6.05, -8.75, 0, 0.8)); parada('correfoc', pon(C.diable(T), 7.6, -8.2, 0, 1.0)); parada('atragantado', pon(F.atragantado(T), 8.75, -8.15, 0.05, 0.98));
  pon(F.neon(T, 'Apa, adéu!', '#ff7ab0', 1.6), 2.0, -10.1, 0, 0.9, S(2, -10.8) + 2.35); pon(F.neon(T, 'Xurreria', '#ffe14d', 1.4), 7.6, -10.45, 0, 0.9, S(7.6, -10.8) + 2.1);
  pon(F.arbolLuces(T), 16.2, -7.3, 0, 0.72); pon(C.drac(T), 3.9, -4.5, -0.1, 0.8); pon(C.font(T), 7.9, -4.45, 0, 0.72);
  const casa = C.palau(T, 'Feliç Any Nou!'); casa.scale.setScalar(1.12); casa.position.set(12.15, S(11.9, -10) + 0.3, -11.0); g.add(casa);
  const delante = pon(F.publico(T, 22, 4.6, 1.1), 11.6, -4.3, 0, 1); pon(F.publico(T, 8, 1.3, 1.2), 14.4, -7.9, -0.5, 1); pon(F.publico(T, 10, 2.8, 0.7), 11.9, -8.35, 0, 1);
  pon(F.baileCaja(T), 15.2, -5.3, -0.3, 0.9);
  // Todo bajo control: la mesa que arde y nadie se levanta
  pon(F.pieza(T, (b) => { b.caja('#a8743f', [0, 0.42, 0], [1.0, 0.07, 0.6]); for (const x of [-0.42, 0.42]) b.caja('#8a5a30', [x, 0, 0], [0.07, 0.44, 0.5]); b.cil('#ffffff', [0.05, 0.49, 0.1], [0.08, 0.06, 0.12]); b.en([-0.72, 0, -0.05], { giro: 1.0 }, () => { F.persona(b, { piel: '#d99a5a', ropa: '#7a5a3a', pelo: '#d99a5a', brazos: 'frente' }); for (const s of [-1, 1]) b.esf('#c07f42', [s * 0.17, 0.93, 0], [0.06, 0.09, 0.04]); b.esf('#f6e0c0', [0, 0.73, 0.17], [0.09, 0.07, 0.07]); b.esf('#22181c', [0, 0.76, 0.24], [0.035, 0.025, 0.02]); b.cil('#4a3b3a', [0, 0.95, 0], [0.13, 0.15, 0.1]); }); for (let i = 0; i < 9; i++) { const x = -0.95 + i * 0.26; b.cono(i % 2 ? '#ff8a1f' : '#ff4f2e', [x, 0, -0.45], [0.16, 0.6 + (i % 3) * 0.25], null, true, 6); b.cono('#ffe14d', [x, 0, -0.38], [0.08, 0.32 + (i % 3) * 0.12], null, true, 6); } }), -1.15, -8.75, 0.1, 0.78);
  pon(F.bocadillo(T, 'Todo bajo control', 1.6), -0.75, -8.7, 0, 0.82, S(-1.1, -8.7) + 1.3);
  fijo((b) => { for (const x of [0.3, 3.0, 6.3, 9.6]) en(b, F.farola, x, -5.45, 0.8); });

  /* ---------- Puertas: un arco por zona ---------- */
  const puertas = {};
  mapa.forEach((tipo, i) => {
    if (tipo !== 'puerta') return;
    const z = ZONAS[i / 10]; const [x, y, zz] = camino.punto(i); const [dx] = camino.rumbo(i);
    const giro = Math.abs(dx) > 0.8 ? -Math.sign(dx) * 0.62 : 0.3;
    const a = pon(F.arco(T, z.nombre, z.c1, z.c2), x, zz, giro, 1.12, y); puertas[i] = { arco: a, sitio: [x, y + 3.95, zz] };
  });
  let arcoMeta; { const s = 78.45; const [x, y, zz] = camino.punto(s); arcoMeta = pon(F.arco(T, '¡META!', '#f0b23e', '#b3122a'), x, zz, -0.62, 0.86, y); }
  // La salida, con su pancarta
  pon(cartelito(['Barcelona', ['a 79 casillas', 0.7, '#b3122a']], 1.5), -15.55, 6.7, 0.25, 1);

  /* ---------- Guirnaldas de bombillas por todo el camino ---------- */
  const juegos = [0, 1, 2].map(() => ({ p: [] }));
  let k = 0;
  for (let s = 0.4; s < 78.5; s += 0.42) { const [x, y, z] = camino.punto(s), [dx, dz] = camino.rumbo(s); for (const l of [-1, 1]) juegos[k++ % 3].p.push([x - dz * l * 0.86, y + 0.07, z + dx * l * 0.86]); }
  const bola = new T.SphereGeometry(0.045, 8, 6); const m4 = new T.Matrix4();
  for (const j of juegos) {
    j.m = new T.MeshBasicMaterial({ color: '#ffe2a0' }); const im = new T.InstancedMesh(bola, j.m, j.p.length); j.p.forEach((p, i) => im.setMatrixAt(i, m4.makeTranslation(...p))); im.frustumCulled = false; g.add(im);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(j.p.flat(), 3)); j.s = new T.PointsMaterial({ map: glowTexture(T), size: 0.42, blending: T.AdditiveBlending, depthWrite: false, transparent: true }); g.add(new T.Points(geo, j.s));
  }
  // Halo de las farolas y de la gran avenida: se encienden según cae la noche
  const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(faros.flat(), 3)); const halos = new T.PointsMaterial({ map: glowTexture(T), size: 2.6, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }); g.add(new T.Points(fg, halos));
  const calidas = [[4.4, 6.4, -6.2], [11.6, 6.6, -6.6], [-6, 6, -6.4], [6, 4.4, 0.4], [-6, 4.4, 0.6], [20.6, 3.4, 7.2], [22.5, 4.6, 0.6]].map((p) => { const l = new T.PointLight('#ffb35c', 0, 8.5, 1.6); l.position.set(...p); g.add(l); return l; });
  // Nieve que cae sobre la nevada
  const N = 420; const copos = new Float32Array(N * 3); for (let i = 0; i < N; i++) copos.set([-17 + azar(i) * 15.5, 0, -12 + azar(i + 900) * 9.5], i * 3);
  const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.BufferAttribute(copos, 3));
  const copo = letra(T, 32, 32, (x) => { const h = x.createRadialGradient(16, 16, 1, 16, 16, 15); h.addColorStop(0, '#fff'); h.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = h; x.fillRect(0, 0, 32, 32); });
  const nieve = new T.Points(ng, new T.PointsMaterial({ map: copo, size: 0.13, transparent: true, depthWrite: false, opacity: 0.95 })); nieve.frustumCulled = false; g.add(nieve);
  // Avioneta con pancarta
  const avion = new T.Group(); const nave = F.avion(T); const pancarta = F.cartel(T, 3.4, 0.5, '…y lo sabes', { fondo: '#fff6e1', tinta: '#b3122a', brilla: 0.6 }); pancarta.position.x = -2.7; avion.add(nave, pancarta); g.add(avion);

  let rayo = 0;
  return {
    g, casa, paradas, puertas,
    // Para el podio se despeja la plaza.
    despeja(si) { delante.visible = arcoMeta.visible = !si; },
    // `brillo` baja a 0 en el apagón; `salta` es la parada que está haciendo su número.
    tick(t, dt, { brillo = 1, noche = 0, salta = null } = {}) {
      halos.opacity = brillo * (0.12 + noche * 0.62); for (const l of calidas) l.intensity = brillo * noche * 2.1;
      for (const f of vivos) f(t);
      juegos.forEach((j, i) => { const on = brillo * (0.4 + 0.6 * Math.max(0, Math.sin(t * 2.4 - (i * Math.PI * 2) / 3)) ** 0.6); j.m.color.setRGB(1.5 * on, 1.1 * on, 0.55 * on); j.s.opacity = on * 0.75; });
      for (let i = 0; i < N; i++) { copos[i * 3 + 1] = 8.5 - ((t * (0.5 + azar(i + 50) * 0.4) + azar(i + 7) * 6) % 6); copos[i * 3] += Math.sin(t + i) * 0.002; } ng.attributes.position.needsUpdate = true;
      const a = (t * 0.05) % 1; polvoron.position.set(-17 + a * 52, 7.4 + Math.sin(t * 1.6) * 0.35, -6);
      const v = 1 - ((t * 0.028 + 0.4) % 1); avion.position.set(20 - (1 - v) * 44 + 0, 8.6 + Math.sin(t * 0.7) * 0.3, -9.5); avion.rotation.y = 0; avion.position.x = -26 + (1 - v) * 70;
      for (const [tipo, o] of Object.entries(paradas)) { if (tipo === 'pinguino') continue; const base = o.userData.base; const quiere = base * (tipo === salta ? 1.12 + Math.sin(t * 9) * 0.07 : 1); o.scale.setScalar(o.scale.x + (quiere - o.scale.x) * Math.min(1, dt * 9)); }
      rayo = t;
    },
    get t() { return rayo; },
  };
}
