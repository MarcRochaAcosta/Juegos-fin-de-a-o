// Las fotos y dibujos que la gente pone en su ficha. Se guardan solo en este PC
// (server/private/fotos) y se borran en cuanto dejan de usarse.
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const MAX_BYTES = 12_000;
const ID = /^[0-9a-f]{24}$/;

export function createFotos(dir) {
  const archivo = (id) => path.join(dir, `${id}.jpg`);
  return {
    // Devuelve el id de la foto, o null si no es un JPEG pequeño.
    guarda(base64) {
      if (typeof base64 !== 'string' || base64.length > MAX_BYTES * 1.4) return null;
      const b = Buffer.from(base64, 'base64');
      if (b.length < 100 || b.length > MAX_BYTES || b.readUIntBE(0, 3) !== 0xffd8ff || b.readUInt16BE(b.length - 2) !== 0xffd9) return null;
      const id = randomBytes(12).toString('hex');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(archivo(id), b);
      return id;
    },
    lee(id) {
      if (!ID.test(id)) return null;
      try { return fs.readFileSync(archivo(id)); } catch { return null; }
    },
    conserva(ids) {
      let hay = [];
      try { hay = fs.readdirSync(dir); } catch { return; }
      for (const f of hay) if (f.endsWith('.jpg') && !ids.has(f.slice(0, -4))) fs.rmSync(path.join(dir, f), { force: true });
    },
  };
}
