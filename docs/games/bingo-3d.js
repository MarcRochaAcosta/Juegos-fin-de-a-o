// El plató del bingo: bombo en 3D y bola que sale volando hacia la cámara.
import { BALL, DRUM, ballSkin, colorOf, createRenderer, drum, drumPhysics, fade, floorDisc, forgetSkins, lights, loadThree, mirror, plinth, studio } from '../tres.js';

const FLY = 1150;
const out = (t) => 1 - (1 - t) ** 4;
const clamp = (t) => Math.min(1, Math.max(0, t));

export async function createDrumStage(canvas, anchor, { onHit, onLand }) {
  const T = await loadThree();
  const renderer = createRenderer(T, canvas);
  const scene = new T.Scene();
  scene.environment = studio(T, renderer);
  const key = lights(T, scene, { size: 4.6, map: 2048 });
  key.intensity *= 0.62;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const root = new T.Group();
  const base = plinth(T, 2.35);
  const machine = drum(T);
  machine.position.y = 2.37;
  root.add(base, machine);
  const floor = floorDisc(T, 4.6);
  const world = new T.Group(); // coloca el conjunto en la mitad izquierda
  world.add(root, floor);
  scene.add(world);
  const balls = drumPhysics(T, machine, { onHit });
  const camera = new T.PerspectiveCamera(28, 1, 0.1, 80);
  const soften = fade(T, renderer);

  const geo = new T.SphereGeometry(1, 72, 48);
  let hero = null; // bola grande: { mesh, from, began, gone }
  let leaving = null;
  let size = [0, 0];
  let frame = 0;
  let before = performance.now();
  let shake = 0;
  let mad = 0; // cuánto dura la bola loca
  let alive = true;
  const home = new T.Vector3();
  let homeR = 1;
  const v = new T.Vector3();

  function fit() {
    const w = canvas.clientWidth;
    const t = canvas.clientHeight;
    if (!w || !t) return false;
    if (size[0] !== w || size[1] !== t) {
      size = [w, t];
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.setSize(w, t, false);
      camera.aspect = w / t;
      camera.updateProjectionMatrix();
    }
    const half = Math.tan((camera.fov * Math.PI) / 360);
    // Que quepan el bombo a lo alto y su plataforma en media pantalla.
    const dist = Math.max(5.6 / (2 * half), 5.3 / (half * camera.aspect));
    camera.position.set(0, 3.3, dist);
    camera.lookAt(0, 1.22, 0);
    camera.updateMatrixWorld();
    world.position.x = -half * camera.aspect * dist * 0.5;
    key.target.position.set(world.position.x, 1.5, 0); key.target.updateMatrixWorld();
    // El hueco del texto decide dónde se para la bola.
    const a = anchor.getBoundingClientRect();
    const c = canvas.getBoundingClientRect();
    v.set(((a.left + a.width / 2 - c.left) / w) * 2 - 1, 1 - ((a.top + a.height / 2 - c.top) / t) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    const reach = dist * 0.72;
    home.copy(camera.position).addScaledVector(v, reach);
    homeR = ((Math.min(a.height, a.width) * 0.45) / t) * 2 * half * reach;
    return true;
  }

  const p0 = new T.Vector3(), p1 = new T.Vector3(), p2 = new T.Vector3();
  function moveHero(now) {
    if (leaving) {
      const t = (now - leaving.began) / 340;
      if (t >= 1) { scene.remove(leaving.mesh); leaving = null; } else {
        // Se encoge rodando, para dejar sitio a la siguiente.
        leaving.mesh.position.set(leaving.at.x + t * 0.7, leaving.at.y, leaving.at.z);
        leaving.mesh.scale.setScalar(leaving.size * (1 - t * t));
        leaving.mesh.rotation.z -= 0.14;
      }
    }
    if (!hero) return;
    const { mesh } = hero;
    const t = calm ? 1 : (now - hero.began) / FLY;
    const tray = p0.set(world.position.x, 2.37 - DRUM - 0.12, 0.12);
    if (t < 0.3) { // cae del bombo a la bandeja y rebota
      const k = t / 0.3;
      mesh.position.copy(tray); mesh.position.y += Math.abs(Math.cos(k * Math.PI * 1.5)) * 0.42 * (1 - k * 0.8);
      mesh.scale.setScalar(BALL);
      mesh.rotation.set(k * 5, 0, k);
    } else {
      const k = clamp((t - 0.3) / 0.7);
      const e = k * k * (3 - 2 * k) * 0.35 + out(k) * 0.65;
      p1.set((tray.x + home.x) / 2, home.y + 1.7, Math.max(home.z, 2) + 0.8);
      p2.copy(tray).multiplyScalar((1 - e) ** 2).addScaledVector(p1, 2 * e * (1 - e)).addScaledVector(home, e * e);
      mesh.position.copy(p2);
      mesh.scale.setScalar(BALL + (homeR - BALL) * e);
      mesh.lookAt(camera.position);
      const idle = (now - hero.began) / 1000;
      mesh.rotateY((1 - out(k)) * 9 + (k === 1 && !calm ? Math.sin(idle * 1.1) * 0.13 : 0));
      mesh.rotateX((1 - out(k)) * -6 + (k === 1 && !calm ? Math.sin(idle * 0.8) * 0.07 : 0));
      if (k === 1 && !hero.landed) { hero.landed = true; onLand?.(); shake = Math.max(shake, 0.6); }
    }
  }

  function loop(now) {
    if (!alive) return;
    frame = requestAnimationFrame(loop);
    const dt = Math.min((now - before) / 1000, 0.05);
    before = now;
    if (!fit()) return;
    balls.update(dt);
    if (!calm) machine.userData.cage.rotation.x += balls.speed * dt;
    moveHero(now);
    shake = Math.max(0, shake - dt * 2.4);
    mad = Math.max(0, mad - dt);
    const s = calm ? 0 : shake * 0.05 + Math.min(1, balls.speed / 4) * 0.006;
    camera.position.x += Math.sin(now * 0.09) * s; camera.position.y += Math.cos(now * 0.11) * s;
    if (mad > 0 && !calm) key.color.setHSL((now / 420) % 1, 0.9, 0.62); else key.color.set('#ffeccb');
    base.userData.chase(now / 1000, mad ? 14 : 2.6 + balls.speed * 1.6);
    renderer.clear();
    if (hero) hero.mesh.visible = false;
    if (leaving) leaving.mesh.visible = false;
    mirror(T, renderer, scene, root, camera, floor);
    soften();
    // La bola va aparte para que nada la difumine ni se refleje.
    world.visible = false;
    if (hero) hero.mesh.visible = true;
    if (leaving) leaving.mesh.visible = true;
    if (hero || leaving) { renderer.clearDepth(); renderer.render(scene, camera); }
    world.visible = true;
  }
  frame = requestAnimationFrame(loop);

  function clearHero() {
    if (!hero) return;
    if (leaving) scene.remove(leaving.mesh);
    leaving = { mesh: hero.mesh, at: hero.mesh.position.clone(), size: hero.mesh.scale.x, began: performance.now() };
    hero = null;
  }

  return {
    setBalls: (list) => balls.set(list),
    spin(on) { balls.spin(on && !calm ? 3.5 : 0); if (on) clearHero(); },
    show(ball, animate) {
      if (!ball) return clearHero();
      if (hero?.id === ball.id) return;
      clearHero();
      const crazy = ball.kind === 'crazy';
      const mesh = new T.Mesh(geo, ballSkin(T, ball.emoji, crazy ? '#ffb400' : colorOf(ball.emoji), true));
      mesh.material.emissive.set('#ffffff');
      mesh.material.emissiveMap = mesh.material.map;
      mesh.material.emissiveIntensity = 0.3;
      scene.add(mesh);
      hero = { id: ball.id, mesh, began: performance.now() - (animate ? 0 : FLY), landed: !animate };
      if (animate && crazy) { mad = 3.2; shake = 1.6; }
    },
    destroy() { alive = false; cancelAnimationFrame(frame); forgetSkins(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
