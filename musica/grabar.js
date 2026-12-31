// Toca las partituras de canciones.js y las guarda en docs/musica/*.mp3. Solo hace falta
// si se cambia una canción:  node musica/grabar.js [canción…]   (necesita ffmpeg)
import { spawn } from 'node:child_process';
import path from 'node:path';
import { CANCIONES } from './canciones.js';
import { SR, toca } from './sinte.js';

const destino = path.join(import.meta.dirname, '../docs/musica');
const cuales = process.argv.slice(2);
for (const id of cuales.length ? cuales : Object.keys(CANCIONES)) {
  const { titulo, haz } = CANCIONES[id];
  const { l, r } = toca(haz());
  const pcm = Buffer.alloc(l.length * 8);
  for (let i = 0; i < l.length; i++) { pcm.writeFloatLE(l[i], i * 8); pcm.writeFloatLE(r[i], i * 8 + 4); }
  // Algo menos de graves, un poco de brillo y todas al mismo volumen
  const pule = `bass=g=-2:f=90,treble=g=4:f=6500,loudnorm=I=-15:TP=-1.2:LRA=9,aresample=${SR},afade=t=out:st=${(l.length / SR - 0.05).toFixed(2)}:d=0.05`;
  await new Promise((bien, mal) => {
    const f = spawn(process.env.FFMPEG ?? 'ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', SR, '-ac', 2, '-i', '-', '-af', pule, '-b:a', '128k', '-metadata', `title=${titulo}`, path.join(destino, `${id}.mp3`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    f.on('error', mal); f.on('exit', (c) => (c ? mal(new Error(`ffmpeg: ${c}`)) : bien())); f.stdin.end(pcm);
  });
  console.log(`${titulo}: ${Math.round(l.length / SR)} s`);
}
