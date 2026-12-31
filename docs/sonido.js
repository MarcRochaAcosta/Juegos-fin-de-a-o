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

export const sound = {
  get on() { return on; },
  toggle() {
    on = !on;
    if (!on) speech?.cancel();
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
  hush() { speech?.cancel(); },
};
