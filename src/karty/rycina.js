// czytnik ekranu słyszy nowe zdanie, kiedy zmienia je naciśnięcie, a milczy, kiedy rycina biegnie sama
export function glosno(rama) { const t = rama.querySelector('.ryc-tekst'); t.setAttribute('aria-live', 'polite'); clearTimeout(t.cisza); t.cisza = setTimeout(() => t.setAttribute('aria-live', 'off'), 1500); }

// rycina w krokach: zdanie na każdy krok, pasek z częścią na każde zdanie, pauza i ↻ (wspólne od 2026-12-26; `wahania.js` ma swoje).
// trwa: ile sekund ma każdy krok; rysuj(t): obraz w chwili t; znowu(): co odnowić przy ↻. Historia zostaje na ostatnim kroku.
export const cicho = () => document.documentElement.classList.contains('roj-cicho') || (() => { let z = null; try { z = localStorage.getItem('kogni-animacje'); } catch (e) {} return z ? z === 'off' : matchMedia('(prefers-reduced-motion: reduce)').matches; })();
// przełącznik Animacje działa bez przeładowania (jego słowa, 2026-12-31: *same for other subpages*): `iskra.js` ogłasza zmianę, a rycina
// staje na gotowym obrazie albo rusza dalej z miejsca, w którym stanęła
export const naRuch = (f) => document.addEventListener('kogni-ruch', () => f(cicho()));
export const gl = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
export const mix = (a, b, u) => a + (b - a) * u;
export function kroki(root, { trwa, rysuj, uloz, znowu }) {
  const zdania = [...root.querySelectorAll('.ryc-zd')], czesci = [...root.querySelectorAll('.ryc-os button')], graj = root.querySelector('.ryc-graj');
  const B = trwa.reduce((m, d) => [...m, m[m.length - 1] + d], [0]), N = trwa.length, KONIEC = B[N];
  let czas = 0, krok = -1, widac = false, ost = 0, gra = true, biegnie = false;
  const klatkaW = () => { let k = 0; while (k < N - 1 && czas >= B[k + 1]) k++;
    if (k !== krok) { krok = k; zdania.forEach((e, i) => e.classList.toggle('on', i === k)); czesci.forEach((e, i) => (i === k ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current'))); }
    czesci.forEach((e, i) => e.style.setProperty('--ile', String(Math.max(0, Math.min(1, (czas - B[i]) / trwa[i]))))); rysuj(czas, B); };
  const przycisk = () => { const st = czas >= KONIEC ? 'od-nowa' : gra ? 'gra' : 'stoi'; graj.dataset.stan = st; graj.setAttribute('aria-label', { 'od-nowa': 'Od początku', gra: 'Pauza', stoi: 'Odtwórz' }[st]); };
  const klatka = (now) => { if (!widac || !gra || cicho()) { ost = 0; biegnie = false; return; }
    const dt = Math.min(.15, (now - (ost || now)) / 1000); ost = now; czas = Math.min(KONIEC, czas + dt); klatkaW(); if (czas >= KONIEC) { gra = false; ost = 0; biegnie = false; przycisk(); return; } requestAnimationFrame(klatka); };
  const rusz = () => { przycisk(); if (!biegnie && gra && widac && !cicho()) { biegnie = true; requestAnimationFrame(klatka); } };
  graj.addEventListener('click', () => { if (czas >= KONIEC) { if (znowu) znowu(); czas = 0; gra = true; } else gra = !gra; rusz(); });
  czesci.forEach((e, i) => e.addEventListener('click', () => { glosno(root); if (cicho()) { czas = i < N - 1 ? B[i + 1] - .01 : KONIEC; klatkaW(); return; } czas = B[i]; gra = true; klatkaW(); rusz(); }));
  if (cicho()) czas = KONIEC; if (root.dataset.t) { czas = Number(root.dataset.t); gra = false; }
  uloz(); klatkaW(); przycisk(); new ResizeObserver(() => { uloz(); klatkaW(); }).observe(root.querySelector('canvas'));
  if (root.dataset.t) return;
  let przed = cicho() ? 0 : -1;
  naRuch((c) => { if (c) { przed = czas; czas = KONIEC; } else { czas = Math.max(0, przed); if (czas < KONIEC) gra = true; } klatkaW(); rusz(); });
  new IntersectionObserver((es) => { widac = es[0].isIntersecting; if (widac) rusz(); }, { threshold: .5 }).observe(root);
}
