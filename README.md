# Juegos de Fin de Año

Juegos para jugar con amigos desde el móvil, sincronizados en tiempo real. Todo corre en el PC de Marc:

- **Pantalla principal** (http://localhost:3000): el PC o la tele. Muestra el código QR, concede permisos y sigue las partidas.
- **Móviles**: un único enlace para todos. Cada uno pone su nombre, elige juego y pide permiso para entrar.
- **Túnel de Cloudflare**: hace que el enlace llegue a este PC sin tocar el router.

## La noche de la fiesta

1. Abre `JUGAR.bat` **con al menos media hora de margen** y deja la ventana abierta. Cloudflare puede tardar varios minutos en activar el enlace.
2. Abre http://localhost:3000 en el PC e inicia sesión como admin.
3. Cuando aparezca el código QR, que lo escaneen o envíales el enlace. Cambia cada vez que abres `JUGAR.bat`, así que no lo cierres en toda la noche.
4. Acepta a la gente según vaya pidiendo entrar. Puede haber varias partidas a la vez, con un máximo de 10 personas en cada juego.

Para jugar tú también, entra desde tu móvil como un invitado más. El PC no enseña secretos.

El PC no puede entrar en suspensión mientras jugáis.

## Los juegos

- **La Ruta de las Uvas** (2 a 10): tablero con dados especiales, campanas y un minijuego para todos al final de cada ronda. Hay 9 minijuegos y partidas de 5, 8 o 12 rondas. Con «Probar minijuegos» se ensayan sueltos.
- **Headbanz**: el móvil en la frente y a adivinar qué famoso eres.
- **Bingo cañí**: sin números, con personajes, palabras y pueblos.
- **Pulsador**: preguntas en voz alta y responde el primero que pulsa.

## Preparación (una sola vez)

1. Instala [Node.js](https://nodejs.org) y el túnel: `winget install --id Cloudflare.cloudflared`
2. `npm run admin` crea o cambia el usuario y la contraseña del admin. Se guarda solo un hash en `server/private/`, que nunca se sube a GitHub.

## Desarrollo

- `npm start` (lo mismo que `JUGAR.bat`): al cambiar algo en `server/` se reinicia solo el servidor de juegos. El túnel sigue abierto y el enlace no cambia.
- `npm run dev`: igual, pero sin túnel.
- `npm test`: pruebas.
- Para simular el PC y un móvil en un mismo navegador, abre `http://localhost:3000` y `http://127.0.0.1:3000`.

### Cambiar los personajes del Headbanz

Edita `server/games/headbanz-personajes.js`: una línea por personaje, `['Nombre', 'Quién es']`.

### Cambiar las bolas del bingo

Edita `server/games/bingo-bolas.js`: una línea por bola, `['emoji', 'Texto', 'Chascarrillo']`. Hay tres listas (personajes, palabras y pueblos) y los retos de la bola loca.
Los puntos, el tiempo entre bolas y la frecuencia de las bolas locas están al principio de `server/games/bingo.js`.

### Cambiar La Ruta de las Uvas

- `server/games/tablero-mapa.js`: las casillas y los dados especiales.
- `server/games/tablero.js`: las rondas, los precios y los premios, al principio.
- `server/games/tablero-minijuegos.js`: las reglas de cada minijuego. Para añadir uno hacen falta también su texto (`docs/games/tablero-datos.js`), su escenario en el PC (`docs/games/tablero-juegos-3d.js`) y su mando en el móvil (`docs/games/tablero-movil.js`).

El máximo de personas por juego es `MAX_IN_GAME`, en `server/room.js`.

### Añadir un juego

1. `server/games/<id>.js`: las reglas. Copia `pulsador.js`.
   `create({ players, addPoints, update, after })` devuelve:
   - `onAction(quien, accion)`: `quien.isAdmin` es true si viene de la pantalla principal (entonces `quien.id` es `null`).
   - `view(id)`: lo que ve ese jugador. `view(null)` es la pantalla principal, que ve todo el mundo: **no pongas secretos ahí**.
   - Opcionales: `onJoin(id)`, `onLeave(id)` y `onEnd()`.
2. `docs/games/<id>.js`: la pantalla. `mount(root, { me, send, serverNow })` devuelve `update(estado, jugadores)`. En la pantalla principal `me.id` es `null`.
3. Añádelo a la lista de `server/games/index.js`.
4. Opcional: su objeto en 3D, en la función `prop` de `docs/tres.js`, y su foto para los móviles en `docs/img/<id>.webp`. Sin ellos sale una estrella dorada.

### El aspecto

Todo es un plató de Nochevieja: telón, bombillas y papel de imprenta.

- `docs/style.css`: colores, letras y movimiento. Los colores están al principio.
- `docs/telon.js`: el telón. `docs/luces.js`: las bombillas. `docs/fiesta.js`: el confeti. `docs/sonido.js`: todos los sonidos y la voz.
- `docs/tres.js`: los objetos en 3D, solo en el PC. Los móviles usan fotos de esos mismos objetos, para no gastar batería. Si el PC no puede con el 3D, también usa las fotos.
- A las 00:00 todas las pantallas felicitan el año a la vez (`docs/countdown.js`).
