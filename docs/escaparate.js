// La sala: cada juego tiene su objeto en 3D girando sobre una plataforma.
// Un único lienzo cubre la parrilla y pinta cada objeto en el hueco de su ficha.
import { createRenderer, fade, forgetSkins, lights, loadThree, mirror, plinth, prop, studio, floorDisc } from './tres.js';

export function scene(T, env, id) {
  const s = new T.Scene();
  s.environment = env;
  lights(T, s, { size: 3.4, map: 1024 });
  const root = new T.Group();
  const base = plinth(T, 1.62);
  const thing = prop(T, id);
  const turn = new T.Group();
  turn.position.y = 0.31;
  turn.add(thing);
  root.add(base, turn);
  const floor = floorDisc(T, 3.1);
  s.add(root, floor);
  const camera = new T.PerspectiveCamera(24, 1, 0.1, 60);
  return { s, root, base, thing, turn, floor, camera, fast: 1, want: 1, phase: Math.random() * 6 };
}
export function aim(v, ratio) {
  v.camera.aspect = ratio;
  const far = 9.4 * Math.max(1, 1.12 / ratio);
  v.camera.position.set(0, 1.35 + far * 0.24, far);
  v.camera.lookAt(0, 1.18, 0);
  v.camera.updateProjectionMatrix();
}

export async function createShowcase(canvas, grid) {
  const T = await loadThree();
  const renderer = createRenderer(T, canvas);
  const env = studio(T, renderer);
  const soften = fade(T, renderer);
  const views = new Map();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame = 0;
  let before = performance.now();
  let running = true;

  function loop(now) {
    frame = running ? requestAnimationFrame(loop) : 0;
    const dt = Math.min((now - before) / 1000, 0.05);
    before = now;
    const box = grid.getBoundingClientRect();
    if (!box.width || document.hidden) return;
    const px = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(box.width * px) || canvas.height !== Math.round(box.height * px)) {
      renderer.setPixelRatio(px);
      renderer.setSize(box.width, box.height, false);
    }
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    const t = now / 1000;
    for (const slot of grid.querySelectorAll('[data-prop]')) {
      const id = slot.dataset.prop;
      if (!views.has(id)) views.set(id, scene(T, env, id));
      const v = views.get(id);
      const r = slot.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const y = box.bottom - r.bottom;
      renderer.setViewport(r.left - box.left, y, r.width, r.height);
      renderer.setScissor(r.left - box.left, y, r.width, r.height);
      aim(v, r.width / r.height);
      v.want = slot.closest('article')?.matches(':hover') ? 2.6 : 1;
      v.fast += (v.want - v.fast) * Math.min(1, dt * 4);
      v.phase += dt * v.fast * 0.7;
      // Lo que tiene cara se balancea; lo demás da la vuelta entera.
      if (!calm) v.turn.rotation.y = v.thing.userData.sway ? Math.sin(v.phase) * v.thing.userData.sway : v.phase * 0.6;
      v.thing.userData.tick?.(calm ? 0 : dt * v.fast);
      v.base.userData.chase(t, 2 + v.fast);
      mirror(T, renderer, v.s, v.root, v.camera, v.floor);
      soften();
    }
  }
  frame = requestAnimationFrame(loop);
  return {
    destroy() { running = false; cancelAnimationFrame(frame); forgetSkins(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
