// El plató de La Ruta de las Uvas: el tablero, las fichas, los dados y la cámara.
// No tiene bucle propio: tablero-tele.js llama a frame() en cada fotograma.
import { campana, botella, dado, ficha, letra, olvidarPiezas, racimo, reloj } from '../piezas.js';
import { GOLD, createRenderer, forgetSkins, glowTexture, lacquer, lights, loadThree, metal, studio } from '../tres.js';
import { CASILLAS } from './tablero-datos.js';
import { ARENAS } from './tablero-juegos-3d.js';

const RX = 6.5, RZ = 3.55; // medio ancho y medio fondo del recorrido
const TALLA = 0.62; // de las fichas en el tablero
const clamp = (t) => Math.min(1, Math.max(0, t));
const suave = (t) => t * t * (3 - 2 * t);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Casillas repartidas a la misma distancia por un óvalo cuadradote.
function recorrido(n) {
  const punto = (a) => { const s = -Math.sin(a), c = Math.cos(a); return [RX * Math.sign(s) * Math.abs(s) ** 0.72, RZ * Math.sign(c) * Math.abs(c) ** 0.72]; };
  const pts = Array.from({ length: 2401 }, (_, i) => punto((i / 2400) * Math.PI * 2));
  const largo = [0];
  for (let i = 1; i < pts.length; i++) largo.push(largo[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, casillas: Array.from({ length: n }, (_, k) => pts[largo.findIndex((l) => l >= (k / n) * largo.at(-1))]) };
}

function luces(T, puntos, size) {
  const g = new T.Group();
  const geo = new T.SphereGeometry(size, 10, 8);
  const juegos = [0, 1, 2].map(() => [new T.MeshBasicMaterial({ color: '#ffe2a0' }), new T.SpriteMaterial({ map: glowTexture(T), blending: T.AdditiveBlending, depthWrite: false, transparent: true })]);
  puntos.forEach((p, i) => {
    const [m, s] = juegos[i % 3];
    const b = new T.Mesh(geo, m); b.position.set(...p);
    const halo = new T.Sprite(s); halo.position.set(...p); halo.scale.setScalar(size * 7);
    g.add(b, halo);
  });
  g.userData.chase = (t, v = 2.4) => juegos.forEach(([m, s], i) => {
    const on = 0.42 + 0.58 * Math.max(0, Math.sin(t * v - (i * Math.PI * 2) / 3)) ** 0.6;
    m.color.setRGB(1.5 * on, 1.1 * on, 0.55 * on); s.opacity = on * 0.8;
  });
  return g;
}

function tablero(T, mapa) {
  const g = new T.Group();
  const { pts, casillas } = recorrido(mapa.length);
  const poner = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  // Tarima
  const ovalo = (k, extra) => { const s = new T.Shape(); pts.forEach(([x, z], i) => { const l = Math.hypot(x / RX, z / RZ); s[i ? 'lineTo' : 'moveTo'](x * k + (x / RX / l) * extra, -(z * k + (z / RZ / l) * extra)); }); return s; };
  const losa = (forma, alto, mat, y) => { const m = new T.Mesh(new T.ExtrudeGeometry(forma, { depth: alto, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 4 }), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; g.add(m); return m; };
  losa(ovalo(1, 1.25), 0.5, lacquer(T, '#7a0c1a'), -0.62);
  losa(ovalo(1, 1.22), 0.04, metal(T, GOLD, 0.3), -0.1);
  losa(ovalo(1, 1.08), 0.04, new T.MeshStandardMaterial({ color: '#5e0c1a', roughness: 0.95 }), -0.05);
  // Camino claro bajo las casillas
  const via = ovalo(1, 0.3); via.holes.push(new T.Path(ovalo(1, -0.3).getPoints()));
  losa(via, 0.02, new T.MeshStandardMaterial({ color: '#e9c98f', roughness: 0.8 }), 0);
  // Kilómetro cero, en el centro de la plaza
  const km = letra(T, 512, 512, (x) => {
    x.fillStyle = '#5a0c1a'; x.fillRect(0, 0, 512, 512);
    x.fillStyle = '#e9c98f'; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill();
    x.fillStyle = '#a5303a'; for (let i = 0; i < 24; i++) { x.beginPath(); x.moveTo(256, 256); x.arc(256, 256, 236, (i * Math.PI) / 12, ((i + 0.5) * Math.PI) / 12); x.fill(); }
    x.fillStyle = '#fff3dc'; x.beginPath(); x.arc(256, 256, 172, 0, 7); x.fill();
    x.strokeStyle = '#b3122a'; x.lineWidth = 7; x.beginPath(); x.arc(256, 256, 156, 0, 7); x.stroke();
    x.fillStyle = '#b3122a'; x.font = '62px Shrikhand, serif'; x.fillText('Km', 256, 196); x.font = '150px Shrikhand, serif'; x.fillText('0', 250, 292);
  });
  const plaza = new T.Mesh(new T.CircleGeometry(1.7, 72), new T.MeshStandardMaterial({ map: km, roughness: 0.7 })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.05, 0.15); plaza.scale.x = 1.25; plaza.receiveShadow = true; g.add(plaza);

  const oro = metal(T, GOLD, 0.22);
  casillas.forEach(([x, z], i) => {
    const c = CASILLAS[mapa[i]];
    const r = i ? 0.55 : 0.86;
    const claro = mapa[i] === 'ave' || mapa[i] === 'sol';
    const map = letra(T, 256, 256, (k) => {
      k.fillStyle = c.color; k.fillRect(0, 0, 256, 256);
      const luz = k.createRadialGradient(100, 80, 10, 128, 128, 140); luz.addColorStop(0, 'rgba(255,255,255,.2)'); luz.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = luz; k.fillRect(0, 0, 256, 256);
      k.strokeStyle = claro ? '#b3122a' : 'rgba(255,243,220,.75)'; k.lineWidth = 7; k.beginPath(); k.arc(128, 128, 108, 0, 7); k.stroke();
      const texto = /[+−¿]/.test(c.icono);
      k.fillStyle = '#fff3dc'; k.font = texto ? '112px Shrikhand, serif' : '112px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
      k.fillText(c.icono, texto ? 122 : 128, 138);
    });
    poner(new T.Mesh(new T.CylinderGeometry(r, r * 1.05, 0.14, 48), oro), x, 0.1, z);
    const tapa = new T.Mesh(new T.CircleGeometry(r * 0.93, 48), new T.MeshStandardMaterial({ map, color: '#cfc9c4', roughness: 0.55 }));
    tapa.rotation.x = -Math.PI / 2; tapa.position.set(x, 0.176, z); tapa.receiveShadow = true; g.add(tapa);
  });

  // Decorado
  const casa = reloj(T, '¡Feliz Año Nuevo!'); casa.scale.setScalar(1.75); casa.position.set(0, -0.6, -RZ - 2.35); g.add(casa);
  const pone = (m, x, z, s, giro = 0) => { m.scale.setScalar(s); m.position.set(x, 0, z); m.rotation.y = giro; g.add(m); };
  pone(botella(T), -3.7, -0.2, 1.05, 0.4);
  pone(racimo(T), 3.75, -0.15, 1.05);
  const luz = [];
  for (let i = 0; i < 66; i++) { const [x, z] = pts[Math.round((i / 66) * 2400)]; const l = Math.hypot(x / RX, z / RZ); luz.push([x + (x / RX / l) * 1.31, -0.32, z + (z / RZ / l) * 1.31]); }
  const guia = (a, b, n, cae) => { for (let i = 0; i <= n; i++) { const k = i / n; luz.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * cae, a[2] + (b[2] - a[2]) * k]); } };
  const palo = lacquer(T, '#7a0c1a');
  for (const s of [-1, 1]) {
    poner(new T.Mesh(new T.CylinderGeometry(0.06, 0.09, 4.1, 16), palo), s * 7.35, 1.5, -2.9);
    poner(new T.Mesh(new T.SphereGeometry(0.17, 20, 16), oro), s * 7.35, 3.65, -2.9);
    guia([s * 7.35, 3.6, -2.9], [s * 0.7, 4.4, -RZ - 1.7], 17, 0.95);
  }
  const bombillas = luces(T, luz, 0.062); g.add(bombillas);
  return { g, casa, casillas, chase: bombillas.userData.chase };
}

// Hueco de cada ficha cuando comparten casilla.
function hueco(k, n) {
  if (n === 1) return [0, 0];
  if (n <= 5) { const a = (k / n) * 6.283 + 0.6; return [Math.cos(a) * 0.3, Math.sin(a) * 0.27]; }
  if (k < 3) { const a = (k / 3) * 6.283; return [Math.cos(a) * 0.2, Math.sin(a) * 0.18]; }
  const a = ((k - 3) / (n - 3)) * 6.283 + 0.3; return [Math.cos(a) * 0.62, Math.sin(a) * 0.55];
}

export async function crearEscena(lienzo, capa) {
  const T = await loadThree();
  const renderer = createRenderer(T, lienzo);
  renderer.autoClear = true;
  const camara = new T.PerspectiveCamera(27, 1, 0.1, 120);
  const ambiente = studio(T, renderer);
  const nueva = (size) => { const s = new T.Scene(); s.environment = ambiente; const luz = lights(T, s, { size, map: 2048 }); luz.intensity *= 0.42; luz.shadow.camera.near = 2; return { s, luz }; };
  const plaza = nueva(8.5);
  const arena = nueva(7);
  let mesa = null;
  let podio = null;
  const gente = new Map(); // id -> { g, emoji, color, p }
  const campanas = [];
  let dados = null; // { n, piezas }
  let juego = null; // arena montada: { clave, ui, grupo }
  let medidas = '';
  let ancho = 1, alto = 1;
  const v = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler();
  const cam = { pos: new T.Vector3(0, 12, 20), mira: new T.Vector3(), lista: false };

  /* ---------- Etiquetas sobre las fichas ---------- */
  const etiquetas = new Map();
  let vivas = new Set();
  function etiqueta(clave, texto, pos, { color = null, clase = '' } = {}) {
    let el = etiquetas.get(clave);
    if (!el) { el = document.createElement('span'); capa.append(el); etiquetas.set(clave, el); }
    vivas.add(clave);
    const nombre = `tb-tag ${clase}`;
    if (el.className !== nombre) el.className = nombre;
    if (el.dataset.t !== texto) { el.dataset.t = texto; el.textContent = texto; }
    if (color && el.dataset.c !== color) { el.dataset.c = color; el.style.setProperty('--c', color); }
    (el.sitio ??= new T.Vector3()).copy(pos);
  }
  // Se colocan al final, cuando la cámara ya está en su sitio.
  function colocaEtiquetas() {
    for (const [clave, el] of etiquetas) {
      if (!vivas.has(clave)) { el.remove(); etiquetas.delete(clave); continue; }
      v.copy(el.sitio).project(camara);
      el.style.transform = `translate(${((v.x + 1) / 2) * ancho}px, ${((1 - v.y) / 2) * alto}px) translate(-50%, -100%)`;
    }
  }

  /* ---------- Fichas ---------- */
  function ponGente(jugadores, emojis) {
    for (const [id, f] of gente) if (!jugadores.some((p) => p.id === id)) { f.g.removeFromParent(); gente.delete(id); }
    for (const p of jugadores) {
      const antes = gente.get(p.id);
      const emoji = emojis[p.id] ?? '🍇';
      if (antes?.emoji === emoji && antes.color === p.color) { antes.nombre = p.name; continue; }
      const g = ficha(T, emoji, p.color);
      if (antes) { g.position.copy(antes.g.position); g.scale.copy(antes.g.scale); antes.g.removeFromParent(); }
      gente.set(p.id, { g, emoji, color: p.color, nombre: p.name, nueva: !antes });
    }
  }
  const en = (i, y = 0.18) => v.set(mesa.casillas[i][0], y, mesa.casillas[i][1]);
  function lleva(f, x, y, z, dt, escala = TALLA) {
    const { g } = f;
    if (g.parent !== mesa.g) { mesa.g.add(g); f.nueva = true; }
    if (f.nueva) { g.position.set(x, y, z); g.scale.setScalar(escala); f.nueva = false; }
    const k = 1 - Math.exp(-dt * 9);
    g.position.x += (x - g.position.x) * k; g.position.y += (y - g.position.y) * k; g.position.z += (z - g.position.z) * k;
    g.scale.setScalar(g.scale.x + (escala - g.scale.x) * k);
    g.rotation.set(0, g.rotation.y * (1 - k), 0);
  }

  // Dónde está la ficha que se mueve, según el guion que mandó el servidor.
  const VIAJE = { ave: [450, 900, 0.25], suerte: [2100, 900, 1.8] };
  function guion(t, ms) {
    let a = t.desde;
    let previo = 0;
    for (const p of t.pasos) {
      const sale = Math.max(previo, p.t - 250);
      if (ms < sale) return { a };
      if (ms < p.t) return { a, b: p.a, k: (ms - sale) / (p.t - sale), alto: 0.55 };
      a = p.a; previo = p.t;
    }
    for (const av of t.avisos) {
      const viaje = VIAJE[av.tipo];
      if (!viaje || av.a === undefined) continue;
      const k = (ms - av.t - viaje[0]) / viaje[1];
      if (k >= 1) a = av.a; else if (k > 0) return { a, b: av.a, k: suave(k), alto: viaje[2], viaje: av.tipo };
    }
    return { a };
  }
  function enGuion(sitio, destino) {
    const [ax, az] = mesa.casillas[sitio.a];
    if (sitio.b === undefined) return destino.set(ax, 0.18, az);
    const [bx, bz] = mesa.casillas[sitio.b];
    return destino.set(ax + (bx - ax) * sitio.k, 0.18 + Math.sin(sitio.k * Math.PI) * sitio.alto, az + (bz - az) * sitio.k);
  }

  /* ---------- Cámara ---------- */
  // Encaja un trozo de escena de `w` por `t` en el hueco libre a la izquierda del panel.
  function enfoca(mira, dir, w, t, dt, panel, prisa = 2.6) {
    const libre = Math.max(0.4, 1 - panel / ancho);
    const medio = Math.tan((camara.fov * Math.PI) / 360);
    const d = Math.max(t / (2 * medio), w / (2 * medio * camara.aspect * libre));
    const k = cam.lista && !calm ? 1 - Math.exp(-dt * prisa) : 1;
    v.set(...dir).normalize().multiplyScalar(d).add(mira);
    cam.pos.lerp(v, k); cam.mira.lerp(mira, k); cam.lista = true;
    camara.position.copy(cam.pos); camara.lookAt(cam.mira);
    camara.setViewOffset(ancho, alto, panel / 2, 0, ancho, alto);
    camara.updateMatrixWorld();
  }
  function encaja() {
    const w = lienzo.clientWidth, t = lienzo.clientHeight;
    if (!w || !t) return false;
    ancho = w; alto = t;
    if (medidas !== `${w}x${t}`) {
      medidas = `${w}x${t}`;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
      renderer.setSize(w, t, false);
      camara.aspect = w / t;
      cam.lista = false;
    }
    return true;
  }

  /* ---------- El tablero ---------- */
  const mira = new T.Vector3(), donde = new T.Vector3();
  let podioAlto = 0;
  function pintaTablero(st, now, dt, panel) {
    if (!mesa) { mesa = tablero(T, st.mapa); plaza.s.add(mesa.g); plaza.luz.target.position.set(0, 0, -0.5); }
    const t = now / 1000;
    const { turno } = st;
    const ms = turno ? now - turno.t0 : 0;
    mesa.chase(t, st.fase === 'fin' ? 6 : 2.4);
    // El reloj va de las once a las doce según avanza la partida.
    const parte = st.ronda ? clamp((st.ronda - 1 + (turno ? 0.5 : 0)) / st.rondas) : 0;
    mesa.casa.userData.esfera.userData.pon(st.fase === 'fin' || st.fase === 'premios' ? 12 : 11.5 + parte * 0.48);
    mesa.casa.userData.bola.position.y = st.fase === 'fin' ? 3.35 : 3.75;
    const ids = [...gente.keys()];

    if (st.fase === 'espera' || st.fase === 'fin' || st.fase === 'premios') {
      const fin = st.fin?.map((f) => f.id).filter((id) => gente.has(id)) ?? null;
      if (fin && !podio) {
        podio = new T.Group();
        [[0, 1.15, '#f6b92f'], [-1.35, 0.75, '#d7d3cf'], [1.35, 0.45, '#d08a4e']].forEach(([x, y, c], i) => {
          const m = new T.Mesh(new T.CylinderGeometry(0.6, 0.64, y, 48), [lacquer(T, '#8f1326'), metal(T, c, 0.28), metal(T, c, 0.28)]); m.position.set(x, y / 2, 0.1); m.castShadow = m.receiveShadow = true; podio.add(m);
          const map = letra(T, 128, 128, (k) => { k.fillStyle = '#fff3dc'; k.font = '100px Shrikhand, serif'; k.fillText(i + 1, 62, 70); });
          const n = new T.Mesh(new T.PlaneGeometry(0.42, 0.42), new T.MeshBasicMaterial({ map, transparent: true })); n.position.set(x, y * 0.52, 0.76); podio.add(n);
        });
        mesa.g.add(podio); podioAlto = 0;
      }
      if (podio) { podioAlto += (1 - podioAlto) * (1 - Math.exp(-dt * 3)); podio.scale.y = Math.max(0.01, podioAlto); }
      const orden = fin ?? ids;
      const n = orden.length;
      orden.forEach((id, i) => {
        const f = gente.get(id);
        let x, y = 0.06, z, s = 0.92;
        if (fin && i < 3) { x = [0, -1.35, 1.35][i]; y = [1.15, 0.75, 0.45][i] * podioAlto; z = 0.1; y += i === 0 ? Math.abs(Math.sin(t * 4)) * 0.3 : 0; } else {
          const k = fin ? i - 3 : i; const m = fin ? n - 3 : n;
          const porFila = m > 6 ? Math.ceil(m / 2) : m;
          const fila = Math.floor(k / porFila); const enFila = fila ? m - porFila : porFila;
          x = (k % porFila - (enFila - 1) / 2) * 1.3; z = fin ? 1.55 + fila * 0.8 : (m > 6 ? -0.5 : 0.3) + fila * 1.35; if (fin) s = 0.7;
          if (!fin) y += Math.max(0, Math.sin(t * 2.4 + i * 1.1) - 0.72) * 1.1;
        }
        lleva(f, x, y, z, dt, s);
        etiqueta(id, f.nombre, donde.copy(f.g.position).setY(f.g.position.y + 1.4 * s), { color: f.color });
      });
      mira.set(0, fin ? 1.55 : 1.15, -0.6);
      enfoca(mira, [Math.sin(t * 0.14) * 0.1, 0.42, 1], fin ? 8.6 : 10.5, fin ? 6 : 6.4, dt, panel);
    } else {
      if (podio) { podio.removeFromParent(); podio = null; }
      const sitios = new Map();
      for (const id of ids) { const x = st.j[id]; if (x && id !== turno?.id) sitios.set(x.pos, [...(sitios.get(x.pos) ?? []), id]); }
      const cambio = turno?.avisos.find((a) => a.otro);
      for (const [pos, lista] of sitios) lista.forEach((id, k) => {
        const f = gente.get(id);
        const [dx, dz] = hueco(k, lista.length);
        const r = pos === 0 ? 1 : 0.8;
        if (cambio?.otro === id && ms > cambio.t + 2100) { // el otro lado del cambiazo
          enGuion({ a: pos, b: cambio.otroA, k: suave(clamp((ms - cambio.t - 2100) / 900)), alto: 2.6 }, donde);
          f.g.position.copy(donde); return;
        }
        lleva(f, mesa.casillas[pos][0] + dx * r, 0.18, mesa.casillas[pos][1] + dz * r, dt);
      });
      const f = turno && gente.get(turno.id);
      if (f) {
        const sitio = guion(turno, ms);
        if (f.g.parent !== mesa.g) { mesa.g.add(f.g); f.nueva = false; }
        enGuion(sitio, donde);
        if (ms < 700) f.g.position.lerp(donde, 1 - Math.exp(-dt * 12)); else f.g.position.copy(donde);
        f.g.scale.setScalar(TALLA * 1.18);
        f.g.rotation.y = sitio.viaje === 'suerte' ? sitio.k * 12 : 0;
        const quedan = turno.pasos.filter((p) => p.t > ms).length;
        const rodando = ms < 620;
        if (!rodando && quedan) etiqueta('pasos', String(quedan), donde.copy(f.g.position).setY(f.g.position.y + 1.62), { clase: 'pasos' });
        etiqueta('turno', f.nombre, donde.copy(f.g.position).setY(f.g.position.y + 1.02), { color: f.color, clase: 'turno' });
        // El dado cae sobre la ficha y se para en su número.
        if (dados?.n !== turno.n) {
          dados?.piezas.forEach((d) => d.removeFromParent());
          const { dado: tipo, caras } = turno.tirada;
          dados = { n: turno.n, piezas: caras.map((c) => dado(T, tipo, [1, 6, 2, 5, c, 3])) };
          dados.piezas.forEach((d) => mesa.g.add(d));
        }
        dados.piezas.forEach((d, i) => {
          const k = clamp(ms / 620);
          const sale = clamp((ms - 980) / 260);
          d.visible = sale < 1;
          d.position.copy(f.g.position); d.position.x += (i - (dados.piezas.length - 1) / 2) * 0.95; d.position.y += 1.75 + (1 - suave(k)) * 1.1;
          d.scale.setScalar(0.8 * (1 - sale) * (0.6 + 0.4 * k) + 0.001);
          q.setFromEuler(e.set((1 - k) ** 2 * 15, (1 - k) ** 2 * -11 + i, 0));
          d.quaternion.copy(camara.quaternion).multiply(q.setFromEuler(e.set((1 - k) ** 2 * 15, (1 - k) ** 2 * -11, 0)));
        });
        const ultimo = turno.avisos.find((a) => a.tipo === 'campana' && ms > a.t && ms < a.t + 2400);
        mira.set(f.g.position.x * 0.86, 0.9, f.g.position.z * 0.8 - 0.4);
        enfoca(mira, [f.g.position.x * -0.02, 0.62, 1], ultimo ? 5.4 : 7.4, ultimo ? 3.7 : 4.9, dt, panel, 3.4);
      } else {
        dados?.piezas.forEach((d) => d.removeFromParent()); dados = null;
        mira.set(0, 0.75, -0.55);
        enfoca(mira, [Math.sin(t * 0.16) * 0.16, 0.72, 1], 16.6, 9.4, dt, panel);
      }
    }

    // Campanas
    const lista = (st.fase !== 'fin' && st.campanas) || [];
    while (campanas.length > lista.length) campanas.pop().removeFromParent();
    lista.forEach((c, i) => {
      const m = campanas[i] ??= mesa.g.add(campana(T)).children.at(-1);
      const av = turno?.avisos.find((a) => a.tipo === 'campana' && a.de === c && ms > a.t);
      const x = av ? ms - av.t : 0;
      m.rotation.set(0, 0, Math.sin(t * 3 + i) * 0.22);
      if (av && x < 1500) { // la recoge: gira sobre su cabeza
        en(c, 2.1); m.position.lerp(v, 1 - Math.exp(-dt * 7)); m.scale.setScalar(1.1 + 0.5 * suave(clamp(x / 500))); m.rotation.y = x / 130;
      } else {
        const [ax, az] = mesa.casillas[c]; const [bx, bz] = mesa.casillas[av ? av.a : c];
        const k = av ? suave(clamp((x - 1500) / 900)) : 1;
        m.position.set(ax + (bx - ax) * k, 1.32 + Math.sin(t * 2 + i) * 0.07 + Math.sin(k * Math.PI) * 1.6, az + (bz - az) * k);
        m.scale.setScalar(0.82);
      }
    });
    renderer.render(plaza.s, camara);
  }

  /* ---------- Los minijuegos ---------- */
  function pintaArena(st, now, dt, panel) {
    const clave = `${st.mini.id}${st.mini.t0 ?? ''}${[...gente].map(([id, f]) => id + f.emoji)}`;
    const base = `${st.mini.id}|${[...gente.keys()]}`;
    if (!juego || juego.base !== base) {
      quitaArena();
      const grupo = new T.Group(); arena.s.add(grupo);
      const ids = [...gente.keys()];
      for (const id of ids) { const { g } = gente.get(id); grupo.add(g); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); }
      juego = { base, clave, grupo, ui: ARENAS[st.mini.id]({ T, grupo, ids, gente, etiqueta, donde, luces: (p, s) => luces(T, p, s) }) };
      cam.lista = false;
    }
    if (juego.clave !== clave) { juego.clave = clave; for (const f of gente.values()) if (f.g.parent !== juego.grupo) juego.grupo.add(f.g); }
    const { vista } = juego.ui;
    juego.ui.pinta({ st, juego: st.juego, now, ms: st.mini.t0 ? now - st.mini.t0 : -9999, t: now / 1000, dt, final: st.resultado?.final ?? null });
    mira.set(...vista.mira);
    const tiembla = calm ? 0 : juego.ui.tiembla ?? 0;
    enfoca(mira, vista.dir, vista.w, vista.t, dt, panel);
    if (tiembla > 0.01) { camara.position.x += Math.sin(now * 0.09) * tiembla * 0.2; camara.position.y += Math.cos(now * 0.11) * tiembla * 0.2; camara.updateMatrixWorld(); }
    renderer.render(arena.s, camara);
  }
  function quitaArena() {
    if (!juego) return;
    juego.ui.quita?.();
    for (const f of gente.values()) { f.g.removeFromParent(); f.g.visible = true; f.g.rotation.set(0, 0, 0); f.g.userData.cabeza.visible = true; }
    juego.grupo.removeFromParent();
    juego.grupo.traverse((o) => { if (o.isMesh && !o.geometry.userData?.comun) o.geometry.dispose(); });
    juego = null; cam.lista = false;
  }

  return {
    ponGente,
    frame(st, now, dt, panel) {
      if (!encaja()) return;
      vivas = new Set();
      if (st.mini && ['explica', 'mini', 'resultado'].includes(st.fase)) pintaArena(st, now, dt, panel);
      else { quitaArena(); pintaTablero(st, now, dt, panel); }
      colocaEtiquetas();
    },
    // Punto de la pantalla donde está una ficha, para los «+3» que flotan.
    sitio(id) {
      const f = gente.get(id);
      if (!f) return null;
      f.g.getWorldPosition(v); v.y += 1; v.project(camara);
      return [((v.x + 1) / 2) * ancho, ((1 - v.y) / 2) * alto];
    },
    destruir() { quitaArena(); olvidarPiezas(); forgetSkins(); renderer.dispose(); renderer.forceContextLoss(); capa.replaceChildren(); },
  };
}
