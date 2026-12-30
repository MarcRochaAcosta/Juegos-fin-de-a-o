// Sonidos del bombo y la voz que canta las bolas (la del propio navegador).
export function createSound() {
  let on = true;
  let audio = null;
  let lastClick = 0;
  const speech = window.speechSynthesis;

  function context() {
    audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    return audio;
  }
  function tone(freq, start, length, volume, type = 'triangle') {
    const ctx = context();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime + start;
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length);
  }

  return {
    get on() { return on; },
    toggle() { on = !on; if (!on) speech?.cancel(); return on; },
    clack(force) {
      const now = performance.now();
      if (!on || now - lastClick < 35) return;
      lastClick = now;
      tone(500 + Math.random() * 700, 0, 0.04, Math.min(0.09, force * 0.025), 'square');
    },
    ding() { if (on) [660, 880, 1320].forEach((f, i) => tone(f, i * 0.08, 0.4, 0.12)); },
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
    stop() { speech?.cancel(); audio?.close().catch(() => {}); audio = null; },
  };
}
