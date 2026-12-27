import { glosno } from './rycina.js';
import { dymki, zamknij } from './dymki.js';
// Rycina karty Powidok: osoba patrzy w punkt, kwadrat znika, a zdanie o tym, co widać, przychodzi dopiero po kilku sekundach, żeby
// najpierw zobaczyła to sama. Co najmniej 20 s, jak w pomiarze Koenderinka i współpracowników (2020). Zdanie nie zmienia się w chwili,
// w której znika kwadrat, bo ruch nad polem odciągnąłby wzrok od punktu (przegląd 2026-12-27).
const PATRZ = 20, SAMA = 6;
export function powidok(root) {
  const zdania = [...root.querySelectorAll('.ryc-zd')], b = root.querySelector('.pw-b'), pas = root.querySelector('.pw-pas');
  let stan = 0, start = 0, zegar = 0;
  // stan: 0 przed naciśnięciem, 1 patrzy na kwadrat, 2 kwadrat zniknął, 3 zdanie o plamie
  const na = (s) => { stan = s; root.dataset.s = s; const i = [0, 1, 1, 2][s]; zdania.forEach((e, j) => e.classList.toggle('on', i === j)); if (s !== 2) glosno(root);
    if (s === 1 || s === 2) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); b.textContent = s === 3 ? 'jeszcze raz' : 'zaczynam'; };
  const tik = () => { const t = (performance.now() - start) / 1000; pas.style.setProperty('--ile', String(Math.min(1, t / PATRZ)));
    if (stan === 1 && t >= PATRZ) na(2); if (stan === 2 && t >= PATRZ + SAMA) { na(3); clearInterval(zegar); } };
  // „jeszcze raz” od razu zaczyna następne 20 sekund
  b.addEventListener('click', () => { if (stan === 1 || stan === 2) return; zamknij(); start = performance.now(); na(1); tik(); clearInterval(zegar); zegar = setInterval(tik, 100); });
  dymki(root, { czynne: () => stan === 0 || stan === 3 });   // w czasie patrzenia nic nie odpowiada, żeby wzrok został na punkcie
}
