// El mando: vestir la ficha, lanzar el dado y jugar a los minijuegos desde el móvil.
import { dot, h, painter } from '../dom.js';
import { party } from '../fiesta.js';
import { retrato } from '../retrato.js';
import { COSAS_TXT, DADOS_TXT, JUEGOS_TXT, LOCAS_TXT, ZONAS, juntar, tragosTxt, uvasTxt } from './tablero-datos.js';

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
// Botones con la gente de la sala, para señalar a alguien.
const personas = (gente, ids, alTocar, clase = () => '') => h('div', { class: 'tm-gente' }, ids.map((id) => gente.find((p) => p.id === id)).filter(Boolean).map((p) => tecla({ class: clase(p.id), 'aria-label': p.name }, () => alTocar(p.id), null, dot(p), h('span', {}, p.name))));
const VALE = { uva: 1, oro: 3, carbon: -3 };
const COSA = { uva: '🍇', oro: '🌟', carbon: '🪨' };
const MANDOS = {
  cana({ manda }) {
    const liq = h('i', { class: 'liq' }); const raya = h('i', { class: 'raya' });
    const vaso = h('span', { class: 'tm-vaso' }, liq, raya); const t = h('span', {}); const nota = h('p', { class: 'tm-nota' });
    let j = null; let desde = 0; let sirve = false; let vivo = true; let k = 0;
    const acaba = () => { if (!sirve) return; sirve = false; const ms = Math.round(performance.now() - desde); manda({ k, ms }); vibra(ms / j.llena > 1 ? 200 : 25); };
    const b = tecla({ class: 'tm-grande cana' }, () => { if (!j?.abierto || j.nivel !== null || k === j.ronda) return; k = j.ronda; sirve = true; desde = performance.now(); vibra(15); manda({ k, coge: true }); }, acaba, vaso, t);
    (function llena() {
      if (!vivo) return; requestAnimationFrame(llena); if (!j) return;
      const n = sirve ? (performance.now() - desde) / j.llena : j.nivel ?? (k === j.ronda ? Number(liq.dataset.n ?? 0) : 0);
      liq.dataset.n = n; liq.style.transform = `scaleY(${Math.min(1, n)})`; vaso.classList.toggle('derrama', n > 1); vaso.classList.toggle('ciega', j.ciega && j.nivel === null);
      if (sirve && n > 1.12) acaba();
    })();
    return { el: h('div', { class: 'tm-pila' }, b, nota), pinta(x) {
      j = x; raya.style.bottom = `${x.linea * 100}%`; b.disabled = x.nivel !== null || !x.abierto;
      t.textContent = x.nivel !== null ? (x.nivel > 1 ? '¡Se ha derramado!' : `${x.vale} de 100`) : sirve ? '¡Suelta en la raya!' : x.ciega ? 'A ciegas: mira la tele' : `Caña ${Math.max(1, x.ronda)} de ${x.rondas}: mantén`;
      nota.textContent = x.nivel === null ? '' : x.nivel > 1 ? 'Eso lo friegas tú' : x.vale > 93 ? '¡De profesional!' : x.vale > 70 ? 'Muy digna' : x.vale > 35 ? 'Bueno, se bebe' : 'Eso es un charco';
      nota.className = `tm-nota ${x.vale > 35 ? 'bien' : 'mal'}`;
    }, fuera: () => { vivo = false; } };
  },
  patata({ manda, gente }) {
    const caja = h('div', { class: 'tm-pila centro' }); let paso = '';
    return { el: caja, pinta(j) {
      const p = JSON.stringify([j.tengo, j.fuera, j.pum, j.vidas, !j.tengo && j.quien, j.vivos.length, j.tengo && j.pases]); if (p === paso) return; paso = p;
      const nombre = (id) => gente().find((x) => x.id === id)?.name ?? '';
      caja.classList.toggle('quema', j.tengo);
      if (j.tengo) { vibra([90, 40, 90]); caja.replaceChildren(h('h2', { class: 'letters' }, '¡Quema! ¡Pásalo!'), personas(gente(), j.vivos, (a) => { vibra(20); manda({ a }); })); return; }
      if (j.pum === me() ) vibra(500);
      caja.replaceChildren(h('span', { class: 'tm-ojos' }, j.pum ? '💥' : j.fuera ? '🫠' : '🍫'), h('h3', {}, j.pum ? (j.pum === me() ? '¡Te ha explotado!' : `¡Le ha explotado a ${nombre(j.pum)}!`) : j.fuera ? 'Ya estás fuera. A reírte.' : 'Atención, que vuelve…'), h('p', { class: 'tm-vidas' }, j.vidas > 0 && !j.fuera && j.vivos.length < 6 ? '❤️'.repeat(j.vidas) : ''), h('p', { class: 'tm-orden' }, j.quien ? `Lo tiene ${nombre(j.quien)}` : j.pum === me() ? 'Un trago, y a seguir.' : ''));
    } };
    function me() { return gente.yo; }
  },
  votos({ manda, gente }) {
    const caja = h('div', { class: 'tm-pila' }); let paso = '';
    return { el: caja, pinta(j) {
      const p = JSON.stringify([j.ronda, j.voto, j.abierto, j.gana]); if (p === paso || !j.frase) return; paso = p;
      const nombre = (id) => gente().find((x) => x.id === id)?.name ?? '';
      const mio = j.gana?.includes(gente.yo);
      if (mio) vibra([200, 80, 200]);
      caja.replaceChildren(h('p', { class: 'muted' }, `Pregunta ${j.ronda} de ${j.rondas}`), h('p', { class: 'tm-frase' }, j.frase),
        j.gana ? h('h2', { class: 'letters' }, mio ? '¡Te ha tocado! Bebe' : j.gana.length ? `Bebe ${juntar(j.gana.map(nombre))}` : 'No ha votado nadie') : personas(gente(), j.ids, (a) => { if (!j.voto) { vibra(18); manda({ k: j.ronda, a }); } }, (id) => (j.voto === id ? 'gold' : j.voto ? 'apagado' : '')),
        h('p', { class: 'tm-orden' }, j.gana ? [j.votos > 0 ? `Te ${j.votos === 1 ? 'ha votado 1 persona' : `han votado ${j.votos} personas`}. ` : 'No te ha votado nadie. ', j.voto && j.gana.includes(j.voto) ? '+1\u00a0punto por votar como la mayoría.' : ''].join('') : j.voto ? 'Votado. Esperando a los demás…' : ''));
    } };
  },
  trola({ manda }) {
    const caja = h('div', { class: 'tm-pila' }); let paso = '';
    return { el: caja, pinta(j) {
      const p = JSON.stringify([j.ronda, j.dicho, j.abierto]); if (p === paso || !j.frase) return; paso = p;
      const bien = j.verdad !== null && j.dicho === j.verdad;
      if (j.verdad !== null && j.dicho !== null) vibra(bien ? 40 : [150, 60, 150]);
      const boton = (v, icono, texto) => tecla({ class: `tm-si ${v ? 'verdad' : 'trola'}${j.dicho === v ? ' elegido' : ''}`, disabled: j.dicho !== null || !j.abierto }, () => { vibra(20); manda({ k: j.ronda, v }); }, null, h('b', {}, icono), h('span', {}, texto));
      caja.replaceChildren(h('p', { class: 'muted' }, `Frase ${j.ronda} de ${j.rondas}`), h('p', { class: 'tm-frase' }, j.frase),
        j.verdad === null ? h('div', { class: 'tm-dos' }, boton(true, '👍', 'Verdad'), boton(false, '🤥', 'Trola')) : h('h2', { class: 'letters' }, j.dicho === null ? 'Se te ha pasado' : bien ? '¡Acertaste!' : '¡Te la han colado!'),
        h('p', { class: 'tm-orden' }, j.verdad === null ? (j.dicho === null ? '' : 'Dicho queda. Mira la tele.') : `Era ${j.verdad ? 'verdad' : 'trola'}. ${j.x}`));
    } };
  },
  topos({ manda, serverNow }) {
    let j = null; let t0 = 0; const mias = new Set(); let vivo = true;
    const cuantas = h('b', { class: 'tm-orden' }, '0');
    const huecos = Array.from({ length: 12 }, (_, en) => { const c = h('span', {}); const b = tecla({ class: 'tm-hueco', 'aria-label': 'Hueco' }, () => {
      const k = busca(en); if (k < 0) return; mias.add(k); const { que } = j.cosas[k]; const n = VALE[que]; vibra(n > 0 ? 14 : 180); manda({ k });
      const f = h('i', { class: n > 0 ? 'bien' : 'mal' }, n > 0 ? `+${n}` : `−${-n}`); b.append(f); setTimeout(() => f.remove(), 600);
    }, null, c); return { b, c, k: -1 }; });
    const busca = (en) => { const t = serverNow() - t0; return j ? j.cosas.findIndex((c, k) => c.en === en && t >= c.t && t < c.t + c.dura && !mias.has(k)) : -1; };
    (function mira() { if (!vivo) return; requestAnimationFrame(mira); huecos.forEach((o, en) => { const k = busca(en); if (k === o.k) return; o.k = k; o.b.dataset.que = k < 0 ? '' : j.cosas[k].que; if (k >= 0) o.c.textContent = COSA[j.cosas[k].que]; }); })();
    return { el: h('div', { class: 'tm-pila' }, cuantas, h('div', { class: 'tm-huecos' }, huecos.map((o) => o.b))), pinta(x, mini) { j = x; t0 = mini.t0; for (const k of x.hechas) mias.add(k); cuantas.textContent = `Llevas ${x.suma}`; }, fuera: () => { vivo = false; } };
  },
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
      nota.textContent = d < 70 ? '¡Clavada!' : d < 140 ? '¡Bien!' : d < 230 ? 'Vale' : dif < 0 ? 'Muy pronto' : 'Muy tarde';
      nota.className = `tm-nota ${d < 230 ? 'bien' : 'mal'}`;
      manda({ k, dif });
    }, null, aro, h('span', { class: 'uvaza' }));
    let vivo = true;
    (function gira() {
      if (!vivo) return;
      requestAnimationFrame(gira);
      const now = serverNow();
      const sig = j?.golpes.find((g, i) => i < 12 && g > now - 60 && !dadas.has(i));
      // La segunda vuelta es de oído
      if (j && now > j.golpes[11] + 700 && now < j.golpes[12] - 100 && nota.dataset.de !== 'oido') { nota.dataset.de = 'oido'; nota.className = 'tm-nota bien'; nota.textContent = '¡Otra vez! De oído y vale doble'; b.classList.add('oido'); }
      const falta = sig ? sig - now : 9999;
      aro.style.opacity = falta < 1000 ? String(Math.min(1, 1.15 - falta / 1000)) : '0';
      aro.style.transform = `scale(${1 + Math.max(0, falta) / 1000 * 1.25})`;
    })();
    return { el: h('div', { class: 'tm-pila' }, b, nota), pinta: (x) => { j = x; }, fuera: () => { vivo = false; } };
  },
  cava(o) {
    const m = aporrear('¡Agita!', 'cava')(o);
    let veces = 0;
    return { ...m, pinta(j) { if (j.pillado > veces) vibra([160, 60, 160]); veces = j.pillado; m.b.dataset.mira = j.calma; m.num.textContent = !j.puesto && j.calma === 'si' ? '✋' : j.puesto ? `${j.puesto}.º` : `${Math.round((j.va / j.meta) * 100)} %`; m.b.disabled = Boolean(j.puesto); m.b.lastChild.textContent = j.puesto ? '¡Descorchada!' : { no: '¡Agita!', avisa: '¡Que viene el camarero!', si: '¡Disimula!' }[j.calma]; m.b.style.setProperty('--p', j.va / j.meta); } };
  },
  cuerda(o) {
    const m = aporrear('¡Tira!', 'cuerda')(o);
    return { ...m, pinta(j) { const mio = j.equipo ? 1 : -1; m.b.classList.toggle('azul', j.equipo === 1); m.num.textContent = j.equipo ? 'Sin cebolla' : 'Con cebolla'; const e = j.equipo; const van = `${j.ganados[e]} a ${j.ganados[1 - e]}`; m.b.disabled = !j.tira; m.b.lastChild.textContent = j.fin ? (j.ganados[e] > j.ganados[1 - e] ? `¡Ganáis ${van}!` : j.ganados[e] < j.ganados[1 - e] ? `Perdéis ${van}` : 'Empate') : !j.tira ? (j.ronda ? `Vais ${van}. ¡Ahora otro!` : 'Prepárate…') : j.nudo * mio > 20 ? '¡Vais ganando!' : j.nudo * mio < -20 ? '¡Más fuerte!' : '¡Tira!'; } };
  },
  contar({ manda }) {
    let n = 15;
    const num = h('b', { class: 'tm-cuantas digits' }, '15');
    const mas = (d) => h('button', { onclick: () => { n = Math.max(0, Math.min(60, n + d)); num.textContent = n; } }, d > 0 ? `+${d}` : `−${-d}`);
    const caja = h('div', { class: 'tm-pila' });
    const pide = (j) => [h('span', { class: 'tm-ojos' }, j.que), h('h3', {}, `¿${COSAS_TXT[j.que][0]} había?`), num, h('div', { class: 'tm-cuatro' }, mas(-5), mas(-1), mas(1), mas(5)), h('button', { class: 'primary alto', onclick: () => manda({ n }) }, 'Eso es')];
    let paso = '';
    return { el: caja, pinta(j) { const p = `${j.ronda}${j.dicho}${j.abierto}${j.solucion}`; if (p === paso) return; paso = p;
      if (j.solucion !== null) { vibra(j.vale > 5 ? 40 : [120, 60, 120]); caja.replaceChildren(h('h3', {}, `Había ${j.solucion} ${COSAS_TXT[j.que][1]}`), h('b', { class: 'tm-cuantas' }, j.vale === null ? '–' : `+${j.vale}`), h('p', { class: 'tm-orden' }, j.dicho === null ? 'No has contestado' : j.dicho === j.solucion ? '¡Clavado!' : `Habías dicho ${j.dicho}`)); return; }
      caja.replaceChildren(...(j.dicho !== null ? [h('h3', {}, 'Has dicho'), h('b', { class: 'tm-cuantas' }, String(j.dicho))] : j.abierto ? pide(j) : [h('span', { class: 'tm-ojos' }, j.que ?? '👀'), h('h3', {}, j.que ? `Mira la tele y cuenta los ${COSAS_TXT[j.que][1]}` : 'Fíjate en todo: luego te lo preguntan'), h('p', { class: 'tm-orden' }, `Ronda ${Math.max(1, j.ronda)} de ${j.rondas}`)])); } };
  },
  petardo({ manda }) {
    const t = h('span'); let visto = 0;
    const b = tecla({ class: 'tm-grande petardo' }, () => { vibra(15); manda({ coge: true }); }, () => manda({ coge: false }), h('b', { class: 'tm-num' }, '🧨'), t);
    return { el: b, pinta(j, mini, now) {
      const fin = j.soltado !== null;
      const de = j.desde || mini.t0; const luego = now < de && j.ronda > 1; b.disabled = fin || j.pum; b.classList.toggle('boom', j.pum && !fin);
      t.textContent = fin ? `Has aguantado ${(j.soltado / 1000).toFixed(1).replace('.', ',')} s` : j.pum ? '¡Te ha explotado!' : j.cogido ? 'Aguanta… y suelta' : now < de + 2500 ? (luego ? `Petardo ${j.ronda} de ${j.rondas}: pon el dedo` : 'Pon el dedo ya') : 'No lo has cogido a tiempo';
      if (j.pum && !fin && visto !== j.ronda) { visto = j.ronda; vibra(400); }
    } };
  },
  luces({ manda }) {
    const t = h('p', { class: 'tm-orden' });
    const pads = [['rojo', '🦀'], ['amarillo', '🦆'], ['verde', '🐸'], ['azul', '🐧']].map(([c, e], i) => tecla({ class: `tm-luz ${c}`, 'aria-label': c }, () => { vibra(14); manda({ luz: i }); }, null, h('span', {}, e)));
    return { el: h('div', { class: 'tm-pila' }, t, h('div', { class: 'tm-luces' }, pads)), pinta(j) {
      const puede = j.fase === 'repite' && !j.fuera && j.va < j.largo;
      for (const p of pads) p.disabled = !puede;
      t.textContent = j.fuera ? 'Te has equivocado. A mirar.' : j.fase === 'repite' ? (puede ? `${j.reves ? '¡AL REVÉS!' : 'Te toca'}: ${j.va} de ${j.largo}` : '¡Perfecto!') : j.reves && j.fase === 'mira' ? 'Mira la tele: esta va al revés' : 'Mira la tele…';
      t.classList.toggle('reves', Boolean(j.reves));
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
    let hecho = ''; let ronda = 0;
    function pon(j) {
      if (ronda !== j.ronda) { ronda = j.ronda; n = null; }
      const clave = `${j.ronda}|${j.abierto}|${j.dicho}|${n}`; if (clave === hecho) return; hecho = clave;
      if (!j.abierto) { if (j.vale !== null) vibra(j.vale ? 60 : [120, 60, 120]); caja.replaceChildren(h('h3', {}, j.dicho ? `Tu ${j.dicho}` : 'Prepárate…'), h('b', { class: 'tm-cuantas' }, j.vale === null ? '🎟️' : j.vale ? `+${j.vale}` : '✖'), h('p', { class: 'tm-orden' }, j.vale === null ? '' : j.vale ? `¡Solo lo tenías tú! Llevas ${j.suma}` : `Repetido. Sigues con ${j.suma}`)); return; }
      caja.replaceChildren(...(j.dicho ? [h('h3', {}, 'Tu número'), h('b', { class: 'tm-cuantas' }, String(j.dicho)), h('p', { class: 'muted' }, 'Que no se te escape…')]
        : [h('h3', {}, j.ronda === j.rondas ? 'El último: vale doble' : `Sorteo ${j.ronda} de ${j.rondas}`), h('div', { class: 'tm-numeros' }, Array.from({ length: j.hasta }, (_, i) => h('button', { class: n === i + 1 ? 'gold' : '', onclick: () => { n = i + 1; pon(j); } }, String(i + 1)))),
          h('button', { class: 'primary alto', disabled: n === null, onclick: () => manda({ k: j.ronda, n }) }, n === null ? 'Toca uno' : `Me quedo el ${n}`)]));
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

export function montar(root, { me, send, serverNow, vestidor }) {
  const pinta = painter();
  const cabecera = h('div', { class: 'tm-cab' });
  const zona = h('div', { class: 'tm-zona', 'aria-live': 'polite' });
  const caja = h('section', { class: 'tm' }, cabecera, zona);
  root.append(caja);
  let elegido = 'normal';
  let numero = null;
  let mando = null; // { t0, ...controles }
  let fase = null;
  let tocaba = null; // el último turno de dado que se ha visto
  let reloj = null;

  function quitaMando() { mando?.fuera?.(); mando = null; clearInterval(reloj); }

  function dados(st) {
    const { yo } = st;
    if (yo.tirada) {
      const { dado, caras, total, media, mas } = yo.tirada;
      return h('div', { class: 'tm-pila' }, h('div', { class: 'tm-dados' }, caras.map((c) => cubo(dado, st.caras[dado].caras, c))),
        h('h2', { class: 'letters tarde' }, dado === 'todo' && total === 10 && !mas ? '¡Un 10!' : `¡${total}!`), (media || mas) && h('p', { class: 'tm-orden' }, [media && 'Con resaca, la mitad.', mas && `Modo turbo: ${mas} más.`].filter(Boolean).join(' ')), h('p', { class: 'tm-orden' }, dado === 'oro' ? `Y ganas ${uvasTxt(total)}. Mira la tele.` : 'Mira la tele para ver tu ficha.'));
    }
    const lista = ['normal', ...yo.dados];
    if (!lista.includes(elegido)) elegido = 'normal';
    const libre = st.caras[elegido].elegir;
    const otra = () => pintaZona(st);
    const loca = LOCAS_TXT[st.loca];
    return h('div', { class: 'tm-pila' }, h('h2', { class: 'letters' }, '¡Te toca!'),
      loca && h('p', { class: 'tm-loca' }, h('b', {}, `${loca.icono} ${loca.nombre}`), loca.que),
      yo.media && h('p', { class: 'tm-loca resaca' }, h('b', {}, '😵 Resaca'), 'Este dado te vale la mitad.'),
      h('div', { class: 'tm-elige' }, lista.map((d) => h('button', { class: d === elegido ? 'tm-dado si' : 'tm-dado', 'aria-pressed': String(d === elegido), onclick: () => { elegido = d; otra(); } }, cubo(d, d === 'todo' ? [10, 1, 10, 1, 10, 1] : d === 'carta' ? ['?'] : [5, 2, 6, 1, 3, 4]), h('span', {}, DADOS_TXT[d].nombre)))),
      h('p', { class: 'tm-orden' }, DADOS_TXT[elegido].que),
      libre && h('div', { class: 'tm-numeros', style: '--n:3' }, st.caras[elegido].caras.map((n) => h('button', { class: n === numero ? 'gold' : '', onclick: () => { numero = n; otra(); } }, String(n)))),
      h('button', { class: 'primary alto', disabled: Boolean(libre && !numero), onclick: () => { vibra(30); send({ type: 'tirar', dado: elegido, numero }); } }, libre ? (numero ? `Avanzar ${numero}` : 'Elige un número') : '¡Lanzar!'));
  }

  const cuando = (faltan) => (faltan === 1 ? 'Después vas tú. Ve calentando la muñeca.' : faltan > 1 ? `Te faltan ${faltan} turnos` : 'Tú ya has movido. Después, recuento y minijuego.');

  // Te toca beber: ocupa la pantalla entera para que no haya excusa.
  const bebida = (n, porque) => h('div', { class: 'tm-pila centro tm-bebe' }, h('span', { class: 'tm-ojos' }, '🍷'), h('h2', { class: 'letters enorme' }, '¡A beber!'), h('p', { class: 'tm-gana' }, tragosTxt(n)), h('p', { class: 'tm-orden' }, porque ?? 'Vale todo: cava, mosto o agua del grifo.'));
  let aviso = null;
  let bebido = null;

  function reto(st, nombre) {
    const { reto: r } = st; const mio = r.id === me.id; const frase = h('p', { class: 'tm-frase' }, r.texto);
    if (r.estado === 'elige') return mio ? h('div', { class: 'tm-pila' }, h('h2', { class: 'letters' }, '¡Te toca un reto!'), frase, h('button', { class: 'primary alto', onclick: () => { vibra(30); send({ type: 'reto', hago: true }); } }, '¡Lo hago!'), h('button', { class: 'alto menos', onclick: () => send({ type: 'reto', hago: false }) }, `Bebo ${tragosTxt(r.tragos)} y paso`), h('p', { class: 'tm-orden' }, `Si sale bien, ${uvasTxt(r.uvas)} y un dado especial.`))
      : h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters' }, `Reto para ${nombre(r.id)}`), frase, h('p', { class: 'tm-orden' }, '¿Se atreverá? Tú vas a ser el jurado.'));
    if (r.estado === 'hace') return mio ? h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters' }, '¡Dale!'), frase, h('p', { class: 'tm-orden' }, 'Todo el mundo te está mirando. Sin presión.'))
      : h('div', { class: 'tm-pila' }, h('h3', {}, `¿Le vale a ${nombre(r.id)}?`), frase, h('div', { class: 'tm-dos' }, [[true, '👍', 'Vale'], [false, '👎', 'Que beba']].map(([v, i, t]) => h('button', { class: `tm-si ${v ? 'verdad' : 'trola'}${st.voto === v ? ' elegido' : ''}`, 'aria-pressed': String(st.voto === v), onclick: () => { vibra(18); send({ type: 'reto', vale: v }); } }, h('b', {}, i), h('span', {}, t)))), h('p', { class: 'tm-orden' }, st.voto === null ? 'Vota cuando acabe.' : 'Votado. Puedes cambiarlo.'));
    if (r.estado === 'bien') return h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters enorme' }, mio ? '¡Bravo!' : '¡Superado!'), mio && h('p', { class: 'tm-gana' }, `+${r.uvas}`, uva()), mio && r.dado && h('p', { class: 'tm-orden' }, `Y un dado: ${DADOS_TXT[r.dado].nombre}`));
    if (mio && r.beben) return bebida(r.beben, r.estado === 'pasa' ? 'Has elegido la salida fácil. Vale cualquier bebida.' : 'El jurado ha hablado. Vale cualquier bebida.');
    return h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters' }, r.beben ? (mio ? '' : `Bebe ${nombre(r.id)}`) : '💧 Salvado por el agua'));
  }

  function pintaZona(st, jugadores = pintaZona.gente) {
    pintaZona.gente = jugadores;
    const nombre = (id) => jugadores.find((p) => p.id === id)?.name ?? '';
    if (st.fase === 'mini' && st.juego) {
      if (mando?.t0 !== st.mini.t0) {
        quitaMando();
        mando = { t0: st.mini.t0, ...MANDOS[st.mini.id]({ manda: (a) => send({ type: 'mini', ...a }), serverNow, gente: Object.assign(() => pintaZona.gente, { yo: me.id }) }) };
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
    // El aviso de beber sale justo cuando la tele lo cuenta.
    clearTimeout(aviso);
    const b = st.fase === 'turno' ? st.turno.bebe : null; const espera = b ? b.t - serverNow() : 0;
    if (b && espera > 0) aviso = setTimeout(() => pintaZona(st), espera + 20);
    const toca = b && espera <= 0 ? b.n : 0;
    if (toca && bebido !== st.turno.n) { bebido = st.turno.n; vibra([220, 90, 220, 90, 320]); }
    const yo = st.yo && [st.yo.tirada, st.yo.dados, st.yo.media, st.loca];
    pinta(zona, [toca, st.toca, st.faltan, st.reto, st.voto, st.fase, yo, elegido, numero, st.turno, st.mini?.id, st.listo, st.resultado, st.premios, st.fin, st.recuento, st.fase === 'espera' && jugadores.find((p) => p.id === me.id)?.aspecto, jugadores.length], () => {
      switch (st.fase) {
        case 'espera': {
          const yo = jugadores.find((p) => p.id === me.id);
          return h('div', { class: 'tm-pila' }, h('h2', { class: 'letters' }, 'Ponte guapo'), yo && retrato(yo, { entero: true }),
            h('button', { class: 'gold alto', onclick: vestidor }, 'Vestir tu ficha'),
            h('p', { class: 'tm-orden' }, jugadores.length < 2 ? 'Falta alguien más para empezar.' : `Ya sois ${jugadores.length}. Marc empieza cuando quiera.`));
        }
        case 'intro': return h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters' }, '¡Empieza el viaje!'), h('p', { class: 'tm-orden' }, 'Hay que llegar a las campanadas de Barcelona. Gana quien junte más campanas, y en cada puerta te venden una por 10 uvas.'));
        case 'dados':
          if (!st.yo) return h('p', { class: 'tm-orden' }, 'Entras en un momento…');
          if (st.toca === me.id) return dados(st);
          return h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters' }, `Tira ${nombre(st.toca)}`), h('p', { class: 'tm-orden' }, cuando(st.faltan)));
        case 'turno': {
          const { id, faltan } = st.turno;
          if (toca) return bebida(toca);
          return h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters' }, id === me.id ? '¡Te mueves tú!' : `Mueve ${nombre(id)}`),
            h('p', { class: 'tm-orden' }, id === me.id ? 'Mira la tele' : cuando(faltan)));
        }
        case 'recuento': {
          const r = st.recuento.find((x) => x.id === me.id); const n = st.recuento.indexOf(r) + 1;
          return h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters' }, 'Recuento de uvas'), r && h('p', { class: 'tm-gana' }, `${r.mas > 0 ? '+' : r.mas < 0 ? '−' : ''}${Math.abs(r.mas)}`, uva()), r && h('p', { class: 'tm-orden' }, `Vas ${n}.º, con ${r.campanas} 🔔 y ${uvasTxt(r.uvas)}.`), h('p', { class: 'tm-orden' }, 'Marc abre el minijuego cuando estéis.'));
        }
        case 'momento': return h('div', { class: 'tm-pila centro tm-momento' }, h('span', { class: 'tm-ojos' }, '🎮'), h('h2', { class: 'letters enorme' }, '¡Momento minijuego!'), h('p', { class: 'tm-orden' }, 'Dedos preparados. Mira la tele.'));
        case 'reto': return reto(st, nombre);
        case 'explica': return h('div', { class: 'ticket-wrap' }, h('div', { class: 'ticket tm-explica' }, h('p', { class: 'tb-antetitulo' }, 'Minijuego'), h('h2', {}, JUEGOS_TXT[st.mini.id].nombre), h('p', {}, JUEGOS_TXT[st.mini.id].como),
          h('button', { class: 'primary alto', disabled: st.listo, onclick: () => { vibra(20); send({ type: 'listo' }); } }, st.listo ? 'Esperando a los demás…' : '¡Listo!')));
        case 'mini': return h('p', { class: 'tm-orden' }, 'Han empezado sin ti. En el siguiente juegas.');
        case 'resultado': {
          const r = st.resultado.lista.find((x) => x.id === me.id);
          if (!r?.puesto) return h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters' }, 'Sin premio'), h('p', { class: 'tm-orden' }, 'Esta vez no has jugado.'));
          return h('div', { class: 'tm-pila centro' }, h('h2', { class: 'letters enorme' }, r.puesto === 1 ? '¡Has ganado!' : `${r.puesto}.º`), !st.resultado.ensayo && h('p', { class: 'tm-gana' }, `+${r.uvas}`, uva()),
            r.racha && h('p', { class: 'tm-orden' }, `🔥 ${r.racha} seguidos: uvas de más`), r.tragos && h('p', { class: 'tm-trago' }, `🍷 Te bebes ${tragosTxt(r.tragos)}`), r.agua && h('p', { class: 'tm-trago agua' }, '💧 El agua te libra del trago'), r.puesto === 1 && !st.resultado.ensayo && h('p', { class: 'tm-orden' }, 'Y repartes un trago a quien quieras.'));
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
      if (st.yo) pinta(cabecera, [st.yo.uvas, st.yo.campanas, st.yo.tragos, st.yo.agua, yo?.aspecto, st.yo.pos, st.ultima], () => [
        yo && dot(yo),
        h('span', { class: 'tm-donde' }, h('b', {}, `${ZONAS[Math.floor(st.yo.pos / 10)].icono} ${st.yo.pos === st.meta ? 'Las campanadas' : ZONAS[Math.floor(st.yo.pos / 10)].nombre}`), h('small', {}, st.ultima ? '¡Última ronda!' : st.yo.pos === st.meta ? '¡Has llegado!' : st.meta - st.yo.pos === 1 ? 'Te falta 1 casilla' : `Te faltan ${st.meta - st.yo.pos} casillas`, st.yo.tragos > 0 && ` · 🍷 ${st.yo.tragos}`, st.yo.agua > 0 && ` · 💧 ${st.yo.agua}`)),
        h('span', { class: 'v' }, '🔔 ', String(st.yo.campanas)), h('span', { class: 'v' }, uva(), String(st.yo.uvas))]);
      if (fase !== st.fase) {
        if (fase && st.fase === 'momento') vibra([80, 60, 80, 60, 260]);
        if (fase && st.fase === 'reto' && st.reto.id === me.id) vibra([60, 40, 60, 40, 200]);
        if (fase && st.fase === 'resultado' && st.resultado.lista.find((r) => r.id === me.id)?.tragos) vibra([220, 90, 220]);
        if (fase && st.fase === 'resultado' && st.resultado.lista.find((r) => r.id === me.id)?.puesto === 1) party(0.6);
        if (fase && st.fase === 'fin' && st.fin.find((r) => r.id === me.id)?.puesto === 1) party(1.2);
        fase = st.fase;
      }
      // Solo se avisa a quien le toca.
      const clave = st.fase === 'dados' ? `${st.ronda}${st.toca}` : null;
      if (clave && clave !== tocaba) { numero = null; elegido = 'normal'; if (st.toca === me.id) vibra([60, 60, 60, 60, 180]); tocaba = clave; }
      pintaZona(st, jugadores);
    },
    unmount() { clearTimeout(aviso); quitaMando(); },
  };
}
