// Headbanz: el móvil es la tarjeta. Se pone en la frente, de cara a los demás,
// y enseña el personaje en grande.
import { ask, dot, h, painter, propImage } from '../dom.js';
import { party } from '../fiesta.js';
import { retrato } from '../retrato.js';
import { sound } from '../sonido.js';

const PLACES = ['¡Primer acierto!', '¡Segundo acierto!'];
const pts = (n) => `+${n} ${n === 1 ? 'punto' : 'puntos'}`;

export function mount(root, { me, send }) {
  const paint = painter();
  const mineZone = h('div');
  const othersZone = h('div');
  const adminZone = h('div', { class: 'hb-admin' });
  root.append(h('div', { class: 'hb' }, mineZone, adminZone, othersZone));

  const card = me.id ? createForeheadCard({ send }) : null;

  function buildMine(mine, color) {
    if (!mine) return h('p', { class: 'muted' }, 'Repartiendo tu personaje…');
    const box = (...children) => h('div', { class: 'ticket-wrap' }, h('div', { class: mine.status === 'playing' ? 'hb-mine ticket' : 'hb-mine ticket done' }, children));
    if (mine.status === 'playing') {
      return box(
        propImage('headbanz'),
        h('h2', {}, 'Tu tarjeta está lista'),
        h('p', {}, 'Pulsa el botón y ponte el móvil en la frente, tumbado y con la pantalla hacia los demás. ¡Sin mirar!'),
        h('button', { class: 'hb-go primary', onclick: () => card.raise() }, '¡A la frente!'));
    }
    return box(
      h('p', {}, mine.status === 'guessed' ? (PLACES[mine.place - 1] ?? '¡Has acertado!') : 'Eras…'),
      h('h2', {}, mine.name),
      h('p', { class: 'muted' }, mine.who),
      mine.status === 'guessed' && h('strong', {}, pts(mine.points)));
  }

  function noteOf(c, player) {
    return c.status === 'guessed' ? `Acertó, ${pts(c.points)}`
      : c.status === 'passed' ? 'Se ha rendido'
        : !player.online ? 'Desconectado'
          : c.up ? 'Con la tarjeta en la frente' : 'Aún no se la ha puesto';
  }

  // En el PC las cartas se conservan entre cambios, para que se vean girar.
  const wall = h('ul', { class: 'hb-wall' });
  const slots = new Map(); // id -> { el, key }
  let explicado = false;
  function updateWall(cards, byId) {
    if (!explicado && cards.length > 1) { explicado = true; sound.jaime('pasoUno', { veces: 1 }); setTimeout(() => sound.jaime('preguntas', { veces: 1 }), 9000); }
    for (const [id, s] of slots) if (!cards.some((c) => c.id === id && c.key === s.key)) { s.el.remove(); slots.delete(id); }
    cards.forEach((c, i) => {
      const player = byId.get(c.id);
      let s = slots.get(c.id);
      if (!s) {
        s = { key: c.key, zone: h('div', { class: 'hb-side back' }), foot: h('div', { style: 'width:100%;display:grid;gap:8px' }), status: c.status, cara: null };
        s.el = h('li', { style: `--c:${player.color};--i:${i * 70}ms` }, h('div', { class: 'hb-flip' }, s.cara = h('div', { class: 'hb-side front' }), s.zone), s.foot);
        slots.set(c.id, s);
        wall.append(s.el);
      }
      const over = c.status !== 'playing';
      if (over && s.status === 'playing' && c.status === 'guessed') { party(); sound.fanfare(); setTimeout(() => sound.firma(player.aspecto?.sonido), 1000); setTimeout(() => sound.jaime('acierto'), 500); setTimeout(() => sound.jaime('tresPuntos', { veces: 1 }), 2200); }
      if (over && s.status === 'playing' && c.status === 'passed') sound.jaime('teLoRecordaremos', { cada: 30_000 });
      s.status = c.status;
      s.el.style.setProperty('--c', player.color);
      paint(s.cara, [player.name, player.aspecto], () => [retrato(player, { entero: true }), h('b', {}, '?')]);
      s.el.className = `${over ? 'open' : c.up ? 'up' : ''} ${player.online ? '' : 'off'}`;
      paint(s.zone, [c.name, c.who, c.points, c.status], () => over && [h('h3', {}, c.name), c.who && h('p', {}, c.who), c.status === 'guessed' && h('strong', {}, pts(c.points))]);
      paint(s.foot, [player.name, noteOf(c, player), over], () => [h('span', { class: 'who' }, player.name), h('span', { class: 'muted' }, noteOf(c, player)),
        !over && h('button', { class: 'gold', onclick: () => send({ type: 'guessed', id: c.id }) }, 'Lo ha adivinado')], c.id);
    });
  }

  function buildOthers(cards, byId) {
    if (!cards.length) return h('p', { class: 'muted hb-center' }, 'Aún no hay nadie más. Hacen falta al menos dos para jugar.');
    return [h('h2', {}, 'Los demás'), h('ul', { class: 'hb-cards' }, cards.map((c) => {
      const player = byId.get(c.id);
      return h('li', {}, dot(player), h('div', {}, h('strong', {}, player.name), h('span', { class: 'muted' }, noteOf(c, player)), c.name && h('span', { class: 'inside' }, `Era ${c.name}`)));
    }))];
  }

  let before = null; // para celebrar solo el acierto que se acaba de ver
  return {
    update(state, players) {
      const byId = new Map(players.map((p) => [p.id, p]));
      const cards = state.cards.filter((c) => byId.has(c.id));
      const mine = cards.find((c) => c.id === me.id);
      const others = cards.filter((c) => c.id !== me.id);

      if (me.id) {
        const color = byId.get(me.id)?.color;
        card.update(mine, color, byId.get(me.id));
        if (before === `playing${mine?.key}` && mine.status === 'guessed') party();
        before = `${mine?.status}${mine?.key}`;
        paint(mineZone, [mine?.key, mine?.status, mine?.points, color], () => buildMine(mine, color));
      }
      if (me.isAdmin && cards.length) {
        if (!wall.isConnected) othersZone.replaceChildren(wall);
        updateWall(cards, byId);
      } else paint(othersZone, [others, others.map((c) => [byId.get(c.id).name, byId.get(c.id).aspecto, byId.get(c.id).online])], () => buildOthers(others, byId));
      paint(adminZone, state.finished, () => {
        if (!me.isAdmin) return state.finished ? h('p', { class: 'muted hb-center' }, 'Ronda terminada. Marc reparte la siguiente.') : null;
        return h('button', {
          class: state.finished ? 'primary' : 'quiet',
          onclick: async () => (state.finished || await ask('Aún hay gente jugando. ¿Repartir personajes nuevos a todos?', 'Repartir')) && send({ type: 'newRound' }),
        }, 'Nueva ronda');
      });
    },
    unmount() { card?.lower(); },
  };
}

// La tarjeta a pantalla completa: cuenta atrás -> personaje -> menú al tocar.
function createForeheadCard({ send }) {
  let current = null; // { key, name, who }
  let color = null;
  let quien = null;
  let overlay = null;
  let phase = null; // 'count' | 'name' | 'menu'
  let timer = null;
  let lock = null;

  // Que la pantalla no se apague mientras está en la frente.
  async function keepAwake() {
    try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; }
    if (!overlay) release();
  }
  function release() { lock?.release().catch(() => {}); lock = null; }
  const onVisible = () => { if (!document.hidden && overlay) keepAwake(); };

  function raise() {
    if (overlay) return;
    overlay = h('div', { class: 'hb-full', style: `--c:${color}` });
    document.body.append(overlay);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('resize', fit);
    // En iPhone no existe la pantalla completa: la tarjeta ocupa la ventana igual.
    document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
    keepAwake();
    send({ type: 'up', up: true });
    count(3);
  }

  function lower() {
    clearTimeout(timer);
    if (!overlay) return;
    overlay.remove();
    overlay = phase = null;
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('resize', fit);
    release();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  function draw(...children) {
    overlay.replaceChildren(h('div', { class: `hb-face ${phase}` }, children, phase !== 'menu' && quien && h('span', { class: 'hb-quien' }, retrato(quien))));
    fit();
  }

  function count(n) {
    phase = 'count';
    clearTimeout(timer);
    if (n === 0) { navigator.vibrate?.(80); showName(); return; }
    draw(h('p', { class: 'hb-big' }, String(n)), h('p', {}, '¡A la frente, sin mirar!'));
    timer = setTimeout(() => count(n - 1), 1000);
  }

  function showName() {
    phase = 'name';
    // Solo responde el centro: los dedos que sujetan los bordes no cuentan.
    draw(h('button', { class: 'hb-tap', 'aria-label': 'Ya lo tengo', onclick: showMenu }),
      h('p', { class: 'hb-big' }, current?.name ?? '…'),
      h('p', {}, current?.who ?? ''),
      h('small', {}, 'Cuando lo adivines, toca en el centro'));
  }

  function showMenu() {
    phase = 'menu';
    draw(h('h2', {}, '¿Lo has adivinado?'),
      h('button', { class: 'hb-yes', onclick: () => send({ type: 'guessed' }) }, '¡Lo he adivinado!'),
      h('button', { onclick: () => count(3) }, 'Aún no, a la frente'),
      h('button', { class: 'quiet', onclick: async () => await ask('Verás tu personaje y no sumarás puntos en esta ronda.', 'Me rindo', 'Sigo') && send({ type: 'pass' }) }, 'Me rindo'));
  }

  // El texto más grande que quepa, sin partir palabras.
  function fit() {
    const face = overlay?.firstChild;
    const big = face?.querySelector('.hb-big');
    if (!big) return;
    let size = Math.min(face.clientHeight * 0.6, 260);
    const fits = () => big.scrollWidth <= big.clientWidth && face.scrollHeight <= face.clientHeight;
    big.style.fontSize = `${size}px`;
    while (size > 24 && !fits()) big.style.fontSize = `${size -= 4}px`;
  }

  return {
    raise,
    lower,
    update(mine, playerColor, player) {
      color = playerColor; quien = player;
      const changed = mine?.key !== current?.key;
      const named = mine?.name !== current?.name;
      current = mine ?? null;
      if (!overlay) return;
      // Ronda nueva, acierto (propio o marcado desde el PC) o rendición: se baja.
      if (changed || mine?.status !== 'playing') return lower();
      if (!mine.up) send({ type: 'up', up: true }); // tras una reconexión
      if (named && phase === 'name') showName();
    },
  };
}
