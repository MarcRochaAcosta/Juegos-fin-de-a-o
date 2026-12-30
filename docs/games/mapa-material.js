// Materiales realistas del mapa: texturas, luz de cielo y objetos escaneados.
// Todo viene de Poly Haven (CC0), encogido y empaquetado en la carpeta «arte».
const RAIZ = new URL('./arte/', import.meta.url);
const LADO = 512;

// Cómo se usa cada textura: tamaño de la baldosa, fuerza del color, del relieve y rugosidad.
const AJUSTE = {
  liso: [0.7, 0.55, 0.35, 0.5], tela: [0.5, 0.9, 0.8, 0.9], lana: [0.4, 1, 1.1, 1], pelo: [0.35, 1, 1.2, 1], madera: [0.8, 1, 0.9, 0.62], yeso: [1.4, 0.28, 0.7, 0.95],
  teja: [0.9, 1, 1.5, 0.85], piedra: [1.15, 1.05, 1.3, 0.95], sillar: [1.3, 1, 1.1, 0.92], ladrillo: [0.95, 1, 1.1, 0.92], corteza: [0.5, 1, 1.5, 1], cesped: [2.1, 1, 1.1, 1],
  arena: [1.7, 0.8, 1, 1], roca: [2.4, 1, 1.4, 0.95], nieve: [2.6, 0.5, 1, 0.7], asfalto: [1.3, 0.9, 1, 0.9], panot: [1.25, 1, 1, 0.75], marmol: [1.5, 0.55, 0.5, 0.4], adoquin: [1.3, 1, 1.4, 0.85],
  tablas: [1.0, 1, 1.3, 0.85], tierra: [1.8, 1, 1.2, 1], terciopelo: [0.6, 0.7, 0.8, 0.85], acantilado: [3.0, 1, 1.5, 0.95], vaquero: [0.45, 1, 1, 0.95], punto: [0.4, 1, 1.2, 1],
};

export let ARTE = null;
export const CAPA = {};

const imagen = (u) => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error(`No se ha podido cargar ${u}`)); i.src = new URL(u, RAIZ); });
const binario = async (u) => { const r = await fetch(new URL(u, RAIZ)); if (!r.ok) throw new Error(`No se ha podido cargar ${u}`); return r.arrayBuffer(); };

async function tira(T, u, capas) {
  const i = await imagen(u); const c = document.createElement('canvas'); c.width = LADO; c.height = LADO; const x = c.getContext('2d', { willReadFrequently: true });
  const datos = new Uint8Array(LADO * LADO * 4 * capas);
  for (let k = 0; k < capas; k++) { x.drawImage(i, 0, k * LADO, LADO, LADO, 0, 0, LADO, LADO); datos.set(x.getImageData(0, 0, LADO, LADO).data, k * LADO * LADO * 4); }
  const t = new T.DataArrayTexture(datos, LADO, LADO, capas);
  t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true;
  return t;
}

// La luz del cielo de verdad, girada para que el sol entre por delante a la izquierda.
function luzCielo(T, renderer, buf) {
  const e = new Uint8Array(buf), W = 512, H = 256; const d = new Float32Array(W * H * 4); const gira = 262;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const o = ((H - 1 - j) * W + ((i + gira) % W)) * 4, k = (j * W + i) * 4; const f = e[o + 3] ? 2 ** (e[o + 3] - 136) : 0;
    for (let c = 0; c < 3; c++) d[k + c] = Math.min(24, e[o + c] * f); d[k + 3] = 1;
  }
  const t = new T.DataTexture(d, W, H, T.RGBAFormat, T.FloatType, T.EquirectangularReflectionMapping, T.RepeatWrapping, T.ClampToEdgeWrapping, T.LinearFilter, T.LinearFilter); t.needsUpdate = true;
  const p = new T.PMREMGenerator(renderer); const env = p.fromEquirectangular(t).texture; p.dispose(); t.dispose();
  return env;
}

// Sombra suave con cinco lecturas en vez de dieciséis: en una gráfica modesta se nota mucho.
function sombraLigera(T) {
  const k = 'shadowmap_pars_fragment', s = T.ShaderChunk[k]; const a = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a); if (a < 0 || b < 0 || s.includes('giroS')) return;
  T.ShaderChunk[k] = `${s.slice(0, a)}#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
    float giroS = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832; vec2 pS = vec2(cos(giroS), sin(giroS)) * 1.7 / shadowMapSize; vec2 qS = vec2(-pS.y, pS.x); vec2 uS = shadowCoord.xy;
    shadow = (texture2DCompare(shadowMap, uS + pS, shadowCoord.z) + texture2DCompare(shadowMap, uS - pS, shadowCoord.z) + texture2DCompare(shadowMap, uS + qS * 0.6, shadowCoord.z) + texture2DCompare(shadowMap, uS - qS * 0.6, shadowCoord.z) + texture2DCompare(shadowMap, uS, shadowCoord.z)) * 0.2;
  ${s.slice(b)}`;
}
export async function cargarArte(T, renderer) {
  if (ARTE) return ARTE; sombraLigera(T);
  const info = await (await fetch(new URL('capas.json', RAIZ))).json(); info.nombres.forEach((n, i) => { CAPA[n] = i; });
  const n = info.nombres.length;
  const [color, relieve, hojas, cielo, luz, modelos, bin] = await Promise.all([
    tira(T, 'capas-color.webp', n), tira(T, 'capas-relieve.webp', n), imagen('hojas.webp'), imagen('cielo.webp'), binario('luz.bin'),
    fetch(new URL('modelos.json', RAIZ)).then((r) => r.json()), binario('modelos.bin'),
  ]);
  const tex = (i) => { const t = new T.Texture(i); t.encoding = T.sRGBEncoding; t.anisotropy = 2; t.needsUpdate = true; return t; };
  const par = Array.from({ length: n }, (_, i) => new T.Vector4(...AJUSTE[info.nombres[i]]));
  ARTE = { color, relieve, hojas: tex(hojas), cielo: tex(cielo), env: luzCielo(T, renderer, luz), modelos, bin, par, tiempo: { value: 0 }, mats: [], texs: new Map() };
  ARTE.hojas.generateMipmaps = true;
  return ARTE;
}
export function olvidarArte() {
  if (!ARTE) return;
  for (const t of [ARTE.color, ARTE.relieve, ARTE.hojas, ARTE.cielo, ARTE.env, ...ARTE.texs.values()]) t.dispose();
  for (const m of ARTE.mats) m.dispose();
  ARTE = null;
}

const RELIEVE = `
  vec3 conRelieve(vec3 n, vec2 uv, vec2 r) {
    vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(uv), s1 = dFdy(uv);
    vec3 a = cross(q1, n), b = cross(n, q0); vec3 t = a * s0.x + b * s1.x, u = a * s0.y + b * s1.y;
    float d = max(dot(t, t), dot(u, u)); float e = d == 0.0 ? 0.0 : inversesqrt(d);
    return normalize(t * (r.x * e) - u * (r.y * e) + n);
  }`;

// Material de casi todo: el color lo pone cada pieza y la textura, el grano.
export function materialCapas(T, op = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMapIntensity: 0.9, ...op });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { capasC: { value: ARTE.color }, capasR: { value: ARTE.relieve }, ajuste: { value: ARTE.par } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 tx; uniform vec4 ajuste[${ARTE.par.length}]; varying vec2 vT; flat varying float vCapa; flat varying vec4 vAj;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vCapa = tx.z; vAj = ajuste[int(tx.z + 0.5)]; vT = tx.xy / vAj.x;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray capasC; uniform sampler2DArray capasR; varying vec2 vT; flat varying float vCapa; flat varying vec4 vAj; vec4 rel;`)
      .replace('#include <normal_pars_fragment>', `#include <normal_pars_fragment>\n${RELIEVE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        rel = texture(capasR, vec3(vT, vCapa)); vec3 gr = pow(texture(capasC, vec3(vT, vCapa)).rgb * 1.99, vec3(2.2)); diffuseColor.rgb *= mix(vec3(1.0), min(gr, vec3(3.0)), vAj.y);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vAj.w * (0.55 + 0.6 * rel.z), 0.08, 1.0);')
      .replace('#include <normal_fragment_maps>', 'normal = conRelieve(normal, vT, (rel.xy * 2.0 - 1.0) * vAj.z);');
  };
  ARTE.mats.push(m); return m;
}

// El suelo mezcla hasta ocho terrenos; donde hay pendiente, sale la roca.
export const TERRENOS = ['cesped', 'tierra', 'arena', 'panot', 'marmol', 'nieve', 'acantilado', 'asfalto'];
export function materialSuelo(T) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.8 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { capasC: { value: ARTE.color }, capasR: { value: ARTE.relieve } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute vec4 pa; attribute vec4 pb; varying vec4 vA; varying vec4 vB; varying vec3 vP; varying vec3 vN2;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vA = pa; vB = pb; vP = position; vN2 = normal;');
    const A = (n) => AJUSTE[n].map((v) => v.toFixed(3));
    const una = (n, i) => { const [e, , r, w] = A(n); const c = CAPA[n].toFixed(1); return `if (w[${i}] > 0.02) { vec2 u = ${n === 'acantilado' ? 'lado' : 'vP.xz'} / ${e}; vec3 c = texture(capasC, vec3(u, ${c})).rgb; vec4 r = texture(capasR, vec3(u, ${c})); float k = w[${i}] * (0.25 + dot(c, vec3(0.5))); k = k * k * k; suma += k; col += k * pow(c * 1.99, vec3(2.2)); re += k * vec3((r.xy * 2.0 - 1.0) * ${r}, ${w} * (0.6 + 0.5 * r.z)); uvN += k * u; }`; };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray capasC; uniform sampler2DArray capasR; varying vec4 vA; varying vec4 vB; varying vec3 vP; varying vec3 vN2; vec3 re;`)
      .replace('#include <normal_pars_fragment>', `#include <normal_pars_fragment>\n${RELIEVE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float w[8]; for (int i = 0; i < 4; i++) { w[i] = vA[i]; w[i + 4] = vB[i]; }
        vec2 lado = abs(vN2.x) > abs(vN2.z) ? vec2(vP.z, -vP.y) : vec2(vP.x, -vP.y);
        vec3 col = vec3(0.0); re = vec3(0.0); float suma = 0.0001; vec2 uvN = vec2(0.0);
        ${TERRENOS.map(una).join('\n')}
        diffuseColor.rgb *= min(col / suma, vec3(3.0)); re /= suma;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(re.z, 0.1, 1.0);')
      .replace('#include <normal_fragment_maps>', 'normal = conRelieve(normal, vP.xz, re.xy);');
  };
  ARTE.mats.push(m); return m;
}

// Hojas recortadas que se mecen un poco.
export function materialHojas(T) {
  const m = new T.MeshStandardMaterial({ map: ARTE.hojas, vertexColors: true, alphaTest: 0.45, side: T.DoubleSide, roughness: 0.75, envMapIntensity: 0.9 });
  m.onBeforeCompile = (s) => {
    s.uniforms.tiempo = ARTE.tiempo;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n uniform float tiempo;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 sitio = position;
        #ifdef USE_INSTANCING
          sitio += instanceMatrix[3].xyz;
        #endif
        transformed.x += sin(tiempo * 1.6 + sitio.x * 1.7 + sitio.z * 1.3 + sitio.y * 2.0) * 0.018; transformed.z += cos(tiempo * 1.3 + sitio.x * 2.1 + sitio.y) * 0.012;`);
    // La luz llega por los dos lados de la hoja.
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
  };
  ARTE.mats.push(m); return m;
}

/* ---------- Objetos escaneados ---------- */
const textura = (T, n, srgb) => {
  if (!n) return null; if (ARTE.texs.has(n)) return ARTE.texs.get(n);
  const t = new T.Texture(); t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 2; if (srgb) t.encoding = T.sRGBEncoding;
  ARTE.texs.set(n, t); t.lista = imagen(n).then((i) => { t.image = i; t.needsUpdate = true; }).catch(() => {}); return t;
};
const hechos = new Map(); const pintados = new Map();
// Pide ya las imágenes de estos modelos, para que no salgan sin textura la primera vez.
export const precargar = (T, nombres) => { for (const n of nombres) for (const q of ARTE.modelos[n].m) { textura(T, q.a, false); textura(T, q.c, true); textura(T, q.r, false); } };
// `talla` es el lado más largo. Sale apoyado en el suelo y centrado. `tinte` cambia el color.
export function escaneado(T, nombre, talla, { tinte = '#ffffff', brillo = 1, solo = null } = {}) {
  const M = ARTE.modelos[nombre]; const g = new T.Group(); const [ax, ay, az, bx, by, bz] = M.caja; const e = talla / Math.max(bx - ax, by - ay, bz - az);
  M.m.forEach((q, i) => {
    if (q.corta || (solo && !solo.includes(i))) return;
    const k = `${nombre}${i}`; let geo = hechos.get(k);
    if (!geo) {
      geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(ARTE.bin, q.p, q.v * 3), 3)); geo.setAttribute('normal', new T.BufferAttribute(new Int8Array(ARTE.bin, q.n, q.v * 4), 4, true)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(ARTE.bin, q.u, q.v * 2), 2));
      geo.setIndex(new T.BufferAttribute(q.t32 ? new Uint32Array(ARTE.bin, q.x, q.i) : new Uint16Array(ARTE.bin, q.x, q.i), 1)); hechos.set(k, geo); geo.userData.comun = true;
    }
    const arm = textura(T, q.a, false);
    const cual = `${k}${tinte}${brillo}`; let mat = pintados.get(cual);
    if (!mat) { mat = new T.MeshStandardMaterial({ color: tinte, map: textura(T, q.c, true), normalMap: textura(T, q.r, false), roughnessMap: arm, metalnessMap: q.a?.includes('arm') ? arm : null, metalness: q.a?.includes('arm') ? 1 : 0, envMapIntensity: brillo });
    mat.normalScale.set(1, -1); ARTE.mats.push(mat); pintados.set(cual, mat); }
    const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.scale.setScalar(e); m.position.set(-((ax + bx) / 2) * e, -ay * e, -((az + bz) / 2) * e); g.add(m);
  });
  return g;
}
export const olvidarEscaneados = () => { for (const g of hechos.values()) g.dispose(); hechos.clear(); pintados.clear(); };
export const texturasListas = () => Promise.all([...ARTE.texs.values()].map((t) => t.lista));
