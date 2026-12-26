// Rycina żywa karty Kognitywistyka: jeden uśmiech między dwiema osobami, wyjaśniany wszystkimi dyscyplinami naraz (jego słowa, 2026-12-23:
// *given that the Kognitywistyka is our main card, we need to make it way better... with animations or something*). Scena trwa cały czas;
// dyscyplina wskazana w rycinie albo w akapicie pod nią zapala to, co wyjaśnia, a reszta sceny przygasa i trwa dalej. Drugie naciśnięcie,
// klik obok albo Esc wraca do całości.
//
// Każdy znak ma jedno znaczenie: fala to światło, które kończy się w oku; na drogach w głowie niebieska linia to predykcje, stałe,
// a czerwone paciorki to to, co przychodzi od receptorów (barwy jak w animacjach; sama bioinformacja nie ma barwy).
// Zaskoczenie zmienia predykcje: linia jaśnieje za czerwoną falą,
// zanim uśmiechniesz się Ty. Linia przerywana między oczami to spojrzenie. Twarz Oli jest cała w każdym stanie, a „Ty” zostaje jasne
// w każdej dyscyplinie, bo wszystkie wyjaśniają jedno doświadczanie, Twoje.

import { glosno } from './rycina.js';

const W = 692, H = 352, U = 190, GORA = 46;
const KOL = { fizyka: [180, 170, 218], biologia: [159, 183, 218], psychologia: [143, 196, 191], socjologia: [179, 195, 155] };
const CIEPLY = [235, 227, 211], PREDYKCJE = [96, 150, 224], POMIAR = [226, 104, 92];
const cicho = () => document.documentElement.classList.contains('roj-cicho') || (() => { let z = null; try { z = localStorage.getItem('kogni-animacje'); } catch (e) {} return z ? z === 'off' : matchMedia('(prefers-reduced-motion: reduce)').matches; })();
const rgb = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const gl = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };

// profil w jednostkach głowy, twarz w lewo; usta osobno, bo uśmiech je przesuwa
const profil = (s, ola) => [[.30, 1.5], [.285, 1.24], [.235, 1.085], [.14, 1.03], [.055, 1.012], [.012, .968], [.022, .912], [.034 + .006 * s, .884], [.004 + .01 * s, .858], [.026 + .012 * s, .832], [-.002 + .012 * s, .804], [.016 + .004 * s, .772], [-.012, .748], [ola ? -.064 : -.082, ola ? .712 : .722], [ola ? -.052 : -.068, ola ? .684 : .690], [-.026, .612], [.018, .54], [.022, .505], [-.002, .452], [-.004, .36], [.03, .215], [.13, .075], [.30, -.005], [.5, -.03], [.72, .005], [.89, .12], [.975, .29], [.985, .47], [.94, .64], [.865, .775], [.805, .90], [.79, 1.08], [.83, 1.27], [.9, 1.5]];
const usta = (s) => [[.026 + .010 * s, .832], [.060 + .008 * s, .836 + .003 * s], [.092 + .014 * s, .835 - .004 * s], [.116 + .021 * s, .832 - .020 * s]];
// oko z boku: uśmiech zwęża je od dołu, bo policzek podnosi dolną powiekę; z: mrugnięcie
const powiekaG = (s, z) => [[.058, .562 - .004 * s], [.076, .535 + .004 * s + .026 * z], [.115, .529 + .005 * s + .032 * z], [.158, .553]];
const powiekaD = (s) => [[.058, .562 - .004 * s], [.092, .577 - .011 * s], [.125, .573 - .012 * s], [.158, .553]];
const FALD = [[.055, .735], [.115, .765], [.172, .815]];   // fałd od skrzydełka nosa za kącik ust
const mrugniecie = (c, kiedy) => { const u = Math.abs(c - kiedy) / .13; return u < 1 ? 1 - u * u : 0; };
const krzywa = (g, Q, od = 0, dok = Q.length - 1) => { g.moveTo(Q[od][0], Q[od][1]); for (let i = od; i < dok; i++) { const a = Q[Math.max(0, i - 1)], b = Q[i], c = Q[i + 1], d = Q[Math.min(Q.length - 1, i + 2)];
  g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } };
const probki = (P, n) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
  for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } o.push(P[P.length - 1]); return o; };

// drogi w głowie, w widoku z boku: od siatkówki przez skrzyżowanie wzrokowe i wzgórze do pierwszorzędowej kory wzrokowej, a stamtąd szlak
// brzuszny do dolnej kory skroniowej, grzbietowy do tylnej kory ciemieniowej i boczny do bruzdy skroniowej górnej (przegląd 2026-12-23)
const OKO = [.098, .552];
const DROGI = [
  { p: [[.175, .553], [.28, .525], [.39, .50], [.47, .475], [.54, .455], [.66, .46], [.79, .475], [.905, .47]], t0: 0, dl: 1, sz: .011, od: .57 },
  { p: [[.905, .47], [.87, .525], [.77, .55], [.65, .555], [.53, .56], [.40, .565]], t0: 1, dl: .8, sz: .018, od: 0 },
  { p: [[.905, .47], [.905, .36], [.86, .25], [.78, .175], [.69, .135], [.62, .13]], t0: 1, dl: .8, sz: .02, od: 0 },
  { p: [[.905, .47], [.85, .435], [.77, .42], [.70, .41], [.63, .42]], t0: 1, dl: .8, sz: .012, od: 0 },
].map((d) => ({ ...d, s: probki(d.p, 12) }));
// włókna drogi: rozchodzą się w środku i schodzą na końcach, każde trochę inaczej
const WLOKNA = [-1, -.55, -.12, .3, .68, 1.05];
const naDrodze = (s, u) => { const x = Math.max(0, Math.min(1, u)) * (s.length - 1), i = Math.floor(x), f = x - i, a = s[i], b = s[Math.min(s.length - 1, i + 1)]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };

export function usmiech(root) {
  if (!root || root.dataset.gra) return; root.dataset.gra = '1';
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), tagi = [...root.querySelectorAll('button[data-d]')], rama = root.closest('.ryc-rama'), zdaniaR = [...rama.querySelectorAll('.ryc-zd')], graj = rama.querySelector('.ryc-graj');
  const DYS = Object.keys(KOL), ZDANIE = { fizyka: 1, biologia: 2, psychologia: 3, socjologia: 4 };   // zdanie nad rysunkiem mówi, co wyjaśnia wskazana dziedzina (szablon rycin, 2026-12-26)
  let sk = 1, D = 1, waski = false, szkla = '', al = Object.fromEntries(DYS.map((d) => [d, 1])), kon = 1;
  const rozmiar = () => { const r = cv.getBoundingClientRect(); D = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(r.width * D); cv.height = Math.round(r.height * D); sk = r.width / W; waski = innerWidth <= 560; };
  // miejsce punktu głowy na płótnie: Ty po prawej, twarzą w lewo, Ola po lewej, w lustrze
  const TY = (p) => [462 + p[0] * U, GORA + p[1] * U], OLA = (p) => [230 - p[0] * U, GORA + p[1] * U];
  const LAMPA = [346, 50];

  const linia = (Q, c, a, w) => { g.beginPath(); krzywa(g, Q); g.strokeStyle = rgb(c, a); g.lineWidth = w / Math.sqrt(sk); g.stroke(); };
  function fala(a, b, t, al, amp = 3.2) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L; g.beginPath();
    for (let x = 0; x <= L; x += 2) { const e = Math.min(1, x / 14, (L - x) / 14), s = Math.sin((x - t * 20) / 13 * Math.PI * 2) * amp * e, X = a[0] + dx * x / L + nx * s, Y = a[1] + dy * x / L + ny * s; x ? g.lineTo(X, Y) : g.moveTo(X, Y); }
    g.strokeStyle = rgb(KOL.fizyka, al); g.lineWidth = 1.5 / Math.sqrt(sk); g.stroke(); }

  function osoba(M, s, a, ola, z = 0) {
    const P = profil(s, ola).map(M), f = (Q, w = 1.4, k = 1) => linia(Q.map(M), CIEPLY, a * k, w);
    g.beginPath(); krzywa(g, P); g.fillStyle = 'rgba(14,13,11,.55)'; g.fill();
    linia(P, CIEPLY, a, 1.5);
    // usta: kreska od kącika warg w głąb policzka; w uśmiechu idzie do góry
    f(usta(s));
    // policzek układa się w fałd, a w kąciku oka zbierają się drobne zmarszczki: bez nich uśmiech byłby samymi ustami
    if (s > .05) { f(FALD, 1, .30 * s); f([[.178, .540], [.202, .530]], .9, .5 * s); f([[.182, .556], [.209, .557]], .9, .5 * s); }
    { const G = powiekaG(s, z).map(M), D2 = powiekaD(s).map(M); g.save(); g.beginPath(); krzywa(g, G); for (let i = D2.length - 1; i >= 0; i--) g.lineTo(D2[i][0], D2[i][1]); g.closePath(); g.clip();
      const [ox, oy] = M([.081, .553]); g.beginPath(); g.ellipse(ox, oy, .013 * U, .024 * U, 0, 0, 7); g.fillStyle = rgb(CIEPLY, a * .8); g.fill(); const [zx, zy] = M([.077, .553]); g.beginPath(); g.ellipse(zx, zy, .006 * U, .012 * U, 0, 0, 7); g.fillStyle = 'rgba(14,13,11,.9)'; g.fill(); g.restore(); }
    f(powiekaG(s, z), 1.5); f(powiekaD(s), 1, .75);
    f([[.022, .468 - .004 * s], [.085, .441 - .005 * s], [.165, .456]], 1.8, .9);   // brew
    f([[.004, .742], [.022, .722], [.036, .744]], 1.1, .7);   // skrzydełko nosa
    if (ola) { // włosy do ramion, odgarnięte za ucho
      f([[.045, .185], [.12, .20], [.25, .30], [.38, .42], [.50, .50], [.60, .50], [.70, .60], [.72, .80], [.70, 1.0], [.74, 1.16]], 1.3, .8);
      f([[.10, .10], [.32, .13], [.56, .28], [.76, .50], [.83, .78], [.84, 1.0], [.88, 1.18]], 1.1, .5);
      f([[.30, .0], [.62, .10], [.88, .36], [.98, .66], [.97, .95], [1.0, 1.18]], 1.1, .5);
      f([[.55, -.03], [.86, .03], [1.05, .25], [1.09, .55], [1.07, .85], [1.10, 1.16], [1.04, 1.22], [.90, 1.21], [.74, 1.16]], 1.4, .95);
    } else { // krótkie włosy: linia nad czołem, bok przy uchu i kosmyki w stronę karku
      f([[.045, .185], [.095, .235], [.17, .245], [.25, .225]], 1.2, .6); f([[.50, .43], [.475, .50], [.485, .575], [.525, .61]], 1.1, .55);
      f([[.655, .60], [.70, .69], [.775, .755], [.85, .79]], 1.2, .7);
      for (const [x, y, k] of [[.20, .075, 1], [.33, .055, 1], [.47, .05, 1], [.61, .07, 1], [.74, .13, 1], [.84, .225, 1]]) { const an = Math.atan2(y - .55, x - .45) + 1.45; f([[x, y], [x + .035 * k * Math.cos(an), y + .035 * k * Math.sin(an) + .006], [x + .075 * k * Math.cos(an), y + .075 * k * Math.sin(an) + .022]], 1, .32); }
    }
  }
  const ucho = (M, a) => linia([[.545, .54], [.60, .515], [.645, .56], [.63, .655], [.575, .725], [.545, .69]].map(M), CIEPLY, a * .75, 1.2);
  function drogi(M, t, a, fala1, paciorki) {
    for (const d of DROGI) WLOKNA.forEach((o, w) => { g.beginPath(); d.s.forEach((p, i) => { const u = i / (d.s.length - 1), e = Math.sin(Math.PI * u) * (1 + .35 * Math.sin(u * 7 + w * 2.1)), [x, y] = M([p[0] + o * d.sz * e * .5, p[1] + o * d.sz * e]); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.strokeStyle = rgb(KOL.biologia, a * (.16 + .1 * (w % 2))); g.lineWidth = .9 / Math.sqrt(sk); g.stroke(); });
    // predykcje: stała linia na każdej drodze, po której wolno idzie jaśniejsze miejsce w stronę receptorów; na drodze od oka kończy się we wzgórzu. Po fali zaskoczenia jaśnieje
    for (const d of DROGI) { const n = d.s.length - 1, zm = fala1 >= 0 ? Math.max(0, Math.min(1, (fala1 - d.t0 - d.dl * .6) / .6)) * Math.max(0, Math.min(1, (4.2 - fala1) / 1.2)) : 0;
      for (let i = Math.round(d.od * n); i < n; i++) { const u = i / n, k = .5 + .5 * Math.sin((u * d.dl * 3 + t * .5) * Math.PI * 2), [x, y] = M(d.s[i]), [x2, y2] = M(d.s[i + 1]);
        g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.strokeStyle = rgb(PREDYKCJE, a * (.34 + .16 * k + .45 * zm)); g.lineWidth = (1.7 + .7 * zm) / Math.sqrt(sk); g.stroke(); } }
    // od receptorów: czerwone paciorki, większe i jaśniejsze tam, gdzie właśnie idzie zaskoczenie
    if (!paciorki) return;
    for (const d of DROGI) { const n = Math.round(9 * d.dl); for (let i = 0; i < n; i++) { const u = ((t * .22 / d.dl + i / n) % 1), p = naDrodze(d.s, u), o = WLOKNA[(i * 5 + 1) % 6] * d.sz * Math.sin(Math.PI * u), [x, y] = M([p[0] + o * .5, p[1] + o]), cz = d.t0 + u * d.dl, w = fala1 >= 0 ? Math.exp(-Math.pow((cz - fala1) / .32, 2)) : 0;
      g.beginPath(); g.arc(x, y, 1.3 + 1.7 * w, 0, 7); g.fillStyle = rgb(POMIAR, a * (.5 + .5 * w)); g.fill(); } }
  }

  function rysuj(t) {
    const c = t % 9, sO = gl(.6, 2.1, c) * (1 - gl(5.2, 7.4, c)), sT = gl(3.2, 4.7, c) * (1 - gl(6.4, 8.4, c)), zO = mrugniecie(c, 2.9), zT = mrugniecie(c, 5.7), fT = c > 1.2 && c < 5.7 ? (c - 1.2) * .95 : -1, fO = c > 3.9 && c < 7.6 ? (c - 3.9) * 1.05 : -1;
    const dy = waski ? 36 : 0;   // na wąskim ekranie rysunek schodzi pod nazwy, które stoją nad nim
    g.setTransform(D * sk, 0, 0, D * sk, 0, 0); g.clearRect(0, 0, W, H + 110); g.translate(0, dy); g.lineCap = g.lineJoin = 'round';
    // lampa
    const a1 = al.fizyka; g.beginPath(); g.moveTo(LAMPA[0], -dy); g.lineTo(LAMPA[0], 22); g.moveTo(LAMPA[0] - 24, 44); g.quadraticCurveTo(LAMPA[0] - 20, 23, LAMPA[0], 22); g.quadraticCurveTo(LAMPA[0] + 20, 23, LAMPA[0] + 24, 44); g.closePath(); g.strokeStyle = rgb(CIEPLY, .35 + .35 * a1); g.lineWidth = 1.4 / Math.sqrt(sk); g.stroke();
    g.beginPath(); g.arc(LAMPA[0], 46, 5, 0, Math.PI); g.fillStyle = rgb(KOL.fizyka, .35 + .65 * a1); g.fill();
    osoba(OLA, sO, .30 + .55 * Math.max(kon, al.psychologia, al.socjologia * .6), true, zO); osoba(TY, sT, .85, false, zT);
    for (const d of DYS) { const k = al[d] * (1 - kon); if (k > .12) linia(profil(sT).map(TY), KOL[d], .55 * k, 1.9); }
    // popiersia bledną ku dołowi
    { const q = g.createLinearGradient(0, H - 92, 0, H - 18); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = q; g.fillRect(0, H - 92, W, 92); g.globalCompositeOperation = 'source-over'; }
    // światło: z lampy na twarz Oli, od niej na boki, a jedna fala do Twojego oka
    const pol = OLA([-.045, .645]), oko = TY(OKO);
    fala([LAMPA[0] - 5, 53], pol, t, .9 * a1); fala([LAMPA[0] - 1, 55], OLA([-.005, .40]), t + .3, .45 * a1);
    fala(pol, [oko[0] - 8, oko[1] + 2], t, .95 * a1); for (const [dx, dy, k] of [[70, 78, .34], [96, 40, .34], [52, 90, .26]]) fala(pol, [pol[0] + dx, pol[1] + dy], t, k * a1, 2.4);
    drogi(TY, t, al.biologia, fT, true); ucho(TY, .85); drogi(OLA, t + .7, al.biologia * .5, -1, true); ucho(OLA, .30 + .55 * Math.max(kon, al.psychologia, al.socjologia * .6));
    // rozpoznanie: rysy Oli, na których się opiera
    if (al.psychologia > .02) { const k = al.psychologia * (1 - .5 * kon); g.save(); g.shadowColor = rgb(KOL.psychologia, .8 * k * (1 - kon)); g.shadowBlur = 7 * D * (1 - kon); const f = (Q, w) => linia(Q.map(OLA), KOL.psychologia, .9 * k, w), s = sO;
      f(powiekaG(s, zO), 1.6); f([[.022, .468 - .004 * s], [.085, .441 - .005 * s], [.165, .456]], 1.9);
      f([[.022, .505], [.018, .54], [-.026, .612], [-.052, .684], [-.064, .712], [-.012, .748]], 1.6); g.restore(); }
    // spojrzenie w obie strony i uśmiechy
    if (al.socjologia > .02) { const k = al.socjologia, A = OLA(OKO), B = TY(OKO); g.setLineDash([5, 6]); g.lineDashOffset = 0; g.beginPath(); g.moveTo(A[0] + 9, A[1] - 1); g.quadraticCurveTo(346, A[1] - 30, B[0] - 9, B[1] - 1); g.strokeStyle = rgb(KOL.socjologia, .75 * k); g.lineWidth = 1.5 / Math.sqrt(sk); g.stroke(); g.setLineDash([]);
      for (const [M, s] of [[OLA, sO], [TY, sT]]) if (s > .02) { const q = k * s * (1 - .55 * kon); linia(usta(s).map(M), KOL.socjologia, q, 1.7); linia(FALD.map(M), KOL.socjologia, q * .5, 1.1); linia(powiekaD(s).map(M), KOL.socjologia, q * .8, 1.2); } }
  }

  // stan: '' cała scena, inaczej jedna dyscyplina; akapit pod ryciną zapala zdanie tej samej dyscypliny
  const akapit = (() => { let e = root.closest('figure') || root; do e = e.nextElementSibling; while (e && e.tagName !== 'P'); return e; })(), zdania = {};
  if (akapit) { let teraz = null; for (const n of [...akapit.childNodes]) { const d = n.nodeType === 1 && n.tagName === 'A' && DYS.find((x) => n.getAttribute('href') === '/wiki/' + x + '/'); if (d) { teraz = document.createElement('span'); teraz.className = 'us-z'; zdania[d] = teraz; akapit.insertBefore(teraz, n); } if (teraz) teraz.appendChild(n); } }
  const ustaw = (d) => { glosno(rama); szkla = d === szkla ? '' : d; root.dataset.szkla = szkla; if (akapit) akapit.dataset.szkla = szkla; tagi.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.d === szkla))); zdaniaR.forEach((e, i) => e.classList.toggle('on', i === (szkla ? ZDANIE[szkla] : 0))); DYS.forEach((x) => zdania[x] && zdania[x].classList.toggle('on', x === szkla)); if (cicho()) { ustal(); rysuj(4.6); } };
  const ustal = () => { DYS.forEach((x) => { al[x] = !szkla || szkla === x ? 1 : .1; }); kon = szkla ? 0 : 1; };
  tagi.forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); ustaw(b.dataset.d); }));
  document.addEventListener('click', (e) => { if (szkla && !graj.contains(e.target) && !(akapit && akapit.contains(e.target)) && !(e.target.closest && e.target.closest('.td-w'))) ustaw(szkla); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && szkla) ustaw(szkla); });

  let widac = false, ost = 0, czas = Number(root.dataset.t || 0), klatki = 0, stoi = false;
  graj.addEventListener('click', () => { stoi = !stoi; graj.dataset.stan = stoi ? 'stoi' : 'gra'; graj.setAttribute('aria-label', stoi ? 'Odtwórz' : 'Pauza'); });
  const klatka = (now) => { if (!widac) { ost = 0; return; } if (cicho()) { ost = 0; ustal(); rysuj(4.6); setTimeout(() => requestAnimationFrame(klatka), 400); return; }
    const dt = Math.min(.05, (now - (ost || now)) / 1000); ost = now; if (!stoi) czas += dt; const k = 1 - Math.exp(-dt * 7);
    DYS.forEach((x) => { al[x] += ((!szkla || szkla === x ? 1 : .1) - al[x]) * k; }); kon += ((szkla ? 0 : 1) - kon) * k; rysuj(czas); klatki++; requestAnimationFrame(klatka); };
  rozmiar(); new ResizeObserver(() => { rozmiar(); if (!widac || cicho()) { ustal(); rysuj(cicho() ? 4.6 : czas); } }).observe(cv);
  if (root.dataset.t) { ustal(); rysuj(Number(root.dataset.t)); if (root.dataset.start) { ustaw(root.dataset.start); ustal(); rysuj(Number(root.dataset.t)); } return; }
  new IntersectionObserver((es) => { const byl = widac; widac = es[0].isIntersecting; if (widac && !byl) requestAnimationFrame(klatka); }, { threshold: .35 }).observe(root);
}
