// Piezas de La Ruta de las Uvas: dados, fichas, campana, botellas, copas y el reloj.
import { GOLD, glowTexture, lacquer, metal } from './tres.js';

export const letra = (T, w, t, pinta) => {
  const c = document.createElement('canvas'); c.width = w; c.height = t;
  const x = c.getContext('2d');
  x.textAlign = 'center'; x.textBaseline = 'middle';
  pinta(x, w, t);
  const map = new T.CanvasTexture(c);
  map.encoding = T.sRGBEncoding; map.anisotropy = 8;
  return map;
};
const EMOJI = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';

/* ---------- Dado: cubo de cantos redondos con una cara por número ---------- */
export const COLOR_DADO = {
  normal: ['#fff3dc', '#b3122a'], doble: ['#2f7fe0', '#fff3dc'], carta: ['#8a3fd6', '#ffe7a8'],
  todo: ['#1d1216', '#ff5a3c'], oro: ['#f2b32c', '#4a1206'], ladron: ['#2b9a57', '#fff3dc'],
};
let cubo = null;
function cuboRedondo(T) {
  if (cubo) return cubo;
  const g = new T.BoxGeometry(1, 1, 1, 8, 8, 8);
  const p = g.attributes.position, n = g.attributes.normal;
  const r = 0.17, d = 0.5 - r;
  const v = new T.Vector3(), i = new T.Vector3();
  for (let k = 0; k < p.count; k++) {
    v.fromBufferAttribute(p, k);
    i.copy(v).clampScalar(-d, d);
    v.sub(i).normalize();
    n.setXYZ(k, v.x, v.y, v.z);
    p.setXYZ(k, i.x + v.x * r, i.y + v.y * r, i.z + v.z * r);
  }
  return (cubo = g);
}
const caras = new Map();
function cara(T, tipo, n) {
  const key = `${tipo}${n}`;
  if (caras.has(key)) return caras.get(key);
  const [fondo, tinta] = COLOR_DADO[tipo];
  const map = letra(T, 256, 256, (x) => {
    x.fillStyle = fondo; x.fillRect(0, 0, 256, 256);
    x.fillStyle = tinta; x.font = `${String(n).length > 1 ? 138 : 176}px Shrikhand, serif`; x.fillText(n, 124, 140);
  });
  const m = new T.MeshPhysicalMaterial({ map, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08, metalness: tipo === 'oro' ? 0.35 : 0 });
  caras.set(key, m);
  return m;
}
export function dado(T, tipo, numeros) {
  const lado = (i) => cara(T, tipo, numeros[i % numeros.length]);
  const m = new T.Mesh(cuboRedondo(T), [0, 1, 2, 3, 4, 5].map(lado));
  m.castShadow = true;
  return m;
}

/* ---------- Ficha: peón lacado con cabeza de bola ---------- */
const cabezas = new Map();
function pielCabeza(T, emoji, color) {
  const key = emoji + color;
  if (cabezas.has(key)) return cabezas.get(key);
  const map = letra(T, 1024, 512, (x) => {
    x.fillStyle = color; x.fillRect(0, 0, 1024, 512);
    x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(256, 256, 158, 0, 7); x.fill();
    x.font = `212px ${EMOJI}`; x.fillStyle = '#22040b'; x.fillText(emoji, 256, 272);
  });
  const m = new T.MeshPhysicalMaterial({ map, color: '#d6d0ca', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.12 });
  cabezas.set(key, m);
  return m;
}
const torno = (T, puntos, n = 40) => new T.LatheGeometry(puntos.map(([x, y]) => new T.Vector2(x, y)), n);
export function ficha(T, emoji, color) {
  const g = new T.Group();
  const cuerpo = new T.Mesh(torno(T, [[0, 0], [0.33, 0], [0.36, 0.05], [0.33, 0.12], [0.22, 0.24], [0.15, 0.42], [0.14, 0.52], [0.19, 0.57], [0, 0.6]]), lacquer(T, color, 0.3));
  const aro = new T.Mesh(new T.TorusGeometry(0.345, 0.03, 10, 48), metal(T, GOLD)); aro.rotation.x = Math.PI / 2; aro.position.y = 0.06;
  const cuello = new T.Mesh(new T.TorusGeometry(0.155, 0.032, 10, 36), metal(T, GOLD)); cuello.rotation.x = Math.PI / 2; cuello.position.y = 0.55;
  const cabeza = new T.Mesh(new T.SphereGeometry(0.4, 44, 30), pielCabeza(T, emoji, color)); cabeza.position.y = 0.92; cabeza.rotation.x = -0.14;
  for (const m of [cuerpo, aro, cabeza]) m.castShadow = true;
  g.add(cuerpo, aro, cuello, cabeza);
  Object.assign(g.userData, { cabeza, cuerpo });
  return g;
}

/* ---------- Campana ---------- */
export function campana(T) {
  const g = new T.Group();
  const oro = metal(T, '#ffc64a', 0.16);
  oro.side = T.DoubleSide; oro.emissive.set('#c47a10'); oro.emissiveIntensity = 0.55;
  const cuerpo = new T.Mesh(torno(T, [[0, 0.5], [0.1, 0.5], [0.2, 0.44], [0.25, 0.3], [0.28, 0.12], [0.36, -0.04], [0.44, -0.12], [0.42, -0.16], [0.34, -0.1]], 48), oro); cuerpo.castShadow = true;
  const asa = new T.Mesh(new T.TorusGeometry(0.09, 0.028, 10, 28), oro); asa.position.y = 0.58;
  const badajo = new T.Mesh(new T.SphereGeometry(0.085, 20, 16), oro); badajo.position.y = -0.17;
  const lazo = lacquer(T, '#c41127');
  for (const s of [-1, 1]) { const l = new T.Mesh(new T.SphereGeometry(0.14, 20, 14), lazo); l.scale.set(1, 0.62, 0.5); l.position.set(s * 0.15, 0.5, 0.12); l.rotation.z = s * 0.4; g.add(l); }
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(T), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
  halo.scale.setScalar(2.4); halo.position.y = 0.15;
  g.add(cuerpo, asa, badajo, halo);
  return g;
}

/* ---------- Botella de cava y copa ---------- */
export function botella(T) {
  const g = new T.Group();
  const vidrio = new T.Mesh(torno(T, [[0, 0], [0.27, 0], [0.3, 0.04], [0.3, 0.85], [0.25, 1.05], [0.12, 1.32], [0.1, 1.6], [0.12, 1.62], [0.12, 1.7], [0, 1.7]], 48), lacquer(T, '#0f3d22', 0.12)); vidrio.castShadow = true;
  const papel = new T.Mesh(torno(T, [[0.285, 0.93], [0.258, 1.05], [0.13, 1.32], [0.11, 1.6]], 40), metal(T, GOLD, 0.32));
  const map = letra(T, 512, 256, (x) => { x.fillStyle = '#fff3dc'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#b3122a'; x.fillRect(0, 0, 512, 16); x.fillRect(0, 240, 512, 16); x.font = '92px Shrikhand, serif'; for (const c of [128, 384]) x.fillText('Cava', c, 134); });
  const etiqueta = new T.Mesh(new T.CylinderGeometry(0.304, 0.304, 0.46, 48, 1, true), new T.MeshStandardMaterial({ map, roughness: 0.7 })); etiqueta.position.y = 0.44; etiqueta.rotation.y = Math.PI / 2;
  const corcho = new T.Mesh(torno(T, [[0, 0], [0.085, 0], [0.085, 0.12], [0.13, 0.17], [0.12, 0.27], [0, 0.29]], 28), new T.MeshStandardMaterial({ color: '#d9ab6c', roughness: 0.85 })); corcho.position.y = 1.62; corcho.castShadow = true;
  g.add(vidrio, papel, etiqueta, corcho);
  g.userData.corcho = corcho;
  return g;
}
export function copa(T) {
  const g = new T.Group();
  const cristal = new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.04, transparent: true, opacity: 0.32, side: T.DoubleSide, clearcoat: 1, depthWrite: false });
  const vaso = new T.Mesh(torno(T, [[0, 0], [0.42, 0], [0.4, 0.04], [0.05, 0.1], [0.045, 0.85], [0.14, 1.0], [0.27, 1.35], [0.3, 2.0], [0.27, 2.5]], 48), cristal);
  const cava = new T.Mesh(torno(T, [[0, 0.98], [0.12, 1.02], [0.245, 1.36], [0.275, 2.0], [0.265, 2.2], [0, 2.2]], 44), new T.MeshPhysicalMaterial({ color: '#ffc23d', emissive: '#a85e00', emissiveIntensity: 0.45, roughness: 0.12, transparent: true, opacity: 0.9 }));
  g.add(cava, vaso);
  return g;
}
export function gorro(T, a, b) {
  const map = letra(T, 256, 256, (x) => { x.fillStyle = a; x.fillRect(0, 0, 256, 256); x.fillStyle = b; for (let i = 0; i < 4; i++) x.fillRect(0, i * 64, 256, 26); });
  const g = new T.Group();
  const cono = new T.Mesh(new T.ConeGeometry(0.4, 1, 36), new T.MeshStandardMaterial({ map, roughness: 0.5 })); cono.position.y = 0.5; cono.castShadow = true;
  const pompon = new T.Mesh(new T.SphereGeometry(0.13, 18, 14), metal(T, GOLD, 0.4)); pompon.position.y = 1.02;
  g.add(cono, pompon);
  return g;
}
export function racimo(T) {
  const g = new T.Group();
  const piel = new T.MeshPhysicalMaterial({ color: '#8fbf2e', roughness: 0.18, clearcoat: 1, emissive: '#2e4a00', emissiveIntensity: 0.35 });
  const geo = new T.SphereGeometry(0.2, 24, 18);
  [[5, 0.36, 1.05], [5, 0.33, 0.78], [4, 0.25, 0.5], [3, 0.14, 0.24], [1, 0, 0.02]].forEach(([n, r, y], k) => {
    for (let i = 0; i < n; i++) { const m = new T.Mesh(geo, piel); const a = (i / n) * 6.283 + k; m.position.set(Math.cos(a) * r, y, Math.sin(a) * r); m.castShadow = true; g.add(m); }
  });
  const rabo = new T.Mesh(new T.CylinderGeometry(0.035, 0.05, 0.5, 10), new T.MeshStandardMaterial({ color: '#7a5326', roughness: 0.9 })); rabo.position.y = 1.4; rabo.rotation.z = 0.25;
  g.add(rabo);
  return g;
}

/* ---------- El reloj de la plaza, con su bola dorada ---------- */
export function esfera(T, radio) {
  const g = new T.Group();
  const map = letra(T, 512, 512, (x) => {
    x.fillStyle = '#fff6e0'; x.beginPath(); x.arc(256, 256, 256, 0, 7); x.fill();
    x.strokeStyle = '#b3122a'; x.lineWidth = 8; x.beginPath(); x.arc(256, 256, 232, 0, 7); x.stroke();
    x.fillStyle = '#26060c'; x.font = '58px Shrikhand, serif';
    for (let i = 1; i <= 12; i++) { const a = (i / 12) * 6.283 - 1.571; x.fillText(i, 256 + Math.cos(a) * 184, 262 + Math.sin(a) * 184); }
  });
  const cara2 = new T.Mesh(new T.CircleGeometry(radio, 64), new T.MeshStandardMaterial({ map, roughness: 0.6, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.55 }));
  const aro = new T.Mesh(new T.TorusGeometry(radio, radio * 0.07, 16, 72), metal(T, GOLD)); aro.castShadow = true;
  const mano = (w, l) => { const m = new T.Mesh(new T.BoxGeometry(radio * w, radio * l, 0.03), new T.MeshStandardMaterial({ color: '#26060c' })); m.geometry.translate(0, radio * l * 0.42, 0); m.position.z = 0.04; return m; };
  const hora = mano(0.09, 0.5), minuto = mano(0.06, 0.74);
  const eje = new T.Mesh(new T.CylinderGeometry(radio * 0.07, radio * 0.07, 0.08, 24), metal(T, GOLD)); eje.rotation.x = Math.PI / 2; eje.position.z = 0.05;
  g.add(cara2, aro, hora, minuto, eje);
  // `h` es la hora en decimal: 11.98 son casi las doce.
  g.userData.pon = (h) => { hora.rotation.z = -(h / 12) * Math.PI * 2; minuto.rotation.z = -h * Math.PI * 2; };
  g.userData.pon(11.9);
  return g;
}
export function reloj(T, cartel) {
  const g = new T.Group();
  const piedra = new T.MeshStandardMaterial({ color: '#e8cfa6', roughness: 0.85 });
  const rojo = new T.MeshStandardMaterial({ color: '#a5303a', roughness: 0.85 });
  const caja = (w, t, d, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, t, d), m); b.position.set(x, y + t / 2, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  const fachada = letra(T, 1024, 384, (x) => {
    x.fillStyle = '#a5303a'; x.fillRect(0, 0, 1024, 384);
    x.fillStyle = '#e8cfa6'; x.fillRect(0, 0, 1024, 26); x.fillRect(0, 178, 1024, 18); x.fillRect(0, 352, 1024, 32);
    for (let i = 0; i < 9; i++) for (const y of [52, 220]) {
      if (i === 4 && y === 220) continue;
      const cx = 64 + i * 112;
      x.fillStyle = '#e8cfa6'; x.fillRect(cx - 32, y - 8, 64, 122);
      const luz = x.createLinearGradient(0, y, 0, y + 106); luz.addColorStop(0, '#ffe9a6'); luz.addColorStop(1, '#ffb347');
      x.fillStyle = (i * 7 + y) % 5 ? luz : '#3a1a22'; x.fillRect(cx - 22, y, 44, 106);
      x.fillStyle = '#7a4a2a'; x.fillRect(cx - 2, y, 4, 106); x.fillRect(cx - 22, y + 38, 44, 4);
    }
    x.fillStyle = '#e8cfa6'; x.fillRect(462, 206, 100, 178); x.fillStyle = '#4a2015'; x.beginPath(); x.arc(512, 262, 36, Math.PI, 0); x.lineTo(548, 384); x.lineTo(476, 384); x.fill();
  });
  const frente = new T.MeshStandardMaterial({ map: fachada, roughness: 0.8, emissive: '#ffffff', emissiveMap: fachada, emissiveIntensity: 0.32 });
  caja(3.7, 0.12, 1.5, 0, 0, 0, piedra);
  caja(3.5, 1.3, 1.3, 0, 0.12, 0, [rojo, rojo, piedra, piedra, frente, frente]);
  caja(3.66, 0.1, 1.46, 0, 1.42, 0, piedra);
  caja(1.1, 0.95, 0.95, 0, 1.52, 0, piedra);
  caja(1.24, 0.08, 1.09, 0, 2.47, 0, piedra);
  const cara1 = esfera(T, 0.4); cara1.position.set(0, 2.0, 0.49); g.add(cara1);
  const tejado = new T.Mesh(new T.ConeGeometry(0.72, 0.4, 4), new T.MeshStandardMaterial({ color: '#4b5361', roughness: 0.6, metalness: 0.3 })); tejado.rotation.y = Math.PI / 4; tejado.position.y = 2.75; tejado.castShadow = true; g.add(tejado);
  const palo = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 1.0, 10), metal(T, GOLD)); palo.position.y = 3.4; g.add(palo);
  const bola = new T.Mesh(new T.SphereGeometry(0.17, 28, 20), metal(T, '#ffcc55', 0.12)); bola.position.y = 3.75; bola.castShadow = true; g.add(bola);
  // Rótulo luminoso en el tejado
  const neon = letra(T, 1024, 190, (x) => { x.font = '132px Shrikhand, serif'; x.shadowColor = '#ff3b1f'; x.shadowBlur = 26; x.fillStyle = '#fff1c4'; for (let i = 0; i < 3; i++) x.fillText(cartel, 512, 104, 990); });
  for (const s of [-1, 1]) caja(0.04, 0.34, 0.04, s * 1.4, 1.5, 0.35, piedra);
  const luz = new T.Mesh(new T.PlaneGeometry(3.3, 0.61), new T.MeshBasicMaterial({ map: neon, transparent: true, toneMapped: false, depthWrite: false })); luz.position.set(0, 1.86, 0.62);
  g.userData = { esfera: cara1, bola, cartel: luz };
  return g;
}

/* ---------- Muestra para la sala: dado, fichas y campana ---------- */
export function muestraTablero(T) {
  const g = new T.Group();
  const d = dado(T, 'oro', [4, 6, 2, 5, 3, 1]); d.scale.setScalar(1.15); d.position.set(-0.52, 0.6, 0.28); d.rotation.set(0.12, 0.42, -0.06); g.add(d);
  const otro = dado(T, 'normal', [2, 5, 6, 1, 4, 3]); otro.scale.setScalar(0.62); otro.position.set(0.2, 0.33, 0.98); otro.rotation.y = -0.5; g.add(otro);
  const uno = ficha(T, '💃', '#ff7d9c'); uno.scale.setScalar(1.25); uno.position.set(0.68, 0, 0.2); g.add(uno);
  const dos = ficha(T, '🐂', '#4fd0e6'); dos.scale.setScalar(1.05); dos.position.set(0.16, 0, -0.72); g.add(dos);
  const c = campana(T); c.position.set(-0.35, 1.85, -0.35); c.scale.setScalar(0.95); g.add(c);
  let t = 0;
  g.userData.tick = (dt) => { t += dt; c.rotation.z = Math.sin(t * 3) * 0.24; };
  g.userData.sway = 0.45;
  return g;
}
export function olvidarPiezas() { for (const m of caras.values()) { m.map.dispose(); m.dispose(); } caras.clear(); for (const m of cabezas.values()) { m.map.dispose(); m.dispose(); } cabezas.clear(); cubo?.dispose(); cubo = null; }
