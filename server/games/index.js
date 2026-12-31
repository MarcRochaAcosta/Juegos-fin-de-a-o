// Lista de juegos. Para añadir uno: crea server/games/<id>.js y docs/games/<id>.js
// y súmalo aquí.
import bingo from './bingo.js';
import headbanz from './headbanz.js';
import tablero from './tablero.js';

export const games = new Map([tablero, headbanz, bingo].map((g) => [g.id, g]));
