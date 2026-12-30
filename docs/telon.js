// El telón: terciopelo dibujado con un shader. Se abre al entrar en la sala.
const FRAG = `
precision highp float;
uniform vec2 R; uniform float T, O, EDGE, VAL, SWAGS, PX;
const float PI = 3.14159;
float cloth(float a, float y) {
  a += sin(y * 2.3 + a * .31) * .35 + sin(T * .55 + a * .4 + y * 2.) * .16;
  return sin(a) * .62 + sin(a * 2.17 + 1.3) * .2 + sin(a * .43 + T * .22) * .32;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y);
  vec2 u = p / R;
  float side = step(.5, u.x);
  float x = mix(u.x, 1. - u.x, side);
  // La parte de abajo se retrasa un poco al abrir, como la tela de verdad.
  float o = clamp(O * 1.35 - .35 * u.y, 0., 1.); o = o * o * (3. - 2. * o);
  float tie = .62 + .6 * pow(abs(u.y - .66) / .66, 1.5);
  float w = mix(.504, EDGE * tie, o);
  float s = x / max(w, .0001);
  float n = R.x * .5 / (86. * PX) * PI * 2.;
  float a = s * n * mix(1., .34, o) + side * 1.7;
  float e = .05;
  float hgt = cloth(a, u.y), dh = (cloth(a + e, u.y) - hgt) / e;
  vec3 nn = normalize(vec3(-dh * mix(.95, 1.5, o), .06, 1.));
  float dif = max(dot(nn, normalize(vec3(.42 - side * .84, .5, .82))), 0.);
  float occ = .1 + .9 * smoothstep(-1.1, .7, hgt);
  vec2 q = (u - vec2(.5, .4)) * vec2(R.x / R.y, 1.);
  float spot = mix(.2 + 1.05 * exp(-dot(q, q) * 2.1), .5, o * .7);
  float sheen = pow(1. - nn.z, 1.6);
  vec3 col = vec3(.62, .022, .075) * (.05 + dif * occ * spot * 1.25) + vec3(1., .2, .24) * sheen * occ * spot * .34;
  float al = 1. - smoothstep(w - 1.2 / R.x, w + .6 / R.x, x);
  float trim = smoothstep(w - 9. * PX / R.x, w - 8. * PX / R.x, x) * step(.001, w);
  vec3 gold = mix(vec3(.45, .22, .04), vec3(1., .8, .36), dif * occ) * (.35 + spot * .8);
  col = mix(col, gold, trim * .92);
  // Bambalina de arriba, en ondas y con flecos dorados
  float f = fract(u.x * SWAGS), bell = sin(f * PI);
  float low = VAL * (.62 + .38 * bell);
  float under = p.y - low;
  col *= mix(.3, 1., smoothstep(0., 46. * PX, under));
  float arc = p.y / low * 11. - bell * 3.2;
  float vh = sin(arc), vd = cos(arc);
  float vl = .16 + .84 * smoothstep(-1., 1., vh * .5 + vd * .6 + .1);
  vec3 vcol = vec3(.66, .03, .085) * vl * (.5 + .6 * bell) + vec3(1., .3, .3) * pow(max(vd, 0.), 6.) * .1;
  float fr = smoothstep(-13. * PX, -12. * PX, under);
  float thread = .55 + .45 * sin(p.x / PX * 1.9 + sin(p.x * .3) * 2.);
  vcol = mix(vcol, vec3(1., .77, .34) * (.42 + .5 * thread) * (.75 + .35 * bell), fr);
  float va = 1. - smoothstep(-.8, .8, under + (1. - thread) * 4. * PX * step(-5. * PX, under));
  col = mix(col, vcol, va); al = max(al, va);
  gl_FragColor = vec4(pow(col, vec3(.86)) * al, al);
}`;

export function createCurtain(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let open = 0;
  let goal = 0;
  let from = 0;
  let began = 0;
  let frame = 0;
  let last = 0;
  let quietAt = Infinity; // a partir de aquí la tela se queda quieta (batería)
  if (!gl) {
    canvas.classList.add('flat');
    return { open(v) { canvas.classList.toggle('is-open', v); } };
  }

  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }'));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(['R', 'T', 'O', 'EDGE', 'VAL', 'SWAGS', 'PX'].map((n) => [n, gl.getUniformLocation(prog, n)]));

  function draw(now) {
    const w = innerWidth;
    const hgt = innerHeight;
    const px = Math.min(devicePixelRatio || 1, 1.5);
    if (canvas.width !== Math.round(w * px) || canvas.height !== Math.round(hgt * px)) {
      canvas.width = Math.round(w * px); canvas.height = Math.round(hgt * px);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    const wide = w >= 1000;
    gl.uniform2f(at.R, canvas.width, canvas.height);
    gl.uniform1f(at.T, now / 1000);
    gl.uniform1f(at.O, open);
    gl.uniform1f(at.EDGE, wide ? 0.052 : 0);
    gl.uniform1f(at.VAL, parseFloat(getComputedStyle(canvas).getPropertyValue('--valance')) * px || 40 * px);
    gl.uniform1f(at.SWAGS, Math.max(3, Math.round(w / 210)));
    gl.uniform1f(at.PX, px);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function loop(now) {
    frame = 0;
    const t = calm ? 1 : Math.min(1, (now - began) / 1700);
    open = from + (goal - from) * (1 - (1 - t) ** 3);
    if (t < 1 || now - last > 32) { draw(now); last = now; }
    if (t < 1 || (now < quietAt && !calm)) wake();
  }
  function wake() { frame ||= requestAnimationFrame(loop); }
  addEventListener('resize', wake);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); canvas.classList.add('flat'); canvas.classList.toggle('is-open', goal === 1); });
  wake();

  return {
    open(value) {
      if (goal === Number(value)) return;
      from = open; goal = Number(value); began = performance.now();
      quietAt = value && innerWidth < 1000 ? began + 2200 : Infinity;
      wake();
    },
  };
}
