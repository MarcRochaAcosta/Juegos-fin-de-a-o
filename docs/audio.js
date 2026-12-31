// El altavoz de la página: uno solo para los efectos, la voz y la música.
let ctx = null;
export function contexto() { return ctx ??= new (window.AudioContext ?? window.webkitAudioContext)({ latencyHint: 'interactive' }); }
