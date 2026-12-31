// Las canciones, escritas como partituras. Los villancicos son tradicionales (sin derechos)
// y lo demás está compuesto para esta fiesta.
//
// Melodías: grado de la escala, ' o , para subir o bajar una octava, y :duración en pulsos
//   (si no se pone, dura lo mismo que la anterior). «-» es silencio. «3:1 3 3:2» = mi mi miii.
// Acordes: el grado; M o m cambia la tercera, 7 añade la séptima y *2 dice cuántos pulsos dura.
// Ritmos: una letra por semicorchea. X x o , de más fuerte a más flojo, «-» sigue sonando,
//   «.» calla, «r» repica dos veces y «t» tres.
const ESCALA = { mayor: [0, 2, 4, 5, 7, 9, 11], menor: [0, 2, 3, 5, 7, 8, 10] };
const FUERZA = { X: 1, x: 0.8, o: 0.5, ',': 0.3, r: 0.6, t: 0.55 };

function partitura({ bpm, tono, modo = 'mayor', compas = 4, swing = 0, sala = 1 }) {
  const pistas = []; let pulsos = 0; const escala = ESCALA[modo];
  const nota = (g, alt = 0) => { const n = g - 1; return tono + escala[((n % 7) + 7) % 7] + 12 * Math.floor(n / 7) + alt; };
  const acordes = (texto) => {
    let t = 0;
    return texto.trim().split(/\s+/).map((x) => {
      const m = /^([b#]?)(\d)([Mm]?)(7?)(?:\*([\d.]+))?$/.exec(x); if (!m) throw new Error(`Acorde raro: ${x}`);
      const g = +m[2]; const raiz = nota(g, m[1] === 'b' ? -1 : m[1] ? 1 : 0); const ter = m[3] ? raiz + (m[3] === 'M' ? 4 : 3) : nota(g + 2);
      const o = { t, dur: +(m[5] ?? compas), raiz, notas: [raiz, ter, nota(g + 4), ...(m[4] ? [m[3] === 'M' ? raiz + 10 : nota(g + 6)] : [])] }; t += o.dur; return o;
    });
  };
  // Lee un ritmo y dice cuándo empieza cada golpe y hasta dónde llega.
  const golpes = (ritmo, desde, hasta, haz) => {
    for (let k = Math.round(desde * 4); k < Math.round(hasta * 4); k++) {
      const c = ritmo[k % ritmo.length]; if (c === '.' || c === '-' || c === ' ') continue;
      let n = 1; while (k + n < hasta * 4 && ritmo[(k + n) % ritmo.length] === '-') n += 1;
      haz(c, k / 4, n / 4);
    }
  };
  // Las notas del acorde, lo más juntas posible alrededor de un centro
  const junta = (notas, centro) => notas.map((n) => n + 12 * Math.round((centro - n) / 12)).sort((a, b) => a - b);
  const c = {
    compas, get pulso() { return pulsos; },
    // Avanza y devuelve dónde empieza la parte.
    parte(compases) { const t = pulsos; pulsos += compases * compas; return t; },
    pista(con, opciones = {}) {
      const p = { con, notas: [], ...opciones }; pistas.push(p);
      const mete = (t, d, m, v) => p.notas.push([Math.max(0, t), d, m, v]);
      const h = {
        melodia(t0, texto, { oct = 0, vel = 0.85, corta = 0.94 } = {}) {
          let t = t0; let d = 1;
          for (const x of texto.trim().split(/\s+/)) {
            if (x === '|') continue; const m = /^(?:-|([b#]?)(\d)([',]*))(?::([\d.]+))?$/.exec(x); if (!m) throw new Error(`Nota rara: ${x}`);
            if (m[4]) d = +m[4];
            if (m[2]) { const o = [...m[3]].reduce((s, q) => s + (q === "'" ? 1 : -1), oct); mete(t, d * corta, nota(+m[2], (m[1] === 'b' ? -1 : m[1] ? 1 : 0) + 12 * o), vel * (t % compas === 0 ? 1.1 : t % 1 === 0 ? 1 : 0.88)); }
            t += d;
          }
          return h;
        },
        acordes(t0, texto, { ritmo = 'x---------------', centro = 62, vel = 0.8, rasga = 0, veces = 1 } = {}) {
          for (let v = 0, t = t0; v < veces; v++) for (const a of acordes(texto)) { const ns = junta(a.notas, centro); golpes(ritmo, 0, a.dur, (q, k, d) => ns.forEach((n, i) => mete(t + k + i * rasga, d * 0.95, n, vel * (FUERZA[q] ?? 0.8)))); t += a.dur; }
          return h;
        },
        arpegio(t0, texto, dibujo, { centro = 66, vel = 0.7, veces = 1 } = {}) {
          for (let v = 0, t = t0; v < veces; v++) for (const a of acordes(texto)) { const ns = junta(a.notas, centro); golpes(dibujo, 0, a.dur, (q, k, d) => mete(t + k, d * 0.95, ns[+q % ns.length] + 12 * Math.floor(+q / ns.length), vel * (k % 1 ? 0.8 : 1))); t += a.dur; }
          return h;
        },
        bajo(t0, texto, dibujo, { centro = 38, vel = 0.9, veces = 1 } = {}) {
          for (let v = 0, t = t0; v < veces; v++) for (const a of acordes(texto)) {
            const r = a.raiz + 12 * Math.round((centro - a.raiz) / 12); const quinta = r + a.notas[2] - a.raiz; const g = { 1: r, 3: r + a.notas[1] - a.raiz, 5: quinta, 8: r + 12, 4: quinta - 12 };
            golpes(dibujo, 0, a.dur, (q, k, d) => mete(t + k, d * 0.95, g[q], vel)); t += a.dur;
          }
          return h;
        },
        ritmo(t0, compases, dibujo, { vel = 1, nota: m = 60 } = {}) {
          golpes(dibujo.replace(/[| ]/g, ''), 0, compases * compas, (q, k, d) => { const n = q === 'r' ? 2 : q === 't' ? 3 : 1; for (let i = 0; i < n; i++) mete(t0 + k + i * 0.25 / n, d / n, m, vel * (FUERZA[q] ?? 0.8) * (n > 1 ? 0.8 + 0.2 * i : 1)); });
          return h;
        },
        nota(t, d, m = 60, v = 1) { mete(t, d, m, v); return h; },
      };
      return h;
    },
    // El redoble que lleva al estribillo
    sube(t, compases) { c._sube ??= c.pista('sube', { db: -20, sala: 0.3 }); c._sube.nota(t, compases * compas); return c; },
    plato(t) { c._plato ??= c.pista('plato', { db: -21, sala: 0.4 }); c._plato.nota(t, 1); return c; },
    fin: () => ({ bpm, pulsos, pistas: pistas.filter((p) => p.notas.length), sala, mueve: swing ? (t) => (Math.abs((t * 4) % 2 - 1) < 0.01 ? swing / 4 : 0) : null }),
  };
  return c;
}

/* ---------- Pop ---------- */
function cava() {
  const c = partitura({ bpm: 124, tono: 62 }); const A = '1 5 6 4';
  const bombo = c.pista('bombo', { db: -10, manda: true }); const palma = c.pista('palmada', { db: -14, sala: 0.35 }); const chas = c.pista('chas', { db: -25, pan: 0.2 }); const abierto = c.pista('chasAbierto', { db: -23, pan: -0.15 });
  const bajo = c.pista('bajo', { db: -13, bombea: 0.8 }); const pel = c.pista('pellizco', { db: -18, eco: 0.35, sala: 0.35, bombea: 0.4, tapa: [[0, 500], [16, 7000], [400, 9000]] });
  const muro = c.pista('muro', { db: -17, sala: 0.3, bombea: 0.85 }); const canta = c.pista('silbo', { db: -15, eco: 0.25, sala: 0.35 }); const oh = c.pista('oh', { db: -12, eco: 0.2, sala: 0.45 }); const ey = c.pista('ey', { db: -15, sala: 0.4 }); const caja = c.pista('caja', { db: -17, sala: 0.2 });
  const V = '3:.5 3 3 2 1:1 5,:1 | 2:.5 2 2 1 7,:1 5,:1 | 1:.5 1 1 2 3:1 1:1 | 6,:.5 1 2 1 6,:2 | 3:.5 3 3 4 5:1 3:1 | 2:.5 2 2 3 5:1 2:1 | 1:.5 1 2 3 3:1 5:1 | 4:.5 3 2 1 2:2';
  const E = '5:.5 3 5 3 5:1 -:.5 6:.5 | 5:.5 2 5 2 5:1 -:.5 6:.5 | 5:.5 3 5 3 6:1 5:.5 3 | 4:1 3:.5 1 2:1 -:1';
  const estribillo = (t, n) => {
    c.plato(t); muro.acordes(t, A, { ritmo: 'x--x--x-x--x--x-', centro: 66, veces: n }); bajo.bajo(t, A, '1-1-1-1-1-1-1-1-', { veces: n });
    bombo.ritmo(t, 4 * n, 'x...x...x...x...'); palma.ritmo(t, 4 * n, '....x.......x...'); abierto.ritmo(t, 4 * n, '..x...x...x...x.'); chas.ritmo(t, 4 * n, 'xoxoxoxoxoxoxoxo');
    for (let i = 0; i < n; i++) { oh.melodia(t + i * 16, E); canta.melodia(t + i * 16, E, { oct: 1, vel: 0.6 }); ey.nota(t + i * 16 + 15, 0.3, 57); }
  };
  const previa = (t) => { pel.arpegio(t, '4 5 6 5', '0.1.2.3.2.3.4.5.'); muro.acordes(t, '4 5 6 5', { ritmo: 'x---------------', vel: 0.5 }); caja.ritmo(t, 3, 'o...o...o...o...').ritmo(t + 12, 1, 'o.o.o.x.xxxxXXXX'); oh.melodia(t, '6:2 1\':2 | 7:2 5:2 | 6:2 5:2 | 5:2 2\':1.5', { vel: 0.6 }); c.sube(t + 8, 2); };
  let t = c.parte(4); pel.arpegio(t, A, '0.2.1.3.2.4.3.2.'); chas.ritmo(t + 8, 2, 'x.o.x.o.x.o.x.oo');
  t = c.parte(8); pel.arpegio(t, A, '0.2.1.3.2.4.3.2.', { veces: 2 }); canta.melodia(t, V); bajo.bajo(t, A, '1-----1-....1-5-', { veces: 2 }); bombo.ritmo(t, 8, 'x.....x...x.....'); palma.ritmo(t, 8, '....x.......x...'); chas.ritmo(t, 8, 'x.o.x.o.x.o.x.oo');
  t = c.parte(4); previa(t); t = c.parte(8); estribillo(t, 2);
  t = c.parte(8); pel.arpegio(t, A, '0.2.1.3.2.4.3.2.', { veces: 2 }); canta.melodia(t, V); oh.melodia(t + 16, V.split('|').slice(4).join('|'), { vel: 0.5 }); bajo.bajo(t, A, '1--1--1-..1-5-8-', { veces: 2 }); bombo.ritmo(t, 8, 'x...x...x...x...'); palma.ritmo(t, 8, '....x.......x..o'); chas.ritmo(t, 8, 'x.oox.oox.oox.oo');
  t = c.parte(4); previa(t); t = c.parte(8); estribillo(t, 2);
  return c.fin();
}
function perreo() {
  const c = partitura({ bpm: 94, tono: 57, modo: 'menor' }); const A = '1 6 3 7';
  const bombo = c.pista('bombo', { db: -10, manda: true }); const caja = c.pista('caja', { db: -14, sala: 0.15 }); const sac = c.pista('sacude', { db: -25, pan: 0.25 }); const bongo = c.pista('bongo', { db: -21, pan: -0.3, sala: 0.2 });
  const bajo = c.pista('bajoRedondo', { db: -12, bombea: 0.5 }); const mar = c.pista('marimba', { db: -14, eco: 0.3, sala: 0.35 }); const pel = c.pista('pellizco', { db: -17, eco: 0.2, sala: 0.3, bombea: 0.3 }); const silbo = c.pista('silbo', { db: -14, eco: 0.35, sala: 0.4 }); const colchon = c.pista('colchon', { db: -23, sala: 0.3, bombea: 0.6 }); const ey = c.pista('ey', { db: -14, sala: 0.35 });
  const G = '5:.75 5 4:.5 3:.75 1 -:.5 | 3:.75 3 2:.5 1:.75 6, -:.5 | 3:.75 3 4:.5 5:.75 3 -:.5 | 4:.75 4 3:.5 2:.75 7, -:.5';
  const H = "1':1.5 7:.5 5:1 -:1 | 6:1.5 5:.5 3:1 -:1 | 5:1.5 4:.5 3:1 -:1 | 4:1.5 3:.5 2:1 5:1";
  const base = (t, n, lleno) => { bombo.ritmo(t, n, 'x...x...x...x...'); caja.ritmo(t, n, '...x..x....x..x.'); sac.ritmo(t, n, 'x.oxx.oxx.oxx.ox'); if (lleno) bongo.ritmo(t, n, '..o...oo..o..o.o', { nota: 68 }); };
  let t = c.parte(4); mar.melodia(t, G, { oct: 1 }); colchon.acordes(t, A, { centro: 60 }); sac.ritmo(t + 8, 2, 'x.oxx.oxx.oxx.ox'); ey.nota(t + 15.5, 0.3, 57); c.sube(t + 12, 1);
  for (let v = 0; v < 2; v++) {
    t = c.parte(8); base(t, 8, v); mar.melodia(t, G, { oct: 1 }).melodia(t + 16, G, { oct: 1 }); bajo.bajo(t, A, '1--1--1-1--1--5-', { veces: 2 }); colchon.acordes(t, A, { centro: 60, veces: 2 });
    t = c.parte(8); c.plato(t); base(t, 8, true); silbo.melodia(t, H, { oct: 1 }).melodia(t + 16, H, { oct: 1 }); pel.acordes(t, A, { ritmo: 'x..x..x.x..x..x.', centro: 64, veces: 2 }); mar.melodia(t + 16, G, { oct: 1, vel: 0.6 }); bajo.bajo(t, A, '1--1--1-1--5--8-', { veces: 2 }); for (const k of [7.5, 15.5, 23.5, 31, 31.5]) ey.nota(t + k, 0.28, 57);
  }
  t = c.parte(2); mar.melodia(t, G.split('|').slice(0, 2).join('|'), { oct: 1 }); caja.ritmo(t + 4, 1, 'o...o...o.o.xxXX');
  return c.fin();
}
function rumba() {
  const c = partitura({ bpm: 112, tono: 57, modo: 'menor' }); const A = '1 7 6 5M';
  const ras = c.pista('rasgueo', { db: -15, sala: 0.25 }); const gui = c.pista('guitarra', { db: -13, sala: 0.35, eco: 0.12 }); const palmas = c.pista('palmas', { db: -17, sala: 0.35 }); const palmas2 = c.pista('palmas', { db: -20, sala: 0.35, pan: 0.4 }); const cajon = c.pista('bomboSeco', { db: -12 }); const golpea = c.pista('caja', { db: -19, sala: 0.15 }); const bongo = c.pista('bongo', { db: -20, pan: -0.35, sala: 0.2 });
  const bajo = c.pista('bajoRedondo', { db: -12 }); const metal = c.pista('metal', { db: -14, sala: 0.35 }); const ah = c.pista('ah', { db: -14, sala: 0.45 }); const ey = c.pista('ey', { db: -15, sala: 0.35 });
  const V = '3:.5 2 1 2 3:1 5:1 | 2:.5 1 7, 1 2:1 4:1 | 1:.5 7, 6, 7, 1:1 3:1 | 2:.5 1 #7, 1 2:1 5:1'; const T = "1':.5 1' 7 1' 3':1 1':1 | 7:.5 7 6 7 2':1 7:1 | 6:.5 6 5 6 1':1 6:1 | 5:.5 6 5 4 5:1 #7:1"; const Y = '5:3 4:.5 3:.5 | 4:3 3:.5 2:.5 | 3:3 2:.5 1:.5 | 2:3 -:1';
  const venti = { ritmo: 'X.oxo.XoX.oxo.Xo', centro: 60, rasga: 0.018 };
  const base = (t, n) => { ras.acordes(t, A, { ...venti, veces: n / 4 }); cajon.ritmo(t, n, 'x.....x.x.....x.'); golpea.ritmo(t, n, '....x.......x..o'); palmas.ritmo(t, n, 'x..x..x...x.x...'); palmas2.ritmo(t, n, '..x..x..x.x..x.x'); bongo.ritmo(t, n, 'o.oo.o.oo.oo.ooo', { nota: 66 }); bajo.bajo(t, A, '1--.--5-1-..8-5-', { veces: n / 4 }); };
  let t = c.parte(4); ras.acordes(t, A, venti); palmas.ritmo(t, 4, 'x..x..x...x.x...'); ey.nota(t + 15, 0.3, 57);
  t = c.parte(8); base(t, 8); gui.melodia(t, V, { oct: 1 }).melodia(t + 16, V, { oct: 1 });
  t = c.parte(8); base(t, 8); c.plato(t); metal.melodia(t, T).melodia(t + 16, T); ey.nota(t + 15.5, 0.3, 57).nota(t + 31, 0.3, 60);
  t = c.parte(8); base(t, 8); ah.melodia(t, Y, { oct: 1 }).melodia(t + 16, Y, { oct: 1 }); gui.melodia(t + 16, V, { oct: 1, vel: 0.6 });
  t = c.parte(8); base(t, 8); c.plato(t); metal.melodia(t, T).melodia(t + 16, T); ah.melodia(t + 16, Y, { oct: 1, vel: 0.6 }); ey.nota(t + 15.5, 0.3, 57).nota(t + 31, 0.3, 60);
  return c.fin();
}
function disco() {
  const c = partitura({ bpm: 118, tono: 65 }); const A = '47 5 37 67';
  const bombo = c.pista('bombo', { db: -10, manda: true }); const palma = c.pista('palmada', { db: -15, sala: 0.3 }); const abierto = c.pista('chasAbierto', { db: -22, pan: 0.15 }); const chas = c.pista('chas', { db: -26, pan: -0.2 }); const bajo = c.pista('bajo', { db: -12, bombea: 0.5 });
  const piano = c.pista('piano', { db: -17, sala: 0.3 }); const ras = c.pista('rasgueo', { db: -20, sala: 0.15, pan: 0.35 }); const cuerdas = c.pista('cuerdas', { db: -13, sala: 0.45, eco: 0.15 }); const pel = c.pista('pellizco', { db: -15, eco: 0.3, sala: 0.3 }); const oh = c.pista('oh', { db: -14, sala: 0.4 });
  const R = "6:.5 5 6:1 1':.5 6 5:1 | 5:.5 2 5:1 7:.5 5 2:1 | 3:.5 5 7:1 5:.5 3 2:1 | 1:.5 3 6:1 5:.5 3 1:1"; const M = "3':1.5 2':.5 1':2 | 2':1.5 1':.5 7:2 | 7:1.5 1':.5 2':1 7:1 | 1':1 7:.5 6:.5 6:2";
  const base = (t, n) => { bombo.ritmo(t, n, 'x...x...x...x...'); palma.ritmo(t, n, '....x.......x...'); abierto.ritmo(t, n, '..x...x...x...x.'); chas.ritmo(t, n, 'x.oox.oox.oox.oo'); bajo.bajo(t, A, '1-8-1-8-1-8-1-8-', { veces: n / 4 }); piano.acordes(t, A, { ritmo: 'x--x--x---x-x---', centro: 65, veces: n / 4 }); ras.acordes(t, A, { ritmo: 'x.xo.xo.x.xo.xoo', centro: 72, veces: n / 4 }); };
  let t = c.parte(4); piano.acordes(t, A, { ritmo: 'x--x--x---x-x---', centro: 65 }); bombo.ritmo(t, 4, 'x...x...x...x...'); c.sube(t + 8, 2);
  for (let v = 0; v < 2; v++) { t = c.parte(8); base(t, 8); pel.melodia(t, R).melodia(t + 16, R); if (v) oh.melodia(t, '3:4 | 2:4 | 2:4 | 1:4 | 3:4 | 2:4 | 2:4 | 1:4', { vel: 0.7 }); t = c.parte(8); c.plato(t); base(t, 8); cuerdas.melodia(t, M).melodia(t + 16, M); pel.melodia(t + 16, R, { vel: 0.5 }); }
  return c.fin();
}
function silvestre() {
  const c = partitura({ bpm: 156, tono: 60 }); const A = '1 6 4 5';
  const bombo = c.pista('bomboSeco', { db: -10, manda: true }); const caja = c.pista('caja', { db: -14, sala: 0.15 }); const chas = c.pista('chas', { db: -24, pan: 0.2 }); const bajo = c.pista('bajo', { db: -13, bombea: 0.4 }); const ras = c.pista('rasgueo', { db: -17, sala: 0.15, pan: 0.25 }); const silbo = c.pista('silbo', { db: -15, eco: 0.2, sala: 0.25 }); const metal = c.pista('metal', { db: -13, sala: 0.3 }); const casca = c.pista('cascabel', { db: -24, pan: -0.2 }); const ey = c.pista('ey', { db: -15, sala: 0.3 });
  const S = "1':.5 5 3 5 1' 5 1':1 | 1':.5 6 3 6 1' 6 1':1 | 1':.5 6 4 6 1' 6 2':1 | 2':.5 7 5 7 2' 7 2':1"; const T = "5:1 5:.5 6 5:1 3:1 | 3:.5 5 6:1 5:.5 3 1:1 | 4:1 4:.5 5 6:1 1':1 | 7:.5 1' 2':1 7:1 5:1";
  const base = (t, n) => { bombo.ritmo(t, n, 'x...x...x...x...'); caja.ritmo(t, n, '....x.......x..o'); chas.ritmo(t, n, 'x.x.x.x.x.x.x.xx'); casca.ritmo(t, n, 'x...x...x...x...'); ras.acordes(t, A, { ritmo: '..x...x...x...x.', centro: 67, veces: n / 4 }); bajo.bajo(t, A, '1-1-5-5-8-8-5-5-', { veces: n / 4 }); };
  let t = c.parte(2); caja.ritmo(t, 2, 'x..x..x.x.x.xxxx'); ey.nota(t + 3, 0.3, 60).nota(t + 7, 0.3, 62);
  for (let v = 0; v < 2; v++) { t = c.parte(8); base(t, 8); silbo.melodia(t, S).melodia(t + 16, S); t = c.parte(8); c.plato(t); base(t, 8); metal.melodia(t, T).melodia(t + 16, T); silbo.melodia(t + 16, S, { vel: 0.5 }); ey.nota(t + 15, 0.3, 60).nota(t + 31, 0.3, 62); }
  return c.fin();
}

/* ---------- Rap ---------- */
function fum() {
  const c = partitura({ bpm: 144, tono: 62, modo: 'menor' }); const A = '1*2 5M*2 1 1*2 5M*2 1'; const B = '6 7 1 1 6 7 1 5M';
  const ocho = c.pista('ocho', { db: -10 }); const bombo = c.pista('bombo', { db: -11, manda: true }); const caja = c.pista('palmada', { db: -12, sala: 0.35 }); const chas = c.pista('chas', { db: -22, pan: 0.15 }); const abierto = c.pista('chasAbierto', { db: -24 }); const celesta = c.pista('celesta', { db: -13, eco: 0.3, sala: 0.45 }); const cuerdas = c.pista('cuerdas', { db: -19, sala: 0.4 }); const oh = c.pista('oh', { db: -16, sala: 0.5 }); const ey = c.pista('ey', { db: -12, sala: 0.35 }); const casca = c.pista('cascabel', { db: -24, pan: -0.25 });
  const F = '1:.5 1 2 3 2 1 #7, 5, | 1:1 1:1 1:2'; const M = "3':1.5 1':.5 6:2 | 2':1.5 7:.5 4:2 | 1':1 7:.5 1' 3':1 1':1 | 5:4 | 3':1.5 1':.5 6:2 | 2':1.5 7:.5 4:2 | 1':1 7:.5 1' 2':1 3':1 | 2':4";
  const fums = (t, fuerte) => { for (const k of [4, 5, 6, 12, 13, 14]) { ey.nota(t + k, 0.35, 50, 0.9); if (fuerte) bombo.nota(t + k, 0.5); } };
  const base = (t, n) => { caja.ritmo(t, n, '........X.......'); chas.ritmo(t, n, 'x.x.x.xtx.x.xrxx x.x.xtx.x.xxx.tr'); abierto.ritmo(t, n, '..............x.................'); casca.ritmo(t, n, 'x...o...x...o...'); };
  let t = c.parte(4); celesta.melodia(t, `${F} | ${F}`, { oct: 1 }); fums(t); c.sube(t + 8, 2);
  for (let v = 0; v < 2; v++) {
    t = c.parte(8); c.plato(t); base(t, 8); for (const k of [0, 16]) { celesta.melodia(t + k, `${F} | ${F}`, { oct: 1 }); fums(t + k, true); if (v) oh.melodia(t + k, `${F} | ${F}`, { vel: 0.6 }); } ocho.bajo(t, A, '1----...1---1-..', { centro: 34, veces: 2 }); bombo.ritmo(t, 8, 'x.....x....x....'); cuerdas.acordes(t, A, { centro: 62, veces: 2 });
    t = c.parte(8); base(t, 8); celesta.melodia(t, M); cuerdas.acordes(t, B, { centro: 62 }); ocho.bajo(t, B, '1-----..1--.1-8-', { centro: 34 }); bombo.ritmo(t, 8, 'x.....x...x..x..'); oh.melodia(t + 16, M.split('|').slice(4).join('|'), { vel: 0.6 });
  }
  t = c.parte(4); celesta.melodia(t, `${F} | ${F}`, { oct: 1, vel: 0.7 }); fums(t, true); cuerdas.acordes(t, A, { centro: 62 });
  return c.fin();
}
function uva() {
  const c = partitura({ bpm: 90, tono: 55, modo: 'menor', swing: 0.3 }); const A = '17 67 47 5M7';
  const bombo = c.pista('bomboSeco', { db: -10 }); const caja = c.pista('caja', { db: -12, sala: 0.2 }); const chas = c.pista('chas', { db: -23, pan: 0.2 }); const bajo = c.pista('bajoRedondo', { db: -11 }); const piano = c.pista('piano', { db: -15, sala: 0.35 }); const cristal = c.pista('celesta', { db: -14, eco: 0.3, sala: 0.4 }); const cuerdas = c.pista('cuerdas', { db: -20, sala: 0.4 }); const metal = c.pista('metal', { db: -16, sala: 0.35 }); const vinilo = c.pista('vinilo', { db: -33 }); const rasca = c.pista('rasca', { db: -17, sala: 0.15 }); const ey = c.pista('ey', { db: -15, sala: 0.35 }); const ah = c.pista('ah', { db: -16, sala: 0.45 });
  const H = '5:.5 -:.25 5 4:.5 3:.5 1:1 -:1 | 3:.5 -:.25 3 2:.5 1:.5 5,:1 -:1 | 4:.5 -:.25 4 3:.5 1:.5 4:1 -:1 | 2:.5 -:.25 2 1:.5 #7,:.5 5,:1 -:1'; const Z = "1':.25 1' -:.5 3':.5 1' -:2 | 1':.25 1' -:.5 3':.5 1' -:2 | 1':.25 1' -:.5 4':.5 3' -:2 | #7:.25 #7 -:.5 2':.5 #7 -:2";
  const base = (t, n, k = 1) => { bombo.ritmo(t, n, 'x......x..x.....x.o....x..x..o..'); caja.ritmo(t, n, '....X.......X..,'); chas.ritmo(t, n, 'x.o.x.o.x.o.x.ox'); bajo.bajo(t, A, '1--..1.5-.1-..8.', { centro: 36, veces: n / 4 }); piano.acordes(t, A, { ritmo: k ? 'x--x--x---......' : 'x---------------', centro: 63, veces: n / 4 }); };
  let t = c.parte(2); vinilo.nota(t, 8); piano.acordes(t, '17 5M7', { ritmo: 'x--x--x---......', centro: 63 }); rasca.nota(t + 7, 0.5).nota(t + 7.5, 0.5);
  for (let v = 0; v < 2; v++) { t = c.parte(8); vinilo.nota(t, 32); base(t, 8); cristal.melodia(t, H, { oct: 1 }).melodia(t + 16, H, { oct: 1 }); ey.nota(t + 3.5, 0.3, 55).nota(t + 19.5, 0.3, 55); rasca.nota(t + 15, 0.5).nota(t + 15.5, 0.5); t = c.parte(4); vinilo.nota(t, 16); base(t, 4); metal.melodia(t, Z); cuerdas.acordes(t, A, { centro: 67 }); ah.melodia(t, '5:4 | 3:4 | 4:4 | 2:4', { oct: 1, vel: 0.7 }); rasca.nota(t + 15, 0.5).nota(t + 15.5, 0.5); }
  t = c.parte(4); vinilo.nota(t, 16); piano.acordes(t, A, { ritmo: 'x--x--x---......', centro: 63 }); cristal.melodia(t, H, { oct: 1 }); caja.ritmo(t, 4, '....x.......x...'); 
  return c.fin();
}
function rodalies() {
  const c = partitura({ bpm: 142, tono: 54, modo: 'menor' }); const A = '1 1 6 5M';
  const ocho = c.pista('ocho', { db: -10 }); const bombo = c.pista('bombo', { db: -12, manda: true }); const caja = c.pista('caja', { db: -12, sala: 0.25 }); const chas = c.pista('chas', { db: -22, pan: -0.15 }); const cristal = c.pista('cristal', { db: -14, eco: 0.3, sala: 0.5 }); const cuerdas = c.pista('cuerdas', { db: -17, sala: 0.35 }); const pel = c.pista('pellizco', { db: -17, eco: 0.25, sala: 0.3 }); const oh = c.pista('oh', { db: -15, sala: 0.5 }); const ey = c.pista('ey', { db: -13, sala: 0.35 });
  const M = "1':1.5 7:.5 5:1 3:1 | 5:1.5 4:.5 3:2 | 6:1.5 5:.5 3:1 1:1 | 2:1.5 4:.5 #7,:2"; const S = "1':.5 1' 3' 1' -:1 1':1 | 1':.5 1' 3' 1' -:1 5:1 | 1':.5 1' 3' 1' -:1 6:1 | #7:.5 #7 2' #7 -:1 5:1";
  const base = (t, n) => { caja.ritmo(t, n, '......X.......X.......X.....X...'); chas.ritmo(t, n, 'x..x..x..x..x.xtx..x..x.x..xxrt.'); bombo.ritmo(t, n, 'x.........x..x..x......x..x.....'); ocho.bajo(t, A, '1-----...8-1----1--.1-..8--.1-..', { centro: 34, veces: n / 4 }); };
  let t = c.parte(4); cristal.melodia(t, M, { oct: 1 }); c.sube(t + 8, 2); ey.nota(t + 15, 0.3, 54);
  for (let v = 0; v < 2; v++) { t = c.parte(8); c.plato(t); base(t, 8); cristal.melodia(t, M, { oct: 1 }).melodia(t + 16, M, { oct: 1 }); cuerdas.acordes(t, A, { ritmo: 'x-..x-..x-..x-..', centro: 61, veces: 2 }); ey.nota(t + 15, 0.3, 54).nota(t + 31, 0.3, 54); t = c.parte(8); base(t, 8); pel.melodia(t, S, { oct: 1 }).melodia(t + 16, S, { oct: 1 }); oh.melodia(t, '5:4 | 5:4 | 3:4 | 2:4 | 5:4 | 5:4 | 3:4 | 2:4', { oct: 1, vel: 0.7 }); cuerdas.acordes(t, A, { centro: 61, veces: 2 }); }
  return c.fin();
}

/* ---------- Villancicos ---------- */
function navidad() {
  const c = partitura({ bpm: 128, tono: 67 }); const E = '3:1 3 3:2 | 3:1 3 3:2 | 3:1 5 1:1.5 2:.5 | 3:4 | 4:1 4 4:1.5 4:.5 | 4:1 3 3 3:.5 3 | 3:1 2 2 3 | 2:2 5:2 | 3:1 3 3:2 | 3:1 3 3:2 | 3:1 5 1:1.5 2:.5 | 3:4 | 4:1 4 4:1.5 4:.5 | 4:1 3 3 3:.5 3 | 5:1 5 4 2 | 1:4'; const AE = '1 1 1 1 4 1 2M 5 1 1 1 1 4 1 5 1';
  const V = '5,:1 3 2 1 | 5,:3 5,:.5 5, | 5,:1 3 2 1 | 6,:4 | 6,:1 4 3 2 | 7,:4 | 5:1 5 4 2 | 3:4 | 5,:1 3 2 1 | 5,:4 | 5,:1 3 2 1 | 6,:3 6,:1 | 6,:1 4 3 2 | 5:1 5 5 5 | 6:1 5 4 2 | 1:2 5:2'; const AV = '1 1 1 4 4 5 5 1 1 1 1 4 4 5 5 1';
  const bombo = c.pista('bombo', { db: -10, manda: true }); const palma = c.pista('palmada', { db: -14, sala: 0.3 }); const casca = c.pista('cascabel', { db: -20, pan: 0.15, sala: 0.2 }); const chas = c.pista('chasAbierto', { db: -24 }); const bajo = c.pista('bajo', { db: -13, bombea: 0.7 }); const celesta = c.pista('celesta', { db: -12, eco: 0.15, sala: 0.4 }); const pel = c.pista('pellizco', { db: -19, sala: 0.3, eco: 0.2, bombea: 0.3 }); const muro = c.pista('muro', { db: -18, sala: 0.3, bombea: 0.85 }); const oh = c.pista('oh', { db: -14, sala: 0.4 }); const silbo = c.pista('silbo', { db: -15, sala: 0.3, eco: 0.15 }); const ey = c.pista('ey', { db: -13, sala: 0.35 });
  let t = c.parte(4); casca.ritmo(t, 4, 'x.o.x.o.x.o.x.o.'); pel.arpegio(t, '1 4 5 5', '0.2.1.3.2.4.3.2.'); c.sube(t + 8, 2);
  t = c.parte(16); celesta.melodia(t, V); pel.arpegio(t, AV, '0.2.1.3.2.4.3.2.'); bajo.bajo(t, AV, '1-----1-..5-1-..'); bombo.ritmo(t, 16, 'x.....x.x.......'); palma.ritmo(t, 16, '....x.......x...'); casca.ritmo(t, 16, 'x.o.x.o.x.o.x.o.');
  const estribillo = (t0, n) => { c.plato(t0); muro.acordes(t0, AE, { ritmo: 'x--x--x-x--x--x-', centro: 66 }); bajo.bajo(t0, AE, '1-1-1-1-1-1-5-8-'); bombo.ritmo(t0, 16, 'x...x...x...x...'); palma.ritmo(t0, 16, '....x.......x...'); chas.ritmo(t0, 16, '..x...x...x...x.'); casca.ritmo(t0, 16, 'xoxoxoxoxoxoxoxo'); silbo.melodia(t0, E); celesta.melodia(t0, E, { oct: 1, vel: 0.6 }); if (n) oh.melodia(t0, E, { vel: 0.8 }); for (const k of [3, 7, 15, 35, 39, 47]) ey.nota(t0 + k, 0.35, 55); };
  t = c.parte(16); estribillo(t, 0); t = c.parte(16); estribillo(t, 1);
  return c.fin();
}
function paz() {
  const c = partitura({ bpm: 82, tono: 60, compas: 3, swing: 0.25, sala: 1.3 });
  const M = "5:1.5 6:.5 5:1 | 3:3 | 5:1.5 6:.5 5:1 | 3:3 | 2':2 2':1 | 7:3 | 1':2 1':1 | 5:3 | 6:2 6:1 | 1':1.5 7:.5 6:1 | 5:1.5 6:.5 5:1 | 3:3 | 6:2 6:1 | 1':1.5 7:.5 6:1 | 5:1.5 6:.5 5:1 | 3:3 | 2':2 2':1 | 4':1.5 2':.5 7:1 | 1':3 | 3':3 | 1':1 5 3 | 5:1.5 4:.5 2:1 | 1:3 | 1:3"; const A = '1 17 1 17 5 57 1 17 4 47 1 17 4 47 1 17 5 57 1 67 1 57 1 1';
  const bombo = c.pista('bomboSeco', { db: -13 }); const caja = c.pista('caja', { db: -18, sala: 0.3 }); const chas = c.pista('chas', { db: -27, pan: 0.2 }); const casca = c.pista('cascabel', { db: -28, pan: -0.2, sala: 0.3 }); const bajo = c.pista('bajoRedondo', { db: -13 }); const piano = c.pista('piano', { db: -16, sala: 0.45 }); const celesta = c.pista('celesta', { db: -12, sala: 0.5, eco: 0.2 }); const colchon = c.pista('colchon', { db: -24, sala: 0.5 }); const vinilo = c.pista('vinilo', { db: -34 });
  let t = c.parte(4); vinilo.nota(t, 12); piano.acordes(t, '17 47 17 57', { ritmo: 'x---x-------', centro: 63 }); casca.ritmo(t, 4, 'x...o...o...');
  t = c.parte(24); vinilo.nota(t, 72); celesta.melodia(t, M); piano.acordes(t, A, { ritmo: 'x---x-----x-', centro: 63, vel: 0.7 }); colchon.acordes(t, A, { ritmo: 'x-----------', centro: 58 }); bajo.bajo(t, A, '1------.5-..', { centro: 38 }); bombo.ritmo(t, 24, 'x.....x.....'); caja.ritmo(t, 24, '........x...'); chas.ritmo(t, 24, 'x.o.x.o.x.oo'); casca.ritmo(t, 24, 'x...........');
  return c.fin();
}
function casa() {
  const c = partitura({ bpm: 138, tono: 65 });
  const M = "5:1.5 4:.5 3:1 2 | 1 2 3 1 | 2:.5 3 4 2 3:1.5 2:.5 | 1:1 7,:1 1:2"; const B = "2:1.5 3:.5 4:1 2 | 3:1.5 4:.5 5:1 2 | 3:.5 #4 5:1 6:.5 7 1':1 | 7:1 6 5:2"; const F = '5:1.5 4:.5 3:1 2 | 1 2 3 1 | 6:.5 6 6 6 5:1.5 4:.5 | 3:1 2 1:2'; const todo = `${M} | ${M} | ${B} | ${F}`; const A = '1 1 5*2 1*2 1*1 5*1 1*2 1 1 5*2 1*2 1*1 5*1 1*2 5 1*2 5*2 1 2M*2 5*2 1 1 4*2 1*2 1*1 5*1 1*2';
  const bombo = c.pista('bombo', { db: -10, manda: true }); const caja = c.pista('caja', { db: -14, sala: 0.2 }); const casca = c.pista('cascabel', { db: -20, sala: 0.2 }); const bajo = c.pista('bajo', { db: -13, bombea: 0.5 }); const ras = c.pista('rasgueo', { db: -17, pan: 0.25, sala: 0.2 }); const metal = c.pista('metal', { db: -13, sala: 0.35 }); const celesta = c.pista('celesta', { db: -13, sala: 0.35, eco: 0.1 }); const muro = c.pista('muro', { db: -20, bombea: 0.8, sala: 0.25 }); const oh = c.pista('ah', { db: -15, sala: 0.4 }); const ey = c.pista('ey', { db: -14, sala: 0.3 });
  let t = c.parte(2); casca.ritmo(t, 2, 'x.x.x.x.x.x.x.x.'); caja.ritmo(t + 4, 1, 'o.o.o.o.xxxxXXXX');
  for (let v = 0; v < 2; v++) { t = c.parte(16); c.plato(t); (v ? metal : celesta).melodia(t, todo); if (v) { celesta.melodia(t, todo, { oct: 1, vel: 0.5 }); muro.acordes(t, A, { ritmo: 'x-x-', centro: 66 }); } for (const k of [8, 24, 56]) { oh.melodia(t + k, k === 56 ? '6:.5 6 6 6 5:1.5 4:.5 | 3:1 2 1:2' : '2:.5 3 4 2 3:1.5 2:.5 | 1:1 7,:1 1:2'); ey.nota(t + k + 7.5, 0.3, 57); } ras.acordes(t, A, { ritmo: '..x...x.', centro: 67 }); bajo.bajo(t, A, '1-5-8-5-', {}); bombo.ritmo(t, 16, 'x...x...x...x...'); caja.ritmo(t, 16, '....x.......x..o'); casca.ritmo(t, 16, 'x.xox.xox.xox.xo'); }
  return c.fin();
}
function nadal() {
  const c = partitura({ bpm: 178, tono: 67, compas: 3 });
  const M = '1:1 1:.5 2 1 7, | 6,:1 6, 6, | 2:1 2:.5 3 2 1 | 7,:1 5, 5, | 3:1 3:.5 4 3 2 | 1:1 6, 5,:.5 5, | 6,:1 2 7, | 1:2 5,:1'; const N = '1:1 1 1 | 7,:2 7,:1 | 1 7, 6, | 5,:2 2:1 | 3 2 1 | 5 5, 5,:.5 5, | 6,:1 2 7, | 1:2 5,:1'; const A = '1 4 2M 5 3M 6 2*2 5*1 1'; const AN = '1 5 6 5 1 1 2*2 5*1 1';
  const bombo = c.pista('bombo', { db: -11 }); const caja = c.pista('caja', { db: -16, sala: 0.2 }); const plato = c.pista('chasAbierto', { db: -23 }); const tuba = c.pista('bajo', { db: -12 }); const ras = c.pista('rasgueo', { db: -17, sala: 0.2, pan: 0.2 }); const metal = c.pista('metal', { db: -12, sala: 0.35 }); const celesta = c.pista('celesta', { db: -14, sala: 0.35 }); const palmas = c.pista('palmas', { db: -17, sala: 0.35 }); const casca = c.pista('cascabel', { db: -21, sala: 0.2 }); const oh = c.pista('ah', { db: -14, sala: 0.4 }); const ey = c.pista('ey', { db: -14, sala: 0.35 });
  let t = c.parte(4); bombo.ritmo(t, 4, 'x...........'); caja.ritmo(t, 4, '....x...x...'); casca.ritmo(t, 4, 'x...x...x...'); ey.nota(t + 9, 0.3, 57);
  for (let v = 0; v < 4; v++) {
    t = c.parte(16); const uno = v % 2 ? metal : celesta; uno.melodia(t - 1, '5,:1').melodia(t, M).melodia(t + 24, N); if (v > 1) { oh.melodia(t, M, { vel: 0.7 }); } oh.melodia(t + 24, N, { vel: 0.8 }); if (v % 2) celesta.melodia(t, M, { oct: 1, vel: 0.5 });
    for (const [k, a] of [[0, A], [24, AN]]) { tuba.bajo(t + k, a, '1--.........', { centro: 38 }); ras.acordes(t + k, a, { ritmo: '....x-..x-..', centro: 64 }); }
    bombo.ritmo(t, 16, 'x...........'); caja.ritmo(t, 16, '....x...x...'); casca.ritmo(t, 16, 'x.o.x.o.x.o.'); if (v % 2) { palmas.ritmo(t, 16, '....x.x.x...'); plato.ritmo(t, 16, 'x...........'); c.plato(t); } ey.nota(t + 46, 0.3, 57);
  }
  return c.fin();
}
function adeus() {
  const c = partitura({ bpm: 112, tono: 65 });
  const M = "1:1.5 1:.5 1:1 3 | 2:1.5 1:.5 2:1 3 | 1:1.5 1:.5 3:1 5 | 6:3 6:1 | 5:1.5 3:.5 3:1 1 | 2:1.5 1:.5 2:1 3 | 1:1.5 6,:.5 6,:1 5, | 1:3 6:1"; const E = "5:1.5 3:.5 3:1 1 | 2:1.5 1:.5 2:1 6 | 5:1.5 3:.5 3:1 5 | 6:3 1':1 | 5:1.5 3:.5 3:1 1 | 2:1.5 1:.5 2:1 3 | 1:1.5 6,:.5 6,:1 5, | 1:3 5,:1"; const A = '1 5 1 4 1 5 4*2 5*2 1'; const AE = '1 5 1 4 1 5 4*2 5*2 1';
  const bombo = c.pista('bombo', { db: -10, manda: true }); const palma = c.pista('palmada', { db: -14, sala: 0.35 }); const chas = c.pista('chas', { db: -25, pan: 0.2 }); const abierto = c.pista('chasAbierto', { db: -23 }); const casca = c.pista('cascabel', { db: -23, pan: -0.2 }); const bajo = c.pista('bajo', { db: -13, bombea: 0.7 }); const piano = c.pista('piano', { db: -15, sala: 0.4 }); const pel = c.pista('pellizco', { db: -19, eco: 0.3, sala: 0.35, bombea: 0.4 }); const muro = c.pista('muro', { db: -18, sala: 0.35, bombea: 0.8 }); const oh = c.pista('oh', { db: -12, sala: 0.5 }); const cuerdas = c.pista('cuerdas', { db: -15, sala: 0.45 }); const ey = c.pista('ey', { db: -15, sala: 0.4 });
  let t = c.parte(4); piano.acordes(t, '1 5 4 5', { ritmo: 'x---x---x---x---', centro: 65 }); oh.melodia(t + 15, '5,:1', { vel: 0.6 });
  t = c.parte(8); oh.melodia(t, M, { vel: 0.8 }); piano.acordes(t, A, { ritmo: 'x---x---x---x---', centro: 65 }); bajo.bajo(t, A, '1---------------'); casca.ritmo(t, 8, 'x...o...x...o...'); palma.ritmo(t + 16, 4, '....x.......x...'); c.sube(t + 24, 2);
  for (let v = 0; v < 2; v++) {
    const lleno = (t0, a, n) => { bombo.ritmo(t0, n, 'x...x...x...x...'); palma.ritmo(t0, n, '....x.......x...'); abierto.ritmo(t0, n, '..x...x...x...x.'); chas.ritmo(t0, n, 'xoxoxoxoxoxoxoxo'); casca.ritmo(t0, n, 'x...x...x...x...'); muro.acordes(t0, a, { ritmo: 'x--x--x-', centro: 66 }); bajo.bajo(t0, a, '1-1-1-1-'); };
    t = c.parte(8); c.plato(t); lleno(t, AE, 8); oh.melodia(t, E); cuerdas.melodia(t, E, { oct: 1, vel: 0.7 }); ey.nota(t + 15, 0.3, 57).nota(t + 31, 0.3, 57);
    t = c.parte(8); if (v) { c.plato(t); lleno(t, A, 8); oh.melodia(t, M); cuerdas.melodia(t, M, { oct: 1, vel: 0.7 }); } else { pel.arpegio(t, A, '0.2.1.3.'); bajo.bajo(t, A, '1-----1-'); bombo.ritmo(t, 8, 'x.....x...x.....'); palma.ritmo(t, 8, '....x.......x...'); chas.ritmo(t, 8, 'x.o.x.o.x.o.x.oo'); cuerdas.melodia(t, M); c.sube(t + 24, 2); }
  }
  return c.fin();
}

// energia: 1 para charlar, 2 para la fiesta y 3 para correr.
export const CANCIONES = {
  cava: { titulo: 'Cava i confeti', estilo: 'pop', energia: 2, haz: cava },
  navidad: { titulo: 'Navidad, Navidad (remix)', estilo: 'villancicos', energia: 2, haz: navidad },
  fum: { titulo: 'Fum, fum, fum (trap)', estilo: 'rap', energia: 2, haz: fum },
  rumba: { titulo: 'La rumba de les uves', estilo: 'pop', energia: 2, haz: rumba },
  uva: { titulo: 'Uva tras uva', estilo: 'rap', energia: 1, haz: uva },
  adeus: { titulo: "L'hora dels adéus (pop)", estilo: 'villancicos', energia: 2, haz: adeus },
  perreo: { titulo: 'Perreo amb barretina', estilo: 'pop', energia: 2, haz: perreo },
  nadal: { titulo: 'Bon Nadal de xaranga', estilo: 'villancicos', energia: 3, haz: nadal },
  rodalies: { titulo: 'Flow de Rodalies', estilo: 'rap', energia: 3, haz: rodalies },
  disco: { titulo: 'Disco Sagrada', estilo: 'pop', energia: 1, haz: disco },
  casa: { titulo: 'Noche de guirnaldas', estilo: 'villancicos', energia: 3, haz: casa },
  silvestre: { titulo: 'La Sant Silvestre', estilo: 'pop', energia: 3, haz: silvestre },
  paz: { titulo: 'Noche de paz (lo-fi)', estilo: 'villancicos', energia: 1, haz: paz },
};
