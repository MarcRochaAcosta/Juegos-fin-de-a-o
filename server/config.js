import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const PORT = Number(process.env.PORT) || 3000;
export const PAGES_URL = 'https://marcrochaacosta.github.io/Juegos-fin-de-a-o/';
export const DOCS_DIR = path.join(here, '..', 'docs');
export const PRIVATE_DIR = process.env.PRIVATE_DIR || path.join(here, 'private');
export const TUNNEL_FILE = path.join(PRIVATE_DIR, 'tunnel.txt');

// Webs desde las que se acepta conexión.
export function originAllowed(origin) {
  let url;
  try { url = new URL(origin); } catch { return false; }
  return url.origin === new URL(PAGES_URL).origin
    || ['localhost', '127.0.0.1'].includes(url.hostname)
    || url.hostname.endsWith('.trycloudflare.com');
}
