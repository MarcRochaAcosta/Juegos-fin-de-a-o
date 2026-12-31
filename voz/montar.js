// Junta en docs/videos/voz/jaime.mp3 las frases de Jaime que se oyen durante las partidas.
// Salen de las grabaciones de los vídeos, así que añadir una de estas no cuesta nada:
//   node voz/montar.js        (necesita ffmpeg)
// Las grabaciones nuevas van en voz/nuevas/<clave>.mp3 y se añaden solas.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const VOZ = path.join(import.meta.dirname, '../docs/videos/voz');
const NUEVAS = path.join(import.meta.dirname, 'nuevas');
const FF = process.env.FFMPEG ?? 'ffmpeg';
// clave: [vídeo, número de frase, desde, hasta] (en segundos dentro de la frase)
const FRASES = {
  // La Ruta de las Uvas
  viaje: ['tablero', 0], paisaje: ['tablero', 3], ganaQuien: ['tablero', 4], lanzad: ['tablero', 7], seisSiete: ['tablero', 8],
  andaSola: ['tablero', 9, 0.76], dinero: ['tablero', 10], puerta: ['tablero', 11], piso: ['tablero', 12], trenes: ['tablero', 13, 3.12],
  rayas: ['tablero', 14], quitan: ['tablero', 15], atras: ['tablero', 16], cambian: ['tablero', 17], minijuego: ['tablero', 18], seExplica: ['tablero', 19],
  masUvas: ['tablero', 21, 0, 1.95], tresCampanas: ['tablero', 22], ultima: ['tablero', 23], suerte: ['tablero', 24], juntar: ['tablero', 25, 1.6, 3.45], muyBien: ['tablero', 25, 3.62],
  sinLlorar: ['bingo', 19, 1.74], teLoRecordaremos: ['headbanz', 21, 1.92],
  // Bingo
  bombo: ['bingo', 7], primeraBola: ['bingo', 9], laTienes: ['bingo', 9, 0.98], laTocas: ['bingo', 10], terremoto: ['bingo', 17], cambiazo: ['bingo', 18], reto: ['bingo', 19],
  linea: ['bingo', 12, 1.54], bingo: ['bingo', 13, 1.24], abucheo: ['bingo', 15, 1.32],
  // Headbanz y Pulsador
  pasoUno: ['headbanz', 4], preguntas: ['headbanz', 9], tresPuntos: ['headbanz', 20], friega: ['headbanz', 23],
  oye: ['pulsador', 3], ahoraSi: ['pulsador', 5], unPunto: ['pulsador', 9, 0.82], pasaTurno: ['pulsador', 10, 0.74],
};
const RITMO = 44100;
const saca = (args) => { const b = execFileSync(FF, ['-loglevel', 'error', ...args, '-ac', '1', '-ar', RITMO, '-f', 'f32le', '-'], { maxBuffer: 2 ** 28 }); return new Float32Array(b.buffer, b.byteOffset, b.length >> 2).slice(); };
const enteros = new Map();
const trozos = [];
for (const [k, [video, n, de = 0, a]] of Object.entries(FRASES)) {
  if (!enteros.has(video)) enteros.set(video, { son: saca(['-i', path.join(VOZ, `${video}.mp3`)]), lista: JSON.parse(fs.readFileSync(path.join(VOZ, `${video}.json`), 'utf8')) });
  const { son, lista } = enteros.get(video); const f = lista[n];
  trozos.push([k, son.slice(Math.round((f.x + de) * RITMO), Math.round((f.x + (a ?? f.d)) * RITMO))]);
}
if (fs.existsSync(NUEVAS)) for (const f of fs.readdirSync(NUEVAS)) { const k = path.parse(f).name; const i = trozos.findIndex(([x]) => x === k); if (i >= 0) trozos.splice(i, 1); trozos.push([k, saca(['-i', path.join(NUEVAS, f)])]); }

const indice = {}; const hueco = Math.round(RITMO * 0.12); let x = 0; const salida = [];
for (const [k, s] of trozos) {
  // Todas al mismo volumen y con los bordes suaves.
  let e = 0, m = 0; for (const v of s) { if (Math.abs(v) > 0.02) { e += v * v; m++; } }
  const g = 0.16 / Math.sqrt(e / Math.max(1, m)); const borde = Math.round(RITMO * 0.012);
  for (let i = 0; i < s.length; i++) s[i] = Math.tanh(s[i] * g * Math.min(1, i / borde, (s.length - i) / borde));
  indice[k] = [+(x / RITMO).toFixed(3), +(s.length / RITMO).toFixed(3)];
  salida.push(s, new Float32Array(hueco)); x += s.length + hueco;
}
const todo = new Float32Array(x); let i = 0; for (const s of salida) { todo.set(s, i); i += s.length; }
execFileSync(FF, ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', RITMO, '-ac', '1', '-i', '-', '-b:a', '80k', path.join(VOZ, 'jaime.mp3')], { input: Buffer.from(todo.buffer) });
fs.writeFileSync(path.join(VOZ, 'jaime.json'), JSON.stringify(indice));
console.log(Object.keys(indice).length, 'frases,', Math.round(x / RITMO), 's');
