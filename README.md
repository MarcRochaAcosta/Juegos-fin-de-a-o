# Juegos de Fin de Año

Juegos para jugar con amigos desde el móvil, sincronizados en tiempo real.

- **La web** (`docs/`) se publica en GitHub Pages.
- **El servidor** (`server/`) corre en el PC de Marc y decide todo: turnos, puntos y quién ha pulsado antes.
- **Un túnel de Cloudflare** conecta las dos cosas sin tocar el router.

## La noche de la fiesta

1. Abre `JUGAR.bat` **con al menos media hora de margen** y deja la ventana abierta. Cloudflare puede tardar varios minutos en activar el enlace.
2. Envía a tus amigos el enlace cuando aparezca. Es distinto cada vez que abres `JUGAR.bat`, así que no lo cierres en toda la noche.
3. Entra en http://localhost:3000, pestaña **Admin**, y elige un juego.

El PC no puede entrar en suspensión mientras jugáis.

## Preparación (una sola vez)

1. Instala [Node.js](https://nodejs.org) y el túnel: `winget install --id Cloudflare.cloudflared`
2. En GitHub: **Settings → Pages → Deploy from a branch → `main` / `docs`**.
3. `npm run admin` crea o cambia el usuario y la contraseña del admin. Se guarda solo un hash en `server/private/`, que nunca se sube a GitHub.

## Desarrollo

- `npm start` (lo mismo que `JUGAR.bat`): al cambiar algo en `server/` se reinicia solo el servidor de juegos. El túnel sigue abierto y el enlace no cambia.
- `npm run dev`: igual, pero sin túnel.
- `npm test`: pruebas.
- Para simular dos jugadores en un mismo navegador, abre `http://localhost:3000` y `http://127.0.0.1:3000`.

### Cambiar los personajes del Headbanz

Edita `server/games/headbanz-personajes.js`: una línea por personaje, `['Nombre', 'Quién es']`.

### Añadir un juego

1. `server/games/<id>.js`: las reglas. Copia `pulsador.js`.
   `create({ players, addPoints, update, after })` devuelve `onAction(jugador, accion)` y `view(idJugador)`; lo que devuelve `view` es lo único que ve ese jugador, así que ahí se esconden los secretos.
2. `docs/games/<id>.js`: la pantalla. `mount(root, { me, send, serverNow })` devuelve `update(estado, jugadores)`.
3. Añádelo a la lista de `server/games/index.js`.
