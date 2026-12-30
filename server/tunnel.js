// Abre un túnel gratuito de Cloudflare: da una dirección https pública a este PC
// sin tocar el router. La dirección cambia cada vez que se abre.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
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

export function openTunnel(port, { onUrl, onMissing, onClose }) {
  const child = spawn(findCloudflared(), ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${port}`], { windowsHide: true });
  let host = null;
  let log = '';
  const read = (chunk) => {
    if (host) return;
    log = (log + chunk).slice(-8000);
    const match = log.match(/https:\/\/((?!api\.)[a-z0-9-]+\.trycloudflare\.com)/);
    if (match) { host = match[1]; onUrl(host); }
  };
  child.stdout.on('data', read);
  child.stderr.on('data', read);
  child.on('error', (err) => (err.code === 'ENOENT' ? onMissing() : onClose(err.message)));
  child.on('exit', (code) => onClose(host ? `código ${code}` : log.trim().split('\n').slice(-3).join('\n')));
  return child;
}
