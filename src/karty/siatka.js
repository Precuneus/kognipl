import { kroki, gl, mix } from './rycina.js';
import { dymki } from './dymki.js';
// Rycina karty Komórki miejsca i komórki siatki: szczur chodzi swobodnie, kropka zostaje tam, gdzie był, kiedy jedna komórka była aktywna.
// Siatki nie widać na podłodze, składa się z zapisu i dopiero w ostatnim kroku łączą ją linie. Zegar w rogu pokazuje, że przyspieszona część to minuty chodzenia (przegląd 2026-12-27). Droga i aktywność są zasymulowane.
const TRWA = [5, 7.5, 8, 4], OBROT = .14, DT = .04, CALY = 620, CIEPLY = '235,227,211', TEMPO = 2;
const los = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// w węższym pokoju telefonu odstęp jest mniejszy, żeby zmieściło się tyle samo trójkątów
const odstep = (A) => (A < 1.4 ? .3 : .4);
const wezly = (A) => { const ODSTEP = odstep(A); const o = []; for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) { const a = (i + j / 2) * ODSTEP, b = j * ODSTEP * Math.sqrt(3) / 2, x = A / 2 + a * Math.cos(OBROT) - b * Math.sin(OBROT), y = .5 + a * Math.sin(OBROT) + b * Math.cos(OBROT); if (x > .06 && x < A - .06 && y > .06 && y < .94) o.push([x, y]); } return o; };
// chód z bezwładnością: kierunek zmienia się łagodnie, a przy ścianie szczur zawraca łukiem
function chod(ziarno, A) {
  const r = los(ziarno), W = wezly(A), SIGMA = odstep(A) * .13, d = [], k = []; let x = A * .2, y = .74, f = -.5, w = 0, v = .24;
  for (let t = 0; t < CALY; t += DT) {
    w += (-1.1 * w) * DT + (r() + r() - 1) * 3.4 * Math.sqrt(DT); const m = .09, sx = x < m ? 1 : x > A - m ? -1 : 0, sy = y < m ? 1 : y > 1 - m ? -1 : 0;
    if (sx || sy) { const cel = Math.atan2(sy, sx), roz = Math.atan2(Math.sin(cel - f), Math.cos(cel - f)); f += Math.max(-4.6, Math.min(4.6, roz * 4)) * DT; w *= .9; v += (.13 - v) * 3 * DT; }
    f += w * DT; v += (.24 - v) * DT + (r() - .5) * .05 * Math.sqrt(DT); x = Math.max(.045, Math.min(A - .045, x + Math.cos(f) * v * DT)); y = Math.max(.045, Math.min(.955, y + Math.sin(f) * v * DT)); d.push([x, y, f]);
    let q = 9; for (const [a, b] of W) q = Math.min(q, (a - x) ** 2 + (b - y) ** 2); if (r() < Math.exp(-q / (2 * SIGMA ** 2)) * .2) k.push([x, y, t]);
  }
  return { d, k, W, o: odstep(A) };
}
// nowa droga po ↻ liczy się dopiero wtedy, gdy szczur odwiedził każdy wierzchołek
const pelna = (c) => c.W.every(([a, b]) => c.k.filter(([x, y]) => Math.hypot(x - a, y - b) < c.o * .3).length >= 8);
export function siatka(root) {
  if (!root || root.dataset.gra) return; root.dataset.gra = '1';
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), INK = getComputedStyle(root).getPropertyValue('--ink').trim() || '#8fc4bf'; let D = 1, W = 0, H = 0, S = 1, C = null, TLO = '#0e0d0b', ziarno = Number(root.dataset.ziarno || 4), TU = { n: 0, czas: 0, a: 0, sia: 0 }, zegar = root.querySelector('.sk-zegar');
  const uloz = () => { const r = cv.getBoundingClientRect(); if (!r.width) return; const nowa = Math.abs(r.width - W) > .5; TLO = getComputedStyle(root).backgroundColor; D = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; S = H - 4; cv.width = Math.round(W * D); cv.height = Math.round(H * D); if (nowa || !C) C = chod(ziarno, (W - 4) / S); };
  function szczur(i, a) { const [x, y, f] = C.d[i], X = (q) => 2 + q * S, r = 13;
    g.globalAlpha = a; g.strokeStyle = '#cfc3ac'; g.lineWidth = 2; g.beginPath(); for (let n = 0; n <= 9; n++) { const q = C.d[Math.max(0, i - 3 - n * 2)]; const px = X(q[0]) - Math.cos(q[2]) * r * .8, py = X(q[1]) - Math.sin(q[2]) * r * .8; n ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
    g.save(); g.translate(X(x), X(y)); g.rotate(f); g.fillStyle = '#cfc3ac'; g.strokeStyle = TLO; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(r * 1.5, 0); g.bezierCurveTo(r * 1.1, -r * .42, r * .5, -r * .5, 0, -r * .62); g.bezierCurveTo(-r * .7, -r * .74, -r * 1.05, -r * .4, -r * 1.05, 0); g.bezierCurveTo(-r * 1.05, r * .4, -r * .7, r * .74, 0, r * .62); g.bezierCurveTo(r * .5, r * .5, r * 1.1, r * .42, r * 1.5, 0); g.fill(); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.arc(r * .72, s * r * .42, r * .25, 0, 7); g.fill(); g.stroke(); } g.restore(); g.globalAlpha = 1; }
  function rysuj(t, B) {
    if (!C) return; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round'; const X = (q) => 2 + q * S;
    const wolno = Math.min(t, B[2] + 2) * TEMPO, szyb = Math.max(0, Math.min(1, (t - B[2] - 2) / 5.4)), czas = mix(wolno, CALY - 1, szyb * szyb), n = Math.min(C.d.length - 1, Math.floor(czas / DT)), sia = gl(B[3] + .3, B[3] + 1.8, t);
    g.strokeStyle = `rgba(${CIEPLY},.4)`; g.lineWidth = 1.5; g.strokeRect(2, 2, W - 4, S);
    g.beginPath(); for (let i = 0; i <= n; i += 3) { const [x, y] = C.d[i]; i ? g.lineTo(X(x), X(y)) : g.moveTo(X(x), X(y)); } g.strokeStyle = `rgba(${CIEPLY},${mix(mix(.4, .13, szyb), .07, sia)})`; g.lineWidth = 1; g.stroke();
    if (sia > 0) { g.beginPath(); C.W.forEach(([a, b], i) => C.W.slice(i + 1).forEach(([c, d]) => { if (Math.abs(Math.hypot(a - c, b - d) - C.o) < .01) { g.moveTo(X(a), X(b)); g.lineTo(X(c), X(d)); } })); g.strokeStyle = `rgba(${CIEPLY},${.75 * sia})`; g.lineWidth = 1.6; g.stroke(); }
    { g.fillStyle = INK; for (const [x, y, s] of C.k) { if (s > czas) break; const swieza = szyb ? 0 : Math.max(0, 1 - (czas - s) / .9); g.globalAlpha = .9; g.beginPath(); g.arc(X(x), X(y), (szyb ? mix(3.4, 2.5, szyb) : 3.4) + swieza * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
    const a = 1 - gl(0, .06, szyb); if (a > 0) szczur(n, a); TU = { n, czas, a, sia };
    const z = Math.floor(czas / 60) + ' min ' + String(Math.floor(czas % 60)).padStart(2, '0') + ' s'; if (zegar.textContent !== z) zegar.textContent = z;
  }
  // co leży pod naciśnięciem w tej chwili: szczur, kropka, linia siatki, droga albo sam pokój
  const odc = (x, y, a, b, c, d) => { const l = (c - a) ** 2 + (d - b) ** 2, u = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)); return Math.hypot(x - a - u * (c - a), y - b - u * (d - b)); };
  dymki(root, { klucze: ['szczur', 'kropka', 'linie'], gdzie: (x, y) => { if (!C) return null; const X = (z) => 2 + z * S, z = C.d[TU.n]; if (TU.a > .3 && Math.hypot(x - X(z[0]), y - X(z[1])) < 24) return 'szczur';
    if (C.k.some(([a, b, s]) => s <= TU.czas && Math.hypot(x - X(a), y - X(b)) < 8)) return 'kropka';
    if (TU.sia > .5 && C.W.some(([a, b], i) => C.W.slice(i + 1).some(([c, d]) => Math.abs(Math.hypot(a - c, b - d) - C.o) < .01 && odc(x, y, X(a), X(b), X(c), X(d)) < 8))) return 'linie';
    for (let i = 0; i <= TU.n; i += 3) if (Math.hypot(x - X(C.d[i][0]), y - X(C.d[i][1])) < 6) return 'droga'; return 'pokoj'; } });
  kroki(root, { trwa: TRWA, rysuj, uloz, znowu: () => { do { ziarno = (Math.random() * 1e9) | 0; C = chod(ziarno, (W - 4) / S); } while (!pelna(C)); } });
}
