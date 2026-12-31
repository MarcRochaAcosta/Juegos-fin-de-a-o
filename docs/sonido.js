// Sonido de la pantalla del PC: efectos y la voz que canta las bolas (la del
// propio navegador). Un solo interruptor para todos los juegos.
let on = true;
try { on = localStorage.getItem('sonido') !== 'no'; } catch { /* sin memoria: encendido */ }
let audio = null;
let lastClick = 0;
let tune = null;
const speech = window.speechSynthesis;

function tone(freq, start, length, volume, type = 'triangle', to = freq) {
  audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const t = audio.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + length);
}

// Un soplido de ruido filtrado: rascar un disco, aplausos, platillos…
let blanco = null;
function ruido(start, length, volume, f0, f1 = f0, q = 1.2) {
  audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
  if (!blanco) { blanco = audio.createBuffer(1, audio.sampleRate, audio.sampleRate); const d = blanco.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = audio.currentTime + start;
  const src = audio.createBufferSource(); src.buffer = blanco; src.loop = true;
  const filtro = audio.createBiquadFilter(); filtro.type = 'bandpass'; filtro.Q.value = q;
  filtro.frequency.setValueAtTime(f0, t); filtro.frequency.exponentialRampToValueAtTime(f1, t + length);
  const gain = audio.createGain(); gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  src.connect(filtro).connect(gain).connect(audio.destination); src.start(t, Math.random() * 0.5); src.stop(t + length);
}

// Las voces del vídeo. Cada personaje habla con su tono y, si el PC tiene varias
// voces en español, también con otra distinta.
const VOCES = {
  narrador: { rate: 1.22, pitch: 1 },
  cunado: { rate: 1.1, pitch: 0.55, busca: /pablo|[aá]lvaro|jorge|ra[uú]l|dar[ií]o/i },
  abuela: { rate: 1.05, pitch: 1.8, busca: /helena|laura|elvira|m[oó]nica|ximena|herena/i },
  persona: { rate: 1.12, pitch: 1.35, busca: /laura|helena|elvira|abril/i },
  epico: { rate: 0.9, pitch: 0.6 },
};
let frase = null; // se guarda para que el navegador no la olvide a medias
let banda = null;
// La voz grabada de un vídeo: un audio por juego y la lista de frases, cada una con
// dónde empieza (x), cuánto dura (d) y en qué segundo cae cada palabra (p).
let grabada = null;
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
speech?.getVoices(); // la primera vez la lista tarda en llegar

export const sound = {
  get on() { return on; },
  toggle() {
    on = !on;
    if (!on) { speech?.cancel(); calla(true); }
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
  // Musiquilla de los minijuegos: un compás que se repite y va subiendo.
  music(play) {
    clearInterval(tune);
    tune = null;
    if (!play) return;
    let n = 0;
    const bass = [131, 131, 175, 196];
    const melody = [523, 0, 659, 784, 0, 659, 880, 784, 698, 0, 587, 698, 0, 587, 494, 587];
    tune = setInterval(() => {
      if (on && !document.hidden) {
        if (n % 2 === 0) tone(bass[(n >> 3) % 4] * (n % 4 ? 1.5 : 1), 0, 0.16, 0.05);
        if (melody[n % 16]) tone(melody[n % 16] * (n % 64 > 31 ? 1.125 : 1), 0, 0.12, 0.026, 'square');
      }
      n += 1;
    }, 145);
  },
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
  say(text) {
    if (!on || !speech) return;
    speech.cancel();
    const line = new SpeechSynthesisUtterance(text);
    line.lang = 'es-ES';
    const voices = speech.getVoices();
    line.voice = voices.find((v) => v.lang === 'es-ES') ?? voices.find((v) => v.lang.startsWith('es')) ?? null;
    speech.speak(line);
  },
  hush() { frase = null; speech?.cancel(); calla(); },
  // Prepara la voz grabada de un juego. Si no la hay, leerá la del navegador.
  async carga(juego) {
    grabada = null;
    try {
      const [lista, mp3] = await Promise.all(['json', 'mp3'].map((x) => fetch(new URL(`./videos/voz/${juego}.${x}`, import.meta.url)).then((r) => { if (!r.ok) throw new Error('sin voz'); return x === 'json' ? r.json() : r.arrayBuffer(); })));
      audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const pista = await audio.decodeAudioData(mp3);
      const salida = audio.createDynamicsCompressor(); // iguala los susurros y los gritos
      salida.threshold.value = -26; salida.ratio.value = 4; salida.attack.value = 0.004; salida.release.value = 0.18;
      const sube = audio.createGain(); sube.gain.value = 1.1; salida.connect(sube).connect(audio.destination);
      grabada = { pista, salida, frases: new Map(lista.map((f) => [f.t, f])) };
    } catch { /* juego sin voz grabada */ }
  },
  // Lee una frase del vídeo: con la voz grabada si la hay (y devuelve lo que dura) o
  // con la del navegador. Devuelve false si no puede hablar (sin sonido o sin voz
  // en español) y entonces el vídeo va al ritmo de los subtítulos.
  cuenta(texto, { voz = 'narrador', alHablar, alAcabar } = {}) {
    const g = on && audio?.state === 'running' && grabada?.frases.get(sinNombre(texto));
    if (g) {
      speech?.cancel(); calla();
      const src = audio.createBufferSource(); src.buffer = grabada.pista;
      const gana = audio.createGain(); const t = audio.currentTime + 0.02;
      gana.gain.setValueAtTime(0, t); gana.gain.linearRampToValueAtTime(1, t + 0.012);
      gana.gain.setValueAtTime(1, t + g.d - 0.03); gana.gain.linearRampToValueAtTime(0, t + g.d);
      src.connect(gana).connect(grabada.salida); src.start(t, g.x, g.d);
      const l = locutor = { src, alAcabar };
      l.relojes = g.p.map(([i, s]) => setTimeout(() => alHablar?.(i), s * 1000 + 20));
      l.relojes.push(setTimeout(() => { if (locutor === l) { locutor = null; alAcabar?.(); } }, g.d * 1000 + 20));
      return g.d * 1000;
    }
    const todas = speech?.getVoices().filter((v) => v.lang.toLowerCase().startsWith('es')) ?? [];
    if (!on || !todas.length) return false;
    const { rate, pitch, busca } = VOCES[voz] ?? VOCES.narrador;
    const orden = (v) => (v.lang.replace('_', '-') === 'es-ES' ? 0 : 4) + (/natural/i.test(v.name) ? 0 : /google/i.test(v.name) ? 1 : 2);
    const buenas = [...todas].sort((a, b) => orden(a) - orden(b));
    speech.cancel();
    const f = frase = new SpeechSynthesisUtterance(texto);
    f.voice = (busca && buenas.find((v) => busca.test(v.name) && v !== buenas[0])) || buenas[0];
    f.lang = f.voice.lang; f.rate = rate; f.pitch = pitch;
    f.onboundary = (e) => { if (frase === f && e.name !== 'sentence') alHablar?.(e.charIndex); };
    f.onend = () => { if (frase === f) alAcabar?.(); };
    f.onerror = () => { if (frase === f) alAcabar?.(true); };
    speech.speak(f);
    return true;
  },
  ritmo: (voz) => VOCES[voz]?.rate ?? 1,
  // Efectos del vídeo
  disco() { if (on) { ruido(0, 0.13, 0.5, 700, 3200, 2); ruido(0.12, 0.3, 0.6, 3000, 260, 2.4); tone(420, 0.12, 0.28, 0.1, 'sawtooth', 70); } },
  golpazo() { if (on) { tone(120, 0, 0.75, 0.5, 'sine', 36); ruido(0, 0.12, 0.3, 300, 90); } },
  grillos() { if (on) for (const t of [0, 0.62, 1.24]) for (let i = 0; i < 4; i++) tone(4300, t + i * 0.055, 0.04, 0.035, 'sine'); },
  mal() { if (on) for (const t of [0, 0.17]) tone(155, t, 0.14, 0.17, 'square'); },
  bien() { if (on) [784, 988, 1319].forEach((f, i) => tone(f, i * 0.07, 0.3, 0.1)); },
  aviso() { if (on) { tone(622, 0, 0.2, 0.12, 'sine'); tone(466, 0.13, 0.42, 0.12, 'sine'); } },
  aplauso() { if (on) for (let i = 0; i < 34; i++) ruido(Math.random() * 1.5, 0.07, 0.12, 900 + Math.random() * 1500, 900, 0.9); },
  // La musiquilla del vídeo: pizpireta y bajita, para que se oiga la voz.
  banda(suena) {
    clearInterval(banda);
    banda = null;
    if (!suena) return;
    let n = 0;
    const bajo = [196, 0, 294, 0, 196, 0, 294, 247, 220, 0, 330, 0, 147, 0, 220, 185];
    const canto = [0, 0, 784, 740, 784, 0, 988, 0, 0, 0, 880, 831, 880, 0, 740, 0, 0, 0, 784, 740, 784, 988, 1175, 0, 1109, 0, 880, 0, 740, 0, 587, 0];
    banda = setInterval(() => {
      if (on && !document.hidden) {
        if (bajo[n % 16]) tone(bajo[n % 16], 0, 0.13, 0.05);
        if (canto[n % 32] && n % 128 > 15) tone(canto[n % 32], 0, 0.09, 0.02, 'square');
        if (n % 4 === 2) ruido(0, 0.04, 0.03, 7000);
      }
      n += 1;
    }, 150);
  },
};
