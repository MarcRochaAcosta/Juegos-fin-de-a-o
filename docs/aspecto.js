// Todo lo que se puede elegir en el vestidor. Lo usan el servidor (para comprobar
// lo que llega) y las pantallas. Para añadir algo: una línea aquí, su dibujo en
// retrato.js y su pieza en ficha-3d.js.
export const COLORES = ['#8fce5a', '#b98cff', '#ffd23f', '#ff7d9c', '#4fd0e6', '#ff9440', '#f4ead6', '#6f9bff', '#c99368', '#ff6fe0', '#ff5a4d', '#2fc79a', '#d7dde6', '#e9b7ff'];
export const ACENTOS = ['#f0b23e', '#cfd6df', '#d98a5c', '#fff3dc', '#26060c', '#c41127', '#ff7d9c', '#8a3fd6', '#2f7fe0', '#1f9d6b', '#8fce5a', '#ff9440'];
export const METALES = ['#f0b23e', '#cfd6df', '#d98a5c']; // estos acentos brillan como el metal

export const SIMBOLOS = {
  'De fiesta': ['🍇', '🥂', '🍾', '🎉', '🎆', '🎁', '💃', '🕺', '🪩', '🎸', '👵', '🤡'],
  'De comer': ['🥘', '🦐', '🧀', '🌶️', '🥖', '🍅', '🧅', '🥐', '🫒', '🍕', '🌭', '🍩'],
  Bichos: ['🐂', '🐓', '🦔', '🐈', '🦆', '🦀', '🐸', '🐧', '🦙', '🐉', '🐗', '🦄'],
  'Muy de internet': ['💀', '🗿', '👽', '🤖', '👑', '🔥', '🌈', '🚀', '🧠', '💎', '⚽', '🛵'],
};
export const EMOJIS = Object.values(SIMBOLOS).flat();
// Caras dibujadas a mano: ocupan toda la cabeza.
export const CARAS = { feliz: 'Feliz', guino: 'Guiño', risa: 'Me parto', chulo: 'De chulo', amor: 'Con amor', pillo: 'Lengua fuera', susto: 'Del susto', mareo: 'Cinco cavas' };

export const OPCIONES = {
  cuerpo: { peon: 'Clásica', persona: 'Con brazos', campana: 'Campana', botella: 'De cava', copa: 'Copa', cohete: 'Cohete', fantasma: 'Fantasma', tio: 'Caga tió' },
  dibujo: { liso: 'Liso', rayas: 'Rayas', listas: 'Listas', lunares: 'Lunares', cuadros: 'Mantel', estrellas: 'Estrellas', corazones: 'Corazones', zigzag: 'Zigzag' },
  acabado: { laca: 'Brillante', mate: 'Plastilina', metal: 'Metal', perla: 'Perla', purpurina: 'Purpurina', gominola: 'Gominola', neon: 'Neón' },
  gorro: { nada: 'Nada', fiesta: 'De fiesta', barretina: 'Barretina', noel: 'Papá Noel', corona: 'Corona', chistera: 'Chistera', diablo: 'Cuernos', gato: 'Orejas', aureola: 'Aureola', corcho: 'Corcho', cascos: 'Cascos' },
  gafas: { nada: 'Nada', sol: 'De sol', ano: 'Año nuevo', corazon: 'Corazones', pixel: 'De meme', antifaz: 'Antifaz', bigote: 'Bigote', payaso: 'Nariz', parche: 'Parche' },
  cuello: { nada: 'Nada', pajarita: 'Pajarita', corbata: 'Corbata', bufanda: 'Bufanda', capa: 'Capa', medalla: 'Medalla', uvas: 'Doce uvas', espumillon: 'Espumillón' },
  baile: { saltos: 'Saltitos', giro: 'Peonza', meneo: 'Meneo', voltereta: 'Voltereta', flota: 'Levitar', tembleque: 'Tembleque' },
  estela: { nada: 'Nada', chispas: '✨', confeti: '🎊', fuego: '🔥', uvas: '🍇', amor: '💖', humo: '💨', arco: '🌈' },
  sonido: { campana: 'Campanilla', bocina: 'Bocina', gallo: 'Gallo', pato: 'Pato', trompeta: 'Trompeta', laser: 'Láser', tambor: 'Redoble', triste: 'Trombón triste' },
};
export const MAX_GRITO = 32;

// El año de las gafas: a partir de julio ya son las del que viene.
export const anoNuevo = (d = new Date()) => d.getFullYear() + (d.getMonth() > 5 ? 1 : 0);

const HEX = /^#[0-9a-f]{6}$/i;
const partes = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const luz = (c) => { const [r, g, b] = partes(c).map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
// Los nombres se escriben en tinta oscura sobre el color de cada uno: si es muy oscuro, se aclara.
export function legible(color) {
  let c = color.toLowerCase();
  for (let i = 0; i < 30 && luz(c) < 0.24; i++) c = `#${partes(c).map((v) => Math.min(255, Math.round(v + (255 - v) * 0.08)).toString(16).padStart(2, '0')).join('')}`;
  return c;
}

const uno = (lista) => lista[Math.floor(Math.random() * lista.length)];
// Un aspecto sorpresa. `cogidos` son los símbolos que ya lleva otra persona.
export function alAzar({ color, cogidos = [] } = {}) {
  const libres = EMOJIS.filter((e) => !cogidos.includes(e));
  const l = { color: color ?? uno(COLORES), acento: uno(ACENTOS), simbolo: Math.random() < 0.45 || !libres.length ? uno(Object.keys(CARAS)) : uno(libres), foto: null, grito: '' };
  for (const [k, v] of Object.entries(OPCIONES)) l[k] = uno(Object.keys(v));
  if (l.acento === l.color) l.acento = ACENTOS[0];
  // Con gafas no se ve el símbolo: mejor solo en las que tienen cara.
  if (!Object.hasOwn(CARAS, l.simbolo) && !['nada', 'bigote'].includes(l.gafas) && Math.random() < 0.8) l.gafas = 'nada';
  return l;
}
// El primer aspecto de quien acaba de entrar: vistoso, pero sin disfrazarle del todo.
export function deEstreno(color, cogidos) {
  const l = alAzar({ color, cogidos });
  const libres = EMOJIS.filter((e) => !cogidos.includes(e));
  return { ...l, simbolo: libres.length ? uno(libres) : 'feliz', cuerpo: 'peon', dibujo: 'liso', acabado: 'laca', acento: ACENTOS[0], gafas: 'nada', cuello: 'nada', estela: 'nada' };
}
export const limpiaGrito = (t) => (typeof t === 'string' ? t.normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, MAX_GRITO).trim() : '');

// Deja pasar solo lo que está en el catálogo; lo demás se queda como estaba.
export function limpia(nuevo, antes) {
  const l = { ...antes };
  if (!nuevo || typeof nuevo !== 'object') return l;
  if (HEX.test(nuevo.color)) l.color = legible(nuevo.color);
  if (HEX.test(nuevo.acento)) l.acento = nuevo.acento.toLowerCase();
  const { simbolo: s } = nuevo;
  if (EMOJIS.includes(s) || s === 'inicial' || (typeof s === 'string' && Object.hasOwn(CARAS, s)) || (s === 'foto' && l.foto)) l.simbolo = s;
  for (const [k, v] of Object.entries(OPCIONES)) if (typeof nuevo[k] === 'string' && Object.hasOwn(v, nuevo[k])) l[k] = nuevo[k];
  if (nuevo.grito !== undefined) l.grito = limpiaGrito(nuevo.grito);
  return l;
}
export const inicialDe = (nombre) => ([...(nombre ?? '')][0] ?? '?').toLocaleUpperCase('es');
