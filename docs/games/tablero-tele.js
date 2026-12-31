// Lo que se ve en el PC: el tablero en 3D y, encima, marcador, avisos y resultados.
import { h, painter } from '../dom.js';
import { bigParty, party } from '../fiesta.js';
import { bulbs } from '../luces.js';
import { retrato } from '../retrato.js';
import { musica } from '../musica.js';
import { sound } from '../sonido.js';
import { crearEscena } from './tablero-3d.js';
import { CASILLAS, COSAS_TXT, DADOS_TXT, JUEGOS_TXT, LOCAS_TXT, PREMIOS_TXT, RULETA, ZONAS, juntar, tragosTxt, uvasTxt, viajeDe } from './tablero-datos.js';

// Los que van a golpe de sonido se juegan sin música; en los que se habla, bajita.
const MUSICA_MINI = { uvas: 'suave', luces: 'suave', votos: 'charla', trola: 'charla' };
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
  function anuncia(titulo, texto, ms, clase = '', id = null) {
    bocadillo = { hasta: performance.now() + ms };
    aviso.replaceChildren(h('div', { class: `ticket-wrap ${clase}` }, h('div', { class: 'ticket' }, h('h3', {}, id && cara(id), titulo), texto && h('p', {}, texto))));
  }
  // Jaime lo explica las primeras veces; luego ya os lo sabéis.
  const di = (k, veces = 1) => sound.jaime(k, { veces });
  // Lo corto lo canta siempre, sin atosigar.
  const canta = (k, cada = 6000) => sound.jaime(k, { cada });
  // Lo que le pasó a cada persona en su último turno: se queda escrito en el marcador.
  let notas = {};
  // Lo primero del turno: a quién le toca y qué ha sacado.
  function presenta(t) {
    const { dado, caras, total, media, mas } = t.tirada;
    const como = [dado !== 'normal' && `con el dado ${DADOS_TXT[dado].nombre.toLowerCase()}${caras.length > 1 ? ` (${caras.join(' + ')})` : ''}`, media && 'con resaca, la mitad', mas && `con el modo turbo, ${mas} más`].filter(Boolean).join(', ');
    const plaza = t.desde === st.meta;
    const hasta = Math.min(t.pasos[0]?.t ?? Infinity, t.avisos[0]?.t ?? Infinity) - 150;
    anuncia(`Turno de ${nombre(t.id)}`, `Ha sacado un ${total}${como ? ` ${como}` : ''}. ${plaza ? 'Ya está en la plaza: son uvas.' : `Avanza ${total === 1 ? '1 casilla' : `${total} casillas`}.`}`, hasta - (serverNow() - t.t0), 'turno', t.id);
  }

  // «¡A beber!»: las caras de a quien le toca, bien grandes, durante unos segundos.
  let quitaTrago = null;
  function brinda(lista, salvados = [], ms = 3400) {
    clearTimeout(quitaTrago);
    if (!lista.length && !salvados.length) return trago.replaceChildren();
    if (lista.length) sound.glup(); else sound.ding();
    canta(lista.length ? 'beber' : 'agua');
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
    if (copas.length || av.salvados) setTimeout(() => { if (vivo && st.turno?.n === t.n) brinda(copas, av.salvados, Math.max(3400, av.ms - 900)); }, 650);
    const yo = nombre(t.id);
    const ms = av.ms - 150;
    const total = Object.values(av.uvas ?? {}).reduce((a, b) => a + b, 0);
    ({
      oro() { sound.coin(); anuncia('Dado de oro', `${yo} gana ${uvasTxt(av.uvas[t.id])} solo por lanzar.`, ms); },
      uva() { sound.coin(); anuncia('Uvas', av.lleno ? `${yo} ya lleva 3 dados: gana ${uvasTxt(av.uvas[t.id])}.` : `${yo} gana ${uvasTxt(av.uvas[t.id])}.`, ms, 'bien'); },
      carbon() { sound.lose(); if (av.uvas[t.id] === -3) canta('carbon'); else di('quitan', 2); anuncia('Menos mil de aura', av.uvas[t.id] ? `Carbón: ${yo} pierde ${uvasTxt(-av.uvas[t.id])}.` : `Carbón, pero ${yo} se libra: no tenía uvas.`, ms); },
      ladron() { sound.whoosh(); canta('ladron'); anuncia('¡Al ladrón!', `${yo} se lleva ${uvasTxt(av.uvas[t.id] ?? 0)} al pasar.`, ms); },
      campana() { sound.gong(); sound.fanfare(); campanasYa += av.n; party(0.5); canta(av.n === 2 ? 'dosCampanas' : 'campana'); if (!di('puerta')) di('piso'); anuncia(av.n > 1 ? `¡${av.n} campanas!` : '¡Campana!', `${yo} paga ${uvasTxt(av.n * st.precio)} en la puerta.`, ms, 'oro'); },
      pobre() { sound.boo(); canta('noSeFia'); di('dinero'); anuncia('Hoy no se fía', `A ${yo} le ${av.faltan === 1 ? 'falta 1 uva' : `faltan ${av.faltan} uvas`} para la campana.`, ms); },
      zona() { sound.fanfare(); anuncia(`${ZONAS[av.z].icono} ${ZONAS[av.z].nombre}`, ZONAS[av.z].que, ms, 'zona'); },
      seis() { sound.ding(); di('seisSiete', 4); anuncia('¡Six seven!', `${yo} saca un ${t.tirada.total}: 2 uvas de regalo.`, ms, 'meme'); },
      retraso() { sound.boo(); anuncia('Tren con retraso', `Es la última estación. A ${yo} le devuelven el billete: 5 uvas.`, ms); },
      campeando() { sound.coin(); anuncia('Ya está en la plaza', `${yo} espera las campanadas y picotea: ${uvasTxt(av.uvas[t.id])}.`, ms); },
      llega() {
        canta('yaEstaAqui'); if (av.primera) setTimeout(() => di('tresCampanas'), 700);
        campanasYa += av.n; sound.gong(); sound.fanfare(); party(av.primera ? 1.2 : 0.6);
        anuncia(av.primera ? '¡Llega a las campanadas!' : '¡A las campanadas!', `${yo} se lleva ${av.n === 1 ? '1 campana' : `${av.n} campanas`}.${av.primera ? ' ¡Que vienen los cuartos! Queda una sola ronda y todo vale el doble.' : ''}`, ms, 'oro');
      },
      dado() { sound.ding(); anuncia(`Dado: ${DADOS_TXT[av.dado].nombre}`, `${yo} se guarda un dado especial. ${DADOS_TXT[av.dado].que}`, ms); },
      tren() { sound.whoosh(); canta('rodaliesHora'); di('trenes', 2); anuncia('¡Rodalies llega a la hora!', `Haced una foto, que no se repite. Próxima parada de ${yo}: ${ZONAS[Math.floor(av.a / 10)].nombre}.`, ms); },
      reto() { sound.fanfare(); anuncia('🎤 ¡Reto!', `${yo} tiene el micro. Que alguien grabe.`, ms, 'meme'); },
      ruleta() { sound.whoosh(); canta('ruleta'); },
      meme() {
        const c = CASILLAS[av.en];
        const recula = av.a !== undefined && av.a < (turnoPos(t, av) ?? av.a);
        const malo = total < 0 || av.tragos?.[t.id] || recula;
        if (av.gratis) { /* esa se celebra sola */ } else if (av.otros && av.aire) di('cambian', 2); else if (malo || c.mala) { if (!di('rayas')) { if (recula) di('atras', 2); else if (total < 0) di('quitan', 2); } }
        if (av.gratis) { campanasYa += 1; sound.fanfare(); party(0.6); } else if (malo) sound.lose(); else sound.ding();
        if (av.en === 'apagon') { sound.buzz(); setTimeout(() => sound.boom(), 420); }
        anuncia(av.titulo ?? `${c.icono} ${c.nombre}`, av.texto, ms, !av.gratis && (malo || c.mala) ? 'meme mala' : 'meme');
      },
    })[av.tipo]?.();
    const c = CASILLAS[av.en ?? av.tipo];
    const nota = { campana: '🔔 Compra campana', pobre: '🔔 Sin uvas para la campana', llega: '🏁 Ha llegado', campeando: '🍇 Picotea en la plaza', retraso: '⏳ Tren con retraso', reto: '🎤 Le toca un reto', uva: '🍇 Uvas', carbon: '🪨 Carbón' }[av.tipo] ?? (c && `${c.icono} ${av.titulo ?? c.nombre}`);
    if (nota) notas[t.id] = nota;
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
    if (mini.id === 'uvas') { const k = juego.golpes.filter((g) => g <= now).length; const otra = k === 12 && now > juego.golpes[11] + 900; clave = `u${k}${otra}`; if (clave !== sonadas) { if (otra) sound.aviso(); else if (k) sound.gong(); setTimeout(() => { if (vivo && st.fase === 'mini') pintaLetrero(); }, 0); } }
    if (mini.id === 'luces' && juego.luces) { const i = Math.floor((now - juego.desde) / juego.ritmo); clave = `l${juego.desde}${i}`; if (clave !== sonadas && i >= 0 && i < juego.luces.length) sound.note(juego.luces[i]); }
    if (mini.id === 'petardo') { clave = juego.pum ? `pum${juego.ronda}` : now < juego.desde ? `ya${juego.ronda}` : `t${Math.floor(now / 500)}`; if (clave !== sonadas) { if (juego.pum) sound.boom(); else if (now < juego.desde) sound.aviso(); else sound.clack(0.8); } }
    if (mini.id === 'contar') { clave = `n${juego.ronda}${juego.abierto}${juego.solucion}${juego.dichos.length}`; if (clave !== sonadas) { if (juego.solucion !== null) { sound.count(true); if (Object.values(juego.dicho).includes(juego.solucion)) setTimeout(() => sound.bien(), 500); else setTimeout(() => sound.cae(), 500); } else if (juego.abierto && !juego.dichos.length) sound.ding(); else if (juego.abierto) sound.clack(1.5); else sound.whoosh(); } }
    if (mini.id === 'rifa') { clave = `r${juego.ronda}${juego.abierto}${juego.dichos.length}`; if (clave !== sonadas) { if (!juego.abierto) { const l = Object.values(juego.dicho ?? {}); if (!juego.dicho) sound.aviso(); else if (l.some((n) => l.filter((x) => x === n).length === 1)) { sound.gong(); sound.coin(); } else sound.boo(); } else if (juego.dichos.length) sound.clack(1.5); else sound.ding(); } }
    if (mini.id === 'cuerda') { clave = `q${juego.ronda}${juego.tira}`; if (clave !== sonadas) { if (juego.tira) sound.count(true); else sound.fanfare(); } }
    if (mini.id === 'abuela') { clave = juego.mira; if (clave !== sonadas) { if (clave === 'si') { sound.buzz(); sound.music('nada', 0.04); } if (clave === 'no') sound.music('accion', 0.04); } }
    if (mini.id === 'brindis') { clave = `b${juego.k}${juego.palabra}`; if (clave !== sonadas && juego.palabra) { if (juego.buena) sound.ding(); else sound.clack(3); } }
    if (mini.id === 'cava') { clave = `c${juego.hechos.length}${juego.calma}`; if (clave !== sonadas) { if (juego.calma === 'si' && !sonadas.endsWith('si')) { sound.buzz(); sound.music('nada', 0.04); } else if (juego.calma === 'avisa' && !sonadas.endsWith('avisa')) sound.aviso(); else if (juego.calma === 'no' && sonadas.endsWith('si')) sound.music('accion', 0.04); if (sonadas && !sonadas.startsWith(`c${juego.hechos.length}`)) sound.pop(); } }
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
      if (turnoN !== turno.n) { turnoN = turno.n; hechos = 0; pasos = 0; giro = false; sumas = {}; bebidos = {}; campanasYa = 0; delete notas[turno.id]; pintaTabla(); if (ms < 900) { presenta(turno); setTimeout(() => di('andaSola'), 900); } }
      if (!giro && ms < 700) { giro = true; sound.clack(3); const de = quien(turno.id)?.aspecto; setTimeout(() => (de ? sound.firma(de.sonido) : sound.ding()), 560); }
      while (pasos < turno.pasos.length && turno.pasos[pasos].t <= ms) { if (ms - turno.pasos[pasos].t < 600) sound.step(pasos); pasos += 1; }
      while (hechos < turno.avisos.length && turno.avisos[hechos].t <= ms) { const av = turno.avisos[hechos++]; if (ms - av.t < 1500) cuenta(av, turno); }
    }
    giraRuleta(turno ? now - turno.t0 : -1);
    if (st.fase === 'mini') ritmoMini(now);
    if (st.fase === 'intro') paseo(now);
    if (turno) mueveVia(now - turno.t0);
    if (bocadillo && t > bocadillo.hasta) { bocadillo = null; aviso.replaceChildren(); }
    if (barra) { const r = Math.max(0, Math.min(1, (st.hasta - now) / barra.total)); (barra.el._es ?? barra.el).style.transform = `scaleX(${r})`; if (barra.num) { const num = barra.num._es ?? barra.num; const s = String(Math.max(0, Math.ceil((st.hasta - now) / 1000))); if (num.textContent !== s) num.textContent = s; } }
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
    const va = st.turno?.id ?? st.toca;
    pinta(via, [va, Object.entries(st.j).map(([id, x]) => [id, x.pos]), gente.map((p) => p.aspecto)], () => {
      const juntos = {};
      return [h('div', { class: 'raya' }, ZONAS.map((z, i) => h('span', { style: `--c:${z.c1}` }, h('i', {}, z.icono), i === ZONAS.length - 1 ? h('i', { class: 'meta' }, '🔔') : null))),
        ...Object.entries(st.j).sort((a, b) => (a[0] === va) - (b[0] === va)).map(([id, x]) => { const n = (juntos[x.pos] = (juntos[x.pos] ?? -1) + 1); const c = cara(id); c.dataset.de = c.dataset.k = id; c.style.left = pisa(x.pos); c.style.setProperty('--x', `${(n % 5) * 9}px`); c.style.setProperty('--y', `${Math.floor(n / 5) * -13}px`); if (id === va) c.classList.add('va'); return c; })];
    }, 'via');
  }
  // La cabecita avanza a la vez que la ficha.
  function mueveVia(ms) {
    const { turno } = st;
    const c = via.querySelector('.va'); if (!c) return;
    let p = turno.desde; for (const x of turno.pasos) if (x.t <= ms) p = x.a;
    for (const a of turno.avisos) if (a.a !== undefined && ms >= a.t + viajeDe(a)[0] + (a.tipo === 'tren' ? 450 : 0)) { p = a.a; for (const [quien, donde] of Object.entries(a.otros ?? {})) { const o = [...via.children].find((e) => e.dataset.de === quien); if (o) o.style.left = pisa(donde); } }
    const sitio = pisa(p); if (c.style.left !== sitio) c.style.left = sitio;
  }
  // En el paseo del principio, el nombre de cada zona cuando la cámara pasa por ella.
  function paseo(now) {
    const k = 1 - (st.hasta - now) / 15_000;
    const s = st.meta + (st.desde - st.meta) * (() => { const q = Math.min(1, Math.max(0, (k - 0.18) / 0.72)); return q * q * (3 - 2 * q); })();
    if (k > 0.03 && k < 0.2) di('viaje'); if (k > 0.36 && k < 0.5) di('paisaje'); if (k > 0.8) di('ganaQuien');
    const z = k < 0.16 ? -1 : Math.floor(Math.min(st.meta, s) / 10);
    pinta(centro, ['paseo', z], () => {
      if (z >= 0) sound.whoosh();
      return h('div', { class: 'tb-paseo' }, z < 0 ? [h('h2', { class: 'letters' }, 'La Ruta de las Uvas'), h('p', {}, 'De casa de la abuela a las campanadas de Barcelona, y con lo puesto')]
        : [h('h2', { class: 'letters' }, z === ZONAS.length - 1 ? 'Barcelona: la meta' : ZONAS[z].nombre), h('p', {}, k > 0.9 ? 'Y se sale desde aquí. ¡Suerte!' : ZONAS[z].que)]);
    });
  }

  /* ---------- Marcador ---------- */
  let puestos = '';
  function pintaTabla() {
    if (!st.j || st.fase === 'fin') { panel = st.j ? Math.min(500, Math.max(300, innerWidth * 0.26)) : 0; tabla.hidden = true; return; }
    const hay = !['intro', 'explica', 'mini', 'resultado'].includes(st.fase);
    tabla.hidden = !hay;
    const suma = (id) => (st.turno ? sumas[id] ?? 0 : 0);
    const filas = Object.entries(st.j).map(([id, x]) => ({ id, uvas: x.uvas + suma(id), campanas: x.campanas + (st.turno?.id === id ? campanasYa : 0), dados: x.dados, tragos: x.tragos + (st.turno ? bebidos[id] ?? 0 : 0), agua: x.agua, racha: x.racha }))
      .sort((a, b) => b.campanas - a.campanas || b.uvas - a.uvas);
    const va = st.turno?.id ?? st.toca;
    // Al cambiar de puesto, cada fila se desliza hasta su sitio nuevo.
    const orden = filas.map((f) => f.id).join(); const baila = orden !== puestos && !tabla.hidden; puestos = orden;
    const estaban = baila ? new Map([...tabla.querySelectorAll('li')].map((l) => [l.dataset.k, l.offsetTop])) : null;
    pinta(tabla, [filas, notas, gente.map((p) => [p.name, p.aspecto, p.online]), va], () => [h('ol', {}, filas.map((f) =>
      h('li', { 'data-k': f.id, class: `${va === f.id ? 'mueve' : ''} ${quien(f.id)?.online ? '' : 'off'}` },
        cara(f.id),
        h('span', { class: 'n' }, nombre(f.id), h('small', {}, f.dados.map(dadito), f.tragos > 0 && h('em', { title: 'Tragos' }, `🍷${f.tragos}`), f.agua > 0 && h('em', { title: 'Vaso de agua: libra de un trago' }, '💧'), f.racha > 1 && h('em', { title: 'Minijuegos ganados seguidos' }, `🔥${f.racha}`), notas[f.id] && h('em', { class: 'nota' }, notas[f.id]))),
        h('span', { class: 'v campanas' }, h('em', {}, '🔔'), String(f.campanas)),
        h('span', { class: 'v' }, uva(), String(f.uvas))))), h('p', { class: 'tb-regla' }, h('b', {}, 'Gana quien tenga más 🔔'), 'En cada puerta, 10 uvas = 1 🔔')], 'tabla');
    if (baila) for (const l of tabla.querySelectorAll('li')) { const d = (estaban.get(l.dataset.k) ?? l.offsetTop) - l.offsetTop; if (d) l.animate([{ translate: `0 ${d}px` }, { translate: '0 0' }], { duration: 420, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' }); }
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
    const datos = [st.fase, st.ronda, st.loca, st.pausa, st.parado, st.turno?.id, st.mini?.id, st.mini?.t0, st.hasta === null, st.fase === 'dados' && [st.toca, st.cola, Boolean(st.j[st.toca]?.tirada)]];
    pinta(alto, datos, () => {
      if (!['explica', 'reto'].includes(st.fase)) barra = null;
      // En qué punto de la ronda estamos.
      const fases = ['dados', 'turno', 'recuento'].includes(st.fase) && h('ol', { class: 'tb-fases' }, ['De uno en uno', 'Recuento', 'Minijuego'].map((x, i) => h('li', { class: i === (st.fase === 'recuento' ? 1 : 0) ? 'ahora' : '' }, h('b', {}, String(i + 1)), x)));
      if (st.parado) return [h('h2', { class: 'letters' }, 'En pausa'), h('p', { class: 'tb-ronda' }, 'Marc le da a «Seguir» cuando queráis')];
      const cola = (l) => h('p', { class: 'tb-cola' }, l.length ? ['Después ', l.slice(0, 4).map((id) => h('span', { 'data-k': id }, cara(id), nombre(id))), l.length > 4 && `y ${l.length - 4} más`] : 'Es el último turno. Después, recuento y minijuego.');
      if (st.fase === 'dados') {
        const ya = st.j[st.toca]?.tirada;
        return [fases, h('p', { class: 'tb-ronda' }, st.ultima ? '¡Última ronda! Todo vale el doble' : `Ronda ${st.ronda}${st.loca && !st.primero ? ` · ${LOCAS_TXT[st.loca].icono} ${LOCAS_TXT[st.loca].nombre}` : ''}`),
          h('h2', { class: 'letters tb-toca' }, !st.pausa && cara(st.toca), st.pausa ? 'En pausa' : ya ? '¡Allá va!' : `¡Tira ${nombre(st.toca)}!`),
          !st.pausa && !ya && h('div', { class: 'tb-linea' }, h('span', {}, 'Dado en el móvil'), tiempo(st.dura, true)),
          cola(st.cola),
          st.primero && h('p', { class: 'tb-empuje' }, 'El orden: de quien menos uvas tiene a quien más'),
          st.primero && st.loca && h('p', { class: 'tb-loca' }, h('b', {}, `${LOCAS_TXT[st.loca].icono} ${LOCAS_TXT[st.loca].nombre}`), h('span', {}, LOCAS_TXT[st.loca].que)),
          st.primero && st.empuje.length > 0 && h('p', { class: 'tb-empuje' }, `Dado extra para quien va por detrás: ${juntar(st.empuje.map(nombre))}`)];
      }
      if (st.fase === 'reto') return null; // el reto ya ocupa la pantalla
      if (st.fase === 'turno') return [fases, h('p', { class: 'tb-ronda' }, st.ultima ? '¡Última ronda! Todo vale el doble' : `Ronda ${st.ronda}${st.loca ? ` · ${LOCAS_TXT[st.loca].icono} ${LOCAS_TXT[st.loca].nombre}` : ''}`),
        st.turno && cola(st.turno.cola)];
      if (st.fase === 'recuento') return [fases, h('p', { class: 'tb-ronda' }, st.ultima ? 'Última ronda' : `Ronda ${st.ronda}`)];
      if (st.fase === 'momento') return null;
      if (st.fase === 'mini' && ['votos', 'trola'].includes(st.mini.id)) return null; // la frase ocupa todo lo de arriba
      if (st.fase === 'mini') return [h('h2', { class: 'letters menor' }, JUEGOS_TXT[st.mini.id].nombre), ['uvas', 'cava', 'abuela', 'topos'].includes(st.mini.id) && h('div', { class: 'tb-linea' }, tiempo(st.hasta - st.mini.t0, false))];
      if (st.fase === 'premios') return h('h2', { class: 'letters' }, 'El recuento final');
      if (st.fase === 'fin') { const g = st.fin.filter((f) => f.puesto === 1).map((f) => nombre(f.id)); return [h('h2', { class: 'letters' }, `¡${g.length > 1 ? 'Ganan' : 'Gana'} ${juntar(g)}!`), h('p', { class: 'tb-ronda' }, 'Todo el mundo suma puntos en la clasificación: cuanto más larga la ruta, más')]; }
      return null;
    }, `${st.fase}${st.ronda}${st.toca ?? ''}${Boolean(st.parado)}`);
    if (!['dados', 'mini', 'reto', 'explica'].includes(st.fase)) barra = null;
  }

  // El texto grande que va cambiando durante algunos minijuegos.
  function pintaLetrero() {
    const { juego, mini } = st;
    if (st.fase !== 'mini' || !juego || serverNow() < mini.t0) return;
    const textos = {
      brindis: () => juego.palabra && h('b', { class: `tb-palabra letters ${juego.buena ? 'buena' : ''}` }, juego.palabra),
      uvas: () => { const k = juego.golpes.filter((g) => g <= serverNow()).length; return k >= 12 && k < 15 && serverNow() > juego.golpes[11] + 850 && h('p', { class: 'tb-orden' }, k === 12 ? '¡Otra vez! De oído y vale doble' : 'Más deprisa…'); },
      cava: () => juego.calma !== 'no' && h('p', { class: `tb-orden ${juego.calma === 'si' ? 'rojo' : ''}` }, juego.calma === 'si' ? '¡Disimulad!' : '¡Que viene el camarero!'),
      cuerda: () => { const [a, b] = juego.ganados; return !juego.tira ? juego.ronda > 0 && h('p', { class: 'tb-orden' }, a === b ? `Empate a ${a}` : `${a > b ? 'Con cebolla' : 'Sin cebolla'}: ${Math.max(a, b)} a ${Math.min(a, b)}`) : h('p', { class: 'tb-orden' }, `Con cebolla ${a} · ${b} Sin cebolla`); },
      rifa: () => { if (juego.abierto) return h('p', { class: 'tb-orden placa' }, juego.ronda === juego.rondas ? 'Último sorteo: ¡vale doble!' : `Sorteo ${juego.ronda} de ${juego.rondas}: alto y sin repetir`); if (!juego.dicho) return null; const l = Object.entries(juego.dicho); const g = l.filter(([, n]) => l.filter(([, x]) => x === n).length === 1).sort((a, b) => b[1] - a[1])[0]; return h('p', { class: 'tb-orden placa' }, g ? `${nombre(g[0])} se lleva el gordo con el ${g[1]}` : 'Todos repetidos. Nadie se lleva nada.'); },
      luces: () => h('p', { class: `tb-orden ${juego.reves ? 'rojo reves' : ''}` }, { mira: juego.reves ? 'Ojo: esta va al revés' : 'Mirad las luces…', repite: juego.reves ? '¡Del revés!' : '¡Ahora vosotros!', espera: juego.fuera.length === Object.keys(juego.van).length ? '' : '¡Atentos!' }[juego.fase]),
      contar: () => h('p', { class: 'tb-orden' }, juego.solucion !== null ? `Había ${juego.solucion} ${COSAS_TXT[juego.que][1]} ${juego.que}` : juego.abierto ? `¿${COSAS_TXT[juego.que][0]} había? ${juego.que}` : juego.ronda === 1 ? 'Contad los racimos 🍇' : 'Fijaos en todo: luego se pregunta'),
      abuela: () => juego.mira === 'si' && h('p', { class: 'tb-orden rojo' }, '¡Quietos!'),
      petardo: () => (juego.pum ? h('b', { class: 'tb-palabra letters buena' }, '¡PUM!') : juego.ronda > 0 && h('p', { class: 'tb-orden' }, serverNow() < juego.desde ? `Petardo ${juego.ronda} de ${juego.rondas}: ¡dedo puesto!` : `Petardo ${juego.ronda} de ${juego.rondas}`)),
      cana: () => juego.abierto && h('p', { class: 'tb-orden' }, juego.ciega ? `Caña ${juego.ronda} de ${juego.rondas}: a ciegas, en el móvil no se ve` : `Caña ${juego.ronda} de ${juego.rondas}: hasta la raya`),
      patata: () => (juego.pum ? h('b', { class: 'tb-palabra letters buena' }, juego.vidas[juego.pum] ? '¡PUM! Queda una' : '¡PUM!') : juego.quien && h('p', { class: 'tb-orden' }, juego.vivos.length === 2 ? '¡La final!' : 'Pasadlo, ¡que quema!')),
      votos: () => juego.frase && h('div', { class: 'ticket-wrap tb-frase' }, h('div', { class: 'ticket' }, h('p', { class: 'tb-antetitulo' }, `Pregunta ${juego.ronda} de ${juego.rondas}`), h('h3', {}, juego.frase), juego.gana && h('p', { class: 'grande' }, juego.gana.length ? `${juntar(juego.gana.map(nombre))}. ${juego.gana.length > 1 ? 'Que se expliquen.' : 'Que se explique.'}` : 'No ha votado nadie. Qué diplomacia.'), juego.gana?.length > 0 && h('ul', { class: 'tb-quien' }, Object.entries(juego.cuenta ?? {}).sort((a, b) => b[1] - a[1]).map(([id, n]) => h('li', { class: juego.gana.includes(id) ? 'si' : '' }, `${nombre(id)}: ${n} ${n === 1 ? 'voto' : 'votos'}`))))),
      trola: () => juego.frase && h('div', { class: 'ticket-wrap tb-frase' }, h('div', { class: 'ticket' }, h('p', { class: 'tb-antetitulo' }, `Frase ${juego.ronda} de ${juego.rondas}`), h('h3', {}, juego.frase),
        juego.verdad === null ? h('span', { class: 'tb-gasta' }, h('i', { style: `animation-duration:${juego.tiempo}ms;animation-delay:${Math.min(0, juego.desde - serverNow())}ms` })) : [h('b', { class: `tb-sello ${juego.verdad ? 'verdad' : 'trola'}` }, juego.verdad ? '¡Verdad!' : '¡Trola!'), h('p', { class: 'grande' }, juego.x)])),
    };
    if (!textos[mini.id]) return;
    const clave = [mini.t0, mini.id === 'uvas' && [juego.golpes.filter((g) => g <= serverNow()).length, serverNow() > juego.golpes[11] + 850], juego.calma, juego.tira, juego.ganados, juego.solucion, juego.reves, mini.id === 'petardo' && serverNow() < juego.desde, juego.k, juego.palabra, juego.fase, juego.abierto, juego.mira === 'si', juego.pum, juego.ronda, juego.verdad, juego.gana, mini.id === 'patata' && [juego.quien !== null, juego.vivos.length === 2]];
    pinta(centro, clave, textos[mini.id], ['votos', 'trola'].includes(mini.id) ? `${mini.id}${mini.t0}${juego.ronda}` : undefined);
  }

  // El reto en grande: quién, qué, cuánto queda y qué opina el jurado.
  let retoVisto = '';
  function pintaReto() {
    const r = st.reto; const votos = Object.entries(st.votos ?? {});
    pinta(centro, ['reto', r, votos], () => {
      const paso = `${r.n}${r.estado}`; const nuevo = paso !== retoVisto; retoVisto = paso;
      if (nuevo) {
        sound.music(r.estado === 'hace' ? 'charla' : null);
        if (r.estado === 'hace') di('sinLlorar', 3);
        if (r.estado === 'elige') setTimeout(() => canta('haces'), 500);
        if (r.estado === 'bien') setTimeout(() => canta('superado'), 600);
        if (r.estado === 'mal') canta('jurado');
        if (r.estado === 'pasa') { canta('raja'); setTimeout(() => di('teLoRecordaremos', 2), 1500); }
        if (r.estado === 'elige') sound.gong();
        if (r.estado === 'bien') { sound.fanfare(); party(0.9); setTimeout(() => flotar(r.id, `+${r.uvas}`, 'bien'), 250); }
        if (r.estado === 'mal' || r.estado === 'pasa') { sound.boo(); setTimeout(() => brinda(r.beben ? [[r.id, r.beben]] : [], r.beben ? [] : [r.id]), 700); }
      }
      if (r.estado === 'elige') sonadas = '';
      const reloj = ['elige', 'hace'].includes(r.estado) ? tiempo(st.dura, true) : null;
      const yo = nombre(r.id);
      return h('div', { class: `ticket-wrap tb-reto ${r.estado}` }, h('div', { class: 'ticket' },
        h('p', { class: 'tb-antetitulo' }, cara(r.id), `Reto para ${yo}`),
        h('h2', {}, r.texto),
        r.estado === 'elige' && [h('p', { class: 'grande' }, `¿Lo haces o te bebes ${tragosTxt(r.tragos)}? Si sale bien, ${uvasTxt(r.uvas)} y un dado especial.`), reloj],
        r.estado === 'hace' && [h('p', { class: 'grande' }, votos.length ? null : 'El resto vota en el móvil si vale.'), votos.length > 0 && h('p', { class: 'jurado' }, votos.map(([id, v]) => h('span', { 'data-k': id }, cara(id), v ? '👍' : '👎'))), reloj],
        r.estado === 'bien' && h('b', { class: 'tb-sello verdad' }, '¡Superado!'),
        r.estado === 'mal' && h('b', { class: 'tb-sello trola' }, 'El jurado dice que no'),
        r.estado === 'pasa' && h('b', { class: 'tb-sello trola' }, '¡Se raja!')));
    }, `reto${r.n}`);
  }

  function pintaCentro() {
    const { fase, mini } = st;
    if (fase === 'mini') return pintaLetrero();
    if (fase === 'intro') return;
    if (fase === 'recuento') return pintaRecuento();
    if (fase === 'momento') return pintaMomento();
    if (fase === 'reto') return pintaReto();
    pinta(centro, [fase, mini?.id, st.listos, st.resultado, st.premios, st.fin, gente.map((p) => [p.name, p.aspecto, p.online]), fase === 'espera' && gente.length, fase === 'explica' && st.hasta === null], () => {
      if (fase === 'explica') {
        const t = JUEGOS_TXT[mini.id];
        const on = gente.filter((p) => p.online); const sin = on.filter((p) => !st.listos.includes(p.id));
        barra = null;
        return h('div', { class: 'ticket-wrap tb-explica' }, h('div', { class: 'ticket' },
          h('p', { class: 'tb-antetitulo' }, mini.ensayo ? 'Ensayo de minijuego' : 'Minijuego'),
          h('h2', {}, t.nombre), h('p', { class: 'grande' }, t.que), h('p', { class: 'como' }, h('strong', {}, 'En el móvil: '), t.como),
          h('p', { class: 'chips' }, on.map((p) => h('span', { 'data-k': p.id, class: st.listos.includes(p.id) ? 'chip listo' : 'chip' }, cara(p.id), p.name))),
          h('p', { class: 'tb-linea' }, h('span', {}, !sin.length ? '¡Allá vamos!' : sin.length > 3 ? 'Dadle a «¡Listo!» en el móvil' : `${sin.length === 1 ? 'Falta' : 'Faltan'} ${juntar(sin.map((p) => p.name))}`), st.hasta !== null && sin.length > 0 && tiempo(st.dura, true))));
      }
      if (fase === 'resultado') return resultados();
      if (fase === 'premios') {
        const p = st.premios.at(-1);
        if (!p) return h('p', { class: 'tb-orden' }, 'Antes del podio, faltan unos premios…');
        return h('div', { class: 'ticket-wrap tb-premio' }, h('div', { class: 'ticket' }, h('p', { class: 'tb-antetitulo' }, PREMIOS_TXT[p.tipo]), h('h2', {}, p.n ? 'Se cambian las uvas' : juntar(p.ids.map(nombre))), p.n ? h('ul', { class: 'tb-cambio' }, p.ids.map((id) => h('li', {}, cara(id), nombre(id), h('b', {}, `+${p.n[id]} 🔔`)))) : h('p', { class: 'grande' }, `${p.ids.length > 1 ? 'Se llevan' : 'Se lleva'} una campana extra 🔔`)));
      }
      if (fase === 'fin') return h('ol', { class: 'tb-final' }, st.fin.map((f) => h('li', { class: f.puesto === 1 ? 'oro' : '' }, h('b', { class: 'digits' }, `${f.puesto}.º`), cara(f.id), h('span', { class: 'n' }, nombre(f.id)), h('span', { class: 'v' }, `🔔 ${st.j[f.id].campanas}`), h('span', { class: 'v' }, uva(), String(st.j[f.id].uvas)), h('span', { class: 'p' }, f.puntos ? `+${f.puntos}` : ''))));
      return null;
    }, `${fase}${mini?.t0 ?? mini?.id ?? ''}${st.premios?.length ?? ''}`);
  }

  // Cómo queda todo antes del minijuego. Aquí se espera a Marc.
  function pintaRecuento() {
    pinta(centro, ['recuento', st.recuento, gente.map((p) => [p.name, p.aspecto])], () => {
      const mas = (n, que) => (n ? h('span', { class: n > 0 ? 'mas' : 'menos' }, `${n > 0 ? '+' : '−'}${Math.abs(n)}`, que) : null);
      const mejor = Math.max(...st.recuento.map((r) => r.mas)); const peor = Math.max(...st.recuento.map((r) => r.tragos));
      const quienes = (f) => juntar(st.recuento.filter(f).map((r) => nombre(r.id)));
      return h('div', { class: 'ticket-wrap tb-resultado tb-recuento' }, h('div', { class: 'ticket' },
        h('p', { class: 'tb-antetitulo' }, st.ultima ? 'Última ronda' : `Ronda ${st.ronda}`), h('h2', {}, 'Recuento de uvas'),
        h('ol', {}, st.recuento.map((r, i) => h('li', { 'data-k': r.id, style: `--i:${i}` }, h('b', { class: 'digits' }, `${i + 1}.º`), cara(r.id), h('span', { class: 'n' }, nombre(r.id)), h('span', { class: 'extra' }, mas(r.mas), r.tragos ? h('span', { class: 'copa' }, `🍷${r.tragos}`) : null), h('span', { class: 'v' }, '🔔 ', String(r.campanas)), h('span', { class: 'v' }, String(r.uvas), uva())))),
        h('p', { class: 'grande' }, mejor > 0 ? `Quien más ha pillado: ${quienes((r) => r.mas === mejor)}.` : 'Esta ronda no ha pillado nadie.', peor > 0 && ` Quien más ha bebido: ${quienes((r) => r.tragos === peor)}.`)));
    }, `recuento${st.ronda}`);
  }

  // ¡Momento minijuego!: entra el título, giran los nombres y se para en el que toca.
  function pintaMomento() {
    pinta(centro, ['momento', st.mini.id, st.hasta], () => {
      const ids = Object.keys(JUEGOS_TXT).filter((x) => x !== st.mini.id).sort(() => Math.random() - 0.5);
      const lista = [...ids, ...ids.slice(0, 5), st.mini.id];
      const pasado = Math.max(0, 6200 - (st.hasta - serverNow()));
      const letra = (texto, de) => h('span', { class: 'fila', 'aria-label': texto }, [...texto].map((x, i) => h('i', { 'aria-hidden': 'true', style: `--i:${de + i}` }, x)));
      return h('div', { class: 'tb-momento', style: `--ya:${-pasado}ms;--n:${lista.length - 1}` },
        h('div', { class: 'rayos', 'aria-hidden': 'true' }), h('div', { class: 'puntos', 'aria-hidden': 'true' }),
        h('div', { class: 'titulo letters' }, letra('¡Momento', 0), letra('minijuego!', 8)),
        h('div', { class: 'carrete' }, h('ul', {}, lista.map((x) => h('li', {}, JUEGOS_TXT[x].nombre)))),
        h('div', { class: 'gente', 'aria-hidden': 'true' }, gente.map((p, i) => { const r = retrato(p, { entero: true }); r.style.setProperty('--i', i); return r; })));
    }, `momento${st.hasta}`);
  }
  let suena = [];
  function suenaMomento() {
    suena.forEach(clearTimeout); suena = [];
    const en = (ms, f) => suena.push(setTimeout(() => { if (vivo && st.fase === 'momento') f(); }, ms));
    sound.whoosh(); sound.music('accion', 0.3);
    en(260, () => sound.golpazo()); en(620, () => sound.golpazo()); en(900, () => canta('mini', 0)); en(900, () => sound.fanfare());
    // El carrete frena poco a poco, y el tictac con él.
    for (let i = 0, t = 0; i < 26; i++) { t += 40 + i * i * 0.42; en(1900 + t, () => sound.tic()); }
    en(4700, () => { sound.gong(); sound.ding(); party(0.9); });
  }

  function resultados() {
    const { lista, doble, ensayo, id } = st.resultado;
    const primeros = lista.filter((r) => r.puesto === 1);
    const nadie = !primeros.length;
    return h('div', { class: 'ticket-wrap tb-resultado' }, h('div', { class: 'ticket' },
      h('p', { class: 'tb-antetitulo' }, doble ? 'Última ronda: premio doble' : JUEGOS_TXT[id].nombre),
      h('h2', {}, nadie ? 'Nadie ha jugado…' : id === 'cuerda' ? (primeros.length === lista.length ? '¡Empate!' : `¡Ganan ${juntar(primeros.map((r) => nombre(r.id)))}!`) : `¡${primeros.length > 1 ? 'Ganan' : 'Gana'} ${juntar(primeros.map((r) => nombre(r.id)))}!`),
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
    // La pausa acaba lo que esté en marcha y se queda ahí hasta que Marc diga.
    const pausa = st.mini?.ensayo ? null : h('button', { class: st.pausa ? 'primary' : 'quiet', onclick: () => send({ type: 'pausa', on: !st.pausa }) }, st.pausa ? 'Seguir' : 'Pausa');
    const ritmo = (n) => h('button', { class: n === st.ritmo ? 'gold' : '', 'aria-pressed': String(n === st.ritmo), onclick: () => send({ type: 'ritmo', ritmo: n }) }, { tranquilo: 'Tranquilo', rapido: 'Rápido' }[n], h('small', {}, { tranquilo: 'con tiempo para todo', rapido: 'para impacientes' }[n]));
    // Lo que dura de verdad según cuántos seáis, medido con partidas enteras.
    const n10 = Math.max(4, gente.length);
    const dura = (n) => Math.round({ 0: 48 + 4.3 * n10, 20: 42 + 2 * n10, 50: 25 + 0.7 * n10 }[n] * (st.ritmo === 'rapido' ? 0.73 : 1) / 5) * 5;
    const hora = (d) => d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
    const minuto = fase === 'espera' && Math.floor(Date.now() / 60_000);
    pinta(mando, [minuto, visto(), fase, st.toca, st.reto?.estado, st.pausa, st.ritmo, gente.length, desde, ensayando, st.mini?.ensayo], () => {
      mando.className = `tb-mando ${fase}`;
      if (fase === 'espera') {
        const faltan = 2 - gente.length;
        return ensayando ? h('div', { class: 'tb-ensayos' }, h('h3', {}, 'Probar un minijuego'), h('div', { class: 'row' }, st.minijuegos.map((m) => h('button', { disabled: gente.length < m.min, onclick: () => send({ type: 'ensayo', mini: m.id }) }, JUEGOS_TXT[m.id].nombre))),
          h('p', { class: 'muted' }, 'Son de prueba: no dan uvas ni puntos.'), h('button', { class: 'quiet', onclick: () => { ensayando = false; pintaMando(); } }, 'Volver'))
          : [h('div', { class: 'tb-opciones', role: 'group', 'aria-label': 'Desde dónde se sale' }, st.opciones.map((n) => h('button', { class: n === desde ? 'gold' : '', 'aria-pressed': String(n === desde), onclick: () => { desde = n; pintaMando(); } }, { 0: 'Viaje entero', 20: 'Desde la Festa Major', 50: 'Desde el museo' }[n], h('small', {}, `unos ${dura(n)} min, hasta las ${hora(new Date(Date.now() + dura(n) * 60_000))}`)))),
            h('div', { class: 'tb-opciones ritmo', role: 'group', 'aria-label': 'Ritmo de la partida' }, ritmo('tranquilo'), ritmo('rapido')),
            h('div', { class: 'row' }, h('button', { class: 'primary grande', disabled: faltan > 0, onclick: () => (visto() ? empezar() : estrena(empezar)) }, faltan > 0 ? 'Hacen falta 2 personas' : '¡Empezar!'),
              !visto() && h('button', { class: 'quiet', disabled: faltan > 0, onclick: () => { directo(); empezar(); } }, 'Empezar sin vídeo'),
              h('button', { disabled: gente.length < 1, onclick: () => { ensayando = true; pintaMando(); } }, 'Probar minijuegos'))];
      }
      if (fase === 'intro') return h('button', { class: 'quiet', onclick: () => send({ type: 'saltar' }) }, 'Saltar el paseo');
      if (fase === 'dados') return [saltar(`Tirar por ${nombre(st.toca)}`), pausa];
      if (fase === 'turno') return [pausa, h('button', { class: 'quiet', onclick: () => send({ type: 'saltar' }) }, 'Saltar turno')];
      if (fase === 'reto') return [pausa, ['elige', 'hace'].includes(st.reto.estado) && h('button', { class: 'quiet', onclick: () => send({ type: 'saltar' }) }, st.reto.estado === 'elige' ? 'Pasa del reto: que beba' : 'Cerrar la votación')];
      if (fase === 'recuento') return [h('button', { class: 'primary grande', onclick: () => send({ type: 'saltar' }) }, '¡Minijuego!'), h('span', { class: 'tb-pista' }, 'Cuando estéis todos')];
      if (fase === 'momento') return null;
      if (fase === 'explica') return h('button', { class: 'primary', onclick: () => send({ type: 'saltar' }) }, '¡Empezar!');
      if (fase === 'resultado' || fase === 'premios') return st.pausa ? pausa : [saltar('Siguiente'), pausa];
      if (fase === 'fin') return h('button', { class: 'primary', onclick: () => send({ type: 'volver' }) }, 'Otra partida');
      return null;
    }, `${fase}${ensayando}`);
  }

  let fase = null;
  let rondaVista = null; // la última ronda que se ha anunciado
  let tocaba = null;
  return {
    update(estado, jugadores) {
      st = estado; gente = jugadores;
      escena?.ponGente(gente);
      if (fase !== st.fase) {
        const vieja = fase; fase = st.fase;
        root.firstChild.dataset.fase = fase;
        if (fase !== 'turno') { bocadillo = null; aviso.replaceChildren(); }
        if (!['mini', 'momento'].includes(fase)) sound.music(null);
        if (fase !== 'mini') cuentaAtras = null;
        musica.capa('juego', fase === 'fin' || fase === 'premios' ? 'final' : fase === 'espera' ? 'menu' : 'mapa');
        if (['momento', 'explica'].includes(fase)) brinda([]);
        if (fase === 'resultado') { const b = st.resultado.lista.filter((r) => r.tragos).map((r) => [r.id, r.tragos]); if (vieja && b.length) setTimeout(() => sound.glup(), 1500); }
        if (fase === 'mini') { sonadas = ''; pinta(centro, 'cuenta', () => null); }
        if (['intro', 'espera'].includes(fase)) { rondaVista = null; tocaba = null; }
        if (fase === 'intro') { notas = {}; sound.olvida(); }
        if (vieja) {
          if (fase === 'resultado') { sound.fanfare(); party(0.6); setTimeout(() => di('masUvas'), 1300); }
          if (fase === 'premios') setTimeout(() => di('juntar'), 500);
          if (fase === 'recuento') { sound.coin(); setTimeout(() => sound.ding(), 350); }
          if (fase === 'momento') suenaMomento();
          if (fase === 'explica') setTimeout(() => { if (!di('minijuego')) di('seExplica'); }, 900);
          if (fase === 'fin') { sound.fanfare(); bigParty(); const gana = quien(st.fin[0]?.id)?.aspecto; if (gana) { setTimeout(() => sound.firma(gana.sonido), 1100); } setTimeout(() => canta('ganador'), 300); setTimeout(() => di('suerte'), 2800); }
          if (fase === 'explica') sound.ding();
          if (fase === 'dados' && rondaVista !== st.ronda) {
            brinda([]); sound.gong(); const abre = st.ultima ? 'ultimaRonda' : st.loca ? { lluvia: 'lluvia', turbo: 'turbo', barra: 'barraLibre', ladrones: 'carteristas' }[st.loca] : st.ronda === 1 ? 'lanzad' : 'lanza';
            setTimeout(() => canta(abre), 900);
            const l = LOCAS_TXT[st.loca];
            if (l) { setTimeout(() => { sound.fanfare(); party(0.5); }, 350); anuncia(`${l.icono} ${l.nombre}`, l.que, 4200, 'zona loca'); if (st.loca === 'lluvia') setTimeout(() => { sound.coin(); for (const id of Object.keys(st.j ?? {})) flotar(id, '+5', 'bien'); }, 900); }
          }
          ensayando = ensayando && fase !== 'dados';
        }
      }
      // Le toca tirar a otra persona.
      if (fase === 'dados') {
        const clave = `${st.ronda}${st.toca}`;
        if (clave !== tocaba && rondaVista === st.ronda) { sound.ding(); canta('lanza', 45_000); }
        tocaba = clave; rondaVista = st.ronda;
      }
      pintaTabla(); pintaAlto(); pintaCentro(); pintaMando(); pintaVia();
    },
    unmount() { vivo = false; suena.forEach(clearTimeout); cancelAnimationFrame(cuadro); clearTimeout(quitaTrago); sound.music(null); musica.capa('juego', null); escena?.destruir(); },
  };
}
