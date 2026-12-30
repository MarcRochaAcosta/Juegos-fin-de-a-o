// Juego de ejemplo y plantilla: el primero que pulsa se lleva el turno de respuesta.
export default {
  id: 'pulsador',
  name: 'Pulsador',
  description: 'Marc pregunta en voz alta. El primero que pulsa, responde.',

  create({ addPoints }) {
    let open = false;
    let presses = []; // [{ id, at }] en orden de llegada al servidor

    return {
      onAction(player, action) {
        if (action.type === 'press' && player.id && open && !presses.some((p) => p.id === player.id)) {
          presses.push({ id: player.id, at: Date.now() });
        }
        if (!player.isAdmin) return;
        if (action.type === 'open') { open = true; presses = []; }
        if (action.type === 'correct' && presses.length) {
          addPoints(presses[0].id, 1);
          open = false;
          presses = [];
        }
        if (action.type === 'wrong') presses.shift();
      },
      onLeave(id) { presses = presses.filter((p) => p.id !== id); },
      view() {
        const first = presses[0]?.at;
        return { open, presses: presses.map((p) => ({ id: p.id, delay: p.at - first })) };
      },
    };
  },
};
