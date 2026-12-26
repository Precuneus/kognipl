// Drzwi: przycisk, który prowadzi na inną stronę (*Zobacz w atlasie*, *Otwórz kartę*), przewiduje, którędy wejdzie kursor.
// Kiedy kursor się zbliża, na krawędzi stoi niebieska kreska tam, gdzie przycisk się go spodziewa. Wejście w tym miejscu niczego nie
// zmienia, a wejście gdzie indziej rozlewa czerwień od miejsca, w którym kursor naprawdę wszedł, tym szerzej, im dalej było od kreski,
// i kreska przechodzi tam za nim. Barwy są te same co w filmach: predykcja niebieska, błąd predykcyjny czerwony.
// Kreska idzie za kierunkiem ruchu z opóźnieniem; bez niego w chwili wejścia stałaby zawsze tam, gdzie kursor, i nic by jej nie zaskoczyło.
// Ręka zwalnia przed celem, więc krótkie opóźnienie wystarczało tylko na szybki ruch, a przy spokojnym kreska zdążała za każdym skrętem
// (pomiar na ruchach ręki, 2026-12-26), więc blisko przycisku kreska prawie stoi. Kreska pojawia się wcześnie i po wejściu zostaje na chwilę, żeby oko zdążyło ją zobaczyć.
// Palec nie ma drogi do przycisku, więc nie ma czego przewidywać: czerwień rozlewa się od miejsca dotknięcia.
const ZASIEG = 420, KRESKA = 40, OPOZNIENIE = 0.25, BLISKO = 95, TRAFIENIE = 18, PUDLO = 54, ZOSTAJE = 700;   // px, px, s, px, px, px, ms
const SVG = 'http://www.w3.org/2000/svg';
const cicho = () => document.documentElement.classList.contains('roj-cicho') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const kl = (v) => Math.max(0, Math.min(1, v));

const stany = new WeakMap();
function stan(a) {
  let s = stany.get(a);
  if (s) return s;
  const plama = document.createElement('span'), svg = document.createElementNS(SVG, 'svg'), kreska = document.createElementNS(SVG, 'rect');
  plama.className = 'wrota-plama'; svg.setAttribute('class', 'wrota-kreska');
  for (const e of [plama, svg]) e.setAttribute('aria-hidden', 'true');
  svg.append(kreska); a.append(plama, svg);
  s = { a, plama, svg, kreska, w: 0, h: 0, s: 0, cel: 0, p: 0, jest: false, od: 0 };
  stany.set(a, s);
  return s;
}
// miejsce na obwodzie: od lewego górnego rogu zgodnie z zegarem, w px
const naObwodzie = (x, y, w, h) => {
  const g = y, d = h - y, l = x, p = w - x, m = Math.min(g, d, l, p);
  return m === g ? x : m === p ? w + y : m === d ? w + h + (w - x) : 2 * w + h + (h - y);
};
const roznica = (a, b, L) => { let d = (a - b) % L; if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d; };
// gdzie półprosta z punktu (x, y) w kierunku (vx, vy) przecina prostokąt od zewnątrz
function wejscie(x, y, vx, vy, w, h) {
  let t0 = -Infinity, t1 = Infinity;
  for (const [o, v, b] of [[x, vx, w], [y, vy, h]]) {
    if (Math.abs(v) < 1e-6) { if (o < 0 || o > b) return null; continue; }
    const a = -o / v, c = (b - o) / v;
    t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
  }
  if (t0 > t1 || t0 < 0) return null;
  return [Math.max(0, Math.min(w, x + vx * t0)), Math.max(0, Math.min(h, y + vy * t0))];
}
function rozlej(s, x, y, ile) {
  const R = Math.max(Math.hypot(x, y), Math.hypot(s.w - x, y), Math.hypot(x, s.h - y), Math.hypot(s.w - x, s.h - y)) * (0.25 + 0.75 * ile);
  const na = ' at ' + x.toFixed(1) + 'px ' + y.toFixed(1) + 'px)';
  s.plama.getAnimations().forEach((q) => q.cancel());
  s.plama.animate([
    { clipPath: 'circle(0px' + na, opacity: 0.25 + 0.17 * ile, easing: 'cubic-bezier(.2,.7,.3,1)' },
    { clipPath: 'circle(' + R.toFixed(1) + 'px' + na, opacity: 0.25 + 0.17 * ile, offset: 0.3 },
    { clipPath: 'circle(' + R.toFixed(1) + 'px' + na, opacity: 0 },
  ], { duration: 1000, easing: 'ease-out' });
  // litery jaśnieją, póki czerwień jest mocna, bo barwy kart miały na niej kontrast poniżej 4,5 (audyt 2026-12-26)
  if (s.litery) s.litery.cancel();   // inaczej barwa karty czytałaby się z poprzedniego rozjaśnienia
  const ink = getComputedStyle(s.a).color;
  s.litery = s.a.animate([{ color: '#f6efe4' }, { color: '#f6efe4', offset: 0.6 }, { color: ink }], { duration: 1000 });
}

// kierunek to droga z ostatnich kilkunastu pikseli, a nie z ostatniej klatki, bo powolny ruch przychodzi po jednym pikselu
const M = { x: 0, y: 0, vx: 0, vy: 0, t: 0, slad: [] };
let klatka = 0, bylo = 0;
function krok(teraz) {
  klatka = 0;
  const dt = Math.min(0.05, (teraz - (bylo || teraz)) / 1000); bylo = teraz;
  let zyje = false;
  // ręka, która stanęła, nie ma już kierunku
  const stoi = teraz - M.t > 180, v = stoi ? 0 : Math.hypot(M.vx, M.vy);
  document.querySelectorAll('.wrota').forEach((a) => {
    const r = a.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
    const x = M.x - r.left, y = M.y - r.top, daleko = Math.hypot(Math.max(0, -x, x - r.width), Math.max(0, -y, y - r.height));
    if (daleko > ZASIEG && !stany.has(a)) return;
    const s = stan(a);
    if (s.w !== r.width || s.h !== r.height) {
      s.w = r.width; s.h = r.height;
      s.svg.setAttribute('viewBox', '0 0 ' + s.w + ' ' + s.h);
      for (const [n, q] of [['x', 0], ['y', 0], ['width', s.w], ['height', s.h]]) s.kreska.setAttribute(n, q);
      s.kreska.setAttribute('stroke-dasharray', KRESKA + ' ' + (2 * (s.w + s.h) - KRESKA));
    }
    const L = 2 * (s.w + s.h);
    if (!s.jest) {
      const e = v > 12 && daleko > 0 && daleko < ZASIEG ? wejscie(x, y, M.vx, M.vy, s.w, s.h) : null;
      if (e) {
        s.cel = naObwodzie(e[0], e[1], s.w, s.h);
        if (s.p < 0.03) s.s = s.cel;
      }
      // pewność rośnie, póki ruch prowadzi do przycisku; ręka, która stanęła blisko, zostawia ją na chwilę
      const cel = e ? 1 : 0, tau = e ? 0.06 : stoi ? 1.2 : 0.35;
      s.p += (cel - s.p) * (1 - Math.exp(-dt / tau));
      // z daleka kreska idzie za ręką, a na ostatnich pikselach zostaje przy swoim, więc skręt tuż przed przyciskiem zaskakuje przy każdym tempie
      s.s += roznica(s.cel, s.s, L) * (1 - Math.exp(-dt / (OPOZNIENIE + 4 * kl(1 - daleko / BLISKO))));
    } else {
      s.s += roznica(s.cel, s.s, L) * (1 - Math.exp(-dt / 0.12));
      s.p += ((teraz - s.od < ZOSTAJE ? 1 : 0) - s.p) * (1 - Math.exp(-dt / (teraz - s.od < ZOSTAJE ? 0.05 : 0.25)));
    }
    s.s = ((s.s % L) + L) % L;
    s.kreska.setAttribute('stroke-dashoffset', (KRESKA / 2 - s.s).toFixed(2));
    const o = s.p * (s.jest ? 1 : kl(1.6 * (1 - daleko / ZASIEG)));
    s.svg.style.opacity = o.toFixed(3);
    s.a.style.setProperty('--widac', o.toFixed(3));   // rama przygasa, póki świeci kreska, bo na kartach biologii jest prawie tej samej barwy
    if (s.p > 0.01) zyje = true;
  });
  if (zyje || !stoi) klatka = requestAnimationFrame(krok); else bylo = 0;
}
const ruszaj = () => { if (!klatka && !cicho()) klatka = requestAnimationFrame(krok); };

addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const n = e.timeStamp;
  if (n - M.t > 400) M.slad.length = 0;
  M.slad.push([n, e.clientX, e.clientY]);
  while (M.slad.length > 2 && (n - M.slad[0][0] > 500 || (n - M.slad[1][0] > 30 && Math.hypot(e.clientX - M.slad[1][1], e.clientY - M.slad[1][2]) > 16))) M.slad.shift();
  const [t0, x0, y0] = M.slad[0], dt = (n - t0) / 1000;
  M.vx = dt > 0 ? (e.clientX - x0) / dt : 0; M.vy = dt > 0 ? (e.clientY - y0) / dt : 0;
  const bx = M.x, by = M.y;
  M.x = e.clientX; M.y = e.clientY; M.t = n;
  const a = e.target instanceof Element ? e.target.closest('.wrota') : null;
  document.querySelectorAll('.wrota').forEach((d) => { const s = stany.get(d); if (s && s.jest && d !== a) { s.jest = false; s.p = 0; } });
  if (a && !cicho()) {
    const s = stan(a);
    if (!s.jest) {
      const r = a.getBoundingClientRect();
      s.w = r.width; s.h = r.height; s.jest = true; s.od = performance.now();
      // miejsce wejścia: przecięcie ostatniego odcinka ruchu z krawędzią
      const w = wejscie(bx - r.left, by - r.top, M.x - bx, M.y - by, r.width, r.height) || [M.x - r.left, M.y - r.top];
      const gdzie = naObwodzie(w[0], w[1], r.width, r.height), blad = Math.abs(roznica(gdzie, s.s, 2 * (r.width + r.height)));
      const zaskoczenie = kl((1 - s.p * (1 - kl((blad - TRAFIENIE) / (PUDLO - TRAFIENIE))) - 0.2) / 0.6);
      s.cel = gdzie;
      if (zaskoczenie > 0.02) rozlej(s, w[0], w[1], zaskoczenie);
      a.dataset.zaskoczenie = zaskoczenie.toFixed(2);
    }
  }
  ruszaj();
}, { passive: true });
addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch' || cicho()) return;
  const a = e.target instanceof Element ? e.target.closest('.wrota') : null;
  if (!a) return;
  const s = stan(a), r = a.getBoundingClientRect();
  s.w = r.width; s.h = r.height;
  rozlej(s, e.clientX - r.left, e.clientY - r.top, 1);
}, { passive: true });
