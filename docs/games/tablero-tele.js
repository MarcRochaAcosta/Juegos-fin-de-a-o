// Lo que se ve en el PC: el tablero en 3D y, encima, marcador, avisos y resultados.
import { h, painter } from '../dom.js';
import { bigParty, party } from '../fiesta.js';
import { bulbs } from '../luces.js';
import { retrato } from '../retrato.js';
import { musica } from '../musica.js';
import { sound } from '../sonido.js';
import { crearEscena } from './tablero-3d.js';
import { CASILLAS, DADOS_TXT, JUEGOS_TXT, LOCAS_TXT, PREMIOS_TXT, RULETA, ZONAS, juntar, tragosTxt, uvasTxt } from './tablero-datos.js';

// Los que van a golpe de sonido se juegan sin música; en los que se habla, bajita.
const MUSICA_MINI = { uvas: 'nada', luces: 'nada', brindis: 'nada', petardo: 'nada', patata: 'nada', votos: 'charla', trola: 'charla' };
const uva = () => h('i', { class: 'tb-uva', 'aria-label': 'uvas' });
// La ruleta: ocho porciones con su dibujo; el sector k queda centrado a k × 45°.
function hazRuleta() {
  const p = (a, r) => [Math.sin((a * Math.PI) / 180) * r, -Math.cos((a * Math.PI) / 180) * r].map((n) => n.toFixed(2)).join(' ');
  const rueda = h('div', { class: 'rueda' });
  // Solo números y colores nuestros: aquí no entra nada escrito por la gente.
  rueda.innerHTML = `<svg viewBox="-100 -100 200 200">${RULETA.map((s, k) => `<path d="M0 0L${p(k * 45 - 22.5, 92)}A92 92 0 0 1 ${p(k * 45 + 22.5, 92)}Z" fill="${s.color}" stroke="#ffe9a8" stroke-width="1.6"/><text transform="rotate(${k * 45}) translate(0 -62)" text-anchor="middle" dominant-baseline="central" font-size="30">${s.icono}</text>`).join('')}<circle r="94" fill="none" stroke="#f0b23e" stroke-width="7"/>${Array.from({ length: 16 }, (_, i) => `<circle cx="${p(i * 22.5 + 11.25, 94).split(' ')[0]}" cy="${p(i * 22.5 + 11.25, 94).split(' ')[1]}" r="2.6" fill="#fff6e1"/>`).join('')}<circle r="17" fill="#f0b23e" stroke="#8a5a10" stroke-width="2"/></svg>`;
  return { el: h('div', { class: 'tb-ruleta', hidden: true }, rueda, h('i', { class: 'flecha' })), rueda };
}
const dadito = (tipo) => h('i', { class: `tb-dadito ${tipo}`, title: DADOS_TXT[tipo].nombre });

export function montar(root, { send, serverNow, visto = () => true, estrena, directo }) {
  const pinta = painter();
  const lienzo = h('canvas', { 'aria-hidden': 'true' });
  const capa = h('div', { class: 'tb-tags', 'aria-hidden': 'true' });
  const flota = h('div', { class: 'tb-flota', 'aria-hidden': 'true' });
  const alto = h('div', { class: 'tb-alto' });
  const tabla = h('aside', { class: 'tb-tabla' });
  const centro = h('div', { class: 'tb-centro', 'aria-live': 'polite' });
  const aviso = h('div', { class: 'tb-aviso', 'aria-live': 'polite' });
  const mando = h('div', { class: 'tb-mando' });
  const ruleta = hazRuleta();
  const trago = h('div', { class: 'tb-trago', 'aria-live': 'polite' });
  const via = h('div', { class: 'tb-via', 'aria-hidden': 'true' });
  // El mapa tarda unos segundos en montarse; mientras, que se vea que está en ello.
  const carga = h('div', { class: 'tb-carga', role: 'status' }, h('div', { class: 'tb-uvas', 'aria-hidden': 'true' }, ...Array.from({ length: 12 }, (_, i) => h('i', { style: `--i:${i}` }))), h('p', { class: 'grande' }, 'Montando el mapa'), h('p', {}, 'Colocando el pueblo, la playa y al caganer. Unos segundos.'));
  root.append(h('section', { class: 'tb' }, lienzo, carga, capa, flota, ruleta.el, alto, tabla, centro, trago, aviso, via, mando));

  let escena = null;
  let montado = false;
  let vivo = true;
  let st = null;
  let gente = [];
  let antes = 0;
  let cuadro = 0;
  let panel = 0;
  crearEscena(lienzo, capa).then((e) => { if (!vivo) return e.destruir(); escena = e; if (st) escena.ponGente(gente); })
    .catch((err) => { console.warn(err); carga.remove(); lienzo.replaceWith(h('p', { class: 'tb-sin3d' }, 'Este navegador no puede pintar el tablero en 3D. Prueba con Chrome y con la aceleración por hardware activada.')); });

  const quien = (id) => gente.find((p) => p.id === id);
  const nombre = (id) => quien(id)?.name ?? '';
  const cara = (id) => { const r = retrato(quien(id) ?? { color: '#fff3dc' }); r.classList.add('tb-cara'); return r; };

  /* ---------- Lo que pasa en cada instante ---------- */
  let turnoN = null; // turno que se está contando
  let hechos = 0; // avisos ya dados
  let pasos = 0;
  let giro = false;
  let sumas = {}; // uvas ya enseñadas de este turno
  let campanasYa = 0;
  let bebidos = {}; // tragos ya enseñados de este turno
  let bocadillo = null; // { hasta }

  function flotar(id, texto, clase) {
    if (!escena?.sitio(id)) return;
    const el = h('b', { class: `tb-mas ${clase}`, 'data-de': id }, texto);
    flota.append(el);
    setTimeout(() => el.remove(), 1600);
  }
  function anuncia(titulo, texto, ms, clase = '') {
    bocadillo = { hasta: performance.now() + ms };
    aviso.replaceChildren(h('div', { class: `ticket-wrap ${clase}` }, h('div', { class: 'ticket' }, h('h3', {}, titulo), texto && h('p', {}, texto))));
  }

  // «¡A beber!»: las caras de a quien le toca, bien grandes, durante unos segundos.
  let quitaTrago = null;
  function brinda(lista, salvados = [], ms = 3400) {
    clearTimeout(quitaTrago);
    if (!lista.length && !salvados.length) return trago.replaceChildren();
    if (lista.length) sound.glup(); else sound.ding();
    const muchos = lista.length > 3;
    trago.replaceChildren(h('div', { class: lista.length ? 'caja' : 'caja agua' },
      h('span', { class: 'copa', 'aria-hidden': 'true' }, lista.length ? '🍷' : '💧'),
      h('div', {}, h('h3', {}, lista.length ? '¡A beber!' : '¡Salvado por el agua!'),
        h('p', {}, lista.length ? lista.map(([id, n]) => h('span', {}, cara(id), !muchos && nombre(id), h('b', {}, `×${n}`))) : salvados.map((id) => h('span', {}, cara(id), nombre(id)))))));
    quitaTrago = setTimeout(() => trago.replaceChildren(), ms);
  }

  // La ruleta va por tiempo, no por fotogramas: si el PC se atraganta, acaba en su sitio igual.
  let porcion = -1;
  function giraRuleta(ms) {
    const i = st.turno ? st.turno.avisos.findIndex((a) => a.tipo === 'ruleta') : -1;
    const av = st.turno?.avisos[i]; const fin = st.turno?.avisos[i + 1]?.t ?? (av?.t ?? 0) + 5200;
    const on = Boolean(av) && ms >= av.t && ms < fin + 900;
    if (ruleta.el.hidden === on) { ruleta.el.hidden = !on; porcion = -1; }
    if (!on) return;
    const k = Math.min(1, (ms - av.t) / ((fin - av.t) * 0.8));
    const total = 360 * 6 - av.k * 45 + ((st.turno.n * 7) % 5 - 2) * 7;
    const giro2 = total * (1 - (1 - k) ** 3.4);
    ruleta.rueda.style.transform = `rotate(${giro2}deg)`;
    const p = Math.floor((giro2 + 22.5) / 45);
    if (p !== porcion) { if (porcion >= 0) sound.tic(); porcion = p; }
    ruleta.el.classList.toggle('parada', k >= 1);
  }

  // En qué casilla estaba la ficha justo antes de un aviso.
  const turnoPos = (t, av) => t.pasos.filter((p) => p.t <= av.t).at(-1)?.a ?? t.desde;
  function cuenta(av, t) {
    for (const [id, n] of Object.entries(av.uvas ?? {})) {
      if (!n) continue;
      sumas[id] = (sumas[id] ?? 0) + n;
      flotar(id, n > 0 ? `+${n}` : `−${-n}`, n > 0 ? 'bien' : 'mal');
    }
    const copas = Object.entries(av.tragos ?? {});
    for (const [id, n] of copas) bebidos[id] = (bebidos[id] ?? 0) + n;
    if (copas.length || av.salvados) setTimeout(() => { if (vivo && st.turno?.n === t.n) brinda(copas, av.salvados); }, 650);
    const yo = nombre(t.id);
    const total = Object.values(av.uvas ?? {}).reduce((a, b) => a + b, 0);
    ({
      oro() { sound.coin(); anuncia('Dado de oro', `${yo} gana ${uvasTxt(av.uvas[t.id])} solo por lanzar.`, 1300); },
      uva() { sound.coin(); },
      carbon() { sound.lose(); anuncia('Menos mil de aura', av.uvas[t.id] ? `Carbón: ${yo} pierde ${uvasTxt(-av.uvas[t.id])}.` : `Carbón, pero ${yo} se libra: no tenía uvas.`, 1500); },
      ladron() { sound.whoosh(); anuncia('¡Al ladrón!', `${yo} se lleva ${uvasTxt(av.uvas[t.id] ?? 0)} al pasar.`, 1400); },
      campana() { sound.gong(); sound.fanfare(); campanasYa += av.n; party(0.5); anuncia(av.n > 1 ? `¡${av.n} campanas!` : '¡Campana!', `${yo} paga ${uvasTxt(av.n * st.precio)} en la puerta.`, 2100, 'oro'); },
      pobre() { sound.boo(); anuncia('Hoy no se fía', `A ${yo} le ${av.faltan === 1 ? 'falta 1 uva' : `faltan ${av.faltan} uvas`} para la campana.`, 1100); },
      zona() { sound.fanfare(); anuncia(`${ZONAS[av.z].icono} ${ZONAS[av.z].nombre}`, ZONAS[av.z].que, 2200, 'zona'); },
      seis() { sound.ding(); anuncia('¡Six seven!', `${yo} saca un ${t.tirada.total}: 2 uvas de regalo.`, 1100, 'meme'); },
      retraso() { sound.boo(); anuncia('Tren con retraso', `Es la última estación. A ${yo} le devuelven el billete: 5 uvas.`, 1800); },
      campeando() { sound.coin(); anuncia('Ya está en la plaza', `${yo} espera las campanadas y picotea: ${uvasTxt(av.uvas[t.id])}.`, 1400); },
      llega() {
        campanasYa += av.n; sound.gong(); sound.fanfare(); party(av.primera ? 1.2 : 0.6);
        anuncia(av.primera ? '¡Llega a las campanadas!' : '¡A las campanadas!', `${yo} se lleva ${av.n === 1 ? '1 campana' : `${av.n} campanas`}.${av.primera ? ' ¡Que vienen los cuartos! Queda una sola ronda y todo vale el doble.' : ''}`, av.primera ? 4500 : 2500, 'oro');
      },
      dado() { sound.ding(); anuncia(`Dado: ${DADOS_TXT[av.dado].nombre}`, DADOS_TXT[av.dado].que, 2000); },
      tren() { sound.whoosh(); anuncia('¡Rodalies llega a la hora!', `Haced una foto, que no se repite. Próxima parada de ${yo}: ${ZONAS[Math.floor(av.a / 10)].nombre}.`, 1900); },
      reto() { sound.fanfare(); anuncia('🎤 ¡Reto!', `${yo} tiene el micro. Que alguien grabe.`, 1500, 'meme'); },
      ruleta() { sound.whoosh(); },
      meme() {
        const c = CASILLAS[av.en];
        const malo = total < 0 || av.tragos?.[t.id] || (av.a !== undefined && av.a < (turnoPos(t, av) ?? av.a));
        if (av.gratis) { campanasYa += 1; sound.fanfare(); party(0.6); } else if (malo) sound.lose(); else sound.ding();
        if (av.en === 'apagon') { sound.buzz(); setTimeout(() => sound.boom(), 420); }
        anuncia(av.titulo ?? `${c.icono} ${c.nombre}`, av.texto, 3900, !av.gratis && (malo || c.mala) ? 'meme mala' : 'meme');
      },
    })[av.tipo]?.();
    pintaTabla();
  }

  let sonadas = ''; // qué sonidos del minijuego se han dado ya
  let cuentaAtras = null;
  function ritmoMini(now) {
    const { mini, juego } = st;
    const falta = mini.t0 - now;
    const n = Math.ceil(falta / 1000);
    if (falta > 0 && n <= 3) {
      if (cuentaAtras !== n) { cuentaAtras = n; sound.count(false); centro.replaceChildren(h('b', { class: 'tb-cuenta letters' }, String(n))); }
    } else if (falta <= 0 && cuentaAtras !== 0) {
      cuentaAtras = 0; sound.count(true); sound.music(MUSICA_MINI[mini.id] ?? 'accion', 0.15);
      pinta(centro, ['ya', mini.t0], () => h('b', { class: 'tb-cuenta letters ya' }, '¡Ya!'));
      setTimeout(() => { if (cuentaAtras === 0 && centro.firstChild?.classList.contains('ya')) { pinta(centro, 'nada', () => null); if (vivo && st.fase === 'mini') pintaLetrero(); } }, 800);
    }
    if (falta > 0 || !juego) return;
    let clave = '';
    if (mini.id === 'uvas') { const k = juego.golpes.filter((g) => g <= now).length; clave = `u${k}`; if (clave !== sonadas && k) sound.gong(); }
    if (mini.id === 'luces' && juego.luces) { const i = Math.floor((now - juego.desde) / juego.ritmo); clave = `l${juego.desde}${i}`; if (clave !== sonadas && i >= 0 && i < juego.luces.length) sound.note(juego.luces[i]); }
    if (mini.id === 'petardo') { clave = juego.pum ? 'pum' : `t${Math.floor(now / 500)}`; if (clave !== sonadas) { if (juego.pum) sound.boom(); else sound.clack(0.8); } }
    if (mini.id === 'abuela') { clave = juego.mira; if (clave !== sonadas) { if (clave === 'si') { sound.buzz(); sound.music('nada', 0.04); } if (clave === 'no') sound.music('accion', 0.04); } }
    if (mini.id === 'brindis') { clave = `b${juego.k}${juego.palabra}`; if (clave !== sonadas && juego.palabra) { if (juego.buena) sound.ding(); else sound.clack(3); } }
    if (mini.id === 'cava') { clave = `c${juego.hechos.length}`; if (clave !== sonadas && juego.hechos.length) sound.pop(); }
    if (mini.id === 'cana') { const l = Object.values(juego.nivel); clave = `a${juego.ronda}${l.length}`; if (clave !== sonadas && l.length) { if (l.at(-1) > 1) sound.lose(); else sound.pop(); } }
    if (mini.id === 'patata') { clave = juego.pum ? `pum${juego.pum}` : juego.quien ? `p${juego.pases}${Math.floor((now - juego.desde) / 420)}` : 'nada'; if (clave !== sonadas) { if (juego.pum) { sound.boom(); brinda([[juego.pum, st.loca === 'barra' ? 2 : 1]], [], 2200); } else if (juego.quien) sound.clack(now - juego.desde < 420 ? 3 : 0.8); } }
    if (mini.id === 'votos') { clave = `v${juego.ronda}${juego.gana ? 'g' : juego.han.length}`; if (clave !== sonadas) { if (juego.gana) { sound.gong(); if (juego.gana.length) brinda(juego.gana.map((id) => [id, st.loca === 'barra' ? 2 : 1]), [], 2600); } else if (juego.han.length) sound.clack(1.5); else sound.ding(); } }
    if (mini.id === 'trola') { clave = `f${juego.ronda}${juego.verdad}${juego.han.length}`; if (clave !== sonadas) { if (juego.verdad !== null) { sound.count(true); if (Object.values(juego.dicho ?? {}).some((v) => v !== juego.verdad)) setTimeout(() => sound.cae(), 1150); } else if (juego.han.length) sound.clack(1.5); else sound.ding(); } }
    if (mini.id === 'topos') { clave = `z${JSON.stringify(juego.suma)}`; if (clave !== sonadas) sound.pop(); }
    if (clave) sonadas = clave;
  }

  function fotograma(t) {
    if (!vivo) return;
    cuadro = requestAnimationFrame(fotograma);
    if (document.body.classList.contains('con-video')) return; // el vídeo tapa el mapa: que descanse
    const dt = Math.min(0.1, (t - antes) / 1000); antes = t;
    if (!st) return;
    const now = serverNow();
    const { turno } = st;
    if (turno) {
      const ms = now - turno.t0;
      if (turnoN !== turno.n) { turnoN = turno.n; hechos = 0; pasos = 0; giro = false; sumas = {}; bebidos = {}; campanasYa = 0; pintaTabla(); }
      if (!giro && ms < 700) { giro = true; sound.clack(3); const de = quien(turno.id)?.aspecto; setTimeout(() => (de ? sound.firma(de.sonido) : sound.ding()), 560); }
      while (pasos < turno.pasos.length && turno.pasos[pasos].t <= ms) { if (ms - turno.pasos[pasos].t < 600) sound.step(pasos); pasos += 1; }
      while (hechos < turno.avisos.length && turno.avisos[hechos].t <= ms) { const av = turno.avisos[hechos++]; if (ms - av.t < 1500) cuenta(av, turno); }
    }
    giraRuleta(turno ? now - turno.t0 : -1);
    if (st.fase === 'mini') ritmoMini(now);
    if (st.fase === 'intro') paseo(now);
    if (turno) mueveVia(now - turno.t0);
    if (bocadillo && t > bocadillo.hasta) { bocadillo = null; aviso.replaceChildren(); }
    if (barra) { const r = Math.max(0, Math.min(1, (st.hasta - now) / barra.total)); barra.el.style.transform = `scaleX(${r})`; if (barra.num) { const s = String(Math.max(0, Math.ceil((st.hasta - now) / 1000))); if (barra.num.textContent !== s) barra.num.textContent = s; } }
    escena?.frame(st, now, dt, panel); if (escena && !montado) { montado = true; escena.calienta(); setTimeout(() => { carga.classList.add('fuera'); setTimeout(() => carga.remove(), 700); }, 250); }
    // Los «+3» acompañan a su ficha aunque se mueva la cámara.
    for (const el of flota.children) {
      const p = escena.sitio(el.dataset.de);
      if (p) { el.style.left = `${p[0]}px`; el.style.top = `${p[1]}px`; }
    }
  }
  cuadro = requestAnimationFrame(fotograma);

  /* ---------- El camino en pequeño: quién va por dónde ---------- */
  const pisa = (p) => `${1.2 + (p / st.meta) * 97.6}%`;
  function pintaVia() {
    via.hidden = !['dados', 'turno'].includes(st.fase);
    if (via.hidden) return;
    pinta(via, [st.turno?.id, Object.entries(st.j).map(([id, x]) => [id, x.pos]), gente.map((p) => p.aspecto)], () => {
      const juntos = {};
      return [h('div', { class: 'raya' }, ZONAS.map((z, i) => h('span', { style: `--c:${z.c1}` }, h('i', {}, z.icono), i === ZONAS.length - 1 ? h('i', { class: 'meta' }, '🔔') : null))),
        ...Object.entries(st.j).sort((a, b) => (a[0] === st.turno?.id) - (b[0] === st.turno?.id)).map(([id, x]) => { const n = (juntos[x.pos] = (juntos[x.pos] ?? -1) + 1); const c = cara(id); c.dataset.de = id; c.style.left = pisa(x.pos); c.style.setProperty('--x', `${(n % 5) * 9}px`); c.style.setProperty('--y', `${Math.floor(n / 5) * -13}px`); if (id === st.turno?.id) c.classList.add('va'); return c; })];
    });
  }
  // La cabecita avanza a la vez que la ficha.
  function mueveVia(ms) {
    const { turno } = st;
    const c = via.querySelector('.va'); if (!c) return;
    let p = turno.desde; for (const x of turno.pasos) if (x.t <= ms) p = x.a;
    for (const a of turno.avisos) if (a.a !== undefined && ms >= a.t + 2100 - (a.tipo === 'tren' ? 1300 : 0)) { p = a.a; for (const [quien, donde] of Object.entries(a.otros ?? {})) { const o = [...via.children].find((e) => e.dataset.de === quien); if (o) o.style.left = pisa(donde); } }
    const sitio = pisa(p); if (c.style.left !== sitio) c.style.left = sitio;
  }
  // En el paseo del principio, el nombre de cada zona cuando la cámara pasa por ella.
  function paseo(now) {
    const k = 1 - (st.hasta - now) / 15_000;
    const s = st.meta + (st.desde - st.meta) * (() => { const q = Math.min(1, Math.max(0, (k - 0.18) / 0.72)); return q * q * (3 - 2 * q); })();
    const z = k < 0.16 ? -1 : Math.floor(Math.min(st.meta, s) / 10);
    pinta(centro, ['paseo', z], () => {
      if (z >= 0) sound.whoosh();
      return h('div', { class: 'tb-paseo' }, z < 0 ? [h('h2', { class: 'letters' }, 'La Ruta de las Uvas'), h('p', {}, 'De casa de la abuela a las campanadas de Barcelona, y con lo puesto')]
        : [h('h2', { class: 'letters' }, z === ZONAS.length - 1 ? 'Barcelona: la meta' : ZONAS[z].nombre), h('p', {}, k > 0.9 ? 'Y se sale desde aquí. ¡Suerte!' : ZONAS[z].que)]);
    });
  }

  /* ---------- Marcador ---------- */
  function pintaTabla() {
    if (!st.j || st.fase === 'fin') { panel = st.j ? Math.min(500, Math.max(300, innerWidth * 0.26)) : 0; tabla.hidden = true; return; }
    const hay = !['intro', 'explica', 'mini', 'resultado'].includes(st.fase);
    tabla.hidden = !hay;
    const suma = (id) => (st.turno ? sumas[id] ?? 0 : 0);
    const filas = Object.entries(st.j).map(([id, x]) => ({ id, uvas: x.uvas + suma(id), campanas: x.campanas + (st.turno?.id === id ? campanasYa : 0), dados: x.dados, tirada: x.tirada, tragos: x.tragos + (st.turno ? bebidos[id] ?? 0 : 0), agua: x.agua, racha: x.racha }))
      .sort((a, b) => b.campanas - a.campanas || b.uvas - a.uvas);
    const dados = st.fase === 'dados';
    pinta(tabla, [filas, gente.map((p) => [p.name, p.aspecto, p.online]), st.turno?.id, dados], () => h('ol', {}, filas.map((f) =>
      h('li', { class: `${st.turno?.id === f.id ? 'mueve' : ''} ${quien(f.id)?.online ? '' : 'off'}` },
        cara(f.id),
        h('span', { class: 'n' }, nombre(f.id), h('small', {}, f.dados.map(dadito), f.tragos > 0 && h('em', { title: 'Tragos' }, `🍷${f.tragos}`), f.agua > 0 && h('em', { title: 'Vaso de agua: libra de un trago' }, '💧'), f.racha > 1 && h('em', { title: 'Minijuegos ganados seguidos' }, `🔥${f.racha}`))),
        dados && f.tirada ? h('b', { class: `tb-num ${f.tirada.dado}` }, String(f.tirada.total)) : null,
        h('span', { class: 'v campanas' }, h('em', {}, '🔔'), String(f.campanas)),
        h('span', { class: 'v' }, uva(), String(f.uvas))))));
    panel = hay ? tabla.offsetWidth + 20 : 0;
  }

  /* ---------- Cartelería de cada fase ---------- */
  let barra = null; // { el, num, total }
  function tiempo(total, conNumero) {
    const el = h('i');
    const num = conNumero ? h('b', { class: 'digits' }) : null;
    barra = { el, num, total };
    return h('span', { class: 'tb-tiempo' }, num, h('span', {}, el));
  }

  function pintaAlto() {
    const datos = [st.fase, st.ronda, st.loca, st.pausa, st.mini?.id, st.mini?.t0, st.hasta === null, st.fase === 'dados' && Object.values(st.j).filter((x) => !x.tirada).length];
    // El título solo entra dando un salto al cambiar de fase, no cada vez que alguien lanza.
    pinta(alto, datos, () => {
      const clave = `${st.fase}${st.ronda}`;
      alto.classList.toggle('entra', alto.dataset.clave !== clave);
      alto.dataset.clave = clave;
      barra = null;
      if (st.fase === 'dados') {
        const faltan = Object.values(st.j).filter((x) => !x.tirada).length;
        return [h('p', { class: 'tb-ronda' }, st.ultima ? '¡Última ronda! Todo vale el doble' : `Ronda ${st.ronda}`),
          h('h2', { class: 'letters' }, st.pausa ? 'En pausa' : faltan ? '¡A lanzar el dado!' : '¡Allá vamos!'),
          !st.pausa && faltan > 0 && h('div', { class: 'tb-linea' }, h('span', {}, faltan === 1 ? 'Falta 1 persona' : `Faltan ${faltan} personas`), tiempo(st.loca ? 28_500 : 25_000, true)),
          st.loca && h('p', { class: 'tb-loca' }, h('b', {}, `${LOCAS_TXT[st.loca].icono} ${LOCAS_TXT[st.loca].nombre}`), h('span', {}, LOCAS_TXT[st.loca].que)),
          st.empuje.length > 0 && h('p', { class: 'tb-empuje' }, `Dado extra para quien va por detrás: ${juntar(st.empuje.map(nombre))}`)];
      }
      if (st.fase === 'turno' || st.fase === 'reto') return h('p', { class: 'tb-ronda' }, st.ultima ? '¡Última ronda! Todo vale el doble' : `Ronda ${st.ronda}${st.loca ? ` · ${LOCAS_TXT[st.loca].icono} ${LOCAS_TXT[st.loca].nombre}` : ''}`);
      if (st.fase === 'mini' && ['votos', 'trola'].includes(st.mini.id)) return null; // la frase ocupa todo lo de arriba
      if (st.fase === 'mini') return [h('h2', { class: 'letters menor' }, JUEGOS_TXT[st.mini.id].nombre), !['petardo', 'luces', 'brindis', 'patata', 'votos', 'trola'].includes(st.mini.id) && h('div', { class: 'tb-linea' }, tiempo(st.hasta - st.mini.t0, false))];
      if (st.fase === 'premios') return h('h2', { class: 'letters' }, 'El recuento final');
      if (st.fase === 'fin') { const g = st.fin.filter((f) => f.puesto === 1).map((f) => nombre(f.id)); return [h('h2', { class: 'letters' }, `¡${g.length > 1 ? 'Ganan' : 'Gana'} ${juntar(g)}!`), h('p', { class: 'tb-ronda' }, 'El podio suma 5, 3 y 2 puntos en la clasificación')]; }
      return null;
    });
    if (!['dados', 'mini', 'reto'].includes(st.fase)) barra = null;
  }

  // El texto grande que va cambiando durante algunos minijuegos.
  function pintaLetrero() {
    const { juego, mini } = st;
    if (st.fase !== 'mini' || !juego || serverNow() < mini.t0) return;
    const textos = {
      brindis: () => juego.palabra && h('b', { class: `tb-palabra letters ${juego.buena ? 'buena' : ''}` }, juego.palabra),
      luces: () => h('p', { class: 'tb-orden' }, { mira: 'Mirad las luces…', repite: '¡Ahora vosotros!', espera: juego.fuera.length === Object.keys(juego.van).length ? '' : '¡Atentos!' }[juego.fase]),
      contar: () => juego.abierto && h('p', { class: 'tb-orden' }, '¿Cuántas uvas había?'),
      abuela: () => juego.mira === 'si' && h('p', { class: 'tb-orden rojo' }, '¡Quietos!'),
      petardo: () => juego.pum && h('b', { class: 'tb-palabra letters buena' }, '¡PUM!'),
      cana: () => juego.abierto && h('p', { class: 'tb-orden' }, juego.ronda === juego.rondas ? 'La última, a ciegas: en el móvil no se ve' : `Caña ${juego.ronda} de ${juego.rondas}: hasta la raya`),
      patata: () => (juego.pum ? h('b', { class: 'tb-palabra letters buena' }, '¡PUM!') : juego.quien && h('p', { class: 'tb-orden' }, juego.vivos.length === 2 ? '¡La final!' : 'Pasadlo, ¡que quema!')),
      votos: () => juego.frase && h('div', { class: `ticket-wrap tb-frase${juego.gana ? ' quieto' : ''}` }, h('div', { class: 'ticket' }, h('p', { class: 'tb-antetitulo' }, `Pregunta ${juego.ronda} de ${juego.rondas}`), h('h3', {}, `¿Quién es más probable que ${juego.frase}?`), juego.gana && h('p', { class: 'grande' }, juego.gana.length ? `La sala lo tiene claro: ${juntar(juego.gana.map(nombre))}` : 'No ha votado nadie. Qué diplomacia.'))),
      trola: () => juego.frase && h('div', { class: `ticket-wrap tb-frase${juego.verdad === null ? '' : ' quieto'}` }, h('div', { class: 'ticket' }, h('p', { class: 'tb-antetitulo' }, `Frase ${juego.ronda} de ${juego.rondas}`), h('h3', {}, juego.frase),
        juego.verdad === null ? h('span', { class: 'tb-gasta' }, h('i', { style: `animation-duration:${juego.tiempo}ms;animation-delay:${Math.min(0, juego.desde - serverNow())}ms` })) : [h('b', { class: `tb-sello ${juego.verdad ? 'verdad' : 'trola'}` }, juego.verdad ? '¡Verdad!' : '¡Trola!'), h('p', { class: 'grande' }, juego.x)])),
    };
    if (!textos[mini.id]) return;
    const clave = [mini.t0, juego.k, juego.palabra, juego.fase, juego.abierto, juego.mira === 'si', juego.pum, juego.ronda, juego.verdad, juego.gana, mini.id === 'patata' && [juego.quien !== null, juego.vivos.length === 2]];
    pinta(centro, clave, textos[mini.id]);
  }

  // El reto en grande: quién, qué, cuánto queda y qué opina el jurado.
  let retoVisto = '';
  function pintaReto() {
    const r = st.reto; const votos = Object.entries(st.votos ?? {});
    pinta(centro, ['reto', r, votos], () => {
      const paso = `${r.n}${r.estado}`; const nuevo = paso !== retoVisto; retoVisto = paso;
      if (nuevo) {
        sound.music(r.estado === 'hace' ? 'charla' : null);
        if (r.estado === 'elige') sound.gong();
        if (r.estado === 'bien') { sound.fanfare(); party(0.9); setTimeout(() => flotar(r.id, `+${r.uvas}`, 'bien'), 250); }
        if (r.estado === 'mal' || r.estado === 'pasa') { sound.boo(); setTimeout(() => brinda(r.beben ? [[r.id, r.beben]] : [], r.beben ? [] : [r.id]), 700); }
      }
      if (r.estado === 'elige') sonadas = '';
      const reloj = r.estado === 'elige' ? tiempo(14_000, true) : r.estado === 'hace' ? tiempo(r.s * 1000 + 8000, true) : null;
      const yo = nombre(r.id);
      return h('div', { class: `ticket-wrap tb-reto ${r.estado}${nuevo ? '' : ' quieto'}` }, h('div', { class: 'ticket' },
        h('p', { class: 'tb-antetitulo' }, cara(r.id), `Reto para ${yo}`),
        h('h2', {}, r.texto),
        r.estado === 'elige' && [h('p', { class: 'grande' }, `¿Lo haces o te bebes ${tragosTxt(r.tragos)}? Si sale bien, ${uvasTxt(r.uvas)} y un dado especial.`), reloj],
        r.estado === 'hace' && [h('p', { class: 'grande' }, votos.length ? null : 'El resto vota en el móvil si vale.'), votos.length > 0 && h('p', { class: 'jurado' }, votos.map(([id, v]) => h('span', {}, cara(id), v ? '👍' : '👎'))), reloj],
        r.estado === 'bien' && h('b', { class: 'tb-sello verdad' }, '¡Superado!'),
        r.estado === 'mal' && h('b', { class: 'tb-sello trola' }, 'El jurado dice que no'),
        r.estado === 'pasa' && h('b', { class: 'tb-sello trola' }, '¡Se raja!')));
    });
  }

  function pintaCentro() {
    const { fase, mini } = st;
    if (fase === 'mini') return pintaLetrero();
    if (fase === 'intro') return;
    if (fase === 'reto') return pintaReto();
    pinta(centro, [fase, mini?.id, st.listos, st.resultado, st.premios, st.fin, gente.map((p) => [p.name, p.aspecto, p.online]), fase === 'espera' && gente.length], () => {
      if (fase === 'explica') {
        const t = JUEGOS_TXT[mini.id];
        const on = gente.filter((p) => p.online);
        return h('div', { class: 'ticket-wrap tb-explica' }, h('div', { class: 'ticket' },
          h('p', { class: 'tb-antetitulo' }, mini.ensayo ? 'Ensayo de minijuego' : 'Minijuego'),
          h('h2', {}, t.nombre), h('p', { class: 'grande' }, t.que), h('p', { class: 'como' }, h('strong', {}, 'En el móvil: '), t.como),
          h('p', { class: 'chips' }, on.map((p) => h('span', { class: st.listos.includes(p.id) ? 'chip listo' : 'chip' }, cara(p.id), p.name)))));
      }
      if (fase === 'resultado') return resultados();
      if (fase === 'premios') {
        const p = st.premios.at(-1);
        if (!p) return h('p', { class: 'tb-orden' }, 'Antes del podio, faltan unos premios…');
        return h('div', { class: 'ticket-wrap tb-premio' }, h('div', { class: 'ticket' }, h('p', { class: 'tb-antetitulo' }, PREMIOS_TXT[p.tipo]), h('h2', {}, p.n ? 'Se cambian las uvas' : juntar(p.ids.map(nombre))), p.n ? h('ul', { class: 'tb-cambio' }, p.ids.map((id) => h('li', {}, cara(id), nombre(id), h('b', {}, `+${p.n[id]} 🔔`)))) : h('p', { class: 'grande' }, `${p.ids.length > 1 ? 'Se llevan' : 'Se lleva'} una campana extra 🔔`)));
      }
      if (fase === 'fin') return h('ol', { class: 'tb-final' }, st.fin.map((f) => h('li', { class: f.puesto === 1 ? 'oro' : '' }, h('b', { class: 'digits' }, `${f.puesto}.º`), cara(f.id), h('span', { class: 'n' }, nombre(f.id)), h('span', { class: 'v' }, `🔔 ${st.j[f.id].campanas}`), h('span', { class: 'v' }, uva(), String(st.j[f.id].uvas)), h('span', { class: 'p' }, f.puntos ? `+${f.puntos}` : ''))));
      return null;
    });
  }

  function resultados() {
    const { lista, final, doble, ensayo, id } = st.resultado;
    const primeros = lista.filter((r) => r.puesto === 1);
    const nadie = !primeros.length;
    return h('div', { class: 'ticket-wrap tb-resultado' }, h('div', { class: 'ticket' },
      h('p', { class: 'tb-antetitulo' }, doble ? 'Última ronda: premio doble' : JUEGOS_TXT[id].nombre),
      h('h2', {}, nadie ? 'Nadie ha jugado…' : id === 'cuerda' ? (primeros.length === lista.length ? '¡Empate!' : `¡Ganan ${juntar(primeros.map((r) => nombre(r.id)))}!`) : `¡${primeros.length > 1 ? 'Ganan' : 'Gana'} ${juntar(primeros.map((r) => nombre(r.id)))}!`),
      final?.solucion !== undefined && h('p', { class: 'grande' }, `Había ${final.solucion} racimos.`),
      !ensayo && !nadie && h('p', { class: 'grande' }, primeros.length > 1 ? 'Y reparten un trago cada uno.' : 'Y reparte un trago a quien quiera.'),
      !ensayo && h('ol', {}, lista.map((r) => h('li', {}, h('b', { class: 'digits' }, r.puesto ? `${r.puesto}.º` : '–'), cara(r.id), h('span', { class: 'n' }, nombre(r.id)), r.racha && h('span', { class: 'extra', title: 'Seguidos' }, `🔥${r.racha}`), r.tragos && h('span', { class: 'extra' }, `🍷×${r.tragos}`), r.agua && h('span', { class: 'extra' }, '💧'), h('span', { class: 'v' }, r.uvas ? `+${r.uvas}` : '0', uva()))))));
  }

  /* ---------- Mandos de Marc ---------- */
  let desde = 20;
  const empezar = () => send({ type: 'empezar', desde });
  let ensayando = false;
  function pintaMando() {
    const { fase } = st;
    const saltar = (texto) => h('button', { onclick: () => send({ type: 'saltar' }) }, texto);
    pinta(mando, [visto(), fase, st.reto?.estado, st.pausa, gente.length, desde, ensayando, st.mini?.ensayo], () => {
      mando.className = `tb-mando ${fase}`;
      if (fase === 'espera') {
        const faltan = 2 - gente.length;
        return ensayando ? h('div', { class: 'tb-ensayos' }, h('h3', {}, 'Probar un minijuego'), h('div', { class: 'row' }, st.minijuegos.map((m) => h('button', { disabled: gente.length < m.min, onclick: () => send({ type: 'ensayo', mini: m.id }) }, JUEGOS_TXT[m.id].nombre))),
          h('p', { class: 'muted' }, 'Son de prueba: no dan uvas ni puntos.'), h('button', { class: 'quiet', onclick: () => { ensayando = false; pintaMando(); } }, 'Volver'))
          : [h('div', { class: 'tb-opciones', role: 'group', 'aria-label': 'Desde dónde se sale' }, st.opciones.map((n) => h('button', { class: n === desde ? 'gold' : '', 'aria-pressed': String(n === desde), onclick: () => { desde = n; pintaMando(); } }, { 0: 'Viaje entero', 20: 'Desde la Festa Major', 50: 'Desde el museo' }[n], h('small', {}, { 50: 'unos 15 min', 20: 'unos 25 min', 0: 'unos 40 min' }[n])))),
            h('div', { class: 'row' }, h('button', { class: 'primary grande', disabled: faltan > 0, onclick: () => (visto() ? empezar() : estrena(empezar)) }, faltan > 0 ? 'Hacen falta 2 personas' : '¡Empezar!'),
              !visto() && h('button', { class: 'quiet', disabled: faltan > 0, onclick: () => { directo(); empezar(); } }, 'Empezar sin vídeo'),
              h('button', { disabled: gente.length < 1, onclick: () => { ensayando = true; pintaMando(); } }, 'Probar minijuegos'))];
      }
      if (fase === 'intro') return h('button', { class: 'quiet', onclick: () => send({ type: 'saltar' }) }, 'Saltar el paseo');
      if (fase === 'dados') return [saltar('Lanzar por los que faltan'), h('button', { class: 'quiet', onclick: () => send({ type: 'pausa', on: !st.pausa }) }, st.pausa ? 'Seguir' : 'Pausa')];
      if (fase === 'turno') return h('button', { class: 'quiet', onclick: () => send({ type: 'saltar' }) }, 'Saltar turno');
      if (fase === 'reto') return ['elige', 'hace'].includes(st.reto.estado) && h('button', { class: 'quiet', onclick: () => send({ type: 'saltar' }) }, st.reto.estado === 'elige' ? 'Pasa del reto: que beba' : 'Cerrar la votación');
      if (fase === 'explica') return h('button', { class: 'primary', onclick: () => send({ type: 'saltar' }) }, 'Empezar ya');
      if (fase === 'resultado' || fase === 'premios') return saltar('Seguir');
      if (fase === 'fin') return h('button', { class: 'primary', onclick: () => send({ type: 'volver' }) }, 'Otra partida');
      return null;
    });
  }

  let fase = null;
  return {
    update(estado, jugadores) {
      st = estado; gente = jugadores;
      escena?.ponGente(gente);
      if (fase !== st.fase) {
        const vieja = fase; fase = st.fase;
        root.firstChild.dataset.fase = fase;
        if (fase !== 'turno') { bocadillo = null; aviso.replaceChildren(); }
        if (fase !== 'mini') { sound.music(null); cuentaAtras = null; }
        musica.capa('juego', fase === 'fin' || fase === 'premios' ? 'final' : fase === 'espera' ? 'menu' : 'mapa');
        if (fase === 'explica' || fase === 'dados') brinda([]);
        if (fase === 'resultado') { const b = st.resultado.lista.filter((r) => r.tragos).map((r) => [r.id, r.tragos]); if (vieja && b.length) setTimeout(() => sound.glup(), 1500); }
        if (fase === 'mini') { sonadas = ''; pinta(centro, 'cuenta', () => null); }
        if (vieja) {
          if (fase === 'resultado') { sound.fanfare(); party(0.6); }
          if (fase === 'fin') { sound.fanfare(); bigParty(); const gana = quien(st.fin[0]?.id)?.aspecto; if (gana) { setTimeout(() => sound.firma(gana.sonido), 1100); if (gana.grito) setTimeout(() => sound.say(gana.grito), 2400); } }
          if (fase === 'explica') sound.ding();
          if (fase === 'dados') {
            sound.gong();
            const l = LOCAS_TXT[st.loca];
            if (l) { setTimeout(() => { sound.fanfare(); party(0.5); }, 350); anuncia(`${l.icono} ${l.nombre}`, l.que, 4200, 'zona loca'); if (st.loca === 'lluvia') setTimeout(() => { sound.coin(); for (const id of Object.keys(st.j ?? {})) flotar(id, '+5', 'bien'); }, 900); }
          }
          ensayando = ensayando && fase !== 'dados';
        }
      }
      pintaTabla(); pintaAlto(); pintaCentro(); pintaMando(); pintaVia();
    },
    unmount() { vivo = false; cancelAnimationFrame(cuadro); clearTimeout(quitaTrago); sound.music(null); musica.capa('juego', null); escena?.destruir(); },
  };
}
