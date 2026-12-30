// Pantalla del Headbanz: arriba tu carta tapada, debajo las de los demás.
import { h, painter } from '../dom.js';

const PLACES = ['¡Primer acierto!', '¡Segundo acierto!'];
const pts = (n) => `+${n} ${n === 1 ? 'punto' : 'puntos'}`;

export function mount(root, { me, send }) {
  const claimZone = h('div', { 'aria-live': 'assertive' });
  const mineZone = h('div');
  const othersZone = h('div');
  const adminZone = h('div');
  root.append(h('div', { class: 'hb' }, claimZone, mineZone, adminZone, othersZone));

  const paint = painter();

  function buildMine(card, waiting, color) {
    if (!card) return h('p', { class: 'muted' }, 'Repartiendo tu personaje…');
    if (card.status !== 'playing') {
      return h('div', { class: 'hb-mine', style: `--c:${color}` },
        h('p', {}, card.status === 'guessed' ? (PLACES[card.place - 1] ?? '¡Has acertado!') : 'Eras…'),
        h('h2', {}, card.name),
        h('p', { class: 'hb-who' }, card.who),
        card.status === 'guessed' && h('strong', {}, pts(card.points)));
    }
    if (waiting) {
      return h('div', { class: 'hb-mine', style: `--c:${color}` },
        h('h2', {}, '¡Dilo en voz alta!'),
        h('p', {}, 'Los demás están viendo si has acertado.'),
        h('button', { onclick: () => send({ type: 'unclaim' }) }, 'Aún no lo tengo'));
    }
    return h('div', { class: 'hb-mine', style: `--c:${color}` },
      h('h2', {}, '¿Quién soy?'),
      h('p', {}, card.misses
        ? `No era. ${card.misses === 1 ? 'Llevas 1 fallo' : `Llevas ${card.misses} fallos`}, sigue preguntando.`
        : 'Haz preguntas que se respondan con sí o no.'),
      h('button', { class: 'hb-claim', onclick: () => send({ type: 'claim' }) }, '¡Lo tengo!'),
      h('button', { class: 'quiet', onclick: () => confirm('Verás tu personaje y no sumarás puntos en esta ronda. ¿Rendirte?') && send({ type: 'pass' }) }, 'Me rindo'));
  }

  function buildClaim(card, player) {
    // La pantalla principal no sabe el personaje: deciden los demás jugadores.
    if (!card.name) {
      return h('div', { class: 'hb-verdict' }, h('h2', {}, `¡${player.name} cree que lo tiene!`),
        h('p', {}, 'Que lo diga en voz alta. Los demás, contestad en el móvil.'));
    }
    const judge = (ok) => () => send({ type: 'judge', id: card.id, ok });
    return h('div', { class: 'hb-verdict' },
      h('p', {}, `${player.name} cree que lo tiene. ¿Ha dicho…?`),
      h('h2', {}, card.name),
      h('div', { class: 'hb-choice' },
        h('button', { class: 'primary', onclick: judge(true) }, 'Sí, ¡acertó!'),
        h('button', { onclick: judge(false) }, 'No, que siga')));
  }

  function buildOthers(cards, playerOf) {
    if (!cards.length) return h('p', { class: 'muted' }, 'Aún no hay nadie más. Hacen falta al menos dos para jugar.');
    return [me.id && h('h2', {}, 'Los demás'), h('ul', { class: 'hb-cards' }, cards.map((card) => {
      const player = playerOf(card.id);
      const note = card.status === 'guessed' ? `Acertó, ${pts(card.points)}`
        : card.status === 'passed' ? 'Se ha rendido'
          : player.online ? null : 'Desconectado';
      return h('li', { class: card.status === 'playing' && player.online ? '' : 'done', style: `--c:${player.color}` },
        h('span', { class: 'hb-owner' }, player.name, note && ` · ${note}`),
        h('strong', {}, card.name ?? '¿…?'),
        card.name
          ? h('span', { class: 'hb-who' }, card.who)
          : h('span', { class: 'hb-who' }, card.misses ? `Adivinando, ${card.misses} ${card.misses === 1 ? 'fallo' : 'fallos'}` : 'Adivinando…'));
    }))];
  }

  return {
    update(state, players) {
      const byId = new Map(players.map((p) => [p.id, p]));
      const cards = state.cards.filter((c) => byId.has(c.id));
      const mine = cards.find((c) => c.id === me.id);
      const others = cards.filter((c) => c.id !== me.id);
      const claim = others.find((c) => c.id === state.claims.find((id) => id !== me.id));
      const waiting = state.claims.includes(me.id);
      const color = byId.get(me.id)?.color;

      paint(claimZone, claim ?? null, () => (claim ? buildClaim(claim, byId.get(claim.id)) : null));
      if (me.id) paint(mineZone, [mine ?? null, waiting, color], () => buildMine(mine, waiting, color));
      paint(othersZone, [others, others.map((c) => [byId.get(c.id).name, byId.get(c.id).online])], () => buildOthers(others, (id) => byId.get(id)));
      paint(adminZone, state.finished, () => {
        if (!me.isAdmin) return state.finished ? h('p', { class: 'muted hb-center' }, 'Ronda terminada. Marc reparte la siguiente.') : null;
        return h('button', {
          class: state.finished ? 'primary' : 'quiet',
          onclick: () => (state.finished || confirm('Aún hay gente jugando. ¿Repartir personajes nuevos a todos?')) && send({ type: 'newRound' }),
        }, 'Nueva ronda');
      });
    },
  };
}
