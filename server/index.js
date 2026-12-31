import fs from 'node:fs';
import path from 'node:path';
import { createApp } from './app.js';
import { loadAdmin } from './auth.js';
import { createFotos } from './fotos.js';
import { PORT, PRIVATE_DIR, TUNNEL_FILE } from './config.js';
import { games } from './games/index.js';
import { pantallaEncendida } from './pantalla.js';
import { Room } from './room.js';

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
let onDisk = '';
const save = () => {
  clearTimeout(saveTimer);
  saveTimer = null;
  const text = JSON.stringify(room);
  if (text !== onDisk) fs.writeFileSync(ROOM_FILE, text);
  onDisk = text;
};
const room = new Room({
  games, saved,
  onChange() {
    app?.broadcast();
    saveTimer ??= setTimeout(save, 500);
  },
});
const fotos = createFotos(path.join(PRIVATE_DIR, 'fotos'));
fotos.conserva(room.fotosEnUso());
app = createApp({ room, admin, fotos });

app.server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE' ? `\nEl puerto ${PORT} está ocupado. ¿Ya tienes el servidor abierto?\n` : err);
  process.exit(1);
});

// El lanzador (start.js) apunta aquí la dirección pública cuando ya funciona.
const readHost = () => { try { return fs.readFileSync(TUNNEL_FILE, 'utf8').trim() || null; } catch { return null; } };
app.server.listen(PORT, '127.0.0.1', () => {
  console.log(`Servidor en marcha.  En este PC:  http://localhost:${PORT}`);
  pantallaEncendida();
  app.setPublicHost(readHost());
  fs.watchFile(TUNNEL_FILE, { interval: 1000 }, () => app.setPublicHost(readHost()));
});

function stop() {
  save();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
process.on('SIGHUP', stop);
