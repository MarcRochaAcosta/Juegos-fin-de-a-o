// Vídeo de Headbanz: el famoso en la frente.
import { btn, comparacion, creditos, h, pulsa, titulo } from './piezas.js';

const CEREBRO = [['«¿Soy una persona?»', 'Nivel: principiante'], ['«¿Salgo por la tele?»', 'Nivel: cuñado en Nochebuena'], ['«¿Me he peleado en Twitter?»', 'Nivel: detective'], ['«¿Le debo dinero a Hacienda?»', 'Nivel: mente galaxia']];

export default {
  cierre: (a) => `Tú. Sí, tú. Asiente si me oyes. (${a.n})`,
  escenas: [
    (e) => {
      const [a, b, c] = e.p;
      e.fondo('salon');
      const B = e.actor(b, { x: 330, y: 570, alto: 330, cara: 'risa' }).baila('bota'); const C = e.actor(c, { x: 1290, y: 570, alto: 330, cara: 'risa' }).baila('bota');
      C.dentro.style.setProperty('--d', '-200ms');
      const A = e.actor(a, { x: 800, y: 540, alto: 430, cara: 'susto', z: 3 }).baila('panico');
      A.frente('SHREK');
      return [
        [null, () => { A.dice('¿¡QUIÉN SOY!?', 'grita'); e.sound.firma('gallo'); }, { min: 2300 }],
        [`Sí. Eso de ahí es uno de vosotros. (${a.n})`, () => { e.sound.banda(false); e.sound.disco(); e.congela(); B.dice(null); e.camara({ x: 800, y: 470, s: 1.32 }, 500); }],
        ['Os preguntaréis cómo ha acabado con un móvil en la frente y gritando.', () => e.camara({ x: 800, y: 430, s: 1.55 }, 6000)],
      ];
    },
    (e) => {
      titulo(e, 'headbanz', 'Headbanz', 'También conocido como «¿pero quién soy?»');
      return [['Pues porque está jugando a Headbanz. A cada uno le toca un famoso…'], ['y todos sabéis cuál es. Todos… menos tú. Como en el grupo de WhatsApp.']];
    },
    (e) => {
      const [a] = e.p;
      const f = e.fondo('rayos'); f.style.cssText = '--r1:#1f7a5c;--r2:#175f48';
      e.texto('Paso 1', 'show', { x: 800, y: 115, entra: 'arriba', donde: e.encima });
      const boton = btn('¡A la frente!');
      const M = e.movil({ ancho: 330, x: 480, y: 460, entra: 'abajo' }, h('h4', {}, 'Tu tarjeta está lista'), h('span', {}, 'Sin mirar, ¿eh?'), boton);
      const A = e.actor(a, { x: 1130, y: 540, alto: 430, entra: 'der' }).baila('respira');
      let D;
      const cuenta = (n) => () => { M.pantalla(h('span', { class: 'cuenta' }, String(n))); M.bote(); e.sound.count(false); };
      return [
        ['Paso uno. En el móvil, pulsad |«¡A la frente!».', () => { D = e.dedo({ x: 620, y: 860, entra: 'suave' }); D.mueve({ x: 480, y: 640 }, 900); }, () => { D.toca(); pulsa(boton, e); }],
        ['Tenéis |tres… |dos… |un segundo |para ponéroslo en la frente, tumbado.', () => D.sale('suave'), cuenta(3), cuenta(2), cuenta(1), () => {
          e.sound.whoosh(); M.pantalla(h('span', {}, '')); M.mueve({ x: 1130, y: 420, r: 90, s: 0.42 }, 520);
          e.luego(500, () => { M.quita(); A.frente('SHREK'); A.bote(); A.dice('¿Así?'); e.sound.pop(); });
        }],
        ['Y con la pantalla hacia los demás. Hacia los demás. No es tan difícil.', () => { A.dice(null); e.camara({ x: 1080, y: 450, s: 1.3 }, 900); }],
      ];
    },
    (e) => {
      const c = e.fondo('papel') && comparacion(e, e.p[1], 'Mirar tú tu propia tarjeta', 'Que la vean todos menos tú');
      return [
        ['Mirar tu propia tarjeta: |no. Eso es hacer trampas.', null, () => c.no()],
        ['Que la vean todos menos tú: |sí. Eso es confiar en tus amigos. Mala idea, pero sí.', null, () => c.si()],
      ];
    },
    (e) => {
      e.fondo('espacio');
      const A = e.actor(e.p[2], { x: 330, y: 480, alto: 440, entra: 'izq' }).baila('flota'); A.frente('¿?');
      e.texto('Solo vale «sí» o «no»', 'lema', { x: 1080, y: 120, entra: 'pop' });
      const nivel = (i) => () => { const [t, n] = CEREBRO[i]; e.sound.step(i * 2); e.cosa(h('div', { class: 'vd-cerebro', style: `--n:${i}` }, h('span', {}, ['🙂', '🧠', '🧠', '🌌'][i]), h('div', {}, h('b', {}, t), h('small', {}, n))), { x: 1070, y: 235 + i * 136, entra: 'der' }); if (i === 3) { e.sound.gong(); e.sacude(); } };
      return [
        ['Ahora, por turnos, hacéis preguntas de sí o no.'],
        ['|«¿Soy una persona?» |«¿Salgo por la tele?» |«¿Me he peleado en Twitter?»', null, nivel(0), nivel(1), nivel(2), { voz: 'persona' }],
        ['«¿Le debo dinero a Hacienda?»', nivel(3), { voz: 'epico', pausa: 900 }],
      ];
    },
    (e) => {
      const [a, b, c] = e.p;
      e.fondo('salon'); e.sound.banda(false);
      const A = e.actor(a, { x: 800, y: 540, alto: 430, z: 3 }).baila('respira'); A.frente('SHREK');
      const B = e.actor(b, { x: 290, y: 560, alto: 370 }).baila('respira'); const C = e.actor(c, { x: 1310, y: 560, alto: 370 }).baila('respira');
      const nada = () => { A.dice(null); B.dice(null); C.dice(null); };
      return [
        ['¿Soy guapo?', () => A.dice('¿Soy guapo?'), { voz: 'persona', pausa: 100 }],
        ['Hombre… en según qué pantano…', () => { nada(); B.dice('Hombre…'); B.cara('pillo'); }, { voz: 'cunado' }],
        [`Sí o no. ¡Sí o no! (${b.n})`, () => { B.dice('Vale, vale.'); B.cara('susto'); }],
        ['¿Soy verde?', () => { nada(); A.dice('¿Soy verde?'); B.cara(); }, { voz: 'persona', pausa: 100 }],
        ['¡SÍ!', () => { nada(); B.dice('¡SÍ!', 'grita'); C.dice('¡SÍ!', 'grita'); e.sound.bien(); }, { voz: 'abuela', min: 1000 }],
        [`¿Soy… ese? (${c.n})`, () => { nada(); A.dice(`¿Soy… ${c.n}?`); C.cara('mareo'); }, { voz: 'persona', pausa: 0 }],
        [null, () => { e.sound.grillos(); e.camara({ x: 1310, y: 480, s: 1.7 }, 1500); C.dice('…'); }, { min: 2300 }],
      ];
    },
    (e) => {
      const f = e.fondo('rayos'); f.style.cssText = '--r1:#8a3fd6;--r2:#6a2fb0';
      const si = btn('¡Lo he adivinado!'); const D = e.dedo({ x: 900, y: 880 });
      const M = e.movil({ ancho: 780, tumbado: true, x: 800, y: 400, entra: 'pop' }, h('b', { style: 'font:400 120px/1 var(--show)' }, 'SHREK'), h('small', { style: 'font-size:28px' }, 'Cuando lo adivines, toca en el centro'));
      M.p.classList.add('oro');
      return [
        ['¿Ya lo tienes? |Toca en el centro de la pantalla…', () => D.mueve({ x: 800, y: 510 }, 700), () => { D.toca(); e.luego(300, () => { M.p.classList.remove('oro'); M.pantalla(h('h4', { style: 'font-size:58px' }, '¿Lo has adivinado?'), h('span', { style: 'font-size:38px' }, si)); }); }],
        ['y pulsa |«¡Lo he adivinado!».', () => D.mueve({ x: 800, y: 560 }, 500), () => { D.toca(); pulsa(si, e); e.luego(350, () => { D.quita(); e.cumplida('¡MISIÓN CUMPLIDA!', 'Respeto +'); e.party(0.5); }); }, { pausa: 1500 }],
      ];
    },
    (e) => {
      const g = e.p.slice(0, 3);
      e.fondo('teatro');
      const sitio = [[800, 250, '3'], [540, 180, '2'], [1060, 120, '1']];
      const sube = (i) => () => { const [x, alto, n] = sitio[i]; e.sound.step(8 - i * 3); e.cosa(h('div', { class: 'vd-podio' }, h('div', { style: `height:${alto}px` }, n)), { x, y: 740 - alto / 2, entra: 'abajo' }); e.actor(g[i], { x, y: 740 - alto - 140, alto: 280, cara: ['chulo', 'feliz', 'mareo'][i], entra: 'arriba', tarda: 150 }).baila(i ? 'respira' : 'bota'); };
      return [
        ['Quien acierte primero se lleva |tres puntos. El segundo, |dos. Y el resto, |uno, por haber venido.', null, sube(0), sube(1), sube(2)],
        ['¿Y si te rindes? Cero puntos, y te lo recordaremos todo el año.', () => { e.sound.firma('triste'); const R = e.actor(e.p[3], { x: 1390, y: 610, alto: 260, cara: 'susto', entra: 'der' }).baila('respira'); R.dice('0'); }],
      ];
    },
    (e) => {
      const [, , , d] = e.p;
      e.fondo('salon');
      const A = e.actor(d, { x: 700, y: 545, alto: 430, cara: 'pillo' }).baila('respira'); A.frente('¿?');
      const espejo = e.emoji('🪞', 260, { x: 1130, y: 420, entra: 'der' });
      return [
        [`¿Y si alguien mira de reojo en el espejo, eh? (${d.n})`, () => { A.mueve({ x: 800, r: 13 }, 1600); espejo.baila('late'); }],
        ['Friega los platos hasta Reyes.', () => e.pillado(), { voz: 'epico', pausa: 1000 }],
      ];
    },
    creditos(['Guion', 'Un cuñado'], ['Efectos especiales', 'Dos cavas'], ['Dirigido por', 'Marc, el de los juegos']),
  ],
};
