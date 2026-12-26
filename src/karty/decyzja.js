// Rycina żywa karty Eksperyment Libeta: kiedy decydujesz o ruchu. Trzyma dwa odczyty na jednym rysunku (jego słowa, 2026-12-26: *it is a
// standard interpretation that misses the measurements and the gradient and the action sequence and the from myslenie to slowa… you MUST
// hold both perspectives, standard and ours*). U góry dwa pomiary, EEG i raport, i odstęp Libeta między nimi. Na dole aktywność, która
// schodzi od obszarów dalszych od ręki do bliższych, od zgody na zadanie do ruchu.
//
// Czas leży na osi liniowo: wczesna część potencjału około 2 s przed ruchem w przeddodatkowym i dodatkowym polu ruchowym, zaraz potem
// w korze przedruchowej, późna około 0,4 s w korze ruchowej (Shibasaki i Hallett 2006). Odstęp 0,35 s (Libet i in. 1983). Krzywa jest
// schematyczna. Niebieski to predykcje, które schodzą do ręki, jak w animacjach.
import { kroki, gl, mix } from './rycina.js';
import { dlon, rekaw } from './wahania.js';

const CIEPLY = '235,227,211', BLEKIT = '95,143,255';
// kroki: EEG, raport, wniosek Libeta, dwa pomiary, czy i jak / kiedy, predykcje schodzą do ręki, potencjał gotowości, odpowiedź
const TRWA = [7.6, 9, 9, 9.6, 8, 10.4, 8.4, 3];
const T2 = -2, TP = -1.82, T4 = -.4, TW = -.15, TO = TW - .35;
// napięcie w chwili t (0 to ruch), od 0 do 1: powoli od 2 s, stromo od 0,4 s, spadek po ruchu
const napiecie = (t) => { if (t > 0) return Math.max(0, 1 - gl(0, .3, t)); const w = Math.max(0, (t + 2.3) / 1.9), p = Math.max(0, (t + .56) / .56); return .28 * Math.pow(Math.min(1.21, w), 1.5) / Math.pow(1.21, 1.5) + .72 * Math.pow(p, 2.3); };
const RZEDY = [['pre', T2], ['sma', T2], ['pm', TP], ['m1', T4]];

export function decyzja(root) {
  if (!root || root.dataset.gra) return; root.dataset.gra = '1';
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), tag = Object.fromEntries([...root.querySelectorAll('.ryc-tag')].map((e) => [e.dataset.n, e]));
  const INK = getComputedStyle(root).getPropertyValue('--ink').trim() || '#8fc4bf';
  let D = 1, W = 0, H = 0, X = () => 0, xZ = [0, 0], TLO = '#0e0d0b';
  const Y0 = 138, YG = 34, YR = 168, YP = 218, RZ = 31, YH = YP + RZ * 5 + 16, YO = 414;
  const poloz = (n, x, y, k) => { const e = tag[n]; e.style.left = x + 'px'; e.style.top = y + 'px'; e.dataset.k = k || ''; };
  const uloz = () => { const r = cv.getBoundingClientRect(); if (!r.width) return; TLO = getComputedStyle(root).backgroundColor; D = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    const x0 = W * .87, x2 = W * .3; X = (t) => x0 + t * (x0 - x2) / 2; xZ = [2, W * .17];
    poloz('eeg', 2, Y0 - 34, 'l'); poloz('chec', X(TW) - 9, YR, 'r'); poloz('raport', W - 2, YR + 30, 'r'); poloz('libet', X(TO) - 9, 14, 'r'); poloz('czy', 2, YP - 24, 'l'); poloz('kiedy', (X(T2) + X(0)) / 2, YP);
    RZEDY.forEach(([n, t], i) => (n === 'm1' ? poloz(n, X(t) - 8, YP + RZ * (i + 1), 'r') : poloz(n, X(t) + 10, YP + RZ * (i + 1), 'l'))); poloz('nasza', 2, YP + RZ * 5 + 8, 'l');
    poloz('oz', 2, YO + 14, 'l'); tag.oz.textContent = W > 520 ? 'zgoda, raz przed serią' : 'zgoda'; poloz('o2', X(T2), YO + 14); poloz('o4', X(T4), YO + 14); poloz('o0', X(0) + 6, YO + 14); };
  const lin = (d, s, w, kr) => { g.beginPath(); d(); g.strokeStyle = s; g.lineWidth = w; g.setLineDash(kr || []); g.stroke(); g.setLineDash([]); };

  function rysuj(t, B) {
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round';
    const biegE = mix(-2.35, .32, Math.max(0, Math.min(1, (t - B[0] - 3) / 3.4))), rap = gl(B[1] + 4.4, B[1] + 6, t), lib = gl(B[2] + 3.4, B[2] + 4.4, t), nasze = gl(B[3] + .3, B[3] + 1.1, t), dwa = gl(B[3] + 3.4, B[3] + 4.2, t) * (1 - gl(B[4], B[4] + .6, t)), zgoda = gl(B[0] + .4, B[0] + 1.2, t);
    const czy = gl(B[4] + 2.2, B[4] + 3.2, t), kied = gl(B[4] + 4.4, B[4] + 5.6, t), biegK = mix(-2.35, .32, Math.max(0, Math.min(1, (t - B[5] - 3.4) / 5))), kas = t >= B[5] + 3.2, pasA = gl(B[6] + 2.4, B[6] + 3.2, t), pasB = gl(B[6] + 4.2, B[6] + 5, t), oba = gl(B[7], B[7] + .8, t);
    const cofa = mix(1, .64, gl(B[4], B[4] + .8, t) * (1 - oba));   // odczyt Libeta przygasa, kiedy mowa o sekwencji, i wraca w ostatnim kroku
    const V = (s) => Y0 - napiecie(s) * (Y0 - YG);
    // pasma: powolna część krzywej nad pierwszymi stopniami, stroma nad korą ruchową
    for (const [a, od, dok] of [[pasA, T2, T4], [pasB, T4, 0]]) if (a > 0) { g.fillStyle = `rgba(${BLEKIT},${(od === T2 ? .09 : .2) * a})`; g.fillRect(X(od), YG - 6, X(dok) - X(od), YP + RZ * 4 + 12 - YG + 6); }
    lin(() => { g.moveTo(2, Y0); g.lineTo(W - 4, Y0); }, `rgba(${CIEPLY},.32)`, 1);
    lin(() => { g.moveTo(X(0), YG); g.lineTo(X(0), YH - 4); }, `rgba(${CIEPLY},${.42 * gl(0, .4, biegE + .02)})`, 1);
    if (biegE > -2.34) { g.beginPath(); for (let s = -2.35; s <= biegE; s += .012) s === -2.35 ? g.moveTo(X(s), V(s)) : g.lineTo(X(s), V(s)); g.strokeStyle = INK; g.lineWidth = mix(3, 4.4, dwa); g.stroke(); g.lineTo(X(biegE), Y0); g.lineTo(X(-2.35), Y0); g.closePath(); g.fillStyle = INK; g.globalAlpha = .11; g.fill(); g.globalAlpha = 1; }
    // raport: składany po ruchu, wskazuje chwilę przed nim
    if (rap > 0) { const xa = X(.27), xb = X(TW), k = (u) => { const m = 1 - u; return [m * m * xa + 2 * m * u * (xa + xb) / 2 + u * u * xb, YR + 2 * m * u * 26]; }; lin(() => { for (let u = 0; u <= rap + 1e-6; u += .04) { const [x, y] = k(u); u ? g.lineTo(x, y) : g.moveTo(x, y); } }, `rgba(${CIEPLY},${mix(.8, 1, dwa)})`, mix(1.4, 2.2, dwa), [3, 4]); g.beginPath(); g.arc(xa, YR, 2.6, 0, 7); g.fillStyle = `rgba(${CIEPLY},.9)`; g.fill();
      if (rap > .96) { lin(() => { g.moveTo(xb, YR - 5); g.lineTo(xb, V(TW) + 4); }, `rgba(${CIEPLY},.6)`, 1.1, [4, 5]); g.beginPath(); g.arc(xb, YR, 4.5, 0, 7); g.fillStyle = '#e2ddd4'; g.fill(); } }
    // odstęp Libeta między pomiarami
    if (lib > 0) { const a = lib * cofa, xa = X(TO), xb = mix(xa, X(TW), lib); lin(() => { g.moveTo(xa, 14); g.lineTo(xb, 14); g.moveTo(xa, 8); g.lineTo(xa, 20); if (lib > .98) { g.moveTo(xb, 8); g.lineTo(xb, 20); } }, `rgba(${CIEPLY},${a})`, 1.7); lin(() => { g.moveTo(xa, 24); g.lineTo(xa, V(TO) - 4); if (lib > .98) { g.moveTo(xb, 24); g.lineTo(xb, V(TW) - 4); } }, `rgba(${CIEPLY},${.4 * a})`, 1, [2, 5]); }
    // sekwencja: zgoda na zadanie, przerwa, potem stopnie coraz bliżej ręki
    const bar = (x, x1, y, a) => { if (x1 <= x) return; g.fillStyle = `rgba(${BLEKIT},${a})`; g.beginPath(); g.roundRect(x, y - 7, x1 - x, 14, 2); g.fill(); };
    if (czy > 0) bar(xZ[0], mix(xZ[0], xZ[1], czy), YP, .85);
    // „kiedy” obejmuje całą sekwencję aż do ręki, więc nie ma jednej chwili
    if (kied > 0) { const xa = X(T2), xb = mix(xa, X(0), kied); lin(() => { g.moveTo(xa, YP); g.lineTo(xb, YP); if (kied > .98) { g.moveTo(xb, YP - 6); g.lineTo(xb, YP + 6); } }, `rgba(${BLEKIT},.95)`, 2); lin(() => { g.moveTo(xZ[1] + 4, YP); g.lineTo(xa - 2, YP); }, `rgba(${BLEKIT},${.6 * kied})`, 1.4, [2, 6]); }
    if (kas) { const grot = (x, y) => { g.moveTo(x - 4, y - 5); g.lineTo(x, y); g.lineTo(x + 4, y - 5); };
      RZEDY.forEach(([n, od], i) => { const y = YP + RZ * (i + 1); bar(X(od), X(Math.min(0, biegK)), y, n === 'm1' ? 1 : .66); if (i && biegK > od) lin(() => { g.moveTo(X(od) + 1, y - RZ + 7); g.lineTo(X(od) + 1, y - 8); grot(X(od) + 1, y - 8); }, `rgba(${BLEKIT},1)`, 2); });
      if (biegK > 0) lin(() => { g.moveTo(X(0), YP + RZ * 4); g.lineTo(X(0), mix(YP + RZ * 4, YH - 32, gl(0, .12, biegK))); grot(X(0), mix(YP + RZ * 4, YH - 32, gl(0, .12, biegK))); }, `rgba(${BLEKIT},1)`, 2.4); }
    // ręka leży przy chwili ruchu i rusza się z nim
    { const s0 = Math.max(biegE < .32 ? biegE : -1, biegK > -2.3 && biegK < .32 ? biegK : -1), s = s0 > 0 ? Math.abs(Math.sin(s0 / .3 * Math.PI * 2)) * (1 - s0 / .32) : 0, r = 28; g.save(); g.translate(X(0), YH + 4 - s * 9); g.rotate(-s * .25); g.scale(r, r); dlon(g); g.fillStyle = TLO; g.fill(); if (biegE > 0) { g.fillStyle = `rgb(${CIEPLY})`; g.fill(); } g.strokeStyle = `rgba(${CIEPLY},.9)`; g.lineWidth = 1.3 / r; g.stroke(); rekaw(g, .001); g.stroke(); g.restore(); }
    lin(() => { g.moveTo(X(T2), YO); g.lineTo(X(0), YO); for (const q of [T2, T4, 0]) { g.moveTo(X(q), YO - 4); g.lineTo(X(q), YO + 4); } }, `rgba(${CIEPLY},.42)`, 1); if (zgoda > 0) lin(() => { const xm = (xZ[1] + X(T2)) / 2; g.moveTo(xZ[0], YO); g.lineTo(xm - 5, YO); g.moveTo(xm + 5, YO); g.lineTo(X(T2), YO); g.moveTo(xm - 8, YO + 5); g.lineTo(xm - 2, YO - 5); g.moveTo(xm + 2, YO + 5); g.lineTo(xm + 8, YO - 5); }, `rgba(${CIEPLY},${.42 * zgoda})`, 1);
    const w = (n, a) => { tag[n].style.opacity = String(a); }, wid = (od) => (kas ? gl(od, od + .15, biegK) : 0);
w('eeg', gl(B[0] + 3.2, B[0] + 4, t)); w('chec', gl(B[1] + 5.6, B[1] + 6.4, t)); w('raport', gl(B[1] + 4.2, B[1] + 4.8, t)); w('libet', lib * cofa); w('nasza', nasze); w('czy', czy); w('oz', zgoda); w('kiedy', gl(B[4] + 4.6, B[4] + 5.4, t)); RZEDY.forEach(([n, od]) => w(n, wid(od)));
  }
  kroki(root, { trwa: TRWA, rysuj, uloz });
}
