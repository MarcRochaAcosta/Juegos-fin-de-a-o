// La ficha de cada persona en 3D, con todo lo que se haya puesto en el vestidor.
// Los adornos se juntan en tres mallas (brillo, metal y tela): así diez personas
// muy disfrazadas le cuestan a la gráfica casi lo mismo que diez peones lisos.
import { METALES, anoNuevo, inicialDe } from './aspecto.js';
import { urlFoto } from './retrato.js';
import { DIBUJO_CARA, DIBUJO_CUELLO, DIBUJO_GAFAS, ESTAMPADO, EXTRA_CUERPO, PERFIL, ovalo } from './trazos.js';
import { GOLD, lacquer, metal } from './tres.js';

const EMOJI = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const P = 1 / 75; // un punto de los dibujos
const R = 0.4; // radio de la cabeza
const CENTRO = 0.92; // altura de la cabeza
const ROJO = '#d3142c', CREMA = '#fffaf0', NEGRO = '#26161c', ORO = '#f6c453';

/* ---------- Formas ---------- */
const torno = (T, puntos, n = 36, desde = 0, largo = Math.PI * 2) => new T.LatheGeometry(puntos.map(([x, y]) => new T.Vector2(Math.max(x, 0.0001), y)), n, desde, largo);
// Tubo que cambia de grosor: [x, y, z, radio] por donde pasa.
function manga(T, pasa, lados = 12, tramos = 22) {
  const eje = new T.CatmullRomCurve3(pasa.map(([x, y, z]) => new T.Vector3(x, y, z)));
  const g = new T.TubeGeometry(eje, tramos, 1, lados);
  const p = g.attributes.position; const c = new T.Vector3(), v = new T.Vector3();
  for (let i = 0; i <= tramos; i++) {
    const t = i / tramos; const k = t * (pasa.length - 1); const a = Math.min(Math.floor(k), pasa.length - 2);
    const r = pasa[a][3] + (pasa[a + 1][3] - pasa[a][3]) * (k - a);
    eje.getPointAt(t, c);
    for (let j = 0; j <= lados; j++) { const n = i * (lados + 1) + j; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(r).add(c); p.setXYZ(n, v.x, v.y, v.z); }
  }
  g.computeVertexNormals();
  return g;
}
const radioEn = (perfil, y) => { let r = 0.1; for (let i = 1; i < perfil.length - 1; i++) { const [r0, y0] = perfil[i], [r1, y1] = perfil[i + 1]; if (y >= y0 && y <= y1) { r = r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1); break; } } return Math.max(r, 0.06); };

// Lee un trazo de trazos.js y devuelve su contorno, ya con la `y` hacia arriba.
function contorno(T, d) {
  const v = d.match(/[MLCQZ]|-?[\d.]+/g); const s = new T.Path(); let i = 0, orden = 'M';
  const n = () => Number(v[i++]);
  while (i < v.length) {
    if (/[MLCQZ]/.test(v[i])) orden = v[i++];
    if (orden === 'Z') break;
    if (orden === 'M') { s.moveTo(n(), -n()); orden = 'L'; } else if (orden === 'L') s.lineTo(n(), -n());
    else if (orden === 'Q') s.quadraticCurveTo(n(), -n(), n(), -n()); else s.bezierCurveTo(n(), -n(), n(), -n(), n(), -n());
  }
  const p = s.getPoints(9).filter((a, k, l) => k === 0 || a.distanceTo(l[k - 1]) > 0.02);
  if (p[0].distanceTo(p.at(-1)) < 0.02) p.pop();
  return p;
}
// Los sitios donde se pegan los dibujos: la bola de la cabeza o el cuerpo.
const enCabeza = (x, y, h) => { const q = Math.min(0.97, Math.hypot(x, y) / 30); const m = Math.hypot(x, y) || 1; const nx = (x / m) * q, ny = (y / m) * q, nz = Math.sqrt(1 - q * q); const r = (30 + h) * P; return [nx * r, ny * r, nz * r, nx, ny, nz]; };
const enCuerpo = (perfil) => (x, y, h) => { const alto = CENTRO + y * P; const r = radioEn(perfil, alto); const a = (x * P) / Math.max(r, 0.12); const q = r + h * P; return [Math.sin(a) * q, alto, Math.cos(a) * q, Math.sin(a), 0, Math.cos(a)]; };
// Pega un dibujo plano sobre una superficie curva, con su grosor.
function pega(T, d, sitio, { huecos = [], grosor = 1.5, sale = 1 } = {}) {
  const borde = contorno(T, d); const agujeros = huecos.map((x) => contorno(T, x));
  if (T.ShapeUtils.isClockWise(borde)) borde.reverse();
  for (const a of agujeros) if (!T.ShapeUtils.isClockWise(a)) a.reverse();
  const todos = [...borde, ...agujeros.flat()];
  const pos = [], nor = [];
  const pon = (x, y, h, n) => { const s = sitio(x, y, h); pos.push(s[0], s[1], s[2]); nor.push(...(n ?? s.slice(3))); };
  const lejos = (a, b) => Math.hypot(a.x - b.x, a.y - b.y); const medio = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const MAX = 5;
  const parte = (a, b, c) => {
    const l = [lejos(a, b), lejos(b, c), lejos(c, a)]; const m = Math.max(...l);
    if (m <= MAX) { for (const p of [a, b, c]) pon(p.x, p.y, sale + grosor); return; }
    if (m === l[0]) { const q = medio(a, b); parte(a, q, c); parte(q, b, c); } else if (m === l[1]) { const q = medio(b, c); parte(a, b, q); parte(a, q, c); } else { const q = medio(c, a); parte(a, b, q); parte(q, b, c); }
  };
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(borde, agujeros)) {
    const [p, q, r] = [todos[a], todos[b], todos[c]];
    if ((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0) parte(p, q, r); else parte(p, r, q);
  }
  const lado = (a, b) => {
    if (lejos(a, b) > MAX) { const q = medio(a, b); lado(a, q); lado(q, b); return; }
    const l = lejos(a, b) || 1; const n = [(b.y - a.y) / l, -(b.x - a.x) / l, 0.2]; const t = sale + grosor;
    for (const [p, h] of [[a, -0.6], [b, -0.6], [b, t], [a, -0.6], [b, t], [a, t]]) pon(p.x, p.y, h, n);
  };
  for (const l of [borde, ...agujeros]) l.forEach((p, i) => lado(p, l[(i + 1) % l.length]));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  return g;
}
// Junta muchas formas en una sola malla; el color va en cada vértice.
function junta(T, trozos) {
  const pos = [], nor = [], col = [], uv = [], idx = [];
  const c = new T.Color();
  for (const { g, color } of trozos) {
    const base = pos.length / 3; const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; c.set(color);
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); uv.push(u?.getX(i) ?? 0, u?.getY(i) ?? 0); }
    if (g.index) for (const i of g.index.array) idx.push(base + i); else for (let i = 0; i < p.count; i++) idx.push(base + i);
    g.dispose();
  }
  const g = new T.BufferGeometry();
  for (const [k, l, t] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(l, t));
  g.setIndex(idx);
  g.userData.comun = true; // la ficha se encarga de borrarla
  return g;
}

/* ---------- Materiales ---------- */
let comunes = null;
function materiales(T) {
  if (comunes) return comunes;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) { x.fillStyle = `rgb(${128 + (Math.random() - 0.5) * 210},${128 + (Math.random() - 0.5) * 210},200)`; x.fillRect(i * 2, j * 2, 2, 2); }
  const brillos = new T.CanvasTexture(c); brillos.wrapS = brillos.wrapT = T.RepeatWrapping;
  const a = document.createElement('canvas'); a.width = 640; a.height = 232;
  const y = a.getContext('2d'); y.textAlign = 'center'; y.textBaseline = 'middle'; y.font = '214px Shrikhand, serif'; y.lineJoin = 'round';
  const ancho = Math.min(1, 590 / y.measureText(anoNuevo()).width);
  y.setTransform(ancho, 0, 0, 1, 320, 124); y.strokeStyle = '#5c0a18'; y.lineWidth = 26; y.strokeText(anoNuevo(), 0, 0); y.fillStyle = '#ffc93c'; y.fillText(anoNuevo(), 0, 0);
  const ano = new T.CanvasTexture(a); ano.encoding = T.sRGBEncoding; ano.anisotropy = 8;
  comunes = {
    brillo: new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.12 }),
    metal: new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.62, roughness: 0.28, side: T.DoubleSide }),
    tela: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: T.DoubleSide }),
    luz: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    ano: new T.MeshStandardMaterial({ map: ano, transparent: true, alphaTest: 0.35, roughness: 0.35, metalness: 0.2, emissive: '#ffffff', emissiveMap: ano, emissiveIntensity: 0.25, side: T.DoubleSide }),
    brillos, anoMapa: ano,
  };
  return comunes;
}
export function olvidarFichas() { if (comunes) for (const m of Object.values(comunes)) m.dispose(); comunes = null; }

const color = (c, l) => (c === 'acento' ? l.acento : c === 'color' ? l.color : c);
function dibuja(x, lista, l) {
  for (const [d, relleno, linea, w, op] of lista) {
    const p = new Path2D(d); x.globalAlpha = op ?? 1;
    if (relleno) { x.fillStyle = color(relleno, l); x.fill(p); }
    if (linea) { x.strokeStyle = color(linea, l); x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.stroke(p); }
    x.globalAlpha = 1;
  }
}
function lienzo(T, w, h, pinta) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); pinta(x);
  const map = new T.CanvasTexture(c); map.encoding = T.sRGBEncoding; map.anisotropy = 8;
  return [map, x];
}
function pielCabeza(T, l, nombre) {
  const G = 6.7; // píxeles por punto
  const [map, x] = lienzo(T, 1024, 512, (k) => {
    k.fillStyle = l.color; k.fillRect(0, 0, 1024, 512);
    k.textAlign = 'center'; k.textBaseline = 'middle';
    if (DIBUJO_CARA[l.simbolo]) { k.setTransform(G, 0, 0, G, 256, 256); dibuja(k, DIBUJO_CARA[l.simbolo], l); return; }
    k.fillStyle = CREMA; k.beginPath(); k.arc(256, 256, 158, 0, 7); k.fill();
    if (l.simbolo === 'inicial') { k.font = '236px Shrikhand, serif'; k.fillStyle = '#b3122a'; k.fillText(inicialDe(nombre), 256, 272); } else if (l.simbolo !== 'foto') { k.font = `212px ${EMOJI}`; k.fillStyle = '#22040b'; k.fillText(l.simbolo, 256, 272); }
  });
  if (l.simbolo === 'foto' && l.foto) {
    const img = new Image();
    img.onload = () => { x.save(); x.beginPath(); x.arc(256, 256, 176, 0, 7); x.clip(); x.drawImage(img, 80, 80, 352, 352); x.restore(); map.needsUpdate = true; };
    img.crossOrigin = 'anonymous'; img.src = urlFoto(l.foto);
  }
  const neon = l.acabado === 'neon';
  return new T.MeshPhysicalMaterial({ map, color: '#d6d0ca', roughness: l.acabado === 'mate' ? 0.85 : 0.3, clearcoat: l.acabado === 'mate' ? 0 : 0.8, clearcoatRoughness: 0.1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: neon ? 0.5 : 0.12 });
}
function pielCuerpo(T, l) {
  const c = { color: l.color };
  if (l.dibujo !== 'liso') {
    [c.map] = lienzo(T, 256, 256, (k) => { k.fillStyle = l.color; k.fillRect(0, 0, 256, 256); k.setTransform(16, 0, 0, 16, 0, 0); dibuja(k, ESTAMPADO[l.dibujo], l); });
    c.map.wrapS = c.map.wrapT = T.RepeatWrapping; c.color = '#ffffff';
  }
  switch (l.acabado) {
    case 'mate': return new T.MeshStandardMaterial({ ...c, roughness: 0.95 });
    case 'metal': return new T.MeshStandardMaterial({ ...c, metalness: 0.88, roughness: 0.22 });
    case 'perla': return new T.MeshPhysicalMaterial({ ...c, metalness: 0.35, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [180, 520] });
    case 'purpurina': return new T.MeshStandardMaterial({ ...c, metalness: 0.85, roughness: 0.28, normalMap: materiales(T).brillos, normalScale: new T.Vector2(1.3, 1.3) });
    case 'gominola': return new T.MeshPhysicalMaterial({ ...c, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.74, emissive: l.color, emissiveIntensity: 0.22 });
    case 'neon': return new T.MeshStandardMaterial({ ...c, roughness: 0.5, emissive: c.map ? '#ffffff' : l.color, emissiveMap: c.map ?? null, emissiveIntensity: 0.55 });
    default: return Object.assign(lacquer(T, c.color, 0.3), c.map ? { map: c.map } : {});
  }
}

/* ---------- Gorros. Medidas desde el centro de la cabeza ---------- */
const GORRO = {
  fiesta(T, pon, l) {
    const n = 7, h = 0.56, r = 0.235;
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; pon('brillo', new T.CylinderGeometry(Math.max(0.002, r * (1 - b)), r * (1 - a), h / n, 28, 1, true).translate(0, 0.29 + h * ((a + b) / 2), 0), i % 2 ? CREMA : l.acento); }
    pon('metal', new T.IcosahedronGeometry(0.075, 1).translate(0, 0.86, 0), ORO);
  },
  barretina(T, pon) {
    pon('tela', manga(T, [[0, 0.2, 0, 0.365], [0.005, 0.38, 0, 0.35], [0.06, 0.55, 0, 0.26], [0.22, 0.62, 0.02, 0.18], [0.38, 0.52, 0.05, 0.135], [0.45, 0.34, 0.07, 0.11], [0.46, 0.2, 0.08, 0.085], [0.46, 0.14, 0.08, 0.01]], 22, 40), ROJO);
    pon('tela', torno(T, [[0.33, 0.12], [0.392, 0.12], [0.405, 0.18], [0.395, 0.27], [0.35, 0.29]]), '#1b0f14');
  },
  noel(T, pon) {
    pon('tela', manga(T, [[0, 0.12, 0, 0.39], [0.005, 0.36, 0, 0.35], [0.07, 0.56, 0, 0.24], [0.24, 0.62, 0.02, 0.16], [0.39, 0.5, 0.05, 0.1], [0.45, 0.32, 0.07, 0.05]], 22, 36), ROJO);
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; pon('tela', new T.IcosahedronGeometry(0.084 + (i % 3) * 0.01, 1).translate(Math.cos(a) * 0.345, 0.21 + (i % 2) * 0.03, Math.sin(a) * 0.345), CREMA); }
    pon('tela', new T.IcosahedronGeometry(0.1, 2).translate(0.455, 0.27, 0.07), CREMA);
  },
  corona(T, pon) {
    const n = 7, m = n * 8; const pos = [], idx = [];
    for (let i = 0; i <= m; i++) { const a = (i / m) * 6.283; const pico = Math.abs(((i / 8) % 1) * 2 - 1); const y = 0.42 + pico * 0.24; const r = 0.3 + (y - 0.24) * 0.14; pos.push(Math.sin(a) * 0.3, 0.24, Math.cos(a) * 0.3, Math.sin(a) * r, y, Math.cos(a) * r); if (i < m) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    pon('metal', g, ORO); pon('metal', new T.TorusGeometry(0.305, 0.026, 10, 48).rotateX(Math.PI / 2).translate(0, 0.25, 0), ORO);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; pon('metal', new T.SphereGeometry(0.036, 14, 10).translate(Math.sin(a) * 0.362, 0.675, Math.cos(a) * 0.362), CREMA); pon('brillo', new T.OctahedronGeometry(0.042, 1).translate(Math.sin(a + 0.449) * 0.322, 0.34, Math.cos(a + 0.449) * 0.322), ['#e8173c', '#2f7fe0', '#1f9d6b'][i % 3]); }
  },
  chistera(T, pon, l) {
    pon('brillo', torno(T, [[0.2, 0.3], [0.38, 0.32], [0.41, 0.345], [0.38, 0.352], [0.225, 0.345], [0.225, 0.5], [0.25, 0.82], [0.235, 0.835], [0, 0.83]], 40), NEGRO);
    pon('tela', torno(T, [[0.228, 0.345], [0.236, 0.35], [0.242, 0.47], [0.228, 0.475]], 40), l.acento);
  },
  diablo(T, pon) { for (const s of [-1, 1]) pon('brillo', manga(T, [[s * 0.22, 0.24, 0, 0.12], [s * 0.36, 0.38, 0.01, 0.1], [s * 0.4, 0.52, 0.04, 0.062], [s * 0.31, 0.68, 0.08, 0.008]], 14, 20), ROJO); },
  gato(T, pon, l) {
    for (const s of [-1, 1]) {
      const pinta = (r, h, z, c) => pon('brillo', new T.ConeGeometry(r, h, 24).scale(1, 1, 0.42).translate(0, h / 2, z).rotateZ(-s * 0.36).translate(s * 0.215, 0.24, 0), c);
      pinta(0.17, 0.4, 0, l.color); pinta(0.1, 0.27, 0.05, '#ff9fb8');
    }
  },
  aureola(T, pon) { pon('luz', new T.TorusGeometry(0.25, 0.036, 12, 48).rotateX(Math.PI / 2).translate(0, 0.58, 0), '#ffd75e'); },
  corcho(T, pon) {
    pon('tela', torno(T, [[0.12, 0.3], [0.128, 0.36], [0.128, 0.53], [0.2, 0.6], [0.215, 0.7], [0.17, 0.78], [0, 0.79]], 32), '#d9ab6c');
    for (const [r, y] of [[0.134, 0.5], [0.215, 0.66]]) pon('metal', new T.TorusGeometry(r, 0.012, 6, 32).rotateX(Math.PI / 2).translate(0, y, 0), '#cfd6df');
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; const c = Math.cos(a), s = Math.sin(a); pon('metal', manga(T, [[c * 0.134, 0.5, s * 0.134, 0.012], [c * 0.217, 0.62, s * 0.217, 0.012], [c * 0.217, 0.7, s * 0.217, 0.012], [c * 0.17, 0.79, s * 0.17, 0.012], [0, 0.802, 0, 0.012]], 6, 14), '#cfd6df'); }
  },
  cascos(T, pon, l) {
    pon('brillo', new T.TorusGeometry(0.445, 0.042, 12, 40, Math.PI).translate(0, 0.02, 0), NEGRO);
    for (const s of [-1, 1]) { pon('brillo', new T.CylinderGeometry(0.15, 0.15, 0.1, 32).rotateZ(Math.PI / 2).translate(s * 0.44, 0, 0), l.acento); pon('tela', new T.TorusGeometry(0.115, 0.045, 10, 30).rotateY(Math.PI / 2).translate(s * 0.39, 0, 0), NEGRO); }
  },
};

/* ---------- La ficha ---------- */
export function ficha(T, { name = '', aspecto: l }) {
  const m = materiales(T);
  const perfil = PERFIL[l.cuerpo];
  const abajo = { brillo: [], metal: [], tela: [], luz: [] }; // del cuello a los pies
  const arriba = { brillo: [], metal: [], tela: [], luz: [] }; // en la cabeza
  const metalico = METALES.includes(l.acento);
  const enAbajo = (capa, g, c) => abajo[capa].push({ g, color: c });
  const enArriba = (capa, g, c) => arriba[capa].push({ g, color: c });
  const conAcento = metalico ? 'metal' : 'brillo';

  // Cuerpo, con el estampado medido a lo largo del perfil para que no se deforme
  const tronco = torno(T, perfil, 44);
  { const largo = [0]; for (let i = 1; i < perfil.length; i++) largo.push(largo[i - 1] + Math.hypot(perfil[i][0] - perfil[i - 1][0], perfil[i][1] - perfil[i - 1][1]));
    const uv = tronco.attributes.uv, p = tronco.attributes.position; const n = perfil.length;
    for (let i = 0; i < uv.count; i++) { uv.setXY(i, uv.getX(i) * 8, largo[i % n] / 0.2133); if (l.cuerpo === 'fantasma') { const y = p.getY(i); if (y < 0.2) { const a = Math.atan2(p.getX(i), p.getZ(i)); const k = 1 + 0.11 * Math.sin(a * 8) * (1 - y / 0.2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } }
    if (l.cuerpo === 'fantasma') tronco.computeVertexNormals(); }
  const partes = [{ g: tronco, color: '#ffffff' }];
  const base = ['persona', 'cohete', 'tio'].includes(l.cuerpo);
  if (l.cuerpo === 'persona') for (const s of [-1, 1]) {
    partes.push({ g: manga(T, [[s * 0.13, 0.47, 0, 0.06], [s * 0.28, 0.44, 0.03, 0.06], [s * 0.4, 0.52, 0.07, 0.055], [s * 0.46, 0.66, 0.1, 0.05]], 12, 16), color: '#ffffff' });
    enAbajo('brillo', new T.SphereGeometry(0.08, 18, 14).translate(s * 0.47, 0.71, 0.11), CREMA);
    enAbajo('brillo', new T.SphereGeometry(0.12, 20, 14).scale(1, 0.62, 1.35).translate(s * 0.125, 0.105, 0.05), '#3a1a22');
  }
  if (l.cuerpo === 'cohete') {
    for (let i = 0; i < 4; i++) { const g = new T.Shape(); g.moveTo(0.18, 0.34); g.quadraticCurveTo(0.4, 0.26, 0.4, 0.05); g.quadraticCurveTo(0.3, 0.11, 0.14, 0.11); enAbajo(conAcento, new T.ExtrudeGeometry(g, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.018).rotateY(i * 1.571 + 0.785), l.acento); }
    enAbajo('brillo', pega(T, ovalo(0, 44, 7), enCuerpo(perfil), { grosor: 1, sale: 0 }), '#bfe9ff');
    enAbajo('metal', new T.TorusGeometry(0.1, 0.022, 10, 32).translate(0, CENTRO - 44 * P, radioEn(perfil, CENTRO - 44 * P) + 0.005), l.acento);
  }
  if (l.cuerpo === 'tio') for (const [x, z, a] of [[-0.14, 0.13, 0.3], [0.14, 0.13, 0.3], [0, -0.17, -0.3]]) enAbajo('tela', manga(T, [[x, 0.22, z * 0.8, 0.045], [x * 1.4, 0.02, z + a * 0.3, 0.035]], 10, 4), '#7a4a26');
  if (l.cuerpo === 'copa') enAbajo('metal', new T.TorusGeometry(0.305, 0.014, 8, 48).rotateX(Math.PI / 2).translate(0, 0.545, 0), l.acento);
  if (l.cuerpo === 'tio' || l.cuerpo === 'botella') EXTRA_CUERPO[l.cuerpo].delante.forEach(([d, c], i) => enAbajo('tela', pega(T, d, enCuerpo(perfil), { grosor: 0.6 + i * 0.6, sale: 0.4 }), color(c, l)));
  if (base) enAbajo(conAcento, new T.CylinderGeometry(0.33, 0.35, 0.05, 48).translate(0, 0.025, 0), l.acento);
  else if (l.cuerpo !== 'fantasma') enAbajo(conAcento, new T.TorusGeometry(perfil[1][0] + 0.015, 0.03, 10, 48).rotateX(Math.PI / 2).translate(0, 0.045, 0), l.acento);
  const cuello = radioEn(perfil, 0.53);
  if (l.cuello === 'nada' && l.cuerpo !== 'copa') enAbajo(conAcento, new T.TorusGeometry(cuello + 0.006, 0.03, 10, 36).rotateX(Math.PI / 2).translate(0, 0.54, 0), l.acento);

  // Al cuello
  const enPecho = enCuerpo(perfil); const y0 = 0.5, r0 = radioEn(perfil, y0);
  if (l.cuello === 'pajarita') { for (const s of [-1, 1]) enAbajo('brillo', new T.ConeGeometry(0.125, 0.23, 20).scale(1, 1, 0.5).rotateZ(s * 1.571).translate(s * 0.115, y0, r0 + 0.07), l.acento); enAbajo('brillo', new T.SphereGeometry(0.052, 16, 12).translate(0, y0, r0 + 0.09), l.acento); }
  if (l.cuello === 'corbata') DIBUJO_CUELLO.corbata.slice(0, 1).forEach(([d]) => { enAbajo('brillo', pega(T, d, enPecho, { grosor: 1.6, sale: 1 }), l.acento); enAbajo('brillo', pega(T, 'M-4.8 26.5 L4.8 26.5 L3.4 33.4 L-3.4 33.4 Z', enPecho, { grosor: 2.4, sale: 1.6 }), l.acento); });
  if (l.cuello === 'bufanda') {
    enAbajo('tela', new T.TorusGeometry(r0 + 0.045, 0.07, 12, 40).rotateX(Math.PI / 2).translate(0, 0.51, 0), l.acento);
    enAbajo('tela', pega(T, 'M5 30 L15 29 L17 55 L7 56 Z', enPecho, { grosor: 2.4, sale: 1.4 }), l.acento); enAbajo('tela', pega(T, 'M6.6 49 L16.6 48 L16.9 51.4 L6.8 52.4 Z', enPecho, { grosor: 3, sale: 1.4 }), CREMA);
  }
  if (l.cuello === 'capa') {
    const g = torno(T, [[cuello + 0.05, 0.56], [Math.max(cuello + 0.07, 0.25), 0.47], [0.36, 0.28], [0.45, 0.07]], 60, 1.05, Math.PI * 2 - 2.1); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); const a = Math.atan2(p.getX(i), p.getZ(i)); const k = 1 + 0.07 * Math.sin(a * 11) * Math.max(0, (0.55 - y) * 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals(); enAbajo('tela', g, l.acento);
    enAbajo('tela', new T.TorusGeometry(cuello + 0.045, 0.028, 8, 36).rotateX(Math.PI / 2).translate(0, 0.555, 0), l.acento);
    for (const s of [-1, 1]) enAbajo('metal', new T.SphereGeometry(0.038, 14, 10).translate(s * 0.1, 0.545, Math.sqrt(Math.max(0.01, (cuello + 0.05) ** 2 - 0.01)) + 0.015), ORO);
  }
  if (l.cuello === 'medalla') {
    for (const s of [-1, 1]) enAbajo('tela', pega(T, `M${s * 13} 26 L${s * 9} 26 L${s * -1.6} 41.5 L${s * 1.8} 41.5 Z`, enPecho, { grosor: 1, sale: 0.8 }), '#c41127');
    enAbajo('metal', pega(T, ovalo(0, 45.5, 7), enPecho, { grosor: 2, sale: 1.4 }), ORO); enAbajo('metal', pega(T, DIBUJO_CUELLO.medalla[2][0], enPecho, { grosor: 3, sale: 1.4 }), '#d98a2c');
  }
  if (l.cuello === 'uvas') for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; enAbajo('brillo', new T.SphereGeometry(0.058, 16, 12).translate(Math.sin(a) * (r0 + 0.05), 0.5 - Math.max(0, Math.cos(a)) * 0.05, Math.cos(a) * (r0 + 0.05)), i % 3 ? '#a6cc38' : '#bfe04e'); }
  if (l.cuello === 'espumillon') for (let i = 0; i < 260; i++) {
    const a = (i / 260) * 6.283, b = i * 2.4; const g = new T.ConeGeometry(0.021, 0.095, 3).translate(0, 0.052, 0).rotateZ(b).rotateY(a); enAbajo('metal', g.translate(Math.sin(a) * (r0 + 0.04), 0.51, Math.cos(a) * (r0 + 0.04)), i % 3 ? l.acento : '#fff3dc');
  }

  // En la cabeza
  const ladea = ['barretina', 'noel'].includes(l.gorro) ? -0.2 : 0; // echado hacia atrás, para que se vea la cara
  GORRO[l.gorro]?.(T, (capa, f, c) => enArriba(capa, f.rotateX(ladea), c), l);
  for (const p of DIBUJO_GAFAS[l.gafas] ?? []) {
    const c = color(p.c, l);
    if (p.bola) enArriba('brillo', new T.SphereGeometry(p.bola[2] * P, 24, 18).translate(p.bola[0] * P, -p.bola[1] * P, R + 0.05), c);
    else if (p.cinta) { const giro = Math.atan2(p.cinta[0] - p.cinta[1], 57.4); enArriba('tela', new T.TorusGeometry(Math.sqrt(R * R - 0.0128) + 0.006, 0.016, 8, 60).rotateX(Math.PI / 2).rotateZ(giro).translate(0, 0.113, 0), c); } else enArriba(c === l.acento && metalico ? 'metal' : 'brillo', pega(T, p.t, enCabeza, { huecos: p.h, grosor: p.g, sale: p.s }), c);
  }

  const g = new T.Group(), alma = new T.Group(), todo = new T.Group(), testa = new T.Group();
  alma.position.y = 0.6; todo.position.y = -0.6; testa.position.y = CENTRO; testa.rotation.x = -0.14;
  const cuerpo = new T.Mesh(junta(T, partes), pielCuerpo(T, l));
  const bola = new T.SphereGeometry(R, 44, 30); bola.userData.comun = true;
  const cabeza = new T.Mesh(bola, pielCabeza(T, l, name));
  cabeza.castShadow = true; cuerpo.castShadow = true;
  testa.add(cabeza); todo.add(cuerpo, testa); alma.add(todo); g.add(alma);
  for (const [donde, capas] of [[todo, abajo], [testa, arriba]]) for (const [capa, lista] of Object.entries(capas)) if (lista.length) { const malla = new T.Mesh(junta(T, lista), m[capa]); malla.castShadow = capa !== 'luz'; donde.add(malla); }
  if (l.gafas === 'ano') { const a = new T.SphereGeometry(R + 0.035, 40, 10, Math.PI / 2 - 1.02, 2.04, Math.PI / 2 - 0.36, 0.72); a.userData.comun = true; testa.add(new T.Mesh(a, m.ano)); }
  Object.assign(g.userData, {
    cabeza, cuerpo, alma, baile: l.baile, alto: { fiesta: 0.55, chistera: 0.44, corcho: 0.4, corona: 0.32, barretina: 0.3, noel: 0.3, diablo: 0.26, gato: 0.22, aureola: 0.24 }[l.gorro] ?? 0,
    olvida() { todo.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); for (const x of [cuerpo, cabeza]) { x.material.map?.dispose(); x.material.dispose(); } },
  });
  // Se guardan los materiales de verdad por si un minijuego la chamusca.
  g.userData.piel = [cabeza.material, cuerpo.material];
  return g;
}

/* ---------- Bailes: mueven la ficha por dentro, sin tocar dónde está ---------- */
export function quieta(g) { const { alma } = g.userData; alma.position.set(0, 0.6, 0); alma.rotation.set(0, 0, 0); alma.scale.set(1, 1, 1); }
const BAILE = {
  saltos(a, t) { const s = Math.abs(Math.sin(t * 5)); a.position.y += s * 0.4; const k = 1 - Math.max(0, 0.25 - s) * 0.5; a.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); },
  giro(a, t) { a.rotation.y = t * 10; a.rotation.z = Math.sin(t * 3) * 0.14; a.position.y += 0.06; },
  meneo(a, t) { a.rotation.z = Math.sin(t * 7) * 0.3; a.position.x = Math.sin(t * 7) * 0.16; a.position.y += Math.abs(Math.cos(t * 7)) * 0.1; },
  voltereta(a, t) { const k = (t * 0.85) % 1; const v = Math.min(1, k / 0.62); a.position.y += Math.sin(v * Math.PI) * 0.95; a.rotation.x = v * v * (3 - 2 * v) * Math.PI * 2; },
  flota(a, t) { a.position.y += 0.42 + Math.sin(t * 2.2) * 0.1; a.rotation.y = Math.sin(t * 1.1) * 0.7; a.rotation.z = Math.sin(t * 1.7) * 0.08; },
  tembleque(a, t) { a.position.x = Math.sin(t * 47) * 0.045; a.rotation.z = Math.sin(t * 39) * 0.09; a.rotation.y = Math.sin(t * 6) * 0.5; a.position.y += Math.abs(Math.sin(t * 23)) * 0.05; },
};
export function baila(g, t, i = 0) { quieta(g); BAILE[g.userData.baile]?.(g.userData.alma, t + i * 0.37); }

/* ---------- Estelas: lo que va soltando la ficha al moverse ---------- */
const CHISPA = { chispas: ['✨'], confeti: ['🎊', '🎉'], fuego: ['🔥'], uvas: ['🍇'], amor: ['💖', '💘'], humo: ['💨', '☁️'], arco: ['#ff5a4d', '#ff9440', '#ffd23f', '#8fce5a', '#4fd0e6', '#b98cff'] };
export function estelas(T, grupo, n = 44) {
  const mapas = new Map(); const v = new T.Vector3();
  const mapa = (e) => { if (!mapas.has(e)) mapas.set(e, lienzo(T, 96, 96, (x) => { if (e[0] === '#') { x.fillStyle = e; x.beginPath(); x.arc(48, 48, 34, 0, 7); x.fill(); } else { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `72px ${EMOJI}`; x.fillText(e, 48, 53); } })[0]); return mapas.get(e); };
  const todas = Array.from({ length: n }, () => { const s = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false })); s.visible = false; grupo.add(s); return { s, vida: 0, v: new T.Vector3(), r: 0 }; });
  let k = 0, cuando = 0;
  return {
    suelta(tipo, pos, dt, prisa = 0.045) {
      const tipos = CHISPA[tipo]; if (!tipos) return;
      cuando -= dt; if (cuando > 0) return; cuando = prisa;
      const o = todas[k++ % n]; o.s.material.map = mapa(tipos[k % tipos.length]); o.s.material.needsUpdate = true; o.s.visible = true;
      o.s.position.copy(pos).add(v.set((Math.random() - 0.5) * 0.36, 0.18 + Math.random() * 0.4, (Math.random() - 0.5) * 0.3)); o.vida = 1; o.v.set((Math.random() - 0.5) * 0.7, 0.35 + Math.random() * 0.8, (Math.random() - 0.5) * 0.4); o.r = (Math.random() - 0.5) * 3;
    },
    mueve(dt) { for (const o of todas) if (o.vida > 0) { o.vida -= dt * 1.05; o.s.position.addScaledVector(o.v, dt); o.s.material.rotation += o.r * dt; o.s.material.opacity = Math.min(1, Math.max(0, o.vida * 1.8)); o.s.scale.setScalar(0.2 + (1 - o.vida) * 0.24); if (o.vida <= 0) o.s.visible = false; } },
    olvida() { for (const m of mapas.values()) m.dispose(); for (const o of todas) { o.s.removeFromParent(); o.s.material.dispose(); } },
  };
}
