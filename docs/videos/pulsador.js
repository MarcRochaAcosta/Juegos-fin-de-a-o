// Vídeo del Pulsador: el más rápido responde.
import { creditos, h, titulo } from './piezas.js';

export default {
  cierre: (a) => `Suelta ya el móvil, que aún no hemos empezado. (${a.n})`,
  escenas: [
    (e) => {
      titulo(e, 'pulsador', 'Pulsador', 'Reflejos de gato, cultura de TikTok', { r1: '#e4182f', r2: '#b3122a' });
      return [['El Pulsador. El único juego en el que saber la respuesta es opcional.']];
    },
    (e) => {
      e.fondo('teatro');
      const M = e.actor(e.extras.marc, { x: 420, y: 520, alto: 460, entra: 'izq' }).baila('respira');
      e.emoji('🎤', 120, { x: 560, y: 560, r: -20, entra: 'pop', tarda: 400 });
      const cosas = ['¿Capital de Australia?', '¿Quién rompió la lámpara en 2019?', '¿Qué cenamos ayer?'];
      const saca = (i) => () => { M.bote(); e.sound.step(i * 2); const t = e.texto(cosas[i], 'lema', { x: 1090, y: 215 + i * 140, entra: 'der' }); t.el.style.rotate = `${[-2, 1.5, -1][i]}deg`; };
      return [
        ['Marc hace una pregunta en voz alta. De |cultura general, |de vuestros secretos |o de lo que le dé la gana, que para eso es su casa.', null, saca(0), saca(1), saca(2), { pausa: 500 }],
      ];
    },
    (e) => {
      const [a] = e.p;
      e.fondo('salon');
      const boton = h('img', { src: 'img/boton-apagado.webp', alt: '', style: 'width:430px' });
      const B = e.cosa(boton, { x: 980, y: 540, entra: 'abajo' });
      const A = e.actor(a, { x: 480, y: 550, alto: 410, cara: 'pillo', entra: 'izq' }).baila('respira');
      const D = e.dedo({ x: 980, y: 760, entra: 'suave' }); D.mueve({ y: 590 }, 300);
      const golpes = (n, cada) => { for (let i = 0; i < n; i++) e.luego(i * cada, () => { D.toca(); B.bote(); e.sound.mal(); }); };
      return [
        ['El botón empieza apagado. Pulsar ahora no sirve de nada.', () => e.luego(700, () => golpes(2, 600))],
        [`Oye. (${a.n})`, () => { golpes(4, 260); }, { pausa: 500 }],
        [`Oye. Que está apagado. (${a.n})`, () => { golpes(7, 170); A.cara('mareo'); A.baila('tiembla'); }, { pausa: 600 }],
        ['Ahora |sí.', () => { D.mueve({ y: 760 }, 300); A.baila('respira'); A.cara('susto'); e.sound.banda(false); }, () => { boton.src = 'img/boton-arriba.webp'; B.baila('late'); e.destello(); e.sound.gong(); e.camara({ x: 980, y: 520, s: 1.35 }, 700); }, { pausa: 900 }],
      ];
    },
    (e) => {
      const [a, b] = e.p; const v = e.extras.abuela;
      const f = e.fondo('rayos'); f.style.cssText = '--r1:#ff9440;--r2:#e67a26';
      const fila = [[a, 260], [b, 800], [v, 1340]].map(([p, x]) => e.actor(p, { x, y: 545, alto: 380, entra: 'abajo' }).baila('tiembla'));
      const luces = [260, 800, 1340].map((x) => e.img('boton-arriba', 210, { x, y: 690, z: 4 }));
      const llega = (i, t, cara) => () => { fila[i].baila(i ? 'respira' : 'bota'); fila[i].cara(cara); luces[i].el.src = 'img/boton-abajo.webp'; luces[i].bote(); e.sound.buzz(); const r = e.texto(t, 'meme', { x: [260, 800, 1340][i], y: 245, entra: 'golpe' }); r.el.style.fontSize = '78px'; };
      return [
        ['Cuando se enciende, el primero que pulsa se queda el turno. |Así de fácil.', null, llega(0, '0,00 s', 'chulo'), { pausa: 400 }],
        ['Los demás quedan en la cola, por orden.', llega(1, '+0,08 s', 'susto'), { pausa: 500 }],
        ['Ay, espera, hijo, que no llevo las gafas.', () => { fila[2].baila('respira'); }, { voz: 'abuela' }],
        [null, llega(2, '+47,31 s'), { min: 1300 }],
      ];
    },
    (e) => {
      const [, , c, d] = e.p;
      let w; // quien falla
      e.fondo('teatro');
      const M = e.actor(e.extras.marc, { x: 330, y: 530, alto: 420 }).baila('respira');
      const C = e.actor(c, { x: 1200, y: 530, alto: 430 }).baila('respira');
      return [
        ['Si aciertas, un punto.', () => { M.dice('¿Quién canta «Saoko»?'); e.luego(1200, () => { M.dice(null); C.dice('¡La Rosalía!'); C.cara('chulo'); C.baila('bota'); }); }, { min: 2500 }],
        [null, () => { C.dice(null); e.cumplida('+1 PUNTO', 'Y un respeto que durará cinco minutos'); e.party(0.5); }, { min: 2300 }],
        ['Si fallas, el turno pasa al siguiente…', () => { e.encima.replaceChildren(); C.quita(); const D = e.actor(d, { x: 1200, y: 530, alto: 430, cara: 'susto', entra: 'der' }).baila('tiembla'); w = D; M.dice('¿Cuánto son dos más dos?'); }, { min: 2300, pausa: 100 }],
        ['Eh… ¿París?', () => { M.dice(null); w.dice('Eh… ¿París?'); e.sound.banda(false); }, { voz: 'persona', pausa: 100 }],
        [null, () => { e.sound.grillos(); e.camara({ x: 1200, y: 480, s: 1.75 }, 2400); e.congela(); }, { min: 2500 }],
        ['y se te mira así. En silencio. Como hizo tu padre.', () => { e.congela(false); e.camara({ x: 330, y: 480, s: 1.9 }, 500); }, { pausa: 700 }],
      ];
    },
    (e) => {
      const [, b] = e.p;
      e.fondo('espacio'); e.sound.banda(true);
      const B = e.actor(b, { x: 330, y: 480, alto: 430, cara: 'chulo', entra: 'izq' }).baila('flota');
      const n = (i, t, m) => () => { e.sound.step(i * 2); e.cosa(h('div', { class: 'vd-cerebro', style: `--n:${i * 1.5}` }, h('span', {}, ['🙂', '🧠', '🌌'][i]), h('div', {}, h('b', {}, t), h('small', {}, m))), { x: 1050, y: 210 + i * 170, entra: 'der' }); if (i === 2) { B.cara('mareo'); e.sound.gong(); e.sacude(); } };
      return [
        ['Tres estrategias. |Pulsar cuando sabes la respuesta. |Pulsar cuando crees que la sabes.', null, n(0, 'Saber la respuesta', 'y luego pulsar'), n(1, 'Creer que la sabes', 'y pulsar')],
        ['Pulsar, y ya si eso pensar.', n(2, 'Pulsar', 'y ya, si eso, pensar'), { voz: 'epico', pausa: 1200 }],
      ];
    },
    creditos(['Pregunta final', '¿París?'], ['Dirigido por', 'Marc, el de los juegos']),
  ],
};
