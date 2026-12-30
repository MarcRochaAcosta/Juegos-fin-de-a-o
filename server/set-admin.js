// Uso: npm run admin   (pregunta usuario y contraseña y guarda solo el hash)
import readline from 'node:readline/promises';
import { saveAdmin } from './auth.js';

let { ADMIN_USER: user, ADMIN_PASSWORD: password } = process.env;
if (!user || !password) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  user = (await rl.question('Usuario del admin: ')).trim();
  password = await rl.question('Contraseña: ');
  rl.close();
}
if (!user || !password) {
  console.error('Hacen falta usuario y contraseña. No se ha guardado nada.');
  process.exit(1);
}
saveAdmin(user, password);
console.log(`Admin "${user}" guardado. Si el servidor estaba abierto, reinícialo.`);
