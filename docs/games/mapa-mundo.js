// Monta el mundo entero: terreno, camino, casillas, decorado, luz de atardecer y noche.
import { glowTexture } from '../tres.js';
import { crearDecorado } from './mapa-decorado.js';
import { olvidarFiguras } from './mapa-figuras.js';
import { ARTE, olvidarArte, olvidarEscaneados } from './mapa-material.js';
import { crearCamino, crearCasillas, crearCielo, crearHierba, crearIsla, crearMar, crearVia } from './mapa-terreno.js';

const mix = (a, b, k) => a + (b - a) * k;

export function crearMundo(T, renderer, mapa) {
  const s = new T.Scene();
  const camino = crearCamino(T, mapa.length);
  const cielo = crearCielo(T), mar = crearMar(T, camino);
  cielo.userData.u.hondo.value = 0.34;
  const { g: discos, sitios } = crearCasillas(T, camino, mapa);
  const deco = crearDecorado(T, camino, mapa);
  s.add(cielo, mar, crearIsla(T, camino), crearVia(T, camino), crearHierba(T, camino), discos, deco.g);
  s.fog = new T.Fog('#7a3a72', 46, 120);
  s.environment = ARTE.env;

  const sol = new T.DirectionalLight('#ffd9a8', 1.6); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.03; sol.shadow.radius = 4;
  const bola = new T.HemisphereLight('#ffd6e8', '#7a4a3a', 0.55);
  const contra = new T.DirectionalLight('#ff7a9a', 0.5); contra.position.set(14, 8, -16);
  s.add(sol, sol.target, bola, contra);
  let reflejo = -1; let radio = 0; let noche = 0; let brillo = 1;
  const a = new T.Color(), b = new T.Color();

  // Fuegos artificiales sobre la avenida
  const N = 7, P = 70; const fuegos = Array.from({ length: N }, (_, i) => {
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(P * 3), 3));
    const m = new T.Points(geo, new T.PointsMaterial({ color: ['#ffe14d', '#ff5f8e', '#6fe0ff', '#8fff9a', '#ff9a3c', '#c98fff', '#ffffff'][i], size: 0.3, map: glowTexture(T), transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false })); m.visible = false; m.frustumCulled = false; s.add(m); return m;
  });

  return {
    s, camino, sitios, deco,
    // centro: qué se está mirando; ancho: medio lado de la zona con sombras.
    tick(t, dt, { centro = [0, 2, 0], ancho = 19, noche: quiere = 0, apagon = false, salta = null, fuegos: fiesta = false } = {}) {
      noche += (quiere - noche) * Math.min(1, dt * 0.7); brillo += ((apagon ? 0 : 1) - brillo) * Math.min(1, dt * 7);
      const luz = mix(0.05, 1, brillo);
      cielo.userData.u.noche.value = Math.max(noche, 1 - brillo); cielo.userData.u.t.value = t; ARTE.tiempo.value = t;
      const aire = mix(1, 0.34, noche) * mix(0.12, 1, brillo); if (Math.abs(aire - reflejo) > 0.004) { reflejo = aire; for (const m of ARTE.mats) m.envMapIntensity = aire * (m.userData.env ?? 0.55); }
      s.fog.color.copy(a.set('#8a4a7c').lerp(b.set('#2a1650'), noche));
      sol.color.copy(a.set('#ffd3a0').lerp(b.set('#b9c4ff'), noche)); sol.intensity = mix(1.55, 0.4, noche) * luz;
      bola.intensity = mix(0.16, 0.26, noche) * mix(0.12, 1, brillo); bola.color.copy(a.set('#ffdcea').lerp(b.set('#a9a4ff'), noche)); contra.intensity = 0.35 * luz;
      mar.material.color.copy(a.set('#0f5570').lerp(b.set('#0a1e4a'), noche)).multiplyScalar(mix(0.2, 1, brillo)); mar.userData.claro.copy(a.set('#3fa7a6').lerp(b.set('#1d5a86'), noche)).multiplyScalar(mix(0.2, 1, brillo));
      if (radio !== ancho) { radio = ancho; const k = sol.shadow.camera; k.left = k.bottom = -ancho; k.right = k.top = ancho; k.near = 1; k.far = 80; k.updateProjectionMatrix(); }
      // Se mueve a saltitos para que las sombras no tiemblen.
      const p = (radio * 2) / 2048 * 24; const [x, y, z] = centro.map((v) => Math.round(v / p) * p);
      sol.target.position.set(x, y, z); sol.position.set(x - 15, y + 24, z + 17);
      mar.userData.tick(t); deco.tick(t, dt, { brillo, noche, salta });
      fuegos.forEach((m, i) => {
        m.visible = fiesta; if (!fiesta) return;
        const ciclo = 1.9, k = ((t + i * 0.63) % ciclo) / ciclo, n = Math.floor((t + i * 0.63) / ciclo) * 7 + i; const r = (j) => { const q = Math.sin(n * 12.9898 + j * 78.233) * 43758.5453; return q - Math.floor(q); };
        const cx = 4 + r(1) * 15, cy = 10 + r(2) * 4.5, cz = -13 - r(3) * 4; const pos = m.geometry.attributes.position; const e = 1 - (1 - k) ** 3;
        for (let j = 0; j < P; j++) { const u = (j + 0.5) / P * 2 - 1, f = j * 2.39996, q = Math.sqrt(1 - u * u); const R = 2.6 + r(4) * 1.4; pos.setXYZ(j, cx + Math.cos(f) * q * R * e, cy + u * R * e - k * k * 1.3, cz + Math.sin(f) * q * R * e); }
        pos.needsUpdate = true; m.material.opacity = (1 - k) ** 1.2; m.material.size = 0.55 + 0.6 * (1 - k);
      });
    },
    // Los minijuegos comparten materiales: al volver hay que ponerles otra vez la luz del mapa.
    refresca() { reflejo = -1; },
    olvidar() { olvidarFiguras(); olvidarEscaneados(); s.traverse((o) => { o.geometry?.dispose?.(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); olvidarArte(); },
  };
}
