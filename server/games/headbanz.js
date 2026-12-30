// Headbanz: cada uno se pone el móvil en la frente con su personaje, de cara a
// los demás, y lo adivina haciendo preguntas.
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
  description: 'El móvil en la frente y a adivinar qué famoso eres.',

  create({ players, addPoints }) {
    let round = 0;
    let guessed = 0;
    let dealt = 0;
    const cards = new Map(); // idJugador -> { key, name, who, status, up, place, points }

    const deal = (id) => cards.set(id, {
      key: ++dealt, ...draw([...cards.values()].map((c) => c.name)),
      status: 'playing', up: false, place: null, points: 0,
    });
    function newRound() {
      round += 1;
      guessed = 0;
      cards.clear();
      for (const p of players()) if (p.online) deal(p.id);
    }
    newRound();

    function finish(id, status) {
      const card = cards.get(id);
      if (card?.status !== 'playing') return;
      card.status = status;
      card.up = false;
      if (status !== 'guessed') return;
      card.place = ++guessed;
      card.points = POINTS[card.place - 1] ?? 1;
      addPoints(id, card.points);
    }

    return {
      onJoin(id) { if (!cards.has(id)) deal(id); },
      onLeave(id) { cards.delete(id); },

      onAction(who, action) {
        // Desde el PC se puede marcar el acierto de cualquiera; un jugador, solo el suyo.
        const id = who.isAdmin ? action.id : who.id;
        const card = cards.get(id);
        if (action.type === 'guessed') finish(id, 'guessed');
        if (action.type === 'pass') finish(id, 'passed');
        if (action.type === 'up' && card?.status === 'playing') card.up = action.up === true;
        if (action.type === 'newRound' && who.isAdmin) newRound();
      },

      view(viewer) {
        const online = new Set(players().filter((p) => p.online).map((p) => p.id));
        return {
          round,
          finished: ![...cards].some(([id, c]) => c.status === 'playing' && online.has(id)),
          cards: [...cards].map(([id, { key, name, who, status, up, place, points }]) => {
            // El personaje solo se envía al móvil de su dueño, y cuando ya va a la
            // frente. El PC y los demás móviles no lo reciben hasta que se acierta.
            const visible = status !== 'playing' || (id === viewer && up);
            return { id, key, status, up, place, points, ...(visible && { name, who }) };
          }),
        };
      },
    };
  },
};
