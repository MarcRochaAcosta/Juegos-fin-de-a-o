// Carga y pinta la pantalla de un juego (docs/games/<id>.js) dentro de un hueco.
import { h } from './dom.js';

export function createStage(root, options) {
  let mounted = null; // { id, ui, pending }

  function clear() {
    if (!mounted) return;
    mounted.ui?.unmount?.();
    mounted = null;
    root.replaceChildren();
  }

  async function show(id, state, players) {
    if (mounted?.id !== id) {
      clear();
      if (!/^[a-z0-9-]+$/.test(id)) return;
      const slot = mounted = { id, ui: null, pending: null };
      const el = h('div');
      root.replaceChildren(el);
      slot.pending = [state, players];
      try {
        const game = await import(`./games/${id}.js`);
        if (mounted !== slot) return; // se cambió de juego mientras cargaba
        const ui = await game.mount(el, options(id));
        if (mounted !== slot) return ui.unmount?.();
        slot.ui = ui;
      } catch (err) {
        console.error(err);
        el.textContent = 'No se ha podido cargar el juego. Recarga la página.';
        return;
      }
      [state, players] = slot.pending;
    }
    mounted.pending = [state, players]; // si aún carga, se pintará lo último
    mounted.ui?.update(state, players);
  }

  return { show, clear };
}
