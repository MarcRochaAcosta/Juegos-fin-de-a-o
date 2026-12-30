// El decorado en 3D de cada minijuego. Cada arena recibe el grupo donde montar sus
// cosas y las fichas de la gente, y devuelve { vista, pinta(datos), tiembla }.
// `pinta` se llama en cada fotograma; con `juego` a null solo se está explicando.
import { botella, copa, esfera, letra } from '../piezas.js';
import { escaneado } from './mapa-material.js';
import { gajo, pieza } from './mapa-molde.js';
import { gatoGira, pina } from './mapa-figuras.js';
import { abuelaGrande, cantante, escenarios, racimo } from './tablero-escenarios.js';
import { GOLD, drum, drumPhysics, glowTexture, lacquer, metal } from '../tres.js';

const clamp = (t) => Math.min(1, Math.max(0, t));
const EMOJI = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';

// Tarima redonda con la textura del sitio, canto dorado y su cenefa de bombillas.
function tarima({ T, grupo, luces }, rx, rz, z = 0, capa = 'madera', color = '#8a5a34') {
  const rollo = gajo(T, 'tarima', () => new T.CylinderGeometry(1, 1, 1, 96).translate(0, 0.5, 0));
  grupo.add(pieza(T, (b) => { b.con(capa, () => b.pon(rollo, color, [0, -0.6, z], [rx, 0.6, rz])); b.con('terciopelo', () => b.pon(rollo, '#7a0c1a', [0, -0.6, z], [rx * 1.004, 0.5, rz * 1.004])); }));
  const oro = new T.Mesh(new T.CylinderGeometry(1, 1, 0.06, 96, 1, true), metal(T, GOLD, 0.28)); oro.position.set(0, -0.07, z); oro.scale.set(rx * 1.008, 1, rz * 1.008); grupo.add(oro);
  const n = 48;
  const b = luces(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.sin(a) * rx * 1.015, -0.28, z + Math.cos(a) * rz * 1.02]; }), 0.07);
  grupo.add(b);
  return b.userData.chase;
}
// Reparte a la gente en una fila (o dos, si son muchos).
function filas(n, paso = 1.35, porFila = 10) {
  const f = Math.ceil(n / porFila);
  return Array.from({ length: n }, (_, i) => {
    const fila = Math.floor(i / porFila);
    const en = fila === f - 1 ? n - fila * porFila : porFila;
    return [((i % porFila) - (en - 1) / 2) * paso, fila];
  });
}
// Lo que va contando la abuela, encima de su cabeza.
const etiquetaAbuela = ({ etiqueta, donde }) => (mira, juego, t) => { const cuenta = ['Un…', 'dos…', 'tres…', 'pica paret…']; etiqueta('yaya', mira === 'si' ? '¡T’he vist!' : mira === 'avisa' ? '¡…paret!' : juego ? cuenta[Math.floor(t * 1.6) % 4] : 'Un, dos, tres, pica paret', donde.set(5.4, 3.5, 0), { clase: mira === 'si' ? 'yaya mal' : 'yaya' }); };
// Trocitos que saltan: espuma, chispas, confeti.
function trozos({ T, grupo }, n, color, talla, extra = {}) {
  const malla = new T.InstancedMesh(new T.SphereGeometry(talla, 8, 6), new T.MeshStandardMaterial({ color, roughness: 0.4, ...extra }), n);
  malla.frustumCulled = false;
  const vivos = Array.from({ length: n }, () => ({ p: new T.Vector3(), v: new T.Vector3(), vida: 0 }));
  const m = new T.Matrix4();
  let k = 0;
  grupo.add(malla);
  return {
    suelta(x, y, z, cuantos, fuerza, arriba = 1) {
      for (let i = 0; i < cuantos; i++) {
        const o = vivos[k++ % n]; const a = Math.random() * 6.283; const r = Math.random() * fuerza;
        o.p.set(x, y, z); o.v.set(Math.cos(a) * r * 0.5, fuerza * arriba * (0.4 + Math.random() * 0.8), Math.sin(a) * r * 0.5); o.vida = 0.9 + Math.random() * 0.7;
      }
    },
    mueve(dt) {
      vivos.forEach((o, i) => {
        o.vida -= dt; o.v.y -= 9 * dt; o.p.addScaledVector(o.v, dt);
        if (o.p.y < 0.03 && o.v.y < 0) { o.p.y = 0.03; o.v.multiplyScalar(0.3); }
        const s = o.vida > 0 ? Math.min(1, o.vida * 2) : 0.0001;
        malla.setMatrixAt(i, m.makeScale(s, s, s).setPosition(o.p));
      });
      malla.instanceMatrix.needsUpdate = true;
    },
  };
}
const celebra = (g, t, i) => { g.position.y = Math.abs(Math.sin(t * 5 + i)) * 0.35; };

export const ARENAS = {
  uvas(k) {
    const { T, grupo, ids, gente, etiqueta, donde } = k;
    const sitios = filas(ids.length);
    const w = Math.max(9.4, ids.length * 1.35 + 1.4);
    const esc = escenarios.uvas({ ...k, w });
    const chase = tarima(k, w / 2 + 0.3, 2.5, 0.5, 'terciopelo', '#9a1526');
    const cara = esfera(T, 1.4); cara.position.set(0, 2.95, -2.55); grupo.add(cara);
    const aro = new T.Mesh(new T.RingGeometry(1.5, 1.62, 96), new T.MeshBasicMaterial({ color: '#c6e85a', transparent: true, toneMapped: false, side: T.DoubleSide })); aro.position.set(0, 2.95, -2.45); aro.visible = false; grupo.add(aro);
    const piel = new T.MeshPhysicalMaterial({ color: '#8fbf2e', roughness: 0.18, clearcoat: 1, emissive: '#2e4a00', emissiveIntensity: 0.4 });
    const uvitas = ids.map(() => { const m = new T.Mesh(new T.SphereGeometry(0.14, 24, 18), piel); m.visible = false; m.castShadow = true; grupo.add(m); return m; });
    return {
      esc, vista: { mira: [0, 2.35, 0], dir: [0, 0.15, 1], w: w + 0.6, t: 7.1 },
      pinta({ st, juego, now, t }) {
        chase(t);
        const g = juego?.golpes;
        let dados = 0;
        if (g) {
          dados = g.filter((x) => x <= now).length;
          const sig = g[dados];
          const falta = sig ? sig - now : 0;
          aro.visible = Boolean(sig) && falta < 1000;
          if (aro.visible) { aro.scale.setScalar(1 + (falta / 1000) * 1.1); aro.material.opacity = 1 - falta / 1100; }
          const ult = dados ? now - g[dados - 1] : 9999;
          cara.scale.setScalar(1 + Math.max(0, 1 - ult / 260) * 0.07);
        } else aro.visible = false;
        cara.userData.pon(11.8 + (dados / 12) * 0.2);
        const { bola } = esc.casa.userData; bola.position.y += (3.75 - (dados / 12) * 0.45 - bola.position.y) * 0.1;
        ids.forEach((id, i) => {
          const f = gente.get(id); const [x] = sitios[i];
          f.g.position.set(x, 0, 1.1); f.g.rotation.set(0, 0, 0); f.g.scale.setScalar(1.15);
          const u = juego?.ultima[id];
          const hace = u && g ? now - g[u.k] : 9999;
          uvitas[i].visible = Boolean(u?.nota) && hace < 420;
          if (uvitas[i].visible) { const c = clamp(hace / 420); uvitas[i].position.set(x, 1.0 + Math.sin(c * Math.PI) * 0.9 + (1 - c) * 0.6, 1.5); uvitas[i].scale.setScalar(1.2 - c * 0.5); }
          if (hace < 420) f.g.position.y = Math.sin(clamp(hace / 420) * Math.PI) * (u.nota ? 0.18 : 0);
          if (hace < 420 && !u.nota) f.g.rotation.z = Math.sin(hace / 40) * 0.12;
          const pos = donde.set(x, 1.68, 1.1);
          etiqueta(id, `${f.nombre}${juego ? ` ${juego.suma[id] ?? 0}` : ''}`, pos, { color: f.color });
          if (u && hace < 750) etiqueta(`n${id}`, ['¡Uy!', 'Vale', '¡Bien!', '¡Clavada!'][u.nota], pos.setY(2.14 + hace / 2200), { clase: u.nota ? 'nota' : 'nota mal' });
          if (st.fase === 'resultado' && st.resultado?.lista.find((r) => r.id === id)?.puesto === 1) celebra(f.g, t, i);
        });
      },
    };
  },

  cava(k) {
    const { T, grupo, ids, gente, etiqueta, donde } = k;
    const sitios = filas(ids.length);
    const w = Math.max(8, ids.length * 1.35 + 1.2);
    const esc = escenarios.cava({ ...k, w });
    const chase = tarima(k, w / 2 + 0.3, 2.3, 0.3, 'tablas', '#a07a52');
    const espuma = trozos(k, 420, '#fff7e4', 0.075, { emissive: '#ffe9b0', emissiveIntensity: 0.35 });
    const botellas = ids.map((_, i) => { const b = botella(T); b.scale.setScalar(1.3); b.position.set(sitios[i][0], 0, -0.35); grupo.add(b); return b; });
    const van = ids.map(() => 0);
    const saltan = new Map();
    const barra = new T.PlaneGeometry(0.9, 0.12);
    const barras = ids.map((_, i) => { const f = new T.Mesh(barra, new T.MeshBasicMaterial({ color: '#2a050c' })); f.position.set(sitios[i][0], 0.1, 2.05); f.rotation.x = -0.6; const d = new T.Mesh(barra, new T.MeshBasicMaterial({ color: '#c6e85a', toneMapped: false })); d.position.z = 0.01; f.add(d); grupo.add(f); return d; });
    return {
      esc, vista: { mira: [0, 1.75, 0.2], dir: [0, 0.22, 1], w: w + 0.2, t: 5.2 },
      pinta({ st, juego, t, dt }) {
        chase(t, 5);
        ids.forEach((id, i) => {
          const f = gente.get(id); const [x] = sitios[i]; const b = botellas[i]; const { corcho } = b.userData;
          const va = juego?.van[id] ?? 0;
          van[i] += (va - van[i]) * (1 - Math.exp(-dt * 8));
          const brio = clamp((va - van[i]) / 3);
          const p = clamp(van[i] / (juego?.meta ?? 75));
          barras[i].scale.x = Math.max(0.001, p); barras[i].position.x = -0.45 * (1 - p);
          const listo = juego?.hechos.includes(id);
          if (listo && !saltan.has(id)) saltan.set(id, t);
          const s = saltan.has(id) ? t - saltan.get(id) : -1;
          b.rotation.z = listo ? 0 : Math.sin(t * 46 + i) * (0.03 + brio * 0.2) * (brio > 0.03 ? 1 : 0);
          b.position.y = listo ? 0 : Math.abs(Math.sin(t * 31 + i)) * brio * 0.2;
          corcho.position.y = 1.62 + (s >= 0 ? Math.min(s * 11, 9) : p * 0.13); corcho.position.x = s >= 0 ? s * 0.8 : 0; corcho.rotation.z = s >= 0 ? -s * 14 : 0; corcho.visible = s < 1.2;
          if (s >= 0 && s < 1.7) espuma.suelta(x, 2.25, -0.35, 5, 4.6 * (1 - s / 2.2));
          f.g.position.set(x, 0, 1.05); f.g.rotation.set(0, 0, brio * Math.sin(t * 40) * 0.08); f.g.scale.setScalar(1.05);
          if (s >= 0) celebra(f.g, t, i);
          const puesto = juego ? juego.hechos.indexOf(id) + 1 : 0;
          etiqueta(id, puesto ? `${puesto}.º ${f.nombre}` : f.nombre, donde.set(x, puesto ? 1.8 : 1.52, 1.05), { color: f.color, clase: puesto ? 'gana' : '' });
        });
        espuma.mueve(dt);
        this.tiembla = Math.max(0, (this.tiembla ?? 0) - dt * 3);
      },
    };
  },

  contar(k) {
    const { T, grupo, ids, gente, etiqueta, donde } = k;
    const w = Math.max(9, ids.length * 1.3 + 1);
    const sitios = filas(ids.length, 1.3);
    const esc = escenarios.contar({ ...k, w });
    const chase = tarima(k, w / 2 + 0.3, 1.9, 1.1, 'tablas', '#b08a5e');
    // Cada cosa que vuela es un modelo de verdad; se clona para no repetir geometría.
    const moldes = new Map();
    const crea = { '🍇': () => { const g = racimo(T); g.scale.setScalar(1.35); return g; }, '🦆': () => escaneado(T, 'rubber_duck_toy', 0.75), '🥐': () => escaneado(T, 'croissant', 0.8), '⚽': () => escaneado(T, 'football', 0.6), '🍍': () => { const g = pieza(T, (b) => pina(b, 0, -0.3, 0, 1.5)); return g; }, '🐈': () => { const g = gatoGira(T); g.scale.setScalar(0.62); const c = new T.Group(); g.position.y = -0.4; c.add(g); return c; }, '📻': () => escaneado(T, 'boombox', 0.85) };
    const cosa = (e) => { if (!moldes.has(e)) moldes.set(e, crea[e]()); const c = new T.Group(); c.add(moldes.get(e).clone()); return c; };
    let vuelan = null;
    const VUELA = 2300;
    return {
      esc, vista: { mira: [0, 2.55, 0], dir: [0, 0.1, 1], w: Math.max(w + 0.3, 10.5), t: 6.6 },
      pinta({ st, juego, ms, t }) {
        chase(t);
        if (juego && !vuelan) vuelan = juego.cosas.map((c) => { const s = cosa(c.e); s.visible = false; grupo.add(s); return s; });
        vuelan?.forEach((s, i) => {
          const c = juego.cosas[i]; const p = (ms - c.t) / VUELA;
          s.visible = p > 0 && p < 1;
          if (!s.visible) return;
          s.position.set(c.lado * (p * 2 - 1) * 7.6, 1.1 + c.y * 2.1 + Math.sin(p * Math.PI) * 1.7, c.z * 0.9 - 0.7);
          s.rotation.set(Math.sin(t * 2 + i) * 0.4, c.e === '🐈' ? t * 9 : t * (1.4 + (i % 3) * 0.6) + i, Math.sin(t * 1.7 + i * 2) * 0.5);
        });
        ids.forEach((id, i) => {
          const f = gente.get(id); const [x] = sitios[i];
          f.g.position.set(x, 0, 1.25); f.g.scale.setScalar(1.05);
          f.g.rotation.set(juego && !juego.abierto ? -0.18 : 0, juego && !juego.abierto ? Math.sin(t * 2.2 + i) * 0.35 : 0, 0);
          const listo = juego?.dichos.includes(id);
          const dice = st.resultado?.final?.dicho[id];
          etiqueta(id, dice !== undefined ? `${f.nombre}: ${dice}` : f.nombre, donde.set(x, 1.52, 1.25), { color: f.color, clase: listo ? 'gana' : '' });
          if (st.resultado?.lista.find((r) => r.id === id)?.puesto === 1) celebra(f.g, t, i);
        });
      },
    };
  },

  petardo(k) {
    const { T, grupo, ids, gente, etiqueta, donde } = k;
    const n = ids.length;
    const r = Math.max(2.6, n * 0.42);
    const w = (r * 1.42 + 0.95) * 2; const esc = escenarios.petardo({ ...k, w });
    const chase = tarima(k, r + 2.5, 3.5, 0, 'adoquin', '#8f7a62');
    const pet = new T.Group(); grupo.add(pet);
    const map = letra(T, 512, 512, (x) => { x.fillStyle = '#c41127'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#f6c453'; x.fillRect(0, 0, 512, 60); x.fillRect(0, 452, 512, 60); x.font = '104px Shrikhand, serif'; x.fillText('Tro gros', 128, 256, 236); x.fillText('Tro gros', 384, 256, 236); });
    const cuerpo = new T.Mesh(new T.CylinderGeometry(0.75, 0.75, 1.9, 56), [new T.MeshStandardMaterial({ map, roughness: 0.55 }), metal(T, GOLD, 0.35), metal(T, GOLD, 0.35)]); cuerpo.position.y = 0.97; cuerpo.rotation.y = Math.PI / 2; cuerpo.castShadow = true; pet.add(cuerpo);
    const curva = new T.CatmullRomCurve3([[0, 1.9, 0], [0.02, 2.25, 0], [0.3, 2.5, 0.1], [0.72, 2.45, 0.1]].map((p) => new T.Vector3(...p)));
    pet.add(new T.Mesh(new T.TubeGeometry(curva, 24, 0.045, 8), new T.MeshStandardMaterial({ color: '#e8d6b0', roughness: 0.9 })));
    const chispa = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(T), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); chispa.position.set(0.74, 2.45, 0.1); pet.add(chispa);
    const flash = new T.PointLight('#ffb050', 0, 30); flash.position.set(0, 2.5, 1); grupo.add(flash);
    const chispas = trozos(k, 260, '#ffc64a', 0.05, { emissive: '#ff8a1e', emissiveIntensity: 2.2 });
    const humo = trozos(k, 160, '#5b4a4a', 0.2);
    const hollin = new T.MeshStandardMaterial({ color: '#1c1517', roughness: 0.95 });
    const piel = new Map(ids.map((id) => [id, [gente.get(id).g.userData.cabeza.material, gente.get(id).g.userData.cuerpo.material]]));
    const van = ids.map(() => 0);
    let boom = null;
    return {
      esc, vista: { mira: [0, 1.6, 0.3], dir: [0, 0.27, 1], w, t: 7.4 },
      pinta({ juego, st, ms, t, dt }) {
        const pum = juego?.pum;
        chase(t, pum ? 12 : 3);
        if (pum && boom === null) { boom = t; this.tiembla = 1.6; for (let i = 0; i < 3; i++) chispas.suelta(0, 1.2, 0, 80, 9 - i * 2); humo.suelta(0, 1, 0, 120, 5); }
        const x2 = boom === null ? 0 : t - boom;
        pet.visible = boom === null;
        flash.intensity = boom === null ? 0.4 + Math.random() * 0.3 : Math.max(0, 14 * (1 - x2 * 1.6));
        if (boom === null) {
          chispa.scale.setScalar(0.8 + Math.random() * 0.7);
          if (ms > 0 && Math.random() < 0.6) chispas.suelta(0.74, 2.45, 0.1, 1, 1.6);
          pet.position.x = ms > 0 ? Math.sin(t * 50) * 0.018 : 0; pet.scale.setScalar(ms > 0 ? 1 + Math.sin(t * 9) * 0.015 : 1);
        }
        // El caganer estaba demasiado cerca
        if (boom !== null) { const c = clamp(x2 / 1.6); esc.cag.position.set(-2.05 - c * 3.2, Math.max(0, Math.sin(c * Math.PI) * 4.2), -1.35 - c * 1.2); esc.cag.rotation.z = c < 1 ? x2 * 9 : 0; }
        chispas.mueve(dt); humo.mueve(dt);
        this.tiembla = Math.max(0, (this.tiembla ?? 0) - dt * 1.4);
        ids.forEach((id, i) => {
          const f = gente.get(id); const { cabeza, cuerpo: c } = f.g.userData;
          const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * 2.7;
          const solto = juego && juego.soltado[id] !== undefined;
          const tocado = pum && !solto && ids.length && st.resultado?.lista.find((q) => q.id === id)?.puesto !== null;
          van[i] += ((solto ? 1 : 0) - van[i]) * (1 - Math.exp(-dt * 6));
          const lejos = r * (1 + van[i] * 0.42);
          const sx = Math.sin(a) * lejos; const sz = Math.cos(a) * lejos * 0.62 + (n === 1 ? 0 : 0.15);
          f.g.scale.setScalar(1.1);
          f.g.position.set(sx, Math.sin(clamp(van[i]) * Math.PI) * 0.5, sz);
          const agarra = juego?.cogido.includes(id);
          f.g.rotation.set(0, 0, agarra ? Math.sin(t * 34 + i) * 0.05 : 0);
          [cabeza.material, c.material] = tocado ? [piel.get(id)[0], hollin] : piel.get(id);
          if (tocado) { f.g.position.y = Math.max(0, Math.sin(clamp(x2 / 0.9) * Math.PI) * 2.2); f.g.rotation.z = x2 < 0.9 ? x2 * 7 * (i % 2 ? 1 : -1) : 0; }
          const texto = solto ? `${f.nombre} ${(juego.soltado[id] / 1000).toFixed(1).replace('.', ',')} s` : f.nombre;
          etiqueta(id, texto, donde.set(f.g.position.x, f.g.position.y + 1.6, sz), { color: f.color, clase: tocado ? 'mal' : solto ? 'gana' : '' });
        });
      },
      quita() { for (const [id, m] of piel) { const f = gente.get(id); if (f) [f.g.userData.cabeza.material, f.g.userData.cuerpo.material] = m; } },
    };
  },

  luces(k) {
    const { T, grupo, ids, gente, etiqueta, donde } = k;
    const sitios = filas(ids.length, 1.3);
    const w = Math.max(9.6, ids.length * 1.3 + 1);
    const esc = escenarios.luces({ ...k, w });
    const chase = tarima(k, w / 2 + 0.3, 3, 0.1, 'panot', '#a3988a');
    const COL = ['#ff3b30', '#ffc21f', '#9be22d', '#2fa8ff'];
    const focos = COL.map((c, i) => {
      const g = new T.Group(); g.position.set((i - 1.5) * 2.25, 3.55, -1.6);
      const bola = new T.Mesh(new T.SphereGeometry(0.46, 40, 28), new T.MeshPhysicalMaterial({ color: new T.Color(c).multiplyScalar(0.28), emissive: c, emissiveIntensity: 0.05, roughness: 0.15, clearcoat: 1 })); bola.castShadow = true;
      const cap = new T.Mesh(new T.CylinderGeometry(0.26, 0.32, 0.3, 32), metal(T, GOLD)); cap.position.y = 0.5; cap.scale.setScalar(0.6);
      const hilo = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 4), metal(T, GOLD)); hilo.position.y = 2.6;
      const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(T), color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); halo.scale.setScalar(4.2);
      g.add(bola, cap, hilo, halo); grupo.add(g);
      // Debajo, quien canta esa luz, encima de su tambor
      const pie = new T.Mesh(new T.CylinderGeometry(0.82, 0.9, 1.0, 48), new T.MeshStandardMaterial({ color: new T.Color(c).multiplyScalar(0.4), emissive: c, emissiveIntensity: 0.05, roughness: 0.45 })); pie.position.set(g.position.x, 0.5, -1.6); pie.castShadow = pie.receiveShadow = true; grupo.add(pie);
      const canta = new T.Group(); const quien = cantante(T, i); canta.add(quien); canta.position.set(g.position.x, 1.0, -1.6); canta.scale.setScalar(1.05); grupo.add(canta);
      return { g, bola, halo, pie, canta };
    });
    const caida = ids.map(() => 0);
    return {
      esc, vista: { mira: [0, 2.05, 0], dir: [0, 0.14, 1], w: w + 0.2, t: 6 },
      pinta({ juego, now, t, dt, st }) {
        chase(t);
        let viva = -1;
        if (juego?.luces) {
          const x = (now - juego.desde) / juego.ritmo; const i = Math.floor(x);
          if (x >= 0 && i < juego.luces.length && x - i < 0.72) viva = juego.luces[i];
        }
        const quieto = !juego;
        focos.forEach((f, i) => {
          const on = viva === i || (quieto && Math.floor(t * 2) % 4 === i);
          const m = f.bola.material; const meta = on ? 1.5 : 0.03;
          m.emissiveIntensity += (meta - m.emissiveIntensity) * (1 - Math.exp(-dt * 24));
          f.halo.material.opacity = m.emissiveIntensity * 0.6; f.g.scale.setScalar(1 + m.emissiveIntensity * 0.07);
          f.g.rotation.z = Math.sin(t * 1.3 + i) * 0.025; f.pie.material.emissiveIntensity = m.emissiveIntensity * 0.8;
          const e = clamp(m.emissiveIntensity / 1.5); f.canta.position.y = 1.0 + Math.sin(e * Math.PI * 0.5) * 0.28; f.canta.scale.set(1.05 + e * 0.12, 1.05 + e * 0.22, 1.05 + e * 0.12); f.canta.rotation.z = Math.sin(t * 2.2 + i * 1.7) * 0.05 + e * Math.sin(t * 26) * 0.12;
        });
        ids.forEach((id, i) => {
          const f = gente.get(id); const [x] = sitios[i];
          const fuera = juego?.fuera.includes(id);
          caida[i] += ((fuera ? 1 : 0) - caida[i]) * (1 - Math.exp(-dt * 7));
          f.g.position.set(x, caida[i] * 0.3, 1.2); f.g.scale.setScalar(1.05); f.g.rotation.set(-caida[i] * 1.4, 0, 0);
          const va = juego?.van[id] ?? 0;
          const completo = juego && juego.fase !== 'mira' && va >= juego.largo;
          const puntos = juego?.fase === 'repite' && !fuera ? ` ${va}/${juego.largo}` : '';
          etiqueta(id, `${f.nombre}${puntos}`, donde.set(x, fuera ? 0.95 : 1.52, 1.2), { color: f.color, clase: fuera ? 'fuera' : completo ? 'gana' : '' });
          if (st.resultado?.lista.find((r) => r.id === id)?.puesto === 1) celebra(f.g, t, i);
        });
      },
    };
  },

  abuela(k) {
    const { T, grupo, ids, gente, etiqueta, donde } = k;
    const n = ids.length;
    const fondo = Math.max(3, n * 0.62);
    const INI = -5.1, FIN = 4.6;
    const esc = escenarios.abuela({ ...k, n, fondo });
    grupo.add(pieza(T, (b) => b.con('piedra', () => b.caja('#a58d6a', [0, -0.55, 0], [13.6, 0.52, fondo + 1.4]))));
    const pista = letra(T, 1024, 1024, (x) => {
      x.fillStyle = '#8f7048'; x.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#9a7a50' : '#876a44'; x.fillRect(0, (i * 1024) / n, 1024, 1024 / n); }
      for (let i = 0; i < 5200; i++) { x.fillStyle = i % 2 ? 'rgba(60,40,20,.14)' : 'rgba(255,236,200,.13)'; const q = 1 + (i % 4) * 1.4; x.fillRect((i * 397.7) % 1024, (i * 211.3 + Math.sin(i) * 90 + 1024) % 1024, q * 1.6, q); }
      x.fillStyle = 'rgba(255,243,220,.75)'; for (let i = 1; i < n; i++) x.fillRect(0, (i * 1024) / n - 2, 1024, 4);
      const px = (m) => ((m + 6.65) / 13.3) * 1024;
      for (let c = 0; c < 2; c++) for (let j = 0; j < 40; j++) { x.fillStyle = (c + j) % 2 ? '#fff3dc' : '#26060c'; x.fillRect(px(FIN) - 26 + c * 26, j * 25.6, 26, 25.6); }
      x.fillStyle = '#fff3dc'; x.fillRect(px(INI + 0.35), 0, 7, 1024);
    });
    const hierba = new T.Mesh(new T.PlaneGeometry(13.3, fondo + 1.1), new T.MeshStandardMaterial({ map: pista, roughness: 0.9 })); hierba.rotation.x = -Math.PI / 2; hierba.position.y = 0.005; hierba.receiveShadow = true; grupo.add(hierba);
    // La abuela: cuerpo de campana, cara por delante y moño por detrás.
    const abu = new T.Group(); abu.position.set(5.75, 0, 0); grupo.add(abu);
    const yaya = abuelaGrande(T); yaya.scale.setScalar(3); abu.add(yaya);
    const dice = etiquetaAbuela(k);
    const luz = new T.PointLight('#ff2010', 0, 26); luz.position.set(3, 4, 2); grupo.add(luz);
    let giro = 0;
    const pos = ids.map(() => 0);
    const veces = ids.map(() => 0);
    const tumbo = ids.map(() => 0);
    return {
      esc, vista: { mira: [0.05, 0.95, -0.2], dir: [0, 0.62, 1], w: 14.8, t: fondo * 0.62 + 3.9 },
      pinta({ juego, t, dt, st }) {
        const mira = juego?.mira ?? 'no';
        // De espaldas mira a la derecha; al girarse, a la pista.
        giro += ((mira === 'si' ? 1 : mira === 'avisa' ? 0.22 : 0) - giro) * (1 - Math.exp(-dt * (mira === 'si' ? 16 : 6)));
        abu.rotation.y = Math.PI / 2 - Math.PI * giro * 0.84; abu.rotation.z = mira === 'avisa' ? Math.sin(t * 40) * 0.03 : 0;
        abu.scale.setScalar(1 + (mira === 'si' ? 0.06 : 0));
        dice(mira, juego, t);
        luz.intensity += ((mira === 'si' ? 3.2 : 0) - luz.intensity) * (1 - Math.exp(-dt * 12));
        ids.forEach((id, i) => {
          const f = gente.get(id);
          pos[i] += ((juego?.pos[id] ?? 0) - pos[i]) * (1 - Math.exp(-dt * 9));
          const corre = juego?.corre.includes(id) && !juego.meta.includes(id);
          if ((juego?.pillado[id] ?? 0) > veces[i]) { veces[i] = juego.pillado[id]; tumbo[i] = 1; }
          tumbo[i] = Math.max(0, tumbo[i] - dt / 1.4);
          const z = ((i + 0.5) / n - 0.5) * (fondo + 1.1);
          const x = INI + (pos[i] / 100) * (FIN - INI + 0.2);
          f.g.scale.setScalar(n > 6 ? 0.82 : 0.95);
          f.g.position.set(x, tumbo[i] ? Math.sin(clamp((1 - tumbo[i]) * 2) * Math.PI) * 0.8 : corre && mira !== 'si' ? Math.abs(Math.sin(t * 13 + i)) * 0.16 : 0, z);
          f.g.rotation.set(0, corre ? 0.5 : 0, tumbo[i] ? (tumbo[i] * 12) : corre ? -0.16 : 0);
          const meta = juego?.meta.indexOf(id) ?? -1;
          if (meta >= 0) celebra(f.g, t, i);
          etiqueta(id, meta >= 0 ? `${meta + 1}.º ${f.nombre}` : f.nombre, donde.set(INI - 1.05, 0.05, z + 0.2), { color: f.color, clase: `calle ${tumbo[i] ? 'mal' : meta >= 0 ? 'gana' : ''}` });
        });
      },
    };
  },

  cuerda(k) {
    const { T, grupo, ids, gente, etiqueta, donde } = k;
    const esc = escenarios.cuerda({ ...k, w: 15 });
    const chase = tarima(k, 7.6, 2.5, 0.1, 'tablas', '#b08a5e');
    const mano = 0.62;
    const soga = letra(T, 64, 64, (x) => { x.fillStyle = '#d8b074'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#a87a3e'; x.lineWidth = 9; for (let i = -2; i < 4; i++) { x.beginPath(); x.moveTo(i * 32, 64); x.lineTo(i * 32 + 40, 0); x.stroke(); } });
    soga.wrapS = soga.wrapT = T.RepeatWrapping; soga.repeat.set(2, 46);
    const tira = new T.Group(); grupo.add(tira);
    const c = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 13, 16), new T.MeshStandardMaterial({ map: soga, roughness: 0.9 })); c.rotation.z = Math.PI / 2; c.castShadow = true; tira.add(c); tira.position.y = mano;
    const lazo = lacquer(T, '#c6e85a');
    for (const s of [-1, 1]) { const l = new T.Mesh(new T.SphereGeometry(0.36, 28, 18), lazo); l.scale.set(1, 0.62, 0.45); l.position.set(s * 0.36, 0.14, 0.05); l.rotation.z = s * 0.45; l.castShadow = true; tira.add(l); }
    const nudo = new T.Mesh(new T.SphereGeometry(0.17, 20, 16), lazo); nudo.position.y = 0.05; tira.add(nudo);
    for (const [x, col] of [[-1.7, '#ff5a4d'], [1.7, '#56c4ee'], [0, '#fff3dc']]) { const r = new T.Mesh(new T.PlaneGeometry(0.1, 4.2), new T.MeshBasicMaterial({ color: col })); r.rotation.x = -Math.PI / 2; r.position.set(x, 0.012, 0.1); grupo.add(r); }
    let x0 = 0;
    const brio = ids.map(() => 0), antes = ids.map(() => 0);
    return {
      esc, vista: { mira: [0, 1.45, 0], dir: [0, 0.25, 1], w: 15, t: 5.6 },
      pinta({ juego, t, dt, st }) {
        chase(t, 5);
        const equipo = juego?.equipo ?? Object.fromEntries(ids.map((id, i) => [id, i % 2]));
        x0 += (((juego?.nudo ?? 0) / 100) * 1.7 - x0) * (1 - Math.exp(-dt * 6));
        tira.position.x = x0; tira.rotation.x = Math.sin(t * 30) * 0.004;
        const cuenta = [0, 0];
        ids.forEach((id, i) => {
          const f = gente.get(id); const e = equipo[id] ?? 0; const s = e ? 1 : -1; const k2 = cuenta[e]++;
          const total = juego?.total[id] ?? 0;
          brio[i] = Math.max(0, brio[i] - dt * 3); if (total > antes[i]) { brio[i] = 1; antes[i] = total; }
          f.g.scale.setScalar(1.05);
          f.g.position.set(x0 + s * (1.55 + k2 * 1.02), 0, k2 % 2 ? -0.32 : 0.32);
          f.g.rotation.set(0, s * -0.5, s * -(0.14 + brio[i] * 0.2));
          etiqueta(id, f.nombre, donde.set(f.g.position.x + s * 0.25, 1.5 + (k2 % 2) * 0.42, f.g.position.z), { color: f.color });
          if (st.resultado?.lista.find((r) => r.id === id)?.puesto === 1) { celebra(f.g, t, i); f.g.rotation.z = 0; }
        });
      },
    };
  },

  rifa(k) {
    const { T, grupo, ids, gente, etiqueta, donde } = k;
    const sitios = filas(ids.length);
    const w = Math.max(9, ids.length * 1.35 + 1.2);
    const esc = escenarios.rifa({ ...k, w });
    const chase = tarima(k, w / 2 + 0.3, 3, 0, 'marmol', '#d9cfc0');
    const b = drum(T); b.scale.setScalar(0.86); b.position.set(0, 1.78, -1.5); grupo.add(b);
    const bolas = drumPhysics(T, b);
    bolas.set(['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟', '🍀', '🎟️', '💰', '⭐']);
    bolas.spin(2.4);
    return {
      esc, vista: { mira: [0, 2.05, 0], dir: [0, 0.16, 1], w: w + 0.2, t: 6.2 },
      pinta({ juego, t, dt, st }) {
        chase(t);
        if (st.fase === 'resultado') bolas.spin(0);
        bolas.update(dt); b.userData.cage.rotation.x += bolas.speed * dt;
        const dicho = st.resultado?.final?.dicho;
        ids.forEach((id, i) => {
          const f = gente.get(id); const [x] = sitios[i];
          const listo = juego?.dichos.includes(id);
          const r = st.resultado?.lista.find((q) => q.id === id);
          f.g.position.set(x, 0, 1.25); f.g.scale.setScalar(1.12); f.g.rotation.set(0, 0, 0);
          const n = dicho?.[id];
          const repe = n !== undefined && Object.values(dicho).filter((q) => q === n).length > 1;
          etiqueta(id, listo && !dicho ? `${f.nombre} ✓` : f.nombre, donde.set(x, 1.62, 1.25), { color: f.color, clase: repe ? 'fuera' : listo ? 'gana' : '' });
          if (n !== undefined) etiqueta(`n${id}`, String(n), donde.set(x, 2.1, 1.25), { clase: repe ? 'numero mal' : 'numero' });
          if (r?.puesto === 1) celebra(f.g, t, i);
        });
      },
    };
  },

  brindis(k) {
    const { T, grupo, ids, gente, etiqueta, donde } = k;
    const sitios = filas(ids.length);
    const w = Math.max(9.4, ids.length * 1.35 + 1.4);
    const esc = escenarios.brindis({ ...k, w });
    const chase = tarima(k, w / 2 + 0.6, 2.9, -0.3, 'panot', '#a3988a');
    const copas = ids.map(() => { const c = copa(T); c.scale.setScalar(0.52); grupo.add(c); return c; });
    const sube = ids.map(() => 0);
    return {
      esc, vista: { mira: [0, 2.15, 0], dir: [0, 0.16, 1], w: w + 0.3, t: 5.9 },
      pinta({ juego, t, dt, st }) {
        chase(t);
        ids.forEach((id, i) => {
          const f = gente.get(id); const [x] = sitios[i];
          const toque = juego?.toques[id];
          sube[i] += ((toque > 0 ? 1 : toque === -1 ? -1 : 0) - sube[i]) * (1 - Math.exp(-dt * 11));
          f.g.position.set(x - 0.12, Math.max(0, sube[i]) * 0.12, 0.9); f.g.scale.setScalar(1.12); f.g.rotation.set(0, 0, 0);
          copas[i].position.set(x + 0.42, Math.max(0, sube[i]) * 0.95, 1.25); copas[i].rotation.set(0, 0, Math.max(0, sube[i]) * 0.2 + Math.min(0, sube[i]) * 1.4);
          const pos = donde.set(x, 1.66, 0.9);
          etiqueta(id, `${f.nombre}${juego && juego.suma[id] !== null ? ` ${juego.suma[id]}` : ''}`, pos, { color: f.color, clase: toque === -1 ? 'mal' : toque > 0 ? 'gana' : '' });
          if (toque !== undefined) etiqueta(`n${id}`, toque === -1 ? '¡Picaste!' : `${(toque / 1000).toFixed(2).replace('.', ',')} s`, pos.setY(2.12), { clase: toque === -1 ? 'nota mal' : 'nota' });
          if (st.resultado?.lista.find((r) => r.id === id)?.puesto === 1) celebra(f.g, t, i);
        });
      },
    };
  },
};
