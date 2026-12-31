// El decorado en 3D de cada minijuego. Cada arena recibe el grupo donde montar sus
// cosas y las fichas de la gente, y devuelve { vista, pinta(datos), tiembla }.
// `pinta` se llama en cada fotograma; con `juego` a null solo se está explicando.
import { baila } from '../ficha-3d.js';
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
const celebra = baila; // cada uno celebra con el baile que ha elegido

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
          aro.visible = Boolean(sig) && falta < 1000 && dados < 12; // la segunda vuelta es de oído
          if (aro.visible) { aro.scale.setScalar(1 + (falta / 1000) * 1.1); aro.material.opacity = 1 - falta / 1100; }
          const ult = dados ? now - g[dados - 1] : 9999;
          cara.scale.setScalar(1 + Math.max(0, 1 - ult / 260) * 0.07);
        } else aro.visible = false;
        dados = dados > 12 ? dados - 12 : dados;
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
    let vuelan = null; let ronda = 0;
    const VUELA = 2300;
    return {
      esc, vista: { mira: [0, 2.55, 0], dir: [0, 0.1, 1], w: Math.max(w + 0.3, 10.5), t: 6.6 },
      pinta({ st, juego, now, t }) {
        chase(t); const ms = juego ? now - juego.desde : 0;
        if (juego && juego.ronda !== ronda) { ronda = juego.ronda; for (const s of vuelan ?? []) s.removeFromParent(); vuelan = null; }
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
          const dice = juego?.dicho?.[id]; const bien = dice !== undefined && dice === juego.solucion;
          if (dice !== undefined) etiqueta(`n${id}`, String(dice), donde.set(x, 2.0, 1.25), { clase: bien ? 'numero' : 'numero mal' });
          etiqueta(id, juego?.suma[id] != null ? `${f.nombre} ${juego.suma[id]}` : f.nombre, donde.set(x, 1.52, 1.25), { color: f.color, clase: listo ? 'gana' : '' });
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
    const van = ids.map(() => 0); const cagPos = esc.cag.position.clone(); const cagGiro = esc.cag.rotation.z;
    let boom = null; let ronda = 0;
    return {
      esc, vista: { mira: [0, 1.6, 0.3], dir: [0, 0.27, 1], w, t: 7.4 },
      pinta({ juego, st, now, ms: ms0, t, dt }) {
        const pum = juego?.pum; const ms = juego?.desde ? now - juego.desde : Math.min(ms0, 0);
        if (juego && juego.ronda !== ronda && !pum) { ronda = juego.ronda; boom = null; esc.cag.position.copy(cagPos); esc.cag.rotation.z = cagGiro; }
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
          [cabeza.material, c.material] = tocado ? [f.g.userData.piel[0], hollin] : f.g.userData.piel;
          if (tocado) { f.g.position.y = Math.max(0, Math.sin(clamp(x2 / 0.9) * Math.PI) * 2.2); f.g.rotation.z = x2 < 0.9 ? x2 * 7 * (i % 2 ? 1 : -1) : 0; }
          const texto = solto ? `${f.nombre} ${(juego.soltado[id] / 1000).toFixed(1).replace('.', ',')} s` : juego?.suma[id] ? `${f.nombre} · ${(juego.suma[id] / 1000).toFixed(1).replace('.', ',')}` : f.nombre;
          etiqueta(id, texto, donde.set(f.g.position.x, f.g.position.y + 1.6, sz), { color: f.color, clase: tocado ? 'mal' : solto ? 'gana' : '' });
        });
      },
      quita() { for (const { g } of gente.values()) [g.userData.cabeza.material, g.userData.cuerpo.material] = g.userData.piel; },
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
    bolas.spin(2.4); let vueltas = 2.4;
    return {
      esc, vista: { mira: [0, 2.05, 0], dir: [0, 0.16, 1], w: w + 0.2, t: 6.2 },
      pinta({ juego, t, dt, st }) {
        chase(t);
        const gira = st.fase === 'resultado' || (juego && !juego.abierto) ? 0 : 2.4; if (gira !== vueltas) { vueltas = gira; bolas.spin(gira); }
        bolas.update(dt); b.userData.cage.rotation.x += bolas.speed * dt;
        const dicho = juego?.dicho;
        ids.forEach((id, i) => {
          const f = gente.get(id); const [x] = sitios[i];
          const listo = juego?.dichos.includes(id);
          const r = st.resultado?.lista.find((q) => q.id === id);
          f.g.position.set(x, 0, 1.25); f.g.scale.setScalar(1.12); f.g.rotation.set(0, 0, 0);
          const n = dicho?.[id];
          const repe = n !== undefined && Object.values(dicho).filter((q) => q === n).length > 1;
          etiqueta(id, listo && !dicho ? `${f.nombre} ✓` : juego?.suma[id] != null ? `${f.nombre} ${juego.suma[id]}` : f.nombre, donde.set(x, 1.62, 1.25), { color: f.color, clase: repe ? 'fuera' : listo ? 'gana' : '' });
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

  cana(k) {
    const { T, grupo, ids, gente, etiqueta, donde } = k;
    const sitios = filas(ids.length); const w = Math.max(9, ids.length * 1.35 + 1.2);
    const esc = escenarios.cana({ ...k, w });
    const chase = tarima(k, w / 2 + 0.3, 2.4, 0.3, 'tablas', '#a07a52');
    // Mostrador corrido y, encima, un vaso de medio metro por persona.
    const Y = 1.12, H = 1.5, R = 0.4;
    grupo.add(pieza(T, (b) => b.con('madera', () => { b.caja('#8a4a26', [0, 0, -0.55], [w, Y - 0.07, 0.85]); b.caja('#c98a4a', [0, Y - 0.07, -0.5], [w + 0.2, 0.07, 1.1]); })));
    const cristal = new T.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, roughness: 0.05, clearcoat: 1, depthWrite: false, side: T.DoubleSide });
    const birra = new T.MeshStandardMaterial({ color: '#f0a818', roughness: 0.25, emissive: '#c47808', emissiveIntensity: 0.45 }), espuma = new T.MeshStandardMaterial({ color: '#fff8e6', roughness: 0.8, emissive: '#fff0d0', emissiveIntensity: 0.25 });
    const marca = new T.MeshBasicMaterial({ color: '#e0202f', toneMapped: false });
    const vaso = new T.CylinderGeometry(R, R * 0.84, H, 40, 1, true), dentro = new T.CylinderGeometry(R * 0.93, R * 0.8, 1, 36).translate(0, 0.5, 0), tapa = new T.SphereGeometry(R * 0.93, 28, 14), anillo = new T.TorusGeometry(R * 1.02, 0.026, 8, 48).rotateX(Math.PI / 2), base = new T.CylinderGeometry(R * 0.84, R * 0.86, 0.07, 36);
    const vasos = ids.map((_, i) => {
      const g = new T.Group(); g.position.set(sitios[i][0], Y, -0.45); const m = (geo, mat, y) => { const o = new T.Mesh(geo, mat); o.position.y = y; g.add(o); return o; };
      const liq = m(dentro, birra, 0.05); const esp = m(tapa, espuma, 0.05); const raya = m(anillo, marca, 0.5); m(base, cristal, 0.035); m(vaso, cristal, H / 2 + 0.05).renderOrder = 3; grupo.add(g); return { g, liq, esp, raya, n: 0 };
    });
    const cae = trozos(k, 260, '#fff3d0', 0.06, { emissive: '#e8a020', emissiveIntensity: 0.3 });
    return {
      esc, vista: { mira: [0, 1.95, 0], dir: [0, 0.17, 1], w: w + 0.2, t: 5.4 },
      pinta({ st, juego, now, t, dt }) {
        chase(t, 4);
        ids.forEach((id, i) => {
          const f = gente.get(id); const [x] = sitios[i]; const o = vasos[i]; const hecho = juego?.nivel[id]; const sirve = juego?.desde[id] !== undefined && hecho === undefined && juego.abierto;
          const meta = hecho ?? (sirve ? Math.min(1.1, (now - juego.desde[id]) / juego.llena) : juego ? 0 : 0.5 + Math.sin(t * 1.4 + i) * 0.25);
          o.n += (meta - o.n) * (1 - Math.exp(-dt * (sirve ? 30 : 9))); const n = Math.max(0.003, Math.min(1, o.n));
          o.liq.scale.y = n * H; o.esp.position.y = 0.05 + n * H; o.esp.scale.set(1, 0.18 + (sirve ? 0.12 : 0.04), 1); o.esp.visible = o.n > 0.02;
          o.raya.visible = Boolean(juego?.linea); o.raya.position.y = 0.05 + (juego?.linea ?? 0) * H;
          if (hecho > 1 && Math.random() < 0.5 && juego.abierto) cae.suelta(x, Y + H, -0.3, 3, 1.6);
          f.g.position.set(x, 0, 1.15); f.g.scale.setScalar(0.92); f.g.rotation.set(0, 0, sirve ? Math.sin(t * 22 + i) * 0.03 : 0);
          const v2 = juego?.vale[id];
          etiqueta(id, `${f.nombre}${juego && juego.suma[id] !== null ? ` ${juego.suma[id]}` : ''}`, donde.set(x, Y + H + 0.22 - f.g.userData.alto * 0.92, -0.45), { color: f.color, clase: hecho > 1 ? 'mal' : v2 > 85 ? 'gana' : '' });
          if (hecho !== undefined) etiqueta(`n${id}`, hecho > 1 ? '¡Splash!' : v2 > 93 ? '¡Clavada!' : `+${v2}`, donde.set(x, Y + H + 0.62, -0.45), { clase: v2 > 35 ? 'nota' : 'nota mal' });
          if (st.resultado?.lista.find((r) => r.id === id)?.puesto === 1) celebra(f.g, t, i);
        });
        cae.mueve(dt);
      },
    };
  },

  patata(k) {
    const { T, grupo, ids, gente, etiqueta, donde } = k;
    const n = ids.length; const r = Math.max(2.3, n * 0.4); const w = (r + 1.3) * 2;
    const esc = escenarios.patata({ ...k, w: Math.max(9, w) });
    const chase = tarima(k, r + 1.1, r * 0.62 + 1.2, 0.2, 'terciopelo', '#4a1f6a');
    // La tableta, con sus almendras y la mecha
    const tur = pieza(T, (b) => { b.con('yeso', () => b.caja('#d9a860', [0, -0.12, 0], [0.8, 0.24, 0.46])); for (let i = 0; i < 14; i++) b.esf(i % 2 ? '#f6e3bd' : '#b9793a', [Math.sin(i * 2.4) * 0.34, 0.12, Math.cos(i * 3.7) * 0.17], [0.07, 0.03, 0.045], [0, i, 0]); b.con('terciopelo', () => b.caja('#b3122a', [0, -0.13, 0], [0.22, 0.26, 0.48])); b.tubo('#e8d6b0', [[0.36, 0.08, 0], [0.5, 0.25, 0], [0.46, 0.42, 0.05]], 0.022, 0.02); });
    const chispa = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(T), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); chispa.position.set(0.46, 0.45, 0.05); tur.add(chispa); grupo.add(tur);
    const flash = new T.PointLight('#ff8a3c', 0, 14); grupo.add(flash);
    const chispas = trozos(k, 260, '#ffc64a', 0.05, { emissive: '#ff8a1e', emissiveIntensity: 2.2 }), humo = trozos(k, 140, '#5b4a4a', 0.17);
    const hollin = new T.MeshStandardMaterial({ color: '#1c1517', roughness: 0.95 });
    const sitio = (i) => { const a = n === 1 ? 0 : (i / n) * Math.PI * 2 + Math.PI; return [Math.sin(a) * r, -Math.cos(a) * r * 0.62 + 0.3]; };
    const cae = ids.map(() => 0); let ultimo = null; let pum = null; const quieto = new T.Vector3(0, 1.9, 0);
    return {
      esc, vista: { mira: [0, 1.7, 0.1], dir: [0, 0.4, 1], w: Math.max(9, w), t: r * 0.75 + 4.4 },
      pinta({ st, juego, now, t, dt }) {
        chase(t, juego?.quien ? 9 : 3);
        const q = juego?.quien;
        if (q) { ultimo = q; const [x, z] = sitio(ids.indexOf(q)); const u = clamp((now - juego.desde) / 280); quieto.set(x, 1.62, z + 0.1); tur.position.lerp(quieto, 1 - Math.exp(-dt * 15)); tur.position.y = quieto.y + Math.sin(u * Math.PI) * 0.7 + Math.sin(t * 30) * 0.02; } else if (!juego) { tur.position.set(Math.sin(t) * 1.2, 1.8 + Math.sin(t * 2) * 0.15, 0.3); }
        tur.visible = !juego?.pum && (!juego || Boolean(q)); tur.rotation.set(0.35, Math.sin(t * 3) * 0.5, Math.sin(t * 26) * 0.07); chispa.scale.setScalar(0.5 + Math.random() * 0.5);
        if (tur.visible && Math.random() < 0.5) chispas.suelta(tur.position.x + 0.4, tur.position.y + 0.4, tur.position.z, 1, 1.4);
        if (juego?.pum && pum !== juego.pum) { pum = juego.pum; const [x, z] = sitio(ids.indexOf(pum)); this.tiembla = 1.3; chispas.suelta(x, 1.2, z, 140, 7); humo.suelta(x, 1, z, 90, 3.6); flash.position.set(x, 2, z + 0.8); flash.intensity = 13; } if (!juego?.pum) pum = null;
        flash.intensity = Math.max(0, flash.intensity - dt * 20); this.tiembla = Math.max(0, (this.tiembla ?? 0) - dt * 1.7);
        ids.forEach((id, i) => {
          const f = gente.get(id); const [x, z] = sitio(i); const fuera = juego?.fuera.includes(id); const tiene = q === id; cae[i] += ((fuera ? 1 : 0) - cae[i]) * (1 - Math.exp(-dt * 6));
          f.g.position.set(x, tiene ? Math.abs(Math.sin(t * 16)) * 0.12 : Math.sin(clamp(cae[i]) * Math.PI) * 1.4, z); f.g.scale.setScalar(1 - cae[i] * 0.12); f.g.rotation.set(0, 0, tiene ? Math.sin(t * 40) * 0.08 : cae[i] * 1.45 * (i % 2 ? 1 : -1));
          const { cabeza, cuerpo, piel } = f.g.userData; [cabeza.material, cuerpo.material] = fuera ? [piel[0], hollin] : piel;
          const roto = juego?.pum === id && !fuera; if (roto) { f.g.position.y = Math.abs(Math.sin(t * 9)) * 0.5; f.g.rotation.z = Math.sin(t * 22) * 0.25; }
          etiqueta(id, `${f.nombre}${ids.length <= 6 && juego && !fuera ? ` ${'♥'.repeat(juego.vidas[id] ?? 0)}` : ''}`, donde.set(x, fuera ? 0.62 : tiene ? 2.0 : 1.42, z), { color: f.color, clase: fuera ? 'fuera' : tiene ? 'mal' : '' });
          if (st.resultado?.lista.find((e) => e.id === id)?.puesto === 1) celebra(f.g, t, i);
        });
        chispas.mueve(dt); humo.mueve(dt); void ultimo;
      },
      quita() { for (const { g } of gente.values()) [g.userData.cabeza.material, g.userData.cuerpo.material] = g.userData.piel; },
    };
  },

  votos(k) {
    const { T, grupo, ids, gente, etiqueta, donde } = k;
    const sitios = filas(ids.length); const w = Math.max(9, ids.length * 1.35 + 1.2);
    const esc = escenarios.votos({ ...k, w }); const chase = tarima(k, w / 2 + 0.3, 2.6, 0.2, 'marmol', '#d9cfc0');
    const pies = ids.map((_, i) => { const m = new T.Mesh(new T.CylinderGeometry(0.52, 0.58, 1, 40), lacquer(T, '#8f1326')); m.castShadow = m.receiveShadow = true; m.position.set(sitios[i][0], 0, 0.75); grupo.add(m); return m; });
    const sube = ids.map(() => 0); const foco = new T.PointLight('#ffe08a', 0, 7); grupo.add(foco);
    return {
      esc, vista: { mira: [0, 2.1, 0], dir: [0, 0.16, 1], w: w + 0.2, t: 6.3 },
      pinta({ st, juego, t, dt }) {
        chase(t, juego?.gana ? 9 : 3);
        const cuantos = {}; for (const a of Object.values(juego?.votos ?? {})) cuantos[a] = (cuantos[a] ?? 0) + 1;
        const max = Math.max(1, ...Object.values(cuantos)); let luz = 0;
        ids.forEach((id, i) => {
          const f = gente.get(id); const [x] = sitios[i]; const n = cuantos[id] ?? 0; const gana = juego?.gana?.includes(id) && st.fase !== 'resultado';
          sube[i] += ((juego?.gana && st.fase !== 'resultado' ? (n / max) * 1.35 : 0) - sube[i]) * (1 - Math.exp(-dt * 4)); const h = Math.max(0.02, sube[i]); pies[i].scale.y = h; pies[i].position.y = h / 2 - 0.01;
          f.g.position.set(x, h, 0.75); f.g.scale.setScalar(1.05); f.g.rotation.set(0, 0, gana ? Math.sin(t * 18) * 0.1 : 0); if (gana) { foco.position.set(x, h + 2.6, 2.2); luz = 3; }
          const ha = juego?.abierto && juego.han.includes(id);
          etiqueta(id, `${f.nombre}${ha ? ' ✓' : juego && juego.suma[id] !== null && st.fase !== 'resultado' ? ` ${juego.suma[id]}` : ''}`, donde.set(x, h + 1.5, 0.75), { color: f.color, clase: gana ? 'mal' : ha ? 'gana' : '' });
          if (n && st.fase !== 'resultado') etiqueta(`n${id}`, String(n), donde.set(x, h + 1.95, 0.75), { clase: gana ? 'numero mal' : 'numero' });
          if (st.resultado?.lista.find((r) => r.id === id)?.puesto === 1) celebra(f.g, t, i);
        });
        foco.intensity += (luz - foco.intensity) * (1 - Math.exp(-dt * 6));
      },
    };
  },

  trola(k) {
    const { T, grupo, ids, gente, etiqueta, donde } = k;
    const n = ids.length; const w = Math.max(11, n * 1.2 + 2.4); const esc = escenarios.trola({ ...k, w });
    // Dos trampillas: verdad a la izquierda, trola a la derecha. La que falla se abre.
    const lado = w / 2 - 0.35; const COL = ['#2f9a4a', '#c4182a'];
    grupo.add(pieza(T, (b) => { b.con('terciopelo', () => { b.caja('#3a0812', [0, -0.52, 2.45], [w + 0.4, 0.5, 0.2]); b.caja('#3a0812', [0, -0.52, 0.15], [0.3, 0.52, 4.6]); for (const s of [-1, 1]) b.caja('#3a0812', [s * (w / 2 + 0.1), -0.52, 0.15], [0.2, 0.52, 4.6]); }); b.losa('#0a0205', [0, -0.545, 0.1], [w, 0.01, 4.5]); }));
    const suelos = [0, 1].map((i) => { const map = letra(T, 1024, 768, (x) => { x.fillStyle = COL[i]; x.fillRect(0, 0, 1024, 768); x.fillStyle = 'rgba(255,255,255,.1)'; for (let j = 0; j < 12; j += 2) x.fillRect(j * 86, 0, 86, 768); x.strokeStyle = '#ffe08a'; x.lineWidth = 26; x.strokeRect(20, 20, 984, 728); x.fillStyle = '#fff6e1'; x.font = '190px Shrikhand, serif'; x.fillText(i ? 'Trola' : 'Verdad', 512, 610, 880); }); const eje = new T.Group(); eje.position.set((i ? 1 : -1) * (lado + 0.2), -0.02, 0.15); const m = new T.Mesh(new T.BoxGeometry(lado, 0.08, 4.4), new T.MeshStandardMaterial({ map, roughness: 0.6 })); m.position.x = (i ? -1 : 1) * lado / 2; m.receiveShadow = m.castShadow = true; eje.add(m); grupo.add(eje); return { eje, m, abre: 0 }; });
    const pos = ids.map((_, i) => ({ x: ((i - (n - 1) / 2) * Math.min(1.25, (w - 2) / n)), z: 1.3, y: 0, v: 0 })); let ronda = 0; let cerrada = 0;
    return {
      esc, vista: { mira: [0, 1.95, 0], dir: [0, 0.3, 1], w: w + 0.3, t: 6.3 },
      pinta({ st, juego, t, dt }) {
        if (juego && juego.ronda !== ronda) { ronda = juego.ronda; cerrada = 0; }
        const sabe = juego && juego.verdad !== null && st.fase !== 'resultado'; if (sabe) cerrada += dt; const mala = sabe ? (juego.verdad ? 1 : 0) : -1;
        suelos.forEach((s, i) => { s.abre += ((i === mala && cerrada > 1.15 && cerrada < 3 ? 1 : 0) - s.abre) * (1 - Math.exp(-dt * (i === mala ? 11 : 6))); s.eje.rotation.z = (i ? 1 : -1) * s.abre * 1.45; s.m.material.emissive ??= new T.Color(); s.m.material.emissive.set(sabe && i !== mala ? '#2f6a2a' : '#000000'); });
        const van = [[], []]; if (sabe) for (const id of ids) if (juego.dicho?.[id] !== undefined) van[juego.dicho[id] ? 0 : 1].push(id);
        ids.forEach((id, i) => {
          const f = gente.get(id); const p = pos[i]; let mx = (i - (n - 1) / 2) * Math.min(1.25, (w - 2) / n), mz = 1.3; let bien = null;
          if (sabe && juego.dicho?.[id] !== undefined) { const l = juego.dicho[id] ? 0 : 1; const g = van[l]; const k2 = g.indexOf(id); const pf = Math.ceil(g.length / 2) || 1; const fila = Math.floor(k2 / pf); const hay = fila ? g.length - pf : Math.min(pf, g.length); mx = (l ? 1 : -1) * (lado / 2 + 0.2) + (k2 % pf - (hay - 1) / 2) * Math.min(1.05, (lado - 0.6) / hay); mz = -0.6 + fila * 1.25; bien = l !== mala; }
          p.x += (mx - p.x) * (1 - Math.exp(-dt * 7)); p.z += (mz - p.z) * (1 - Math.exp(-dt * 7));
          if (bien === false && cerrada > 1.2 && cerrada < 3) { p.v -= dt * 14; p.y += p.v * dt; } else if (p.y < -0.05) { p.y = cerrada ? -9 : 2.4; p.v = 0; if (!sabe) p.y = 1.6; } else { p.y = Math.max(0, p.y - dt * 5); p.v = 0; }
          f.g.visible = p.y > -4; f.g.position.set(p.x, p.y + (Math.abs(mx - p.x) > 0.15 ? Math.abs(Math.sin(t * 14)) * 0.16 : 0), p.z); f.g.scale.setScalar(1); f.g.rotation.set(0, 0, p.y < -0.1 ? Math.sin(t * 20) * 0.5 : 0);
          const ha = juego?.abierto && juego.han.includes(id);
          if (f.g.visible && p.y > -0.4) etiqueta(id, `${f.nombre}${ha ? ' ✓' : ''}`, donde.set(p.x, p.y + 1.42, p.z), { color: f.color, clase: bien === false ? 'mal' : bien || ha ? 'gana' : '' });
          if (st.resultado?.lista.find((r) => r.id === id)?.puesto === 1) celebra(f.g, t, i);
        });
      },
      quita() { for (const { g } of gente.values()) g.visible = true; },
    };
  },

  topos(k) {
    const { T, grupo, ids, gente, etiqueta, donde } = k;
    const sitios = filas(ids.length, 1.3); const w = Math.max(9.4, ids.length * 1.3 + 1);
    const esc = escenarios.topos({ ...k, w }); const chase = tarima(k, w / 2 + 0.3, 3.1, 0, 'tablas', '#b08a5e');
    // Doce cubas en tres gradas; por ellas asoman las uvas.
    const cuba = (i) => [((i % 4) - 1.5) * 1.95, 1.0 + (2 - Math.floor(i / 4)) * 0.78, -0.35 - (2 - Math.floor(i / 4)) * 0.72];
    grupo.add(pieza(T, (b) => { b.con('madera', () => { for (let f = 0; f < 3; f++) { const [, y, z] = cuba(f * 4); b.caja('#7a4a2a', [0, 0, z], [8.2, y - 0.45, 0.86]); } for (let i = 0; i < 12; i++) { const [x, y, z] = cuba(i); b.torno('#a8683a', [x, y - 0.5, z], [[0, 0], [0.46, 0], [0.56, 0.25], [0.52, 0.5], [0.46, 0.5], [0.46, 0.36], [0, 0.36]], { n: 26 }); } }); for (let i = 0; i < 12; i++) { const [x, y, z] = cuba(i); for (const h of [-0.38, -0.12]) b.toro('#4a4248', [x, y + h, z], [0.545, 0.02], [Math.PI / 2, 0, 0]); } }));
    const cosas = Array.from({ length: 12 }, (_, i) => { const [x, y, z] = cuba(i); const g = new T.Group(); g.position.set(x, y, z); const u = racimo(T, '#8fbf2e'), o = racimo(T, '#f2b81f'), c = pieza(T, (b) => { for (let j = 0; j < 6; j++) b.esf('#2a2226', [Math.sin(j * 2.1) * 0.14, Math.cos(j * 1.7) * 0.12, Math.cos(j * 2.1) * 0.12], [0.2, 0.17, 0.18], [j, j, 0]); }); for (const m of [u, o, c]) { m.scale.setScalar(1.5); g.add(m); } grupo.add(g); return { g, m: { uva: u, oro: o, carbon: c }, y }; });
    const bota = ids.map(() => 0), antes = ids.map(() => null); const pulpa = trozos(k, 200, '#a6cc38', 0.06);
    return {
      esc, vista: { mira: [0, 1.95, -0.2], dir: [0, 0.3, 1], w: w + 0.2, t: 6 },
      pinta({ st, juego, ms, t, dt }) {
        chase(t, 4);
        cosas.forEach((o, en) => {
          const c = juego?.cosas.find((q) => q.en === en && ms > q.t - 80 && ms < q.t + q.dura + 160); const muestra2 = !juego && Math.sin(t * 2 + en * 1.9) > 0.5;
          o.g.visible = Boolean(c) || muestra2; if (!o.g.visible) return; const que = c?.que ?? (en % 5 ? 'uva' : 'oro'); for (const [q, m] of Object.entries(o.m)) m.visible = q === que;
          const a = c ? Math.min(clamp((ms - c.t + 80) / 160), clamp((c.t + c.dura + 160 - ms) / 160)) : clamp((Math.sin(t * 2 + en * 1.9) - 0.5) * 4); o.g.position.y = o.y - 0.5 + a * 0.85; o.g.rotation.y = t * (que === 'oro' ? 5 : 1.5) + en;
        });
        ids.forEach((id, i) => {
          const f = gente.get(id); const [x] = sitios[i]; const u = juego?.ultima[id]; if (u && u.k !== antes[i]) { antes[i] = u.k; bota[i] = 1; const c = juego.cosas[u.k]; if (c.que !== 'carbon') { const [cx, cy, cz] = cuba(c.en); pulpa.suelta(cx, cy + 0.5, cz + 0.2, 6, 3); } } bota[i] = Math.max(0, bota[i] - dt * 3.4);
          f.g.position.set(x, Math.sin(bota[i] * Math.PI) * 0.35, 1.9); f.g.scale.setScalar(0.92); f.g.rotation.set(0, 0, u?.que === 'carbon' ? Math.sin(bota[i] * 24) * 0.25 : 0);
          etiqueta(id, `${f.nombre}${juego ? ` ${juego.suma[id] ?? 0}` : ''}`, donde.set(x, 1.3, 1.9), { color: f.color, clase: bota[i] && u?.que === 'carbon' ? 'mal' : bota[i] ? 'gana' : '' });
          if (st.resultado?.lista.find((r) => r.id === id)?.puesto === 1) celebra(f.g, t, i);
        });
        pulpa.mueve(dt);
      },
    };
  },
};
