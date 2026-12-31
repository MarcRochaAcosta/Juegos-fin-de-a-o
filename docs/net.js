// Conexión con el servidor de Marc: encuentra la dirección, reconecta sola
// y mantiene el reloj sincronizado con el del servidor.
const TUNNEL = /^[a-z0-9-]+\.trycloudflare\.com$/;
// Lo que recuerda este navegador: la entrada, el aspecto y los ajustes.
export const memoria = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* modo privado */ } },
};

function findServer() {
  if (['localhost', '127.0.0.1'].includes(location.hostname)) return `ws://${location.host}/ws`;
  if (TUNNEL.test(location.hostname)) return `wss://${location.host}/ws`;
  const fromLink = new URLSearchParams(location.search).get('s');
  if (fromLink && TUNNEL.test(fromLink)) memoria.set('server', fromLink);
  const host = memoria.get('server');
  return host && TUNNEL.test(host) ? `wss://${host}/ws` : null;
}

export const serverUrl = findServer();

// Qué versión de la página es esta. Si el servidor tiene otra, la página se recarga sola
// (como mucho una vez por minuto, no vaya a ser que se quede dando vueltas).
const version = document.querySelector('meta[name=version]')?.content ?? '';
const recargada = (() => { try { return Date.now() - Number(sessionStorage.getItem('recargada') ?? 0) < 60_000; } catch { return false; } })();

export function connect({ onMessage, onStatus }) {
  let ws = null;
  let retry = 0;
  let retryTimer = null;
  let stopped = false;
  let offset = 0;
  let bestRtt = Infinity;
  let esperando = 0; // desde cuándo se espera respuesta del servidor

  function open() {
    clearTimeout(retryTimer);
    if (stopped || (ws && ws.readyState <= WebSocket.OPEN)) return;
    const socket = ws = new WebSocket(serverUrl);
    socket.onopen = () => {
      retry = 0;
      bestRtt = Infinity;
      esperando = 0;
      const token = memoria.get('token');
      if (token) send({ t: 'resume', token, v: recargada ? '' : version });
      onStatus('open', Boolean(token));
      ping();
    };
    socket.onmessage = (e) => {
      if (ws !== socket) return;
      esperando = 0;
      const m = JSON.parse(e.data);
      if (m.t === 'pong') {
        const rtt = Date.now() - m.sent;
        if (rtt <= bestRtt) { bestRtt = rtt; offset = m.now + rtt / 2 - Date.now(); }
        return;
      }
      if (m.t === 'welcome') memoria.set('token', m.token);
      if (m.t === 'expired') memoria.set('token', null);
      if (m.t === 'bye' && m.nueva) { try { sessionStorage.setItem('recargada', Date.now()); } catch { /* da igual */ } }
      if (m.t === 'bye') { stopped = true; if (m.forget) memoria.set('token', null); }
      onMessage(m);
    };
    socket.onclose = () => {
      if (stopped || ws !== socket) return;
      onStatus('closed');
      retryTimer = setTimeout(open, Math.min(500 * 2 ** retry++, 8000));
    };
  }

  function send(msg) {
    if (ws?.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify(msg));
    return true;
  }
  const ping = () => { if (send({ t: 'ping', sent: Date.now() })) esperando ||= Date.now(); };
  // Al abrir la cámara o bloquear el móvil, la conexión puede morir sin avisar.
  function revisa(paciencia) {
    if (!esperando || Date.now() - esperando < paciencia || ws?.readyState !== WebSocket.OPEN) return;
    const muerta = ws;
    ws = null; esperando = 0;
    muerta.close();
    open();
  }

  setInterval(() => { revisa(9000); ping(); }, 5000);
  // Al desbloquear el móvil, reconecta sin esperar.
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; open(); ping(); setTimeout(revisa, 2500, 2400); });
  window.addEventListener('online', open);
  open();

  return {
    send,
    serverNow: () => Date.now() + offset,
    leave() {
      memoria.set('token', null);
      if (!send({ t: 'leave' })) location.reload();
    },
  };
}
