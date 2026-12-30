// Abre un túnel gratuito de Cloudflare: da una dirección https pública a este PC
// sin tocar el router. La dirección cambia cada vez que se abre.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';

function findCloudflared() {
  const env = process.env;
  const known = [
    env['ProgramFiles(x86)'] && path.join(env['ProgramFiles(x86)'], 'cloudflared', 'cloudflared.exe'),
    env.ProgramFiles && path.join(env.ProgramFiles, 'cloudflared', 'cloudflared.exe'),
    env.LOCALAPPDATA && path.join(env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links', 'cloudflared.exe'),
  ];
  return known.find((p) => p && fs.existsSync(p)) ?? 'cloudflared';
}

// Cloudflare puede tardar varios minutos en publicar la dirección de un túnel nuevo.
// Se pregunta a su DNS por https para que Windows no memorice un "no existe".
async function publicIp(host) {
  const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${host}&type=A`, {
    headers: { accept: 'application/dns-json' }, signal: AbortSignal.timeout(8000),
  });
  return (await res.json()).Answer?.find((a) => a.type === 1)?.data ?? null;
}

const respondsAt = (host, ip) => new Promise((resolve) => {
  const lookup = (_, opts, cb) => (opts.all ? cb(null, [{ address: ip, family: 4 }]) : cb(null, ip, 4));
  https.get({ host, path: '/', lookup, agent: false, timeout: 8000 }, (res) => { res.resume(); resolve(res.statusCode === 200); })
    .on('timeout', function () { this.destroy(); })
    .on('error', () => resolve(false));
});

export async function isReachable(host) {
  try {
    const ip = await publicIp(host);
    return Boolean(ip) && await respondsAt(host, ip);
  } catch { return false; }
}

export function openTunnel(port, { onWaiting, onReady, onMissing, onClose }) {
  const child = spawn(findCloudflared(), ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${port}`], { windowsHide: true });
  let host = null;
  let log = '';
  let closed = false;

  async function waitUntilReachable() {
    const start = Date.now();
    while (!closed) {
      if (await isReachable(host)) { if (!closed) onReady(host); return; }
      onWaiting(Math.round((Date.now() - start) / 1000));
      await new Promise((r) => setTimeout(r, 10_000));
    }
  }

  const read = (chunk) => {
    if (host) return;
    log = (log + chunk).slice(-8000);
    const match = log.match(/https:\/\/((?!api\.)[a-z0-9-]+\.trycloudflare\.com)/);
    if (match) { host = match[1]; waitUntilReachable(); }
  };
  child.stdout.on('data', read);
  child.stderr.on('data', read);
  child.on('error', (err) => { closed = true; return err.code === 'ENOENT' ? onMissing() : onClose(err.message); });
  child.on('exit', (code) => {
    closed = true;
    onClose(host ? `código ${code}` : log.trim().split('\n').slice(-3).join('\n'));
  });
  return child;
}
