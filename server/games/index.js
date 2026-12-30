// Lista de juegos. Para añadir uno: crea server/games/<id>.js y docs/games/<id>.js
// y súmalo aquí.
import headbanz from './headbanz.js';
import pulsador from './pulsador.js';

export const games = new Map([headbanz, pulsador].map((g) => [g.id, g]));
