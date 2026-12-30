// Los textos de La Ruta de las Uvas: casillas, dados y minijuegos.
export const CASILLAS = {
  sol: { icono: '☀️', nombre: 'Puerta del Sol', que: 'Cada vuelta, 5 uvas.', color: '#f6b92f' },
  uva: { icono: '+3', nombre: 'Uvas', que: 'Ganas 3 uvas.', color: '#8fbf2e' },
  carbon: { icono: '−3', nombre: 'Carbón', que: 'Pierdes 3 uvas.', color: '#33262b' },
  dado: { icono: '🎲', nombre: 'Dado', que: 'Te llevas un dado especial.', color: '#2f7fe0' },
  suerte: { icono: '¿?', nombre: 'Suerte', que: 'Puede pasar cualquier cosa.', color: '#8a3fd6' },
  ave: { icono: '🚄', nombre: 'AVE', que: 'Viajas a la otra estación.', color: '#fff3dc' },
  cunado: { icono: '🧔', nombre: 'El cuñado', que: 'Le saca 5 uvas a alguien y te las da.', color: '#ef7f2a' },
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
  uvas: { nombre: 'Las doce uvas', que: 'Suenan las campanadas y no van a un ritmo fijo. Hay que comerse una uva justo en cada una.', como: 'Toca cuando el aro llegue a la uva.' },
  cava: { nombre: '¡Que salte el corcho!', que: 'Agitad la botella hasta que reviente. Gana quien descorche antes.', como: 'Toca la botella lo más rápido que puedas.' },
  contar: { nombre: 'Uvas al vuelo', que: 'Van a pasar volando muchas cosas. ¿Cuántas uvas has visto? Solo cuentan las uvas.', como: 'Mira la tele. Al final dirás cuántas uvas había.' },
  petardo: { nombre: 'El petardo', que: 'La mecha está encendida y nadie sabe cuánto le queda. Gana quien aguante más sin que le explote.', como: 'Mantén el dedo puesto y suéltalo antes de la explosión.' },
  luces: { nombre: 'Luces de Navidad', que: 'Las luces se encienden en orden. Hay que repetirlo de memoria, y cada vez es más largo.', como: 'Mira la tele y repite el orden.' },
  abuela: { nombre: 'Un, dos, tres, abuelita inglesa', que: 'Corred hasta la abuela cuando no mire. Si os pilla corriendo, os manda hacia atrás.', como: 'Mantén el dedo para correr. ¡Suelta en cuanto se gire!' },
  cuerda: { nombre: 'Tira y afloja', que: 'Dos equipos y una cuerda. Gana el que se lleve el lazo a su lado.', como: 'Toca sin parar para tirar de la cuerda.' },
  rifa: { nombre: 'La rifa', que: 'Gana el número más alto que no haya elegido nadie más. Si dos coinciden, los dos fuera.', como: 'Elige un número en secreto.' },
  brindis: { nombre: '¡Brindis!', que: 'Levantad la copa en cuanto salga la palabra «¡Brindis!». Ojo, que hay otras que se le parecen.', como: 'Toca solo cuando ponga «¡Brindis!».' },
};

export const PREMIOS_TXT = {
  minis: 'Quien más minijuegos ha ganado',
  carbon: 'Quien más veces ha pisado carbón',
  pasos: 'Quien más ha andado',
};
export const juntar = (nombres) => (nombres.length < 2 ? nombres[0] ?? '' : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`);
export const uvasTxt = (n) => `${n} ${Math.abs(n) === 1 ? 'uva' : 'uvas'}`;
