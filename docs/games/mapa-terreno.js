// El terreno de La Ruta de las Uvas: camino, isla, mar, cielo y casillas.
import { letra } from '../piezas.js';
import { GOLD, metal } from '../tres.js';
import { ARTE, CAPA, TERRENOS, materialSuelo } from './mapa-material.js';
import { comunes, pieza } from './mapa-molde.js';
import { CASILLAS } from './tablero-datos.js';

const clamp = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t));
const suave = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const mezcla = (a, b, k) => a + (b - a) * k;
// Ruido barato y siempre igual: el mapa no cambia de una partida a otra.
export const azar = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const ruido = (x, z) => Math.sin(x * 0.9 + z * 0.4) * 0.5 + Math.sin(x * 0.37 - z * 1.1 + 2) * 0.3 + Math.sin(x * 1.9 + z * 1.6 + 4) * 0.2;

// Por dónde pasa el camino: tres tramos en zigzag, cada uno más alto que el anterior.
const TRAZADO = [
  [-13.6, 7.9], [-9.4, 7.1], [-5, 8.1], [-0.6, 7.2], [3.8, 8], [8, 7.2], [12.2, 7.9], [16.4, 7.1], [20.6, 8],
  [24.8, 7.1], [25.847, 7.3], [28.247, 5.6], [28.247, 2.8], [25.647, 1], [24.4, 0.2], [20.4, 1.1], [16.4, 0.2], [12.4, 1],
  [8.8, 0.2], [4.4, 1], [0, 0], [-4.4, 0.9], [-8.8, 0.1], [-12.6, -0.9], [-13.9, -3.7], [-12, -6.4],
  [-8, -7.1], [-3.8, -6.2], [0.4, -7.2], [4.6, -6.3], [8.2, -7], [11.9, -6.4],
];
const ALTO = [0.35, 2, 3.7]; // altura de cada tramo
export const MAR = -0.12;

// Qué pisa cada zona: el suelo, el camino y su bordillo. El color tiñe la textura.
const SUELO = [
  { a: 'cesped', ca: '#71903a', b: 'tierra', cb: '#8a6a42', cuanto: 0.36, via: 'adoquin', cv: '#a8927a', borde: 'piedra', cd: '#8f7a5c' },
  { a: 'arena', ca: '#cda972', b: 'cesped', cb: '#8b9a4a', cuanto: 0.22, via: 'tablas', cv: '#9c7a56', borde: 'madera', cd: '#6b4a2e' },
  { a: 'cesped', ca: '#74893a', b: 'tierra', cb: '#97744a', cuanto: 0.46, via: 'tablas', cv: '#a8703e', borde: 'madera', cd: '#b8303a' },
  { a: 'panot', ca: '#867c90', b: 'asfalto', cb: '#6c627a', cuanto: 0.32, via: 'asfalto', cv: '#5d4480', borde: 'sillar', cd: '#e6bd5a' },
  { a: 'panot', ca: '#8b867e', b: 'asfalto', cb: '#6c6a6c', cuanto: 0.3, via: 'asfalto', cv: '#55545c', borde: 'sillar', cd: '#c4beb2' },
  { a: 'cesped', ca: '#5f8a3c', b: 'marmol', cb: '#a99bb0', cuanto: 0.42, via: 'marmol', cv: '#b9a9bd', borde: 'marmol', cd: '#c66aa8' },
  { a: 'nieve', ca: '#cfdaea', b: 'nieve', cb: '#b3c6de', cuanto: 0.4, via: 'adoquin', cv: '#b3bfcf', borde: 'nieve', cd: '#dbe6f4' },
  { a: 'panot', ca: '#958a78', b: 'adoquin', cb: '#94816c', cuanto: 0.34, via: 'terciopelo', cv: '#a11224', borde: 'sillar', cd: '#d9bd88' },
];

export function crearCamino(T, n) {
  const curva = new T.CatmullRomCurve3(TRAZADO.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'catmullrom', 0.5);
  const M = 960;
  const pts = curva.getSpacedPoints(M).map((p) => [p.x, p.z]);
  const altura = (k) => { // k va de 0 a 1 por el camino
    const s = k * (n - 1);
    return ALTO[0] + (ALTO[1] - ALTO[0]) * suave(25.5, 36, s) + (ALTO[2] - ALTO[1]) * suave(56, 64.5, s) + 0.25 * suave(72, 78, s);
  };
  // Punto del camino a la altura de la casilla `i` (admite decimales).
  const punto = (i) => {
    const f = clamp(i / (n - 1)) * M; const a = Math.floor(f), b = Math.min(M, a + 1), k = f - a;
    return [mezcla(pts[a][0], pts[b][0], k), altura(f / M), mezcla(pts[a][1], pts[b][1], k)];
  };
  // Dirección del camino en la casilla `i`, sin altura.
  const rumbo = (i) => { const a = punto(i - 0.15), b = punto(i + 0.15); const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; };
  const cerca = (x, z) => { let d = 1e9, m = 0; for (let i = 0; i <= M; i += 2) { const e = (pts[i][0] - x) ** 2 + (pts[i][1] - z) ** 2; if (e < d) { d = e; m = i; } } return { d: Math.sqrt(d), s: (m / M) * (n - 1), h: altura(m / M) }; };

  // Altura del suelo en cualquier punto.
  function suelo(x, z, c = cerca(x, z)) {
    const playa = suave(-0.2, 2.4, x) * suave(3.4, 5.4, z);
    const este = suave(17.2, 20.2, x); // la península de la fiesta: más estrecha y sin tercer piso
    let h = ALTO[0] + (ALTO[1] - ALTO[0]) * suave(4.3, 3.1, z) + (ALTO[2] - ALTO[1]) * suave(-2.9, -4.1, z) * (1 - este);
    h += ruido(x, z) * 0.13 * (1 - playa);
    // Montañas de la nevada, detrás a la izquierda.
    h += 4.6 * Math.exp(-(((x + 14.2) / 2.5) ** 2) - ((z + 11.4) / 1.8) ** 2) + 3.4 * Math.exp(-(((x + 8.6) / 2.2) ** 2) - ((z + 12) / 1.5) ** 2) + 2.3 * Math.exp(-(((x + 3.7) / 1.7) ** 2) - ((z + 12.1) / 1.3) ** 2);
    // Cerros del pueblo.
    h += 0.75 * Math.exp(-(((x + 14.6) / 2.4) ** 2) - ((z - 3.9) / 1.4) ** 2);
    h = mezcla(c.h - 0.07, h, suave(0.95, 2.1, c.d));
    // Orilla: acantilado en casi todo el borde y playa suave delante a la derecha.
    const lado = x < 0 ? -x / 18.2 : Math.max(0, (x - 14.4) / 18.2);
    const d = (lado ** 5 + (Math.abs(z - mezcla(-0.6, 4, este)) / mezcla(13.2, 9, este)) ** 5) ** 0.2 + ruido(x * 1.3, z * 1.3) * 0.018;
    h = mezcla(h, -1.5, suave(0.955, 1.0, d));
    if (playa > 0) h = mezcla(h, mezcla(0.32, -1.1, Math.max(suave(8.9, 11.6, z - este * 1.1 + ruido(x, 0) * 0.35), suave(30.6, 32.6, x + ruido(0, z) * 0.35))), playa * suave(0.9, 1.6, c.d));
    return h;
  }
  return { n, pts, M, punto, rumbo, cerca, suelo };
}

/* ---------- La isla ---------- */
const onda = (x, z) => ruido(x * 0.8 + 3, z * 0.8 - 5) * 0.6 + ruido(x * 2.3, z * 2.1) * 0.4;
export function crearIsla(T, camino) {
  const paso = 0.25, x0 = -19.6, z0 = -14.6, nx = 217, nz = 113; const W = nx + 1;
  const pos = new Float32Array(W * (nz + 1) * 3), col = new Float32Array(W * (nz + 1) * 3), pa = new Float32Array(W * (nz + 1) * 4), pb = new Float32Array(W * (nz + 1) * 4);
  const cs = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const k = j * W + i, x = x0 + i * paso, z = z0 + j * paso; const c = camino.cerca(x, z); const lejos = suave(1.2, 2.2, c.d);
    // En la roca y en la nieve el terreno es más quebrado.
    pos.set([x, camino.suelo(x, z, c) + (onda(x * 2.1, z * 1.9) * 0.05 + (azar(k) - 0.5) * 0.03) * lejos, z], k * 3); cs.push(c);
  }
  const idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[d * 3 + 1]) < -1.35) continue;
    if ((i + j) % 2) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal.array; const color = new T.Color(), otro = new T.Color(); const w = new Float32Array(8);
  for (let k = 0; k < cs.length; k++) {
    const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2], c = cs[k]; w.fill(0); color.setRGB(0, 0, 0); let suma = 0;
    const da = (tipo, q, hex) => { if (q <= 0.001) return; w[TERRENOS.indexOf(tipo)] += q; otro.set(hex); color.r += otro.r * q; color.g += otro.g * q; color.b += otro.b * q; suma += q; };
    // El borde entre zonas es irregular y se funde poco a poco.
    const s = c.s + onda(x, z) * 1.1 * suave(0.6, 1.6, c.d); const zi = clamp(Math.floor(s / 10), 0, 7); const f = s / 10 - zi; const veci = f < 0.5 ? Math.max(0, zi - 1) : Math.min(7, zi + 1); const mz = 0.5 * suave(0.09, 0, f < 0.5 ? f : 1 - f);
    const pone = (q, zona) => { const u = SUELO[zona]; const parche = suave(0.12, 0.34, onda(x * 0.9 + zona * 7, z * 0.9) + u.cuanto - 0.36); const b = u.b === 'adoquin' ? 0 : parche; if (u.b === 'adoquin') { da(u.a, q, u.ca); return; } da(u.a, q * (1 - b), u.ca); da(u.b, q * b, u.cb); };
    const orilla = suave(0.34, 0.08, y); const nevado = suave(3.4, 4.6, y) * (c.s > 58 && c.s < 72 && z < -8 ? 1 : 0);
    const cuesta = suave(0.8, 0.62, n[k * 3 + 1]) * (1 - orilla * 0.4);
    const q0 = (1 - orilla) * (1 - cuesta); pone(q0 * (1 - mz), zi); if (mz > 0) pone(q0 * mz, veci);
    da('arena', orilla * (1 - cuesta), y < -0.1 ? '#a08a62' : '#dcc08e');
    da('acantilado', cuesta * (1 - nevado * 0.6), zi === 6 ? '#8f98a8' : y < 0.15 ? '#7a6248' : '#b08a62'); if (nevado) da('nieve', cuesta * nevado * 0.6, '#cfdaea');
    // Manchas grandes de luz y sombra, y un poco de suciedad junto al camino y al pie de la roca.
    const tono = 1 + onda(x * 0.45, z * 0.45) * 0.14 + (azar(k * 3) - 0.5) * 0.06; const pie = 1 - 0.28 * suave(1.35, 0.7, c.d);
    col.set([(color.r / suma) * tono * pie, (color.g / suma) * tono * pie, (color.b / suma) * tono * pie], k * 3);
    for (let i = 0; i < 4; i++) { pa[k * 4 + i] = w[i] / suma; pb[k * 4 + i] = w[i + 4] / suma; }
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('pa', new T.BufferAttribute(pa, 4)); g.setAttribute('pb', new T.BufferAttribute(pb, 4));
  const m = new T.Mesh(g, materialSuelo(T)); m.receiveShadow = m.castShadow = true;
  return m;
}

// Hierba y flores sueltas por los prados. `libre(x, z)` dice dónde no hay nada construido.
export function crearHierba(T, camino) {
  const { hoja } = comunes(T); const g = new T.Group(); const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3(); const color = new T.Color();
  const siembra = (tipo, n, w, h, donde) => {
    const mata = pieza(T, (b) => { for (const a of [0.3, 1.35, 2.4]) b.hojas(tipo, [0, -0.02, 0], [w, h], [0, a, 0], { mira: [0, 1, 0.15] }); }).children[0].geometry;
    const im = new T.InstancedMesh(mata, hoja, n); im.receiveShadow = true; im.renderOrder = 2; let k = 0;
    for (let i = 0; i < n * 14 && k < n; i++) {
      const x = -18 + azar(i * 3 + n) * 50, z = -13 + azar(i * 3 + 1 + n) * 25; const c = camino.cerca(x, z); const y = camino.suelo(x, z, c); if (c.d < 0.98 || y < 0.24) continue; const t = donde(x, z, c, y, azar(i * 7)); if (!t) continue;
      const u = (camino.suelo(x + 0.2, z) - y) / 0.2, v = (camino.suelo(x, z + 0.2) - y) / 0.2; if (Math.hypot(u, v) > 0.75) continue;
      m4.compose(p.set(x, y, z), q.setFromEuler(e.set(0, azar(i) * 6.28, 0)), s.setScalar((0.65 + azar(i + 5) * 0.7) * t)); im.setMatrixAt(k, m4); im.setColorAt(k, tipo === 'flores' ? color.setHSL(azar(i + 9), 0.4, 0.9) : color.setHSL(0.2 + azar(i + 9) * 0.08, 0.3, 0.6 + azar(i + 2) * 0.35)); k++;
    }
    im.count = k; im.frustumCulled = false; g.add(im);
  };
  const zona = (c) => Math.floor(c.s / 10);
  siembra('hierba', 900, 0.42, 0.3, (x, z, c, y, r) => (zona(c) === 0 || zona(c) === 2 || zona(c) === 5 ? (onda(x * 0.9 + zona(c) * 7, z * 0.9) < 0.1 ? 1 : 0) : zona(c) === 1 ? (r > 0.86 && y > 0.5 ? 1 : 0) : 0));
  siembra('flores', 170, 0.3, 0.26, (x, z, c) => (zona(c) === 0 ? 1 : zona(c) === 5 ? 0.9 : zona(c) === 2 ? 0.7 : 0));
  return g;
}

// La calzada: una cinta que cambia de material en cada zona, con su bordillo.
export function crearVia(T, camino) {
  const pos = [], nor = [], col = [], tx = []; const N = 790; const c = new T.Color(); const metro = 44 / 590;
  const cinta = (w0, w1, y0, y1, tono) => {
    for (let i = 0; i < N; i++) {
      const s0 = (i / N) * (camino.n - 1), s1 = ((i + 1) / N) * (camino.n - 1); const t = tono(s0, i); if (!t) continue; c.set(t[1]); const osc = t[2] ?? 1;
      const p = [s0, s1].map((s) => { const [x, h, z] = camino.punto(s); const [dx, dz] = camino.rumbo(s); return [[w0, y0], [w1, y1]].map(([w, y]) => [x - dz * w, h + y, z + dx * w]); });
      const [rx, rz] = camino.rumbo(s0); const ny = Math.abs(w1 - w0) < 0.02 ? 0 : 1, sg = Math.sign(w0);
      for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) { pos.push(...p[a][b]); if (ny) nor.push(0, 1, 0); else nor.push(-rz * sg, 0, rx * sg); col.push(c.r * osc, c.g * osc, c.b * osc); const u = b ? w1 : w0, v = (i + a) * metro * 1.55; tx.push(ny ? u : (b ? y1 : y0), v, CAPA[t[0]]); }
    }
  };
  const zona = (s) => SUELO[clamp(Math.floor(s / 10), 0, 7)];
  for (const l of [-1, 1]) { cinta(l * 0.68, l * 0.84, 0.055, 0.055, (s) => [zona(s).borde, zona(s).cd]); cinta(l * 0.84, l * 0.845, 0.055, -0.12, (s) => [zona(s).borde, zona(s).cd, 0.6]); cinta(l * 0.68, l * 0.685, 0.02, 0.055, (s) => [zona(s).borde, zona(s).cd, 0.7]); }
  cinta(-0.68, 0.68, 0.02, 0.02, (s, i) => { const z = Math.floor(s / 10), t = zona(s); return [t.via, z === 5 && Math.floor(i / 5) % 2 ? '#9a78a4' : z === 3 && Math.floor(i / 4) % 2 ? '#7a5aa0' : t.cv, z === 1 || z === 2 ? 0.8 + azar(Math.floor(i / 3)) * 0.35 : 1]; });
  cinta(-0.045, 0.045, 0.028, 0.028, (s, i) => (Math.floor(s / 10) === 4 && Math.floor(i / 4) % 2 ? ['yeso', '#e8e6e0'] : null));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('tx', new T.Float32BufferAttribute(tx, 3));
  const mat = comunes(T).mate.clone(); mat.onBeforeCompile = comunes(T).mate.onBeforeCompile; mat.side = T.DoubleSide; ARTE.mats.push(mat);
  const m = new T.Mesh(g, mat); m.receiveShadow = true;
  return m;
}

/* ---------- Casillas ---------- */
const EMOJI = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
export function crearCasillas(T, camino, mapa) {
  const g = new T.Group();
  const oro = metal(T, GOLD, 0.24);
  const base = new T.InstancedMesh(new T.CylinderGeometry(0.56, 0.6, 0.13, 40), oro, mapa.length);
  base.castShadow = base.receiveShadow = true;
  const tapa = new T.CircleGeometry(0.52, 40).rotateX(-Math.PI / 2);
  const mats = new Map();
  const piel = (tipo) => {
    if (mats.has(tipo)) return mats.get(tipo);
    const c = CASILLAS[tipo];
    const map = letra(T, 256, 256, (k) => {
      k.fillStyle = c.color; k.fillRect(0, 0, 256, 256);
      const luz = k.createRadialGradient(100, 80, 10, 128, 128, 140); luz.addColorStop(0, 'rgba(255,255,255,.12)'); luz.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = luz; k.fillRect(0, 0, 256, 256);
      k.strokeStyle = c.claro ? '#b3122a' : 'rgba(255,246,225,.85)'; k.lineWidth = 9; k.beginPath(); k.arc(128, 128, 110, 0, 7); k.stroke();
      if (c.mala) for (let i = 0; i < 24; i++) { k.strokeStyle = i % 2 ? '#17121a' : '#ffc21f'; k.lineWidth = 19; k.beginPath(); k.arc(128, 128, 114, (i / 24) * 6.2832, ((i + 1) / 24) * 6.2832); k.stroke(); }
      const texto = /[+−¿]/.test(c.icono);
      k.fillStyle = '#fff6e1'; k.font = texto ? '124px Shrikhand, serif' : `144px ${EMOJI}`;
      k.fillText(c.icono, texto ? 122 : 128, 138);
    });
    const m = new T.MeshStandardMaterial({ map, roughness: 0.78, envMapIntensity: 0.35, color: '#d9d4d0', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.1 });
    mats.set(tipo, m);
    return m;
  };
  const m4 = new T.Matrix4();
  const sitios = mapa.map((tipo, i) => {
    const [x, y, z] = camino.punto(i);
    const grande = tipo === 'meta' || tipo === 'salida' ? 1.45 : tipo === 'puerta' ? 1.2 : 1;
    m4.makeScale(grande, 1, grande).setPosition(x, y + 0.08, z); base.setMatrixAt(i, m4);
    const t = new T.Mesh(tapa, piel(tipo)); t.scale.set(grande, 1, grande); t.position.set(x, y + 0.152, z); t.receiveShadow = true; g.add(t);
    return [x, y + 0.15, z];
  });
  g.add(base);
  return { g, sitios };
}

/* ---------- Mar y cielo ---------- */
export function crearMar(T, camino) {
  // Mapa de profundidad: agua clara en la orilla, espuma donde rompe y azul fondo.
  const N = 256, ax = 32, az = 19, cx = 7; const d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = camino.suelo(((i + 0.5) / N) * 2 * ax - ax + cx, ((j + 0.5) / N) * 2 * az - az - 0.6); const k = (j * N + i) * 4; d[k] = d[k + 1] = d[k + 2] = 255 * clamp((MAR - h) / 1.4); d[k + 3] = 255; }
  const hondo = new T.DataTexture(d, N, N); hondo.minFilter = hondo.magFilter = T.LinearFilter; hondo.needsUpdate = true;
  const u = { t: { value: 0 }, hondo: { value: hondo }, claro: { value: new T.Color('#2f9aa0') } };
  const mat = new T.MeshStandardMaterial({ color: '#0d4a63', roughness: 0.07, metalness: 0.05, transparent: true, envMapIntensity: 1 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float t; uniform sampler2D hondo; uniform vec3 claro; varying vec3 vW; float esp;
      vec2 ola(vec2 p, vec2 d, float f, float v, float a) { return d * cos(dot(p, d) * f + t * v) * a; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 uh = vec2((vW.x + ${ax - cx}.0) / ${2 * ax}.0, (vW.z + ${az}.6) / ${2 * az}.0); float h = 1.0; if (uh.x > 0.0 && uh.x < 1.0 && uh.y > 0.0 && uh.y < 1.0) h = texture2D(hondo, uh).r;
        float ru = sin(vW.x * 5.0 + t) * sin(vW.z * 6.0 - t * 0.7) * 0.5 + sin(vW.x * 11.0 - vW.z * 9.0 + t * 1.3) * 0.3;
        diffuseColor.rgb = mix(claro, diffuseColor.rgb, smoothstep(0.02, 0.75, h)); diffuseColor.a = mix(0.55, 0.96, smoothstep(0.0, 0.4, h));
        float b = sin(h * 34.0 - t * 1.5 + ru); esp = smoothstep(0.16, 0.0, h + ru * 0.02) * smoothstep(-0.1, 0.8, b + 0.75 * smoothstep(0.05, 0.0, h)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.97, 0.97), esp * 0.85); diffuseColor.a = max(diffuseColor.a, esp);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.8, esp);')
      .replace('#include <normal_fragment_maps>', `
        vec2 g = ola(vW.xz, vec2(0.86, 0.5), 1.7, 1.1, 0.05) + ola(vW.xz, vec2(-0.5, 0.86), 2.9, 1.5, 0.05) + ola(vW.xz, vec2(0.2, -0.98), 5.3, 2.1, 0.045) + ola(vW.xz + g0(vW.xz), vec2(0.97, -0.24), 9.1, 2.6, 0.04) + ola(vW.xz + g0(vW.zx), vec2(-0.8, -0.6), 14.0, 3.4, 0.03);
        g *= mix(1.0, 0.1, smoothstep(14.0, 55.0, length(vViewPosition)));
        normal = normalize((viewMatrix * vec4(normalize(vec3(-g.x, 1.0, -g.y)), 0.0)).xyz);`)
      .replace('void main() {', 'vec2 g0(vec2 p) { return vec2(sin(p.y * 1.3 + t * 0.4), cos(p.x * 1.1 - t * 0.3)) * 0.35; }\n void main() {');
  };
  ARTE.mats.push(mat);
  const mar = new T.Mesh(new T.PlaneGeometry(190, 150, 1, 1).rotateX(-Math.PI / 2), mat); mar.position.y = MAR; mar.renderOrder = -1; mar.receiveShadow = true;
  mar.userData = { tick: (t) => { u.t.value = t; }, claro: u.claro.value };
  return mar;
}

export function crearCielo(T) {
  const g = new T.Group();
  const u = { noche: { value: 0 }, hondo: { value: 1 }, t: { value: 0 }, foto: { value: ARTE.cielo } };
  const domo = new T.Mesh(new T.SphereGeometry(110, 48, 32), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 p; uniform float noche; uniform float hondo; uniform float t; uniform sampler2D foto;
      float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        // El sol se pone detrás de la isla, un poco a la izquierda.
        float a = atan(p.x, -p.z); vec2 uv = vec2(fract(a / 6.28318 + 0.655), 0.5 + asin(clamp(p.y, -0.02, 1.0)) / 3.14159);
        vec3 f = pow(textureGrad(foto, uv, vec2(0.0006), vec2(0.0006)).rgb, vec3(1.0)); float y = clamp(p.y * 1.7, 0.0, 1.0); float lum = dot(f, vec3(0.3, 0.6, 0.1));
        vec3 dia = f * mix(vec3(1.25, 0.72, 0.52), vec3(0.62, 0.5, 0.88), smoothstep(0.0, 0.55, y)) * mix(1.0, 0.72, y);
        vec3 nit = mix(vec3(0.21, 0.09, 0.26), vec3(0.018, 0.02, 0.085), smoothstep(0.0, 0.6, y)) * (0.35 + lum * 1.5) * hondo;
        vec3 col = mix(dia, nit, noche);
        vec2 q = vec2(a * 26.0, p.y * 40.0); vec2 i = floor(q); vec2 c = fract(q) - 0.5;
        float r = h(i); float s = smoothstep(0.07, 0.0, length(c + (vec2(h(i + 3.0), h(i + 7.0)) - 0.5) * 0.6)) * step(0.83, r);
        col += s * (0.1 + 0.9 * noche) * smoothstep(0.12, 0.5, y) * (0.6 + 0.4 * sin(t * 2.0 + r * 60.0)) * (1.2 - lum);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` }));
  domo.renderOrder = -10; g.add(domo);
  // La luna mira de reojo.
  const luna = new T.Sprite(new T.SpriteMaterial({ fog: false, map: letra(T, 256, 256, (x) => { const h = x.createRadialGradient(128, 128, 60, 128, 128, 128); h.addColorStop(0, 'rgba(255,240,190,.55)'); h.addColorStop(1, 'rgba(255,240,190,0)'); x.fillStyle = h; x.fillRect(0, 0, 256, 256); x.font = `150px ${EMOJI}`; x.fillText('🌝', 128, 138); }), depthWrite: false }));
  luna.position.set(-24, 17, -48); luna.scale.setScalar(10); g.add(luna);
  g.userData = { u, domo, luna };
  return g;
}
