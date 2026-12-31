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
5. Cuando estéis todos, «Ver partida» y **«¡Jugar!»** (en La Ruta, «¡Empezar!»). Primero sale un vídeo de broma con cómo se juega, protagonizado por vuestras fichas; mientras dura, los móviles dicen «¡Mirad la tele!». Se puede saltar (Esc), ir de escena en escena (← →) o jugar sin él. Para repetirlo, «Ver el vídeo».

Para jugar tú también, entra desde tu móvil como un invitado más. El PC no enseña secretos.

El PC no puede entrar en suspensión mientras jugáis.

## El vestidor

Cada persona se hace su ficha desde el móvil, tocando su nombre o «Personalizar»:

- **Cara**: un símbolo, una cara dibujada, su inicial, una foto o un dibujo hecho con el dedo.
- **Color, cuerpo, gorro, gafas y cuello**, con estampados y acabados (oro, purpurina, neón…).
- **Baile y rastro**, y **voz**: su nombre, su frase y su sonido.
- **Tu móvil**: el color de la pantalla y la vibración. Esto solo lo nota esa persona.

El aspecto sale en la tele en todos los juegos, y cada móvil lo recuerda para otro día. Dos personas no pueden llevar el mismo símbolo. Las fotos se guardan solo en `server/private/fotos`, en este PC, y se borran cuando esa persona deja la sala.

## Los juegos

- **La Ruta de las Uvas** (2 a 10): un viaje de 80 casillas del pueblo de la abuela a las campanadas de Barcelona, por ocho zonas llenas de memes y de Cataluña. Hay casillas buenas y casillas que fastidian (volver atrás, perder uvas, cambiar el sitio con otra persona o beber), retos que juzgan los demás, una ruleta, rondas locas, dados especiales, puertas donde se compran campanas y un minijuego para todos al final de cada ronda (hay 14). Cuando alguien llega a la meta queda una última ronda, que vale doble y acaba con las doce uvas. Se puede salir desde el pueblo, desde la Festa Major o desde el museo, según el rato que tengáis. Con «Probar minijuegos» se ensayan sueltos.
- **Headbanz**: el móvil en la frente y a adivinar qué famoso eres.
- **Bingo cañí**: sin números, con memes y famosos.
- **Pulsador**: preguntas en voz alta y responde el primero que pulsa.

## La música

Suena solo en el PC y cambia con el momento: fiesta en el menú y en el mapa, rápida en los minijuegos y bajita cuando se habla. Arriba se elige el estilo (pop, rap, villancicos o de todo), el volumen y se pasa de canción. El navegador no deja sonar nada hasta el primer clic.

Los villancicos son tradicionales y el resto está compuesto para la fiesta. Las partituras están en `musica/canciones.js`; si cambias una, `node musica/grabar.js` la vuelve a grabar (necesita ffmpeg).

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

Edita `server/games/bingo-bolas.js`: una línea por bola, `['emoji', 'Texto', 'Chascarrillo']`. Hay dos listas (personajes y memes) y los retos de la bola loca.
Los puntos, el tiempo entre bolas y la frecuencia de las bolas locas están al principio de `server/games/bingo.js`.

### Cambiar La Ruta de las Uvas

- `server/games/tablero-mapa.js`: las casillas en orden, los dados especiales, lo que pasa en cada parada con meme (`PARADAS`) y las cartas de «¿Meme?» (`MEMES`).
- `server/games/tablero.js`: los precios y los premios, al principio.
- `server/games/tablero-preguntas.js`: las preguntas de «¿Quién es más probable?» y las frases de «¿Verdad o trola?». Los retos están en `server/games/tablero-mapa.js`.
- `docs/games/tablero-datos.js`: los nombres, iconos y colores de zonas y casillas.
- `docs/games/mapa-decorado.js`: qué hay en cada sitio del mapa. `docs/games/mapa-figuras.js`: cómo es cada muñeco u objeto. `docs/games/mapa-catalunya.js`: lo catalán. `docs/games/mapa-festa.js`: la Festa Major y la Fira. `docs/games/mapa-terreno.js`: el camino, la isla, el mar y el cielo.
- `docs/games/tablero-escenarios.js`: el decorado de cada minijuego.
- `docs/games/arte/`: texturas, modelos escaneados y cielo, empaquetados para que carguen rápido.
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

### Cambiar los vídeos

No son archivos de vídeo: el PC los representa en directo, así que salen los nombres y las fichas de quienes juegan.

- `docs/videos/<id>.js`: el guion de cada juego. Una lista de escenas; cada una devuelve sus frases, y cada `|` de una frase dispara la animación siguiente.
- `docs/videos/fondos.js` y `docs/videos/piezas.js`: decorados y objetos. `docs/video.js` es el reproductor y `docs/video.css` su estilo.
- `docs/videos/voz/<id>.mp3` y `<id>.json`: la voz grabada (Jaime, hecha con [ElevenLabs](https://elevenlabs.io)) y en qué segundo está cada frase. Si cambias una frase del guion, o un juego no tiene grabación, esa frase la lee la voz del navegador.
- Lo que va entre paréntesis al final de una frase, como `(${a.n})`, se ve en el subtítulo pero la voz grabada no lo dice.
- `docs/antesala.js`: la espera de antes de jugar, en el PC y en el móvil.
- Un juego nuevo sin guion empieza directamente, sin vídeo.

### Añadir cosas al vestidor

- `docs/aspecto.js`: el catálogo entero (colores, símbolos, gorros, bailes…). El servidor usa este mismo archivo para dar por bueno lo que llega de los móviles.
- `docs/trazos.js`: la forma de cada cosa, compartida por el móvil y el PC. `docs/retrato.js` la dibuja en plano y `docs/ficha-3d.js` en 3D.
- `docs/vestidor.js`: la pantalla del móvil. `server/fotos.js`: las fotos.

En los juegos, cada jugador trae su `aspecto`: `dot(jugador)` pinta su cara y `retrato(jugador, { entero: true })` el muñeco entero.

### El aspecto

Todo es un plató de Nochevieja: telón, bombillas y papel de imprenta.

- `docs/style.css`: colores, letras y movimiento. Los colores están al principio.
- `docs/telon.js`: el telón. `docs/luces.js`: las bombillas. `docs/fiesta.js`: el confeti. `docs/sonido.js`: todos los sonidos y la voz.
- `docs/tres.js`: los objetos en 3D, solo en el PC. Los móviles usan fotos de esos mismos objetos, para no gastar batería. Si el PC no puede con el 3D, también usa las fotos.
- A las 00:00 todas las pantallas felicitan el año a la vez (`docs/countdown.js`).

## Créditos

Las texturas, los modelos escaneados y el cielo son de [Poly Haven](https://polyhaven.com), con licencia [CC0](https://polyhaven.com/license). El resto del mapa y los muñecos están hechos por código.
