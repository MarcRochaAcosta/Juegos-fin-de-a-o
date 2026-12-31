// Los efectos del Bingo: cada bola suena a lo que es y cada bola especial tiene el suyo.
// Todo se fabrica al momento con tonos y ruido; no hay ninguna voz.
import { contexto } from './audio.js';
import { ruido, sale, tone } from './sonido.js';

// Lo que suena un poco después sale por el mismo sitio que lo que lo ha pedido.
let salida = null;
const luego = (f, ms) => { const mia = salida; setTimeout(() => por(mia, f), ms); };
function por(nodo, f) { const antes = salida; salida = nodo; sale(nodo); try { f(); } finally { salida = antes; sale(antes); } }
const notas = (lista, tipo, vol, largo = 0.18) => lista.forEach(([f, t, l = largo, a = f]) => tone(f, t, l, vol, tipo, a));
const golpe = (t = 0, v = 0.4) => { tone(130, t, 0.28, v, 'sine', 42); ruido(t, 0.05, v * 0.4, 900, 200); };
const caja = (t, v = 0.16) => { ruido(t, 0.13, v, 1900, 1200, 0.8); tone(210, t, 0.09, v * 0.6, 'triangle', 120); };
const plato = (t, v = 0.08, l = 0.05) => ruido(t, l, v, 7800, 6800, 0.9);

const E = {
  ladrido() { for (const t of [0, 0.2, 0.52]) { tone(520, t, 0.1, 0.16, 'sawtooth', 210); ruido(t, 0.09, 0.14, 900, 380); } },
  maullido() { tone(520, 0, 0.22, 0.12, 'sawtooth', 980); tone(980, 0.2, 0.46, 0.12, 'sawtooth', 430); },
  pato() { for (const t of [0, 0.2, 0.36]) tone(440, t, 0.13, 0.16, 'sawtooth', 240); },
  pajaro() { for (const t of [0, 0.16, 0.32, 0.6, 0.76]) tone(2300, t, 0.09, 0.09, 'sine', 3300); },
  rana() { for (const t of [0, 0.3, 0.6]) for (let i = 0; i < 5; i++) tone(180, t + i * 0.032, 0.03, 0.18, 'square', 240); },
  mugido() { tone(190, 0, 0.95, 0.2, 'sawtooth', 118); tone(96, 0, 0.95, 0.14, 'sine', 62); },
  galope() { for (let i = 0; i < 4; i++) for (const d of [0, 0.09, 0.2]) { tone(420, i * 0.34 + d, 0.05, 0.17, 'triangle', 190); ruido(i * 0.34 + d, 0.03, 0.1, 1300); } },
  rugido() { tone(130, 0, 0.9, 0.24, 'sawtooth', 62); ruido(0, 0.9, 0.24, 420, 160, 0.7); },
  aullido() { tone(330, 0, 0.42, 0.14, 'sine', 720); tone(720, 0.4, 0.75, 0.14, 'sine', 380); },
  bicho() { for (let i = 0; i < 9; i++) tone(210 + (i % 3) * 24, i * 0.1, 0.11, 0.1, 'sawtooth', 236); },
  mono() { [420, 520, 420, 620, 420, 760].forEach((f, i) => tone(f, i * 0.12, 0.1, 0.13, 'triangle', f * 1.35)); },
  coche() { tone(82, 0, 0.5, 0.2, 'sawtooth', 240); tone(120, 0.48, 0.62, 0.2, 'sawtooth', 410); ruido(0.95, 0.4, 0.18, 2600, 1700, 4); },
  claxon() { for (const [t, l] of [[0, 0.16], [0.24, 0.5]]) for (const f of [349, 440]) tone(f, t, l, 0.11, 'sawtooth'); },
  sirena() { for (let i = 0; i < 3; i++) { tone(660, i * 0.5, 0.25, 0.12, 'square'); tone(880, i * 0.5 + 0.25, 0.25, 0.12, 'square'); } },
  tren() { for (const f of [440, 554, 659]) { tone(f, 0, 0.2, 0.09, 'sawtooth'); tone(f, 0.28, 0.6, 0.09, 'sawtooth'); } for (let i = 0; i < 6; i++) ruido(0.8 + i * 0.13, 0.07, 0.18, 700, 300); },
  gol() { tone(2600, 0, 0.14, 0.08, 'square', 2500); tone(2600, 0.2, 0.4, 0.08, 'square', 2450); ruido(0.45, 1.4, 0.34, 900, 700, 0.5); ruido(0.55, 1.1, 0.24, 1700, 1100, 0.6); },
  raqueta() { for (const t of [0, 0.44, 0.88]) { tone(340, t, 0.09, 0.26, 'sine', 190); ruido(t, 0.03, 0.16, 1700); } },
  canasta() { golpe(0, 0.3); golpe(0.3, 0.26); golpe(0.55, 0.2); ruido(0.86, 0.22, 0.24, 3600, 1500, 0.7); },
  guitarra() { [165, 220, 277, 330, 440].forEach((f, i) => tone(f, i * 0.03, 0.8, 0.09, 'triangle')); [175, 220, 262, 349, 440].forEach((f, i) => tone(f, 0.5 + i * 0.03, 0.9, 0.09, 'triangle')); for (const t of [0.24, 0.36, 0.74]) ruido(t, 0.04, 0.2, 2300); },
  palmas() { for (const t of [0, 0.18, 0.36, 0.48, 0.66, 0.84, 0.96]) ruido(t, 0.05, 0.32, 1500, 1100, 1.6); notas([[440, 0.1, 0.3], [466, 0.45, 0.3], [440, 0.78, 0.5]], 'triangle', 0.1); },
  tambor() { for (let i = 0; i < 14; i++) caja(i * 0.055, 0.05 + i * 0.008); golpe(0.8, 0.5); plato(0.8, 0.16, 0.7); },
  charanga() { notas([[523, 0, 0.13], [523, 0.15, 0.13], [659, 0.3, 0.13], [784, 0.45, 0.28], [659, 0.75, 0.13], [784, 0.9, 0.5]], 'sawtooth', 0.09); for (const t of [0, 0.3, 0.6, 0.9]) golpe(t, 0.28); },
  trap() { golpe(0, 0.55); golpe(0.62, 0.5); caja(0.4, 0.2); caja(1.0, 0.2); for (let i = 0; i < 15; i++) plato(i * 0.08, i > 8 && i < 13 ? 0.1 : 0.06); tone(55, 0, 0.55, 0.32, 'sine', 48); tone(65, 0.62, 0.6, 0.32, 'sine', 41); },
  disco() { for (let i = 0; i < 4; i++) { golpe(i * 0.25, 0.4); plato(i * 0.25 + 0.125, 0.12, 0.08); } notas([[220, 0], [220, 0.125], [262, 0.25], [220, 0.375], [330, 0.5], [294, 0.75]], 'sawtooth', 0.08, 0.11); },
  reggaeton() { for (const t of [0, 0.5, 1]) golpe(t, 0.45); for (const t of [0.19, 0.38, 0.69, 0.88]) caja(t, 0.2); notas([[330, 0], [392, 0.25], [330, 0.5], [294, 0.75]], 'square', 0.05, 0.16); },
  pop() { notas([[523, 0], [659, 0.14], [784, 0.28], [1047, 0.42, 0.5]], 'triangle', 0.13); golpe(0, 0.3); caja(0.28); golpe(0.42, 0.3); },
  piano() { notas([[659, 0, 0.3], [622, 0.13, 0.3], [659, 0.26, 0.3], [494, 0.39, 0.3], [587, 0.52, 0.3], [523, 0.65, 0.9], [262, 0.65, 0.9]], 'triangle', 0.12); },
  nana() { notas([[784, 0], [784, 0.2], [880, 0.4, 0.4], [784, 0.75, 0.5]], 'sine', 0.13, 0.22); },
  ocho() { notas([[330, 0], [660, 0.08], [784, 0.16], [1047, 0.24], [1319, 0.32, 0.32]], 'square', 0.08, 0.08); },
  vida() { notas([[660, 0], [880, 0.09], [1100, 0.18], [1320, 0.27], [1760, 0.36, 0.4]], 'square', 0.07, 0.09); },
  laser() { for (const t of [0, 0.15, 0.3]) tone(2200, t, 0.16, 0.08, 'sawtooth', 160); },
  ovni() { for (let i = 0; i < 9; i++) tone(i % 2 ? 640 : 480, i * 0.13, 0.16, 0.1, 'sine', i % 2 ? 480 : 640); },
  magia() { for (let i = 0; i < 12; i++) tone(880 * 2 ** ([0, 4, 7, 12, 16, 19, 24][i % 7] / 12), i * 0.055, 0.34, 0.055, 'sine'); },
  terror() { tone(110, 0, 1.4, 0.2, 'sawtooth', 104); tone(117, 0, 1.4, 0.16, 'sawtooth', 111); tone(1244, 0.5, 0.8, 0.06, 'sawtooth', 1300); },
  imperio() { notas([[196, 0, 0.32], [196, 0.36, 0.32], [196, 0.72, 0.3], [156, 1.06, 0.22], [233, 1.3, 0.5]], 'sawtooth', 0.12); golpe(0, 0.3); golpe(0.72, 0.3); },
  risa() { for (let i = 0; i < 8; i++) tone(560 - i * 26, i * 0.115, 0.085, 0.14, 'triangle', 430 - i * 22); },
  llanto() { notas([[392, 0, 0.32, 370], [370, 0.34, 0.32, 349], [349, 0.68, 0.32, 330], [330, 1.02, 0.95, 247]], 'sawtooth', 0.1); },
  silencio() { for (const t of [0, 0.6, 1.2]) for (let i = 0; i < 4; i++) tone(4300, t + i * 0.055, 0.04, 0.045, 'sine'); },
  explosion() { tone(120, 0, 1, 0.42, 'sawtooth', 26); ruido(0, 1.1, 0.6, 700, 70, 0.5); },
  fuego() { ruido(0, 0.95, 0.22, 500, 1500, 0.6); for (let i = 0; i < 13; i++) ruido(Math.random() * 0.95, 0.02, 0.3, 2600 + Math.random() * 1600); },
  sarten() { ruido(0, 1.1, 0.26, 5200, 3600, 0.5); for (const t of [0.2, 0.55, 0.8]) tone(1500, t, 0.05, 0.05, 'sine', 900); },
  agua() { for (let i = 0; i < 9; i++) { const f = 300 + Math.random() * 520; tone(f, i * 0.1, 0.1, 0.16, 'sine', f * 1.9); } },
  viento() { ruido(0, 1.3, 0.34, 420, 1300, 1.6); ruido(0.5, 0.9, 0.24, 1100, 380, 1.6); },
  brindis() { for (const [t, f] of [[0, 2093], [0.16, 2349], [0.36, 2637]]) { tone(f, t, 0.75, 0.09, 'sine'); tone(f * 2.76, t, 0.3, 0.04, 'sine'); } },
  corcho() { tone(420, 0, 0.1, 0.32, 'sine', 1700); ruido(0.09, 0.75, 0.22, 5600, 3600, 0.6); },
  trago() { for (const [i, t] of [0, 0.2, 0.4].entries()) tone(300 - i * 30, t, 0.14, 0.26, 'sine', 620 - i * 70); tone(180, 0.75, 0.35, 0.16, 'sawtooth', 95); },
  mordisco() { for (const t of [0, 0.26, 0.5]) ruido(t, 0.09, 0.4, 2700, 1200, 0.8); },
  caja_registradora() { ruido(0, 0.05, 0.3, 2600); for (const f of [1568, 2093]) tone(f, 0.08, 0.7, 0.1, 'triangle'); for (let i = 0; i < 5; i++) tone(2600 + i * 130, 0.3 + i * 0.06, 0.07, 0.06, 'square'); },
  telefono() { for (const t of [0, 0.55]) for (let i = 0; i < 9; i++) tone(i % 2 ? 1480 : 1180, t + i * 0.042, 0.045, 0.1, 'square'); },
  mensaje() { tone(1175, 0, 0.13, 0.13, 'sine'); tone(1568, 0.12, 0.32, 0.13, 'sine'); },
  vibra() { for (const t of [0, 0.32, 0.64]) for (let i = 0; i < 9; i++) tone(92, t + i * 0.023, 0.022, 0.24, 'square'); },
  error() { for (const t of [0, 0.19]) tone(155, t, 0.15, 0.17, 'square'); },
  camara() { for (const t of [0, 0.42]) { ruido(t, 0.03, 0.4, 3300); ruido(t + 0.07, 0.05, 0.34, 1700); } tone(3000, 0.55, 0.5, 0.025, 'sine', 5200); },
  reloj() { for (let i = 0; i < 6; i++) tone(i % 2 ? 950 : 1250, i * 0.2, 0.035, 0.17, 'square', 600); },
  campana() { for (const t of [0, 0.42]) [523, 1046, 1568].forEach((f, i) => tone(f, t, 1.1 - i * 0.25, 0.13 / (i + 1), 'sine')); },
  cascabel() { for (let i = 0; i < 8; i++) for (const f of [3100, 4200]) tone(f, i * 0.13, 0.09, 0.04, 'triangle'); notas([[659, 0], [659, 0.26], [659, 0.52, 0.4]], 'triangle', 0.1); },
  realeza() { for (const m of [1, 1.26, 1.5]) notas([[392 * m, 0, 0.16], [392 * m, 0.2, 0.1], [392 * m, 0.32, 0.1], [523 * m, 0.45, 0.75]], 'sawtooth', 0.05); },
  espada() { ruido(0, 0.16, 0.3, 2400, 6600); for (const f of [2100, 3170, 4300]) tone(f, 0.14, 0.7, 0.05, 'triangle'); },
  porrazo() { ruido(0, 0.13, 0.22, 700, 2600); golpe(0.14, 0.6); tone(900, 0.24, 0.5, 0.06, 'sine', 420); },
  puñetazo() { for (const t of [0, 0.22, 0.4]) { golpe(t, 0.45); ruido(t, 0.06, 0.32, 1500, 400); } },
  chancla() { for (const t of [0, 0.24, 0.48]) ruido(t, 0.07, 0.6, 1100, 700, 1.1); },
  escoba() { for (const t of [0, 0.3, 0.6]) ruido(t, 0.24, 0.3, 1300, 3600, 0.8); },
  obra() { for (let i = 0; i < 16; i++) ruido(i * 0.055, 0.035, 0.36, 480, 260); tone(1400, 1, 0.3, 0.12, 'triangle'); },
  discurso() { tone(1900, 0, 0.5, 0.05, 'sine', 2600); for (let i = 0; i < 22; i++) ruido(0.5 + Math.random() * 0.9, 0.06, 0.16, 900 + Math.random() * 1500, 900, 0.9); },
  tele() { notas([[784, 0], [988, 0.11], [1175, 0.22], [1568, 0.33, 0.5]], 'triangle', 0.12, 0.13); plato(0.33, 0.12, 0.5); },
  redoble() { for (let i = 0; i < 20; i++) caja(i * 0.042, 0.04 + i * 0.005); plato(0.86, 0.22, 0.8); golpe(0.86, 0.4); },
  ronquido() { for (const t of [0, 0.85]) { ruido(t, 0.45, 0.26, 240, 420, 2.4); tone(1100, t + 0.5, 0.3, 0.035, 'sine', 700); } },
  pedo() { for (let i = 0; i < 15; i++) tone(118 - i * 3 + (i % 3) * 14, i * 0.033, 0.036, 0.24, 'sawtooth', 76); },
  resbalon() { tone(400, 0, 0.42, 0.13, 'sine', 1500); golpe(0.46, 0.5); plato(0.46, 0.14, 0.4); },
  flauta() { tone(500, 0, 0.55, 0.13, 'sine', 1900); tone(1900, 0.6, 0.6, 0.13, 'sine', 420); },
  aplauso() { for (let i = 0; i < 40; i++) ruido(Math.random() * 1.4, 0.07, 0.15, 900 + Math.random() * 1500, 900, 0.9); },
  beso() { ruido(0, 0.07, 0.2, 2500, 5200); tone(900, 0.06, 0.12, 0.17, 'sine', 2100); },
  susto() { for (const f of [233, 247, 311]) tone(f, 0, 0.7, 0.13, 'sawtooth', f * 0.985); golpe(0, 0.5); },
  chan() { for (const [t, l] of [[0, 0.22], [0.36, 0.22], [0.8, 1]]) for (const f of [147, 220, 311]) tone(f, t, l, 0.12, 'sawtooth'); },
  sabio() { notas([[440, 0], [554, 0.16], [659, 0.32], [880, 0.5, 0.6]], 'sine', 0.14, 0.2); },
  // Las bolas especiales
  terremoto() { for (let i = 0; i < 24; i++) tone(46 + Math.random() * 26, i * 0.07, 0.11, 0.34, 'sawtooth', 32); ruido(0, 1.8, 0.5, 260, 90, 0.5); },
  cambiazo() { for (const t of [0, 0.24, 0.48]) { tone(320, t, 0.2, 0.12, 'triangle', 1200); ruido(t, 0.18, 0.2, 700, 3600); } tone(1200, 0.72, 0.3, 0.12, 'triangle', 320); },
  fregona() { E.escoba(); [1568, 1318, 1046].forEach((f, i) => tone(f, 0.92 + i * 0.09, 0.14, 0.08, 'sine')); },
  inspeccion() { golpe(0, 0.6); ruido(0.03, 0.1, 0.4, 700); E.chan(); },
  hielo() { for (let i = 0; i < 10; i++) tone(2600 + Math.random() * 2600, i * 0.05, 0.4, 0.045, 'sine'); ruido(0, 0.9, 0.2, 6200, 3000, 1); tone(300, 0.6, 0.6, 0.12, 'triangle', 90); },
  robin() { tone(260, 0, 0.13, 0.18, 'triangle', 120); ruido(0.05, 0.36, 0.3, 4200, 900, 2); golpe(0.44, 0.5); E.caja_registradora(); },
  lider() { E.realeza(); luego(E.trago, 1250); },
  comodin() { E.magia(); notas([[1047, 0.7, 0.2], [1319, 0.82, 0.2], [1568, 0.94, 0.6]], 'triangle', 0.12); },
  aguinaldo() { E.cascabel(); luego(E.vida, 1000); },
  farolillo() { tone(196, 0, 0.3, 0.14, 'sawtooth', 165); luego(E.vida, 380); luego(E.aplauso, 700); },
  dosPorUna() { E.corcho(); luego(E.corcho, 420); },
  ronda() { E.brindis(); luego(E.brindis, 520); luego(E.aplauso, 700); },
  dedo() { E.redoble(); },
  zurda() { E.flauta(); },
  reto() { E.redoble(); luego(() => notas([[523, 0], [784, 0.12, 0.5]], 'sawtooth', 0.1, 0.12), 950); },
};

// Qué dibujo suena a qué. Lo que no esté aquí suena a pop de fiesta.
const SUENA = {
  ladrido: '🐶 🐕', aullido: '🐺', maullido: '🐈 😿 😾 🥗 😮', pato: '🦆', pajaro: '🐤 🐥 🐣 🦉', rana: '🐸', mugido: '🐂 🐐', galope: '🐴 🐎 🦙 🐪', rugido: '🦁 🐆 🐉 🐊 🦛 🦍', bicho: '🐞 🕷️ 🪰 🐜 🐍 🦇', mono: '🍌 🌳 🐿️ 🐹 🦔',
  coche: '🏎️ 🏍️', claxon: '🚕', sirena: '🚒 🚨', tren: '🚆', gol: '⚽ 🖐️ 🙌 🤕 🎯 ⏱️ 🧤 🐙', raqueta: '🎾 🥎 🏸', canasta: '🏀', guitarra: '🎸 🪕 🎶 🌶️', palmas: '💃 💅 🌺 🤠', tambor: '🥁 🏏', charanga: '🎪 🎺 🍖 🤡', trap: '🔥 👹 🥇 🎤 🧢', disco: '🕺 🪩 🌀 🎛️ 👠', reggaeton: '🐰 🏝️ 🎀', pop: '🎵 🪅 🙆 🫶', piano: '🎹 🎩', nana: '👶 🧸 🐧',
  ocho: '🎮 💜 🎲 🍬 🌈', vida: '⭐ 🧽', laser: '🤖 🌑', imperio: '🗣️', ovni: '🛸 👽 🧑‍🚀 🚀', magia: '✨ ⚡ 🧙 🧜‍♀️ 💍 🍫', terror: '⚱️ ⚰️ 💀 👂', risa: '😂 👬 🤪 😈 👴 🖍️ 🎭', llanto: '😭 🥀 🚶', silencio: '🧍 🏚️ 🌵 🗿 🧳 📵', explosion: '💣 🎇', fuego: '🏠', sarten: '👨‍🍳 🍳 🥘 🥔 🥟 🍔', agua: '🐠 🦈 🏖️ 🚢 🚽', viento: '🌬️ 🏔️ 🌪️ 🌾', brindis: '🍷 🍻 🍾', corcho: '🥤', trago: '🥴 🧉 ☕',
  mordisco: '🍕 🍩 🥖 🍪 🍱 🥑 🍜 🥭 🍍 🍊 🍎 🧻 🦷 🥚', caja_registradora: '💰 💼 📈 📊 💸 🏦 📦 🧾', telefono: '☎️ 🎧', mensaje: '👍 👀 🔊', vibra: '📳 🔋', error: '📎 🚦 🎫 🧑‍⚖️', camara: '📸 📷 🤳 🎬 🤓 🖼️', reloj: '⌚ 🧬', campana: '🔔 👓', cascabel: '🎅', realeza: '👑 👸', espada: '⚔️ 🕵️', porrazo: '🪵 🧱', puñetazo: '💪', chancla: '🩴 🧦', obra: '🏗️', discurso: '🌹 🎙️ 👋', tele: '📺 🧠', redoble: '🧑‍🦲', ronquido: '😴', pedo: '💩 🚬 🧄 🧅', resbalon: '🏃 🚴 🎒', flauta: '🫠 🎨 🤨', aplauso: '🙏 🫡 ✊', beso: '😘 😏 👗 👫', susto: '👵 🔦 🌚', chan: '😡 🤫 🪑 🥷', sabio: '🧪 😎 🕶️ 🍥 🤧', hielo: '🧊', palmada: '🎷 🧂',
};
E.palmada = () => { notas([[311, 0, 0.3, 294], [262, 0.3, 0.3], [349, 0.6, 0.2], [330, 0.8, 0.7, 311]], 'sawtooth', 0.09); };
const DE = new Map(Object.entries(SUENA).flatMap(([k, l]) => l.split(' ').map((e) => [e, k])));

export const suenaA = (emoji) => DE.get(emoji) ?? null;
// Lo flojo que suena cada uno de fábrica, medido en -dB. Con esto se dejan todos parecidos y
// por encima de la música; el limitador evita que alguno se pase.
const FLOJO = { ladrido:41, maullido:40, pato:40, pajaro:41, rana:33, mugido:31, galope:36, rugido:33, aullido:33, bicho:39, mono:38, coche:33, claxon:37, sirena:31, tren:36, gol:33, raqueta:34, canasta:29, guitarra:29, palmas:36, tambor:28, charanga:27, trap:22, disco:24, reggaeton:25, pop:29, piano:31, nana:33, ocho:39, vida:39, laser:44, ovni:34, magia:35, terror:30, imperio:29, risa:37, llanto:37, silencio:46, explosion:27, fuego:41, sarten:34, agua:33, viento:42, brindis:33, corcho:34, trago:32, mordisco:40, caja_registradora:35, telefono:36, mensaje:37, vibra:30, error:36, camara:44, reloj:37, campana:29, cascabel:38, realeza:40, espada:39, porrazo:26, puñetazo:25, chancla:42, escoba:41, obra:41, discurso:41, tele:36, redoble:29, ronquido:46, pedo:35, resbalon:28, flauta:33, aplauso:40, beso:41, susto:28, chan:32, sabio:33, terremoto:25, cambiazo:37, fregona:37, inspeccion:26, hielo:33, robin:27, lider:35, comodin:32, aguinaldo:36, farolillo:30, dosPorUna:31, ronda:30, dedo:28, zurda:32, reto:29, palmada:28 };
let limite = null;
export function suenaBola({ emoji, cual }) {
  const ctx = contexto(); const k = E[cual] ? cual : DE.get(emoji) ?? 'pop';
  if (!limite) { limite = ctx.createDynamicsCompressor(); limite.threshold.value = -10; limite.knee.value = 6; limite.ratio.value = 14; limite.attack.value = 0.002; limite.release.value = 0.12; limite.connect(ctx.destination); }
  const g = ctx.createGain(); g.gain.value = Math.min(9, Math.max(0.7, 10 ** (((FLOJO[k] ?? 30) - 24) / 20))); g.connect(limite);
  por(g, E[k]);
}
export const EFECTOS = Object.keys(E);
