import { glosno, cicho, naRuch } from './rycina.js';
import { dymki } from './dymki.js';
// Rycina kart Dopaminowy błąd predykcji nagrody i Zaskoczenie: trzy próby pod sobą na jednej osi czasu, więc chwila światła i chwila soku
// leżą w tych samych dwóch kolumnach. Dwie pierwsze biegną same, w trzeciej sok zabiera osoba, która czyta. Każda kreska to jeden potencjał
// czynnościowy i wszystkie są tej samej wysokości, bo zmienia się tylko ich częstość. Spadek jest przerwą w spoczynkowym rytmie, płytszą
// niż seria jest gęsta (Schultz, Dayan i Montague 1997, s. 1594).
const BIEG = 3.2, CIEPLY = '235,227,211';
const los = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// spoczynkowy rytm, seria po zdarzeniu i przerwa w chwili, w której miał przyjść sok
const proba = (ziarno, seria, przerwa) => { const r = los(ziarno), k = []; for (let x = .012; x < .985; x += .027 + r() * .014) if (!(seria && x > seria && x < seria + .085) && !(przerwa && x > przerwa + .012 && x < przerwa + .135)) k.push(x); if (seria) for (let i = 0; i < 9; i++) k.push(seria + .012 + i * .0072); return k.sort((a, b) => a - b); };
export function dopamina(root) {
  if (!root || root.dataset.gra) return; root.dataset.gra = '1';
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), zdania = [...root.querySelectorAll('.ryc-zd')], b = root.querySelector('.dp-b'), graj = root.querySelector('.ryc-graj'), tag = Object.fromEntries([...root.querySelectorAll('.ryc-tag')].map((e) => [e.dataset.n, e]));
  const INK = getComputedStyle(root).getPropertyValue('--ink').trim() || '#8fc4bf';
  let SW = .36, SO = .72, PROBY = [];   // na telefonie obie chwile leżą dalej w prawo, bo przed nimi stoi nazwa próby
  let D = 1, W = 0, H = 0, p = [0, 0, 0], faza = 0, od = 0, gra = true, widac = false, biegnie = false, ost = 0;   // faza: 0 próba, 1 próba, 2 czeka na naciśnięcie, 3 próba bez soku, 4 odpowiedź
  let RZ = 100, q = 1; const GORA = 34, Y = (i) => GORA + i * RZ;   // na telefonie trzymanym poziomo pole jest niższe i wiersze zbliżają się razem z nim
  const poloz = (e, x, y, k) => { e.style.left = x + 'px'; e.style.top = y + 'px'; if (k) e.dataset.k = k; };
  const uloz = () => { const r = cv.getBoundingClientRect(); if (!r.width) return; D = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * D); cv.height = Math.round(H * D); RZ = (H - 30) / 3; q = RZ / 100; SW = W < 300 ? .48 : W < 420 ? .45 : .36; SO = W < 420 ? .77 : .72; PROBY = [proba(5, SO), proba(11, SW), proba(23, SW, SO)];
    poloz(tag.sw, SW * W, 12); poloz(tag.so, SO * W, 12); for (let i = 0; i < 3; i++) poloz(tag['r' + i], 0, Y(i) + 22 * q, 'l'); poloz(b, SO * W, Y(2) + 24 * q); };
  const zdanie = (i) => zdania.forEach((e, j) => e.classList.toggle('on', i === j));
  // żarówka z trzonkiem, żeby nie czytała się jak słońce (przegląd 2026-12-27)
  const lampa = (x, y, sw) => { g.beginPath(); g.arc(x, y - 3, 8.5, 0, 7); g.fillStyle = sw ? '#f0d890' : '#0e0d0b'; g.fill(); g.strokeStyle = sw ? '#f0d890' : `rgba(${CIEPLY},.55)`; g.lineWidth = 1.5; g.stroke(); g.fillStyle = `rgba(${CIEPLY},.6)`; g.fillRect(x - 4, y + 6.5, 8, 2); g.fillRect(x - 3, y + 9.5, 6, 2); if (sw) for (let k = 0; k < 5; k++) { const a = Math.PI + k * Math.PI / 4; g.beginPath(); g.moveTo(x + Math.cos(a) * 12.5, y - 3 + Math.sin(a) * 12.5); g.lineTo(x + Math.cos(a) * 16, y - 3 + Math.sin(a) * 16); g.stroke(); } };
  const kropla = (x, y, jest) => { g.beginPath(); g.moveTo(x, y - 14); g.bezierCurveTo(x + 4, y - 5, x + 10, y, x + 10, y + 5); g.arc(x, y + 5, 10, 0, Math.PI); g.bezierCurveTo(x - 10, y, x - 4, y - 5, x, y - 14); g.closePath(); if (jest) { g.fillStyle = '#d99a4e'; g.fill(); } else { g.setLineDash([3, 4]); g.strokeStyle = `rgba(${CIEPLY},.6)`; g.lineWidth = 1.5; g.stroke(); g.setLineDash([]); } };
  function rysuj() {
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round';
    const dol = 2;   // trzy próby leżą na swoich miejscach od początku, te przed swoją kolejnością przygaszone
    for (const x of [SW, SO]) { g.beginPath(); g.moveTo(x * W, 24); g.lineTo(x * W, Y(dol) + 84 * q); g.strokeStyle = `rgba(${CIEPLY},.2)`; g.lineWidth = 1; g.stroke(); }
    for (let i = 0; i <= dol; i++) { const y = Y(i), t = p[i], juz = i <= (faza < 1 ? 0 : faza < 3 ? 1 : 2);
      g.beginPath(); g.moveTo(2, y + 78 * q + .5); g.lineTo(W - 2, y + 78 * q + .5); g.strokeStyle = `rgba(${CIEPLY},${juz ? .2 : .1})`; g.lineWidth = 1; g.stroke(); if (!juz) continue;
      lampa(SW * W, y + 22 * q, t >= SW); if (t >= SO) kropla(SO * W, y + 22 * q, i < 2);
      g.beginPath(); for (const x of PROBY[i]) if (x <= t) { g.moveTo(x * W, y + 54 * q); g.lineTo(x * W, y + 78 * q); } g.strokeStyle = INK; g.lineWidth = W < 420 ? 1.5 : 2; g.stroke();
      if (t > 0 && t < 1) { g.beginPath(); g.moveTo(t * W, y + 48 * q); g.lineTo(t * W, y + 84 * q); g.strokeStyle = `rgba(${CIEPLY},.45)`; g.lineWidth = 1; g.stroke(); } }
    tag.r1.classList.toggle('nie', faza < 1); tag.r2.classList.toggle('nie', faza < 3); b.classList.toggle('nie', faza > 2); przycisk();
  }
  // zdania: 0 i 1 pierwsza próba, 2, 3 i 4 druga, 5 zaproszenie, 6 i 7 próba bez soku, 8 odpowiedź. Zdanie z wynikiem przychodzi dopiero
  // z chwilą, o której mówi, więc nic nie zdradza wyniku, zanim rysunek go pokaże (przegląd 2026-12-27)
  const ZD = [0, 2, 5, 6, 8], CHWILA = [() => SO + .04, () => SW + .04, null, () => SO + .06], SOK = 2.6;   // SOK: ile sekund po drugiej próbie przychodzi zdanie o soku
  const na = (f) => { const przy = document.activeElement === graj; faza = f; od = 0; zdanie(ZD[f]); rysuj(); if (f === 2 && przy) b.focus({ preventScroll: true }); };   // pauza znika przy zaproszeniu, a fokus klawiatury przechodzi na „zabierz sok”
  // przy wyłączonych animacjach każdy krok to gotowy obraz i swoje zdanie, a dalej prowadzi okrągły przycisk (audyt 2026-12-27)
  const CICHO = [[0, 1], [1, 3], [1, 4], [2, 5], [3, 7], [4, 8]]; let kc = 0;
  const krokCicho = (k) => { kc = k; const [f, z] = CICHO[k]; p = [1, f ? 1 : 0, f > 2 ? 1 : 0]; na(f); zdanie(z); };
  const przycisk = () => { const st = faza === 4 ? 'od-nowa' : cicho() ? 'stoi' : gra ? 'gra' : 'stoi', n = st === 'stoi' ? (cicho() ? 'Dalej' : 'Odtwórz') : st === 'gra' ? 'Pauza' : 'Od początku'; graj.dataset.stan = st; if (graj.getAttribute('aria-label') !== n) graj.setAttribute('aria-label', n); graj.style.visibility = faza === 2 ? 'hidden' : ''; };
  // zdanie stoi, zanim próba ruszy, i po próbie zostaje, dopóki da się je przeczytać
  const PRZED = [3, 1.6, 0, 1.4], PO = [3.4, 6, 0, 4.5];
  const klatka = (now) => { if (!widac || !gra || cicho() || faza === 2 || faza === 4) { ost = 0; biegnie = false; if (cicho() && faza !== 2 && faza !== 4) krokCicho([0, 2, 3, 4][faza]); return; }
    od += Math.min(.15, (now - (ost || now)) / 1000); ost = now; const i = faza === 3 ? 2 : faza; p[i] = Math.max(0, Math.min(1, (od - PRZED[faza]) / BIEG)); const z = ZD[faza] + (p[i] >= CHWILA[faza]() ? 1 : 0) + (faza === 1 && od >= PRZED[1] + BIEG + SOK ? 1 : 0); if (faza === 3 && z === 7 && !zdania[7].classList.contains('on')) glosno(root); zdanie(z); rysuj();
    if (od >= PRZED[faza] + BIEG + PO[faza]) { if (faza === 3) glosno(root); na(faza + 1); } requestAnimationFrame(klatka); };
  const rusz = () => { if (!biegnie && gra && widac && !cicho()) { biegnie = true; requestAnimationFrame(klatka); } };
  // „zabierz sok” działa od pierwszej sekundy: naciśnięty wcześniej dopełnia obie próby i puszcza trzecią
  b.addEventListener('click', () => { if (faza > 2) return; p = [1, 1, 0]; glosno(root); gra = true; if (cicho()) krokCicho(4); else { na(3); rusz(); } graj.focus({ preventScroll: true }); });
  graj.addEventListener('click', () => { if (cicho()) { glosno(root); gra = true; krokCicho(faza === 4 ? 0 : faza === 2 ? 4 : kc + 1); return; } if (faza === 4) { glosno(root); gra = true; p = [0, 0, 0]; na(0); } else gra = !biegnie; przycisk(); rusz(); });
  // płótno: światło i sok w swoich kolumnach, kreski na linii próby, która już biegła
  dymki(root, { klucze: ['kreski'], gdzie: (x, y) => { const i = Math.floor((y - GORA) / RZ), w = (y - Y(i)) / q; if (i < 0 || i > 2 || !p[i]) return null; if (w < 42) return Math.abs(x - SW * W) < 22 ? 'sw' : Math.abs(x - SO * W) < 22 && p[i] >= SO ? (i < 2 ? 'so' : 'so0') : null; return w < 90 && x < p[i] * W ? 'kreski' : null; } });
  naRuch((c) => { if (c) { if (faza !== 2 && faza !== 4) krokCicho([0, 2, 3, 4][faza]); else przycisk(); } else { gra = true; if (faza < 2 || faza === 3) { p[faza === 3 ? 2 : faza] = 0; na(faza); } else przycisk(); rusz(); } });
  uloz(); if (cicho()) krokCicho(0); else na(0); new ResizeObserver(() => { uloz(); rysuj(); }).observe(cv);
  new IntersectionObserver((es) => { widac = es[0].isIntersecting; if (widac) rusz(); }, { threshold: .5 }).observe(root);
}
