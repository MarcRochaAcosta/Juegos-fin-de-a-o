// El camino, los dados, las paradas con meme y las cartas. Aquí se ajusta casi todo el juego.

// Casillas en orden: ocho zonas de diez. La 0 es la salida y la última, la meta.
// Las «puerta» (10, 20, 30…) abren zona y venden campanas a quien pasa.
export const MAPA = [
  // 1. El poble
  'salida', 'uva', 'dado', 'llama', 'reto', 'carbon', 'emosido', 'tio', 'caganer', 'vaquilla',
  // 2. La Costa Brava de las tentaciones
  'puerta', 'uva', 'montoya', 'chupito', 'dado', 'capibara', 'meme', 'tren', 'barco', 'sardana',
  // 3. La Festa Major
  'puerta', 'barra', 'uva', 'gegants', 'reto', 'xinxin', 'tren', 'aigua', 'ruleta', 'resaca',
  // 4. La Fira
  'puerta', 'dado', 'russa', 'cotxes', 'reto', 'tunel', 'tren', 'meme', 'uva', 'grua',
  // 5. El barri
  'puerta', 'uva', 'pina', 'chupito', 'calcots', 'peatge', 'tren', 'apagon', 'dado', 'premio',
  // 6. Museu d'internet
  'puerta', 'uva', 'restauracion', 'dado', 'ladrones', 'reto', 'estoncs', 'carbon', 'gato', 'error',
  // 7. El Pirineu
  'puerta', 'uva', 'pinguino', 'dado', 'mono', 'chupito', 'hielo', 'reto', 'edu', 'cunado',
  // 8. Barcelona, 31 de diciembre
  'puerta', 'rodalies', 'metro', 'nassos', 'grossa', 'control', 'correfoc', 'atragantado', 'uva', 'meta',
];
export const META = MAPA.length - 1;
// Desde dónde se puede empezar: cuanto más adelante, más corta la partida.
export const SALIDAS = [50, 20, 0];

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
  // La Festa Major y la Fira. Los tragos son pequeños y valen con lo que cada cual tenga en el vaso.
  barra: (j) => { j.mover(-2); j.bebe(2); return '«La última y nos vamos». No era la última: 2 tragos y 2 casillas atrás.'; },
  chupito: (j) => { const n = -j.dar(-2); j.bebe(1); return `La ratafia de la abuela no se rechaza: 1 trago${n ? ` y ${n} ${n === 1 ? 'uva' : 'uvas'} para su hucha` : ''}.`; },
  gegants: (j) => { const n = j.asusta(2, 3); j.bebe(1); return n > 1 ? `Los gigantes bailan sin mirar abajo. ${n} personas corren 2 casillas atrás, y tú bebes por no avisar.` : 'Los gigantes bailan sin mirar abajo: 2 casillas atrás y un trago.'; },
  xinxin: (j) => { j.todos(2); j.beben(1); return '¡Todo el mundo arriba! Un trago y 2 uvas por cabeza. Mirándose a los ojos, que si no son siete años.'; },
  aigua: (j) => { j.dar(3); j.agua(); return 'Un vaso de agua en la font del seny: 3 uvas, y tu próximo castigo de beber no cuenta.'; },
  resaca: (j) => { j.resaca(); return 'Has amanecido en un banco de la plaza. Tu próximo dado vale la mitad.'; },
  russa: (j) => { if (Math.random() < 0.5) { j.mover(6); return 'La vagoneta sale disparada hacia delante: 6 casillas. La foto la vendían a 12 €.'; } j.mover(-6); return 'La vagoneta no ha llegado arriba del todo. Vuelve marcha atrás: 6 casillas.'; },
  cotxes: (j) => { const quien = j.choca(4); if (quien) return `¡PUM! Embistes a ${quien}: 4 casillas atrás y un trago. Seguro a terceros, no gracias.`; j.dar(3); return 'La pista para ti: das vueltas sin chocar con nadie y encuentras 3 uvas.'; },
  tunel: (j) => { j.mover(-5); j.bebe(1); return 'Entras chulo y sales por la puerta de entrada, gritando: 5 casillas atrás y un trago.'; },
  grua: (j) => { j.mover(-7); return '«Si eran dos minutos». La grúa te lleva al depósito: 7 casillas atrás.'; },
  control: (j) => { const n = j.tragos(); if (!n) { j.dar(5); return 'Cero coma cero. Te aplaude hasta el agente: 5 uvas.'; } const k = Math.min(6, n); j.mover(-k); return `Llevas ${n} ${n === 1 ? 'trago' : 'tragos'} en la partida. Dejas el coche y vuelves a pie: ${k} ${k === 1 ? 'casilla' : 'casillas'} atrás.`; },
  llama: (j) => { j.mover(3); return 'La llama te sube a caballito: avanzas 3 casillas.'; },
  emosido: (j) => pierde(-j.dar(-4), (n) => `Compraste uvas por Wallapop y venían pasas. Pierdes ${n}.`, 'Vienes a poner una reclamación, pero no tenías ni una uva.'),
  tio: (j) => { j.dar(3); j.dado(); return 'Le das con el bastón, le cantas la canción y el tió caga: 3 uvas y un dado especial.'; },
  caganer: (j) => { const n = -j.dar(-3); j.mover(-1); return `Dicen que pisarlo da suerte. No la da: ${n ? `pierdes ${n} ${n === 1 ? 'uva' : 'uvas'} limpiando el zapato` : 'te quedas sin zapato'} y retrocedes 1 casilla.`; },
  vaquilla: (j) => { j.mover(-3); j.bebe(1); return '¡Que viene la vaquilla! Sales volando 3 casillas hacia atrás, y un trago para el susto.'; },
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
  pinguino: (j) => { j.mover(-3); j.dado(); j.bebe(1); return 'Sigues al pingüino hacia la montaña. Pierdes 3 casillas, encuentras un dado… y un trago para entrar en calor.'; },
  mono: (j) => { j.pedir(1); return 'El monito te presta su peluche. Todo el mundo se emociona y te da 1 uva.'; },
  hielo: (j) => { j.todos(3); j.beben(1); return 'Se ha descongelado la diva: ya es Navidad. 3 uvas y un brindis para todo el mundo.'; },
  edu: (j) => { j.dado(); j.dado(); return '¡Feliz Navidad! Edu te manda dados especiales por si no te acuerdas de él.'; },
  rodalies: (j) => { j.mover(-4); j.bebe(1); return 'Avería en la catenaria. El tren da media vuelta contigo dentro: 4 casillas atrás y un trago, que la espera es larga.'; },
  metro: (j) => { j.mover(2); return 'Pillas el metro justo cuando pita: avanzas 2 casillas.'; },
  nassos: (j) => { const quien = j.cambiar(); return quien ? `L'home dels nassos tiene tantas narices como días le quedan al año. Se lía contando y te cambia por ${quien}.` : 'L\'home dels nassos te mira, cuenta sus narices y se va.'; },
  grossa: (j) => { if (Math.random() < 0.4) { j.campana(); return '¡Ha tocado la Grossa! No es dinero, es mejor: una campana.'; } j.dar(4); return 'No te toca la Grossa, pero sí el reintegro: 4 uvas. «Lo importante es la salud».'; },
  correfoc: (j) => { const n = j.asusta(3, 4); j.bebe(1); return n > 1 ? `¡Correfoc! Sales por piernas 3 casillas atrás, y contigo ${n === 2 ? 'la otra persona que tenías' : `las otras ${n - 1} personas que tenías`} cerca. Tú, además, un trago.` : '¡Correfoc! Con jersey de lana no se juega: 3 casillas atrás y un trago.'; },
  atragantado: (j) => { j.mover(-3); j.bebe(1); return 'Te atragantas en la tercera uva. 3 casillas atrás y un trago, para que baje.'; },
  cunado: (j) => { const r = j.robar(5); j.bebe(1); return r ? `Tu cuñado convence a ${r.quien} de invertir contigo: ganas ${r.n} uvas. Aguantarlo cuesta un trago.` : 'Tu cuñado viene a pedir, pero nadie tiene uvas. Aguantarlo cuesta un trago.'; },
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
  { veces: 2, t: 'Yo nunca, nunca', hace: (j) => { j.beben(1); return 'He mirado el móvil jugando a esto. Bebe todo el mundo, que os conocemos.'; } },
  { veces: 2, t: 'Quien va en cabeza, invita', hace: (j) => { const quien = j.bebeLider(2); return quien ? `Son las normas de la casa: ${quien} se bebe 2 tragos.` : 'Resulta que vas en cabeza tú. Un detalle, lo de los 2 tragos.'; } },
  { veces: 2, t: 'Copa de garrafón', hace: (j) => { j.dar(6); j.bebe(2); return 'Sabía a colonia, pero venía con regalo: 2 tragos y 6 uvas.'; } },
  { veces: 2, t: 'Modo avión', hace: (j) => { j.mover(6); j.bebe(1); return 'Despegas sin mirar atrás: 6 casillas de golpe. Y un trago por las turbulencias.'; } },
  { veces: 2, t: 'Me he dejado el abrigo', hace: (j) => { j.mover(-6); return 'Estaba en el bar de antes. 6 casillas atrás y ni era tu abrigo.'; } },
  { veces: 1, t: 'Bebe agua, reina', hace: (j) => { j.agua(); return 'Consejo de amiga: tu próximo castigo de beber no cuenta.'; } },
  { veces: 1, t: 'Se viene', hace: (j) => { j.campana(); return 'No sabías qué se venía, y era una campana gratis.'; } },
];

// Casilla «¡Reto!»: quien cae lo hace o se bebe dos tragos, y el resto vota si ha valido.
// `s` son los segundos que tiene para hacerlo.
// {A} es otra persona de la partida.
export const RETOS = [
  { s: 25, t: 'Dile a {A} a la cara qué es lo que más te saca de quicio de su forma de ser.' },
  { s: 25, t: 'Suelta el último cotilleo que sabes de alguien de la sala. Con nombre.' },
  { s: 20, t: '¿Con quién de aquí te liarías si no se enterase nadie? Queremos un nombre.' },
  { s: 25, t: 'Di quién de la sala te cayó peor el primer día, y por qué.' },
  { s: 25, t: 'Lee en voz alta tus tres últimos mensajes con {A}. Sin saltarte ninguno.' },
  { s: 20, t: 'Confiesa una mentira que le hayas contado a {A}.' },
  { s: 25, t: 'Puntúa del 1 al 10 el gusto de {A} para elegir pareja. Y justifícalo.' },
  { s: 30, t: 'De esta sala: a quién besarías, con quién te casarías y a quién bloquearías.' },
  { s: 20, t: 'Enseña la última persona que has buscado en Instagram.' },
  { s: 30, t: '{A} te hace la pregunta que quiera. Tienes que contestar la verdad.' },
  { s: 30, t: 'Cuenta tu peor cita. Si es con alguien que conocemos, mejor.' },
  { s: 30, t: 'Confiesa algo de este año que nadie de esta sala sepa.' },
  { s: 20, t: 'Di quién de aquí habla más de ti cuando te vas.' },
  { s: 25, t: 'Dile a {A} algo que te molestó este año y te callaste.' },
  { s: 25, t: 'Cuenta cómo acabó lo tuyo con tu último ex. La versión de verdad.' },
  { s: 25, t: 'Declárate a {A} como si llevaras años esperando este momento.' },
  { s: 25, t: 'Di quién de la sala es la peor influencia para {A}. Con pruebas.' },
  { s: 20, t: 'Di a quién de aquí no le dejarías nunca las llaves de casa.' },
  { s: 25, t: 'Imita a {A} intentando ligar.' },
  { s: 25, t: 'Di qué pareja de la sala, real o inventada, no duraría ni un mes.' },
  { s: 20, t: '¿Qué te han contado de {A} que no deberías saber? Suelta una pista.' },
  { s: 25, t: 'Canta el estribillo de un villancico como si fuera reguetón.' },
  { s: 15, t: 'Di «uva» doce veces seguidas sin reírte y sin respirar.' },
  { s: 20, t: 'Marca dos pasos de sardana con quien tengas a la derecha.' },
  { s: 30, t: 'Cuenta un chiste. Si no se ríe nadie, ya sabes.' },
  { s: 25, t: 'Defiende la tortilla sin cebolla como si te fuera la vida. O con cebolla, si te atreves.' },
  { s: 20, t: 'Aguanta la mirada a quien elija el grupo. Pierde quien se ría.' },
  { s: 25, t: 'Presenta las campanadas: cuartos, capa y todo.' },
  { s: 15, t: 'Baila diez segundos sin música. Nadie puede acompañarte.' },
  { s: 20, t: 'Hazte la estatua. El resto puede hacerte reír, pero sin tocar.' },
  { s: 25, t: 'Vende el vaso que tienes en la mano como si fuera el último iPhone.' },
  { s: 20, t: 'Di sin trabarte: «Setze jutges d\'un jutjat mengen fetge d\'un penjat».' },
  { s: 15, t: 'Pon tu cara de la foto del DNI y aguántala sin reírte.' },
  { s: 25, t: 'Inventa un brindis que rime con «uva».' },
  { s: 20, t: 'Haz el sonido de un animal hasta que alguien lo adivine.' },
  { s: 20, t: 'Canta ópera con tu propósito de Año Nuevo como letra.' },
  { s: 20, t: 'Habla como tu madre cuando no contestas al teléfono.' },
  { s: 25, t: 'Desfila hasta la puerta y vuelve como en la Semana de la Moda.' },
];

// La ruleta: ocho sectores iguales. Los colores e iconos están en tablero-datos.js, en el mismo orden.
export const RULETA = [
  { id: 'uvas', hace: (j) => { j.dar(8); return '8 uvas de golpe. Hoy invitas tú.'; } },
  { id: 'bebe', hace: (j) => { j.bebe(2); return 'Te ha tocado beber: 2 tragos.'; } },
  { id: 'avanza', hace: (j) => { j.mover(5); return 'Sales disparado 5 casillas hacia delante.'; } },
  { id: 'todos', hace: (j) => { j.beben(1); return 'Bebe todo el mundo. Aquí no se libra nadie.'; } },
  { id: 'campana', hace: (j) => { j.campana(); return '¡El premio gordo! Una campana gratis.'; } },
  { id: 'atras', hace: (j) => { j.mover(-5); return 'La flecha ha dudado, y ha dudado mal: 5 casillas atrás.'; } },
  { id: 'dado', hace: (j) => { j.dado(); j.dar(3); return 'Un dado especial y 3 uvas para gastártelas.'; } },
  { id: 'otros', hace: (j) => { j.bebenOtros(1); return 'Bebe todo el mundo menos tú. Disfruta del silencio.'; } },
];

// Rondas locas: cada tres rondas sale una y cambia las reglas durante esa ronda.
export const LOCAS = ['lluvia', 'turbo', 'barra', 'ladrones'];
