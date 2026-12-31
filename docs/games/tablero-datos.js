// Los textos de La Ruta de las Uvas: zonas, casillas, dados y minijuegos.
export const ZONAS = [
  { nombre: 'El poble', icono: '🏡', que: 'Aquí empezó todo: en casa de la abuela y sin cobertura.', c1: '#b3122a', c2: '#fff6e1' },
  { nombre: 'Costa Brava', icono: '🏖️', que: 'Se vienen tentaciones, calas y gente corriendo por la playa.', c1: '#ff7a5a', c2: '#ffe14d' },
  { nombre: 'Festa Major', icono: '🍻', que: 'Gigantes, orquesta y una barra que no cierra. Aquí se avanza en zigzag.', c1: '#c4182a', c2: '#f0c04a' },
  { nombre: 'La Fira', icono: '🎡', que: 'Autos de choque, vagonetas y una grúa con muy mala leche.', c1: '#7a2fc4', c2: '#ffe14d' },
  { nombre: 'El barri', icono: '🍍', que: 'De 19 a 20 h, ojo con las piñas del revés. Y con el peaje.', c1: '#1f9a55', c2: '#fff6e1' },
  { nombre: "Museu d'internet", icono: '🐈', que: 'Todo lo que has visto a las tres de la mañana, en un solo edificio.', c1: '#ff5fb7', c2: '#6a2fc0' },
  { nombre: 'El Pirineu', icono: '🐧', que: 'Abrigaos. Y si veis un pingüino, no lo sigáis.', c1: '#3fa8ff', c2: '#ffffff' },
  { nombre: 'Barcelona', icono: '🎆', que: 'Es 31 de diciembre y todo el mundo va al mismo sitio que tú.', c1: '#e0202f', c2: '#f0b23e' },
];

// `mala`: castiga; en el mapa lleva el borde de rayas de peligro.
export const CASILLAS = {
  salida: { icono: '🏁', nombre: 'La salida', que: 'De aquí sale todo el mundo.', color: '#fff3dc', claro: true },
  meta: { icono: '🔔', nombre: 'Las campanadas', que: 'La meta: 3 campanas a quien llegue antes, 2 al siguiente y 1 al resto.', color: '#f6b92f', claro: true },
  puerta: { icono: '🔔', nombre: 'Puerta', que: 'Al pasar, cada 10 uvas se cambian por una campana.', color: '#b3122a' },
  uva: { icono: '+3', nombre: 'Uvas', que: 'Ganas 3 uvas.', color: '#8fbf2e' },
  carbon: { icono: '−3', nombre: 'Carbón', que: 'Pierdes 3 uvas.', color: '#33262b', mala: true },
  dado: { icono: '🎲', nombre: 'Dado', que: 'Te llevas un dado especial.', color: '#2f7fe0' },
  meme: { icono: '¿?', nombre: '¿Meme?', que: 'Sale una carta. Puede pasar cualquier cosa.', color: '#8a3fd6' },
  reto: { icono: '🎤', nombre: '¡Reto!', que: 'O lo haces, o te bebes 2 tragos. El resto vota si vale.', color: '#e0308a' },
  ruleta: { icono: '🎯', nombre: 'La ruleta', que: 'Gira y reza: hay uvas, tragos, viajes y una campana.', color: '#b8892a' },
  chupito: { icono: '🥃', nombre: 'Ratafia de l’àvia', que: 'Un trago y 2 uvas menos.', color: '#8a3a1a', mala: true },
  barra: { icono: '🍺', nombre: 'La última y nos vamos', color: '#a8681a', mala: true },
  gegants: { icono: '🤴', nombre: 'Baile de gigantes', color: '#7a1f3a', mala: true },
  xinxin: { icono: '🥂', nombre: 'Xin-xin!', color: '#d9861f' },
  aigua: { icono: '🚰', nombre: 'La font del seny', color: '#2f8fd6' },
  resaca: { icono: '😵', nombre: 'La resaca', color: '#4a5a4a', mala: true },
  russa: { icono: '🎢', nombre: 'La vagoneta', color: '#ff5a3a' },
  cotxes: { icono: '🚗', nombre: 'Autos de choque', color: '#d2282f' },
  tunel: { icono: '👻', nombre: 'El túnel del terror', color: '#3a1f56', mala: true },
  grua: { icono: '🏗️', nombre: 'La grúa', color: '#a87a10', mala: true },
  control: { icono: '🚔', nombre: 'Control de alcoholemia', color: '#1f3f7a', mala: true },
  tren: { icono: '🚆', nombre: 'Rodalies', que: 'Milagro: llega a la hora. Te lleva a la siguiente estación.', color: '#fff3dc', claro: true },
  llama: { icono: '🦙', nombre: 'Ola k ase', color: '#d23a7a' },
  emosido: { icono: '🤡', nombre: 'Emosido engañado', color: '#ef7f2a', mala: true },
  vaquilla: { icono: '🐂', nombre: '¡La vaquilla!', color: '#8a4a2a', mala: true },
  montoya: { icono: '🏃', nombre: '¡Montoya, por favor!', color: '#ff5a5a' },
  capibara: { icono: '🍊', nombre: 'Capibara zen', color: '#17a398' },
  barco: { icono: '🚢', nombre: 'El Ever Uva', color: '#2f8f5b', mala: true },
  pina: { icono: '🍍', nombre: 'La piña del revés', color: '#1f9a55' },
  tio: { icono: '🪵', nombre: 'Caga, tió', color: '#a5532f' },
  caganer: { icono: '💩', nombre: 'El caganer', color: '#6a4224', mala: true },
  sardana: { icono: '💃', nombre: 'La sardana', color: '#b3122a', mala: true },
  calcots: { icono: '🔥', nombre: 'La calçotada', color: '#5f8a2e' },
  peatge: { icono: '🚧', nombre: 'El peaje', color: '#1f4f9f', mala: true },
  error: { icono: '⚠️', nombre: 'Error 404', color: '#1330b8', mala: true },
  apagon: { icono: '🕯️', nombre: 'El gran apagón', color: '#1d1a33', mala: true },
  premio: { icono: '🎁', nombre: '100 uvas gratis', color: '#ff4f3a', mala: true },
  restauracion: { icono: '🖌️', nombre: 'La restauración', color: '#a5703f', mala: true },
  ladrones: { icono: '👑', nombre: 'El robo del siglo', color: '#e0a100' },
  estoncs: { icono: '📈', nombre: 'Estoncs', color: '#1f4fb0' },
  gato: { icono: '🐈', nombre: 'Oiiaioiiiai', color: '#ff5fb7' },
  pinguino: { icono: '🐧', nombre: 'El pingüino', color: '#3f7fc0', mala: true },
  mono: { icono: '🐒', nombre: 'El monito y su peluche', color: '#e0752a' },
  hielo: { icono: '🧊', nombre: "It's tiiiime!", color: '#2fa8e0' },
  edu: { icono: '☎️', nombre: 'Hola, soy Edu', color: '#3f8f5a' },
  cunado: { icono: '🧔', nombre: 'El cuñado', color: '#ef7f2a' },
  rodalies: { icono: '⏳', nombre: 'Tren con retraso', color: '#c2571a', mala: true },
  metro: { icono: '🚇', nombre: 'Metro Catalunya', color: '#c4182a' },
  nassos: { icono: '👃', nombre: "L'home dels nassos", color: '#5a4a8a', mala: true },
  grossa: { icono: '🎰', nombre: "La Grossa de Cap d'Any", color: '#c79a1a' },
  correfoc: { icono: '😈', nombre: 'El correfoc', color: '#8f1420', mala: true },
  atragantado: { icono: '🤢', nombre: 'Atragantón', color: '#7a9a2a', mala: true },
};

export const DADOS_TXT = {
  normal: { nombre: 'Normal', que: 'Del 1 al 6.' },
  doble: { nombre: 'Doble', que: 'Lanzas dos y se suman.' },
  carta: { nombre: 'A la carta', que: 'Eliges tú el número.' },
  todo: { nombre: 'Todo o nada', que: 'Sale un 1 o un 10.' },
  oro: { nombre: 'De oro', que: 'Lo que saques, también en uvas.' },
  ladron: { nombre: 'Ladrón', que: 'Quitas 2 uvas a quien adelantes.' },
};

// `que` se lee en la tele; `como`, en el móvil.
export const JUEGOS_TXT = {
  uvas: { nombre: 'Las doce uvas', que: 'Doce uvas al ritmo de un reloj que va a trompicones. Y cuando creáis que ya está, otra vez: de oído, más deprisa y valiendo el doble.', como: 'Toca cuando el aro llegue a la uva. En la segunda vuelta no hay aro: escucha la tele.' },
  cava: { nombre: 'Can Burbuja', que: 'En esta bodega el cava se abre a lo bruto. Agitad hasta que reviente, pero disimulad cuando mire el camarero o perderéis gas.', como: 'Toca lo más rápido que puedas. ¡Y ni un toque cuando mire el camarero!' },
  contar: { nombre: 'Uvas al vuelo', que: 'Al Ever Uva se le ha caído la carga. Primero, contad los racimos. En las otras dos rondas no sabréis qué había que contar hasta que haya pasado todo.', como: 'Mira la tele y fíjate en todo. Después dirás cuántos había.' },
  petardo: { nombre: 'El correfoc', que: 'Tres petardos, y ninguna mecha dura lo mismo. Suma los segundos que aguantes de cada uno; si te explota, ese no cuenta.', como: 'Mantén el dedo puesto y suéltalo antes de la explosión. Tres veces.' },
  luces: { nombre: 'El coro viral', que: 'Cangrejo, pato, rana y pingüino cantan en orden. Hay que repetirlo de memoria. Cada vez es más largo y más rápido… y de vez en cuando, al revés.', como: 'Mira la tele y repite el orden. Si pone «al revés», del último al primero.' },
  abuela: { nombre: 'Un, dos, tres, pica paret', que: 'Un pasillo larguísimo y una abuela con mucha mala idea: a veces hace el amago y no se gira. Si os pilla corriendo, vuela la zapatilla.', como: 'Mantén el dedo para correr. ¡Suelta en cuanto se gire!' },
  cuerda: { nombre: '¿Con cebolla o sin cebolla?', que: 'El debate de siempre, resuelto como toca: tirando de una cuerda. Al mejor de tres, que con la tortilla no se juega.', como: 'Toca sin parar para tirar de la cuerda.' },
  rifa: { nombre: 'La Grossa', que: 'Cuatro sorteos. Te llevas tantos puntos como tu número, siempre que no lo haya elegido nadie más. El último vale doble.', como: 'Elige un número en secreto: alto, pero que no lo repita nadie.' },
  brindis: { nombre: '¡Brindis!', que: 'Cena en la azotea, y hay gato. Siete brindis. Levantad la copa en cuanto salga «¡Brindis!», bien escrito. Hay palabras que se le parecen muchísimo, y picar resta.', como: 'Toca solo cuando ponga «¡Brindis!».' },
  cana: { nombre: 'La caña perfecta', que: 'Cinco cañas, una raya en el vaso y un pulso que ya no es el de las ocho. Cada grifo va a su velocidad. Si se derrama, cero.', como: 'Mantén para servir y suelta en la raya. Las dos últimas, mirando la tele.' },
  patata: { nombre: 'El turrón caliente', que: 'Recién sacado del horno y con la mecha encendida. Pasadlo rápido: a quien le explote en las manos, bebe. Si sois pocos, cada uno aguanta dos explosiones.', como: 'Si te llega, toca a quién se lo pasas. ¡Corre!' },
  votos: { nombre: '¿Quién es más probable?', que: 'Preguntas con mala leche sobre la gente de esta sala. Bebe la persona más votada, y puntúa quien la ha votado.', como: 'Vota sin miedo: el voto es secreto. En la tele solo sale cuántos votos se lleva cada persona.' },
  trola: { nombre: '¿Verdad o trola?', que: 'Ocho frases que suenan a grupo de WhatsApp de la familia. ¿Es verdad o te la están colando? Cuanto antes, más puntos.', como: 'Decide si es verdad o trola. Acertar rápido vale más.' },
  topos: { nombre: 'Caza uvas', que: 'Las uvas asoman y se esconden. La dorada vale 3 y el carbón resta 3. Y conforme avanza la noche, todo va más deprisa y con más carbón.', como: 'Toca las uvas en cuanto salgan. El carbón, ni tocarlo.' },
};

// Los ocho sectores de la ruleta, en el mismo orden que en el servidor.
export const RULETA = [
  { id: 'uvas', icono: '🍇', color: '#6f9a24' },
  { id: 'bebe', icono: '🍷', color: '#8f1326' },
  { id: 'avanza', icono: '🚀', color: '#2f7fe0' },
  { id: 'todos', icono: '🍻', color: '#d9861f' },
  { id: 'campana', icono: '🔔', color: '#e8b52c' },
  { id: 'atras', icono: '💩', color: '#4a3040' },
  { id: 'dado', icono: '🎲', color: '#8a3fd6' },
  { id: 'otros', icono: '😈', color: '#e0308a' },
];
export const LOCAS_TXT = {
  lluvia: { icono: '🌧️', nombre: 'Lluvia de uvas', que: '5 uvas para todo el mundo, así, por la cara.' },
  turbo: { icono: '🚀', nombre: 'Modo turbo', que: 'Esta ronda, todos los dados suman 3 más.' },
  barra: { icono: '🍻', nombre: 'Barra lliure', que: 'Los tragos van dobles. Y las uvas del minijuego, también.' },
  ladrones: { icono: '🥷', nombre: 'Noche de carteristas', que: 'Al adelantar a alguien, le quitas 2 uvas.' },
};

export const PREMIOS_TXT = {
  minis: 'Quien más minijuegos ha ganado',
  carbon: 'Quien más veces ha pisado carbón',
  atras: 'Quien más casillas ha andado hacia atrás',
  memes: 'Quien más memes ha vivido en sus carnes',
  tragos: 'Quien más ha bebido. Un aplauso y un vaso de agua',
  cambio: 'Cada 15 uvas que sobran, una campana',
};
// Cuándo sale de viaje la ficha tras un aviso, y cuánto tarda: primero da tiempo a leerlo.
export const viajeDe = (av) => (av.tipo === 'tren' ? [350, Math.round(av.ms * 0.5)] : [Math.round(av.ms * 0.52), 1250]);
// Lo que pasa volando en «Uvas al vuelo»
export const COSAS_TXT = { '🍇': ['Cuántos racimos', 'racimos'], '🦆': ['Cuántos patos', 'patos'], '🥐': ['Cuántos cruasanes', 'cruasanes'], '🐈': ['Cuántos gatos', 'gatos'], '🍍': ['Cuántas piñas', 'piñas'], '⚽': ['Cuántos balones', 'balones'], '📻': ['Cuántas radios', 'radios'] };
export const juntar = (nombres) => (nombres.length < 2 ? nombres[0] ?? '' : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`);
export const tragosTxt = (n) => `${n} ${n === 1 ? 'trago' : 'tragos'}`;
export const uvasTxt = (n) => `${n} ${Math.abs(n) === 1 ? 'uva' : 'uvas'}`;
