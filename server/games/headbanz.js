// Headbanz: cada uno ve los personajes de los demás, pero no el suyo.
import personajes from './headbanz-personajes.js';

const POINTS = [3, 2]; // primero y segundo; el resto, 1

// Personajes ya vistos esta noche. Vive fuera de la partida para que tampoco
// se repitan al terminar el juego y volver a empezarlo.
const used = new Set();

export function draw(inPlay, seen = used, all = personajes) {
  let free = all.filter(([name]) => !seen.has(name));
  if (!free.length) {
    // Se han gastado todos: se vuelve a empezar, sin tocar los que están en juego.
    seen.clear();
    free = all.filter(([name]) => !inPlay.includes(name));
  }
  const [name, who] = free[Math.floor(Math.random() * free.length)];
  seen.add(name);
  return { name, who };
}

export default {
  id: 'headbanz',
  name: 'Headbanz',
  description: 'Adivina qué famoso eres haciendo preguntas de sí o no.',

  create({ players, addPoints }) {
    let round = 0;
    let guessed = 0;
    const cards = new Map(); // idJugador -> { name, who, status, claimAt, misses, place, points }

    const deal = (id) => cards.set(id, {
      ...draw([...cards.values()].map((c) => c.name)),
      status: 'playing', claimAt: null, misses: 0, place: null, points: 0,
    });
    function newRound() {
      round += 1;
      guessed = 0;
      cards.clear();
      for (const p of players()) if (p.online) deal(p.id);
    }
    newRound();

    return {
      onJoin(id) { if (!cards.has(id)) deal(id); },
      onLeave(id) { cards.delete(id); },

      onAction(player, action) {
        const mine = cards.get(player.id);
        switch (action.type) {
          case 'claim':
            if (mine?.status === 'playing') mine.claimAt ??= Date.now();
            break;
          case 'unclaim':
            if (mine) mine.claimAt = null;
            break;
          case 'pass':
            if (mine?.status === 'playing') { mine.status = 'passed'; mine.claimAt = null; }
            break;
          case 'judge': {
            const card = cards.get(action.id);
            if (!card?.claimAt || action.id === player.id) break;
            card.claimAt = null;
            if (action.ok !== true) { card.misses += 1; break; }
            card.status = 'guessed';
            card.place = ++guessed;
            card.points = POINTS[card.place - 1] ?? 1;
            addPoints(action.id, card.points);
            break;
          }
          case 'newRound':
            if (player.isAdmin) newRound();
            break;
        }
      },

      view(viewer) {
        const online = new Set(players().filter((p) => p.online).map((p) => p.id));
        const claims = [...cards].filter(([, c]) => c.claimAt).sort((a, b) => a[1].claimAt - b[1].claimAt);
        return {
          round,
          finished: ![...cards].some(([id, c]) => c.status === 'playing' && online.has(id)),
          claims: claims.map(([id]) => id),
          cards: [...cards].map(([id, { name, who, status, misses, place, points }]) => {
            // El secreto: tu personaje no sale del servidor mientras no lo adivines.
            // La pantalla principal (viewer null) tampoco los enseña: la ve todo el mundo.
            const hidden = status === 'playing' && (id === viewer || viewer === null);
            return { id, status, misses, place, points, ...(!hidden && { name, who }) };
          }),
        };
      },
    };
  },
};
