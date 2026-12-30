// El taller de figuras: piezas sencillas con textura que se funden en una sola malla
// por material, con su sombra de contacto ya calculada, para que el mapa vaya fluido.
import { CAPA, materialCapas, materialHojas } from './mapa-material.js';

let mate = null, brillo = null, hoja = null;
const materiales = (T) => { mate ??= materialCapas(T); hoja ??= materialHojas(T); brillo ??= new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); };
export const comunes = (T) => { materiales(T); return { mate, hoja, brillo }; };
export function olvidarMoldes() { mate?.dispose(); brillo?.dispose(); hoja?.dispose(); mate = brillo = hoja = null; geos.clear(); }

// Colores que siempre son del mismo material, para no repetirlo en cada figura.
const DE = {
  madera: ['#7a5230', '#8a5f38', '#8a5a34', '#7a4a2a', '#a56e42', '#a8743f', '#c08f5c', '#8a5a30', '#8a5330'], corteza: ['#6b5136', '#6a4a33', '#a8794a'],
  teja: ['#c9603a', '#b04f2c', '#c0633e', '#a9532f'], sillar: ['#f3dfb8', '#d9bd88', '#d8c3a0'], yeso: ['#fffaf0', '#f1d9b2', '#f6f4ec'],
};
const PORCOLOR = new Map(Object.entries(DE).flatMap(([k, l]) => l.map((c) => [c, k])));

const geos = new Map();
function plana(clave, crea, modo = 'caja') {
  if (geos.has(clave)) return geos.get(clave);
  const g = crea(); const s = g.index ? g.toNonIndexed() : g;
  const r = { p: s.attributes.position.array, n: s.attributes.normal.array, modo };
  geos.set(clave, r); return r;
}
function cajaRedonda(T, w, h, d, r) {
  const g = new T.BoxGeometry(w, h, d, 3, 3, 3); const p = g.attributes.position, n = g.attributes.normal;
  const v = new T.Vector3(), i = new T.Vector3(); const m = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let k = 0; k < p.count; k++) {
    v.fromBufferAttribute(p, k);
    // Junta los cortes en las esquinas para que las caras sigan planas.
    v.set(...[v.x, v.y, v.z].map((c, e) => { const lado = [w, h, d][e] / 2; return Math.abs(Math.abs(c) - lado) < 1e-5 ? c : Math.sign(c) * m[e]; }));
    i.set(Math.max(-m[0], Math.min(m[0], v.x)), Math.max(-m[1], Math.min(m[1], v.y)), Math.max(-m[2], Math.min(m[2], v.z)));
    v.sub(i); if (v.lengthSq() < 1e-9) v.fromBufferAttribute(n, k); v.normalize();
    n.setXYZ(k, v.x, v.y, v.z); p.setXYZ(k, i.x + v.x * r, i.y + v.y * r, i.z + v.z * r);
  }
  return g;
}

const RECORTE = { arbol: [0, 0], abeto: [1, 0], olivo: [2, 0], palma: [0, 1], hierba: [1, 1], flores: [2, 1] };
let semilla = 0;
const suerte = () => { const s = Math.sin(++semilla * 91.17) * 43758.5453; return s - Math.floor(s); };

export class Molde {
  constructor(T) {
    materiales(T); this.T = T; this.pila = [new T.Matrix4()]; this.tam = [1]; this.capa = null; this.color = new T.Color(); this.partes = [];
    const b = () => ({ p: [], n: [], c: [], t: [] }); this.buf = { mate: b(), luz: b(), hoja: b() };
  }
  // Trabaja dentro de otro sitio, giro y tamaño.
  en(pos, { giro = 0, rx = 0, rz = 0, escala = 1 }, fn) {
    const { T } = this;
    const m = new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(rx, giro, rz, 'YXZ')), new T.Vector3(escala, escala, escala));
    this.pila.push(this.pila.at(-1).clone().multiply(m)); this.tam.push(this.tam.at(-1) * escala); fn(this); this.pila.pop(); this.tam.pop();
    return this;
  }
  // Todo lo que se haga dentro lleva esa textura.
  con(capa, fn) { const antes = this.capa; this.capa = capa; fn(this); this.capa = antes; return this; }
  pon({ p, n, modo }, color, pos, tam, rot, luz) {
    const { T } = this;
    const m = new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...(rot ?? [0, 0, 0]), 'YXZ')), new T.Vector3(...tam)).premultiply(this.pila.at(-1));
    const nm = new T.Matrix3().getNormalMatrix(m).elements, e = m.elements; const b = this.buf[luz ? 'luz' : 'mate'];
    const c = this.color.set(color); const S = this.tam.at(-1); const [sx, sy, sz] = tam.map((v) => v * S);
    const capa = CAPA[this.capa ?? PORCOLOR.get(color) ?? 'liso']; const du = suerte() * 7, dv = suerte() * 7;
    const desde = b.p.length / 3; const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i], y = p[i + 1], z = p[i + 2], a = n[i], f = n[i + 1], g = n[i + 2];
      for (let k = 0; k < 3; k++) { if (p[i + k] < min[k]) min[k] = p[i + k]; if (p[i + k] > max[k]) max[k] = p[i + k]; }
      b.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
      const nx = nm[0] * a + nm[3] * f + nm[6] * g, ny = nm[1] * a + nm[4] * f + nm[7] * g, nz = nm[2] * a + nm[5] * f + nm[8] * g; const l = Math.hypot(nx, ny, nz) || 1;
      b.n.push(nx / l, ny / l, nz / l); b.c.push(c.r, c.g, c.b);
    }
    if (luz) return this;
    // Cada triángulo se textura por la cara a la que mira; lo redondo alto, enrollado.
    for (let i = 0; i < p.length; i += 9) {
      let ax = 0, ay = 0, az = 0; for (let k = 0; k < 9; k += 3) { ax += n[i + k] / sx; ay += n[i + k + 1] / sy; az += n[i + k + 2] / sz; } ax = Math.abs(ax); ay = Math.abs(ay); az = Math.abs(az);
      let a0 = null;
      for (let k = 0; k < 9; k += 3) {
        const x = p[i + k] * sx, y = p[i + k + 1] * sy, z = p[i + k + 2] * sz; let u, v;
        if (modo === 'rollo' && ay < Math.max(ax, az) * 1.5) { let a = Math.atan2(p[i + k], p[i + k + 2]); if (Math.hypot(p[i + k], p[i + k + 2]) < 1e-4) a = a0 ?? a; if (a0 === null) a0 = a; else { while (a - a0 > Math.PI) a -= 6.2832; while (a - a0 < -Math.PI) a += 6.2832; } u = a * Math.max(sx, 0.04); v = -y; } else if (ay >= ax && ay >= az) { u = x; v = z; } else if (ax > az) { u = z; v = -y; } else { u = x; v = -y; }
        b.t.push(u + du, v + dv, capa);
      }
    }
    // Bolas que rellenan la pieza: dan sombra de contacto a las vecinas.
    const med = [0, 1, 2].map((k) => (min[k] + max[k]) / 2), dim = [0, 1, 2].map((k) => (max[k] - min[k]) * [sx, sy, sz][k]); const largo = dim.indexOf(Math.max(...dim)); const r = (dim[(largo + 1) % 3] + dim[(largo + 2) % 3]) / 4; const q = r > 1e-3 ? Math.min(6, Math.max(1, Math.round(dim[largo] / (r * 2.2)))) : 0;
    const bolas = []; const v = new T.Vector3(); for (let k = 0; k < q; k++) { v.fromArray(med); v.setComponent(largo, min[largo] + ((k + 0.5) / q) * (max[largo] - min[largo])); v.applyMatrix4(m); bolas.push([v.x, v.y, v.z, r]); }
    v.fromArray(med).applyMatrix4(m); this.partes.push({ a: desde, b: b.p.length / 3, bolas, c: [v.x, v.y, v.z], R: Math.hypot(...dim) / 2 });
    return this;
  }
  esf(color, pos, r, rot, luz) { const R = (Array.isArray(r) ? Math.max(...r) : r) * this.tam.at(-1) * (this.basto ? 0.45 : 1); const [a, b] = R < 0.03 ? [6, 4] : R < 0.06 ? [8, 5] : R < 0.12 ? [11, 7] : R < 0.32 ? [15, 10] : [24, 16]; return this.pon(plana(`esf${a}`, () => new this.T.SphereGeometry(1, a, b)), color, pos, Array.isArray(r) ? r : [r, r, r], rot, luz); }
  // Caja sin redondear: para ventanas, listones y todo lo que se repite mucho.
  losa(color, pos, tam, rot, luz) { return this.pon(plana('losa', () => new this.T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), color, pos, tam, rot, luz); }
  // Desde aquí, `pos` es el centro de la base.
  caja(color, pos, [w, h, d], rot, luz) { if (Math.min(w, h, d) * this.tam.at(-1) < 0.055) return this.losa(color, pos, [w, h, d], rot, luz); const r = Math.min(0.06, Math.min(w, h, d) * 0.22); return this.pon(plana(`caja${w},${h},${d}`, () => cajaRedonda(this.T, w, h, d, r).translate(0, h / 2, 0)), color, pos, [1, 1, 1], rot, luz); }
  cil(color, pos, [a, b, h], rot, luz, n = Math.max(a, b) * this.tam.at(-1) < 0.06 ? 7 : 16) { return this.pon(plana(`cil${a / (b || 1)},${n},${b ? 1 : 0}`, () => new this.T.CylinderGeometry(b ? a / b : 1, b ? 1 : 0, 1, n).translate(0, 0.5, 0), 'rollo'), color, pos, [b || a, h, b || a], rot, luz); }
  cono(color, pos, [r, h], rot, luz, n = 20) { return this.pon(plana(`cono${n}`, () => new this.T.ConeGeometry(1, 1, n).translate(0, 0.5, 0), 'rollo'), color, pos, [r, h, r], rot, luz); }
  // Tejado a dos aguas: ancho en x, alto y fondo.
  plano() { return plana('plano', () => new this.T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)); }
  prisma(color, pos, [w, h, d], rot) { return this.pon(plana('prisma', () => { const { T } = this; const s = new T.Shape([new T.Vector2(-0.5, 0), new T.Vector2(0.5, 0), new T.Vector2(0, 1)]); return new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); }), color, pos, [w, h, d], rot); }
  toro(color, pos, [R, r], rot, luz) { return this.pon(plana(`toro${(r / R).toFixed(3)}`, () => new this.T.TorusGeometry(1, r / R, 7, 24)), color, pos, [R, R, R], rot, luz); }
  // Perfil [radio, altura] que gira: cuerpos, jarrones, campanarios.
  torno(color, pos, perfil, { rot, luz, n = Math.max(...perfil.map((q) => q[0])) * this.tam.at(-1) < 0.2 ? 16 : 24, aplasta = 1 } = {}) { const k = `torno${perfil}|${n}`; return this.pon(plana(k, () => new this.T.LatheGeometry(perfil.map(([x, y]) => new this.T.Vector2(x, y)), n), 'rollo'), color, pos, [1, 1, aplasta], rot, luz); }
  // Tubo suave por varios puntos: brazos, colas, barandillas.
  tubo(color, puntos, r0, r1 = r0, { n = this.basto ? 5 : 7, luz } = {}) { const { T } = this; const c = new T.CatmullRomCurve3(puntos.map((p) => new T.Vector3(...p))); const pasos = this.basto ? puntos.length + 1 : Math.max(5, puntos.length * 3); const g = new T.TubeGeometry(c, pasos, 1, n); const p = g.attributes.position; const o = new T.Vector3(), v = new T.Vector3(); for (let i = 0; i <= pasos; i++) { c.getPointAt(i / pasos, o); const r = r0 + ((r1 - r0) * i) / pasos; for (let j = 0; j <= n; j++) { const k = i * (n + 1) + j; v.fromBufferAttribute(p, k).sub(o).multiplyScalar(r).add(o); p.setXYZ(k, v.x, v.y, v.z); } } const s = g.toNonIndexed(); this.pon({ p: s.attributes.position.array, n: s.attributes.normal.array, modo: 'caja' }, color, [0, 0, 0], [1, 1, 1], null, luz); this.esf(color, puntos[0], r0, null, luz); return this.esf(color, puntos.at(-1), r1, null, luz); }
  // Un recorte de hojas: `tipo` elige el dibujo; `mira` es hacia dónde da la normal.
  hojas(tipo, pos, [w, h], rot, { color = '#ffffff', mira = null } = {}) {
    const { T } = this; const m = new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...(rot ?? [0, 0, 0]), 'YXZ')), new T.Vector3(w, h, 1)).premultiply(this.pila.at(-1));
    const [cx, cy] = RECORTE[tipo]; const e = 0.004; const u0 = cx / 3 + e, u1 = (cx + 1) / 3 - e, v1 = 1 - cy / 2 - e, v0 = 1 - (cy + 1) / 2 + e; const b = this.buf.hoja; const c = Array.isArray(color) ? { r: color[0], g: color[1], b: color[2] } : this.color.set(color);
    const abajo = tipo === 'arbol' || tipo === 'olivo' ? 0.5 : 0; const N = new T.Vector3(...(mira ?? [0, 0.5, 1])).transformDirection(this.pila.at(-1)); const v = new T.Vector3();
    for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { v.set(x - 0.5, y - abajo, 0).applyMatrix4(m); b.p.push(v.x, v.y, v.z); b.n.push(N.x, N.y, N.z); b.c.push(c.r, c.g, c.b); b.t.push(u0 + (u1 - u0) * x, v0 + (v1 - v0) * y); }
    return this;
  }
  // Una hoja larga que se arquea: sale de `base`, va hacia `giro`, sube y cae.
  arco(tipo, base, giro, largo, ancho, sube, cae, { color = '#ffffff', partes = 4 } = {}) {
    const { T } = this; const M = this.pila.at(-1); const [cx, cy] = RECORTE[tipo]; const e = 0.004; const u0 = cx / 3 + e, u1 = (cx + 1) / 3 - e, v1 = 1 - cy / 2 - e, v0 = 1 - (cy + 1) / 2 + e; const b = this.buf.hoja; const c = Array.isArray(color) ? { r: color[0], g: color[1], b: color[2] } : this.color.set(color); const S = Math.sin(giro), C = Math.cos(giro); const v = new T.Vector3();
    const P = (k, l) => { const d = Math.sin(Math.min(1.45, k * (0.9 + cae * 0.45))) * largo * 0.95, y = sube * k - cae * largo * k * k; return [base[0] + S * d + C * l * ancho, base[1] + y - Math.abs(l) * ancho * 0.22, base[2] + C * d - S * l * ancho]; };
    const N = new T.Vector3(S * 0.5, 0.85, C * 0.5).transformDirection(M);
    for (let i = 0; i < partes; i++) for (const m of [-0.5, 0]) { const k0 = i / partes, k1 = (i + 1) / partes; for (const [k, l] of [[k0, m], [k0, m + 0.5], [k1, m + 0.5], [k0, m], [k1, m + 0.5], [k1, m]]) { v.set(...P(k, l)).applyMatrix4(M); b.p.push(v.x, v.y, v.z); b.n.push(N.x, N.y, N.z); b.c.push(c.r, c.g, c.b); b.t.push(u0 + (u1 - u0) * (l + 0.5), v0 + (v1 - v0) * k); } }
    return this;
  }
  // Oscurece los rincones: lo que se tocan las piezas y lo que da al suelo.
  sombras(p, n, c, vale) {
    const P = this.partes;
    for (const a of P) {
      const v = []; for (const o of P) { if (o === a || Math.hypot(o.c[0] - a.c[0], o.c[1] - a.c[1], o.c[2] - a.c[2]) > a.R + o.R * 2.4) continue; for (const s of o.bolas) if (Math.hypot(s[0] - a.c[0], s[1] - a.c[1], s[2] - a.c[2]) < a.R + s[3] * 2.6) v.push(s); }
      for (let i = a.a; i < a.b; i++) {
        if (!vale[i]) continue; const k = i * 3, x = p[k], y = p[k + 1], z = p[k + 2], nx = n[k], ny = n[k + 1], nz = n[k + 2]; let luz = 1;
        for (const s of v) { const dx = s[0] - x, dy = s[1] - y, dz = s[2] - z, l2 = dx * dx + dy * dy + dz * dz, r2 = s[3] * s[3]; if (l2 > r2 * 7) continue; const l = Math.sqrt(l2) || 1e-4; const f = Math.max(0, (nx * dx + ny * dy + nz * dz) / l + 0.18) / 1.18; luz *= 1 - Math.min(0.72, f * Math.min(1, r2 / l2) * 0.85); if (luz < 0.3) break; }
        const s = Math.max(0.3, luz) * (1 - 0.16 * Math.max(0, -ny)); c[k] *= s; c[k + 1] *= s * (0.97 + 0.03 * s); c[k + 2] *= s * (0.97 + 0.03 * s);
      }
    }
  }
  hazlo() {
    const { T } = this; const g = new T.Group();
    for (const [k, mat] of [['mate', mate], ['luz', brillo], ['hoja', hoja]]) {
      const b = this.buf[k]; if (!b.p.length) continue;
      const geo = new T.BufferGeometry(); const datos = { position: [new Float32Array(b.p), 3], normal: [new Float32Array(b.n), 3], color: [new Float32Array(b.c), 3] };
      if (k === 'mate') datos.tx = [new Float32Array(b.t), 3]; if (k === 'hoja') datos.uv = [new Float32Array(b.t), 2];
      if (k === 'hoja') for (const [q, [a, t]] of Object.entries(datos)) geo.setAttribute(q, new T.BufferAttribute(a, t));
      else {
        const { idx, elige, m } = comparte(Object.values(datos));
        if (k === 'mate') { const vale = new Uint8Array(idx.length); for (let i = 0; i < m; i++) vale[elige[i]] = 1; this.sombras(datos.position[0], datos.normal[0], datos.color[0], vale); }
        for (const [q, [a, t]] of Object.entries(datos)) { const d = new Float32Array(m * t); for (let i = 0; i < m; i++) for (let e = 0; e < t; e++) d[i * t + e] = a[elige[i] * t + e]; geo.setAttribute(q, new T.BufferAttribute(d, t)); }
        geo.setIndex(new T.BufferAttribute(m < 65536 ? new Uint16Array(idx) : idx, 1));
      }
      const m = new T.Mesh(geo, mat); if (k === 'hoja') m.renderOrder = 1; if (k !== 'luz') m.castShadow = m.receiveShadow = true; g.add(m);
    }
    return g;
  }
}
// Los triángulos vecinos comparten vértice: la gráfica (y las sombras) trabajan la tercera parte.
// Devuelve { idx, elige, m }: el índice de cada vértice y cuál guarda los datos.
function comparte(listas) {
  const n = listas[0][0].length / 3, Q = listas.length; const ojo = listas.map(([a]) => new Uint32Array(a.buffer)), tam = listas.map(([, t]) => t);
  let cap = 2; while (cap < n * 2) cap *= 2; const tabla = new Int32Array(cap).fill(-1), idx = new Uint32Array(n), elige = new Uint32Array(n); let m = 0;
  for (let i = 0; i < n; i++) {
    let h = 2166136261; for (let q = 0; q < Q; q++) { const t = tam[q], o = ojo[q]; for (let k = i * t, e = k + t; k < e; k++) { h = Math.imul(h ^ o[k], 16777619); h ^= h >>> 15; } }
    let c = h & (cap - 1);
    for (;;) {
      const j = tabla[c]; if (j < 0) { tabla[c] = m; elige[m] = i; idx[i] = m++; break; }
      const v = elige[j]; let igual = true; for (let q = 0; q < Q && igual; q++) { const t = tam[q], o = ojo[q]; for (let k = 0; k < t; k++) if (o[i * t + k] !== o[v * t + k]) { igual = false; break; } }
      if (igual) { idx[i] = j; break; } c = (c + 1) & (cap - 1);
    }
  }
  return { idx, elige, m };
}
export const pieza = (T, fn) => { const m = new Molde(T); fn(m); return m.hazlo(); };
export const gajo = (T, clave, crea) => plana(clave, crea);
