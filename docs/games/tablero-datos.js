// Los textos de La Ruta de las Uvas: zonas, casillas, dados y minijuegos.
export const ZONAS = [
  { nombre: 'El poble', icono: '🏡', que: 'Aquí empezó todo: en casa de la abuela y sin cobertura.', c1: '#b3122a', c2: '#fff6e1' },
  { nombre: 'Costa Brava', icono: '🏖️', que: 'Se vienen tentaciones, calas y gente corriendo por la playa.', c1: '#ff7a5a', c2: '#ffe14d' },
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
  uvas: { nombre: 'Las doce uvas', que: 'Plaça llena y las campanadas a su ritmo, que nunca es fijo. Hay que comerse una uva justo en cada una.', como: 'Toca cuando el aro llegue a la uva.' },
  cava: { nombre: 'Can Burbuja', que: 'En esta bodega el cava se abre a lo bruto. Agitad la botella hasta que reviente: gana quien descorche antes.', como: 'Toca la botella lo más rápido que puedas.' },
  contar: { nombre: 'Uvas al vuelo', que: 'Al Ever Uva se le ha caído la carga. Pasarán patos, cruasanes y algún gato: contad solo los racimos.', como: 'Mira la tele. Al final dirás cuántos racimos había.' },
  petardo: { nombre: 'El correfoc', que: 'La mecha está encendida y el caganer, ocupado. Nadie sabe cuánto queda: gana quien aguante más sin que le explote.', como: 'Mantén el dedo puesto y suéltalo antes de la explosión.' },
  luces: { nombre: 'El coro viral', que: 'Cangrejo, pato, rana y pingüino cantan en orden. Hay que repetirlo de memoria, y cada vez es más largo.', como: 'Mira la tele y repite el orden.' },
  abuela: { nombre: 'Un, dos, tres, pica paret', que: 'Corred hacia la abuela cuando cuente contra la pared. Si os pilla corriendo, vuela la zapatilla y vais hacia atrás.', como: 'Mantén el dedo para correr. ¡Suelta en cuanto se gire!' },
  cuerda: { nombre: '¿Con cebolla o sin cebolla?', que: 'El debate de siempre, resuelto como toca: tirando de una cuerda. Gana el equipo que se lleve la tortilla.', como: 'Toca sin parar para tirar de la cuerda.' },
  rifa: { nombre: 'La Grossa', que: 'Lo importante es la salud, pero gana el número más alto que no haya elegido nadie más. Si dos coinciden, los dos fuera.', como: 'Elige un número en secreto.' },
  brindis: { nombre: '¡Brindis!', que: 'Cena en la azotea, y hay gato. Levantad la copa en cuanto salga la palabra «¡Brindis!». Ojo, que hay otras que se le parecen.', como: 'Toca solo cuando ponga «¡Brindis!».' },
};

export const PREMIOS_TXT = {
  minis: 'Quien más minijuegos ha ganado',
  carbon: 'Quien más veces ha pisado carbón',
  atras: 'Quien más casillas ha andado hacia atrás',
  memes: 'Quien más memes ha vivido en sus carnes',
  cambio: 'Cada 15 uvas que sobran, una campana',
};
export const juntar = (nombres) => (nombres.length < 2 ? nombres[0] ?? '' : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`);
export const uvasTxt = (n) => `${n} ${Math.abs(n) === 1 ? 'uva' : 'uvas'}`;
