// Confeti y serpentinas sobre toda la pantalla.
const COLORS = ['#f6c453', '#fff3dc', '#c6e85a', '#ff5a4d', '#7fd0ff', '#ff9ec4'];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let canvas = null;
let ctx = null;
let bits = [];
let frame = 0;
let before = 0;

function setup() {
  canvas = document.createElement('canvas');
  canvas.className = 'fiesta';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  ctx = canvas.getContext('2d');
}

const rnd = (a, b) => a + Math.random() * (b - a);
function bit(x, y, angle, power) {
  const ribbon = Math.random() < 0.12;
  return {
    x, y, vx: Math.cos(angle) * power, vy: Math.sin(angle) * power, ribbon,
    w: rnd(7, 13), h: rnd(10, 18), r: rnd(0, 6.3), vr: rnd(-7, 7), flip: rnd(0, 6.3), vf: rnd(6, 13),
    color: COLORS[Math.floor(Math.random() * COLORS.length)], life: rnd(3.2, 5), trail: [],
  };
}

function loop(now) {
  const dt = Math.min((now - before) / 1000, 0.04);
  before = now;
  const px = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(innerWidth * px)) { canvas.width = Math.round(innerWidth * px); }
  if (canvas.height !== Math.round(innerHeight * px)) { canvas.height = Math.round(innerHeight * px); }
  ctx.setTransform(px, 0, 0, px, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter((b) => b.life > 0 && b.y < innerHeight + 60).slice(-900); // con la página tapada se acumularía
  for (const b of bits) {
    b.life -= dt;
    b.vx *= 1 - 1.5 * dt;
    b.vy = b.vy * (1 - 1.5 * dt) + 620 * dt;
    b.x += (b.vx + Math.sin(b.flip) * 40) * dt; b.y += b.vy * dt;
    b.r += b.vr * dt; b.flip += b.vf * dt;
    ctx.globalAlpha = Math.min(1, b.life * 2);
    if (b.ribbon) {
      b.trail.unshift([b.x + Math.sin(b.flip) * 9, b.y]);
      b.trail.length = Math.min(b.trail.length, 22);
      ctx.strokeStyle = b.color; ctx.lineWidth = 5; ctx.lineJoin = ctx.lineCap = 'round';
      ctx.beginPath();
      for (const [x, y] of b.trail) ctx.lineTo(x, y);
      ctx.stroke();
      continue;
    }
    ctx.save();
    ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.scale(1, Math.cos(b.flip));
    ctx.fillStyle = b.color;
    ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    ctx.restore();
  }
  frame = bits.length ? requestAnimationFrame(loop) : 0;
  if (!frame) ctx.clearRect(0, 0, innerWidth, innerHeight);
}

// Dos cañones, uno desde cada esquina de abajo.
export function party(amount = 1) {
  if (calm) return;
  if (!canvas) setup();
  const force = Math.min(innerHeight * 1.9, 1900);
  const n = Math.round(Math.min(130, innerWidth / 9) * amount);
  for (let i = 0; i < n; i++) {
    bits.push(bit(-10, innerHeight * 0.92, rnd(-1.4, -0.75), rnd(0.45, 1) * force));
    bits.push(bit(innerWidth + 10, innerHeight * 0.92, Math.PI + rnd(0.75, 1.4), rnd(0.45, 1) * force));
  }
  if (!frame) { before = performance.now(); frame = requestAnimationFrame(loop); }
}
export function bigParty() { party(1.2); setTimeout(() => party(0.8), 700); setTimeout(() => party(0.8), 1500); }
