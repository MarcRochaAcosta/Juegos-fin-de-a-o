// El sintetizador: convierte una partitura (canciones.js) en sonido, muestra a muestra.
// No usa nada del navegador ni de fuera: solo cuentas.
export const SR = 44100;
const TAU = Math.PI * 2;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
let semilla = 7;
const azar = () => { semilla ^= semilla << 13; semilla ^= semilla >>> 17; semilla ^= semilla << 5; return (semilla >>> 0) / 4294967296; };
const ruido = () => azar() * 2 - 1;

// Filtro de estado variable: de la misma cuenta salen graves, medios y agudos.
function filtro(q = 0.8) {
  let s1 = 0; let s2 = 0; let a1 = 0; let a2 = 0; let a3 = 0; let k = 1 / q;
  const f = { lp: 0, bp: 0, hp: 0,
    pon(fc, nq) { if (nq) k = 1 / nq; const g = Math.tan(Math.PI * Math.min(0.45, Math.max(20, fc) / SR)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; return f; },
    pasa(x) { const v3 = x - s2; const v1 = a1 * s1 + a2 * v3; const v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; f.lp = v2; f.bp = v1; f.hp = x - k * v1 - v2; return v2; } };
  return f;
}
// Suaviza el salto de las ondas para que no chirríen.
const canto = (t, dt) => { if (t < dt) { const x = t / dt; return x + x - x * x - 1; } if (t > 1 - dt) { const x = (t - 1) / dt; return x * x + x + x + 1; } return 0; };

/* ---------- Instrumentos ---------- */
// Cada uno suma su nota en L y R: empieza en i0 y se mantiene n muestras.
const suma = (L, R, i, x, y) => { if (i < L.length) { L[i] += x; R[i] += y; } };

// Sinte de toda la vida: varias ondas algo desafinadas, un filtro y su envolvente.
function sinte(o) {
  const { onda = 'sierra', voces = 1, desafina = 0, ancho = 0, corte = 4000, abre = 0, cierra = 0.2, q = 0.8, a = 0.005, d = 0.2, s = 0.6, r = 0.1, sub = 0, vibra = 0, sucio = 0 } = o;
  return (L, R, i0, n, midi, vel) => {
    const f0 = hz(midi); const total = n + Math.round(r * SR);
    const v = Array.from({ length: voces }, (_, i) => {
      const u = voces > 1 ? i / (voces - 1) * 2 - 1 : 0; const p = u * ancho * (i % 2 ? -1 : 1);
      return { dt: f0 * 2 ** (u * desafina / 1200) / SR, t: voces > 1 ? azar() : 0, l: Math.cos((p + 1) * Math.PI / 4) * 1.414, r: Math.sin((p + 1) * Math.PI / 4) * 1.414 };
    });
    const fl = filtro(q); const fr = filtro(q); const g = vel * 0.5 / Math.sqrt(voces); let ts = 0; let fin = s;
    for (let i = 0; i < total; i++) {
      const t = i / SR;
      if (i % 16 === 0) { const c = corte * 2 ** (abre * Math.exp(-t / cierra)) * (0.6 + 0.4 * vel); fl.pon(c); fr.pon(c); }
      let env = t < a ? t / a : s + (1 - s) * Math.exp(-(t - a) / d);
      if (i < n) fin = env; else env = fin * (1 - (i - n) / (total - n)) ** 2;
      const vb = vibra ? 1 + vibra * 0.006 * Math.sin(TAU * 5.6 * t) * Math.min(1, t * 3) : 1;
      let x = 0; let y = 0;
      for (const w of v) {
        const dt = w.dt * vb; let z;
        if (onda === 'sierra') z = 2 * w.t - 1 - canto(w.t, dt);
        else if (onda === 'cuadrada') { const m = (w.t + 0.5) % 1; z = (w.t < 0.5 ? 1 : -1) + canto(w.t, dt) - canto(m, dt); z *= 0.7; }
        else z = 1 - 4 * Math.abs(w.t - 0.5);
        w.t += dt; if (w.t >= 1) w.t -= 1; x += z * w.l; y += z * w.r;
      }
      x = fl.pasa(x); y = ancho ? fr.pasa(y) : x;
      if (sub) { const z = Math.sin(TAU * ts) * sub * Math.sqrt(voces); ts += f0 / SR; x += z; y += z; }
      if (sucio) { x = Math.tanh(x * (1 + sucio)); y = Math.tanh(y * (1 + sucio)); }
      suma(L, R, i0 + i, x * env * g, y * env * g);
    }
  };
}
// Campanas y pianos eléctricos: una onda que hace temblar a otra.
function campana({ ratio = 3.5, fuerza = 2, apaga = 0.25, a = 0.002, d = 0.7, s = 0, r = 0.25, brillo = 0, tremolo = 0 }) {
  return (L, R, i0, n, midi, vel) => {
    const w = TAU * hz(midi) / SR; const total = Math.round((s ? n / SR + r : Math.max(n / SR + r, d * 3.5)) * SR); const pan = (midi % 7 - 3) * 0.06;
    for (let i = 0; i < total; i++) {
      const t = i / SR; let env = (t < a ? t / a : 1) * (s + (1 - s) * Math.exp(-t / d));
      if (s && i > n) env *= Math.exp(-(i - n) / SR / (r * 0.35));
      if (total - i < 400) env *= (total - i) / 400;
      const m = Math.sin(w * ratio * i) * fuerza * vel * Math.exp(-t / apaga);
      let x = Math.sin(w * i + m); if (brillo) x += brillo * Math.sin(w * 14 * i) * Math.exp(-t / 0.05);
      const tr = tremolo * Math.sin(TAU * 4.5 * t); x *= env * vel * 0.42;
      suma(L, R, i0 + i, x * (1 - pan + tr), x * (1 + pan - tr));
    }
  };
}
// Guitarra: un chispazo de ruido que da vueltas en una cuerda.
function guitarra({ brillo = 0.5, dura = 0.996, seco = false }) {
  return (L, R, i0, n, midi, vel) => {
    const largo = SR / hz(midi); const N = Math.floor(largo - 0.5); const fr = N + 1.5 - largo; /* el promedio ya retrasa media muestra */ const c = new Float32Array(N + 1);
    let y1 = 0; for (let i = 0; i <= N; i++) { const x = ruido(); y1 += (x - y1) * (0.25 + brillo * 0.7); c[i] = y1; }
    const media = c.reduce((s, x) => s + x, 0) / (N + 1); for (let i = 0; i <= N; i++) c[i] -= media;
    const total = Math.min(n + Math.round(0.12 * SR), SR * 3); const pan = (midi % 5 - 2) * 0.12; let p = 0; let ant = 0;
    for (let i = 0; i < total; i++) {
      const p1 = (p + 1) % (N + 1); const x = c[p] * (1 - fr) + c[p1] * fr; const m = (x + ant) * 0.5; ant = x;
      const sal = c[p]; c[p] = m * (seco && i > n ? 0.93 : dura); p = p1;
      const e = Math.min(1, i / 40) * (i > n ? Math.exp(-(i - n) / SR / 0.035) : 1);
      suma(L, R, i0 + i, sal * e * vel * 0.8 * (1 - pan), sal * e * vel * 0.8 * (1 + pan));
    }
  };
}
// Un coro que dice «oh»: una onda con las resonancias de la boca.
const VOCALES = { a: [800, 1150, 2900], e: [530, 1840, 2480], i: [290, 2250, 2950], o: [450, 830, 2700], u: [325, 700, 2530] };
function coro({ de = 'o', a: hasta = de, gente = 4, r = 0.12, grito = false }) {
  return (L, R, i0, n, midi, vel) => {
    const total = n + Math.round(r * SR);
    for (let k = 0; k < gente; k++) {
      const f0 = hz(midi) * 2 ** ((azar() - 0.5) * (grito ? 260 : 26) / 1200); const pan = gente > 1 ? k / (gente - 1) * 1.4 - 0.7 : 0; const tarde = Math.round(azar() * (grito ? 0.03 : 0.012) * SR);
      const fs = [0, 1, 2].map((j) => filtro([7, 10, 9][j])); let t0 = azar(); const fase = azar() * TAU;
      for (let i = 0; i < total; i++) {
        const t = i / SR; const av = Math.min(1, t / 0.16);
        if (i % 32 === 0) fs.forEach((f, j) => f.pon(VOCALES[de][j] + (VOCALES[hasta][j] - VOCALES[de][j]) * av));
        const f1 = f0 * (grito ? 1.12 - 0.3 * Math.min(1, t / 0.25) : 1 + 0.005 * Math.sin(TAU * 5.2 * t + fase) * Math.min(1, t * 2.5)) / SR;
        const o = 2 * t0 - 1 - canto(t0, f1) + ruido() * (grito ? 0.35 : 0.05); t0 += f1; if (t0 >= 1) t0 -= 1;
        fs[0].pasa(o); fs[1].pasa(o); fs[2].pasa(o);
        const env = Math.min(1, t / (grito ? 0.012 : 0.035)) * (i > n ? (1 - (i - n) / (total - n)) ** 2 : 1);
        const x = (fs[0].bp * 0.5 + fs[1].bp * 0.34 + fs[2].bp * 0.16) * env * vel * 0.9 / Math.sqrt(gente);
        suma(L, R, i0 + i + tarde, x * (1 - pan * 0.6), x * (1 + pan * 0.6));
      }
    }
  };
}
/* Percusión */
const golpe = (seg, fn) => (L, R, i0, n, midi, vel) => { const st = fn(vel, midi, n); const total = Math.round((typeof seg === 'function' ? seg(n) : seg) * SR); for (let i = 0; i < total; i++) { const fuera = total - i < 200 ? (total - i) / 200 : 1; const x = st(i / SR, i) * vel * fuera; suma(L, R, i0 + i, x * (st.l ?? 1), x * (st.r ?? 1)); } };
const conPan = (f, p) => { f.l = 1 - p; f.r = 1 + p; return f; };
export const INSTRUMENTOS = {
  bajo: sinte({ onda: 'sierra', corte: 320, abre: 2.4, cierra: 0.11, q: 1.3, d: 0.3, s: 0.65, r: 0.05, sub: 0.8, sucio: 0.6 }),
  bajoRedondo: sinte({ onda: 'triangulo', corte: 900, d: 0.4, s: 0.6, r: 0.06, sub: 0.7, sucio: 0.4 }),
  pellizco: sinte({ voces: 3, desafina: 14, ancho: 0.6, corte: 700, abre: 2.7, cierra: 0.09, q: 1.4, d: 0.16, s: 0.12, r: 0.12 }),
  colchon: sinte({ voces: 5, desafina: 22, ancho: 0.9, corte: 1500, a: 0.12, d: 1, s: 0.85, r: 0.35 }),
  muro: sinte({ voces: 7, desafina: 30, ancho: 1, corte: 5200, a: 0.006, d: 0.4, s: 0.75, r: 0.12 }),
  cuerdas: sinte({ voces: 5, desafina: 16, ancho: 0.8, corte: 3200, a: 0.05, d: 0.6, s: 0.8, r: 0.2, vibra: 0.7 }),
  silbo: sinte({ onda: 'cuadrada', voces: 2, desafina: 8, ancho: 0.3, corte: 3200, a: 0.012, d: 0.3, s: 0.7, r: 0.1, vibra: 1 }),
  metal: sinte({ voces: 3, desafina: 12, ancho: 0.5, corte: 900, abre: 1.9, cierra: 0.22, a: 0.018, d: 0.25, s: 0.7, r: 0.09, vibra: 0.5, sucio: 0.5 }),
  celesta: campana({ ratio: 3, fuerza: 1.3, apaga: 0.12, d: 0.65 }),
  cristal: campana({ ratio: 3.51, fuerza: 2.2, apaga: 0.35, d: 1 }),
  piano: campana({ ratio: 1, fuerza: 1.5, apaga: 0.35, d: 1.3, s: 0.12, r: 0.3, brillo: 0.12, tremolo: 0.13 }),
  marimba: campana({ ratio: 4, fuerza: 1.1, apaga: 0.035, d: 0.2 }),
  guitarra: guitarra({ brillo: 0.6, dura: 0.997 }),
  rasgueo: guitarra({ brillo: 0.85, dura: 0.99, seco: true }),
  oh: coro({ de: 'o', a: 'o' }), ah: coro({ de: 'a' }), ey: coro({ de: 'e', a: 'i', gente: 7, grito: true, r: 0.16 }),
  bombo: golpe(0.38, () => { let f = 0; return (t) => { f += (46 + 130 * Math.exp(-t / 0.028) + 300 * Math.exp(-t / 0.004)) / SR; return Math.tanh(Math.sin(TAU * f) * 1.6) * Math.exp(-t / 0.13) * 0.95; }; }),
  bomboSeco: golpe(0.26, () => { let f = 0; const p = filtro(0.7).pon(900); return (t) => { f += (58 + 110 * Math.exp(-t / 0.02)) / SR; p.pasa(ruido()); return (Math.sin(TAU * f) * Math.exp(-t / 0.085) + p.bp * Math.exp(-t / 0.006)) * 0.95; }; }),
  // El 808: un bombo afinado que se queda sonando; es el bajo del trap.
  ocho: golpe((n) => n / SR + 0.1, (v, m, n) => { let f = 0; const f0 = hz(m); return (t) => { f += f0 * (1 + 2.2 * Math.exp(-t / 0.018)) / SR; const fin = t > n / SR ? Math.exp(-(t - n / SR) / 0.03) : 1; return Math.tanh(Math.sin(TAU * f) * 2.4) * 0.62 * Math.exp(-t / 0.75) * fin; }; }),
  caja: golpe(0.26, () => { const p = filtro(0.8).pon(2300); return (t) => { p.pasa(ruido()); return (p.bp * 1.1 + p.hp * 0.35) * Math.exp(-t / 0.075) * 0.8 + Math.sin(TAU * 190 * t + 3 * Math.exp(-t / 0.01)) * Math.exp(-t / 0.055) * 0.5; }; }),
  palmada: golpe(0.24, () => { const p = filtro(1.5).pon(1500); return (t) => { p.pasa(ruido()); const e = t < 0.03 ? Math.exp(-(t % 0.01) / 0.004) : Math.exp(-(t - 0.03) / 0.07); return p.bp * e * 1.5; }; }),
  palmas: golpe(0.12, () => { const p = filtro(2.4).pon(1700 + azar() * 900); return conPan((t) => { p.pasa(ruido()); return p.bp * Math.exp(-t / 0.018) * 1.9; }, (azar() - 0.5) * 0.9); }),
  chas: golpe(0.09, () => { const p = filtro(0.9).pon(8500); return (t) => { p.pasa(ruido()); return p.hp * Math.exp(-t / 0.022) * 0.5; }; }),
  chasAbierto: golpe(0.36, () => { const p = filtro(0.9).pon(7800); return (t) => { p.pasa(ruido()); return p.hp * Math.exp(-t / 0.13) * 0.42; }; }),
  sacude: golpe(0.1, () => { const p = filtro(1.4).pon(6200); return (t) => { p.pasa(ruido()); return p.bp * Math.min(1, t / 0.018) * Math.exp(-t / 0.03) * 0.8; }; }),
  // Cascabeles: muchas chapitas metálicas que no suenan a la vez.
  cascabel: golpe(0.22, () => { const p = filtro(3).pon(7400); const w = [5170, 6340, 7610, 8890, 10230].map((f) => [f * (0.98 + azar() * 0.04), azar() * TAU]); return (t) => { p.pasa(ruido()); let s = 0; for (const [f, a] of w) s += Math.sin(TAU * f * t + a); const e = Math.exp(-t / 0.05) + 0.6 * (t > 0.045 ? Math.exp(-(t - 0.045) / 0.045) : 0); return (s * 0.07 + p.bp * 0.5) * e * 0.6; }; }),
  tom: golpe(0.4, (v, m) => { let f = 0; const f0 = hz(m); return (t) => { f += f0 * (1 + 0.8 * Math.exp(-t / 0.04)) / SR; return Math.sin(TAU * f) * Math.exp(-t / 0.13) * 0.8; }; }),
  bongo: golpe(0.18, (v, m) => { const f0 = hz(m); const p = filtro(1).pon(2600); return (t) => { p.pasa(ruido()); return Math.sin(TAU * f0 * t * (1 + 0.1 * Math.exp(-t / 0.01))) * Math.exp(-t / 0.055) * 0.75 + p.bp * Math.exp(-t / 0.005) * 0.5; }; }),
  plato: golpe(1.9, () => { const p = filtro(0.7).pon(5200); return (t) => { p.pasa(ruido()); return p.hp * Math.exp(-t / 0.5) * 0.4; }; }),
  sube: golpe((n) => n / SR, (v, m, n) => { const p = filtro(2.2); return (t, i) => { const u = i / n; if (i % 32 === 0) p.pon(400 * 22 ** u); p.pasa(ruido()); return p.bp * u * u * 0.55; }; }),
  rasca: golpe((n) => n / SR, (v, m, n) => { const p = filtro(2.6); let f = 0; return (t, i) => { const u = i / n; const g = Math.abs(Math.sin(u * Math.PI * 2)); if (i % 16 === 0) p.pon(500 + 3200 * g); f += (120 + 700 * g) / SR; p.pasa(ruido() * 0.7 + (f % 1) * 2 - 1); return p.bp * (0.25 + g) * 0.55 * Math.min(1, (1 - u) * 8); }; }),
  vinilo: golpe((n) => n / SR, () => { const p = filtro(0.8).pon(3000); return () => { p.pasa(azar() > 0.9994 ? ruido() * 9 : ruido() * 0.05); return p.bp * 0.35; }; }),
};

/* ---------- Mezcla ---------- */
// Eco de sala: ocho peines y cuatro difusores.
function sala(X, L, R, cuanto, cola = 0.8) {
  const lado = (extra) => ({ p: [1116, 1188, 1277, 1356].map((n) => ({ b: new Float32Array(n + extra), i: 0, s: 0 })), d: [556, 441, 341, 225].map((n) => ({ b: new Float32Array(n + extra), i: 0 })) });
  const lados = [lado(0), lado(23)]; const pre = Math.round(0.014 * SR);
  for (let i = pre; i < X.length; i++) {
    const x = X[i - pre];
    for (let k = 0; k < 2; k++) {
      let y = 0; for (const c of lados[k].p) { const o = c.b[c.i]; c.s = o * 0.72 + c.s * 0.28; c.b[c.i] = x + c.s * cola; c.i = (c.i + 1) % c.b.length; y += o; }
      for (const c of lados[k].d) { const o = c.b[c.i]; const z = y + o * 0.5; c.b[c.i] = z; c.i = (c.i + 1) % c.b.length; y = o - z * 0.5; }
      (k ? R : L)[i] += y * cuanto;
    }
  }
}
// Lo fuerte que suena una pista en sus momentos fuertes, contando que el oído nota más
// los agudos. Así en la partitura se pide un volumen (db) y da igual el instrumento.
function fuerza(l, r) {
  const v = []; const W = 2205; let g = 0; let a = 0; let s = 0; let m = 0;
  for (let i = 0; i < l.length; i++) {
    const x = (l[i] + r[i]) * 0.5; g += (x - g) * 0.0085; a += (x - a) * 0.25; const y = x - g + (x - a) * 0.6; s += y * y;
    if (i % W === W - 1) { const e = Math.sqrt(s / W); v.push(e); m = Math.max(m, e); s = 0; }
  }
  const suena = v.filter((x) => x > m * 0.05).sort((x, y) => x - y);
  return suena[Math.floor(suena.length * 0.85)] || 1;
}
// Una canción acaba donde empieza: la cola del final se suma al principio y no hay corte.
export function toca(obra) {
  semilla = 7;
  const paso = 60 / obra.bpm * SR; const N = Math.round(obra.pulsos * paso); const T = N + SR * 3;
  const L = new Float32Array(T); const R = new Float32Array(T); const eco = new Float32Array(T); const aire = new Float32Array(T);
  // Con cada bombo, lo demás se aparta un poco: es lo que hace que «bombee».
  const bombea = new Float32Array(T).fill(1);
  for (const p of obra.pistas) if (p.manda) for (const [t] of p.notas) { const i0 = Math.round(t * paso); for (let i = 0; i < 0.3 * SR && i0 + i < T; i++) bombea[i0 + i] = Math.min(bombea[i0 + i], 0.25 + 0.75 * Math.min(1, i / (0.26 * SR)) ** 1.4); }
  for (const p of obra.pistas) {
    const inst = INSTRUMENTOS[p.con]; if (!inst) throw new Error(`No existe el instrumento ${p.con}`);
    const l = new Float32Array(T); const r = new Float32Array(T);
    // Una nota igual a otra no se vuelve a calcular: se copia (hay dos versiones de cada una, para que no canse).
    const hechas = new Map();
    p.notas.forEach(([t, dur, midi, vel], j) => {
      const i0 = Math.max(0, Math.round((t + (obra.mueve?.(t) ?? 0)) * paso)); const n = Math.max(1, Math.round(dur * paso)); const v = Math.max(0.1, Math.round(vel * 5) / 5); const cual = `${midi}|${n}|${v}|${j % 2}`;
      let h = hechas.get(cual);
      if (!h) { const a = Math.min(T, n + SR * 4); const x = new Float32Array(a); const y = new Float32Array(a); inst(x, y, 0, n, midi, v); let f = a; while (f > 1 && !x[f - 1] && !y[f - 1]) f -= 1; hechas.set(cual, h = { x: x.slice(0, f), y: y.slice(0, f) }); }
      const g = vel / v; const { x, y } = h; const f = Math.min(x.length, T - i0); for (let i = 0; i < f; i++) { l[i0 + i] += x[i] * g; r[i0 + i] += y[i] * g; }
    });
    const { db = -18, sala: s = 0, eco: e = 0, bombea: b = 0, pan = 0, tapa } = p; const vol = 10 ** (db / 20) / fuerza(l, r); const gl = vol * (1 - Math.max(0, pan)); const gr = vol * (1 + Math.min(0, pan));
    const fl = tapa && filtro(0.9); const fr = tapa && filtro(0.9); let k = 0;
    for (let i = 0; i < T; i++) {
      let x = l[i]; let y = r[i];
      if (tapa) { // el filtro se va abriendo según los puntos [pulso, frecuencia]
        if (i % 64 === 0) { const t = i / paso; while (k < tapa.length - 2 && tapa[k + 1][0] <= t) k += 1; const [t0, f0] = tapa[k]; const [t1, f1] = tapa[k + 1] ?? [t0 + 1, f0]; const f = f0 * (f1 / f0) ** Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); fl.pon(f); fr.pon(f); }
        x = fl.pasa(x); y = fr.pasa(y);
      }
      const g = 1 - b + b * bombea[i]; x *= gl * g; y *= gr * g; L[i] += x; R[i] += y; const m = (x + y) * 0.5; aire[i] += m * s; eco[i] += m * e;
    }
  }
  // Eco a contratiempo, de un lado al otro
  const D = Math.round(paso * 0.75); const p = filtro(0.7).pon(3200);
  for (let i = D; i < T; i++) { const x = p.pasa(eco[i - D]) * 0.9; eco[i] += x * 0.42; const impar = Math.floor(i / D) % 2; L[i] += x * (impar ? 0.7 : 0.35); R[i] += x * (impar ? 0.35 : 0.7); aire[i] += x * 0.15; }
  sala(aire, L, R, 0.045 * (obra.sala ?? 1));
  for (let i = N; i < T; i++) { L[i - N] += L[i]; R[i - N] += R[i]; }
  // Mismo volumen para todas y sin que ningún pico rompa
  let e = 0; for (let i = 0; i < N; i++) e += L[i] * L[i] + R[i] * R[i];
  const g = 0.17 / Math.sqrt(e / (2 * N) || 1);
  const l = new Float32Array(N); const r = new Float32Array(N); const suave = (x) => { const a = Math.abs(x); return a < 0.6 ? x : Math.sign(x) * (0.6 + 0.38 * Math.tanh((a - 0.6) / 0.38)); };
  let xl = 0; let xr = 0; let yl = 0; let yr = 0;
  for (let i = 0; i < N; i++) { const a = L[i] * g; const b = R[i] * g; yl = a - xl + 0.9965 * yl; xl = a; yr = b - xr + 0.9965 * yr; xr = b; l[i] = suave(yl); r[i] = suave(yr); }
  return { l, r };
}
