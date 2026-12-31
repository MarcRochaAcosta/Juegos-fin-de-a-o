// Los escenarios de los minijuegos: sitios y personajes del propio mapa, vistos de cerca.
// `escenarios[id]({ T, grupo, n, w })` monta el decorado y devuelve { aire, interior, niebla, luz, tick }.
// El suelo del mundo queda en y = −0,55; la tarima de la gente, en y = 0.
import { escaneado } from './mapa-material.js';
import { pieza } from './mapa-molde.js';
import { crearCielo } from './mapa-terreno.js';
import * as C from './mapa-catalunya.js';
import * as F from './mapa-figuras.js';
import * as M from './mapa-festa.js';

const { pinonero } = F;
const SUELO = -0.55;
const seis = Math.PI * 2;

function taller({ T, grupo }) {
  const vivos = [];
  const pon = (o, x, y, z, giro = 0, s = 1) => {
    // Lo que se mueve por su cuenta va dentro de un sitio fijo.
    const caja = new T.Group(); caja.position.set(x, y, z); caja.rotation.y = giro; caja.scale.setScalar(s); caja.add(o); grupo.add(caja);
    if (o.userData.tick) vivos.push(o.userData.tick); caja.userData = o.userData; return caja;
  };
  const real = (n, talla, x, y, z, giro = 0, op = {}) => pon(escaneado(T, n, talla, op), x, y, z, giro);
  const fijo = (fn) => { const o = pieza(T, fn); grupo.add(o); return o; };
  const cielo = (noche) => { const c = crearCielo(T); c.userData.u.noche.value = noche; c.userData.u.hondo.value = 0.3; grupo.add(c); vivos.push((t) => { c.userData.u.t.value = t; }); return c; };
  // Suelo grande con textura del mapa.
  const suelo = (capa, color, r = 34, y = SUELO, z = -8) => fijo((b) => b.con(capa, () => b.pon(b.plano(), color, [0, y, z], [r * 2, 1, r * 1.4])));
  // Agua clara en la orilla, espuma que va y viene, y azul hondo hasta el horizonte.
  const mar = (z) => {
    const u = { t: { value: 0 } };
    const m = new T.Mesh(new T.PlaneGeometry(260, 110).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: u, transparent: true,
      vertexShader: 'varying vec3 p; void main(){ p = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader: `varying vec3 p; uniform float t;
        float r(vec2 q){ return sin(q.x * 1.3 + t) * sin(q.y * 2.1 - t * 0.7) + 0.5 * sin(q.x * 3.7 - q.y * 4.3 + t * 1.6) + 0.35 * sin(q.x * 8.1 + q.y * 6.7 - t * 2.3); }
        void main(){
          float lejos = ${(z).toFixed(2)} - p.z; float o = r(p.xz) / (1.0 + max(lejos, 0.0) * 0.05); float d = lejos + sin(t * 0.8) * 0.22 + o * 0.07;
          vec3 c = mix(vec3(0.10, 0.48, 0.46), vec3(0.012, 0.13, 0.25), smoothstep(0.0, 9.0, d)); c = mix(c, vec3(0.62, 0.42, 0.40), smoothstep(14.0, 95.0, lejos) * 0.9);
          c += smoothstep(0.55, 1.5, o) * vec3(0.5, 0.34, 0.25) * 0.6;
          float e = smoothstep(0.42, 0.0, abs(d - 0.2 + o * 0.12)) + smoothstep(0.18, 0.0, abs(fract(d * 0.42 - t * 0.12) - 0.5) + o * 0.05) * smoothstep(4.5, 0.6, d) * 0.55;
          c = mix(c, vec3(0.92, 0.95, 0.94), clamp(e, 0.0, 1.0) * 0.9);
          gl_FragColor = vec4(c, smoothstep(-0.05, 0.9, d + e * 0.5));
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` }));
    // Cabos con pinos cerrando la cala
    fijo((b) => { for (const l of [-1, 1]) { b.con('acantilado', () => { for (let i = 0; i < 5; i++) b.esf('#b08a6c', [l * (15 + i * 5.5), SUELO - 0.4, z - 15 - i * 3.5], [5.2, 2.2 + i * 0.75, 3.4]); }); b.con('cesped', () => { for (let i = 0; i < 5; i++) b.esf('#55703a', [l * (15.6 + i * 5.5), SUELO + 0.75 + i * 0.42, z - 15 - i * 3.5], [4.6, 1.5 + i * 0.5, 3]); }); for (let i = 0; i < 6; i++) pinonero(b, l * (12.6 + i * 2.6), SUELO + 1.5 + i * 0.3, z - 14 - i * 1.6, 2.0, i); } });
    m.position.set(0, SUELO + 0.02, z - 54); grupo.add(m); vivos.push((t) => { u.t.value = t; }); return m;
  };
  // Ristra de bombillas que cuelga entre dos puntos.
  const ristra = (a, b, n = 18, cae = 0.7, colores = ['#ffe2a0']) => fijo((m) => { const p = []; for (let i = 0; i <= n; i++) { const k = i / n; p.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * cae, a[2] + (b[2] - a[2]) * k]); } m.tubo('#241a1c', p, 0.012, 0.012, { n: 4 }); p.forEach((q, i) => { if (i % 1 === 0) m.esf(colores[i % colores.length], [q[0], q[1] - 0.07, q[2]], 0.055, null, true); }); });
  const foco = (color, x, y, z, fuerza = 2, lejos = 16) => { const l = new T.PointLight(color, fuerza, lejos, 1.6); l.position.set(x, y, z); grupo.add(l); return l; };
  // Encima de un cajón, para que se le vea por detrás de la gente.
  const alzado = (o, x, z, giro, s, h = 0.75, ancho = 0.95 * s) => { fijo((b) => { b.con('terciopelo', () => b.caja('#7a0c1a', [x, SUELO, z], [ancho, h, 1.1])); b.con('madera', () => b.caja('#c79a3a', [x, SUELO + h - 0.05, z], [ancho + 0.1, 0.06, 1.18])); }); return pon(o, x, SUELO + h, z, giro, s); };
  return { alzado, pon, real, fijo, cielo, suelo, mar, ristra, foco, vivos, tick: (t, dt) => { for (const f of vivos) f(t, dt); } };
}

/* ---------- Figuras que solo salen aquí ---------- */
// Racimo de uvas, con sus hojas.
export const racimo = (T, color = '#9cc23a') => pieza(T, (b) => { let i = 0; for (const [y, r, n] of [[0.2, 0.2, 7], [0.06, 0.18, 6], [-0.08, 0.13, 5], [-0.21, 0.07, 3], [-0.32, 0, 1]]) for (let k = 0; k < n; k++, i++) { const a = (k / n) * seis + y * 9; b.esf(i % 4 ? color : '#b4d654', [Math.cos(a) * r, y, Math.sin(a) * r], 0.105); } b.esf(color, [0, 0.12, 0], 0.13); b.con('corteza', () => b.tubo('#6b4a2e', [[0, 0.24, 0], [0.02, 0.36, 0], [0.09, 0.45, 0]], 0.022, 0.016)); b.hojas('arbol', [0.1, 0.36, 0.05], [0.34, 0.3], [0.3, 0.4, 0.6], { color: '#c4e07a' }); });
// Los cuatro cantantes de las luces.
const cantantes = {
  cangrejo: (T) => pieza(T, (b) => { b.con('liso', () => { b.esf('#d8301f', [0, 0.42, 0], [0.42, 0.28, 0.3]); b.esf('#f0705a', [0, 0.34, 0.08], [0.34, 0.2, 0.25]); for (const s of [-1, 1]) { b.tubo('#d8301f', [[s * 0.34, 0.46, 0.05], [s * 0.56, 0.62, 0.1], [s * 0.6, 0.86, 0.12]], 0.06, 0.05); b.esf('#d8301f', [s * 0.62, 1.0, 0.12], [0.15, 0.19, 0.1]); b.cono('#e8503f', [s * 0.55, 1.1, 0.12], [0.07, 0.2], [0, 0, s * 0.3]); b.cono('#e8503f', [s * 0.7, 1.08, 0.12], [0.06, 0.2], [0, 0, -s * 0.3]); for (let i = 0; i < 3; i++) b.tubo('#b8261a', [[s * 0.3, 0.34, -0.12 + i * 0.13], [s * 0.52, 0.3, -0.16 + i * 0.16], [s * 0.56, 0, -0.18 + i * 0.18]], 0.035, 0.02); b.cil('#d8301f', [s * 0.13, 0.62, 0.16], [0.025, 0.03, 0.2]); b.esf('#ffffff', [s * 0.13, 0.86, 0.17], 0.09); b.esf('#17101a', [s * 0.12, 0.87, 0.24], 0.048); } b.esf('#5a120c', [0, 0.42, 0.31], [0.12, 0.035, 0.03]); }); }),
  pato: (T) => escaneado(T, 'rubber_duck_toy', 1.15),
  rana: (T) => pieza(T, (b) => { b.con('liso', () => { b.esf('#4f9a34', [0, 0.34, 0], [0.36, 0.33, 0.32]); b.esf('#c9e09a', [0, 0.29, 0.1], [0.27, 0.25, 0.25]); b.esf('#4f9a34', [0, 0.72, 0.06], [0.37, 0.25, 0.3]); b.esf('#c9e09a', [0, 0.64, 0.12], [0.32, 0.15, 0.26]); b.tubo('#2f5f22', [[-0.27, 0.68, 0.26], [-0.12, 0.63, 0.36], [0.12, 0.63, 0.36], [0.27, 0.68, 0.26]], 0.014, 0.014); for (const s of [-1, 1]) { b.esf('#4f9a34', [s * 0.19, 0.95, 0.08], [0.13, 0.13, 0.12]); b.esf('#fff8dc', [s * 0.19, 0.96, 0.15], [0.095, 0.1, 0.075]); b.esf('#17101a', [s * 0.18, 0.955, 0.21], [0.06, 0.035, 0.03]); b.esf('#458a2e', [s * 0.33, 0.16, 0.02], [0.15, 0.16, 0.24]); b.esf('#458a2e', [s * 0.36, 0.03, 0.26], [0.13, 0.04, 0.12]); b.tubo('#458a2e', [[s * 0.26, 0.42, 0.16], [s * 0.27, 0.2, 0.32], [s * 0.2, 0.05, 0.34]], 0.06, 0.045); } }); }),
  pinguino: (T) => { const g = new T.Group(); const p = F.pinguino(T); p.scale.setScalar(1.45); g.add(p); return g; },
};
export const cantante = (T, i) => [cantantes.cangrejo, cantantes.pato, cantantes.rana, cantantes.pinguino][i](T);
// La abuela del pueblo, en grande y de pie.
export const abuelaGrande = (T) => pieza(T, (b) => {
  F.persona(b, { ropa: '#5b3f8c', falda: true, pelo: '#d9d6de', tejido: 'lana', brazos: 'cadera' });
  b.con('tela', () => { b.torno('#f3ece0', [0, 0, 0], [[0.225, 0.13], [0.2, 0.24], [0.148, 0.38], [0.14, 0.4]], { aplasta: 0.92, n: 24 }); for (let i = 0; i < 12; i++) { const a = i * 1.9; b.esf('#c9a2e8', [Math.sin(a) * 0.17, 0.42 + (i % 3) * 0.05, Math.cos(a) * 0.13], 0.014); } });
  b.con('pelo', () => { b.esf('#d9d6de', [0, 1.01, -0.09], 0.115); }); for (const s of [-1, 1]) { b.toro('#6b4326', [s * 0.066, 0.805, 0.18], [0.047, 0.008]); b.esf('#e9b7c4', [s * 0.17, 0.72, 0.05], 0.018); } b.losa('#6b4326', [0, 0.8, 0.185], [0.03, 0.008, 0.008]);
  // Zapatilla en mano, por lo que pueda pasar
  b.con('lana', () => { b.esf('#d9527a', [0.33, 0.36, 0.14], [0.055, 0.035, 0.12], [0.5, 0.5, 0]); b.esf('#ffd6e6', [0.35, 0.39, 0.2], 0.035); });
});
// Tortilla de patatas con su plato y su porción fuera.
const tortilla = (b, x, y, z, s = 1) => b.en([x, y, z], { escala: s }, () => { b.con('liso', () => b.torno('#f4efe6', [0, 0, 0], [[0, 0], [0.7, 0], [1.2, 0.1], [1.22, 0.13], [0.7, 0.05], [0, 0.05]], { n: 40 })); b.con('yeso', () => { b.torno('#e0a834', [0, 0.05, 0], [[0, 0], [0.86, 0], [0.97, 0.1], [0.98, 0.24], [0.88, 0.34], [0, 0.36]], { n: 40 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 0.82; b.esf(['#c4822a', '#efc25a', '#b06a1f'][i % 3], [Math.cos(a) * r, 0.4, Math.sin(a) * r], [0.13, 0.02, 0.1], [0, a, 0]); } }); });
const cebolla = (T) => pieza(T, (b) => { b.con('liso', () => { b.torno('#c98a4a', [0, 0, 0], [[0, 0], [0.34, 0.05], [0.66, 0.35], [0.7, 0.6], [0.5, 0.92], [0.18, 1.12], [0.08, 1.4], [0, 1.42]], { n: 32 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * seis; b.tubo('#a86a30', [[Math.cos(a) * 0.36, 0.05, Math.sin(a) * 0.36], [Math.cos(a) * 0.71, 0.5, Math.sin(a) * 0.71], [Math.cos(a) * 0.2, 1.1, Math.sin(a) * 0.2]], 0.012, 0.008, { n: 5 }); } }); for (let i = 0; i < 5; i++) b.tubo('#7a9a3a', [[0, 1.35, 0], [Math.cos(i * 1.3) * 0.1, 1.65, Math.sin(i * 1.3) * 0.1], [Math.cos(i * 1.3) * 0.32, 1.85, Math.sin(i * 1.3) * 0.3]], 0.045, 0.015); F.ojos(b, 0.66, 0.68, 0.17, 0.09); b.tubo('#5a2a12', [[-0.13, 0.44, 0.67], [0, 0.39, 0.69], [0.13, 0.44, 0.67]], 0.018, 0.018); });
const huevo = (T) => pieza(T, (b) => { b.con('liso', () => { b.torno('#f0dcc0', [0, 0, 0], [[0, 0], [0.32, 0.04], [0.6, 0.35], [0.64, 0.65], [0.5, 1.05], [0.26, 1.34], [0, 1.44]], { n: 36 }); }); F.ojos(b, 0.76, 0.6, 0.17, 0.09); b.tubo('#5a2a12', [[-0.13, 0.5, 0.62], [0, 0.45, 0.64], [0.13, 0.5, 0.62]], 0.018, 0.018); });
const velas = (b, x, y, z) => { b.cil('#c79a3a', [x, y, z], [0.05, 0.08, 0.05]); b.cil('#f6efe0', [x, y + 0.05, z], [0.03, 0.03, 0.32]); b.esf('#ffb84a', [x, y + 0.45, z], [0.03, 0.07, 0.03], null, true); };

export const escenarios = {
  /* La noche de barraques, con la barra abierta */
  cana(k) {
    const { T, w } = k; const o = taller(k); o.cielo(1); o.suelo('tierra', '#7a5c40');
    o.fijo((b) => {
      C.montserrat(b, 6, SUELO - 0.6, -27, 3.4); b.con('cesped', () => { for (let i = 0; i < 9; i++) b.esf(i % 2 ? '#3f5230' : '#4a5f38', [(i - 4) * 7.5, SUELO - 1.4, -17 - (i % 3) * 1.5], [7, 3.2 + (i % 3) * 0.7, 3]); });
      C.masia(b, -w / 2 - 2.4, SUELO, -6.4, { s: 1.7, giro: 0.35, muro: 'yeso', color: '#dcc49a', hoja: '#a83a3a' }); C.masia(b, w / 2 + 2.6, SUELO, -6.6, { s: 1.7, giro: -0.35 }); for (const x of [-w / 2 - 0.4, w / 2 + 0.4]) F.farola(b, x, SUELO, -2.6, 1.5);
      M.taula(b, -w / 2 - 1.3, SUELO, -0.4, 2.6, 1.2); M.taula(b, w / 2 + 1.3, SUELO, -0.4, 2.6, -1.2);
    });
    o.pon(M.escenario(T), 0, SUELO, -6.2, 0, 1.75); o.pon(M.gegants(T), -w / 2 + 0.6, SUELO, -4.3, 0.2, 1.35); o.pon(M.barra(T), w / 2 - 0.9, SUELO, -4.6, -0.25, 1.5); o.pon(F.publico(T, 16, 5.4, 1.1), 0, SUELO, -4.2, Math.PI, 1.25);
    const col = ['#ff5a4a', '#ffd24a', '#a6f04a', '#5ac0ff']; o.ristra([-w / 2 - 2, 5, -3.4], [0, 4.9, -3.2], 24, 0.8, col); o.ristra([0, 4.9, -3.2], [w / 2 + 2, 5, -3.4], 24, 0.8, col);
    o.foco('#ffb35c', -4.4, 3, -1.8, 1.9); o.foco('#ffb35c', 4.4, 3, -1.8, 1.9);
    return { ...o, aire: 0.3, niebla: ['#2c1838', 18, 66], luz: ['#ffe2c0', 0.85] };
  },
  /* La Fira de noche */
  patata(k) {
    const { T, w } = k; const o = taller(k); o.cielo(1); o.suelo('panot', '#7d7388'); const q = w / 2;
    o.pon(M.noria(T), -q - 0.2, SUELO, -6.8, 0.15, 1.75); o.pon(M.tunel(T), 0.6, SUELO, -6.4, 0, 1.75); o.pon(M.russa(T), q + 1.6, SUELO, -7.6, -0.2, 1.6); o.pon(M.cotxes(T), q + 0.6, SUELO, -3.2, -0.3, 1.0); o.pon(F.publico(T, 14, 4, 1), -2.6, SUELO, -4.6, 0.1, 1.3);
    o.fijo((b) => { for (const x of [-q - 1.2, -1.6, 3.0]) F.farola(b, x, SUELO, -4.0, 1.6, '#7a2fc4'); });
    const col = ['#ff5fb7', '#ffe14d', '#6fe0ff', '#a6f04a']; o.ristra([-q - 2, 5.2, -3.8], [0, 5, -3.6], 26, 0.9, col); o.ristra([0, 5, -3.6], [q + 2, 5.2, -3.8], 26, 0.9, col);
    o.foco('#ff8ad0', -4.4, 3, -2.4, 1.8); o.foco('#8ab8ff', 4.4, 3, -2.4, 1.8);
    return { ...o, aire: 0.28, niebla: ['#241246', 18, 66], luz: ['#ffe2f0', 0.85] };
  },
  /* Plató de concurso */
  votos: (k) => escenarios.rifa({ ...k, titulo: [['¿Quién es', 0.8, '#7a1022'], ['más probable?', 1.1]] }),
  trola: (k) => escenarios.rifa({ ...k, titulo: [['¿Verdad', 1], ['o trola?', 1, '#7a1022']] }),
  /* La viña, en plena verema */
  topos(k) {
    const { T, w } = k; const o = taller(k); o.cielo(0.18); o.suelo('tierra', '#86623f', 36);
    o.fijo((b) => {
      C.montserrat(b, -7, SUELO - 0.6, -28, 3.6); b.con('cesped', () => { for (let i = 0; i < 9; i++) b.esf(i % 2 ? '#6f8c3c' : '#5f7a36', [(i - 4) * 7.5, SUELO - 1.5, -18 - (i % 3) * 1.5], [7, 3.0 + (i % 3) * 0.7, 3]); });
      C.masia(b, w / 2 + 2.0, SUELO, -7.2, { s: 1.9, giro: -0.3 }); F.arbol(b, -w / 2 - 2.2, SUELO, -6.4, 1.9); F.olivo(b, w / 2 + 1.0, SUELO, -3.2, 1.7);
      for (let f = 0; f < 6; f++) for (let i = 0; i < 30; i++) b.hojas('arbol', [(i - 14.5) * 1.05 + (f % 2) * 0.4, SUELO + 0.4, -5.2 - f * 1.6], [1.05, 0.85], [0, Math.sin(i * 7 + f) * 0.4, 0], { color: i % 3 ? '#b9d268' : '#d8c25a' });
    });
    o.pon(F.abuela(T, ['Aquestes', 'per mi!']), -w / 2 - 0.2, SUELO, -2.4, 0.3, 1.6);
    return { ...o, aire: 0.5, niebla: ['#c98a8a', 40, 120], luz: ['#ffe0b4', 1.25] };
  },
  /* La plaza de las campanadas */
  uvas(k) {
    const { T, w } = k; const o = taller(k); o.cielo(1); o.suelo('panot', '#8b8072');
    const casa = o.pon(C.palau(T, 'Feliç Any Nou!'), 0, -0.5, -5.6, 0, 2.15); casa.userData.esfera.visible = false;
    o.fijo((b) => { C.torreVeneciana(b, -7.4, SUELO, -4.8, 1.5); C.torreVeneciana(b, 7.4, SUELO, -4.8, 1.5); C.eixample(b, -12.4, SUELO, -8.5, { w: 3, pisos: 5, s: 1.25, semilla: 4 }); C.eixample(b, 12.4, SUELO, -8.5, { w: 3, pisos: 5, s: 1.25, semilla: 9, color: '#c98f74' }); });
    o.pon(F.publico(T, 14, 3.6, 1.2), -w / 2 - 0.9, SUELO, -3.3, 0.2, 1.35); o.pon(F.publico(T, 14, 3.6, 1.2), w / 2 + 0.9, SUELO, -3.3, -0.2, 1.35);
    o.alzado(C.nassos(T), -w / 2 + 0.35, -2.7, 0.3, 1.5, 1.15); o.alzado(F.atragantado(T), w / 2 - 0.95, -2.7, -0.2, 1.5, 1.15);
    o.foco('#ffb35c', -4.5, 2.6, -1.5, 1.4); o.foco('#ffb35c', 4.5, 2.6, -1.5, 1.4);
    return { ...o, casa, aire: 0.3, niebla: ['#2a1650', 22, 70], luz: ['#cfd4ff', 0.75] };
  },
  /* La cava de Can Burbuja */
  cava(k) {
    const { T, w } = k; const o = taller(k); o.suelo('adoquin', '#6f5f50');
    const L = Math.max(16, w + 8);
    o.fijo((b) => {
      b.con('piedra', () => { b.caja('#9a836a', [0, SUELO, -4.6], [L, 8, 0.7]); });
      // Arcos con las botellas durmiendo dentro
      const N = Math.floor(L / 3.4); for (let i = 0; i < N; i++) { const x = (i - (N - 1) / 2) * 3.4; b.losa('#1a1012', [x, SUELO, -4.24], [2.1, 2.3, 0.04]); b.cil('#1a1012', [x, SUELO + 2.3, -4.28], [1.05, 1.05, 0.06], [Math.PI / 2, 0, 0], false, 32); b.con('ladrillo', () => { for (let j = 0; j < 13; j++) { const a = ((j + 0.5) / 13) * Math.PI; b.caja('#a5553c', [x + Math.cos(a) * 1.2, SUELO + 2.3 + Math.sin(a) * 1.2, -4.2], [0.31, 0.3, 0.24], [0, 0, a - Math.PI / 2]); } }); b.con('sillar', () => { for (const s of [-1, 1]) for (let j = 0; j < 4; j++) b.caja('#c4ae8a', [x + s * 1.2, SUELO + j * 0.575, -4.2], [0.32, 0.56, 0.24]); });
        for (let f = 0; f < 8; f++) for (let c = 0; c < 6; c++) { const px = x - 0.8 + c * 0.32 + (f % 2) * 0.16 - 0.08, py = SUELO + 0.17 + f * 0.33; if (Math.abs(px - x) > 0.95) continue; b.cil('#1c4a2a', [px, py, -4.2], [0.145, 0.145, 0.3], [Math.PI / 2, 0, 0], false, 14); b.cil('#d9a83a', [px, py, -3.9], [0.05, 0.07, 0.2], [Math.PI / 2, 0, 0], false, 10); } }
      b.con('madera', () => { for (let i = 0; i < 6; i++) b.caja('#5a3a24', [(i - 2.5) * (L / 5.4), 5.3, -1.6], [0.34, 0.4, 6.4]); b.caja('#5a3a24', [0, 5.0, -4.0], [L, 0.34, 0.34]); });
      for (const s of [-1, 1]) for (const [dx, dy] of [[0, 0], [1.15, 0], [0.57, 0.98]]) b.en([s * (w / 2 + 1.6 + dx * 0.95), SUELO + 0.55 + dy, -2.3], { rx: Math.PI / 2 }, () => { b.con('madera', () => b.torno('#8a5a34', [0, -0.6, 0], [[0.42, 0], [0.53, 0.35], [0.56, 0.6], [0.53, 0.85], [0.42, 1.2], [0, 1.2]], { n: 26 })); for (const y of [-0.42, -0.2, 0.2, 0.42]) b.toro('#4a4248', [0, y, 0], [0.545 - Math.abs(y) * 0.13, 0.022], [Math.PI / 2, 0, 0]); b.cil('#3a2418', [0, 0.6, 0], [0.05, 0.05, 0.03]); });
    });
    o.real('wine_barrel_01', 1.25, -w / 2 - 1.05, SUELO, 0.9, 0.5); o.pon(F.cunado(T), w / 2 + 1.0, SUELO, 0.5, -0.35, 1.4);
    o.pon(F.cartel(T, 3.7, 0.82, 'Celler Can Burbuja', { fondo: '#3a2418', tinta: '#ffd98a', borde: '#c79a3a', brilla: 0.5 }), 0, 3.72, -3.9); o.ristra([-L / 2 - 1, 4.0, -3.4], [-2.0, 3.8, -3.4], 18, 0.4); o.ristra([2.0, 3.8, -3.4], [L / 2 + 1, 4.0, -3.4], 18, 0.4);
    o.foco('#ffae5c', -4, 3.4, -1.8, 2.6, 14); o.foco('#ffae5c', 4, 3.4, -1.8, 2.6, 14);
    return { ...o, aire: 0.32, interior: true, niebla: ['#1c0e0a', 18, 40], luz: ['#ffe2b8', 0.75] };
  },
  /* Vuelan cosas en la Costa Brava */
  contar(k) {
    const { T, w } = k; const o = taller(k); o.cielo(0.12); o.suelo('arena', '#c9a874', 40, SUELO, 6); o.mar(-6.2);
    o.fijo((b) => {
      F.palmera(b, -w / 2 - 1.5, SUELO, -2.2, 2.3, 0.18); F.palmera(b, w / 2 + 1.6, SUELO, -3.2, 2.0, -0.16); F.pinonero(b, -w / 2 - 4, SUELO, -4.4, 2.2, 0.3);
      F.sombrilla(b, -w / 2 - 0.7, SUELO, -0.4, '#c4453a', '#f4ead2', 1.6); F.sombrilla(b, w / 2 + 1.3, SUELO, -0.8, '#2f7fa8', '#f4ead2', 1.6); C.barca(b, w / 2 - 0.8, SUELO, -3.4, 0.4, '#2f6fa8', 1.8);
      C.casaCosta(b, -w / 2 - 6.4, SUELO, -4.6, { s: 1.9, giro: 0.4 }); C.casaCosta(b, w / 2 + 5.4, SUELO, -4.8, { s: 1.9, giro: -0.4, h: 1.45 });
    });
    const barco = o.pon(F.barco(T), 1.5, SUELO - 0.1, -16, 0.15, 2.6); const pato = o.real('rubber_duck_toy', 2.3, -5.2, SUELO - 0.35, -9.5, 0.6); const boya = o.real('ocean_buoy', 2.2, 5.6, SUELO - 0.6, -8.2);
    o.vivos.push((t) => { barco.position.x = 1.5 + Math.sin(t * 0.12) * 3; barco.rotation.z = Math.sin(t * 0.8) * 0.02; pato.position.y = SUELO - 0.35 + Math.sin(t * 1.3) * 0.1; pato.rotation.z = Math.sin(t) * 0.07; boya.rotation.z = Math.sin(t * 1.1) * 0.12; });
    for (const [n, x, z, g] of [['namaqualand_boulder_03', -9, -6.8, 1], ['namaqualand_boulder_02', 9.5, -7, 2.2]]) o.real(n, 3.2, x, SUELO - 0.5, z, g, { tinte: '#c9b6a2' });
    return { ...o, aire: 0.5, niebla: ['#c98a8a', 40, 130], luz: ['#ffdcae', 1.25] };
  },
  /* Correfoc en la plaza del pueblo */
  petardo(k) {
    const { T, w } = k; const o = taller(k); o.cielo(1); o.suelo('adoquin', '#7a6852');
    o.fijo((b) => {
      // Montserrat al fondo y monte bajo que cierra la plaza
      C.montserrat(b, 5, SUELO - 0.6, -27, 3.4); b.con('cesped', () => { for (let i = 0; i < 9; i++) b.esf(i % 2 ? '#3f5230' : '#4a5f38', [(i - 4) * 7.5, SUELO - 1.4, -17 - (i % 3) * 1.5], [7, 3.2 + (i % 3) * 0.7, 3]); }); for (let i = 0; i < 12; i++) F.pino(b, (i - 5.5) * 3.4 + Math.sin(i * 5), SUELO, -11.6 - (i % 3) * 0.9, 1.6 + (i % 3) * 0.25);
      C.romanica(b, -4.4, SUELO, -7.2, 1.7); C.masia(b, 3.4, SUELO, -7.4, { s: 1.75, giro: -0.05 }); C.masia(b, 8.6, SUELO, -6.2, { s: 1.6, giro: -0.45, h: 1.2, hoja: '#7a3a2a', hiedra: false }); C.masia(b, -10.8, SUELO, -6.4, { s: 1.6, giro: 0.4, muro: 'yeso', color: '#dcc49a', hoja: '#3f5f7a' });
      F.arbol(b, -0.4, SUELO, -7.6, 1.7); for (const x of [-6.6, 6.2]) F.farola(b, x, SUELO, -3.6, 1.5);
    });
    const cag = o.pon(C.caganer(T), -2.05, 0, -1.35, 0.55, 1.35);
    o.pon(C.diable(T), -w / 2 + 0.6, 0, -1.7, 0.5, 1.45); o.pon(C.diable(T), w / 2 - 0.9, 0, -1.7, -0.5, 1.45);
    o.ristra([-9, 4.6, -5], [0, 4.9, -4.6], 24, 0.9, ['#ffe2a0', '#ff7a5a']); o.ristra([0, 4.9, -4.6], [9, 4.6, -5], 24, 0.9, ['#ffe2a0', '#ff7a5a']);
    o.foco('#ff8a3c', -5.4, 2.4, -2.6, 2.2); o.foco('#ff8a3c', 5.4, 2.4, -2.6, 2.2);
    return { ...o, cag, aire: 0.3, niebla: ['#2c1838', 16, 62], luz: ['#ffd9b8', 0.85] };
  },
  /* El coro de las luces, en medio de la calle iluminada */
  luces(k) {
    const { T, w } = k; const o = taller(k); o.cielo(1); o.suelo('panot', '#7f776c');
    o.fijo((b) => {
      for (const l of [-1, 1]) for (let i = 0; i < 3; i++) C.eixample(b, l * (w / 2 + 2.6 - i * 0.5), SUELO, -3.4 - i * 4.4, { w: 3.8, pisos: 5, d: 1.5, s: 1.25, giro: l * -0.95, semilla: i * 5 + l * 3 + 9, color: ['#d9b48c', '#c98f74', '#d6c4a0'][i], tienda: ['#7a1f2a', '#2f5f4a', '#3a4a7a'][i] });
      C.sagradaFamilia(b, 0, SUELO, -19, 2.5); for (const x of [-3.6, 3.6]) for (const z of [-5, -9]) F.arbol(b, x, SUELO, z, 1.7);
    });
    const col = ['#ff5a4a', '#ffd24a', '#a6f04a', '#5ac0ff', '#ffffff']; for (let i = 0; i < 4; i++) o.ristra([-7.5, 5.6, -3 - i * 3], [7.5, 5.6, -3 - i * 3], 30, 1.0, col);
    o.foco('#ffb35c', -5, 3, -3.5, 1.6); o.foco('#ffb35c', 5, 3, -3.5, 1.6);
    return { ...o, aire: 0.26, niebla: ['#2a1650', 16, 60], luz: ['#dfe0ff', 0.7] };
  },
  /* Un, dos, tres, pica paret */
  abuela(k) {
    const { T, n, fondo } = k; const o = taller(k); o.suelo('cesped', '#6f8c3c', 30, SUELO + 0.02, 0); const z0 = -fondo / 2 - 1.1;
    o.fijo((b) => {
      C.masia(b, -4.6, SUELO, z0 - 1.9, { s: 1.5, era: true }); C.masia(b, 0.4, SUELO, z0 - 2.1, { s: 1.4, hoja: '#7a3a2a', w: 1.5 }); F.olivo(b, -1.9, SUELO, z0 - 1.5, 1.7); F.olivo(b, 3.4, SUELO, z0 - 1.3, 1.7); F.arbol(b, 6.2, SUELO, z0 - 2.2, 1.5); F.arbol(b, -7.6, SUELO, z0 - 1.4, 1.5); F.olivo(b, 8.2, SUELO, 2.6, 1.6); F.olivo(b, -8.6, SUELO, 2.2, 1.5);
      // Viñas ladera arriba y cipreses
      b.con('tierra', () => { for (let f = 0; f < 5; f++) b.losa('#7a5a3c', [0, SUELO + 0.02, z0 - 5.2 - f * 1.5], [30, 0.02, 0.6]); }); for (let f = 0; f < 5; f++) for (let i = 0; i < 26; i++) { const x = (i - 12.5) * 1.05 + (f % 2) * 0.4, z = z0 - 5.2 - f * 1.5; b.hojas('arbol', [x, SUELO + 0.36, z], [1.0, 0.72], [0, Math.sin(i * 7 + f) * 0.4, 0], { color: i % 3 ? '#b9d268' : '#d8c25a' }); }
      // La pared donde se cuenta
      b.con('piedra', () => b.caja('#b59d78', [6.95, SUELO, 0], [0.45, 2.9, Math.min(4.4, fondo + 1)])); b.con('teja', () => b.caja('#b9592f', [6.95, SUELO + 2.9, 0], [0.75, 0.14, Math.min(4.7, fondo + 1.3)]));
      b.con('piedra', () => { for (let i = 0; i < 30; i++) { const x = -7.4 + i * 0.5; b.caja(['#b59d78', '#a58d6a', '#c2ab86'][i % 3], [x, SUELO, z0 - 0.1 + Math.sin(i) * 0.04], [0.52, 0.52 + (i % 2) * 0.07, 0.34], [0, Math.sin(i * 3) * 0.07, 0]); } });
      for (let i = 0; i < 46; i++) { const a = i * 2.4, x = Math.cos(a) * (7.6 + (i % 5) * 0.6), z = (i % 2 ? 1 : -1) * (fondo / 2 + 0.95 + (i % 4) * 0.35); b.hojas(i % 5 ? 'hierba' : 'flores', [x, SUELO, z], [0.6, 0.42], [0, a, 0], { mira: [0, 1, 0.2] }); }
    });
    const llama = o.pon(F.llama(T), -6.9, SUELO, z0 + 0.6, 0.6, 1.25); o.real('garden_gnome', 0.9, 7.4, SUELO, fondo / 2 + 0.9, -0.6); o.pon(F.bocadillo(T, 'OLA K ASE', 1.3), -6.1, SUELO + 2.25, z0 + 0.7); void llama; void n;
    return { ...o, aire: 0.5, niebla: ['#c98a8a', 40, 120], luz: ['#ffe0b4', 1.25] };
  },
  /* Con cebolla contra sin cebolla */
  cuerda(k) {
    const { T } = k; const o = taller(k); o.cielo(0.25); o.suelo('arena', '#c9a874', 40, SUELO, 6); o.mar(-6.6);
    o.fijo((b) => {
      b.con('madera', () => b.cil('#7a5230', [0, 0, -1.95], [0.3, 0.42, 0.75])); b.en([0, 0.82, -1.95], { rx: 0.42 }, () => tortilla(b, 0, 0, 0, 0.95)); F.palmera(b, -8.9, SUELO, -2.6, 2.2, 0.16); F.palmera(b, 8.9, SUELO, -2.6, 2.2, -0.16); F.sombrilla(b, -5.4, SUELO, -3.4, '#c4453a', '#f4ead2', 1.7); F.sombrilla(b, 5.4, SUELO, -3.4, '#2f7fa8', '#f4ead2', 1.7);
      // Chiringuito
      b.en([0, SUELO, -4.9], { escala: 1.5 }, () => { b.con('tablas', () => { b.caja('#b98a5a', [0, 0, 0.2], [2.6, 0.72, 0.5]); b.caja('#d9b98a', [0, 0.72, 0.2], [2.8, 0.07, 0.66]); for (const x of [-1.25, 1.25]) for (const z of [-0.4, 0.45]) b.cil('#9b7f5e', [x, 0, z], [0.05, 0.06, 1.9]); }); b.con('pelo', () => { b.caja('#c9a45a', [0, 1.86, 0], [3.1, 0.2, 1.5]); b.prisma('#c9a45a', [0, 2.03, 0], [3.1, 0.5, 1.5]); }); for (let i = 0; i < 6; i++) b.cil(['#1c4a2a', '#a83a2a', '#d9a83a'][i % 3], [-0.9 + i * 0.36, 0.79, 0.2], [0.05, 0.06, 0.26]); });
    });
    const a = o.pon(cebolla(T), -6.7, 0, -1.3, 0.35, 0.95), h = o.pon(huevo(T), 6.7, 0, -1.3, -0.35, 0.95);
    o.vivos.push((t) => { a.rotation.z = Math.sin(t * 4) * 0.07; h.rotation.z = Math.sin(t * 4 + 1) * 0.07; });
    o.pon(F.cartel(T, 2.5, 0.6, 'Con cebolla', { fondo: '#ff5a4d', tinta: '#fff6e1', brilla: 0.4 }), -5.1, 2.55, -2.1, 0.12); o.pon(F.cartel(T, 2.5, 0.6, 'Sin cebolla', { fondo: '#2f8fd6', tinta: '#fff6e1', brilla: 0.4 }), 5.1, 2.55, -2.1, -0.12); o.fijo((b) => { for (const x of [-5.1, 5.1]) for (const d of [-0.9, 0.9]) b.cil('#7a5230', [x + d, SUELO, -2.15], [0.05, 0.06, 2.9]); });
    o.pon(F.cartel(T, 3.4, 0.5, 'Xiringuito El Debat', { fondo: '#fff6e1', tinta: '#b3122a', brilla: 0.4 }), 0, 2.02, -3.7);
    return { ...o, aire: 0.5, niebla: ['#c98a8a', 40, 130], luz: ['#ffd6a0', 1.2] };
  },
  /* El sorteo de la Grossa */
  rifa(k) {
    const { T, w } = k; const o = taller(k); o.suelo('madera', '#6b4326', 26); const L = Math.max(18, w + 9);
    o.fijo((b) => {
      b.con('terciopelo', () => { const N = Math.round(L / 0.62); for (let i = 0; i < N; i++) b.cil(i % 2 ? '#5e0914' : '#74101f', [(i - (N - 1) / 2) * 0.62, SUELO, -4.4 + (i % 2) * 0.2], [0.36, 0.42, 8], null, false, 14); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.cil(i % 2 ? '#4e0811' : '#630d1a', [s * (w / 2 + 2.2 + i * 0.6), SUELO, -2.4 + (i % 2) * 0.16], [0.34, 0.42, 8], null, false, 14); });
      for (let i = 0; i < 9; i++) { const x = (i - 4) * (L / 8.6); b.con('terciopelo', () => b.esf('#7d1020', [x, 5.35, -3.6], [L / 15, 0.75, 0.35])); b.esf('#e0b23a', [x + L / 17, 5.0, -3.4], [0.1, 0.18, 0.1]); }
      // Billetes por el suelo: todo a reinvertir
      for (let i = 0; i < 26; i++) { const a = i * 2.4; b.losa(['#cfe0b4', '#e9d9a8', '#e8c4b4'][i % 3], [Math.cos(a) * (w / 2 + 0.7 + (i % 4) * 0.4), SUELO + 0.01, 0.3 + Math.sin(a) * 2.2], [0.46, 0.008, 0.24], [0, a, 0]); }
    });
    o.pon(F.cartel(T, 5.0, 1.15, k.titulo ?? [['LA GROSSA', 1.15], ["de Cap d'Any", 0.75, '#7a1022']], { fondo: '#ffe9a8', tinta: '#b3122a', borde: '#c79a3a', brilla: 0.2 }), 0, 4.3, -3.2);
    o.alzado(F.presentadora(T), -w / 2 + 0.2, -3.0, 0.3, 1.6, 1.1); if (k.titulo) o.alzado(F.cunado(T), w / 2 - 0.3, -3.0, -0.3, 1.5, 1.1); else o.alzado(F.estoncs(T), w / 2 - 0.35, -3.2, -0.1, 1.3, 1.0, 4.4);
    o.foco('#ffd08a', -4, 4, 0.5, 2, 14); o.foco('#ffd08a', 4, 4, 0.5, 2, 14);
    return { ...o, aire: 0.4, interior: true, niebla: ['#2a070e', 20, 46], luz: ['#fff0d0', 0.8] };
  },
  /* La cena de Nochevieja en la azotea */
  brindis(k) {
    const { T, w } = k; const o = taller(k); o.cielo(1); o.suelo('ladrillo', '#8a5a48', 9 + w / 2, SUELO, -1); const L = w + 1.6;
    o.fijo((b) => {
      // Barandilla y, detrás, la ciudad
      b.con('sillar', () => { b.caja('#cfc0a2', [0, SUELO, -4.6], [40, 0.4, 0.4]); b.caja('#dccfb4', [0, SUELO + 1.15, -4.6], [40, 0.14, 0.5]); for (let i = 0; i < 44; i++) b.torno('#dccfb4', [(i - 21.5) * 0.62, SUELO + 0.4, -4.6], [[0.07, 0], [0.12, 0.2], [0.05, 0.45], [0.09, 0.75]], { n: 10 }); });
      C.sagradaFamilia(b, -4.6, -3.4, -15, 2.1); C.torreGlories(b, 6.6, -3.4, -16, 2.0); C.montserrat(b, 14, -4.5, -30, 2.6); for (let i = 0; i < 7; i++) C.eixample(b, (i - 3) * 4.3, -6.2 - (i % 2) * 0.7, -10.5, { w: 3.2, pisos: 5, s: 1.3, semilla: i * 6 + 5, color: ['#d9b48c', '#c98f74', '#d6c4a0', '#b9a88a'][i % 4] });
      // La mesa, con de todo
      b.con('tela', () => { b.caja('#f1e8d8', [0, 0.72, -1.5], [L, 0.06, 1.25]); b.caja('#f1e8d8', [0, 0.28, -0.88], [L, 0.46, 0.03]); b.caja('#a8182a', [0, 0.785, -1.5], [L, 0.012, 0.36]); }); b.con('madera', () => { for (const x of [-1, 1]) for (const z of [-1.95, -1.05]) b.caja('#7a5230', [x * (L / 2 - 0.2), 0, z], [0.1, 0.74, 0.1]); });
      const N = Math.round(L / 1.05); for (let i = 0; i < N; i++) { const x = (i - (N - 1) / 2) * 1.05; const q = i % 6;
        if (q === 0) { b.con('madera', () => b.caja('#8a5a34', [x, 0.79, -1.4], [0.6, 0.04, 0.3])); for (let j = 0; j < 4; j++) b.caja(j % 2 ? '#e8d2a4' : '#6a3a1e', [x - 0.2 + j * 0.13, 0.83, -1.4], [0.11, 0.09, 0.24]); }
        if (q === 1 || q === 4) velas(b, x, 0.79, -1.45);
        if (q === 2) { b.con('teja', () => b.torno('#a5532f', [x, 0.79, -1.4], [[0, 0], [0.2, 0], [0.32, 0.12], [0.3, 0.13], [0.18, 0.04], [0, 0.04]])); for (let j = 0; j < 7; j++) b.tubo(j % 2 ? '#f3efe0' : '#e6e6c4', [[x - 0.34, 0.93 + (j % 3) * 0.035, -1.55 + j * 0.05], [x, 0.95 + (j % 3) * 0.035, -1.53 + j * 0.05], [x + 0.4, 0.92 + (j % 3) * 0.035, -1.56 + j * 0.05]], 0.028, 0.014, { n: 6 }); }
        if (q === 3) for (let j = 0; j < 12; j++) b.esf('#9cc23a', [x + Math.sin(j * 2.4) * 0.13, 0.86 + (j % 3) * 0.06, -1.4 + Math.cos(j * 2.4) * 0.12], 0.065);
        if (q === 5) tortilla(b, x, 0.79, -1.4, 0.3); }
      for (const x of [-L / 2 - 0.9, L / 2 + 0.9]) { b.con('madera', () => b.cil('#4a3020', [x, SUELO, -3.6], [0.05, 0.06, 5.3])); }
    });
    o.pon(F.abuela(T, ['¿Un poquito', 'más?']), -L / 2 + 1.0, 0.3, -2.8, 0.3, 1.5); o.pon(F.cunado(T), L / 2 - 1.7, 0.1, -2.8, -0.25, 1.4);
    const N = Math.max(1, Math.round((L - 4.4) / 2.5)); for (let i = 0; i < N; i++) { const x = (i - (N - 1) / 2) * 2.5; if (i === Math.floor(N / 2)) o.pon(F.gatoGira(T), x, 0.35, -2.75, 0, 1.15); else o.real('plastic_monobloc_chair_01', 1.35, x, SUELO + 0.5, -2.75, 0.1 - i * 0.05); }
    o.ristra([-L / 2 - 0.9, 4.6, -3.6], [0, 4.4, -3.6], 22, 0.9); o.ristra([0, 4.4, -3.6], [L / 2 + 0.9, 4.6, -3.6], 22, 0.9); o.foco('#ffb35c', -3.6, 3.2, -1.8, 1.8); o.foco('#ffb35c', 3.6, 3.2, -1.8, 1.8);
    return { ...o, aire: 0.28, niebla: ['#241246', 24, 80], luz: ['#ffe6c8', 0.85] };
  },
};
