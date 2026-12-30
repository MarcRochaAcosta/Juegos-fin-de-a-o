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
