// Rycina żywa karty Eksperyment Libeta: skąd może się brać łagodne narastanie potencjału gotowości (jego słowa, 2026-12-26: *okay, start
// with the libet experiment*, a nad pierwszą wersją z czterdziestoma liniami naraz: *unclear what is prog, what is srednia, what is ruch...
// the image is noisy*). Opowiada ją ręka, która leży na progu: linia dochodzi do niej i ręka się rusza. Potem sześć prób pod sobą, każda
// z własną ręką, potem ręce w jednej kolumnie, a na końcu średnia. Ostatni krok odpowiada na
// podpis: rzędy składają się w jeden obraz jak na początku, a gładka linia dostaje nazwę potencjału gotowości (jego słowa: *it doesnt answer
// skad... just the mean*). W pierwszym kroku ręka leży w miejscu, a linia płynie pod nią, więc
// jedyny ruch ręki to ten, o którym mowa.
//
// Model Schurgera, Sitta i Dehaene'a (2012, Materials and Methods, Model and Simulations): Δx = (I − kx)Δt + cξ√Δt, I = 0,11, k = 0,5,
// c = 0,1, Δt = 0,001 s, próg 0,298, każda próba od zera do pierwszego przekroczenia progu. Średnią liczą tylko próby, które w danej
// chwili trwają, jak u autorów. Próby dłuższe niż OKNO są losowane jeszcze raz. Linie są wygładzone (GLADKO), a w ostatnich 0,2 s
// doprowadzone do progu, a średnia liczy się z tych linii.

import { glosno, naRuch } from './rycina.js';

const I = .11, K = .5, C = .1, DT = .001, PROG = .298, OKNO = 10, PROB = 40, RZEDY = 6, KROK = 25, GLADKO = 4, OKNO_SR = 4.5;
const CZEKANIE = [4.7, 5.5, 6.4, 7.3, 8.2, 9.3];   // sześć prób różni się czasem do ruchu; stoją od najkrótszej, więc żadna ręka nie leży na linii z rzędu nad nią
const CIEPLY = '235,227,211';
const cicho = () => document.documentElement.classList.contains('roj-cicho') || (() => { let z = null; try { z = localStorage.getItem('kogni-animacje'); } catch (e) {} return z ? z === 'off' : matchMedia('(prefers-reduced-motion: reduce)').matches; })();
const los = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gl = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const mix = (a, b, u) => a + (b - a) * u;

const gladka = (y) => { const h = GLADKO * 3, g = y.map((_, i) => { let a = 0, b = 0; for (let k = -h; k <= h; k++) { const v = y[i + k]; if (v === undefined) continue; const q = Math.exp(-((k / GLADKO) ** 2) / 2); a += v * q; b += q; } return a / b; });
  const n = g.length - 1, brak = PROG - g[n]; return g.map((v, i) => Math.min(PROG - .002, v + brak * Math.exp(-(n - i) / 7))); };   // linia dochodzi do progu bez załamania
function proba(r) {
  const s = C * Math.sqrt(DT), y = [0]; let x = 0, zapas = null;
  for (let n = 1; n <= OKNO / DT; n++) {
    let z; if (zapas !== null) { z = zapas; zapas = null; } else { const u = Math.sqrt(-2 * Math.log(1 - r())), f = 2 * Math.PI * r(); z = u * Math.cos(f); zapas = u * Math.sin(f); }
    x += (I - K * x) * DT + s * z;
    if (x >= PROG) return { y: gladka(y), t: n * DT };
    if (n % KROK === 0) y.push(x);
  }
  return null;
}
export function zestaw(ziarno) {
  const r = los(ziarno), P = [], rz = []; while (P.length < PROB) { const p = proba(r); if (p) P.push(p); }
  for (const c of CZEKANIE) { const p = P.filter((q) => !rz.includes(q)).reduce((m, q) => (Math.abs(q.t - c) < Math.abs(m.t - c) ? q : m)); rz.push(p); }
  return [...rz, ...P.filter((p) => !rz.includes(p))];
}
const wart = (p, t) => { const i = t / (KROK * DT), j = Math.floor(i), a = p.y[j]; if (t < 0 || t > p.t || a === undefined) return null; if (j + 1 < p.y.length) return a + (p.y[j + 1] - a) * (i - j); const k = (t - j * KROK * DT) / Math.max(1e-6, p.t - j * KROK * DT); return a + (PROG - a) * k; };
// średnia n pierwszych prób na d sekund przed ruchem; próba, która dopiero się zaczęła, wchodzi do niej stopniowo, żeby linia nie skakała
export const srednia = (P, d, n) => { let s = 0, w = 0; for (let i = 0; i < Math.ceil(n); i++) { const v = wart(P[i], P[i].t - d), k = Math.min(1, n - i); if (v === null) continue; const q = k * Math.min(1, (P[i].t - d) / .8); s += v * q; w += q; } return w ? s / w : null; };

// ręka palcem w dół, z mankietem i przedramieniem, żeby nie czytała się jak kursor; koniec palca w punkcie (0,0), dłoń ma wysokość 1
export const rekaw = (g, l) => { g.beginPath(); g.moveTo(-.04, -1); g.lineTo(.54, -1); g.lineTo(.54, -1.16); g.lineTo(-.04, -1.16); g.closePath(); g.moveTo(.0, -1.16); g.lineTo(-.03, -1.16 - l); g.moveTo(.5, -1.16); g.lineTo(.53, -1.16 - l); };   // l: długość przedramienia; w dużym obrazie wchodzi zza górnej krawędzi
export const dlon = (g) => { g.beginPath(); g.moveTo(-.09, -.08); g.quadraticCurveTo(-.09, 0, 0, 0); g.quadraticCurveTo(.09, 0, .09, -.08); g.lineTo(.09, -.40); g.quadraticCurveTo(.10, -.31, .18, -.31); g.quadraticCurveTo(.26, -.31, .26, -.40); g.quadraticCurveTo(.27, -.33, .34, -.33); g.quadraticCurveTo(.42, -.33, .42, -.42); g.quadraticCurveTo(.43, -.37, .49, -.37); g.quadraticCurveTo(.56, -.37, .56, -.46);
  g.lineTo(.56, -.66); g.quadraticCurveTo(.56, -.80, .47, -.88); g.lineTo(.47, -1); g.lineTo(.03, -1); g.lineTo(.03, -.90); g.quadraticCurveTo(-.10, -.80, -.17, -.70); g.lineTo(-.33, -.53); g.quadraticCurveTo(-.38, -.45, -.31, -.42); g.quadraticCurveTo(-.25, -.40, -.19, -.46); g.lineTo(-.09, -.55); g.closePath(); };

// kroki: najpierw zdanie, a obraz stoi, dopóki da się je przeczytać; potem ruch, o którym zdanie mówi (jego słowo, 2026-12-26: *think how
// the figure is presented and how the text is displayed*). Ostatni krok zostaje na ekranie.
const TRWA = [3.6, 9.8, 8.5, 6, 7.6, 9.5, 3.2];const B = TRWA.reduce((m, d) => [...m, m[m.length - 1] + d], [0]), KONIEC = B[7];

export function wahania(root) {
  if (!root || root.dataset.gra) return; root.dataset.gra = '1';
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), zdania = [...root.querySelectorAll('.ryc-zd')], czesci = [...root.querySelectorAll('.ryc-os button')], tSr = root.querySelector('.wh-sr'), graj = root.querySelector('.ryc-graj');
  const INK = getComputedStyle(root).getPropertyValue('--ink').trim() || '#8fc4bf'; let TLO = '#0e0d0b';
  let D = 1, W = 0, H = 0, L = 0, R = 0, pps = 1, P = zestaw(Number(root.dataset.ziarno || 37)), krok = -1;
  const RZ = 50, GORA = 30, DUZY = { prog: 104, h: 214, r: 60 }, RAZEM = { prog: 104, h: 214, r: 38 }, MALY = (i) => ({ prog: GORA + i * RZ, h: 29, r: 19 }), PAS = { dol: GORA + RZ * RZEDY + 62, h: 56 };
  const uloz = () => { const r = cv.getBoundingClientRect(); if (!r.width) return; TLO = getComputedStyle(root).backgroundColor; D = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * D); cv.height = Math.round(H * D); L = 6; R = W - 24; pps = (R - L) / OKNO; };

  // jedna próba: próg, linia do chwili h i ręka, która leży na progu nad końcem linii
  function rzad(i, geo, x0, h, a, ruch, kropka, aL, blisko) {   // a: krycie ręki, aL: krycie linii, blisko: ile światła ma ostatnia sekunda przed ruchem
    const p = P[i], kon = Math.min(h, p.t), Y = (v) => geo.prog + (PROG - v) / PROG * geo.h, X = (t) => x0 + t * pps;
    g.setLineDash([4, 5]); g.beginPath(); g.moveTo(L, geo.prog); g.lineTo(R, geo.prog); g.strokeStyle = `rgba(${CIEPLY},${.32 * Math.max(aL, blisko)})`; g.lineWidth = 1; g.stroke(); g.setLineDash([]);
    g.beginPath(); const n = Math.floor(kon / (KROK * DT)); for (let k = 0; k <= n && k < p.y.length; k++) k ? g.lineTo(X(k * KROK * DT), Y(p.y[k])) : g.moveTo(X(0), Y(p.y[0])); { const v = wart(p, kon); if (v !== null) g.lineTo(X(kon), Y(v)); }
    g.strokeStyle = `rgba(${CIEPLY},${.85 * aL})`; g.lineWidth = mix(1.4, 2.2, (geo.h - 29) / (DUZY.h - 29)); g.stroke();
    if (blisko > .01 && h >= p.t) { g.beginPath(); for (let e = 1; e > 0; e -= KROK * DT) { const v = wart(p, p.t - e); e === 1 ? g.moveTo(X(p.t - e), Y(v)) : g.lineTo(X(p.t - e), Y(v)); } g.lineTo(X(p.t), Y(PROG)); g.strokeStyle = `rgba(${CIEPLY},${blisko})`; g.lineWidth = 2.6; g.stroke(); }
    if (kropka !== undefined) { const v = wart(p, p.t - kropka); if (v !== null) { g.beginPath(); g.arc(X(p.t - kropka), Y(v), 3, 0, 7); g.fillStyle = INK; g.fill(); } }
    // ruch: linia trąca palec i ręka podskakuje; w rzędach ręka zjawia się dopiero z ruchem
    const byl = h >= p.t, s = ruch > 0 && ruch < .8 ? Math.abs(Math.sin(ruch / .8 * Math.PI * 2)) * (1 - ruch / .8) : 0, ar = i ? a * gl(0, .15, ruch) : a; if (ar <= .01) return;
    g.save(); g.translate(x0 + (i ? p.t : kon) * pps, geo.prog - 2 - s * geo.r * .36); g.rotate(-s * .3); g.scale(geo.r, geo.r); dlon(g); g.fillStyle = TLO; g.globalAlpha = ar; g.fill(); if (byl) { g.fillStyle = `rgb(${CIEPLY})`; g.fill(); } g.strokeStyle = `rgba(${CIEPLY},.9)`; g.lineWidth = 1.4 / geo.r; g.lineJoin = 'round'; g.stroke(); rekaw(g, geo.r > 24 ? 3 : .34); g.stroke(); g.restore();
  }

  function rysuj(t) {
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
    const maly = gl(B[2] + 2, B[2] + 3.3, t), u = gl(B[3] + 2.2, B[3] + 4.7, t), sk0 = B[4] + 2.2, skan = Math.max(0, Math.min(1, (t - sk0) / 4)), blisko = gl(B[5] + .2, B[5] + 1.2, t), n = mix(RZEDY, PROB, gl(B[5] + 4.6, B[5] + 7.8, t)), z = gl(B[6] + .8, B[6] + 2.8, t), nazwa = gl(B[6] + 2.3, B[6] + 3, t);
    const v0 = .8, h0 = (t - B[1] - 2.2) * v0, h = (t - B[2] - 3) * 2.5, d = OKNO_SR * (1 - skan), licz = t >= sk0 && skan < 1;
    // kolumna ruchu
    if (u > .98) { g.beginPath(); g.moveTo(R, mix(GORA, RAZEM.prog, z)); g.lineTo(R, PAS.dol); g.strokeStyle = `rgba(${CIEPLY},${.3 * gl(B[3] + 4.6, B[3] + 5.2, t)})`; g.lineWidth = 1; g.stroke(); }
    if (licz) { const x = R - d * pps; g.beginPath(); g.moveTo(x, GORA); g.lineTo(x, PAS.dol); g.strokeStyle = INK; g.globalAlpha = .55; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1; }
    for (let i = RZEDY - 1; i >= 0; i--) { const m = MALY(i), geo = i ? { ...m } : { prog: mix(DUZY.prog, m.prog, maly), h: mix(DUZY.h, m.h, maly), r: mix(DUZY.r, m.r, maly) }; if (z > 0) for (const w of ['prog', 'h', 'r']) geo[w] = mix(m[w], RAZEM[w], z);
      const al = i ? gl(B[2] + 2.5, B[2] + 3.2, t) : 1; if (al <= 0) continue;
      rzad(i, geo, L + u * (R - L - P[i].t * pps) + (i ? 0 : Math.max(0, P[0].t - Math.max(0, h0)) * pps), Math.max(0, i ? h : h0), i ? al * (1 - z) : 1, i ? (h - P[i].t) / 2.5 : (h0 - P[0].t) / v0, licz ? d : undefined, al * mix(mix(1, .42, blisko), .26, z), blisko * (1 - z)); }
    // ten sam próg nad średnią, bo na nim kończy się każda próba
    { const k = gl(sk0 - .4, sk0 + .2, t) * (1 - z); if (k > 0) { g.setLineDash([4, 5]); g.beginPath(); g.moveTo(R - OKNO_SR * pps, PAS.dol - PAS.h); g.lineTo(R, PAS.dol - PAS.h); g.strokeStyle = `rgba(${CIEPLY},${.32 * k})`; g.lineWidth = 1; g.stroke(); g.setLineDash([]); } }
    if (t >= sk0) { const dol = mix(PAS.dol, RAZEM.prog + RAZEM.h, z), wys = mix(PAS.h, RAZEM.h, z), Y = (v) => dol - v / PROG * wys; g.beginPath(); let pierw = true; for (let e = OKNO_SR; e >= d - 1e-6; e -= .03) { const v = e < .02 ? PROG : srednia(P, e, n); if (v === null) continue; const x = R - e * pps; pierw ? g.moveTo(x, Y(v)) : g.lineTo(x, Y(v)); pierw = false; } if (d < .03) g.lineTo(R, Y(PROG));
      if (z > 0) { g.strokeStyle = TLO; g.lineWidth = 9 * z; g.stroke(); } g.strokeStyle = INK; g.lineWidth = mix(3.2, 4, z); g.stroke();
      const v0s = srednia(P, OKNO_SR, n); if (v0s !== null) { root.style.setProperty('--pg-x', W - (R - OKNO_SR * pps) + 8 + 'px'); root.style.setProperty('--pg-y', Y(v0s) + 'px'); } }
    let nk = 0; while (nk < 6 && t >= B[nk + 1]) nk++;
    if (nk !== krok) { krok = nk; zdania.forEach((e, i) => e.classList.toggle('on', i === nk)); czesci.forEach((e, i) => (i === nk ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current'))); }
    czesci.forEach((e, i) => e.style.setProperty('--ile', String(Math.max(0, Math.min(1, (t - B[i]) / TRWA[i])))));
    const q = { '--prog': Math.max(gl(B[1], B[1] + .6, t) * (1 - gl(B[2] + 2, B[2] + 2.6, t)), nazwa), '--ruch': gl(B[3] + 4.6, B[3] + 5.2, t), '--sr': gl(sk0 - .4, sk0 + .2, t) * (1 - gl(B[6] + .6, B[6] + 1.2, t)), '--pg': nazwa }; for (const k in q) root.style.setProperty(k, String(q[k]));
    const nn = 'średnia z ' + Math.round(n) + ' prób'; if (tSr.textContent !== nn) tSr.textContent = nn;
  }

  // odtwarzanie: rusza, gdy rycina wejdzie na ekran, i zostaje na odpowiedzi; ↻ losuje nowe próby
  let czas = 0, widac = false, ost = 0, gra = true, biegnie = false;
  const przycisk = () => { const st = czas >= KONIEC ? 'od-nowa' : gra ? 'gra' : 'stoi'; graj.dataset.stan = st; graj.setAttribute('aria-label', { 'od-nowa': 'Od początku', gra: 'Pauza', stoi: 'Odtwórz' }[st]); };
  const klatka = (now) => { if (!widac || !gra || cicho()) { ost = 0; biegnie = false; return; }
    const dt = Math.min(.15, (now - (ost || now)) / 1000); ost = now; czas = Math.min(KONIEC, czas + dt); rysuj(czas); if (czas >= KONIEC) { gra = false; ost = 0; biegnie = false; przycisk(); return; } requestAnimationFrame(klatka); };
  const rusz = () => { przycisk(); if (!biegnie && gra && widac && !cicho()) { biegnie = true; requestAnimationFrame(klatka); } };
  graj.addEventListener('click', () => { if (czas >= KONIEC) { P = zestaw((Math.random() * 1e9) | 0); czas = 0; gra = true; } else gra = !gra; rusz(); });
  // część paska przenosi na początek kroku, a przy wyłączonych animacjach na jego gotowy obraz
  czesci.forEach((e, i) => e.addEventListener('click', () => { glosno(root); if (cicho()) { czas = i < 6 ? B[i + 1] - .01 : KONIEC; rysuj(czas); return; } czas = B[i]; gra = true; rysuj(czas); rusz(); }));
  if (cicho()) czas = KONIEC; if (root.dataset.t) { czas = Number(root.dataset.t); gra = false; }
  uloz(); rysuj(czas); przycisk(); new ResizeObserver(() => { uloz(); rysuj(czas); }).observe(cv);
  if (root.dataset.t) return;
  let przed = 0;
  naRuch((c) => { if (c) { przed = czas; czas = KONIEC; } else { czas = przed; if (czas < KONIEC) gra = true; } rysuj(czas); rusz(); });
  new IntersectionObserver((es) => { widac = es[0].isIntersecting; if (widac) rusz(); }, { threshold: .5 }).observe(root);
}
