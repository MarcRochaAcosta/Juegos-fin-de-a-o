// Headbanz: el móvil es la tarjeta. Se pone en la frente, de cara a los demás,
// y enseña el personaje en grande.
import { h, painter } from '../dom.js';

const PLACES = ['¡Primer acierto!', '¡Segundo acierto!'];
const pts = (n) => `+${n} ${n === 1 ? 'punto' : 'puntos'}`;

export function mount(root, { me, send }) {
  const paint = painter();
  const mineZone = h('div');
  const othersZone = h('div');
  const adminZone = h('div');
  root.append(h('div', { class: 'hb' }, mineZone, adminZone, othersZone));

  const card = me.id ? createForeheadCard({ send }) : null;

  function buildMine(mine, color) {
    if (!mine) return h('p', { class: 'muted' }, 'Repartiendo tu personaje…');
    const box = (...children) => h('div', { class: 'hb-mine', style: `--c:${color}` }, children);
    if (mine.status === 'playing') {
      return box(
        h('h2', {}, 'Tu tarjeta está lista'),
        h('p', {}, 'Pulsa el botón y ponte el móvil en la frente, tumbado y con la pantalla hacia los demás. ¡Sin mirar!'),
        h('button', { class: 'hb-go', onclick: () => card.raise() }, '¡A la frente!'));
    }
    return box(
      h('p', {}, mine.status === 'guessed' ? (PLACES[mine.place - 1] ?? '¡Has acertado!') : 'Eras…'),
      h('h2', {}, mine.name),
      h('p', { class: 'hb-who' }, mine.who),
      mine.status === 'guessed' && h('strong', {}, pts(mine.points)));
  }

  function buildOthers(cards, byId) {
    if (!cards.length) return h('p', { class: 'muted' }, 'Aún no hay nadie más. Hacen falta al menos dos para jugar.');
    return [me.id && h('h2', {}, 'Los demás'), h('ul', { class: 'hb-cards' }, cards.map((c) => {
      const player = byId.get(c.id);
      const note = c.status === 'guessed' ? `Acertó, ${pts(c.points)}`
        : c.status === 'passed' ? 'Se ha rendido'
          : !player.online ? 'Desconectado'
            : c.up ? 'Con la tarjeta en la frente' : 'Aún no se la ha puesto';
      return h('li', { class: c.status === 'playing' && player.online ? '' : 'done', style: `--c:${player.color}` },
        h('strong', {}, player.name),
        h('span', { class: 'hb-who' }, note),
        c.name && h('span', { class: 'hb-owner' }, `Era ${c.name}`),
        me.isAdmin && c.status === 'playing' && h('button', { onclick: () => send({ type: 'guessed', id: c.id }) }, 'Lo ha adivinado'));
    }))];
  }

  return {
    update(state, players) {
      const byId = new Map(players.map((p) => [p.id, p]));
      const cards = state.cards.filter((c) => byId.has(c.id));
      const mine = cards.find((c) => c.id === me.id);
      const others = cards.filter((c) => c.id !== me.id);

      if (me.id) {
        const color = byId.get(me.id)?.color;
        card.update(mine, color);
        paint(mineZone, [mine?.key, mine?.status, mine?.points, color], () => buildMine(mine, color));
      }
      paint(othersZone, [others, others.map((c) => [byId.get(c.id).name, byId.get(c.id).online])], () => buildOthers(others, byId));
      paint(adminZone, state.finished, () => {
        if (!me.isAdmin) return state.finished ? h('p', { class: 'muted hb-center' }, 'Ronda terminada. Marc reparte la siguiente.') : null;
        return h('button', {
          class: state.finished ? 'primary' : 'quiet',
          onclick: () => (state.finished || confirm('Aún hay gente jugando. ¿Repartir personajes nuevos a todos?')) && send({ type: 'newRound' }),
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
    overlay.replaceChildren(h('div', { class: `hb-face ${phase}` }, children));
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
      h('button', { class: 'quiet', onclick: () => confirm('Verás tu personaje y no sumarás puntos en esta ronda. ¿Rendirte?') && send({ type: 'pass' }) }, 'Me rindo'));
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
    update(mine, playerColor) {
      color = playerColor;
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
