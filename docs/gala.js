// El final de la noche: podio con la clasificación general y castigo para quien cierra la tabla.
import { h } from './dom.js';
import { bigParty, party } from './fiesta.js';
import { retrato } from './retrato.js';
import { sound } from './sonido.js';

// {C} es quien ha ganado.
const CASTIGOS = [
  'Chupito de ratafia y brindis sentido en honor a {C}. Sin reírse.',
  'Sirve la próxima ronda a toda la mesa, con el trapo en el brazo.',
  'Dos tragos y una sardana en solitario, hasta que a alguien le dé pena y se sume.',
  'Discurso de Navidad del Rey en 30 segundos. Por cada persona que se ría, un trago.',
  'Dos tragos y recoge los vasos. Los de mañana también.',
  'De rodillas ante {C}: «Ha sido culpa del wifi». Y un trago, por mentir.',
  '«Fum, fum, fum» entera y de pie. Si no se la sabe, dos tragos.',
  'Llama «campeón o campeona» a {C} hasta que se haga de día. Cada olvido, un trago.',
];
const nombres = (l) => (l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`);

export function abreGala(players) {
  const orden = [...players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'es'));
  const puesto = (p) => orden.findIndex((o) => o.score === p.score) + 1;
  const ganan = orden.filter((p) => puesto(p) === 1);
  const peor = orden.at(-1).score;
  const pierden = peor < orden[0].score ? orden.filter((p) => p.score === peor) : [];
  let mazo = [];
  const castigo = () => { if (!mazo.length) mazo = [...CASTIGOS].sort(() => Math.random() - 0.5); return mazo.pop().replaceAll('{C}', nombres(ganan.map((p) => p.name))); };

  const titulo = h('h2', { class: 'letters', 'aria-live': 'polite' }, 'Y la noche es para…');
  const cajon = orden.slice(0, 3).map((p, i) => {
    const r = retrato(p, { entero: true });
    return h('div', { class: `ga-sitio p${i + 1}` }, h('div', { class: 'ga-quien' }, r, h('b', {}, p.name)),
      h('div', { class: 'ga-cajon' }, h('span', { class: 'letters' }, `${puesto(p)}.º`), h('small', {}, `${p.score} ${p.score === 1 ? 'punto' : 'puntos'}`)));
  });
  const resto = h('ol', { class: 'ga-resto' }, orden.slice(3).map((p) => h('li', {}, h('b', { class: 'digits' }, `${puesto(p)}.º`), retrato(p), h('span', {}, p.name), h('em', { class: 'digits' }, String(p.score)))));
  const texto = h('p', { class: 'grande' });
  const pena = h('div', { class: 'ga-castigo', 'aria-live': 'polite' });
  const cierra = () => { vivo = false; removeEventListener('keydown', tecla); caja.remove(); sound.music(null); };
  const tecla = (e) => { if (e.key === 'Escape') cierra(); };
  const caja = h('section', { class: 'gala', role: 'dialog', 'aria-label': 'Podio final' }, h('div', { class: 'ga-rayos', 'aria-hidden': 'true' }), titulo,
    h('div', { class: 'ga-podio' }, cajon[1], cajon[0], cajon[2]), resto, pena,
    h('button', { class: 'quiet ga-cierra', onclick: cierra }, 'Cerrar'));
  let vivo = true;
  addEventListener('keydown', tecla);
  document.body.append(caja);

  const pasa = (ms) => new Promise((r) => { setTimeout(r, ms); });
  (async () => {
    sound.music('nada', 0.4); sound.gong();
    await pasa(2200);
    for (const i of [2, 1]) {
      if (!vivo) return;
      if (!cajon[i]) continue;
      cajon[i].classList.add('sube'); sound.step(i === 2 ? 0 : 3); sound.golpazo();
      setTimeout(() => vivo && sound.firma(orden[i].aspecto?.sonido), 650);
      await pasa(2600);
    }
    if (!vivo) return;
    sound.firma('tambor');
    await pasa(2200);
    if (!vivo) return;
    cajon[0].classList.add('sube'); caja.classList.add('gana');
    cajon.forEach((c, i) => c.querySelector('.retrato').classList.add(`baila-${orden[i].aspecto?.baile}`));
    titulo.textContent = ganan.length > 1 ? `¡Empate! ${nombres(ganan.map((p) => p.name))}` : `¡${orden[0].name}!`;
    sound.fanfare(); bigParty(); sound.music(null);
    setTimeout(() => { if (vivo) { sound.aplauso(); sound.firma(orden[0].aspecto?.sonido); } }, 900);
    await pasa(4200);
    if (!vivo) return;
    resto.classList.add('sube');
    await pasa(1200);
    if (!vivo) return;
    const saca = () => { texto.textContent = pierden.length ? castigo() : 'Empate total: beben todos y nadie puede presumir.'; };
    saca();
    pena.append(h('h3', {}, pierden.length ? `Cierra la tabla ${nombres(pierden.map((p) => p.name))}` : 'Nadie pierde'), texto,
      h('small', {}, 'Vale todo: cava, mosto o agua del grifo.'), pierden.length > 0 && h('button', { class: 'gold', onclick: () => { saca(); sound.pop(); party(0.3); } }, 'Otro castigo'));
    pena.classList.add('sube'); sound.boo();
  })();
}
