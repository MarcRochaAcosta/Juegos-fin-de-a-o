// Taller 3D: motor, luz de plató y los objetos de cada juego.
import { muestraTablero } from './piezas.js';

let ready = null;
export function loadThree() {
  ready ??= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = new URL('./vendor/three.min.js', import.meta.url);
    s.onload = () => ok(window.THREE);
    s.onerror = () => no(new Error('No se ha podido cargar el motor 3D'));
    document.head.append(s);
  }).then(async (T) => {
    T.ColorManagement.legacyMode = false; // colores tal como se escriben en CSS
    await document.fonts?.load('80px Shrikhand').catch(() => {});
    return T;
  });
  return ready;
}

export const BALL_COLORS = ['#ff6b5e', '#ffc63d', '#a9d93f', '#56c4ee', '#ff93bd', '#ff9d3c'];
export const colorOf = (text) => BALL_COLORS[[...text].reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 7) % BALL_COLORS.length];

export function createRenderer(T, canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.autoClear = false;
  return renderer;
}

// Reflejos de plató: una sala oscura con paneles de luz.
export function studio(T, renderer) {
  const room = new T.Scene();
  room.background = new T.Color('#1a0408');
  const panel = (color, power, w, h, x, y, z) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  panel('#fff1d6', 7, 4, 1.8, 0, 7, 3);
  panel('#ffd9a0', 5, 1.6, 6, -7, 2, 3);
  panel('#ffe9cf', 4, 1.2, 6, 7, 2.5, 2);
  panel('#ff3040', 2.4, 9, 3, 0, 1, -8);
  panel('#ffb060', 1.6, 12, 2, 0, -5, 5);
  const pmrem = new T.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, 0.03).texture;
  pmrem.dispose();
  return env;
}

export function lights(T, scene, { size = 4, map = 1024 } = {}) {
  const key = new T.SpotLight('#ffeccb', 2.6, 0, 0.6, 0.7);
  key.position.set(-size * 0.7, size * 2, size * 1.5);
  key.castShadow = true;
  key.shadow.mapSize.set(map, map);
  key.shadow.bias = -0.0006;
  key.shadow.radius = 5;
  scene.add(key, key.target, new T.AmbientLight('#ff9b8a', 0.25));
  const rim = new T.PointLight('#ff4a3a', 2, size * 6);
  rim.position.set(size, size * 0.6, -size);
  scene.add(rim);
  return key;
}

export const metal = (T, color, rough = 0.2) => new T.MeshStandardMaterial({ color, metalness: 1, roughness: rough });
export const lacquer = (T, color, rough = 0.28) => new T.MeshPhysicalMaterial({ color, metalness: 0, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.08 });
export const GOLD = '#f0b23e';

let glow = null;
export function glowTexture(T) {
  if (glow) return glow;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,214,130,.9)'); g.addColorStop(0.3, 'rgba(255,170,70,.32)'); g.addColorStop(1, 'rgba(255,140,40,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (glow = new T.CanvasTexture(c));
}

// Corona de bombillas; chase(t) las enciende por turnos.
export function bulbRing(T, radius, count, y, size = 0.05) {
  const group = new T.Group();
  const geo = new T.SphereGeometry(size, 12, 10);
  const sets = [0, 1, 2].map(() => ({
    bulb: new T.MeshBasicMaterial({ color: '#ffe2a0' }),
    halo: new T.SpriteMaterial({ map: glowTexture(T), blending: T.AdditiveBlending, depthWrite: false, transparent: true }),
  }));
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const set = sets[i % 3];
    const bulb = new T.Mesh(geo, set.bulb);
    const halo = new T.Sprite(set.halo);
    halo.scale.setScalar(size * 7);
    bulb.position.set(Math.sin(a) * radius, y, Math.cos(a) * radius);
    halo.position.copy(bulb.position);
    group.add(bulb, halo);
  }
  group.userData.chase = (t, speed = 2.4) => sets.forEach((s, i) => {
    const on = 0.42 + 0.58 * Math.max(0, Math.sin(t * speed - (i * Math.PI * 2) / 3)) ** 0.6;
    s.bulb.color.setRGB(1.5 * on, 1.1 * on, 0.55 * on);
    s.halo.opacity = on * 0.85;
  });
  group.userData.chase(0);
  return group;
}

export function plinth(T, radius = 1.5) {
  const g = new T.Group();
  const add = (geo, mat, y) => { const m = new T.Mesh(geo, mat); m.position.y = y; m.receiveShadow = true; g.add(m); return m; };
  add(new T.CylinderGeometry(radius, radius * 1.04, 0.3, 72), lacquer(T, '#7a0c1a'), 0.15);
  add(new T.CylinderGeometry(radius * 0.965, radius * 0.965, 0.02, 72), lacquer(T, '#32060d', 0.2), 0.305);
  for (const y of [0.02, 0.3]) { const r = add(new T.TorusGeometry(radius * (y < 0.1 ? 1.045 : 1), 0.026, 12, 90), metal(T, GOLD), y); r.rotation.x = Math.PI / 2; }
  const ring = bulbRing(T, radius * 1.03, 24, 0.16, 0.045);
  g.add(ring);
  g.userData.chase = ring.userData.chase;
  return g;
}

/* ---------- Bola con su dibujo ---------- */
const skins = new Map();
export function ballSkin(T, emoji, color, big = false) {
  const key = `${emoji}${color}${big}`;
  if (skins.has(key)) return skins.get(key);
  const k = big ? 2 : 1;
  const c = document.createElement('canvas'); c.width = 512 * k; c.height = 256 * k;
  const x = c.getContext('2d'); x.scale(k, k);
  x.fillStyle = color; x.fillRect(0, 0, 512, 256);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const u of [128, 384]) {
    x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(u, 128, 60, 0, 7); x.fill();
    x.strokeStyle = 'rgba(40,6,12,.25)'; x.lineWidth = 2.5; x.beginPath(); x.arc(u, 128, 54, 0, 7); x.stroke();
    x.font = '70px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
    x.fillStyle = '#22040b'; x.fillText(emoji, u, 133);
  }
  const map = new T.CanvasTexture(c);
  map.encoding = T.sRGBEncoding; map.anisotropy = 8;
  const mat = new T.MeshPhysicalMaterial({ map, color: '#c9c2bb', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 });
  skins.set(key, mat);
  return mat;
}
export function forgetSkins() { for (const m of skins.values()) { m.map.dispose(); m.dispose(); } skins.clear(); glow = null; }

/* ---------- Bombo ---------- */
export const DRUM = 1.5; // radio
export const BALL = 0.235;
export function drum(T) {
  const g = new T.Group();
  const cage = new T.Group();
  const gold = metal(T, GOLD, 0.18);
  const bar = new T.TorusGeometry(DRUM, 0.026, 10, 96);
  for (let i = 0; i < 9; i++) { const m = new T.Mesh(bar, gold); m.rotation.x = (i * Math.PI) / 9; m.castShadow = true; cage.add(m); }
  for (const k of [-0.62, 0, 0.62]) {
    const m = new T.Mesh(new T.TorusGeometry(DRUM * Math.sqrt(1 - k * k) * 1.004, k ? 0.03 : 0.05, 12, 110), gold);
    m.position.x = DRUM * k; m.rotation.y = Math.PI / 2; m.castShadow = true; cage.add(m);
  }
  for (const s of [-1, 1]) {
    const hub = new T.Mesh(new T.CylinderGeometry(0.2, 0.3, 0.16, 36), gold); hub.rotation.z = (s * -Math.PI) / 2; hub.position.x = s * (DRUM + 0.02); cage.add(hub);
  }
  const crank = new T.Group();
  const arm = new T.Mesh(new T.BoxGeometry(0.07, 0.72, 0.12), gold); arm.position.y = 0.3;
  const knob = new T.Mesh(new T.CapsuleGeometry(0.1, 0.26, 8, 20), lacquer(T, '#c41127')); knob.rotation.z = Math.PI / 2; knob.position.set(0.22, 0.62, 0);
  crank.add(arm, knob); crank.position.x = DRUM + 0.52; cage.add(crank);
  const axle = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, DRUM * 2 + 1.1, 20), gold); axle.rotation.z = Math.PI / 2; cage.add(axle);
  g.add(cage);

  const red = lacquer(T, '#b20f24');
  const stand = new T.Group();
  for (const s of [-1, 1]) {
    const shape = new T.Shape();
    shape.moveTo(-0.85, -2.05); shape.lineTo(-0.5, -2.05); shape.quadraticCurveTo(-0.24, -0.9, 0, -0.55); shape.quadraticCurveTo(0.24, -0.9, 0.5, -2.05); shape.lineTo(0.85, -2.05);
    shape.quadraticCurveTo(0.42, -0.6, 0.24, 0.02); shape.absarc(0, 0.02, 0.24, 0, Math.PI, false); shape.quadraticCurveTo(-0.42, -0.6, -0.85, -2.05);
    const leg = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: 0.13, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 24 }), red);
    leg.rotation.y = Math.PI / 2; leg.position.x = s * (DRUM + 0.27) - 0.065; leg.castShadow = true; stand.add(leg);
    const cap = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.26, 28), gold); cap.rotation.z = Math.PI / 2; cap.position.x = s * (DRUM + 0.27); stand.add(cap);
  }
  g.add(stand);
  // Bandeja donde cae la bola
  const tray = new T.Mesh(new T.LatheGeometry([[0, -0.1], [0.3, -0.09], [0.46, 0.02], [0.52, 0.1], [0.56, 0.1], [0.5, -0.04], [0.3, -0.16], [0, -0.17]].map(([x, y]) => new T.Vector2(x, y)), 48), metal(T, GOLD, 0.25));
  tray.position.set(0, -DRUM - 0.38, 0.12); tray.castShadow = tray.receiveShadow = true; g.add(tray);
  g.userData.cage = cage;
  return g;
}

// Las bolas dentro del bombo: gravedad, choques y arrastre de la jaula.
export function drumPhysics(T, group, { onHit = () => {} } = {}) {
  const geo = new T.SphereGeometry(BALL, 36, 24);
  let balls = [];
  let speed = 0;
  let goal = 0;
  const wall = DRUM - BALL - 0.03;
  const axis = new T.Vector3();
  const turn = new T.Quaternion();
  let spare = 0;

  function set(emojis) {
    const old = [...balls];
    balls = emojis.map((emoji) => {
      const i = old.findIndex((b) => b.emoji === emoji);
      if (i >= 0) return old.splice(i, 1)[0];
      const mesh = new T.Mesh(geo, ballSkin(T, emoji, colorOf(emoji)));
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.quaternion.random();
      group.add(mesh);
      return { emoji, mesh, p: new T.Vector3((Math.random() - 0.5) * 1.6, (Math.random() - 0.7) * 1.2, (Math.random() - 0.5) * 1.4), v: new T.Vector3() };
    });
    for (const b of old) group.remove(b.mesh);
  }

  function step(dt) {
    speed += (goal - speed) * dt * (goal ? 2.6 : 1.7);
    for (const b of balls) {
      const { p, v } = b;
      v.y -= 9.5 * dt;
      p.addScaledVector(v, dt);
      const d = p.length();
      if (d > wall) {
        const nx = p.x / d, ny = p.y / d, nz = p.z / d;
        p.multiplyScalar(wall / d);
        const hit = v.x * nx + v.y * ny + v.z * nz;
        if (hit > 0) { v.x -= 1.45 * hit * nx; v.y -= 1.45 * hit * ny; v.z -= 1.45 * hit * nz; if (hit > 1.5) onHit(hit); }
        // La jaula gira sobre el eje X y arrastra lo que toca.
        const grip = Math.min(1, dt * 5);
        v.y += (-speed * p.z - v.y) * grip * (speed > 0.2 ? 0.8 : 0.25);
        v.z += (speed * p.y - v.z) * grip * (speed > 0.2 ? 0.8 : 0.25);
        v.x *= 1 - grip * 0.3;
        if (speed > 1 && p.y > -0.4 && Math.random() < 0.035) {
          const k = 1 + Math.random() * 2.4; v.x -= nx * k + (Math.random() - 0.5) * 1.5; v.y -= ny * k; v.z -= nz * k;
        }
      }
    }
    const min = BALL * 2;
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i], b = balls[j];
        const x = b.p.x - a.p.x, y = b.p.y - a.p.y, z = b.p.z - a.p.z;
        const q = x * x + y * y + z * z;
        if (q >= min * min || q < 1e-8) continue;
        const d = Math.sqrt(q), nx = x / d, ny = y / d, nz = z / d, push = (min - d) / 2;
        a.p.x -= nx * push; a.p.y -= ny * push; a.p.z -= nz * push; b.p.x += nx * push; b.p.y += ny * push; b.p.z += nz * push;
        const rel = (a.v.x - b.v.x) * nx + (a.v.y - b.v.y) * ny + (a.v.z - b.v.z) * nz;
        if (rel > 0) { const k = rel * 0.82; a.v.x -= k * nx; a.v.y -= k * ny; a.v.z -= k * nz; b.v.x += k * nx; b.v.y += k * ny; b.v.z += k * nz; }
      }
    }
  }

  return {
    set,
    spin(v) { goal = v; },
    get speed() { return speed; },
    update(dt) {
      spare = Math.min(spare + dt, 0.05);
      while (spare > 1 / 120) { step(1 / 120); spare -= 1 / 120; }
      for (const b of balls) {
        const s = b.v.length();
        b.mesh.position.copy(b.p);
        if (s > 0.12) { axis.set(b.v.z, 0.0001, -b.v.x).normalize(); b.mesh.quaternion.premultiply(turn.setFromAxisAngle(axis, (s * dt) / BALL * 0.6)); }
      }
    },
  };
}

/* ---------- Los otros premios ---------- */
function roundedBox(T, w, h, d, r) {
  const s = new T.Shape(); const x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
  const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 5, curveSegments: 16 });
  g.translate(0, 0, -d / 2);
  return g;
}

function headband(T) {
  const g = new T.Group();
  const band = new T.Mesh(new T.CylinderGeometry(0.98, 0.98, 0.34, 72, 1, true), new T.MeshStandardMaterial({ color: '#c6e85a', roughness: 0.75, side: T.DoubleSide }));
  band.scale.z = 1.14; band.castShadow = band.receiveShadow = true; band.position.set(0, -0.16, -0.55); g.add(band);
  for (const y of [-0.34, 0.02]) { const e = new T.Mesh(new T.TorusGeometry(0.985, 0.022, 10, 90), new T.MeshStandardMaterial({ color: '#7f9c22', roughness: 0.8 })); e.rotation.x = Math.PI / 2; e.scale.y = 1.14; e.position.set(0, y, -0.55); g.add(e); }
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#ffc63d'; x.fillRect(0, 0, 1024, 512);
  x.strokeStyle = '#8c0f1f'; x.lineWidth = 9; x.strokeRect(34, 34, 956, 444);
  x.fillStyle = '#8c0f1f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '178px Shrikhand, serif'; x.fillText('¿Quién soy?', 512, 262, 860);
  const map = new T.CanvasTexture(c); map.encoding = T.sRGBEncoding; map.anisotropy = 8;
  const phone = new T.Group();
  const body = new T.Mesh(roundedBox(T, 2.3, 1.22, 0.1, 0.17), metal(T, '#2a2226', 0.32)); body.castShadow = true;
  const screen = new T.Mesh(new T.PlaneGeometry(2.14, 1.07), new T.MeshBasicMaterial({ map, toneMapped: false })); screen.position.z = 0.092;
  phone.add(body, screen); phone.position.set(0, 0.06, 1.24 - 0.55); phone.rotation.x = -0.1; g.add(phone);
  g.position.y = 1.05; g.rotation.x = 0.1;
  return g;
}

export function buzzer(T, { down = false, off = false } = {}) {
  const g = new T.Group();
  const add = (geo, mat, y) => { const m = new T.Mesh(geo, mat); m.position.y = y; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  add(new T.CylinderGeometry(1.16, 1.3, 0.42, 72), lacquer(T, '#1d1013', 0.25), 0.21);
  const lip = add(new T.TorusGeometry(1.06, 0.1, 20, 90), metal(T, GOLD, 0.16), 0.43); lip.rotation.x = Math.PI / 2;
  const dome = new T.Mesh(new T.SphereGeometry(1, 72, 40, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshPhysicalMaterial({
    color: off ? '#3d0d13' : '#c00012', emissive: off ? '#000000' : down ? '#ff1a08' : '#8a0008', emissiveIntensity: down ? 0.6 : 0.12, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04 }));
  dome.scale.y = 0.66; dome.position.y = down ? 0.2 : 0.42; dome.castShadow = true; g.add(dome);
  return g;
}

function star(T) {
  const s = new T.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.45 : 1; const a = (i * Math.PI) / 5 + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 4 }), metal(T, '#ffc85a', 0.42));
  m.position.y = 1.2; m.castShadow = true;
  return m;
}

// El objeto que representa a cada juego en la sala.
export function prop(T, id) {
  if (id === 'bingo') {
    const g = drum(T);
    const balls = drumPhysics(T, g);
    balls.set(['🩴', '🥘', '🐂', '👻', '🏺', '💃', '🍐', '🥁', '🧔', '🍇', '🦔', '🧅', '🌭', '🎉', '🐓', '👵', '🥟', '🔮']);
    balls.spin(1.1);
    for (let i = 0; i < 240; i++) balls.update(1 / 60);
    g.scale.setScalar(0.72); g.position.y = 1.49;
    g.userData.tick = (dt) => { balls.update(dt); g.userData.cage.rotation.x += balls.speed * dt; };
    g.userData.sway = 0.5;
    return g;
  }
  if (id === 'headbanz') { const g = headband(T); g.userData.sway = 0.55; return g; }
  if (id === 'pulsador') return buzzer(T);
  if (id === 'tablero') return muestraTablero(T);
  return star(T);
}

// Suelo de espejo: se pinta la escena del revés y, encima, el suelo translúcido.
export function mirror(T, renderer, scene, root, camera, floor) {
  floor.visible = false;
  renderer.shadowMap.autoUpdate = false;
  root.scale.y = -1; root.updateMatrixWorld(true);
  renderer.render(scene, camera);
  root.scale.y = 1; root.updateMatrixWorld(true);
  renderer.clearDepth();
  floor.visible = true;
  renderer.shadowMap.autoUpdate = true;
  renderer.render(scene, camera);
}
// Difumina los bordes del hueco para que el objeto se funda con el fondo.
export function fade(T, renderer) {
  const s = new T.Scene();
  const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'varying vec2 u; void main() { gl_FragColor = vec4(0., 0., 0., smoothstep(0., .2, u.y) * smoothstep(0., .14, u.x) * smoothstep(1., .86, u.x)); }',
    transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.SrcAlphaFactor,
  }));
  m.frustumCulled = false; s.add(m);
  const cam = new T.Camera();
  return () => renderer.render(s, cam);
}
export function floorDisc(T, radius, color = '#4a0a16', solid = 0.84) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 20, 128, 128, 128);
  g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#e6e6e6'); g.addColorStop(0.75, '#777'); g.addColorStop(1, '#000');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const m = new T.Mesh(new T.CircleGeometry(radius, 72), new T.MeshLambertMaterial({ color, transparent: true, opacity: solid, alphaMap: new T.CanvasTexture(c), depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  return m;
}
