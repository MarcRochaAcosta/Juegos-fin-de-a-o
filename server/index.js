import fs from 'node:fs';
import path from 'node:path';
import { createApp } from './app.js';
import { loadAdmin } from './auth.js';
import { PAGES_URL, PORT, PRIVATE_DIR } from './config.js';
import { games } from './games/index.js';
import { Room } from './room.js';
import { openTunnel } from './tunnel.js';

const admin = loadAdmin();
if (!admin) {
  console.error('\nFalta crear el admin. Ejecuta:  npm run admin\n');
  process.exit(1);
}

// Jugadores y puntos se guardan para sobrevivir a un reinicio del servidor.
const ROOM_FILE = path.join(PRIVATE_DIR, 'room.json');
let saved = null;
try { saved = JSON.parse(fs.readFileSync(ROOM_FILE, 'utf8')); } catch { /* primera vez */ }

let app;
let saveTimer = null;
const save = () => { clearTimeout(saveTimer); saveTimer = null; fs.writeFileSync(ROOM_FILE, JSON.stringify(room)); };
const room = new Room({
  games, saved, adminName: admin.user,
  onChange() {
    app?.broadcast();
    saveTimer ??= setTimeout(save, 500);
  },
});
app = createApp({ room, admin });

app.server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE' ? `\nEl puerto ${PORT} está ocupado. ¿Ya tienes el servidor abierto?\n` : err);
  process.exit(1);
});

let tunnel;
app.server.listen(PORT, '127.0.0.1', () => {
  console.log(`\nServidor en marcha.  En este PC:  http://localhost:${PORT}`);
  if (!process.argv.includes('--tunnel')) return;
  console.log('Abriendo el túnel para tus amigos...');
  tunnel = openTunnel(PORT, {
    onWaiting(seconds) {
      if (seconds < 5) console.log('Túnel abierto. Cloudflare está publicando la dirección; a veces tarda varios minutos.\nNo cierres esta ventana: el enlace aparecerá aquí cuando funcione.');
      else if (seconds % 60 < 11) console.log(`  ...esperando (${Math.round(seconds / 60)} min)`);
    },
    onReady(host) {
      app.setPublicHost(host);
      console.log(`\n  ENLACE PARA TUS AMIGOS:\n  ${PAGES_URL}?s=${host}\n\n  (Si GitHub Pages fallara, también vale https://${host})\n\nDeja esta ventana abierta mientras juguéis.`);
    },
    onMissing: () => console.log('\nFalta cloudflared: de momento solo se puede jugar desde este PC.\nInstálalo con:  winget install --id Cloudflare.cloudflared\n'),
    onClose(reason) {
      app.setPublicHost(null);
      console.log(`\nEl túnel se ha cerrado (${reason}). Cierra esta ventana y vuelve a abrir JUGAR.bat para tener un enlace nuevo.`);
    },
  });
});

function stop() {
  save();
  tunnel?.kill();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
process.on('SIGHUP', stop);
