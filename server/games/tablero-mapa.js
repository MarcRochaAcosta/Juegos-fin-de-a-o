// El tablero, los dados y las cartas de suerte. Aquí se ajusta casi todo el juego.

// Casillas, en orden. La 0 es la salida (Puerta del Sol) y la última lleva otra vez a ella.
export const MAPA = [
  'sol', 'uva', 'dado', 'uva', 'carbon', 'suerte', 'uva', 'ave', 'uva', 'cunado', 'dado', 'uva',
  'suerte', 'carbon', 'uva', 'dado', 'uva', 'suerte', 'ave', 'uva', 'carbon', 'cunado', 'dado', 'uva',
];

// Caras de cada dado. «carta» no se lanza: se elige el número.
export const DADOS = {
  normal: { caras: [1, 2, 3, 4, 5, 6] },
  doble: { caras: [1, 2, 3, 4, 5, 6], veces: 2 },
  carta: { caras: [1, 2, 3, 4, 5, 6], elegir: true },
  todo: { caras: [1, 1, 1, 10, 10, 10] },
  oro: { caras: [1, 2, 3, 4, 5, 6] }, // además, regala tantas uvas como saque
  ladron: { caras: [1, 2, 3, 4, 5, 6] }, // además, quita 2 uvas a cada persona que adelanta
};
export const ESPECIALES = Object.keys(DADOS).filter((d) => d !== 'normal');

// Cartas de suerte: `veces` es cuántas hay de cada una en el mazo.
// `hace(j)` recibe las herramientas de la partida y devuelve el texto que se lee.
export const SUERTE = [
  { veces: 3, hace: (j) => { j.dar(8); return '¡Te ha tocado la pedrea! Ganas 8 uvas.'; } },
  { veces: 2, hace: (j) => { j.dar(-6); return 'Cena de empresa y pagas tú. Pierdes 6 uvas.'; } },
  { veces: 2, hace: (j) => { j.pedir(2); return 'Pides el aguinaldo: cada persona te da 2 uvas.'; } },
  { veces: 2, hace: (j) => { j.pedir(-1); return 'Invitas a una ronda: das 1 uva a cada persona.'; } },
  { veces: 2, hace: (j) => { j.mover(-3); return 'Turrón del duro. Retrocedes 3 casillas buscando la muela.'; } },
  { veces: 2, hace: (j) => { j.mover(3); return 'Pillas un patinete. Avanzas 3 casillas.'; } },
  { veces: 2, hace: (j) => { const otro = j.cambiar(); return otro ? `Cambiazo: tú y ${otro} os cambiáis de sitio.` : 'Cambiazo… pero no hay nadie con quien cambiar.'; } },
  { veces: 2, hace: (j) => { j.dado(); return 'Bolsa de cotillón: dentro había un dado especial.'; } },
  { veces: 2, hace: (j) => { j.todos(3); return 'Los Reyes se han adelantado: 3 uvas para todo el mundo.'; } },
  { veces: 1, hace: (j) => { j.campana(); return '¡El Gordo! Te llevas una campana gratis.'; } },
];
