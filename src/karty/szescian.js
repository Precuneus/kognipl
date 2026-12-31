import { glosno, cicho, naRuch } from './rycina.js';
// Rycina karty Percepcja bistabilna: raport z pół minuty patrzenia na sześcian Neckera. Duży sześcian nie zmienia się nigdy, także po
// naciśnięciu, bo rycina pokazuje właśnie to, że przeskok zachodzi u patrzącej osoby.
const CZAS = 30, Y = { rysunek: 16, 0: 67, 1: 129 };
export function szescian(root) {
  const zdania = [...root.querySelectorAll('.ryc-zd')], guziki = [...root.querySelectorAll('.kn-b')], graj = root.querySelector('.ryc-graj'), tor = root.querySelector('.kn-tor');
  const [tlo, rys, zap] = ['tlo', 'r', 'z'].map((k) => tor.querySelector('.' + k));
  let start = 0, raport = [], koniec = false, zegar = 0;
  const zdanie = (i) => zdania.forEach((e, j) => e.classList.toggle('on', i === j));
  const rysuj = () => {
    const W = tor.clientWidth, t = start ? Math.min(CZAS, (performance.now() - start) / 1000) : 0, x = (s) => (s / CZAS * W).toFixed(1);
    tlo.setAttribute('d', `M0 ${Y.rysunek}H${W}M0 ${Y[0]}H${W}M0 ${Y[1]}H${W}`);
    rys.setAttribute('d', start ? `M0 ${Y.rysunek}H${x(t)}` : '');
    zap.setAttribute('d', raport.map(([s, w], i) => (i ? `H${x(s)}V${Y[w]}` : `M0 ${Y[w]}`)).join('') + (raport.length ? `H${x(t)}` : ''));
  };
  const zamknij = () => { koniec = true; clearInterval(zegar); guziki.forEach((g) => g.setAttribute('aria-disabled', 'true')); rysuj(); glosno(root); zdanie(raport.length > 1 ? 3 : 4); };
  const klatka = () => { if (!start || koniec) return; if (performance.now() - start >= CZAS * 1000) { zamknij(); return; } rysuj(); if (!cicho()) requestAnimationFrame(klatka); };
  const odNowa = () => { start = 0; raport = []; koniec = false; clearInterval(zegar); delete root.dataset.t; guziki.forEach((g) => { g.setAttribute('aria-pressed', 'false'); g.removeAttribute('aria-disabled'); }); zdanie(0); rysuj(); };
  guziki.forEach((g) => g.addEventListener('click', () => {
    if (koniec) return; // raport zostaje, od początku prowadzi ↻ (audyt 2026-12-26: naciśnięcie tuż po końcu kasowało raport i ostatnie zdanie)
    const w = Number(g.dataset.w), ost = raport[raport.length - 1];
    if (ost && ost[1] === w) return;
    glosno(root);
    if (!start) { start = performance.now(); root.dataset.t = '1'; if (cicho()) zegar = setInterval(klatka, 1000); }
    raport.push([(performance.now() - start) / 1000, w]);
    guziki.forEach((e) => e.setAttribute('aria-pressed', String(e === g)));
    zdanie(raport.length > 1 ? 2 : 1); klatka();
  }));
  graj.dataset.stan = 'od-nowa'; graj.setAttribute('aria-label', 'Od początku'); graj.addEventListener('click', () => { glosno(root); odNowa(); guziki[0].focus({ preventScroll: true }); });
  naRuch((c) => { clearInterval(zegar); if (!start || koniec) return; if (c) zegar = setInterval(klatka, 1000); else klatka(); });
  new ResizeObserver(rysuj).observe(tor);
}
