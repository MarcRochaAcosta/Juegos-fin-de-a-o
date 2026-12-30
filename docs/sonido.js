// Sonido de la pantalla del PC: efectos y la voz que canta las bolas (la del
// propio navegador). Un solo interruptor para todos los juegos.
let on = true;
try { on = localStorage.getItem('sonido') !== 'no'; } catch { /* sin memoria: encendido */ }
let audio = null;
let lastClick = 0;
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
