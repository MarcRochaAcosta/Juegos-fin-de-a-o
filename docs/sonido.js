// Sonido de la pantalla del PC: los efectos y la voz, que siempre es la de Jaime y está
// grabada. Lo que no tenga grabado no se dice: nunca habla la voz robot del navegador.
// Un solo interruptor para todos los juegos.
import { contexto } from './audio.js';
import { musica } from './musica.js';

let on = true;
try { on = localStorage.getItem('sonido') !== 'no'; } catch { /* sin memoria: encendido */ }
let audio = null;
musica.silencio(!on);
let lastClick = 0;

// Por dónde salen los tonos: al altavoz, o por el control de volumen que pida quien los toca.
let destino = null;
export function sale(nodo) { destino = nodo; }
export function tone(freq, start, length, volume, type = 'triangle', to = freq) {
  audio ??= contexto();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const t = audio.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(destino ?? audio.destination);
  osc.start(t);
  osc.stop(t + length);
}

// Un soplido de ruido filtrado: rascar un disco, aplausos, platillos…
let blanco = null;
export function ruido(start, length, volume, f0, f1 = f0, q = 1.2) {
  audio ??= contexto();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
  if (!blanco) { blanco = audio.createBuffer(1, audio.sampleRate, audio.sampleRate); const d = blanco.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = audio.currentTime + start;
  const src = audio.createBufferSource(); src.buffer = blanco; src.loop = true;
  const filtro = audio.createBiquadFilter(); filtro.type = 'bandpass'; filtro.Q.value = q;
  filtro.frequency.setValueAtTime(f0, t); filtro.frequency.exponentialRampToValueAtTime(f1, t + length);
  const gain = audio.createGain(); gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  src.connect(filtro).connect(gain).connect(destino ?? audio.destination); src.start(t, Math.random() * 0.5); src.stop(t + length);
}

// A qué velocidad van los subtítulos de cada personaje si el vídeo se ve sin sonido.
const RITMO = { narrador: 1.22, cunado: 1.1, abuela: 1.05, persona: 1.12, epico: 0.9 };
// Las frases sueltas para durante las partidas: un solo audio y dónde empieza y cuánto dura cada una.
let frases = null; // { pista, indice }
let hablando = null; // la que suena
let pendiente = null; // la siguiente, si llega mientras habla
const dichas = new Map(); // frase -> { n, t }
function habla(k) {
  const [x, d] = frases.indice[k];
  const src = audio.createBufferSource(); src.buffer = frases.pista; src.connect(frases.salida); src.start(0, x, d);
  const mia = hablando = { src };
  dichas.set(k, { n: (dichas.get(k)?.n ?? 0) + 1, t: performance.now() });
  musica.agacha(true);
  mia.fin = setTimeout(() => {
    if (hablando !== mia) return;
    hablando = null; musica.agacha(false);
    const p = pendiente; pendiente = null;
    if (p && performance.now() - p.t < 1600) habla(p.k);
  }, d * 1000 + 60);
}
function enmudece() { pendiente = null; if (!hablando) return; clearTimeout(hablando.fin); try { hablando.src.stop(); } catch { /* ya había acabado */ } hablando = null; }
// La voz grabada de un vídeo: un audio por juego y la lista de frases, cada una con
// dónde empieza (x), cuánto dura (d) y en qué segundo cae cada palabra (p).
let grabada = null;
// Los juegos que van solo con efectos y subtítulos. Para que el Bingo vuelva a hablar en el
// vídeo basta con quitarlo de aquí: la grabación sigue en videos/voz/.
const SIN_VOZ = ['bingo'];
let locutor = null; // la frase grabada que está sonando
// El nombre del final, entre paréntesis, solo va en el subtítulo.
const sinNombre = (texto) => texto.split(' (')[0];
function calla(aMedias) {
  const l = locutor;
  locutor = null;
  if (!l) return;
  l.relojes.forEach(clearTimeout);
  try { l.src.stop(); } catch { /* ya había acabado */ }
  if (aMedias) l.alAcabar?.(true);
}

export const sound = {
  get on() { return on; },
  toggle() {
    on = !on;
    if (!on) { enmudece(); calla(true); }
    musica.silencio(!on);
    try { localStorage.setItem('sonido', on ? 'si' : 'no'); } catch { /* da igual */ }
    return on;
  },
  clack(force) {
    const now = performance.now();
    if (!on || now - lastClick < 35) return;
    lastClick = now;
    tone(500 + Math.random() * 700, 0, 0.04, Math.min(0.09, force * 0.025), 'square');
  },
  knock() { if (on) [784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.5, 0.1, 'sine')); },
  ding() { if (on) [660, 880, 1320].forEach((f, i) => tone(f, i * 0.08, 0.4, 0.12)); },
  buzz() { if (on) { tone(180, 0, 0.45, 0.16, 'sawtooth', 120); tone(720, 0, 0.12, 0.12, 'square'); } },
  fanfare() { if (on) [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.35, 0.14)); },
  // Tablero y minijuegos
  gong() { if (on) [196, 392, 523, 784].forEach((f, i) => tone(f, 0, 1.6 - i * 0.25, 0.13 / (i + 1), 'sine')); },
  step(i) { if (on) tone(440 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][i % 10] / 12), 0, 0.12, 0.09); },
  note(i) { if (on) tone([330, 440, 554, 659][i], 0, 0.38, 0.16); },
  coin() { if (on) { tone(988, 0, 0.09, 0.09, 'square'); tone(1319, 0.08, 0.28, 0.09, 'square'); } },
  lose() { if (on) tone(300, 0, 0.35, 0.13, 'sawtooth', 90); },
  pop() { if (on) tone(420, 0, 0.09, 0.22, 'sine', 1500); },
  whoosh() { if (on) tone(160, 0, 0.4, 0.1, 'sawtooth', 900); },
  boom() { if (on) { tone(130, 0, 0.9, 0.4, 'sawtooth', 28); tone(70, 0, 1.2, 0.45, 'sine', 24); } },
  count(last) { if (on) tone(last ? 1047 : 523, 0, last ? 0.6 : 0.16, 0.16); },
  // Un trago, el tictac de la ruleta y la ficha que se cae por la trampilla
  glup() { if (on) [0, 0.17, 0.34].forEach((t, i) => tone(300 - i * 30, t, 0.13, 0.24, 'sine', 620 - i * 70)); },
  tic() { if (on) tone(1500, 0, 0.03, 0.05, 'square', 700); },
  cae() { if (on) tone(900, 0, 0.8, 0.1, 'sine', 90); },
  // Qué suena en el minijuego: 'accion', 'charla' o 'nada'. Con null sigue la música del mapa.
  music(que, seg) { musica.capa('mini', que, seg); },
  boo() { if (on) [220, 196, 165].forEach((f, i) => tone(f, i * 0.22, 0.4, 0.13, 'sawtooth')); },
  // El sonido propio de cada persona, el que ha elegido en el vestidor.
  firma(cual) {
    if (!on) return;
    const toca = (notas, tipo, vol) => notas.forEach(([f, t, l, a]) => tone(f, t, l, vol, tipo, a ?? f));
    ({
      campana: () => toca([[660, 0, 0.5], [880, 0.09, 0.5], [1320, 0.18, 0.7]], 'triangle', 0.13),
      bocina: () => { for (const t of [0, 0.22]) toca([[311, t, t ? 0.5 : 0.16], [392, t, t ? 0.5 : 0.16]], 'sawtooth', 0.12); },
      gallo: () => toca([[620, 0, 0.13, 880], [880, 0.15, 0.1, 820], [780, 0.27, 0.16, 1180], [1240, 0.44, 0.62, 480]], 'sawtooth', 0.12),
      pato: () => toca([[430, 0, 0.13, 250], [450, 0.2, 0.13, 260], [420, 0.4, 0.22, 210]], 'sawtooth', 0.17),
      trompeta: () => toca([[523, 0, 0.12], [523, 0.13, 0.12], [523, 0.26, 0.12], [698, 0.39, 0.3], [523, 0.6, 0.14], [698, 0.75, 0.6]], 'sawtooth', 0.09),
      laser: () => toca([[1900, 0, 0.16, 140], [1900, 0.17, 0.16, 140], [2300, 0.34, 0.34, 90]], 'square', 0.07),
      tambor: () => { for (let i = 0; i < 16; i++) tone(170 + (i % 2) * 24, i * 0.045, 0.06, 0.06 + i * 0.008, 'square', 90); toca([[2600, 0.74, 0.7, 1900], [3300, 0.74, 0.6, 2700]], 'square', 0.03); tone(90, 0.74, 0.4, 0.3, 'sine', 45); },
      triste: () => toca([[311, 0, 0.3], [294, 0.32, 0.3], [277, 0.64, 0.3], [262, 0.96, 1, 233]], 'sawtooth', 0.11),
    })[cual]?.();
  },
  // Carga las frases sueltas de Jaime. Sin ellas, se juega igual y sin voz.
  async prepara() {
    if (frases) return;
    try {
      const [indice, mp3] = await Promise.all(['json', 'mp3'].map((x) => fetch(new URL(`./videos/voz/jaime.${x}`, import.meta.url)).then((r) => { if (!r.ok) throw new Error('sin voz'); return x === 'json' ? r.json() : r.arrayBuffer(); })));
      audio ??= contexto();
      const pista = await audio.decodeAudioData(mp3);
      const salida = audio.createGain(); salida.gain.value = 1.25; salida.connect(audio.destination);
      frases = { pista, indice, salida };
    } catch (err) { console.warn('Sin la voz de Jaime', err); }
  },
  // Jaime dice una de sus frases. `veces`: cuántas como mucho; `cada`: ms sin repetirla.
  // Devuelve si la va a decir.
  jaime(k, { veces = Infinity, cada = 0 } = {}) {
    if (!on || !frases?.indice[k] || audio.state !== 'running' || locutor) return false;
    if (pendiente?.k === k) { pendiente.t = performance.now(); return false; } // ya está en la cola
    const antes = dichas.get(k);
    if (antes && (antes.n >= veces || performance.now() - antes.t < cada)) return false;
    if (hablando) pendiente = { k, t: performance.now() }; else habla(k);
    return true;
  },
  // Partida nueva: las explicaciones vuelven a contarse.
  olvida() { dichas.clear(); },
  hush() { enmudece(); musica.agacha(false); calla(); },
  // Prepara la voz grabada de un juego. Si no la hay, el vídeo va con subtítulos.
  async carga(juego) {
    grabada = null;
    if (SIN_VOZ.includes(juego)) return;
    try {
      const [lista, mp3] = await Promise.all(['json', 'mp3'].map((x) => fetch(new URL(`./videos/voz/${juego}.${x}`, import.meta.url)).then((r) => { if (!r.ok) throw new Error('sin voz'); return x === 'json' ? r.json() : r.arrayBuffer(); })));
      audio ??= contexto();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const pista = await audio.decodeAudioData(mp3);
      const salida = audio.createDynamicsCompressor(); // iguala los susurros y los gritos
      salida.threshold.value = -26; salida.ratio.value = 4; salida.attack.value = 0.004; salida.release.value = 0.18;
      const sube = audio.createGain(); sube.gain.value = 1.1; salida.connect(sube).connect(audio.destination);
      grabada = { pista, salida, frases: new Map(lista.map((f) => [f.t, f])) };
    } catch { /* juego sin voz grabada */ }
  },
  // Lee una frase del vídeo y devuelve lo que dura. Devuelve false si no puede (sin sonido
  // o sin esa frase grabada) y entonces el vídeo va al ritmo de los subtítulos.
  cuenta(texto, { alHablar, alAcabar } = {}) {
    const g = on && audio?.state === 'running' && grabada?.frases.get(sinNombre(texto));
    if (g) {
      enmudece(); calla();
      const src = audio.createBufferSource(); src.buffer = grabada.pista;
      const gana = audio.createGain(); const t = audio.currentTime + 0.02;
      gana.gain.setValueAtTime(0, t); gana.gain.linearRampToValueAtTime(1, t + 0.012);
      gana.gain.setValueAtTime(1, t + g.d - 0.03); gana.gain.linearRampToValueAtTime(0, t + g.d);
      src.connect(gana).connect(grabada.salida); src.start(t, g.x, g.d); musica.agacha(true);
      const l = locutor = { src, alAcabar };
      l.relojes = g.p.map(([i, s]) => setTimeout(() => alHablar?.(i), s * 1000 + 20));
      l.relojes.push(setTimeout(() => { if (locutor === l) { locutor = null; musica.agacha(false); alAcabar?.(); } }, g.d * 1000 + 20));
      return g.d * 1000;
    }
    return false;
  },
  ritmo: (voz) => RITMO[voz] ?? 1,
  // Efectos del vídeo
  disco() { if (on) { ruido(0, 0.13, 0.5, 700, 3200, 2); ruido(0.12, 0.3, 0.6, 3000, 260, 2.4); tone(420, 0.12, 0.28, 0.1, 'sawtooth', 70); } },
  golpazo() { if (on) { tone(120, 0, 0.75, 0.5, 'sine', 36); ruido(0, 0.12, 0.3, 300, 90); } },
  grillos() { if (on) for (const t of [0, 0.62, 1.24]) for (let i = 0; i < 4; i++) tone(4300, t + i * 0.055, 0.04, 0.035, 'sine'); },
  mal() { if (on) for (const t of [0, 0.17]) tone(155, t, 0.14, 0.17, 'square'); },
  bien() { if (on) [784, 988, 1319].forEach((f, i) => tone(f, i * 0.07, 0.3, 0.1)); },
  aviso() { if (on) { tone(622, 0, 0.2, 0.12, 'sine'); tone(466, 0.13, 0.42, 0.12, 'sine'); } },
  aplauso() { if (on) for (let i = 0; i < 34; i++) ruido(Math.random() * 1.5, 0.07, 0.12, 900 + Math.random() * 1500, 900, 0.9); },
  // La música del vídeo, bajita para que se oiga la voz. false la calla y null la devuelve al juego.
  banda(suena) { musica.capa('video', suena ? 'video' : suena === false ? 'nada' : null, suena === false ? 0.15 : 0.6); },
};
