// El mando: elegir ficha, lanzar el dado y jugar a los minijuegos desde el móvil.
import { h, painter } from '../dom.js';
import { party } from '../fiesta.js';
import { DADOS_TXT, JUEGOS_TXT, ZONAS, juntar, uvasTxt } from './tablero-datos.js';

const uva = () => h('i', { class: 'tb-uva', 'aria-label': 'uvas' });
const vibra = (ms) => navigator.vibrate?.(ms);
const GIROS = [[0, 0], [0, 180], [0, -90], [0, 90], [-90, 0], [90, 0]]; // qué giro enseña cada cara

function cubo(tipo, caras, n = null) {
  const lados = caras.length === 6 ? caras : Array.from({ length: 6 }, (_, i) => caras[i % caras.length]);
  const i = n === null ? 0 : Math.max(0, lados.indexOf(n));
  const el = h('span', { class: `tm-cubo ${tipo}${n === null ? '' : ' cae'}`, style: `--rx:${GIROS[i][0]}deg;--ry:${GIROS[i][1]}deg` }, h('span', {}, lados.map((c) => h('b', {}, String(c)))));
  return el;
}

// Botón que responde al tocar, no al soltar. `alSoltar` hace que haya que mantenerlo.
function tecla(props, alTocar, alSoltar, ...hijos) {
  const b = h('button', { ...props, draggable: 'false' }, ...hijos);
  let puesto = false;
  const suelta = () => { if (!puesto) return; puesto = false; b.classList.remove('puesto'); alSoltar?.(); };
  b.addEventListener('pointerdown', (e) => {
    if (b.disabled || (alSoltar && puesto)) return;
    e.preventDefault();
    try { b.setPointerCapture(e.pointerId); } catch { /* dedo ya levantado */ }
    puesto = true; b.classList.add('puesto'); alTocar(e);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, suelta);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { puesto = true; alTocar(e); } });
  b.addEventListener('keyup', suelta);
  return b;
}

/* ---------- Un mando por minijuego: (manda, serverNow) → { el, pinta(juego, mini) , fuera? } ---------- */
function aporrear(texto, clase) {
  return ({ manda }) => {
    let n = 0; // toques sin mandar
    const num = h('b', { class: 'tm-num' });
    const b = tecla({ class: `tm-grande ${clase}` }, () => { n += 1; b.classList.remove('late'); void b.offsetWidth; b.classList.add('late'); vibra(12); }, null, num, h('span', {}, texto));
    const reloj = setInterval(() => { if (n) { manda({ n: Math.min(n, 12) }); n = 0; } }, 180);
    return { el: b, num, b, fuera: () => clearInterval(reloj) };
  };
}
const MANDOS = {
  uvas({ manda, serverNow }) {
    const aro = h('i', { class: 'aro' });
    const nota = h('p', { class: 'tm-nota' });
    const dadas = new Set();
    let j = null;
    const b = tecla({ class: 'tm-grande uvas', 'aria-label': 'Comer uva' }, () => {
      if (!j) return;
      const now = serverNow();
      let k = -1;
      j.golpes.forEach((g, i) => { if (!dadas.has(i) && Math.abs(now - g) < 520 && (k < 0 || Math.abs(now - g) < Math.abs(now - j.golpes[k]))) k = i; });
      if (k < 0) return;
      dadas.add(k); vibra(18);
      const dif = Math.round(now - j.golpes[k]); const d = Math.abs(dif);
      nota.textContent = d < 80 ? '¡Clavada!' : d < 160 ? '¡Bien!' : d < 270 ? 'Vale' : dif < 0 ? 'Muy pronto' : 'Muy tarde';
      nota.className = `tm-nota ${d < 270 ? 'bien' : 'mal'}`;
      manda({ k, dif });
    }, null, aro, h('span', { class: 'uvaza' }));
    let vivo = true;
    (function gira() {
      if (!vivo) return;
      requestAnimationFrame(gira);
      const now = serverNow();
      const sig = j?.golpes.find((g, i) => g > now - 60 && !dadas.has(i));
      const falta = sig ? sig - now : 9999;
      aro.style.opacity = falta < 1000 ? String(Math.min(1, 1.15 - falta / 1000)) : '0';
      aro.style.transform = `scale(${1 + Math.max(0, falta) / 1000 * 1.25})`;
    })();
    return { el: h('div', { class: 'tm-pila' }, b, nota), pinta: (x) => { j = x; }, fuera: () => { vivo = false; } };
  },
  cava(o) {
    const m = aporrear('¡Agita!', 'cava')(o);
    return { ...m, pinta(j) { m.num.textContent = j.puesto ? `${j.puesto}.º` : `${Math.round((j.va / j.meta) * 100)} %`; m.b.disabled = Boolean(j.puesto); m.b.lastChild.textContent = j.puesto ? '¡Descorchada!' : '¡Agita!'; m.b.style.setProperty('--p', j.va / j.meta); } };
  },
  cuerda(o) {
    const m = aporrear('¡Tira!', 'cuerda')(o);
    return { ...m, pinta(j) { const mio = j.equipo ? 1 : -1; m.b.classList.toggle('azul', j.equipo === 1); m.num.textContent = j.equipo ? 'Sin cebolla' : 'Con cebolla'; m.b.disabled = j.fin; m.b.lastChild.textContent = j.fin ? (j.nudo * mio > 0 ? '¡Ganáis!' : 'Os han arrastrado') : j.nudo * mio > 20 ? '¡Vais ganando!' : j.nudo * mio < -20 ? '¡Más fuerte!' : '¡Tira!'; } };
  },
  contar({ manda }) {
    let n = 15;
    const num = h('b', { class: 'tm-cuantas digits' }, '15');
    const mas = (d) => h('button', { onclick: () => { n = Math.max(0, Math.min(60, n + d)); num.textContent = n; } }, d > 0 ? `+${d}` : `−${-d}`);
    const caja = h('div', { class: 'tm-pila' });
    const pide = [h('h3', {}, '¿Cuántos racimos había?'), num, h('div', { class: 'tm-cuatro' }, mas(-5), mas(-1), mas(1), mas(5)), h('button', { class: 'primary alto', onclick: () => manda({ n }) }, 'Eso es')];
    let paso = '';
    return { el: caja, pinta(j) { const p = j.dicho !== null ? `d${j.dicho}` : String(j.abierto); if (p === paso) return; paso = p;
      caja.replaceChildren(...(j.dicho !== null ? [h('h3', {}, 'Has dicho'), h('b', { class: 'tm-cuantas' }, String(j.dicho))] : j.abierto ? pide : [h('span', { class: 'tm-ojos' }, '👀'), h('h3', {}, 'Mira la tele y cuenta los racimos')])); } };
  },
  petardo({ manda }) {
    const t = h('span');
    const b = tecla({ class: 'tm-grande petardo' }, () => { vibra(15); manda({ coge: true }); }, () => manda({ coge: false }), h('b', { class: 'tm-num' }, '🧨'), t);
    return { el: b, pinta(j, mini, now) {
      const fin = j.soltado !== null;
      b.disabled = fin || j.pum; b.classList.toggle('boom', j.pum && !fin);
      t.textContent = fin ? `Has aguantado ${(j.soltado / 1000).toFixed(1).replace('.', ',')} s` : j.pum ? '¡Te ha explotado!' : j.cogido ? 'Aguanta… y suelta' : now < mini.t0 + 2500 ? 'Pon el dedo ya' : 'No lo has cogido a tiempo';
      if (j.pum && !fin) vibra(400);
    } };
  },
  luces({ manda }) {
    const t = h('p', { class: 'tm-orden' });
    const pads = [['rojo', '🦀'], ['amarillo', '🦆'], ['verde', '🐸'], ['azul', '🐧']].map(([c, e], i) => tecla({ class: `tm-luz ${c}`, 'aria-label': c }, () => { vibra(14); manda({ luz: i }); }, null, h('span', {}, e)));
    return { el: h('div', { class: 'tm-pila' }, t, h('div', { class: 'tm-luces' }, pads)), pinta(j) {
      const puede = j.fase === 'repite' && !j.fuera && j.va < j.largo;
      for (const p of pads) p.disabled = !puede;
      t.textContent = j.fuera ? 'Te has equivocado. A mirar.' : j.fase === 'repite' ? (puede ? `Te toca: ${j.va} de ${j.largo}` : '¡Perfecto!') : 'Mira la tele…';
    } };
  },
  abuela({ manda }) {
    const t = h('span'); const num = h('b', { class: 'tm-num' });
    const b = tecla({ class: 'tm-grande abuela' }, () => manda({ corre: true }), () => manda({ corre: false }), num, t);
    let veces = 0;
    return { el: b, pinta(j) {
      b.dataset.mira = j.mira; b.disabled = Boolean(j.puesto);
      num.textContent = j.puesto ? `${j.puesto}.º` : { no: '🏃', avisa: '👀', si: '✋' }[j.mira];
      if (j.pillado > veces) vibra([120, 60, 120]);
      veces = j.pillado;
      t.textContent = j.puesto ? '¡Has llegado!' : { no: 'Mantén para correr', avisa: '¡Que se gira!', si: '¡Quieto!' }[j.mira];
    } };
  },
  rifa({ manda }) {
    let n = null;
    const caja = h('div', { class: 'tm-pila' });
    let hecho = '';
    function pon(j) {
      const clave = `${j.dicho}|${n}`; if (clave === hecho) return; hecho = clave;
      caja.replaceChildren(...(j.dicho ? [h('h3', {}, 'Tu número'), h('b', { class: 'tm-cuantas' }, String(j.dicho)), h('p', { class: 'muted' }, 'Que no se te escape…')]
        : [h('h3', {}, 'Elige un número'), h('div', { class: 'tm-numeros' }, Array.from({ length: j.hasta }, (_, i) => h('button', { class: n === i + 1 ? 'gold' : '', onclick: () => { n = i + 1; pon(j); } }, String(i + 1)))),
          h('button', { class: 'primary alto', disabled: n === null, onclick: () => manda({ n }) }, n === null ? 'Toca uno' : `Me quedo el ${n}`)]));
    }
    return { el: caja, pinta: pon };
  },
  brindis({ manda }) {
    const t = h('b', { class: 'tm-palabra' }); const sub = h('span');
    let visto = null; let desde = 0; let j = null;
    const b = tecla({ class: 'tm-grande brindis' }, () => { if (j?.palabra && j.toque === null) { vibra(20); manda({ k: j.k, ms: Math.round(performance.now() - desde) }); } }, null, t, sub);
    return { el: b, pinta(x) {
      j = x;
      const clave = `${x.k}${x.palabra}`;
      if (clave !== visto) { visto = clave; t.textContent = x.palabra ?? '🥂'; requestAnimationFrame(() => { desde = performance.now(); }); }
      b.classList.toggle('sale', Boolean(x.palabra));
      sub.textContent = x.toque === -1 ? '¡Has picado!' : x.toque ? `${(x.toque / 1000).toFixed(2).replace('.', ',')} segundos` : `Ronda ${Math.max(1, x.ronda)} de ${x.rondas}`;
    } };
  },
};

export function montar(root, { me, send, serverNow }) {
  const pinta = painter();
  const cabecera = h('div', { class: 'tm-cab' });
  const zona = h('div', { class: 'tm-zona', 'aria-live': 'polite' });
  const caja = h('section', { class: 'tm' }, cabecera, zona);
  root.append(caja);
  let elegido = 'normal';
  let numero = null;
  let mando = null; // { t0, ...controles }
  let fase = null;
  let reloj = null;

  function quitaMando() { mando?.fuera?.(); mando = null; clearInterval(reloj); }

  function dados(st) {
    const { yo } = st;
    if (yo.tirada) {
      const { dado, caras, total } = yo.tirada;
      return h('div', { class: 'tm-pila' }, h('div', { class: 'tm-dados' }, caras.map((c) => cubo(dado, st.caras[dado].caras, c))),
        h('h2', { class: 'letters tarde' }, dado === 'todo' && total === 10 ? '¡Un 10!' : `¡${total}!`), h('p', { class: 'tm-orden' }, dado === 'oro' ? `Y ganas ${uvasTxt(total)}. Mira la tele.` : 'Mira la tele para ver tu ficha.'));
    }
    const lista = ['normal', ...yo.dados];
    if (!lista.includes(elegido)) elegido = 'normal';
    const libre = st.caras[elegido].elegir;
    const otra = () => pintaZona(st);
    return h('div', { class: 'tm-pila' },
      h('div', { class: 'tm-elige' }, lista.map((d) => h('button', { class: d === elegido ? 'tm-dado si' : 'tm-dado', 'aria-pressed': String(d === elegido), onclick: () => { elegido = d; otra(); } }, cubo(d, d === 'todo' ? [10, 1, 10, 1, 10, 1] : d === 'carta' ? ['?'] : [5, 2, 6, 1, 3, 4]), h('span', {}, DADOS_TXT[d].nombre)))),
      h('p', { class: 'tm-orden' }, DADOS_TXT[elegido].que),
      libre && h('div', { class: 'tm-numeros', style: '--n:3' }, st.caras[elegido].caras.map((n) => h('button', { class: n === numero ? 'gold' : '', onclick: () => { numero = n; otra(); } }, String(n)))),
      h('button', { class: 'primary alto', disabled: Boolean(libre && !numero), onclick: () => { vibra(30); send({ type: 'tirar', dado: elegido, numero }); } }, libre ? (numero ? `Avanzar ${numero}` : 'Elige un número') : '¡Lanzar!'));
  }

  function pintaZona(st, jugadores = pintaZona.gente) {
    pintaZona.gente = jugadores;
    const nombre = (id) => jugadores.find((p) => p.id === id)?.name ?? '';
    if (st.fase === 'mini' && st.juego) {
      if (mando?.t0 !== st.mini.t0) {
        quitaMando();
        mando = { t0: st.mini.t0, ...MANDOS[st.mini.id]({ manda: (a) => send({ type: 'mini', ...a }), serverNow }) };
        const cuenta = h('b', { class: 'tm-cuenta letters' });
        pinta(zona, ['mini', st.mini.t0], () => [h('h3', { class: 'tm-titulo' }, JUEGOS_TXT[st.mini.id].nombre), mando.el, cuenta]);
        const tic = () => { const n = Math.ceil((st.mini.t0 - serverNow()) / 1000); cuenta.hidden = n <= 0 || n > 3; if (cuenta.textContent !== String(n)) cuenta.textContent = n; mando?.pinta(mando.j, st.mini, serverNow()); };
        mando.j = st.juego; clearInterval(reloj); reloj = setInterval(tic, 100); tic();
      }
      mando.j = st.juego;
      mando.pinta(st.juego, st.mini, serverNow());
      return;
    }
    quitaMando();
    const yo = st.yo && [st.yo.tirada, st.yo.dados];
    pinta(zona, [st.fase, yo, elegido, numero, st.turno, st.mini?.id, st.listo, st.resultado, st.premios, st.fin, st.fase === 'espera' && st.ficha, jugadores.length], () => {
      switch (st.fase) {
        case 'espera': {
          const otras = Object.entries(st.ficha).filter(([id]) => id !== me.id).map(([, f]) => f);
          return h('div', { class: 'tm-pila' }, h('h2', { class: 'letters' }, 'Elige tu ficha'),
            h('div', { class: 'tm-fichas' }, st.fichas.map((f) => h('button', { class: st.ficha[me.id] === f ? 'si' : '', disabled: otras.includes(f), 'aria-pressed': String(st.ficha[me.id] === f), onclick: () => { vibra(15); send({ type: 'ficha', ficha: f }); } }, f))),
            h('p', { class: 'tm-orden' }, jugadores.length < 2 ? 'Falta alguien más para empezar.' : `Ya sois ${jugadores.length}. Marc empieza cuando quiera.`));
        }
        case 'intro': return h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters' }, '¡Empieza el viaje!'), h('p', { class: 'tm-orden' }, 'Hay que llegar a las campanadas de Barcelona. Gana quien junte más campanas, y en cada puerta te venden una por 10 uvas.'));
        case 'dados': return st.yo ? dados(st) : h('p', { class: 'tm-orden' }, 'Entras en un momento…');
        case 'turno': {
          const { id, faltan } = st.turno;
          return h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters' }, id === me.id ? '¡Te mueves tú!' : `Mueve ${nombre(id)}`),
            h('p', { class: 'tm-orden' }, id === me.id ? 'Mira la tele' : faltan === 1 ? 'Después vas tú' : faltan > 1 ? `Te faltan ${faltan} turnos` : 'Tú ya has movido. Ahora viene un minijuego.'));
        }
        case 'explica': return h('div', { class: 'ticket-wrap' }, h('div', { class: 'ticket tm-explica' }, h('p', { class: 'tb-antetitulo' }, 'Minijuego'), h('h2', {}, JUEGOS_TXT[st.mini.id].nombre), h('p', {}, JUEGOS_TXT[st.mini.id].como),
          h('button', { class: 'primary alto', disabled: st.listo, onclick: () => { vibra(20); send({ type: 'listo' }); } }, st.listo ? 'Esperando a los demás…' : '¡Listo!')));
        case 'mini': return h('p', { class: 'tm-orden' }, 'Han empezado sin ti. En el siguiente juegas.');
        case 'resultado': {
          const r = st.resultado.lista.find((x) => x.id === me.id);
          if (!r?.puesto) return h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters' }, 'Sin premio'), h('p', { class: 'tm-orden' }, 'Esta vez no has jugado.'));
          return h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters enorme' }, r.puesto === 1 ? '¡Has ganado!' : `${r.puesto}.º`), !st.resultado.ensayo && h('p', { class: 'tm-gana' }, `+${r.uvas}`, uva()));
        }
        case 'premios': return h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters' }, st.premios?.at(-1)?.ids.includes(me.id) ? '¡Campanas para ti!' : 'El recuento final…'), h('p', { class: 'tm-orden' }, 'Mira la tele'));
        case 'fin': {
          const f = st.fin.find((x) => x.id === me.id);
          return h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters enorme' }, f?.puesto === 1 ? '¡Has ganado!' : f ? `${f.puesto}.º puesto` : 'Fin'),
            h('p', { class: 'tm-orden' }, f?.puesto === 1 ? 'La ruta es tuya.' : `Gana ${juntar(st.fin.filter((x) => x.puesto === 1).map((x) => nombre(x.id)))}.`), f?.puntos > 0 && h('p', { class: 'tm-gana' }, `+${f.puntos} en la clasificación`));
        }
        default: return null;
      }
    });
  }

  return {
    update(st, jugadores) {
      const yo = jugadores.find((p) => p.id === me.id);
      caja.style.setProperty('--c', yo?.color ?? '#c6e85a');
      cabecera.hidden = !st.yo;
      if (st.yo) pinta(cabecera, [st.yo.uvas, st.yo.campanas, st.ficha[me.id], st.yo.pos, st.ultima], () => [
        h('span', { class: 'tb-cara', style: `--c:${yo?.color}` }, st.ficha[me.id]),
        h('span', { class: 'tm-donde' }, h('b', {}, `${ZONAS[Math.min(5, Math.floor(st.yo.pos / 10))].icono} ${st.yo.pos === st.meta ? 'Las campanadas' : ZONAS[Math.floor(st.yo.pos / 10)].nombre}`), h('small', {}, st.ultima ? '¡Última ronda!' : st.yo.pos === st.meta ? '¡Has llegado!' : st.meta - st.yo.pos === 1 ? 'Te falta 1 casilla' : `Te faltan ${st.meta - st.yo.pos} casillas`)),
        h('span', { class: 'v' }, '🔔 ', String(st.yo.campanas)), h('span', { class: 'v' }, uva(), String(st.yo.uvas))]);
      if (fase !== st.fase) {
        if (fase && st.fase === 'dados') vibra([40, 60, 40]);
        if (fase && st.fase === 'resultado' && st.resultado.lista.find((r) => r.id === me.id)?.puesto === 1) party(0.6);
        if (fase && st.fase === 'fin' && st.fin.find((r) => r.id === me.id)?.puesto === 1) party(1.2);
        if (st.fase === 'dados') { numero = null; elegido = 'normal'; }
        fase = st.fase;
      }
      pintaZona(st, jugadores);
    },
    unmount: quitaMando,
  };
}
