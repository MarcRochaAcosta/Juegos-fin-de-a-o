export function countdown(el) {
  const pad = (n) => String(n).padStart(2, '0');
  function tick() {
    const now = new Date();
    const left = Math.floor((new Date(now.getFullYear() + 1, 0, 1) - now) / 1000);
    const days = Math.floor(left / 86400);
    el.textContent = `${days ? `${days} d ` : ''}${pad(Math.floor(left / 3600) % 24)}:${pad(Math.floor(left / 60) % 60)}:${pad(left % 60)}`;
  }
  tick();
  setInterval(tick, 1000);
}
