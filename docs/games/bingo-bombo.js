// El bombo: bolas con física sencilla dentro de una jaula que gira.
const COLORS = ['#ff8fa3', '#ffd166', '#8fce5a', '#6fd3e8', '#c9a2ff', '#ffb067'];
const BALL = 0.135; // radio de una bola, con el bombo de radio 1
const STEP = 1 / 120;

export function createDrum(canvas, { onHit = () => {} } = {}) {
  const ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let balls = [];
  let spinning = false;
  let speed = 0; // velocidad de giro de la jaula
  let angle = 0;
  let frame = null;
  let before = 0;
  let pending = 0;
  let awakeUntil = 0; // un mínimo de tiempo en marcha, para que las bolas caigan

  function setBalls(emojis) {
    // Conserva las que ya había para que no salten de sitio.
    const old = new Map(balls.map((b) => [b.emoji, b]));
    balls = emojis.map((emoji, i) => old.get(emoji) ?? {
      emoji, color: COLORS[i % COLORS.length], x: (Math.random() - 0.5) * 1.1, y: Math.random() * 0.6, vx: 0, vy: 0, turn: Math.random() * 6,
    });
    wake();
  }

  function step() {
    speed += ((spinning && !calm ? 7 : 0) - speed) * 0.03;
    angle += speed * STEP;
    for (const b of balls) {
      b.vy += 5 * STEP;
      const d = Math.hypot(b.x, b.y);
      if (speed > 0.3 && d > 0.45) {
        // La jaula arrastra las bolas cercanas y las lanza desde arriba.
        // Con un tope: si fueran más rápido se quedarían pegadas al borde.
        const along = (b.x * b.vy - b.y * b.vx) / d;
        const pull = along < 2.4 ? speed * 1.5 * STEP : 0;
        b.vx += (-b.y / d) * pull + (Math.random() - 0.5) * speed * 0.03;
        b.vy += (b.x / d) * pull - Math.random() * speed * 0.012;
      }
      if (speed > 1 && d > 0.6 && b.y < 0.2 && Math.random() < 0.06) {
        // De vez en cuando una se suelta del borde y cruza el bombo.
        const kick = 1.2 + Math.random() * 1.6;
        b.vx -= (b.x / d) * kick; b.vy -= (b.y / d) * kick;
      }
      b.vx *= 0.998; b.vy *= 0.998;
      b.x += b.vx * STEP; b.y += b.vy * STEP;
      b.turn += b.vx * STEP * 4;
      const wall = Math.hypot(b.x, b.y);
      if (wall > 1 - BALL) {
        const nx = b.x / wall, ny = b.y / wall;
        const hit = b.vx * nx + b.vy * ny;
        b.x = nx * (1 - BALL); b.y = ny * (1 - BALL);
        if (hit > 0) {
          b.vx -= 1.55 * hit * nx; b.vy -= 1.55 * hit * ny;
          if (hit > 1.1) onHit(hit);
        }
      }
    }
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i], b = balls[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.001;
        if (d >= BALL * 2) continue;
        const nx = dx / d, ny = dy / d, push = (BALL * 2 - d) / 2;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel > 0) { const k = rel * 0.85; a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny; }
      }
    }
  }

  function draw() {
    const size = canvas.clientWidth;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(size * dpr)) { canvas.width = canvas.height = Math.round(size * dpr); }
    const R = size * 0.42;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    // Patas
    ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = size * 0.025; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size / 2, size * 0.46); ctx.lineTo(size * 0.2, size * 0.97);
    ctx.moveTo(size / 2, size * 0.46); ctx.lineTo(size * 0.8, size * 0.97);
    ctx.stroke();
    ctx.translate(size / 2, size * 0.46);
    ctx.fillStyle = '#2c1a3aee';
    ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    // Bolas
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const b of balls) {
      const r = BALL * R;
      ctx.save();
      ctx.translate(b.x * R, b.y * R);
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
      ctx.rotate(b.turn);
      ctx.font = `${r * 1.15}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
      ctx.fillStyle = '#1c0f26';
      ctx.fillText(b.emoji, 0, r * 0.08);
      ctx.restore();
    }
    // Barrotes de la jaula, que giran por delante
    ctx.strokeStyle = '#f4c65388'; ctx.lineWidth = Math.max(1.5, size * 0.006);
    for (let i = 0; i < 6; i++) {
      const a = angle + (i * Math.PI) / 6;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * R, Math.sin(a) * R); ctx.lineTo(-Math.cos(a) * R, -Math.sin(a) * R); ctx.stroke();
    }
    ctx.strokeStyle = '#f4c653'; ctx.lineWidth = size * 0.016;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke();
    ctx.fillStyle = '#f4c653';
    ctx.beginPath(); ctx.arc(0, 0, size * 0.03, 0, 7); ctx.fill();
  }

  function loop(now) {
    pending = Math.min(pending + (now - before) / 1000, 0.1);
    before = now;
    while (pending >= STEP) { step(); pending -= STEP; }
    draw();
    const moving = now < awakeUntil || spinning || speed > 0.02 || balls.some((b) => Math.hypot(b.vx, b.vy) > 0.12);
    frame = moving ? requestAnimationFrame(loop) : null;
  }
  function wake() {
    awakeUntil = performance.now() + 2000;
    if (frame) return;
    before = performance.now();
    frame = requestAnimationFrame(loop);
  }

  const resize = new ResizeObserver(wake);
  resize.observe(canvas);
  return {
    setBalls,
    spin(on) { spinning = on; if (on) wake(); },
    destroy() { cancelAnimationFrame(frame); frame = -1; resize.disconnect(); },
  };
}
