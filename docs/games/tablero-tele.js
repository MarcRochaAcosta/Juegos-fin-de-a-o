// Lo que se ve en el PC: el tablero en 3D y, encima, marcador, avisos y resultados.
import { h, painter } from '../dom.js';
import { bigParty, party } from '../fiesta.js';
import { bulbs } from '../luces.js';
import { sound } from '../sonido.js';
import { crearEscena } from './tablero-3d.js';
import { DADOS_TXT, JUEGOS_TXT, PREMIOS_TXT, juntar, uvasTxt } from './tablero-datos.js';

const cabeza = (emoji, color) => h('span', { class: 'tb-cara', style: `--c:${color}` }, emoji);
const uva = () => h('i', { class: 'tb-uva', 'aria-label': 'uvas' });
const dadito = (tipo) => h('i', { class: `tb-dadito ${tipo}`, title: DADOS_TXT[tipo].nombre });

export function montar(root, { send, serverNow }) {
  const pinta = painter();
  const lienzo = h('canvas', { 'aria-hidden': 'true' });
  const capa = h('div', { class: 'tb-tags', 'aria-hidden': 'true' });
  const flota = h('div', { class: 'tb-flota', 'aria-hidden': 'true' });
  const alto = h('div', { class: 'tb-alto' });
  const tabla = h('aside', { class: 'tb-tabla' });
  const centro = h('div', { class: 'tb-centro', 'aria-live': 'polite' });
  const aviso = h('div', { class: 'tb-aviso', 'aria-live': 'polite' });
  const mando = h('div', { class: 'tb-mando' });
  root.append(h('section', { class: 'tb' }, lienzo, capa, flota, alto, tabla, centro, aviso, mando));

  let escena = null;
  let vivo = true;
  let st = null;
  let gente = [];
  let antes = 0;
  let cuadro = 0;
  let panel = 0;
  crearEscena(lienzo, capa).then((e) => { if (!vivo) return e.destruir(); escena = e; if (st) escena.ponGente(gente, st.ficha); })
    .catch((err) => { console.warn(err); lienzo.replaceWith(h('p', { class: 'tb-sin3d' }, 'Este navegador no puede pintar el tablero en 3D. Prueba con Chrome y con la aceleración por hardware activada.')); });

  const quien = (id) => gente.find((p) => p.id === id);
  const nombre = (id) => quien(id)?.name ?? '';
  const cara = (id) => cabeza(st.ficha[id] ?? '🍇', quien(id)?.color ?? '#fff3dc');

  /* ---------- Lo que pasa en cada instante ---------- */
  let turnoN = null; // turno que se está contando
  let hechos = 0; // avisos ya dados
  let pasos = 0;
  let giro = false;
  let sumas = {}; // uvas ya enseñadas de este turno
  let campanasYa = 0;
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

  function cuenta(av, t) {
    for (const [id, n] of Object.entries(av.uvas ?? {})) {
      if (!n) continue;
      sumas[id] = (sumas[id] ?? 0) + n;
      flotar(id, n > 0 ? `+${n}` : `−${-n}`, n > 0 ? 'bien' : 'mal');
    }
    const yo = nombre(t.id);
    const total = Object.values(av.uvas ?? {}).reduce((a, b) => a + b, 0);
    ({
      oro() { sound.coin(); anuncia('Dado de oro', `${yo} gana ${uvasTxt(av.uvas[t.id])} solo por lanzar.`, 1300); },
      sol() { sound.coin(); },
      uva() { sound.coin(); },
      carbon() { sound.lose(); anuncia('Carbón', av.uvas[t.id] ? `${yo} pierde ${uvasTxt(-av.uvas[t.id])}.` : `${yo} se libra: no tenía uvas.`, 1500); },
      ladron() { sound.whoosh(); anuncia('¡Al ladrón!', `${yo} se lleva ${uvasTxt(av.uvas[t.id] ?? 0)} al pasar.`, 1400); },
      campana() { sound.gong(); sound.fanfare(); campanasYa = 1; party(0.5); anuncia('¡Campana!', `${yo} la compra por ${uvasTxt(st.precio)}.`, 2500, 'oro'); },
      pobre() { sound.boo(); anuncia('¡Qué lástima!', `A ${yo} le ${av.faltan === 1 ? 'falta 1 uva' : `faltan ${av.faltan} uvas`} para la campana.`, 1700); },
      dado() { sound.ding(); anuncia(`Dado: ${DADOS_TXT[av.dado].nombre}`, DADOS_TXT[av.dado].que, 2000); },
      cunado() { sound.whoosh(); anuncia('El cuñado', av.texto, 2900); },
      ave() { sound.whoosh(); anuncia('¡Viajeros al AVE!', `${yo} se va a la otra estación.`, 1800); },
      suerte() {
        if (av.gratis) { campanasYa = 1; sound.fanfare(); party(0.6); } else if (total < 0 && (av.uvas[t.id] ?? 0) < 0) sound.lose(); else sound.ding();
        anuncia('¿? Suerte', av.texto, 3500, 'suerte');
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
      cuentaAtras = 0; sound.count(true); sound.music(!['uvas', 'luces', 'brindis', 'petardo'].includes(mini.id));
      centro.replaceChildren(h('b', { class: 'tb-cuenta letters ya' }, '¡Ya!'));
      setTimeout(() => { if (cuentaAtras === 0 && centro.firstChild?.classList.contains('ya')) centro.replaceChildren(); }, 800);
    }
    if (falta > 0 || !juego) return;
    let clave = '';
    if (mini.id === 'uvas') { const k = juego.golpes.filter((g) => g <= now).length; clave = `u${k}`; if (clave !== sonadas && k) sound.gong(); }
    if (mini.id === 'luces' && juego.luces) { const i = Math.floor((now - juego.desde) / juego.ritmo); clave = `l${juego.desde}${i}`; if (clave !== sonadas && i >= 0 && i < juego.luces.length) sound.note(juego.luces[i]); }
    if (mini.id === 'petardo') { clave = juego.pum ? 'pum' : `t${Math.floor(now / 500)}`; if (clave !== sonadas) { if (juego.pum) sound.boom(); else sound.clack(0.8); } }
    if (mini.id === 'abuela') { clave = juego.mira; if (clave !== sonadas) { if (clave === 'si') { sound.buzz(); sound.music(false); } if (clave === 'no') sound.music(true); } }
    if (mini.id === 'brindis') { clave = `b${juego.k}${juego.palabra}`; if (clave !== sonadas && juego.palabra) { if (juego.buena) sound.ding(); else sound.clack(3); } }
    if (mini.id === 'cava') { clave = `c${juego.hechos.length}`; if (clave !== sonadas && juego.hechos.length) sound.pop(); }
    if (clave) sonadas = clave;
  }

  function fotograma(t) {
    if (!vivo) return;
    cuadro = requestAnimationFrame(fotograma);
    const dt = Math.min(0.1, (t - antes) / 1000); antes = t;
    if (!st) return;
    const now = serverNow();
    const { turno } = st;
    if (turno) {
      const ms = now - turno.t0;
      if (turnoN !== turno.n) { turnoN = turno.n; hechos = 0; pasos = 0; giro = false; sumas = {}; campanasYa = 0; pintaTabla(); }
      if (!giro && ms < 700) { giro = true; sound.clack(3); setTimeout(() => sound.ding(), 560); }
      while (pasos < turno.pasos.length && turno.pasos[pasos].t <= ms) { if (ms - turno.pasos[pasos].t < 600) sound.step(pasos); pasos += 1; }
      while (hechos < turno.avisos.length && turno.avisos[hechos].t <= ms) { const av = turno.avisos[hechos++]; if (ms - av.t < 1500) cuenta(av, turno); }
    }
    if (st.fase === 'mini') ritmoMini(now);
    if (bocadillo && t > bocadillo.hasta) { bocadillo = null; aviso.replaceChildren(); }
    if (barra) { const r = Math.max(0, Math.min(1, (st.hasta - now) / barra.total)); barra.el.style.transform = `scaleX(${r})`; if (barra.num) { const s = String(Math.max(0, Math.ceil((st.hasta - now) / 1000))); if (barra.num.textContent !== s) barra.num.textContent = s; } }
    escena?.frame(st, now, dt, panel);
    // Los «+3» acompañan a su ficha aunque se mueva la cámara.
    for (const el of flota.children) {
      const p = escena.sitio(el.dataset.de);
      if (p) { el.style.left = `${p[0]}px`; el.style.top = `${p[1]}px`; }
    }
  }
  cuadro = requestAnimationFrame(fotograma);

  /* ---------- Marcador ---------- */
  function pintaTabla() {
    if (!st.j || st.fase === 'fin') { panel = st.j ? Math.min(500, Math.max(300, innerWidth * 0.26)) : 0; tabla.hidden = true; return; }
    const hay = !['explica', 'mini', 'resultado'].includes(st.fase);
    tabla.hidden = !hay;
    const suma = (id) => (st.turno ? sumas[id] ?? 0 : 0);
    const filas = Object.entries(st.j).map(([id, x]) => ({ id, uvas: x.uvas + suma(id), campanas: x.campanas + (st.turno?.id === id ? campanasYa : 0), dados: x.dados, tirada: x.tirada }))
      .sort((a, b) => b.campanas - a.campanas || b.uvas - a.uvas);
    const dados = st.fase === 'dados';
    pinta(tabla, [filas, st.ficha, gente.map((p) => [p.name, p.color, p.online]), st.turno?.id, dados], () => h('ol', {}, filas.map((f) =>
      h('li', { class: `${st.turno?.id === f.id ? 'mueve' : ''} ${quien(f.id)?.online ? '' : 'off'}` },
        cara(f.id),
        h('span', { class: 'n' }, nombre(f.id), h('small', {}, f.dados.map(dadito))),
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
    const datos = [st.fase, st.ronda, st.pausa, st.mini?.id, st.mini?.t0, st.hasta === null, st.fase === 'dados' && Object.values(st.j).filter((x) => !x.tirada).length];
    // El título solo entra dando un salto al cambiar de fase, no cada vez que alguien lanza.
    pinta(alto, datos, () => {
      const clave = `${st.fase}${st.ronda}`;
      alto.classList.toggle('entra', alto.dataset.clave !== clave);
      alto.dataset.clave = clave;
      barra = null;
      if (st.fase === 'dados') {
        const faltan = Object.values(st.j).filter((x) => !x.tirada).length;
        return [h('p', { class: 'tb-ronda' }, st.ronda === st.rondas ? '¡Última ronda! Todo vale el doble' : `Ronda ${st.ronda} de ${st.rondas}`),
          h('h2', { class: 'letters' }, st.pausa ? 'En pausa' : faltan ? '¡A lanzar el dado!' : '¡Allá vamos!'),
          !st.pausa && faltan > 0 && h('div', { class: 'tb-linea' }, h('span', {}, faltan === 1 ? 'Falta 1 persona' : `Faltan ${faltan} personas`), tiempo(25_000, true))];
      }
      if (st.fase === 'turno') return h('p', { class: 'tb-ronda' }, `Ronda ${st.ronda} de ${st.rondas}`);
      if (st.fase === 'mini') return [h('h2', { class: 'letters menor' }, JUEGOS_TXT[st.mini.id].nombre), st.mini.id !== 'petardo' && st.mini.id !== 'luces' && st.mini.id !== 'brindis' && h('div', { class: 'tb-linea' }, tiempo(st.hasta - st.mini.t0, false))];
      if (st.fase === 'premios') return h('h2', { class: 'letters' }, 'Campanas de regalo');
      if (st.fase === 'fin') { const g = st.fin.filter((f) => f.puesto === 1).map((f) => nombre(f.id)); return [h('h2', { class: 'letters' }, `¡${g.length > 1 ? 'Ganan' : 'Gana'} ${juntar(g)}!`), h('p', { class: 'tb-ronda' }, 'El podio suma 5, 3 y 2 puntos en la clasificación')]; }
      return null;
    });
    if (st.fase !== 'dados' && st.fase !== 'mini') barra = null;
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
    };
    if (!textos[mini.id]) return;
    const clave = [mini.t0, juego.k, juego.palabra, juego.fase, juego.abierto, juego.mira === 'si', juego.pum];
    pinta(centro, clave, textos[mini.id]);
  }

  function pintaCentro() {
    const { fase, mini } = st;
    if (fase === 'mini') return pintaLetrero();
    pinta(centro, [fase, mini?.id, st.listos, st.resultado, st.premios, st.fin, gente.map((p) => [p.name, p.color, p.online]), fase === 'espera' && gente.length], () => {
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
        return h('div', { class: 'ticket-wrap tb-premio' }, h('div', { class: 'ticket' }, h('p', { class: 'tb-antetitulo' }, PREMIOS_TXT[p.tipo]), h('h2', {}, juntar(p.ids.map(nombre))), h('p', { class: 'grande' }, 'Se lleva una campana extra 🔔'.replace('Se lleva', p.ids.length > 1 ? 'Se llevan' : 'Se lleva'))));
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
      final?.solucion !== undefined && h('p', { class: 'grande' }, `Había ${final.solucion} uvas.`),
      !ensayo && h('ol', {}, lista.map((r) => h('li', {}, h('b', { class: 'digits' }, r.puesto ? `${r.puesto}.º` : '–'), cara(r.id), h('span', { class: 'n' }, nombre(r.id)), h('span', { class: 'v' }, r.uvas ? `+${r.uvas}` : '0', uva()))))));
  }

  /* ---------- Mandos de Marc ---------- */
  let rondas = 5;
  let ensayando = false;
  function pintaMando() {
    const { fase } = st;
    const saltar = (texto) => h('button', { onclick: () => send({ type: 'saltar' }) }, texto);
    pinta(mando, [fase, st.pausa, gente.length, rondas, ensayando, st.mini?.ensayo], () => {
      mando.className = `tb-mando ${fase}`;
      if (fase === 'espera') {
        const faltan = 2 - gente.length;
        return ensayando ? h('div', { class: 'tb-ensayos' }, h('h3', {}, 'Probar un minijuego'), h('div', { class: 'row' }, st.minijuegos.map((m) => h('button', { disabled: gente.length < m.min, onclick: () => send({ type: 'ensayo', mini: m.id }) }, JUEGOS_TXT[m.id].nombre))),
          h('p', { class: 'muted' }, 'Son de prueba: no dan uvas ni puntos.'), h('button', { class: 'quiet', onclick: () => { ensayando = false; pintaMando(); } }, 'Volver'))
          : [h('div', { class: 'tb-opciones', role: 'group', 'aria-label': 'Duración' }, st.opciones.map((n) => h('button', { class: n === rondas ? 'gold' : '', 'aria-pressed': String(n === rondas), onclick: () => { rondas = n; pintaMando(); } }, `${n} rondas`, h('small', {}, { 5: 'unos 10 min', 8: 'unos 15 min', 12: 'unos 25 min' }[n])))),
            h('div', { class: 'row' }, h('button', { class: 'primary grande', disabled: faltan > 0, onclick: () => send({ type: 'empezar', rondas }) }, faltan > 0 ? 'Hacen falta 2 personas' : '¡Empezar!'),
              h('button', { disabled: gente.length < 1, onclick: () => { ensayando = true; pintaMando(); } }, 'Probar minijuegos'))];
      }
      if (fase === 'dados') return [saltar('Lanzar por los que faltan'), h('button', { class: 'quiet', onclick: () => send({ type: 'pausa', on: !st.pausa }) }, st.pausa ? 'Seguir' : 'Pausa')];
      if (fase === 'turno') return h('button', { class: 'quiet', onclick: () => send({ type: 'saltar' }) }, 'Saltar turno');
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
      escena?.ponGente(gente, st.ficha);
      if (fase !== st.fase) {
        const vieja = fase; fase = st.fase;
        root.firstChild.dataset.fase = fase;
        if (fase !== 'turno') { bocadillo = null; aviso.replaceChildren(); }
        if (fase !== 'mini') { sound.music(false); cuentaAtras = null; }
        if (fase === 'mini') { sonadas = ''; pinta(centro, 'cuenta', () => null); }
        if (vieja) {
          if (fase === 'resultado') { sound.fanfare(); party(0.6); }
          if (fase === 'fin') { sound.fanfare(); bigParty(); }
          if (fase === 'explica') sound.ding();
          if (fase === 'dados') sound.gong();
          ensayando = ensayando && fase !== 'dados';
        }
      }
      pintaTabla(); pintaAlto(); pintaCentro(); pintaMando();
    },
    unmount() { vivo = false; cancelAnimationFrame(cuadro); sound.music(false); escena?.destruir(); },
  };
}
