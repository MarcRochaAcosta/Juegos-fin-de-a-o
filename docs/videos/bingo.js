// Vídeo del Bingo cañí.
import { bola, btn, creditos, h, pulsa, retrato, titulo } from './piezas.js';

const DIBUJOS = ['🧱', '🦙', '🍍', '🧅', '💀', '🗿', '🐐', '🎲', '🐧', '🌹', '📈', '🚽', '🥚', '🦖', '🤡'];
function carton(opciones, e) {
  const casillas = DIBUJOS.map((d) => h('div', { class: 'vd-casilla' }, d));
  const c = e.cosa(h('div', { class: 'vd-carton' }, casillas), opciones);
  c.casillas = casillas;
  c.sella = (i, quien) => { casillas[i].append(retrato({ ...quien, aspecto: { ...quien.aspecto, gorro: 'nada' } })); e.sound.pop(); };
  return c;
}

export default {
  cierre: (a) => `Repite conmigo: el móvil no avisa. (${a.n})`,
  escenas: [
    (e) => {
      e.fondo('negro'); e.sound.banda(false);
      const l = (t, y, o) => e.texto(t, 'nadie', { x: 800, y, entra: 'suave', ...o });
      return [
        ['Nadie:', () => l('Nadie:', 230), { pausa: 350 }],
        ['Absolutamente nadie:', () => l('Absolutamente nadie:', 330), { pausa: 350 }],
        ['La abuela, un domingo a las cinco de la tarde:', () => l('La abuela, un domingo a las 17:00:', 430), { pausa: 200 }],
        ['¡BINGOOO!', () => {
          e.destello(); e.sound.golpazo(); e.sound.firma('bocina'); e.sacude(); e.party(0.7);
          const f = e.fondo('rayos'); f.style.cssText = '--r1:#ff6fe0;--r2:#c43fae'; f.parentElement.append(f);
          const A = e.actor(e.extras.abuela, { x: 800, y: 500, alto: 560, entra: 'golpe', z: 5 }).baila('bota'); A.dice('¡BINGOOO!', 'grita');
        }, { voz: 'abuela', min: 1900 }],
      ];
    },
    (e) => {
      titulo(e, 'bingo', 'Bingo cañí', 'Doscientas cincuenta bolas y ninguna es normal');
      return [['Bienvenidos al Bingo cañí. Como el de toda la vida, pero con peor gusto.']];
    },
    (e) => {
      const f = e.fondo('rayos'); f.style.cssText = '--r1:#2f7fe0;--r2:#2467bb';
      const ns = ['7', '22', '69', '90'].map((n, i) => { const b = e.cosa(bola(n), { x: 350 + i * 300, y: 330, entra: 'arriba', tarda: i * 110 }); b.el.style.cssText += ';font-family:var(--show);color:#26060c'; return b; });
      const N = [['🧱', 'Emosido engañado'], ['🐐', 'Leo Messi'], ['🧅', 'Shrek'], ['🎲', 'Six seven']];
      return [
        ['Aquí no hay números. |Los números, para la declaración de la renta.', null, () => { e.sound.mal(); ns.forEach((b, i) => b.mueve({ y: 1250, r: 200 * (i % 2 ? 1 : -1) }, 900, { tarda: i * 60, suave: 'cubic-bezier(0.5, 0, 0.9, 0.6)' })); }],
        ['Aquí salen |memes, |famosos |y cosas que no deberías |explicarle a tu madre.', null, ...N.map(([d, t], i) => () => { e.sound.step(i * 2); e.cosa(bola(d, ['#ef7f2a', '#2fa8e0', '#5f8a2e', '#8a3fd6'][i]), { x: 320 + i * 320, y: 330, entra: 'golpe' }).baila('late'); const t2 = e.texto(t, 'gordo', { x: 320 + i * 320, y: 480, entra: 'suave', tarda: 120 }); t2.el.style.cssText = 'font-size:36px;width:290px'; })],
      ];
    },
    (e) => {
      const [a, b] = e.p;
      e.fondo('teatro');
      const B = e.img('bingo', 620, { x: 420, y: 430, entra: 'izq' });
      const C = carton({ x: 1140, y: 415, s: 0.96, entra: 'der' }, e);
      const D = e.dedo({ x: 1500, y: 860 });
      let salida;
      const saca = (d, q) => () => { salida?.quita(); e.sound.ding(); salida = e.cosa(bola(d, q), { x: 420, y: 330, s: 0.5 }); salida.mueve({ x: 740, y: 300, s: 1.25 }, 600); };
      return [
        ['El bombo gira aquí, en la tele.', () => { B.baila('tiembla'); e.sound.firma('tambor'); }],
        ['En el móvil tenéis un cartón de quince casillas. En horizontal: girad el móvil.', () => { B.baila(); C.baila('late'); }],
        ['Sale una |bola. ¿La tienes? |La tocas.', () => C.baila(), saca('🗿', '#1f9d6b'), () => { D.mueve({ x: 911, y: 509 }, 480); e.luego(520, () => { D.toca(); C.sella(5, a); }); }, { pausa: 700 }],
        ['Y la tocas tú, que el móvil no avisa. Ya somos mayores.', null, { pausa: 200 }],
        [`¿Y si tocas una que no ha salido? |No. No ha salido. No insistas. (${b.n})`, () => { D.mueve({ x: 1265, y: 402 }, 700); }, () => { const c = C.casillas[3]; for (const t of [0, 750, 1500]) e.luego(t, () => { D.toca(); c.classList.remove('no'); void c.offsetWidth; c.classList.add('no'); e.sound.mal(); }); }, { min: 2600 }],
      ];
    },
    (e) => {
      const [a] = e.p;
      const f = e.fondo('rayos'); f.style.cssText = '--r1:#1f9a55;--r2:#187a43';
      const C = carton({ x: 440, y: 400, s: 1.02, entra: 'izq' }, e);
      const l = btn('¡Línea!', 'oro'); const b = btn('¡Bingo!');
      e.movil({ ancho: 290, x: 960, y: 400, entra: 'abajo' }, l, b);
      const A = e.actor(a, { x: 1330, y: 500, alto: 400, entra: 'der' }).baila('respira');
      const D = e.dedo({ x: 1100, y: 880 });
      return [
        // Las reglas cambiaron después de grabar: se aprovecha lo que sigue valiendo y el resto va solo escrito.
        ['Cinco seguidas', () => [5, 6, 7, 8, 9].forEach((i, k) => e.luego(k * 130, () => C.sella(i, a))), { pausa: 0 }],
        ['de lado a lado: |¡línea!', () => [5, 6, 7, 8, 9].forEach((i) => C.casillas[i].classList.add('linea')), () => { D.mueve({ x: 960, y: 430 }, 350); e.luego(360, () => { D.toca(); pulsa(l, e); A.dice('¡LÍNEA!', 'grita'); }); }, { pausa: 150 }],
        ['Tres puntos.', () => e.sound.fanfare(), { pausa: 600 }],
        ['Y el cartón entero… |¡bingo!', () => { A.dice(null); [0, 1, 2, 3, 4, 10, 11, 12, 13, 14].forEach((i, k) => e.luego(k * 110, () => C.sella(i, a))); }, () => { D.mueve({ x: 960, y: 535 }, 300); e.luego(310, () => { D.toca(); pulsa(b, e); }); }, { pausa: 100 }],
        ['Ocho puntos', () => { e.party(0.8); e.sound.fanfare(); A.cara('chulo'); A.baila('bota'); A.dice('¡BINGO!', 'grita'); C.baila('late'); }, { pausa: 0 }],
        ['y derecho a estar insoportable toda la noche.', null, { pausa: 600 }],
      ];
    },
    (e) => {
      const [, , c, d] = e.p; const pub = [e.p[0], e.p[1], d];
      e.fondo('salon');
      const A = e.actor(c, { x: 800, y: 560, alto: 420, z: 3 }).baila('bota');
      const G = pub.map((p, i) => e.actor(p, { x: [230, 480, 1330][i], y: 585, alto: 320 }).baila('respira'));
      return [
        ['¡BINGO!', () => { A.dice('¡¡BINGO!!', 'grita'); e.sound.firma('bocina'); A.cara('risa'); }, { voz: 'persona', min: 1100 }],
        [null, () => { e.sound.banda(false); e.sound.disco(); e.congela(); e.camara({ x: 800, y: 470, s: 1.3 }, 400); e.texto('Tenía 3 de 15', 'meme', { y: 640, entra: 'golpe', tarda: 350, donde: e.encima }); e.sound.grillos(); }, { min: 2300 }],
        ['Si cantas en falso: abucheo general, y seis segundos castigado sin cantar.', () => { e.congela(false); e.camara({}, 400); e.encima.replaceChildren(); e.sound.boo(); e.texto('CASTIGO: ¡A BEBER!', 'meme', { x: 800, y: 130, entra: 'golpe', tarda: 1500, donde: e.encima }); A.dice(null); A.cara('susto'); A.baila('tiembla'); G.forEach((g, i) => { g.dice(['¡BUUU!', '¡FUERA!', '¡TONGO!'][i]); g.baila('menea'); }); e.emoji('🍅', 110, { x: 230, y: 420 }).mueve({ x: 790, y: 470, r: 500 }, 620); e.emoji('🩴', 110, { x: 1330, y: 420 }).mueve({ x: 830, y: 520, r: -600 }, 720, { tarda: 500 }); }, { min: 2600 }],
      ];
    },
    (e) => {
      const [a, b, c] = e.p;
      const f = e.fondo('rayos'); f.style.cssText = '--r1:#1330b8;--r2:#0f2690'; e.sound.aviso();
      e.cosa(h('div', { class: 'vd-ventana' }, h('header', {}, 'cartones.exe'), h('div', {}, h('span', { style: 'font-size:96px' }, '⚠️'), 'Ha salido una bola especial. ¿Desea guardar los cambios en su dignidad?'), h('footer', {}, h('span', {}, 'No'), h('span', {}, 'Tampoco'))), { y: 330, entra: 'pop' });
      const quita = () => { for (const x of f.parentElement.querySelectorAll('.vd-cosa')) x.remove(); };
      return [
        ['Y cuidado,', null, { pausa: 0 }],
        ['que hay bolas especiales. De las que fastidian…', null, { pausa: 500 }],
        ['Terremoto: se mezclan todas las casillas.', () => { quita(); e.sound.boom(); e.sacude(); const C = carton({ x: 800, y: 400, s: 0.98 }, e).baila('tiembla'); for (let k = 0; k < 6; k++) e.luego(k * 260, () => C.el.append(...[...C.el.children].sort(() => Math.random() - 0.5))); e.texto('🌪️ ¡Terremoto!', 'show', { x: 800, y: 110, entra: 'golpe' }); }, { min: 1900 }],
        ['Cambiazo: tu cartón pasa a otro, y el suyo a ti. Como los turrones.', () => { quita(); e.sound.whoosh(); e.texto('🔄 ¡Cambiazo!', 'show', { x: 800, y: 110, entra: 'golpe' }); const A = e.actor(a, { x: 260, y: 520, alto: 380 }); const B = e.actor(b, { x: 1340, y: 520, alto: 380 }); const C1 = carton({ x: 580, y: 460, s: 0.55 }, e); const C2 = carton({ x: 1020, y: 460, s: 0.55 }, e); for (let k = 0; k < 6; k++) C1.sella(k, a); e.luego(700, () => { C1.mueve({ x: 1020, y: 380 }, 900); C2.mueve({ x: 580, y: 540 }, 900); }); e.luego(1700, () => { A.cara('susto'); A.dice('¡Eh!'); B.cara('chulo'); B.dice('Gracias, guapi'); }); }, { min: 3000 }],
        ['La fregona te borra marcas, y el hielo congela a quien va ganando. Por listo.', () => { quita(); e.sound.mal(); e.texto('🧹 🥶 🕴️', 'show', { x: 800, y: 110, entra: 'golpe' }); const C = carton({ x: 560, y: 430, s: 0.9 }, e); [1, 4, 6, 9].forEach((i) => C.sella(i, a)); e.luego(1100, () => { e.sound.whoosh(); C.casillas.forEach((x) => { while (x.childElementCount) x.lastElementChild.remove(); }); C.baila('tiembla'); }); e.actor(b, { x: 1230, y: 530, alto: 400, cara: 'susto' }).baila('tiembla'); }, { pausa: 500 }],
        ['Y las que ayudan: comodines, regalos y un empujón a quien va el último.', () => { quita(); e.sound.bien(); e.party(0.6); e.texto('🃏 🎁 🏮', 'show', { x: 800, y: 110, entra: 'golpe' }); const C = carton({ x: 560, y: 430, s: 0.9 }, e); [0, 5, 10].forEach((i, k) => e.luego(500 + k * 450, () => C.sella(i, b))); e.actor(b, { x: 1230, y: 530, alto: 400, cara: 'risa' }).baila('bota'); }, { pausa: 500 }],
        ['Y reto: lo que diga la bola, se hace. Sin llorar.', () => { quita(); e.texto('🤪 ¡Reto!', 'show', { x: 800, y: 110, entra: 'golpe' }); const A = e.actor(c, { x: 800, y: 530, alto: 420, cara: 'mareo' }).baila('menea'); A.dice('🎶 Pa-pa-paaa… 🎶'); e.sound.firma('trompeta'); }, { min: 2000, pausa: 500 }],
      ];
    },
    creditos(['Ningún turrón', 'ha sufrido daños'], ['Dirigido por', 'Marc, el de los juegos']),
  ],
};
