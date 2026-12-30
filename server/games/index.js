// Lista de juegos. Para añadir uno: crea server/games/<id>.js y docs/games/<id>.js
// y súmalo aquí.
import pulsador from './pulsador.js';

export const games = new Map([pulsador].map((g) => [g.id, g]));
