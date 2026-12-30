// La Ruta de las Uvas. El PC enseña el tablero; el móvil es el mando.
export async function mount(root, options) {
  const { montar } = await import(options.me.isAdmin ? './tablero-tele.js' : './tablero-movil.js');
  return montar(root, options);
}
