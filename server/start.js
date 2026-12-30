// Lanzador: mantiene abierto el túnel y, aparte, el servidor de juegos.
// Si el servidor se cae o se cambia su código, se reinicia solo él: el enlace
// de los amigos sigue siendo el mismo.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAdmin } from './auth.js';
import { PORT, TUNNEL_FILE } from './config.js';
import { openTunnel } from './tunnel.js';

const here = path.dirname(fileURLToPath(import.meta.url));
if (!loadAdmin()) {
  console.error('\nFalta crear el admin. Ejecuta:  npm run admin\n');
  process.exit(1);
}

// Evita abrirlo dos veces: el segundo borraría el enlace del primero.
const free = await new Promise((resolve) => {
  const probe = net.createServer().once('error', () => resolve(false));
  probe.listen(PORT, '127.0.0.1', () => probe.close(() => resolve(true)));
});
if (!free) {
  console.error(`\nEl puerto ${PORT} está ocupado. ¿Ya tienes JUGAR.bat abierto en otra ventana?\n`);
  process.exit(1);
}

let game = null;
let tunnel = null;
let stopping = false;
let restartTimer = null;

function startGame() {
  const startedAt = Date.now();
  game = spawn(process.execPath, [path.join(here, 'index.js')], { stdio: 'inherit' });
  game.on('exit', () => {
    game = null;
    // Si falla nada más arrancar (un error en el código), espera un poco más.
    if (!stopping) scheduleStart(Date.now() - startedAt < 3000 ? 5000 : 300);
  });
}
function scheduleStart(ms) {
  clearTimeout(restartTimer);
  restartTimer = setTimeout(startGame, ms);
}
startGame();

// Windows avisa de «cambios» aunque un antivirus o una copia solo haya leído el archivo.
// Reiniciar cortaría la partida, así que primero se mira si el código es otro de verdad.
const esCodigo = (f) => !f.startsWith('private') && f.endsWith('.js') && !f.endsWith('.test.js');
const huella = () => {
  const suma = createHash('sha1');
  for (const f of fs.readdirSync(here, { recursive: true }).filter(esCodigo).sort()) suma.update(f).update(fs.readFileSync(path.join(here, f)));
  return suma.digest('hex');
};
let codigo = huella();
let changeTimer = null;
fs.watch(here, { recursive: true }, (_, file) => {
  if (!file || !esCodigo(file)) return;
  clearTimeout(changeTimer);
  changeTimer = setTimeout(() => {
    let ahora = codigo;
    try { ahora = huella(); } catch { /* a medio guardar: llegará otro aviso */ }
    if (ahora === codigo) return;
    codigo = ahora;
    console.log(`Cambios en ${file}: reinicio el servidor de juegos.`);
    if (game) game.kill();
    else scheduleStart(0);
  }, 300);
});

const clearHost = () => fs.rmSync(TUNNEL_FILE, { force: true });
clearHost();

if (!process.argv.includes('--local')) {
  console.log('Abriendo el túnel para tus amigos...');
  tunnel = openTunnel(PORT, {
    onWaiting(seconds) {
      if (seconds < 5) console.log('Túnel abierto. Cloudflare está publicando la dirección; a veces tarda varios minutos.\nNo cierres esta ventana: el enlace aparecerá aquí cuando funcione.');
      else if (seconds % 60 < 11) console.log(`  ...esperando (${Math.round(seconds / 60)} min)`);
    },
    onReady(host) {
      fs.writeFileSync(TUNNEL_FILE, host);
      console.log(`\n  ENLACE PARA TUS AMIGOS:\n  https://${host}\n\n  Pantalla principal, en este PC:  http://localhost:${PORT}\n\nDeja esta ventana abierta mientras juguéis.`);
    },
    onMissing: () => console.log('\nFalta cloudflared: de momento solo se puede jugar desde este PC.\nInstálalo con:  winget install --id Cloudflare.cloudflared\n'),
    onClose(reason) {
      if (stopping) return;
      clearHost();
      console.log(`\nEl túnel se ha cerrado (${reason}). Cierra esta ventana y vuelve a abrir JUGAR.bat para tener un enlace nuevo.`);
    },
  });
}

function stop() {
  stopping = true;
  game?.kill();
  tunnel?.kill();
  clearHost();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
process.on('SIGHUP', stop);
