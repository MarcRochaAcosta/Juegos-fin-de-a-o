// Vídeo de La Ruta de las Uvas: el viaje, la moneda, las casillas y los minijuegos.
import { CASILLAS, JUEGOS_TXT, ZONAS } from '../games/tablero-datos.js';
import { btn, creditos, ficha, h, pulsa, retrato } from './piezas.js';

const PARADAS = [[120, 500], [320, 290], [520, 480], [720, 260], [920, 470], [1110, 240], [1300, 440], [1480, 200]];
const deCasilla = (k) => { const c = CASILLAS[k]; return ficha(c.icono, c.nombre, c.color, { mala: c.mala, t: c.claro ? '#26060c' : '#fff' }); };

export default {
  cierre: (a) => `A ver, ¿qué hay que juntar? Campanas. Muy bien. (${a.n})`,
  escenas: [
    (e) => {
      const f = e.fondo('rayos'); f.style.cssText = '--r1:#2f7fe0;--r2:#1f4fb0';
      const g = e.todos.slice(0, 10); const col = g.length > 4 ? Math.ceil(g.length / 2) : g.length;
      e.texto('Selecciona tu luchador', 'show', { y: 135, entra: 'arriba' });
      const cartas = g.map((p) => { const r = retrato(p, { entero: true }); return h('div', { class: 'vd-luchador', style: `--c:${p.aspecto?.color ?? p.color ?? '#b3122a'}` }, r, h('b', {}, p.name)); });
      e.cosa(h('div', { class: 'vd-luchadores', style: `grid-template-columns:repeat(${col}, 210px)` }, cartas), { y: g.length > 4 ? 425 : 430, s: g.length > 4 ? 0.86 : 1, entra: 'abajo' });
      const elige = (i) => { cartas.forEach((c, k) => c.classList.toggle('elegido', k === i % cartas.length)); e.sound.step(i % 8); };
      let i = 0; const r = () => { elige(i++); if (i < 26) e.luego(260, r); }; r();
      const peor = e.p[1];
      return [
        ['Esta noche, gente muy valiente y de reflejos dudosos sale de viaje.'],
        [`Puntualidad, dos. Orientación, |cuatrocientos cuatro. (${peor.n})`, () => { const t = e.texto(`${peor.n} · Puntualidad 2 · Orientación 404`, 'lema', { y: g.length > 4 ? 692 : 640, entra: 'pop', donde: e.encima }); t.fuera.style.zIndex = 5; e.subsEn(''); }, () => e.sound.aviso(), { pausa: 600 }],
      ];
    },
    (e) => {
      e.fondo('ciudad');
      const d = `M${PARADAS[0].join(' ')} ${PARADAS.slice(1).map(([x, y], i) => { const [a, b] = PARADAS[i]; return `C${(a + x) / 2} ${b} ${(a + x) / 2} ${y} ${x} ${y}`; }).join(' ')}`;
      const camino = h('div', { class: 'vd-camino' });
      camino.innerHTML = `<svg viewBox="0 0 1600 620"><path d="${d}" fill="none" stroke="#26060c" stroke-width="34" stroke-linecap="round" opacity=".55"/><path class="traza" pathLength="1" d="${d}" fill="none" stroke="#f6c453" stroke-width="20" stroke-linecap="round"/></svg>`;
      e.cosa(camino, { x: 800, y: 400 });
      ZONAS.forEach((z, i) => e.cosa(h('div', { class: 'vd-parada' }, h('span', { class: 'vd-emoji' }, z.icono), h('b', {}, z.nombre)), { x: PARADAS[i][0], y: PARADAS[i][1] + 90 - 20, s: 0.86, entra: 'pop', tarda: 400 + i * 420 }));
      return [
        ['Del pueblo a Barcelona, a tiempo para las campanadas.'],
        ['Pasando por la Costa Brava, el museo de internet y el Pirineo. Ese atajo lo ha puesto Rodalies.', { pausa: 500 }],
      ];
    },
    (e) => {
      const f = e.fondo('rayos'); f.style.cssText = '--r1:#f0b23e;--r2:#dc9a25';
      const [a] = e.p;
      const C = e.emoji('🔔', 380, { x: 800, y: 330, entra: 'golpe' }).baila('menea');
      return [
        ['Gana quien acabe con más campanas.', () => e.sound.gong()],
        ['No quien llegue antes. Más campanas.', () => { C.mueve({ x: 480 }, 600); e.actor(a, { x: 1120, y: 500, alto: 430, cara: 'mareo', entra: 'der' }).baila('respira').dice('Entonces, ¿gana quien llega antes?'); }, { min: 2400 }],
        [`No. |Campanas. (${a.n})`, null, () => { e.sound.gong(); C.mueve({ s: 1.35 }, 400); e.camara({ x: 480, y: 330, s: 1.4 }, 500); e.texto('CAMPANAS', 'meme', { x: 480, y: 545, entra: 'golpe' }); }, { pausa: 900 }],
      ];
    },
    (e) => {
      const [, b] = e.p;
      const f = e.fondo('rayos'); f.style.cssText = '--r1:#1f9a55;--r2:#187a43';
      const l = btn('¡Lanzar!'); const M = e.movil({ ancho: 300, x: 330, y: 430, entra: 'izq' }, h('h4', {}, 'Te toca'), h('span', { style: 'font-size:88px;line-height:1' }, '🎲'), l);
      const cubo = h('div', { class: 'vd-dado' }, '?'); const D = e.dedo({ x: 520, y: 860 });
      const casillas = Array.from({ length: 7 }, (_, i) => e.cosa(h('div', { style: `width:104px;height:44px;border-radius:50%;background:${['#8fbf2e', '#2f7fe0', '#8a3fd6'][i % 3]};box-shadow:0 12px 0 rgb(10 0 3 / 0.4), inset 0 0 0 6px #fff3dc` }), { x: 640 + i * 140, y: 690, entra: 'pop', tarda: i * 50 }));
      const A = e.actor(b, { x: 640, y: 545, alto: 270, z: 4 }).baila('respira');
      const dado = e.cosa(cubo, { x: 1080, y: 250, s: 0.01 });
      let manos;
      return [
        ['En cada ronda, todos lanzáis el dado |desde el móvil.', () => D.mueve({ x: 340, y: 640 }, 700), () => { D.toca(); pulsa(l, e); dado.mueve({ s: 1 }, 300); cubo.classList.add('rueda'); e.sound.firma('tambor'); let k = 0; const gira = () => { cubo.textContent = String(1 + (k++ % 7)); if (k < 13) e.luego(80, gira); else { cubo.classList.remove('rueda'); cubo.textContent = '6'; e.sound.ding(); dado.bote(); } }; gira(); }, { min: 3000 }],
        ['¡Seis! |¡Siete!', () => { D.quita(); M.mueve({ x: -300 }, 500); manos = ['🫲', '🫱'].map((m, i) => e.emoji(m, 170, { x: i ? 1290 : 870, y: 260 })); for (let i = 0; i < 9; i++) e.luego(i * 200, () => { manos[0].mueve({ y: i % 2 ? 180 : 330 }, 190); manos[1].mueve({ y: i % 2 ? 330 : 180 }, 190); }); A.cara('risa'); A.baila('bota'); }, () => { cubo.textContent = '7'; dado.bote(); }, { voz: 'persona', min: 1800 }],
        ['Perdón. La ficha anda sola. Vosotros no hagáis nada, que se os da genial.', () => { manos.forEach((m) => m.quita()); cubo.textContent = '6'; A.cara(); for (let i = 1; i <= 6; i++) e.luego(i * 330, () => { A.mueve({ x: 640 + i * 140 }, 280); A.bote(); casillas[i].bote(); e.sound.step(i); }); }, { min: 2800 }],
      ];
    },
    (e) => {
      const [, , c] = e.p;
      e.fondo('ciudad');
      const A = e.actor(c, { x: 330, y: 560, alto: 360, entra: 'izq' }).baila('respira');
      const uvas = Array.from({ length: 10 }, (_, i) => e.emoji('🍇', 92, { x: 610 + (i % 5) * 96, y: 260 + Math.floor(i / 5) * 105, entra: 'arriba', tarda: i * 70 }));
      const puerta = e.cosa(h('div', { style: 'width:300px;height:400px;border-radius:150px 150px 0 0;border:34px solid #b3122a;border-bottom:0;box-shadow:0 0 0 8px #f0b23e, inset 0 0 0 8px #f0b23e;display:grid;place-items:start center;padding-top:16px;font-size:90px' }, h('span', { class: 'vd-emoji' }, '🔔')), { x: 1310, y: 500, entra: 'der' });
      return [
        ['Las uvas son el dinero.', () => e.sound.coin()],
        ['Al cruzar una puerta, |cada diez uvas se cambian por |una campana.', null, () => { A.mueve({ x: 1310, y: 575 }, 1300); A.baila('bota'); uvas.forEach((u, i) => { u.mueve({ x: 1310, y: 420, s: 0.3, o: 0 }, 480, { tarda: i * 90 }); e.luego(i * 90 + 300, () => e.sound.coin()); }); }, () => { e.luego(500, () => { puerta.bote(); e.sound.gong(); const k = e.emoji('🔔', 260, { x: 800, y: 330, entra: 'golpe' }); k.baila('menea'); e.party(0.4); }); }, { pausa: 1000 }],
        ['Es como comprar un piso, pero pudiendo.', null, { pausa: 500 }],
      ];
    },
    (e) => {
      const [a, , , d] = e.p;
      const f = e.fondo('rayos'); f.style.cssText = '--r1:#17a398;--r2:#12857c';
      const pon = (l, y, cada = 160) => l.map((k, i) => { e.luego(i * cada, () => e.sound.step(i * 2)); return e.cosa(deCasilla(k), { x: 800 + (i - (l.length - 1) / 2) * 290, y, entra: 'golpe', tarda: i * cada }); });
      let w; // la ficha que se lleva todos los palos
      let cartas = pon(['uva', 'dado', 'tren', 'capibara', 'grossa'], 380);
      const fuera = () => cartas.forEach((c) => c.quita());
      return [
        ['Hay casillas buenas: uvas, dados especiales, trenes que llegan…', null, { pausa: 400 }],
        ['Y luego están las que llevan |rayas de peligro.', null, () => { fuera(); f.style.cssText = '--r1:#5c0a18;--r2:#30060e'; e.sound.golpazo(); e.sacude(); cartas = pon(['carbon', 'chupito', 'peatge', 'control', 'grua'], 380, 110); }, { pausa: 700 }],
        ['Te quitan uvas…', () => { fuera(); const A = e.actor(d, { x: 800, y: 520, alto: 430, cara: 'susto' }).baila('tiembla'); w = A; for (let i = 0; i < 5; i++) e.emoji('🍇', 90, { x: 800, y: 500 }).mueve({ x: i % 2 ? 1500 + i * 60 : 100 - i * 60, y: 60 + i * 110, r: 400 }, 1000, { tarda: i * 90 }); e.sound.lose(); }, { min: 900, pausa: 100 }],
        ['te mandan para atrás…', () => { e.sound.whoosh(); w.mueve({ x: 260, r: -18 }, 800); }, { min: 900, pausa: 100 }],
        ['o te cambian el sitio con otro.', () => { const B = e.actor(a, { x: 1330, y: 520, alto: 430, cara: 'chulo', entra: 'der' }); e.luego(700, () => { e.sound.whoosh(); w.mueve({ x: 1330, r: 0 }, 700); B.mueve({ x: 260 }, 700); }); e.luego(1500, () => B.dice('Emosido engañado')); }, { min: 2600 }],
      ];
    },
    (e) => {
      const [, b] = e.p;
      e.fondo('papel'); e.subsEn('medio');
      const estorbo = h('span', { class: 'estorbo' }, '🚆'); estorbo.addEventListener('animationiteration', () => { const l = ['🍍', '🐂', '🚧', '🧳', '🚆']; estorbo.textContent = l[Math.floor(Math.random() * l.length)]; });
      const puntos = h('span', { class: 'monedas' }, '🍇 0'); let n = 0; const suma = () => { n += 7; puntos.textContent = `🍇 ${n}`; e.luego(300, suma); }; suma();
      const casas = '🏠🏡🌳🏪🌲⛪🌳🏢🌳🏠🌴🏨';
      e.cosa(h('div', { class: 'vd-corredor' }, h('div', { class: 'casas' }, casas + casas), h('i', { class: 'via' }), estorbo, h('div', { class: 'quien' }, retrato(b, { entero: true })), puntos), { x: 800, y: 680, entra: 'abajo' });
      let t; let i = 0; const js = ['cava', 'abuela', 'petardo', 'luces', 'cuerda', 'rifa', 'brindis', 'contar', 'cana', 'patata', 'trola', 'votos', 'topos', 'uvas'];
      const dib = { cava: '🍾', abuela: '👵', petardo: '🧨', luces: '🦀', cuerda: '🧅', rifa: '🎰', brindis: '🥂', contar: '🦆', cana: '🍺', patata: '🍫', trola: '🤥', votos: '🫵', topos: '🌟', uvas: '🍇' };
      const pasa = () => { t?.quita(); const k = js[i++ % js.length]; t = e.cosa(h('div', { style: 'display:flex;align-items:center;gap:34px;width:max-content' }, h('span', { class: 'vd-emoji', style: 'font-size:170px' }, dib[k]), h('b', { style: 'font:400 78px/1.05 var(--show);color:#b3122a;max-width:900px;text-align:left' }, JUEGOS_TXT[k].nombre)), { x: 800, y: 215, entra: 'golpe' }); e.luego(850, pasa); }; pasa();
      return [
        ['Después de cada ronda, un minijuego para todos.'],
        ['Cada uno se explica antes de empezar.'],
        ['El vídeo de abajo no tiene nada que ver, pero así seguís mirando.', null, { pausa: 400 }],
        ['Cuanto mejor quedéis, más uvas. Ya podéis dejar de mirar el tren.', null, { pausa: 500 }],
      ];
    },
    (e) => {
      const g = e.p.slice(0, 3);
      e.fondo('ciudad'); e.camara({ x: 800, y: 430, s: 1.04 }, 100);
      const A = g.map((p, i) => e.actor(p, { x: -200 - i * 260, y: 560, alto: 340 }).baila('corre'));
      const llega = (i, n) => () => { const x = [1180, 800, 420][i]; A[i].mueve({ x }, 800); e.luego(780, () => { A[i].baila(i ? 'respira' : 'bota'); A[i].dice('🔔'.repeat(n)); e.sound.coin(); }); };
      return [
        ['Al llegar a Barcelona: |tres campanas para el primero, |dos para el segundo |y una para los demás.', null, llega(0, 3), llega(1, 2), llega(2, 1), { pausa: 700 }],
        ['Desde ese momento solo queda una ronda, y vale doble.', () => { e.sound.gong(); e.texto('ÚLTIMA RONDA ×2', 'meme', { y: 175, entra: 'golpe', donde: e.encima }); }, { pausa: 600 }],
        ['Quien pierda dirá que era todo suerte. Y tendrá razón.', () => { e.encima.replaceChildren(); A[2].cara('mareo'); A[2].baila('tiembla'); A[2].dice('¡Era todo suerte!'); e.camara({ x: 480, y: 470, s: 1.35 }, 900); }, { pausa: 900 }],
      ];
    },
    creditos(['Transporte', 'Rodalies (llegará)'], ['Dirigido por', 'Marc, el de los juegos']),
  ],
};
