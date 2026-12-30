// El camino, los dados, las paradas con meme y las cartas. Aquí se ajusta casi todo el juego.

// Casillas en orden: seis zonas de diez. La 0 es la salida y la última, la meta.
// Las «puerta» (10, 20, 30…) abren zona y venden campanas a quien pasa.
export const MAPA = [
  // 1. El poble
  'salida', 'uva', 'dado', 'llama', 'meme', 'carbon', 'emosido', 'tio', 'caganer', 'vaquilla',
  // 2. La Costa Brava de las tentaciones
  'puerta', 'uva', 'montoya', 'carbon', 'dado', 'capibara', 'meme', 'tren', 'barco', 'sardana',
  // 3. El barri
  'puerta', 'uva', 'pina', 'carbon', 'calcots', 'peatge', 'tren', 'apagon', 'dado', 'premio',
  // 4. Museu d'internet
  'puerta', 'uva', 'restauracion', 'dado', 'ladrones', 'meme', 'estoncs', 'carbon', 'gato', 'error',
  // 5. El Pirineu
  'puerta', 'uva', 'pinguino', 'dado', 'mono', 'carbon', 'hielo', 'meme', 'edu', 'cunado',
  // 6. Barcelona, 31 de diciembre
  'puerta', 'rodalies', 'metro', 'nassos', 'grossa', 'dado', 'correfoc', 'atragantado', 'uva', 'meta',
];
export const META = MAPA.length - 1;
// Desde dónde se puede empezar: cuanto más adelante, más corta la partida.
export const SALIDAS = [30, 20, 0];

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

// `mala` en tablero-datos.js marca las que castigan.
// Paradas con meme: cada una tiene su decorado en el mapa.
// La función recibe las herramientas de la partida y devuelve el texto que se lee.
const pierde = (n, bien, libre) => (n ? bien(n) : libre);
export const PARADAS = {
  llama: (j) => { j.mover(3); return 'La llama te sube a caballito: avanzas 3 casillas.'; },
  emosido: (j) => pierde(-j.dar(-4), (n) => `Compraste uvas por Wallapop y venían pasas. Pierdes ${n}.`, 'Vienes a poner una reclamación, pero no tenías ni una uva.'),
  tio: (j) => { j.dar(3); j.dado(); return 'Le das con el bastón, le cantas la canción y el tió caga: 3 uvas y un dado especial.'; },
  caganer: (j) => { const n = -j.dar(-3); j.mover(-1); return `Dicen que pisarlo da suerte. No la da: ${n ? `pierdes ${n} ${n === 1 ? 'uva' : 'uvas'} limpiando el zapato` : 'te quedas sin zapato'} y retrocedes 1 casilla.`; },
  vaquilla: (j) => { j.mover(-3); return '¡Que viene la vaquilla! Sales volando 3 casillas hacia atrás.'; },
  montoya: (j) => { j.mover(4); return 'Echas a correr por la playa y no hay quien te pare: 4 casillas.'; },
  capibara: (j) => { j.dar(6); return 'Te metes en el jacuzzi con la capibara. Paz interior y 6 uvas.'; },
  barco: (j) => { j.mover(-2); return 'El Ever Uva se ha quedado atravesado. Das un rodeo: 2 casillas atrás.'; },
  sardana: (j) => (j.girar() ? '¡Todo el mundo a la rotllana! La sardana da la vuelta y cada persona acaba en el sitio de otra.' : 'Empieza una sardana, pero estáis todos en el mismo sitio y no cabe nadie más.'),
  pina: (j) => { const quien = j.pareja(4); return quien ? `Piña del revés en el carro… ¡y ${quien} también! Hay cita: 4 uvas por cabeza.` : 'Piña del revés en el carro, y nadie más en el pasillo.'; },
  calcots: (j) => { j.todos(2); j.dar(2); return 'Calçotada improvisada: 2 uvas para todo el mundo y 2 más para ti, que has traído el romesco.'; },
  peatge: (j) => { if (j.uvas() >= 4) { j.dar(-4); return 'Peaje de la AP-7. Decían que lo habían quitado, pero pagas 4 uvas.'; } j.mover(-4); return 'Peaje de la AP-7: cuesta 4 uvas y no te llega. Media vuelta, 4 casillas atrás.'; },
  apagon: (j) => { j.todos(-2); return 'Se va la luz en toda la península. Cada persona pierde 2 uvas a oscuras.'; },
  premio: (j) => pierde(-j.dar(-3), (n) => `¡Has escaneado el código! No había 100 uvas. Pierdes ${n} y te llevas la canción.`, 'Has escaneado el código y ni uvas ni nada: solo la canción.'),
  restauracion: (j) => { const quien = j.cambiar(); return quien ? `Te han restaurado y ahora no se sabe quién es quién: ${quien} y tú os cambiáis de sitio.` : 'Te han restaurado. Has quedado… diferente.'; },
  ladrones: (j) => { const r = j.robar(6); return r ? `Con chaleco amarillo nadie pregunta. Le quitas ${r.n} uvas a ${r.quien}.` : 'Golpe perfecto, pero la vitrina estaba vacía.'; },
  estoncs: (j) => { const n = j.dar(Math.min(10, Math.max(3, j.uvas()))); return `Inviertes en uvas y sube todo. Ganas ${n}.`; },
  gato: (j) => { const n = 1 + Math.floor(Math.random() * 6); j.mover(n); return `El gato empieza a dar vueltas y te lanza ${n} ${n === 1 ? 'casilla' : 'casillas'}.`; },
  error: (j) => { const n = j.volver(); return n ? `Error 404: casilla no encontrada. Te reinicias y vuelves a la última puerta, ${n} casillas atrás.` : 'Error 404: casilla no encontrada. Has apagado y encendido, y ya está.'; },
  pinguino: (j) => { j.mover(-3); j.dado(); return 'Sigues al pingüino hacia la montaña. Pierdes 3 casillas y encuentras un dado… y a ti.'; },
  mono: (j) => { j.pedir(1); return 'El monito te presta su peluche. Todo el mundo se emociona y te da 1 uva.'; },
  hielo: (j) => { j.todos(3); return 'Se ha descongelado la diva: ya es Navidad. 3 uvas para todo el mundo.'; },
  edu: (j) => { j.dado(); j.dado(); return '¡Feliz Navidad! Edu te manda dados especiales por si no te acuerdas de él.'; },
  rodalies: (j) => { j.mover(-4); return 'Avería en la catenaria. El tren da media vuelta contigo dentro: 4 casillas atrás.'; },
  metro: (j) => { j.mover(2); return 'Pillas el metro justo cuando pita: avanzas 2 casillas.'; },
  nassos: (j) => { const quien = j.cambiar(); return quien ? `L'home dels nassos tiene tantas narices como días le quedan al año. Se lía contando y te cambia por ${quien}.` : 'L\'home dels nassos te mira, cuenta sus narices y se va.'; },
  grossa: (j) => { if (Math.random() < 0.4) { j.campana(); return '¡Ha tocado la Grossa! No es dinero, es mejor: una campana.'; } j.dar(4); return 'No te toca la Grossa, pero sí el reintegro: 4 uvas. «Lo importante es la salud».'; },
  correfoc: (j) => { const n = j.asusta(3, 4); return n > 1 ? `¡Correfoc! Sales por piernas 3 casillas atrás, y contigo ${n === 2 ? 'la otra persona que tenías' : `las otras ${n - 1} personas que tenías`} cerca.` : '¡Correfoc! Con jersey de lana no se juega: 3 casillas atrás.'; },
  atragantado: (j) => { j.mover(-3); return 'Te atragantas en la tercera uva. Paras a toser: 3 casillas atrás.'; },
  cunado: (j) => { const r = j.robar(5); return r ? `Tu cuñado convence a ${r.quien} de invertir contigo: ganas ${r.n} uvas.` : 'Tu cuñado viene a pedir, pero nadie tiene uvas.'; },
};

// Cartas de «¿Meme?»: `veces` es cuántas hay de cada una. `t` es el titular.
export const MEMES = [
  { veces: 2, t: 'Más mil de aura', hace: (j) => { j.dar(7); return 'Has entrado en la cena a cámara lenta. Ganas 7 uvas.'; } },
  { veces: 2, t: 'Menos mil de aura', hace: (j) => pierde(-j.dar(-5), (n) => `Has saludado a alguien que no te saludaba. Pierdes ${n} uvas.`, 'Has saludado a alguien que no te saludaba. Por suerte no tenías uvas.') },
  { veces: 2, t: 'Bizum de 2,30 €', hace: (j) => { j.pedir(2); return 'Reclamas lo del hielo a todo el grupo: cada persona te da 2 uvas.'; } },
  { veces: 2, t: 'Esta ronda la pago yo', hace: (j) => { j.pedir(-1); return 'Se te ha calentado la boca: das 1 uva a cada persona.'; } },
  { veces: 1, t: '¿Con cebolla o sin cebolla?', hace: (j) => { j.todos(-1); return 'Se lía en el grupo de WhatsApp. Cada persona pierde 1 uva discutiendo.'; } },
  { veces: 2, t: 'Turrón de Dubái', hace: (j) => { j.mover(-2); return 'Haces dos horas de cola para probarlo. Retrocedes 2 casillas.'; } },
  { veces: 2, t: 'Patinete sin frenos', hace: (j) => { j.mover(4); return 'Cuesta abajo y sin manos: avanzas 4 casillas.'; } },
  { veces: 2, t: 'Nadie: … Tú:', hace: (j) => { const quien = j.cambiar(); return quien ? `Te plantas en el sitio de ${quien} y ${quien} en el tuyo.` : 'Te plantas en medio de la pista. Sin motivo.'; } },
  { veces: 2, t: 'Unboxing', hace: (j) => { j.dado(); return 'Abres la bolsa de cotillón en directo: dentro había un dado especial.'; } },
  { veces: 2, t: 'Audio de 7 minutos', hace: (j) => pierde(-j.dar(-3), (n) => `Lo escuchas entero y no decía nada. Pierdes ${n} uvas.`, 'Lo escuchas entero y no decía nada.') },
  { veces: 2, t: 'Debí comer más uvas', hace: (j) => { j.todos(3); return 'Dos sillas de plástico y mucha nostalgia: 3 uvas para todo el mundo.'; } },
  { veces: 2, t: 'Hasta luego, Mari Carmen', hace: (j) => { j.mover(3); return 'Te vas sin despedirte. Avanzas 3 casillas.'; } },
  { veces: 2, t: '¿Has apagado el gas?', hace: (j) => { const n = j.volver(); return n ? `Ya ibas por la autopista. Vuelves a comprobarlo: ${n} ${n === 1 ? 'casilla' : 'casillas'} atrás, a la última puerta.` : 'Vuelves a mirarlo. Estaba apagado. Siempre está apagado.'; } },
  { veces: 2, t: '¿Quién va a por hielo?', hace: (j) => { j.mover(-4); return 'Has dicho «yo no» el último. Te toca bajar a la gasolinera: 4 casillas atrás.'; } },
  { veces: 2, t: 'Cambio de sitio en la mesa', hace: (j) => (j.girar() ? 'La abuela no quiere parejas juntas. Todo el mundo se levanta y se sienta en el sitio de otra persona.' : 'La abuela quiere cambiaros de sitio, pero ya estáis todos en la misma silla.') },
  { veces: 2, t: 'Operación salida', hace: (j) => { j.mover(-3); return 'Todo el mundo ha tenido la misma idea: caravana en la C-32. Retrocedes 3 casillas.'; } },
  { veces: 1, t: 'Seny i rauxa', hace: (j) => { j.dado(); j.mover(-1); return 'El seny te dice que esperes y la rauxa te da un dado especial. Retrocedes 1 casilla.'; } },
  { veces: 1, t: 'Se viene', hace: (j) => { j.campana(); return 'No sabías qué se venía, y era una campana gratis.'; } },
];
