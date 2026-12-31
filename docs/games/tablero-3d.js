// El plató de La Ruta de las Uvas: el mapa, las fichas, los dados y la cámara.
// No tiene bucle propio: tablero-tele.js llama a frame() en cada fotograma.
import { baila, estelas, ficha, quieta } from '../ficha-3d.js';
import { botella, campana, copa, dado, letra, muestra, olvidarPiezas } from '../piezas.js';
import { createRenderer, forgetSkins, glowTexture, lacquer, lights, loadThree, metal, studio } from '../tres.js';
import { tren as crearTren } from './mapa-figuras.js';
import { ZONAS, viajeDe } from './tablero-datos.js';
import { escenarios } from './tablero-escenarios.js';
import { ARTE, cargarArte, precargar } from './mapa-material.js';
import { crearMundo } from './mapa-mundo.js';
import { ARENAS } from './tablero-juegos-3d.js';

const TALLA = 0.62; // de las fichas en el tablero
const FIN = ZONAS.length * 10 - 1; // la casilla de la meta
const clamp = (t) => Math.min(1, Math.max(0, t));
const suave = (t) => t * t * (3 - 2 * t);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  renderer.shadowMap.autoUpdate = false;
  await cargarArte(T, renderer);
  precargar(T, ['boombox', 'croissant', 'football', 'rubber_duck_toy', 'garden_gnome', 'ocean_buoy', 'plastic_monobloc_chair_01', 'wine_barrel_01', 'namaqualand_boulder_02', 'namaqualand_boulder_03']);
  const camara = new T.PerspectiveCamera(27, 1, 0.5, 260);
  const ambiente = studio(T, renderer);
  const nueva = (size) => { const s = new T.Scene(); s.environment = ambiente; const luz = lights(T, s, { size, map: 2048 }); luz.intensity *= 0.42; luz.shadow.camera.near = 2; return { s, luz }; };
  const arena = nueva(7);
  let mundo = null;
  let podio = null;
  const gente = new Map(); // id -> { g, pinta, color, nombre… }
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
    // Que el nombre no tape el gorro.
    const f = gente.get(clave);
    if (f) el.sitio.y += f.g.userData.alto * f.g.scale.y;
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
  let estela = null;
  function ponGente(jugadores) {
    for (const [id, f] of gente) if (!jugadores.some((p) => p.id === id)) { f.g.removeFromParent(); f.g.userData.olvida(); gente.delete(id); }
    for (const p of jugadores) {
      const antes = gente.get(p.id);
      const { grito, sonido, ...visto } = p.aspecto; // esto no cambia la pieza
      const pinta = JSON.stringify([visto, visto.simbolo === 'inicial' && p.name[0]]);
      if (antes?.pinta === pinta) { antes.nombre = p.name; antes.grito = grito; continue; }
      const g = ficha(T, p); g.traverse((o) => { for (const m of [o.material].flat()) if (m?.isMeshStandardMaterial) m.envMapIntensity = 0.7; });
      if (antes) { g.position.copy(antes.g.position); g.scale.copy(antes.g.scale); g.rotation.copy(antes.g.rotation); antes.g.removeFromParent(); antes.g.userData.olvida(); }
      gente.set(p.id, { g, pinta, grito, estela: visto.estela, color: p.color, nombre: p.name, nueva: !antes, estrena: performance.now() });
    }
  }
  function lleva(f, x, y, z, dt, escala = TALLA) {
    const { g } = f;
    if (g.parent !== mundo.g) { mundo.g.add(g); f.nueva = true; }
    if (f.nueva) { g.position.set(x, y, z); g.scale.setScalar(escala); f.nueva = false; }
    const k = 1 - Math.exp(-dt * 9);
    g.position.x += (x - g.position.x) * k; g.position.y += (y - g.position.y) * k; g.position.z += (z - g.position.z) * k;
    g.scale.setScalar(g.scale.x + (escala - g.scale.x) * k);
    g.rotation.set(0, g.rotation.y * (1 - k), 0);
  }

  // Dónde está la ficha que se mueve, según el guion que mandó el servidor.
  function guion(t, ms) {
    let a = t.desde;
    let previo = 0;
    for (const p of t.pasos) {
      const sale = Math.max(previo, p.t - 250);
      if (ms < sale) return { a };
      if (ms < p.t) return { a, b: p.a, k: (ms - sale) / (p.t - sale), alto: 0.5 };
      a = p.a; previo = p.t;
    }
    for (const av of t.avisos) {
      if (av.a === undefined) continue;
      const viaje = viajeDe(av);
      const k = (ms - av.t - viaje[0]) / viaje[1];
      if (k >= 1) a = av.a; else if (k > 0) return { a, b: av.a, k: suave(k), alto: av.aire ? 2.6 : 0.4, aire: Boolean(av.aire), viaje: av.tipo };
    }
    return { a };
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
  // Si la gráfica no llega, se dibuja con algo menos de definición y no a tirones.
  const FINURA = [1, 0.88, 0.77, 0.67, 0.6]; const fino = { mapa: 0, arena: 0 }; let donde3d = 'mapa', antes = 0, suma = 0, cuadros = 0, turno = 0; const calma = { mapa: 0, arena: 0 }, espera = { mapa: 5, arena: 5 };
  function mide(sitio) {
    const t = performance.now(), ms = t - antes; antes = t;
    if (sitio !== donde3d) { donde3d = sitio; suma = cuadros = 0; medidas = ''; return; }
    if (ms > 120) { suma = cuadros = 0; return; }
    suma += ms; cuadros++;
    if (cuadros < 50) return; const media = suma / 50; suma = cuadros = 0;
    if (media > 20.5) { if (fino[sitio] < FINURA.length - 1) { fino[sitio]++; medidas = ''; } if (calma[sitio] < 0) espera[sitio] *= 2; calma[sitio] = 0; }
    // Va sobrado un buen rato: prueba a recuperar definición. Si no aguanta, tardará más en volver a probar.
    else if (media < 17.6 && fino[sitio] && ++calma[sitio] >= espera[sitio]) { fino[sitio]--; medidas = ''; calma[sitio] = -4; }
  }
  // Las sombras se recalculan un cuadro sí y otro no.
  const sombras = () => { renderer.shadowMap.needsUpdate = turno++ % 2 === 0; };
  function encaja() {
    const w = lienzo.clientWidth, t = lienzo.clientHeight;
    if (!w || !t) return false;
    ancho = w; alto = t;
    if (medidas !== `${w}x${t}`) {
      if (medidas) cam.lista = false; medidas = `${w}x${t}`;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6) * FINURA[fino[donde3d]]);
      renderer.setSize(w, t, false);
      camara.aspect = w / t;
    }
    return true;
  }

  /* ---------- El mapa ---------- */
  const mira = new T.Vector3(), donde = new T.Vector3();
  let podioAlto = 0;
  let tren = null, vuela = null; // el tren y la campana que vuela hasta quien la gana
  const colgadas = [];
  const ALTO = 0.16; // de la ficha sobre la casilla
  function montaMapa(mapa) {
    mundo = crearMundo(T, renderer, mapa);
    mundo.g = new T.Group(); mundo.s.add(mundo.g);
    for (const p of Object.values(mundo.deco.puertas)) { const m = campana(T); m.position.set(...p.sitio); m.scale.setScalar(0.62); mundo.g.add(m); colgadas.push(m); }
    tren = crearTren(T); mundo.g.add(tren);
    vuela = campana(T); vuela.visible = false; mundo.g.add(vuela);
  }
  const casilla = (i) => mundo.sitios[i];
  // Por dónde va una ficha entre dos casillas: a saltitos por el camino o por el aire.
  function tramo(a, b, k, alto, aire) {
    if (aire) { const p = casilla(a), q2 = casilla(b); return donde.set(p[0] + (q2[0] - p[0]) * k, p[1] + (q2[1] - p[1]) * k + Math.sin(k * Math.PI) * alto + ALTO, p[2] + (q2[2] - p[2]) * k); }
    const s = a + (b - a) * k; const [x, y, z] = mundo.camino.punto(s);
    return donde.set(x, y + 0.15 + ALTO + Math.abs(Math.sin((s - a) * Math.PI)) * alto, z);
  }

  // El dado se pinta por encima de todo: que un arco no tape el número.
  const encima = new WeakMap();
  const porEncima = (d) => {
    d.material = d.material.map((m) => { if (!encima.has(m)) { const c = m.clone(); c.depthTest = false; encima.set(m, c); } return encima.get(m); });
    d.renderOrder = 60; return d;
  };

  function ponDados(turno, f, ms) {
    if (dados?.n !== turno.n) {
      dados?.piezas.forEach((d) => d.removeFromParent());
      const { dado: tipo, caras } = turno.tirada;
      dados = { n: turno.n, piezas: caras.map((c) => porEncima(dado(T, tipo, [1, 6, 2, 5, c, 3]))) };
      dados.piezas.forEach((d) => mundo.g.add(d));
    }
    // El dado cae sobre la ficha y se para en su número.
    dados.piezas.forEach((d, i) => {
      const k = clamp(ms / 620), sale = clamp((ms - Math.max(980, (turno.pasos[0]?.t ?? 1500) - 560)) / 260);
      d.visible = sale < 1;
      d.position.copy(f.g.position); d.position.x += (i - (dados.piezas.length - 1) / 2) * 0.95; d.position.y += 1.75 + f.g.userData.alto * TALLA + (1 - suave(k)) * 1.1;
      d.scale.setScalar(0.8 * (1 - sale) * (0.6 + 0.4 * k) + 0.001);
      d.quaternion.copy(camara.quaternion).multiply(q.setFromEuler(e.set((1 - k) ** 2 * 15, (1 - k) ** 2 * -11, 0)));
    });
  }

  function hazPodio(x, y, z) {
    podio = new T.Group(); podio.position.set(x, y, z);
    [[0, 1.15, '#f6b92f'], [-1.35, 0.75, '#d7d3cf'], [1.35, 0.45, '#d08a4e']].forEach(([px, h, c], i) => {
      const m = new T.Mesh(new T.CylinderGeometry(0.6, 0.64, h, 48), [lacquer(T, '#8f1326'), metal(T, c, 0.28), metal(T, c, 0.28)]); m.position.set(px, h / 2, 0); m.castShadow = m.receiveShadow = true; podio.add(m);
      const map = letra(T, 128, 128, (k) => { k.fillStyle = '#fff3dc'; k.font = '100px Shrikhand, serif'; k.fillText(i + 1, 62, 70); });
      const n = new T.Mesh(new T.PlaneGeometry(0.42, 0.42), new T.MeshBasicMaterial({ map, transparent: true })); n.position.set(px, h * 0.52, 0.66); podio.add(n);
    });
    mundo.g.add(podio); podioAlto = 0;
  }

  // En la espera, el grupo posa en el prado del pueblo con todo el viaje detrás.
  function pintaEspera(t, dt, panel, ids) {
    const n = ids.length, porFila = n > 5 ? Math.ceil(n / 2) : n;
    ids.forEach((id, i) => {
      const f = gente.get(id); const fila = Math.floor(i / porFila), hay = fila ? n - porFila : porFila;
      const x = -8.1 + (i % porFila - (hay - 1) / 2) * 1.55 + (n > 5 ? (fila ? 0.39 : -0.39) : 0), z = n > 5 ? 9.0 + fila * 1.35 : 9.7;
      lleva(f, x, mundo.camino.suelo(x, z) + 0.02, z, dt, 1);
      // Cada uno enseña su baile por turnos, y también cuando se cambia de ropa.
      const luce = performance.now() - f.estrena < 2600 || (Math.floor(t / 2.6) % (n + 1) === i);
      if (luce) { baila(f.g, t); estela.suelta(f.estela, f.g.position, dt, 0.09); if (f.grito) etiqueta(`g${id}`, f.grito, donde.copy(f.g.position).setY(f.g.position.y + 1.78 + f.g.userData.alto), { clase: 'grito' }); }
      etiqueta(id, f.nombre, donde.copy(f.g.position).setY(f.g.position.y + (n > 5 && !fila ? 1.75 : 1.4)), { color: f.color });
    });
    if (n) { mira.set(-8 + Math.sin(t * 0.12) * 0.4, 1.05, 8.6); enfoca(mira, [Math.sin(t * 0.12) * 0.16 + 0.05, 0.26, 1], porFila * 1.55 + (n > 5 ? 3.8 : 3), n > 5 ? 5.4 : 4.6, dt, panel); }
    else { mira.set(7, 1.2, 0.6); enfoca(mira, [Math.sin(t * 0.1) * 0.3, 0.62, 1], 48, 21, dt, panel); }
    return { ancho: n ? 12 : 27, noche: 0.05 };
  }

  function pintaFinal(st, t, dt, panel, ids) {
    const fin = st.fin?.map((f) => f.id).filter((id) => gente.has(id)) ?? null;
    const X = 11.3, Z = -4.9, Y = mundo.camino.suelo(X, Z) + 0.02;
    mundo.deco.despeja(true);
    if (fin && !podio) hazPodio(X, Y, Z);
    if (podio) { podioAlto += (1 - podioAlto) * (1 - Math.exp(-dt * 3)); podio.scale.y = Math.max(0.01, podioAlto); }
    const orden = fin ?? ids; const n = orden.length;
    orden.forEach((id, i) => {
      const f = gente.get(id); let x, y = Y, z, s = 0.8;
      if (fin && i < 3) { x = X + [0, -1.35, 1.35][i]; y += [1.15, 0.75, 0.45][i] * podioAlto; z = Z; s = 0.92; } else {
        const k = fin ? i - 3 : i, m = fin ? n - 3 : n; const porFila = !fin && m > 5 ? Math.ceil(m / 2) : m; const fila = Math.floor(k / porFila), hay = fila ? m - porFila : porFila;
        x = X + (k % porFila - (hay - 1) / 2) * (fin ? 0.98 : 1.25); z = fin ? -3.75 : -5.2 + fila * 1.15; if (fin) s = 0.62;
      }
      lleva(f, x, y, z, dt, s);
      if (fin && i < 3) baila(f.g, t, i);
      if (fin && i === 0) { estela.suelta(f.estela, f.g.position, dt, 0.07); if (f.grito && Math.floor(t / 4) % 2) etiqueta(`g${id}`, f.grito, donde.copy(f.g.position).setY(f.g.position.y + 1.95 + f.g.userData.alto * s), { clase: 'grito' }); }
      etiqueta(id, f.nombre, donde.copy(f.g.position).setY(f.g.position.y + 1.42 * s), { color: f.color });
    });
    mira.set(X + 0.2, Y + (fin ? 2.0 : 1.7), Z - 1);
    enfoca(mira, [Math.sin(t * 0.14) * 0.12, 0.2, 1], fin ? 9.4 : 10.5, fin ? 6.9 : 6.8, dt, panel);
    return { ancho: 9, noche: 1, fuegos: Boolean(fin) };
  }

  // La avioneta que presenta el viaje: de la meta a la salida.
  function pintaIntro(st, now, t, dt, panel) {
    const total = 15_000, k = clamp(1 - (st.hasta - now) / total);
    if (k < 0.16) { mira.set(7, 1.4, 0.4); enfoca(mira, [-0.2, 0.62, 1], 48, 21, dt, panel); return { ancho: 27, noche: 0.1 }; }
    const s = FIN + (st.desde - FIN) * suave(clamp((k - 0.18) / 0.72));
    const [x, y, z] = mundo.camino.punto(s);
    mira.set(x, y + 1.1, z - 0.9);
    enfoca(mira, [0.22, 0.46, 1], 11.5, 6.8, dt, panel, 3.2);
    return { ancho: 13, noche: clamp(s / FIN) * 0.9 };
  }

  // Todo el grupo a la vista: del último al primero.
  function grupo(st, t, dt, panel, op, pos) {
    let a = [99, 99, 99], b = [-99, -99, -99];
    for (const p of pos.map(casilla)) { a = a.map((x, i) => Math.min(x, p[i])); b = b.map((x, i) => Math.max(x, p[i])); }
    const w = Math.max(15, b[0] - a[0] + 9), h = Math.max(8.6, (b[1] - a[1]) + (b[2] - a[2]) * 0.55 + 6.5);
    mira.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.6, (a[2] + b[2]) / 2 - 0.9);
    enfoca(mira, [Math.sin(t * 0.16) * 0.14, 0.56, 1], w, h, dt, panel); op.ancho = Math.max(12, Math.min(27, w * 0.62));
  }

  function pintaMapa(st, now, dt, panel) {
    if (!mundo) { montaMapa(st.mapa); estela = estelas(T, mundo.g); }
    const t = now / 1000; const { turno } = st; const ms = turno ? now - turno.t0 : 0;
    const ids = [...gente.keys()]; const final = st.fase === 'fin' || st.fase === 'premios';
    renderer.toneMappingExposure = 0.86;
    mundo.deco.casa.userData.bola.position.y = st.fase === 'fin' ? 3.35 : 3.75;
    if (!final) { mundo.deco.despeja(false); podio?.removeFromParent(); podio = null; }
    for (const [i, m] of colgadas.entries()) m.rotation.z = Math.sin(t * 2.6 + i) * 0.2;
    // El viaje empieza al atardecer y se hace de noche según se acerca la meta.
    const lejos = st.j ? Math.max(0, ...Object.values(st.j).map((x) => x.pos)) / FIN : 0;
    mundo.deco.casa.userData.esfera.userData.pon(final ? 12 : 11 + lejos * 0.98);
    let op;
    if (!turno) { dados?.piezas.forEach((d) => d.removeFromParent()); dados = null; }
    let subidos = false; vuela.visible = false;
    mundo.deco.paradas.tio.visible = st.fase !== 'espera'; mundo.deco.paradas.castell.visible = st.fase !== 'espera' || gente.size < 6; // deja sitio al grupo mientras se viste

    if (st.fase === 'espera' || !st.j) op = pintaEspera(t, dt, panel, ids);
    else if (final) op = pintaFinal(st, t, dt, panel, ids);
    else {
      const sitios = new Map();
      for (const id of ids) { const x = st.j[id]; if (x && id !== turno?.id) sitios.set(x.pos, [...(sitios.get(x.pos) ?? []), id]); }
      const cambio = turno?.avisos.find((a) => a.otros); const [sale, tarda] = cambio ? viajeDe(cambio) : [];
      for (const [pos, lista] of sitios) lista.forEach((id, i) => {
        const f = gente.get(id); const [dx, dz] = hueco(i, lista.length); const [x, y, z] = casilla(pos); const r = pos === 0 || pos === FIN ? 1.15 : 0.8;
        if (cambio?.otros[id] !== undefined && ms > cambio.t + sale) { f.g.position.copy(tramo(pos, cambio.otros[id], suave(clamp((ms - cambio.t - sale) / tarda)), cambio.aire ? 2.4 + i * 0.7 : 0.4, Boolean(cambio.aire))); return; }
        lleva(f, x + dx * r, y + ALTO, z + dz * r, dt);
      });
      op = { ancho: 12, noche: clamp(lejos * 1.05) };
      if (st.fase === 'intro') op = pintaIntro(st, now, t, dt, panel);
      else if (turno && gente.get(turno.id)) {
        const f = gente.get(turno.id); const sitio = guion(turno, ms);
        if (f.g.parent !== mundo.g) { mundo.g.add(f.g); f.nueva = false; }
        if (sitio.b === undefined) { const [x, y, z] = casilla(sitio.a); donde.set(x, y + ALTO, z); } else tramo(sitio.a, sitio.b, sitio.k, sitio.alto, sitio.aire);
        const av = [...turno.avisos].reverse().find((x) => ms >= x.t) ?? null; const pasa = av ? ms - av.t : 0;
        if (sitio.viaje === 'tren') { // va subido al techo del tren
          const s = sitio.a + (sitio.b - sitio.a) * sitio.k; const [x, y, z] = mundo.camino.punto(s), [rx, rz] = mundo.camino.rumbo(s);
          tren.position.set(x, y + 0.16, z); tren.rotation.y = Math.atan2(-rz, rx); subidos = true; donde.set(x, y + 0.72, z);
        }
        if (av?.tipo === 'llega') baila(f.g, t);
        if (sitio.b !== undefined || av?.tipo === 'llega') estela.suelta(f.estela, f.g.position, dt);
        const gorro = f.g.userData.alto * TALLA * 1.18;
        if (ms < 700) f.g.position.lerp(donde, 1 - Math.exp(-dt * 12)); else f.g.position.copy(donde);
        f.g.scale.setScalar(TALLA * 1.18);
        f.g.rotation.y = av?.en === 'gato' && pasa > 700 && pasa < 3200 ? pasa / 45 : sitio.viaje === 'meme' ? sitio.k * 12.566 : 0;
        const quedan = turno.pasos.filter((p) => p.t > ms).length;
        if (quedan && ms > (turno.pasos[0]?.t ?? 0) - 300) etiqueta('pasos', String(quedan), v.copy(f.g.position).setY(f.g.position.y + 1.62 + gorro), { clase: 'pasos' });
        etiqueta('turno', f.nombre, v.copy(f.g.position).setY(f.g.position.y + 1.02 + gorro), { color: f.color, clase: 'turno' });
        if (f.grito && (av?.tipo === 'llega' ? pasa < 3000 : ms > 500 && ms < 2100)) etiqueta('grito', f.grito, v.copy(f.g.position).setX(f.g.position.x + 1.5).setY(f.g.position.y + 0.72), { clase: 'grito lado' });
        ponDados(turno, f, ms);

        // Encuadre: la ficha, y si hay número, también su decorado.
        const deco = av?.tipo === 'meme' && pasa < av.ms * 0.6 ? mundo.deco.paradas[av.en] : null;
        const { x, y, z } = f.g.position;
        if (av?.otros && Object.keys(av.otros).length > 1 && pasa > sale - 400) grupo(st, t, dt, panel, op, Object.entries(av.otros).flatMap(([o, p]) => [st.j[o]?.pos ?? p, p]).concat(turno.desde, av.a)); // se mueve mucha gente: plano general
        else if (deco) { deco.getWorldPosition(v); mira.set((x + v.x) / 2, Math.min(y, v.y) + 1.15, (Math.min(z, v.z) + z) / 2 - 0.2); enfoca(mira, [(v.x - x) * 0.05, 0.34, 1], 7.4, 4.7 + Math.abs(v.z - z) * 0.25, dt, panel, 3.4); }
        else if (av?.tipo === 'zona' && pasa < av.ms) { const [zx, zy, zz] = mundo.camino.punto(Math.min(FIN, sitio.a + 4)); mira.set(zx, zy + 1.3, zz - 0.8); enfoca(mira, [0, 0.42, 1], 14.5, 8.2, dt, panel, 2.8); }
        else if (av?.tipo === 'llega') { mira.set(x, y + 1.9, z - 1.4); enfoca(mira, [0.1, 0.24, 1], 9.6, 7, dt, panel, 2.6); op.fuegos = true; op.noche = 1; }
        else { mira.set(x + 0.3, y + 0.75, z - 0.35); enfoca(mira, [Math.sin(t * 0.3) * 0.06, 0.52, 1], 8.6, 5.3, dt, panel, 3.6); }

        // La campana que se gana vuela desde la puerta (o desde el cielo) hasta la cabeza.
        if (av && (av.tipo === 'campana' || av.tipo === 'llega' || av.gratis) && pasa < 2100) {
          const p = av.de !== undefined ? mundo.deco.puertas[av.de].sitio : [x, y + 4, z]; const k = suave(clamp(pasa / 700)); const fuera = clamp((pasa - 1700) / 400);
          vuela.visible = true; vuela.position.set(p[0] + (x - p[0]) * k, p[1] + (y + 1.75 - p[1]) * k, p[2] + (z - p[2]) * k); vuela.rotation.set(0, pasa / 150, 0); vuela.scale.setScalar((0.62 + 0.7 * k) * (1 - fuera) + 0.001);
        }
        op.salta = av?.tipo === 'meme' && pasa < 3000 ? av.en : null;
        op.apagon = av?.en === 'apagon' && pasa > 500 && pasa < 3000;
      } else if (st.fase === 'reto' && gente.get(st.reto.id) && st.j[st.reto.id]) {
        // El reto: primer plano de quien lo hace, con sitio arriba para el cartel.
        const f = gente.get(st.reto.id); const { x, y, z } = f.g.position;
        if (['hace', 'bien'].includes(st.reto.estado)) { baila(f.g, t); estela.suelta(f.estela, f.g.position, dt, 0.09); }
        etiqueta('turno', f.nombre, v.copy(f.g.position).setY(y + 0.92 + f.g.userData.alto * TALLA), { color: f.color, clase: 'turno' });
        mira.set(x, y + 1.75, z - 0.35); enfoca(mira, [Math.sin(t * 0.3) * 0.12, 0.3, 1], 7.6, 4.9, dt, panel, 3);
      } else if (st.fase === 'dados' && gente.get(st.toca) && st.j[st.toca] && now - st.inicio > 2200) {
        // Va a tirar: la cámara se le acerca y se ve lo que tiene por delante.
        const f = gente.get(st.toca); const { x, y, z } = f.g.position;
        if (st.j[st.toca].tirada) baila(f.g, t);
        etiqueta('turno', f.nombre, v.copy(f.g.position).setY(y + 0.92 + f.g.userData.alto * TALLA), { color: f.color, clase: 'turno' });
        const [ax, , az] = mundo.camino.punto(Math.min(FIN, st.j[st.toca].pos + 3));
        mira.set(x + (ax - x) * 0.6, y + 0.75, z + (az - z) * 0.6 - 0.35); enfoca(mira, [Math.sin(t * 0.3) * 0.06, 0.54, 1], 10.5, 6.2, dt, panel, 3);
      } else {
        grupo(st, t, dt, panel, op, ids.map((id) => st.j[id]?.pos).filter((p) => p !== undefined));
      }
    }
    if (!subidos) { const [x, , z] = [22.0, 0, 3.0]; tren.position.set(x, mundo.camino.suelo(x, z) + 0.02, z); tren.rotation.y = 0.04; }
    estela.mueve(dt);
    mundo.tick(t, dt, { centro: cam.mira.toArray(), ...op });
    mide('mapa'); sombras(); renderer.render(mundo.s, camara);
  }

  /* ---------- Los minijuegos ---------- */
  // Pone la luz del escenario: cielo de verdad fuera, focos dentro.
  function ambienta(esc, grupo) {
    if (!esc) return;
    // Siempre el mismo número de luces: así la gráfica no tiene que preparar otra vez los materiales.
    let n = 0; grupo.traverse((o) => { n += o.isPointLight ? 1 : 0; }); for (; n < 3; n++) grupo.add(new T.PointLight('#ffffff', 0, 1));
    arena.s.environment = esc.interior ? ambiente : ARTE.env; arena.s.fog = new T.Fog(...esc.niebla); arena.luz.color.set(esc.luz[0]); arena.luz.intensity = esc.luz[1];
    for (const m of ARTE.mats) m.envMapIntensity = esc.aire;
    // Fichas, metales y cristales: al aire libre hay mucha más luz alrededor que en el plató.
    const propios = new Set(ARTE.mats); arena.s.traverse((o) => { for (const m of [o.material].flat()) if (m?.isMeshStandardMaterial && !propios.has(m)) m.envMapIntensity = esc.interior ? 0.8 : esc.aire * 1.25; });
    mundo?.refresca();
  }
  function pintaArena(st, now, dt, panel) {
    const clave = `${st.mini.id}${st.mini.t0 ?? ''}${[...gente].map(([id, f]) => id + f.pinta)}`;
    const base = `${st.mini.id}|${[...gente.keys()]}`;
    if (!juego || juego.base !== base) {
      quitaArena();
      const grupo = new T.Group(); arena.s.add(grupo);
      const ids = [...gente.keys()];
      for (const id of ids) { const { g } = gente.get(id); grupo.add(g); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); }
      juego = { base, clave, grupo, ui: ARENAS[st.mini.id]({ T, grupo, ids, gente, etiqueta, donde, luces: (p, s) => luces(T, p, s) }) };
      ambienta(juego.ui.esc, grupo);
      cam.lista = false;
    }
    if (juego.clave !== clave) { juego.clave = clave; for (const f of gente.values()) if (f.g.parent !== juego.grupo) juego.grupo.add(f.g); }
    const { vista } = juego.ui;
    juego.ui.pinta({ st, juego: st.juego, now, ms: st.mini.t0 ? now - st.mini.t0 : -9999, t: now / 1000, dt, final: st.resultado?.final ?? null });
    renderer.toneMappingExposure = 0.95; juego.ui.esc?.tick(now / 1000, dt);
    mira.set(...vista.mira);
    const tiembla = calm ? 0 : juego.ui.tiembla ?? 0;
    enfoca(mira, vista.dir, vista.w, vista.t, dt, panel);
    if (tiembla > 0.01) { camara.position.x += Math.sin(now * 0.09) * tiembla * 0.2; camara.position.y += Math.cos(now * 0.11) * tiembla * 0.2; camara.updateMatrixWorld(); }
    mide('arena'); sombras(); renderer.render(arena.s, camara);
  }
  function quitaArena() {
    if (!juego) return;
    juego.ui.quita?.();
    for (const f of gente.values()) { f.g.removeFromParent(); f.g.visible = true; f.g.rotation.set(0, 0, 0); f.g.userData.cabeza.visible = true; }
    juego.grupo.removeFromParent();
    juego.grupo.traverse((o) => { if (o.isMesh && !o.geometry.userData?.comun) o.geometry.dispose(); });
    for (const f of gente.values()) f.g.traverse((o) => { for (const m of [o.material].flat()) if (m?.isMeshStandardMaterial) m.envMapIntensity = 0.7; });
    juego = null; cam.lista = false;
  }

  return {
    ponGente,
    frame(st, now, dt, panel) {
      if (!encaja()) return;
      vivas = new Set();
      for (const f of gente.values()) quieta(f.g);
      // En la animación de entrada, el escenario se monta detrás, cuando ya lo tapa todo.
      if (st.mini && (['explica', 'mini', 'resultado'].includes(st.fase) || (st.fase === 'momento' && now > st.hasta - 4900))) pintaArena(st, now, dt, panel);
      else { quitaArena(); pintaMapa(st, now, dt, panel); }
      colocaEtiquetas();
    },
    // Punto de la pantalla donde está una ficha, para los «+3» que flotan.
    sitio(id) {
      const f = gente.get(id);
      if (!f) return null;
      f.g.getWorldPosition(v); v.y += 1.1 + f.g.userData.alto * f.g.scale.y; v.project(camara);
      return [((v.x + 1) / 2) * ancho, ((1 - v.y) / 2) * alto];
    },
    // Con el telón de carga puesto, pinta dos escenarios una vez: luego los minijuegos entran sin parón.
    calienta() {
      if (juego) return;
      camara.clearViewOffset(); camara.position.set(0, 3, 22); camara.lookAt(0, 2, 0); camara.updateMatrixWorld();
      for (const id of ['contar', 'rifa']) {
        const grupo = new T.Group(); arena.s.add(grupo); const f = ficha(T, muestra('#fff3dc', '🍇', { gorro: 'corona' })); grupo.add(f, copa(T), botella(T)); const esc = escenarios[id]({ T, grupo, n: 2, w: 6 }); ambienta(esc, grupo);
        renderer.shadowMap.needsUpdate = true; renderer.render(arena.s, camara); grupo.removeFromParent(); f.userData.olvida(); grupo.traverse((o) => { if (o.isMesh && !o.geometry.userData?.comun) o.geometry.dispose(); });
      }
      cam.lista = false;
    },
    destruir() { quitaArena(); estela?.olvida(); mundo?.olvidar(); for (const f of gente.values()) f.g.userData.olvida(); olvidarPiezas(); forgetSkins(); renderer.dispose(); renderer.forceContextLoss(); capa.replaceChildren(); },
  };
}
