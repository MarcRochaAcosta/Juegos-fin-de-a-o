// Credenciales del admin. Solo se guarda un hash, en server/private/ (fuera de git).
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PRIVATE_DIR } from './config.js';

const FILE = path.join(PRIVATE_DIR, 'admin.json');
const MAX_FAILS = 5;
const LOCK_MS = 60_000;

export function saveAdmin(user, password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 32).toString('hex');
  fs.mkdirSync(PRIVATE_DIR, { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify({ user, salt, hash }, null, 2));
}

export function loadAdmin() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return null; }
}

export function checkAdmin(admin, user, password) {
  if (!admin || typeof user !== 'string' || typeof password !== 'string') return false;
  const hash = scryptSync(password.slice(0, 200), admin.salt, 32);
  const okPassword = timingSafeEqual(hash, Buffer.from(admin.hash, 'hex'));
  return okPassword && user.trim().toLowerCase() === admin.user.toLowerCase();
}

// Tras 5 fallos desde la misma dirección, un minuto de espera.
export class LoginLimiter {
  #fails = new Map();
  blocked(ip, now = Date.now()) {
    const f = this.#fails.get(ip);
    if (f && now - f.last > LOCK_MS) { this.#fails.delete(ip); return false; }
    return Boolean(f && f.count >= MAX_FAILS);
  }
  fail(ip, now = Date.now()) {
    const f = this.#fails.get(ip) ?? { count: 0 };
    this.#fails.set(ip, { count: f.count + 1, last: now });
  }
  reset(ip) { this.#fails.delete(ip); }
}
