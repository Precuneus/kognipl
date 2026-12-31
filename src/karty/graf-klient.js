// Krajobraz wiki w przeglądarce: miejsca kart przychodzą z budowania w dwóch miarach, wzdłuż odległości od receptorów i w poprzek niej (graf.js),
// a tu dostają piksele, żeby krajobraz wypełniał każdy ekran i żadna nazwa nie zachodziła na inną. Całość stoi bez przybliżania; nazwy kart w rodzinie pokazuje jej wskazanie.
// Na wysokim ekranie krajobraz staje pionowo, światło wchodzi od dołu.

const NS = 'http://www.w3.org/2000/svg';
const el = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
// zapisany wybór przełącznika Animacje wygrywa, a bez niego ustawienie systemu, jak w ziarno.js
const cicho = () => { if (document.documentElement.classList.contains('roj-cicho')) return true; let z = null; try { z = localStorage.getItem('kogni-animacje'); } catch (e) {} return z ? z === 'off' : matchMedia('(prefers-reduced-motion: reduce)').matches; };
const f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2), zakres = (a, v, b) => Math.max(a, Math.min(b, v));
// gładka linia przez punkty
const linia = (P, zamknieta) => { const n = P.length, Q = (i) => (zamknieta ? P[(i + n) % n] : P[zakres(0, i, n - 1)]); let d = `M${f1(P[0][0])},${f1(P[0][1])}`;
  for (let i = 0; i < (zamknieta ? n : n - 1); i++) { const a = Q(i - 1), b = Q(i), c = Q(i + 1), e = Q(i + 2); d += `C${f1(b[0] + (c[0] - a[0]) / 6)},${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)},${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])},${f1(c[1])}`; }
  return d + (zamknieta ? 'Z' : ''); };

// kształt każdej sieci: jej obszary w lewej półkuli widzianej z boku, przodem w lewo, policzone z parceli Atlasu (Schaefer 400, 17 sieci), i połączenia najbliższych
import { KSZTALT } from './graf-ksztalty.js';

import { grafTelefon } from './graf-telefon.js';

// szeroki ekran i telefon mają osobne rysunki tych samych danych; przy obrocie tabletu drugi powstaje dopiero, gdy jest potrzebny
export function graf(root) {
  const mq = matchMedia('(min-width:1240px)'), api = {}; const teraz = () => (mq.matches ? (api.sz = api.sz || grafSzeroki(root)) : (api.tel = api.tel || grafTelefon(root))); teraz(); mq.addEventListener('change', teraz);
  return { miejsce: (p) => teraz().miejsce(p), swiec: (a, b) => teraz().swiec(a, b), zgas: () => teraz().zgas() };
}
function grafSzeroki(root) {
  if (!root) return;
  const G = JSON.parse(root.querySelector('#gw-dane').textContent), N = G.nodes;
  const BASE = G.base, INK = G.ink;   // kolory dyscyplin przychodzą z danymi, żeby skrypt nie ciągnął kart do przeglądarki
  const svg = root.querySelector('.gw-svg'), SZ = root.clientWidth >= 900; if (SZ) { G.fams = G.grupy; G.fams.forEach((x) => x.m.forEach((j) => { N[j].g = x.g; })); }   // jedna grupa, jeden kolor
  const tlo = root.querySelector('.gw-tlo');
  // to, co się rusza, stoi w osobnym rysunku pod spodem, żeby przeglądarka nie malowała od nowa tysiąca nitek
  const pod = el('g', {}, tlo), world = el('g', {}, svg), hullG = el('g', {}, world), linkG = el('g', {}, world), nodeG = el('g', {}, world), labG = el('g', { class: 'gw-lab' }, svg), leadG = el('g', {}, labG);

  const jest = (r) => (n) => n.r === r, rdzen = jest('rdzen'), dysc = jest('dyscyplina'), znak = (n) => rdzen(n) || dysc(n);   // nazwa krainy albo drogi: karta bez komórki
  const staly = (n) => znak(n) || n.r === 'siec' || n.r === 'brama';
  const nb = N.map(() => []);
  const lp = G.links.map(([a, b]) => { const p = el('path', { class: 'gw-l' }, linkG); p._a = a; p._b = b; nb[a].push(b); nb[b].push(a); p._hub = rdzen(N[a]) || rdzen(N[b]); if (p._hub) p.classList.add('gw-hub'); return p; });
  const osG = el('g', {}, world), hulls = G.fams.map((x) => el(SZ && x.pas ? 'rect' : 'circle', { class: 'gw-hull', fill: BASE[x.g], stroke: BASE[x.g] }, hullG));
  // karta jest neuronem: to samo ciało dla każdej i wypustka ku każdej karcie, z którą łączy ją link, więc liczbę połączeń widać w wypustkach
  // (design); sieci i bramy na drogach mają ciało większe, bo stoją na drodze jak kamienie milowe
  const duza = (n) => n.r === 'siec' || n.r === 'brama', SOMA = (n) => (n.r === 'siec' ? 0.01 : duza(n) ? 5.6 : 3.3), WYP = (n) => (n.r === 'siec' ? 0 : duza(n) ? 10 : 6.6);
  const circ = N.map((n) => { if (znak(n)) return null; const g = el('g', { class: 'gw-n' }, nodeG); el('circle', { r: SOMA(n) + WYP(n) * 0.7, class: 'gw-hit' }, g); n.wyp = el('path', { fill: INK[n.g], class: 'gw-wyp' }, g); if (SZ && n.r === 'siec') { const q = KSZTALT[n.kod], sk = 0.39, P = ([x, y]) => [(17 - x) * sk, (y + 16) * sk], X = (w) => f1(P(w)[0]), Y = (w) => f1(P(w)[1]); n.wyp.remove();
    el('path', { d: linia(KSZTALT.obrys.map(P), true), class: 'gw-pol' }, g); el('path', { d: linia(KSZTALT.bruzda.map(P)), class: 'gw-bruzda' }, g);
    q.l.forEach(([a, b]) => el('line', { x1: X(q.w[a]), y1: Y(q.w[a]), x2: X(q.w[b]), y2: Y(q.w[b]), stroke: INK[n.g], class: 'gw-siec-l' }, g)); q.w.slice().sort((a, b) => b[2] - a[2]).forEach((w) => el('circle', { cx: X(w), cy: Y(w), r: w[2] ? 3.2 : 3.7, fill: w[2] ? '#14181b' : INK[n.g], stroke: w[2] ? INK[n.g] : '#0e0d0b', 'stroke-width': w[2] ? 1.5 : 0.8, class: 'gw-siec-w' }, g)); }
    el('circle', { r: SOMA(n), fill: INK[n.g] }, g); return g; });

  // nazwa karty jest linkiem do jej karty (jego słowo, 2026-12-01: *the click on the name should also move to a given wiki card*); nazwa rodziny zapala jej karty
  const tag = (text, cls, href) => { const g = el(href ? 'a' : 'g', href ? { class: 'gw-tag ' + cls, href } : { class: 'gw-tag ' + cls }, labG), r = el('rect', { rx: 5 }, g), t = el('text', { 'text-anchor': 'middle', dy: '.35em' }, g);
    if (href) g.setAttribute('aria-label', text); const o = { g, r, t, text }; pisz(o, false); return o; };
  const zmierzWszystkie = () => { const W = [...T, ...F, nitW, bladW, bioW].filter(Boolean), b = W.map((o) => o.t.getBBox()); W.forEach((o, i) => mierz(o, b[i])); };
  // długa nazwa w dwóch równych wierszach, kiedy na ekranie brakuje szerokości
  const pisz = (o, dwa) => { const kr = !!o.krotki && (o.kreg || svg.clientWidth <= 720); if (o.dwa === dwa && o.kr === kr) return; o.dwa = dwa; o.kr = kr; o.t.textContent = ''; const nap = kr ? (svg.clientWidth <= 720 && o.waski) || o.krotki : o.text, s = nap.split(' '); let k = 0, bd = 99; if (dwa && nap.length > 13) for (let i = 1; i < s.length; i++) { const d = Math.abs(s.slice(0, i).join(' ').length - s.slice(i).join(' ').length); if (d < bd && s[i - 1].length > 1) { bd = d; k = i; } }
    if (!k) { o.t.setAttribute('dy', '.35em'); o.t.textContent = nap; } else { o.t.removeAttribute('dy'); [s.slice(0, k), s.slice(k)].forEach((w, i) => { el('tspan', { x: 0, dy: i ? '1.15em' : '-.25em' }, o.t).textContent = w.join(' '); }); } };
  const mierz = (o, b) => { const px = o.kreg ? 10 : 7, py = o.kreg ? 5 : 4; o.r.setAttribute('x', b.x - px); o.dy = b.y + b.height / 2; o.r.setAttribute('y', b.y - py); o.r.setAttribute('width', b.width + 2 * px); o.r.setAttribute('height', b.height + 2 * py); o.w = b.width + 2 * px; o.h = b.height + 2 * py; };
  const T = N.map((n, i) => { const t = Object.assign(tag(n.h === 'Predykcja' ? 'Predykcje' : n.h, rdzen(n) ? 'gw-core' : dysc(n) ? 'gw-dys' : n.r === 'siec' ? 'gw-kam gw-kreg' : n.r === 'brama' ? 'gw-kam' : 'gw-card', n.u), { i, kreg: n.r === 'siec' }); if (dysc(n)) t.r.style.stroke = INK[n.g]; if (n.r === 'siec') { t.krotki = n.h.slice(5); t.kod = n.kod; t.waski = { SMN: 'czuciowo- ruchowa', VAN: 'brzuszna uwagi' }[n.kod]; } return t; });
  const F = G.fams.map((x, i) => (x.m.length > 1 ? Object.assign(tag(x.f, 'gw-fam'), { i, fam: 1 }) : null));
  const iW = G.fams.findIndex((x) => x.f === 'Wybór i wartość'), nitW = iW >= 0 ? Object.assign(tag('Wartość', 'gw-core gw-nit'), { i: -1 }) : null;
  const bladW = Object.assign(tag('Błąd predykcyjny', 'gw-core gw-nit'), { i: -2 }), iZ = N.findIndex((n) => n.h === 'Zaskoczenie'), iB = N.findIndex((n) => n.h === 'Bioinformacja'), iP = N.findIndex((n) => n.h === 'Predykcja'), bioW = SZ ? Object.assign(tag('Bioinformacja', 'gw-core gw-nit'), { i: -3 }) : null;
  // równanie z karty Zaskoczenie: błąd predykcyjny to różnica między bioinformacją, która dociera, a predykcjami, a zaskoczenie to jego wielkość
  const rowG = el('g', { class: 'gw-rown' }), tloR = el('rect', { class: 'gw-rown-t' }, rowG), znakiR = SZ ? ['−', '=', 'jego wielkość to'].map((t, i) => { const e = el('text', { 'text-anchor': 'middle', dy: '.35em', class: i < 2 ? 'gw-znak' : 'gw-slowo' }, rowG); e.textContent = t; return e; }) : []; if (SZ) svg.insertBefore(rowG, labG);   // błąd predykcyjny nie ma swojej karty, opisuje go karta Zaskoczenie
  const wgStopnia = N.map((n, i) => i).filter((i) => !staly(N[i])).sort((a, b) => N[b].deg - N[a].deg);

  // ---------- układ w pikselach ----------
  let VW = 0, VH = 0, pion = false, szeroko = false, telefon = false, Z = { k: 1, x: 0, y: 0 }, L = null;
  const kraina = {};
  // brzeg lądu: u dla danego v, żeby bramy stały na linii receptorów
  const brzeg = (t) => { const c = Math.cos(t), s = Math.sin(t); return [0.5 + 0.53 * Math.sign(c) * Math.pow(Math.abs(c), 0.32) + 0.008 * Math.sin(5 * t), 1.02 * Math.sign(s) * Math.pow(Math.abs(s), 0.46) + 0.02 * Math.sin(3 * t + 1)]; };
  const zderza = (a, b, m = 1.5) => Math.abs(a.x - b.x) * 2 < a.w + b.w + 2 * m && Math.abs(a.y - b.y) * 2 < a.h + b.h + 2 * m;
  const kon = () => (szeroko ? [{ x: Math.max(24, (VW - 1168) / 2 + 24) + 170, y: 24, w: 344, h: 46 }] : []);   // pole szukania
  // część krajobrazu, którą widać na ekranie: na telefonie krajobraz jest wyższy od ekranu, a pasek ciasteczka zakrywa dół
  const okno = () => { const b = svg.getBoundingClientRect(), pasek = document.querySelector('.zgoda'), vv = window.visualViewport, d = Math.min(pasek && pasek.offsetHeight ? pasek.getBoundingClientRect().top : innerHeight, vv ? vv.offsetTop + vv.height : innerHeight); const g = Math.max(0, -b.top), dol = Math.min(VH, d - b.top); return dol - g > 120 ? [g, dol] : [0, VH]; };

  // na szerokim ekranie najpierw nazwy w jednym wierszu; gdy któraś rodzina zostaje bez nazwy, i na każdym węższym, długie nazwy łamią się na dwa
  function uloz() { if (svg.clientWidth < 900) return; pisz(bladW, false); [...T, ...F].forEach((t) => { if (!t) return; t.g.style.display = ''; pisz(t, ['Widmo elektromagnetyczne', 'Pamięć i wyobraźnia', 'Inni ludzie'].includes(t.text) || (svg.clientWidth < 1400 && t.text === 'Rozumowanie i planowanie')); }); ulozSzeroki(); maluj(); }
  // szeroki ekran: u góry nauki w ramie Kognitywistyki, pod nimi sieci w swoim kształcie, przy każdej jedna grupa kart; temat, który biegnie przez wszystkie sieci, jest wstęgą
  // przez całą szerokość. Wstęgi żywego ciała idą w dół od całego mózgu do komórki
  function ulozSzeroki() {
    const b = svg.getBoundingClientRect(); VW = b.width; VH = b.height; pion = false; szeroko = true; telefon = false; zmierzWszystkie(); Z = { k: 1, x: 0, y: 0 };
    const l = zakres(168, VW * 0.117, 190), p = zakres(44, VW * 0.045, 90), nY = 18, nH = 58, lad = [l, nY + nH + 14, VW - p, VH - 20], ys = (lad[1] + lad[3]) / 2, box = [l - 26, ys - 120, l + 124, ys + 120];
    const nis = lad[3] - lad[1] < 590, BW = 80, BH = nis ? 46 : 56, LH = 25, B = nis ? 12 : 17, LV = [['VIS', 'SMN'], ['DAN'], ['VAN', 'SN'], ['CN'], ['DMN', 'LIM']], a0 = box[2] + 34, a1 = VW - p - 10, krokA = (a1 - a0) / LV.length, zp = BH + LH + 8, SP = {};
    const RW = Math.max(...N.map((n, i) => (n.r === 'siec' && /^(VIS|SMN|VAN|SN)$/.test(n.kod) ? T[i].w : 0))) / 2 + 7;
    LV.forEach((q, i) => q.forEach((k, j) => { SP[k] = { a: a0 + krokA * (i + 0.5), o: q.length > 1 ? (j ? 1 : -1) * (BH + LH + 8) / 2 : 0, c: q.length > 1 ? zp : (BH + LH) / 2 }; }));
    const M = ([u, v]) => [l + (VW - p - l) * u, ys + ((lad[3] - lad[1]) / 2) * v], K = Array.from({ length: 72 }, (_, i) => brzeg((i / 72) * 2 * Math.PI));
    N.forEach((n) => { if (n.r === 'siec') { n.x = SP[n.kod].a; n.y = ys + SP[n.kod].o - LH / 2 + 1; } else if (n.r === 'brama') { const j = Math.sign(n.p[1]) * (Math.abs(n.p[1]) > 0.3 ? 1 : 0); n.x = box[0] + 20; n.y = ys + 70 * j; } });
    const naukiK = ['Fizyka', 'Biologia', 'Neuronauka poznawcza', 'Psychologia', 'Filozofia', 'Lingwistyka', 'Antropologia', 'Socjologia', 'Sztuczna inteligencja'], ni = naukiK.map((h) => N.findIndex((n) => n.h === h)).filter((i) => i >= 0), rama = [box[0], nY, VW - p + 6, nY + nH], oX = SP.VAN.a, sumW = ni.reduce((q, i) => q + T[i].w, 0), luz = (rama[2] - rama[0] - 24 - sumW) / ni.length; let x = rama[0] + 12 + luz / 2;
    ni.forEach((i) => { N[i].x = x + T[i].w / 2; N[i].y = nY + 21; N[i].naz = true; x += T[i].w + luz; });
    const ramaS = [box[2] + 16, ys - 120, VW - p + 6, ys + 120], tP = T[N.findIndex((n) => n.h === 'Predykcja')], tZ = T[iZ], row = {}; { const cz = [['b', bioW.w], [0, 0], ['p', tP.w], [1, 0], ['e', bladW.w], [2, 0], ['z', tZ.w]], od = 9; cz.forEach((c) => { if (typeof c[0] === 'number') c[1] = znakiR[c[0]].getBBox().width; }); const suma = cz.reduce((q, c) => q + c[1], 0) + od * 6; let u = oX - suma / 2; row.x0 = u - 9; cz.forEach(([k, w]) => { if (typeof k === 'number') { znakiR[k].setAttribute('x', f1(u + w / 2)); znakiR[k].setAttribute('y', f1(ramaS[3])); } else row[k] = [u + w / 2, ramaS[3]]; u += w + od; }); row.x1 = u; tloR.setAttribute('x', f1(row.x0)); tloR.setAttribute('y', f1(ramaS[3] - 14)); tloR.setAttribute('width', f1(row.x1 - row.x0)); tloR.setAttribute('height', 28); }
    const ZN = { Kognitywistyka: [(rama[0] + rama[2]) / 2, nY], 'Modele Mentalne': [(rama[0] + rama[2]) / 2, (lad[1] + 18 + 3 * 25 + 11 + ys - 120 - 13) / 2], Bioinformacja: [(box[0] + box[2]) / 2, box[1]], Zaskoczenie: row.z, 'Odległość od receptorów': [oX, ramaS[1]], Predykcja: row.p };
    N.forEach((n, i) => { if (znak(n) && ZN[n.h]) { n.x = zakres(T[i].w / 2 + 4, ZN[n.h][0], VW - T[i].w / 2 - 4); n.y = ZN[n.h][1]; } });
    // linie: nad sieciami błąd predykcyjny, pod nimi predykcje
    const kr = LV.map((q) => SP[q[0]]), luki = []; kr.forEach((q, i) => { const w = kr[i - 1], e = q.a - BW * 0.28, brzegS = (z, st) => (st < 0 && z.c < zp ? z.c - 7 : z.c); [-1, 1].forEach((st) => { let P; if (!w) { const e0 = q.a - RW - 1; P = [[box[2], ys + st * 34], [box[2] + 20, ys + st * 34], [e0 - 20, ys + st * 34], [e0, ys + st * 34]]; } else { const d = w.a + BW * 0.28, c = Math.max(w.c, q.c) + B; P = [[d, ys + st * brzegS(w, st)], [d + (e - d) * 0.12, ys + st * c], [d + (e - d) * 0.88, ys + st * c], [e, ys + st * brzegS(q, st)]]; } if (st > 0) P.reverse(); luki.push({ P, st, i }); }); });
    const swiatlo = Array.from({ length: 11 }, (_, i) => { const y = box[1] + 14 + ((box[3] - box[1] - 28) * i) / 10; return [[-460, y], [box[0], y]]; });
    // grupy: jedna przy każdej sieci, równo w rzędzie; wstęgi nad nimi i pod nimi; po bokach energia z pomiarem i inni ludzie
    const R_ = (n) => (nis ? 4.6 : 5.1) * Math.sqrt(n) + 6, rz = (st) => ys + st * (zp + B + (nis ? 13 : 31)), Rm = (st) => Math.max(...G.fams.filter((g) => g.k && g.st === st).map((g) => R_(g.m.length))), ws = 25, wx = [lad[0] + 40, lad[2] - 26];
    const komorki = (g, X, Y) => g.m.forEach((j, i) => { const r = g.m.length > 1 ? (nis ? 5.4 : 5.8) * Math.sqrt(i + 0.45) : 0, a = i * 2.399963; N[j].x = X + Math.cos(a) * r; N[j].y = Y + Math.sin(a) * r; N[j].naz = g.m.length === 1; });
    G.fams.forEach((g, i) => { const R = R_(g.m.length), t = F[i] || T[g.m[0]]; let X, Y;
      if (g.pas) { Y = g.pas < 0 ? lad[1] + 18 + (4 + g.pas) * ws : lad[3] - 15 - (4 - g.pas) * ws; const s0 = wx[0] + Math.max(196, t.w + 30), d = (wx[1] - 14 - s0) / g.m.length; g.poz = { x: (wx[0] + wx[1]) / 2, y: Y, r: 10, pro: [wx[0], Y - 10, wx[1], Y + 10], naz: true, etyk: wx[0] + 8 + t.w / 2, obok: null }; g.m.forEach((j, q) => { N[j].x = s0 + d * (q + 0.5); N[j].y = Y; N[j].naz = false; }); return; }
      if (g.k) { const obok = G.fams.filter((q) => q.k === g.k && q.st === g.st); X = SP[g.k].a + (obok.indexOf(g) - (obok.length - 1) / 2) * 98; Y = g.st < 0 ? rz(-1) - Math.max(...G.fams.map((q, j) => (q.k && q.st < 0 && F[j] ? F[j].h : 0))) - 3 - Rm(-1) : rz(1) + Rm(1); } else { X = (l - 26) / 2; Y = ys - 86; }
      g.poz = { x: X, y: Y, r: R, rp: g.k ? Rm(g.st) : R, naz: true, obok: null }; komorki(g, X, Y); });
    { const m = N.find((n) => n.h === 'Modele Mentalne'), g = G.fams.find((q) => q.k && q.st < 0); if (m && g) { m.x = (SP.DAN.a + SP.VAN.a) / 2; m.y = g.poz.y; } }
    L = { M, lad, ziemia: lad, fiz: [0, 0, 0, 0], soc: [0, 0, 0, 0], box, kontur: ((x0, y0, x1, y1, k) => `M${f1(x0)} ${f1(box[1] + 8)}V${f1(y0 + k)}a${k} ${k} 0 0 1 ${k} ${-k}H${f1(x1 - k)}a${k} ${k} 0 0 1 ${k} ${k}V${f1(y1 - k)}a${k} ${k} 0 0 1 ${-k} ${k}H${f1(x0 + k)}a${k} ${k} 0 0 1 ${-k} ${-k}V${f1(box[3] - 8)}`)(box[0], lad[1] - 3, VW - p + 24, lad[3] + 6, 54), receptory: swiatlo.map((q) => q[1]), swiatlo, luki, osP: [], pasy: [], rama, ramki: [[0, 'VIS'], [2, 'VAN'], [4, 'DMN']].map(([, k]) => [[SP[k].a - RW, ys - zp], [SP[k].a + RW, ys + zp]]), blad: row.e, bio: row.b, ramaS, prawy: VW - p + 24, luka: [row.x0, row.x1], wart: [-99, -99], podpis: BH / 2 + LH / 2 + 2 };
    return true;
  }

  // etykiety stałych znaków: nazwa drogi i krainy stoi na swoim miejscu, nazwa sieci i bramy obok komórki
  let V = { k: 1, x: 0, y: 0 }, animV = 0; const wx = (x) => x * V.k + V.x, wy = (y) => y * V.k + V.y, calosc = () => SZ && L && L.ramaS;
  const sx = (x) => x * Z.k + Z.x, sy = (y) => y * Z.k + Z.y;
  function stale(placed, k) { const out = []; if (nitW) { const [x, y] = L.wart; nitW.x = sx(x); nitW.y = sy(y); nitW.ok = nitW.x > 0 && nitW.x < VW && nitW.y > 0 && nitW.y < VH && !placed.some((q) => zderza(q, nitW, 0)); if (nitW.ok) out.push(nitW); }
    { const [x, y] = L.blad; bladW.x = sx(x); bladW.y = sy(y); bladW.ok = !placed.concat(out).some((q) => zderza(q, bladW, 0)); if (bladW.ok) out.push(bladW); if (bioW) { bioW.x = sx(L.bio[0]); bioW.y = sy(L.bio[1]); bioW.ok = true; out.push(bioW); } }
    const rk = Math.sqrt(k); const kom = N.filter((n) => n.r === 'brama').map((n) => ({ x: sx(n.x), y: sy(n.y), w: 14 * rk, h: 14 * rk, n }));
    N.forEach((n, i) => { if (n.r !== 'siec') return; const t = T[i]; t.x = sx(n.x); t.y = sy(n.y) + (L.podpis || 0) * k; t.ok = t.x > 0 && t.x < VW && t.y > 0 && t.y < VH; if (t.ok) out.push(t); });
    N.map((n, i) => i).filter((i) => znak(N[i])).forEach((i) => { const n = N[i], t = T[i]; t.x = sx(n.x); t.y = sy(n.y); t.ok = t.x > 0 && t.x < VW && t.y > 0 && t.y < VH && !out.concat(placed).some((q) => zderza(q, t, 0)); if (t.ok) out.push(t); });
    N.map((n, i) => i).filter((i) => N[i].r === 'brama').forEach((i) => { const n = N[i], t = T[i], X = sx(n.x), Y = sy(n.y), r = 11 * rk; t.ok = true; t.x = pion ? X : X + (r + 4) * k + t.w / 2; t.y = pion ? Y + 23 * k : Y; out.push(t); return; if (X < 0 || X > VW || Y < 0 || Y > VH) return;
      const obok = [[r + 4 + t.w / 2, 0], [-(r + 4 + t.w / 2), 0]], nadpod = [[0, r + t.h / 2 + 1], [0, -(r + t.h / 2 + 1)], [t.w * 0.35, r + t.h / 2 + 1], [t.w * 0.35, -(r + t.h / 2 + 1)]];
      const gora = pion && n.r === 'brama' && (telefon ? n.p[1] > 0.3 : Math.abs(n.p[1]) > 0.3);   // na telefonie nazwy bram stoją na przemian nad linią receptorów i pod nią, a światło zostaje odsłonięte
      const dalsze = telefon ? [[-t.w * 0.35, r + t.h / 2 + 1], [-t.w * 0.35, -(r + t.h / 2 + 1)], ...[22, -22, 34, -34].flatMap((d) => [[r + 6 + t.w / 2, d], [-(r + 6 + t.w / 2), d]])] : [];
      for (const [dx, dy] of n.r === 'brama' && !pion ? obok.slice(0, 1).concat(nadpod.slice(2)) : gora ? [nadpod[1], nadpod[3], ...obok] : telefon && n.r === 'brama' ? [nadpod[0], [0, r + 1.5 * t.h + 5]] : telefon ? obok.concat(nadpod, dalsze) : nadpod.concat(obok)) { t.x = X + dx; t.y = Y + dy; if (t.x - t.w / 2 < 2 || t.x + t.w / 2 > VW - 2 || t.y - t.h / 2 < 2 || t.y + t.h / 2 > VH - 2) continue;
        if (placed.concat(out).some((q) => zderza(q, t, 1)) || kom.some((q) => q.n !== n && zderza(q, t, 0))) continue; t.ok = true; out.push(t); break; } });
    return out.concat(kom); }

  // ---------- rysunek ----------
  let groty = [];
  function maluj() { let nurtD = ''; pod.innerHTML = ''; groty = []; const m = L.M, kr = (r) => ({ x: r[0], y: r[1], width: r[2] - r[0], height: r[3] - r[1] });
    // krainy: światło i pomiar od strony receptorów, inni ludzie po drugiej stronie, tkanka pod lądem
    const pas = (id, x1, y1, x2, y2) => { const g = tlo.querySelector('#gw-' + id); Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => g.setAttribute(k, f1(v))); el('rect', { x: -3 * VW, y: -3 * VH, width: 7 * VW, height: 7 * VH, fill: `url(#gw-${id})` }, pod); };
    const [l0, l1, l2, l3] = L.lad, ys0 = (l1 + l3) / 2;
    if (!pion) { pas('fiz', l0 + 50, 0, l0 - 60, 0); if (!L.rama) pas('soc', l2 - 50, 0, l2 + 60, 0); }
    { const g = (id, a, b, c, d) => { const e = tlo.querySelector('#gw-' + id); Object.entries({ x1: a, y1: b, x2: c, y2: d }).forEach(([k, v]) => e.setAttribute(k, f1(v))); }, sr = 0; g('obrys', 0, 9e3, 0, 1e4); g('lad', 0, 9e3, 0, 1e4); }
    if (pion) { pas('fiz', 0, l3 - 30, 0, l3 + 40); pas('soc', 0, l1 + 30, 0, l1 - 40); }
    el('path', { d: L.kontur, class: 'gw-lad' }, pod);
    if (L.ramaS) { const [x0, y0, x1, y1] = L.ramaS; const [g0, g1] = L.luka, k = 12; el('path', { d: `M${f1(g1)} ${f1(y1)}H${f1(x1 - k)}a${k} ${k} 0 0 0 ${k} ${-k}V${f1(y0 + k)}a${k} ${k} 0 0 0 ${-k} ${-k}H${f1(x0 + k)}a${k} ${k} 0 0 0 ${-k} ${k}V${f1(y1 - k)}a${k} ${k} 0 0 0 ${k} ${k}H${f1(g0)}`, class: 'gw-rama-s' }, pod); }
    if (L.rama) { const [x0, y0, x1, y1] = L.rama; el('rect', { x: f1(x0), y: f1(y0), width: f1(x1 - x0), height: f1(y1 - y0), rx: 12, class: 'gw-box' }, pod); }
    { const [x0, y0, x1, y1] = L.box; el('rect', { x: f1(x0), y: f1(y0), width: f1(x1 - x0), height: f1(y1 - y0), rx: 12, class: 'gw-box' }, pod); }
    (L.pasy || []).forEach(([x0, y0, x1, y1, nazwa, g]) => { el('rect', { x: f1(x0), y: f1(y0), width: f1(x1 - x0), height: f1(y1 - y0), rx: 14, fill: INK[g], class: 'gw-pas' }, pod); el('text', { x: f1(x0 + 14), y: f1(y0 + 13), fill: INK[g], class: 'gw-pas-n' }, pod).textContent = nazwa; });
    L.ramki.forEach(([p, q]) => el('rect', { x: f1(Math.min(p[0], q[0])), y: f1(Math.min(p[1], q[1])), width: f1(Math.abs(q[0] - p[0])), height: f1(Math.abs(q[1] - p[1])), rx: 9, class: 'gw-para', stroke: INK[2] }, pod));
    L.receptory.forEach(([x, y]) => el('circle', { cx: f1(x), cy: f1(y), r: 2, class: 'gw-rec' }, pod));
    { const SZ = [4.6, 3.8, 3, 2.3, 1.7, 1.2]; L.luki.forEach(({ P, st, i, trzy }) => { const d = `M${P[0].map(f1)}C${P.slice(1).map((p) => p.map(f1).join(',')).join(' ')}`; el('path', { d, class: 'gw-luk ' + (st > 0 ? 'gw-l-dol' : i ? 'gw-l-gora' : 'gw-l-bio'), 'stroke-width': trzy ? (st < 0 ? 2.2 : 1.2) : st < 0 ? SZ[i] : 1.7 }, pod); nurtD += d;
      const t = trzy ? (st < 0 ? 0.42 : 0.6) : 0.56, B_ = (q) => [0, 1].map((j) => (1 - q) ** 3 * P[0][j] + 3 * (1 - q) ** 2 * q * P[1][j] + 3 * (1 - q) * q * q * P[2][j] + q ** 3 * P[3][j]), a = B_(t), b = B_(t + 0.02); groty.push([el('path', { d: 'M-4,-4.8L3,0L-4,4.8', class: 'gw-grot' }, pod), `translate(${f1(a[0])},${f1(a[1])}) rotate(${f1(Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI)})`]); }); }
    if (nurtD) el('path', { d: nurtD, class: 'gw-nurt' }, pod);
    { const LAM = 22, okno = tlo.querySelector('#gw-okno path'), g = el('g', { 'clip-path': 'url(#gw-okno)' }, pod); let d = '';
      const konce = L.swiatlo.map((s) => s[1]); { const [u0, u1] = [konce[0], konce[konce.length - 1]]; konce.unshift(pion ? [u0[0] - 8, u0[1]] : [u0[0], u0[1] - 8]); konce.push(pion ? [u1[0] + 8, u1[1]] : [u1[0], u1[1] + 8]); } okno.setAttribute('d', pion ? `M0,${VH + 9}L${konce.map((p) => f1(p[0]) + ',' + f1(p[1])).join('L')}L${VW},${VH + 9}Z` : `M-9,0L${konce.map((p) => f1(p[0]) + ',' + f1(p[1])).join('L')}L-9,${VH}Z`);
      L.swiatlo.forEach(([a, b]) => { const dl = pion ? a[1] - b[1] : b[0] - a[0]; for (let s = -LAM; s <= dl; s += 2) { const w = 2.3 * Math.sin((s / LAM) * 2 * Math.PI); d += (s === -LAM ? 'M' : 'L') + (pion ? f1(a[0] + w) + ',' + f1(a[1] - s) : f1(a[0] + s) + ',' + f1(a[1] + w)); } });
      el('path', { d, class: 'gw-fala' + (pion ? ' gw-wgore' : ''), stroke: INK[3] }, g); }
    lp.forEach((p) => { const a = N[p._a], b = N[p._b], dx = b.x - a.x, dy = b.y - a.y; const wst = SZ && L.ramaS && Math.abs(dy) < 1 && Math.abs(dx) > 30, qx = (a.x + b.x) / 2 + (wst ? 0 : dy * 0.12), qy = wst ? a.y + (a.y < VH / 2 ? 1 : -1) * (14 + Math.min(30, Math.abs(dx) * 0.05)) : zakres(6, (a.y + b.y) / 2 - dx * 0.12, VH - 6); p.setAttribute('d', `M${f1(a.x)},${f1(a.y)}Q${f1(qx)},${f1(qy)} ${f1(b.x)},${f1(b.y)}`); });
    G.fams.forEach((x, i) => { if (x.poz.pro) { const [a, c, d, e] = x.poz.pro; Object.entries({ x: a, y: c, width: d - a, height: e - c, rx: 10 }).forEach(([k, v]) => hulls[i].setAttribute(k, f1(v))); return; } hulls[i].setAttribute('cx', f1(x.poz.x)); hulls[i].setAttribute('cy', f1(x.poz.y)); hulls[i].setAttribute('r', f1(x.poz.r)); hulls[i].style.display = x.m.length > 1 ? '' : 'none'; });
    N.forEach((n, i) => { if (!circ[i]) return; const s = SOMA(n), W = WYP(n), b = s * 0.8, mid = s + W * 0.45, t = s + W, w = 1.2; let d = '';
      for (const j of new Set(nb[i])) { const q = N[j], a = Math.atan2(q.y - n.y, q.x - n.x), co = Math.cos(a), si = Math.sin(a);
        d += `M${f2(co * b - si * w)},${f2(si * b + co * w)}Q${f2(co * mid - si * w * 0.35)},${f2(si * mid + co * w * 0.35)} ${f2(co * t)},${f2(si * t)}Q${f2(co * mid + si * w * 0.35)},${f2(si * mid - co * w * 0.35)} ${f2(co * b + si * w)},${f2(si * b - co * w)}Z`; }
      n.wyp.setAttribute('d', d); n.R = t * 0.85; }); }

  // nazwa odsunięta od swojej komórki dostaje cienką linię (design: a distant label a thin line)
  const smycz = (t, X, Y, r0 = 0) => { if (X === undefined) { if (t.line) t.line.style.display = 'none'; return; } if (!t.line) t.line = el('line', { class: 'gw-smycz' }, leadG); const a = zakres(t.x - t.w / 2, X, t.x + t.w / 2), b = zakres(t.y - t.h / 2, Y, t.y + t.h / 2); const dl = Math.hypot(a - X, b - Y) || 1; t.line.style.display = dl > r0 + 3 && dl > (SZ ? 5 : 17) ? '' : 'none'; Object.entries({ x1: X + ((a - X) / dl) * r0, y1: Y + ((b - Y) / dl) * r0, x2: a, y2: b }).forEach(([k, v]) => t.line.setAttribute(k, f1(v))); };
  const pokaz = (t, on, cien) => { smycz(t); t.g.style.display = on ? '' : 'none'; if (on) t.g.setAttribute('transform', `translate(${f1(t.x)},${f1(t.y)})` + (t.sk && t.sk !== 1 ? ` scale(${f2(t.sk)})` : '')); t.g.classList.toggle('gw-cien', !!cien); t.widac = on; };
  const wKadrze = (t) => t.y - t.h / 2 > 2 && t.y + t.h / 2 < VH - 2 && t.x - t.w / 2 > 1 && t.x + t.w / 2 < VW - 1;
  const ustawWidok = () => { const W = calosc() ? V : Z, mx = `matrix(${W.k},0,0,${W.k},${W.x},${W.y})`; [world, pod, rowG].forEach((g) => g.setAttribute('transform', mx)); if (SZ) labG.setAttribute('transform', calosc() ? mx : ''); };
  const widok = (to, zaraz) => { cancelAnimationFrame(animV); const od = { ...V }, t0 = performance.now(); if (zaraz || cicho()) { V = to; ustawWidok(); return; } const krok = (now) => { const t = zakres(0, (now - t0) / 420, 1), e = t * t * (3 - 2 * t); V = { k: od.k + (to.k - od.k) * e, x: od.x + (to.x - od.x) * e, y: od.y + (to.y - od.y) * e }; ustawWidok(); if (t < 1) animV = requestAnimationFrame(krok); }; animV = requestAnimationFrame(krok); };
  const energia = G.fams.find((x) => x.bok); if (SZ && energia) energia.m.forEach((j) => { T[j].g.classList.add('gw-energia'); circ[j].classList.add('gw-energia'); });
  const obokPola = (zaraz) => { root.classList.add('gw-obok'); const lewy = 14 + zakres(270, innerWidth * 0.23, 330) + 10, k = Math.min(1, (L.prawy - lewy) / (L.prawy - L.box[0])); widok({ k, x: L.prawy * (1 - k), y: (VH * (1 - k)) / 2 }, zaraz); };
  function draw() {
    if (!L) return;
    const k = Z.k, rk = 1 / Math.sqrt(k); ustawWidok(); const maly = SZ && L.ramaS && Z.k < 0.99; [...T, ...F, bladW, bioW].forEach((t) => { if (t) t.sk = maly ? Z.k : 1; }); groty.forEach(([g, m]) => g.setAttribute('transform', `${m} scale(${f2(rk)})`));
    circ.forEach((c, i) => c && c.setAttribute('transform', `translate(${f2(N[i].x)},${f2(N[i].y)}) scale(${rk})`));
    if (lit >= 0 && !klaw && SZ && L.ramaS && !maly) { nazwij(siec(lit) ? [lit] : [...new Set(razemZ(lit))], lit); return; }
    if (lit >= 0 && !klaw) { nazwij([lit].concat(nb[lit].slice().sort((a, b) => N[b].deg - N[a].deg)).slice(0, 40), lit); return; }
    if (rodz >= 0) { nazwij(SZ && G.fams[rodz].k ? G.fams[rodz].w.concat(nrSieci.get(G.fams[rodz].k)) : G.fams[rodz].w, -1, rodz); return; }
    if (szuk && (szuk.lista.length || szuk.akt >= 0)) { nazwij((szuk.akt >= 0 ? [szuk.akt] : []).concat(szuk.lista.filter((i) => i !== szuk.akt)), szuk.akt); return; }
    T.forEach((t) => t.g.classList.toggle('gw-wsk', lit >= 0 && t.i === lit)); kadr = k + '|' + Z.x + '|' + Z.y;
    const placed = kon(), st = stale(placed, k); st.forEach((q) => placed.push(q)); N.forEach((n, i) => { if (staly(n)) pokaz(T[i], T[i].ok && !(wciecie && T[i].x - T[i].w / 2 < wciecie)); }); if (nitW) pokaz(nitW, nitW.ok && !(wciecie && nitW.x - nitW.w / 2 < wciecie)); pokaz(bladW, bladW.ok && !(wciecie && bladW.x - bladW.w / 2 < wciecie)); if (bioW) pokaz(bioW, true);
    const proba = (t, X, Y, warianty) => { for (const [dx, dy] of warianty) { t.x = X + dx; t.y = Y + dy; if (wKadrze(t) && !(wciecie && t.x - t.w / 2 < wciecie) && !placed.some((q) => zderza(q, t, 1))) { placed.push(t); pokaz(t, true); return true; } } pokaz(t, false); return false; };
    // telefon: w spoczynku podpisane są pojęcia rdzenia, sieci i bramy, a nazwę rodziny i jej kart pokazuje dotknięcie
    if (telefon) { F.forEach((t) => t && pokaz(t, false)); wgStopnia.forEach((i) => pokaz(T[i], false)); return; }
    // nazwa rodziny pod jej tkanką
    G.fams.forEach((x, i) => { const t = F[i]; if (!t) return; const X = sx(x.poz.x), Y = sy(x.poz.y), r = x.poz.r * k;
      if (x.poz.obok) { if (proba(t, X, Y, [x.poz.obok])) smycz(t, X, Y, r); } else if (!x.poz.naz) pokaz(t, false); else proba(t, X, Y, x.poz.etyk ? [[(x.poz.etyk - x.poz.x) * k, 0]] : [[0, (x.poz.rp ? x.poz.rp * k : r) + 1 + t.h / 2]]); });
    wgStopnia.forEach((i) => { const n = N[i], t = T[i], X = sx(n.x), Y = sy(n.y); if (X < 0 || X > VW || Y < 0 || Y > VH || !(n.naz !== undefined && (n.r === 'dziedzina' || n.naz))) { pokaz(t, false); return; }
      proba(t, X, Y, [[0, SZ && n.r !== 'karta' ? 22 : (SZ ? 9 : 6 * Math.sqrt(k)) + 1 + t.h / 2]]); });
  }
  // wskazana karta i jej sąsiedzi, albo karty znalezione w szukaniu, dostają nazwy, a reszta nazw gaśnie; znaki mapy zostają w cieniu
  let kadr = '';
  // Nazwa karty ma jedno miejsce, to samo w każdym stanie, więc kursor trafia w nią tam, gdzie ją zobaczył. Miejsca liczą się raz na układ: każda nazwa staje jak najbliżej
  // swojej komórki tak, żeby nie zasłaniać nazw stałych ani tych, które mogą zapalić się razem z nią, czyli sąsiadów jednej karty i kart jednej grupy
  const razem = SZ ? new Uint8Array(N.length * N.length) : null;
  if (SZ) { const para = (S) => { for (const a of S) for (const b of S) if (a !== b) razem[a * N.length + b] = 1; }; N.forEach((n, i) => { if (!rdzen(n) && n.r !== 'siec') para([i, ...nb[i]].filter((j) => N[j].r === 'karta')); }); G.fams.forEach((x) => para(x.m)); }
  function domy() { if (L.domy) return; L.domy = true; const KN = N.map((n, i) => i).filter((i) => N[i].r === 'karta' && !N[i].naz), stoja = kon().concat(F.filter(Boolean).map((t, _) => t), T.filter((t, i) => staly(N[i]) || N[i].naz), [bladW, bioW], znakiR.map((e) => { const b = e.getBBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width + 6, h: b.height }; })).map((t) => ({ x: t.x, y: t.y, w: t.w, h: t.h }));
    const dy_ = [0], dx_ = [0]; for (let d = 24; d <= 216; d += 24) dy_.push(-d, d); for (let d = 18; d <= 270; d += 18) dx_.push(-d, d);
    const nachodzi = (a, b, m) => Math.abs(a.x - b.x) * 2 < a.w + b.w + 2 * m && Math.abs(a.y - b.y) * 2 < a.h + b.h + 2 * m;
    const tnie = (a, b, o) => { let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1]; for (const [q, w] of [[-dx, a[0] - o.x + o.w / 2], [dx, o.x + o.w / 2 - a[0]], [-dy, a[1] - o.y + o.h / 2], [dy, o.y + o.h / 2 - a[1]]]) { if (!q) { if (w < 0) return false; continue; } const u = w / q; if (q < 0) { if (u > t1) return false; if (u > t0) t0 = u; } else { if (u < t0) return false; if (u < t1) t1 = u; } } return true; };
    const koniec = (n, q) => [zakres(q.x - q.w / 2, n.x, q.x + q.w / 2), zakres(q.y - q.h / 2, n.y, q.y + q.h / 2)];
    const kand = new Map(KN.map((i) => { const n = N[i], t = T[i], C = []; for (const dy of dy_) for (const dx of dx_) { const x = n.x + dx, y = n.y + dy; if (x - t.w / 2 < 4 || x + t.w / 2 > VW - 4 || y - t.h / 2 < 3 || y + t.h / 2 > VH - 3) continue; const ex = Math.max(0, Math.abs(dx) - t.w / 2), ey = Math.max(0, Math.abs(dy) - t.h / 2), d = Math.hypot(ex, ey); if (d < 6) continue; const q = { x, y, w: t.w, h: t.h, d: d + Math.abs(dx) * 0.06 }; if (stoja.some((o) => nachodzi(o, q, 1))) q.d += 2500; if (L.ramaS && x > L.ramaS[0] && x < L.ramaS[2] && y > L.ramaS[1] && y < L.ramaS[3]) q.d += 34; C.push(q); } return [i, C.sort((a, b) => a.d - b.d)]; }));
    const bliscy = new Map(KN.map((i) => [i, KN.filter((j) => razem[i * N.length + j])])), kol = KN.slice().sort((a, b) => bliscy.get(b).length * T[b].w - bliscy.get(a).length * T[a].w);
    for (let it = 0; it < 6; it++) { let zmian = 0; for (const i of kol) { let best = null, bc = Infinity; for (const q of kand.get(i)) { if (q.d >= bc) break; if (q.s === undefined) { q.e = koniec(N[i], q); q.s = q.d < 12 ? 0 : stoja.reduce((v, o) => v + (tnie([N[i].x, N[i].y], q.e, o) ? 14 : 0), 0); } let c = q.d + q.s; if (c >= bc) continue; for (const j of bliscy.get(i)) { const o = N[j].dom; if (o && nachodzi(o, q, 1)) c += 1200; { const ax = Math.abs(N[j].x - q.x), ay = Math.abs(N[j].y - q.y); if (ax < q.w / 2 + 3 && ay < q.h / 2 + 3) c += 45; else if (ax < q.w / 2 && ay < q.h / 2 + 11 && ax < Math.abs(N[i].x - q.x) - 1) c += 60; } if (o) { if (tnie([N[i].x, N[i].y], q.e, o)) c += 70; if (tnie([N[j].x, N[j].y], o.e, q)) c += 70; } if (c >= bc) break; } if (c < bc) { bc = c; best = q; } } if (best && best !== N[i].dom) { N[i].dom = best; zmian++; } } if (!zmian) break; } }
  function nazwijStale(kol, gl, ro) { domy(); const wsrod = new Set(gl >= 0 && siec(gl) && druga >= 0 ? kol.concat(druga) : kol), ma = (h) => kol.some((i) => N[i].h === h); root.classList.toggle('gw-tgora', ma('Zaskoczenie')); root.classList.toggle('gw-tdol', ma('Predykcja')); root.classList.toggle('gw-tbio', ma('Bioinformacja'));
    F.forEach((t, i) => t && pokaz(t, true, !(i === ro || (gl >= 0 && (siec(gl) ? G.fams[i].k === N[gl].kod : G.fams[i].m.includes(gl)))))); pokaz(bladW, true, true); pokaz(bioW, true, !kol.some((i) => N[i].h === 'Bioinformacja'));
    N.forEach((n, i) => { const t = T[i]; if (staly(n) || n.naz) { pokaz(t, true, !wsrod.has(i)); return; } if (!wsrod.has(i) || !n.dom) { pokaz(t, false); return; } t.x = n.dom.x; t.y = n.dom.y; pokaz(t, true); smycz(t, n.x, n.y); });
    T.forEach((t) => t.g.classList.toggle('gw-wsk', t.i === gl)); }
  const nazwij = (kol, gl, ro = -1) => nazwijStale(gl >= 0 && rdzen(N[gl]) ? [gl, ...nb[gl].filter((j) => staly(N[j]) || N[j].naz)] : kol, gl, ro);

  // ---------- szukanie w wiki ----------
  // znalezione karty świecą ze swoimi nazwami i z połączeniami między sobą, wskazana na liście ze wszystkimi swoimi połączeniami; na szerokim
  // ekranie krajobraz odsuwa się od listy, a po zamknięciu wraca na miejsce
  let szuk = null, wciecie = 0, dolListy = 0, odsuniety = false, lit = -1, rodz = -1, trzyma = -1, jedzie = false, klaw = false, pin = -1, podDymkiem = null, typ = 'mouse', pudloListy = null;
  const poAdresie = new Map(N.map((n, i) => [n.u, i]));
  const zapalone = (s, nitka) => { circ.forEach((c, j) => c && c.classList.toggle('on', s.has(j))); lp.forEach((p) => p.classList.toggle('on', nitka(p))); };
  const zapalZnalezione = () => { root.style.removeProperty('--nit'); const s = new Set(szuk.lista), a = szuk.akt; if (a >= 0) nb[a].forEach((j) => s.add(j)); root.classList.toggle('gw-dim', szuk.lista.length > 0 || a >= 0);
    zapalone(s, (p) => (a >= 0 ? p._a === a || p._b === a : szuk.zbior.has(p._a) && szuk.zbior.has(p._b))); };
  const obokListy = (now) => { if (!wciecie) return; const wolne = VW - wciecie - 20, k = Math.min(1, wolne / VW), to = { k, x: wciecie + 10, y: (VH - k * VH) / 2 }; odsuniety = true; if (now) { Z = to; draw(); } else go(to); };
  // na wąskim ekranie lista stoi nad krajobrazem, więc znalezione karty schodzą się w wolnym miejscu pod nią
  const podLista = () => { const [, d] = okno(), g = pudloListy.getBoundingClientRect().bottom - svg.getBoundingClientRect().top + 8, wolne = d - g, kol = szuk.akt >= 0 ? [szuk.akt] : szuk.lista; dolListy = Math.max(0, g); if (!kol.length || wolne < 130) { draw(); return; }
    const xs = kol.map((i) => N[i].x), ys = kol.map((i) => N[i].y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = zakres(0.22, Math.min((VW - 130) / Math.max(1, x1 - x0), (wolne - 84) / Math.max(1, y1 - y0)), 1.1);
    odsuniety = true; go({ k, x: VW / 2 - ((x0 + x1) / 2) * k, y: g + wolne / 2 - ((y0 + y1) / 2) * k }); };
  const zmierz = () => { const r = root.getBoundingClientRect(), l = pudloListy.getBoundingClientRect(); wciecie = VW >= 900 && !(SZ && L.ramaS) ? l.right - r.left + 16 : 0; };
  const szukanie = {
    miejsce(pudlo) { if (pin >= 0) hide(); szuk = szuk || { lista: [], zbior: new Set(), akt: -1 }; pudloListy = pudlo; zmierz(); if (calosc()) { obokPola(false); draw(); } else if (wciecie) obokListy(false); else draw(); },
    swiec(adresy, akt) { const l = adresy.map((u) => poAdresie.get(u)).filter((i) => i !== undefined), a = poAdresie.has(akt) ? poAdresie.get(akt) : -1; szuk = { lista: l, zbior: new Set(l), akt: a }; if (lit < 0) zapalZnalezione(); if (pudloListy && !wciecie && VW < 900) podLista(); else draw(); },
    zgas() { root.classList.remove('gw-obok'); if (calosc()) widok({ k: 1, x: 0, y: 0 }); szuk = null; wciecie = 0; dolListy = 0; hide(); if (odsuniety) { odsuniety = false; go({ k: 1, x: 0, y: 0 }); } else draw(); },
  };

  // ---------- krajobraz odsuwa się od listy szukania i wraca ----------
  // poza tym stoi w miejscu: bez przybliżania i przesuwania (jego słowa, 2026-12-24: *remove the zooming*)
  let anim = 0;
  function go(to) { if (pin >= 0) hide(); cancelAnimationFrame(anim); const from = { ...Z }; if (cicho()) { Z = to; draw(); return; } jedzie = true;
    const t0 = performance.now(), ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const step = (now) => { const t = zakres(0, (now - t0) / 600, 1), e = ease(t); Z = { k: from.k + (to.k - from.k) * e, x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e }; draw(); if (t < 1) anim = requestAnimationFrame(step); else jedzie = false; };
    anim = requestAnimationFrame(step); }
  svg.addEventListener('pointerdown', (e) => { typ = e.pointerType || 'mouse'; });

  // ---------- wskazanie: karta, jej sąsiedzi i zdanie na nitce ----------
  // najechanie zapala kartę, jej sąsiadów i ich nazwy, a na sąsiedzie nitkę do niego, i nie otwiera niczego. Dymek otwiera kliknięcie, przy
  // kursorze, z opisem i przyciskiem do karty, i zostaje do następnego (jego słowa, 2026-12-23: *clicking on a term should open a bubble next
  // to the cursor, opening a card should be in the bubble*, 2026-12-24: *remove the bubbles after hover. ONLY after click*); drugie kliknięcie
  // w to samo, kliknięcie obok, × i Esc go zamykają
  let druga = -1, tZap = 0, tGas = 0, nitki = null;
  const td = root.querySelector('.gw-td'), tdA = td.querySelector('.td-a'), tdL = td.querySelector('.gw-lacz');
  const wezNitki = () => (nitki = nitki || fetch('/wiki/nitki.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(() => { nitki = null; return null; }));
  const bezNitki = () => { druga = -1; lp.forEach((p) => p.classList.remove('gw-ta')); };
  const nrSieci = new Map(N.map((n, i) => [n.r === 'siec' ? n.kod : '', i])), siec = (j) => N[j].r === 'siec', wymienia = N.map((n) => (n.r === 'siec' ? N.map((m, j) => j).filter((j) => N[j].r === 'karta' && (N[j].s.includes(n.kod) || nb[nrSieci.get(n.kod)].includes(j))) : []));
  const razemZ = (i) => (!SZ ? nb[i].concat(i) : siec(i) ? [i, ...wymienia[i]] : [i, ...nb[i], ...(N[i].r === 'karta' ? N[i].s.map((k) => nrSieci.get(k)).filter((j) => j !== undefined) : [])]), miedzyKartami = (p) => !SZ || !(siec(p._a) || siec(p._b));
  const show = (i, zKlawisza = false) => { klaw = zKlawisza; clearTimeout(tZap); clearTimeout(tGas); wezNitki(); zgasRodz(); trzyma = -1; lit = i; bezNitki(); root.classList.add('gw-dim'); root.style.setProperty('--nit', INK[N[i].g]); const s = new Set(razemZ(i)); zapalone(s, (p) => (p._a === i || p._b === i) && miedzyKartami(p) && (!p._hub || rdzen(N[i]))); draw(); };
  const zdanieMiedzy = (D, a, j) => D && ((D[N[a].id] || {})[N[j].id] || (D[N[j].id] || {})[N[a].id]);
  const czesci = (z) => { const m = /^([^\u0001]*)\u0001([^\u0002]*)\u0002([\s\S]*)$/.exec(z); return m ? [[m[1]], [m[2], 1], [m[3]]] : [[z]]; };
  const zlote = (e, cz) => { e.textContent = ''; cz.forEach(([t, zl]) => { if (!zl) { e.append(zbite(t)); return; } const i = document.createElement('i'); i.textContent = t; e.appendChild(i); }); };
  const zbite = (t) => t.replace(/(^|[\s(„])([aiouwzAIOUWZ])\s+/g, '$1$2\u00a0');
  const krotko = (s) => { const m = /^(?:[^.!?]|[.!?](?!\s+[„A-ZĄĆĘŁŃÓŚŹŻ]|$))+[.!?]/.exec(s); return m && m[0].length >= 60 ? m[0] : s; };
  const zamknijDymek = () => { pin = -1; podDymkiem = null; td.hidden = true; };
  // dymek ma wygląd dymka terminu z kart (TerminDymek.astro); otwarty na sąsiedzie zapalonej karty niesie też zdanie, które łączy obie
  const otworzDymek = (i, x, y, zKlawisza, zKarty = -1) => { show(i, zKlawisza); pin = i; const n = N[i]; td.style.setProperty('--c', INK[rdzen(n) ? 4 : n.g]); td.querySelector('.td-t').textContent = n.h; td.querySelector('.td-p').textContent = zbite(krotko(n.d || '')); tdA.href = n.u; tdL.hidden = true; td.hidden = false;
    const ustaw = () => { const nad = svg.getBoundingClientRect().top - root.getBoundingClientRect().top, [g, d] = okno(), w = td.offsetWidth, h = td.offsetHeight, on = [i].concat(nb[i]).filter((j) => !rdzen(N[j])), X = wx(sx(n.x)), Y = wy(sy(n.y)), naMapie = (o) => ({ x: wx(o.x), y: wy(o.y), w: o.w * V.k, h: o.h * V.k, i: o.i });
      // miejsce przy kursorze, w którym dymek nie zakrywa zapalonych kart ani ich nazw; gdy tuż obok wszystko zajęte, odsuwa się o krok
      const pokrywa = (l, t, o, m = 5) => Math.max(0, Math.min(l + w + m, o.x + o.w / 2) - Math.max(l - m, o.x - o.w / 2)) * Math.max(0, Math.min(t + h + m, o.y + o.h / 2) - Math.max(t - m, o.y - o.h / 2));
      const nazwy = [...new Set([i, ...on, ...nb[i]])].map((j) => T[j]).filter((o) => o.widac).map(naMapie), kom = on.filter((j) => circ[j]).map((j) => naMapie({ x: sx(N[j].x), y: sy(N[j].y), w: 14, h: 14 })), stale_ = kon().map(naMapie);
      let best = null, bc = Infinity; const gora = [y + 14, y - 14 - h, y - h / 2, y - 14, y + 14 - h, y + 46, y - 46 - h, y + 90, y - 90 - h];
      for (const odst of [16, 40, 70, 105, 145, 190, 240, 300]) for (const strona of [1, -1]) gora.forEach((t0, q) => { const l0 = strona > 0 ? x + odst : x - odst - w, l = zakres(8, l0, Math.max(8, VW - w - 8)), t = zakres(g + 8, t0, Math.max(g + 8, d - h - 8));
        let c = odst * 0.12 + q * 1.5 + (strona < 0 ? 1 : 0) + (Math.abs(l - l0) + Math.abs(t - t0)) * 0.3 + (x > l - 5 && x < l + w + 5 && y > t - 5 && y < t + h + 5 ? 90 : 0); if (c >= bc) return;
        nazwy.forEach((o) => { const p = pokrywa(l, t, o); if (p) c += (o.i === i ? 400 : znak(N[o.i]) ? 70 : 16) + (30 * p) / (o.w * o.h); }); kom.forEach((o) => { if (pokrywa(l, t, o, 2)) c += 30; }); stale_.forEach((o) => { if (pokrywa(l, t, o)) c += 90; });
        let nit = 0; on.forEach((j) => { for (const u of [0.2, 0.4, 0.6, 0.8]) { const a = X + (wx(sx(N[j].x)) - X) * u, b = Y + (wy(sy(N[j].y)) - Y) * u; if (a > l && a < l + w && b > t && b < t + h) nit++; } }); c += (16 * nit) / (on.length * 4); if (c < bc) { bc = c; best = [l, t]; } });
      td.style.left = best[0] + 'px'; td.style.top = nad + best[1] + 'px';
      podDymkiem = { x: best[0] + w / 2, y: best[1] + h / 2, w, h }; draw(); };   // nazwa, którą dymek by zakrył, szuka innego miejsca
    ustaw(); if (zKlawisza) tdA.focus({ preventScroll: true });
    if (zKarty >= 0) wezNitki().then((D) => { const z = pin === i && zdanieMiedzy(D, zKarty, i); if (!z) return; zlote(tdL, czesci(z)); tdL.hidden = false; ustaw(); }); };
  const zgasRodz = () => { if (rodz < 0) return; hulls[rodz].classList.remove('on'); if (F[rodz]) F[rodz].g.classList.remove('on'); rodz = -1; };
  // rodzina pod kursorem zapala wszystkie swoje karty, także te, które stoją przy innej swojej rodzinie, tak jak wymienia je indeks
  const showRodz = (i) => { if (jedzie) return; clearTimeout(tZap); clearTimeout(tGas); zgasRodz(); lit = -1; klaw = false; bezNitki(); rodz = i; root.style.setProperty('--nit', INK[N[G.fams[i].m[0]].g]); const s = new Set(G.fams[i].w); if (SZ && G.fams[i].k) s.add(nrSieci.get(G.fams[i].k)); root.classList.add('gw-dim'); hulls[i].classList.add('on'); if (F[i]) F[i].g.classList.add('on'); zapalone(s, (p) => !p._hub && s.has(p._a) && s.has(p._b)); draw(); };
  const wejdzR = (i) => { if (pin >= 0 || trzyma >= 0) return; clearTimeout(tGas); if (rodz === i || jedzie) return; clearTimeout(tZap); tZap = setTimeout(() => showRodz(i), lit < 0 && rodz < 0 ? 60 : SZ ? 300 : 170); };
  const hide = () => { clearTimeout(tZap); clearTimeout(tGas); const bylo = lit >= 0 || root.classList.contains('gw-dim'); zamknijDymek(); zgasRodz(); trzyma = -1; lit = -1; klaw = false; bezNitki(); root.classList.remove('gw-dim'); zapalone(new Set(), () => false); if (szuk) zapalZnalezione(); if (bylo) draw(); };
  const nitka = (j) => { if (druga === j) return; bezNitki(); druga = j; const a = lit; lp.forEach((p) => p.classList.toggle('gw-ta', (p._a === a && p._b === j) || (p._a === j && p._b === a))); };
  // otwarty dymek i rodzina zapalona kliknięciem zostają, dokądkolwiek pójdzie mysz
  const wejdz = (i) => { clearTimeout(tGas); clearTimeout(tZap); if (trzyma >= 0) return; if (lit === i) { bezNitki(); return; } if (lit >= 0 && (SZ && siec(lit) ? wymienia[lit] : nb[lit]).includes(i)) { nitka(i); if (SZ && siec(lit)) draw(); return; } if (pin >= 0) { bezNitki(); return; } tZap = setTimeout(() => show(i), lit < 0 && rodz < 0 ? 60 : SZ ? 300 : 170); };
  const wyjdz = () => { clearTimeout(tZap); clearTimeout(tGas); if (pin >= 0) bezNitki(); else if (trzyma < 0 && (lit >= 0 || rodz >= 0)) tGas = setTimeout(hide, SZ ? 900 : 700); };
  const licz = (i) => (window._paq = window._paq || []).push(['trackEvent', 'Wiki', 'Graf', N[i].u]);
  const dotyk = (e) => (e.pointerType || typ) === 'touch';   // starsze Safari nie podaje przy kliknięciu, czym je zrobiono
  const rodzinaKarty = N.map((n, i) => G.fams.findIndex((x) => x.m.length > 1 && x.m.includes(i)));
  const klik = (e, i) => { if (pin === i) { hide(); return; } const b = svg.getBoundingClientRect(), klawisz = e.detail === 0 && !e.clientX, r = T[i].g.getBoundingClientRect(), z = lit >= 0 && lit !== i && nb[lit].includes(i) ? lit : -1;
    otworzDymek(i, (klawisz ? r.left + r.width / 2 : e.clientX) - b.left, (klawisz ? r.bottom : e.clientY) - b.top, klawisz, z); };
  const trzymaj = (i) => { if (pin >= 0) hide(); showRodz(i); if (rodz === i) trzyma = i; };
  N.forEach((n, i) => {
    const t = T[i].g;
    t.addEventListener('pointerenter', (e) => { if (!dotyk(e)) wejdz(i); }); t.addEventListener('pointerleave', (e) => { if (!dotyk(e)) wyjdz(); });
    t.addEventListener('focus', () => { if (trzyma >= 0 && G.fams[trzyma].m.includes(i)) return; if (t.matches(':focus-visible')) show(i, true); }); t.addEventListener('blur', (e) => { if (klaw && !(e.relatedTarget && (labG.contains(e.relatedTarget) || td.contains(e.relatedTarget)))) hide(); });
    // Ctrl, ⌘ i środkowy przycisk otwierają kartę w nowej karcie przeglądarki, jak każdy odnośnik
    t.addEventListener('click', (e) => { e.stopPropagation(); if (e.metaKey || e.ctrlKey || e.shiftKey) { licz(i); return; } e.preventDefault(); klik(e, i); });
    const c = circ[i]; if (!c) return;
    c.addEventListener('pointerenter', (e) => { if (!dotyk(e)) wejdz(i); }); c.addEventListener('pointerleave', (e) => { if (!dotyk(e)) wyjdz(); });
    c.addEventListener('click', (e) => { e.stopPropagation(); const f = rodzinaKarty[i]; if (dotyk(e) && f >= 0 && rodz !== f && lit !== i && !(lit >= 0 && nb[lit].includes(i))) { trzymaj(f); return; } klik(e, i); });
  });
  td.querySelector('.td-x').addEventListener('click', () => { const i = pin, k = klaw; hide(); if (k && i >= 0) T[i].g.focus(); });
  tdA.addEventListener('click', () => { if (pin >= 0) licz(pin); });
  td.addEventListener('focusout', (e) => { if (klaw && e.relatedTarget && !td.contains(e.relatedTarget)) hide(); });
  // kliknięcie w rodzinę zostawia ją zapaloną z nazwami jej kart, drugie ją gasi
  F.forEach((t, i) => { if (!t) return; t.g.setAttribute('role', 'button'); t.g.setAttribute('tabindex', '0'); t.g.setAttribute('aria-label', t.text); t.g.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); trzymaj(i); const j = G.fams[i].m.find((q) => T[q].g.style.display !== 'none'); if (j !== undefined) T[j].g.focus({ preventScroll: true }); }); });
  const klikR = (e, i) => { e.stopPropagation(); if (trzyma === i) hide(); else trzymaj(i); };
  const rodzinny = (e, i) => { e.addEventListener('click', (ev) => klikR(ev, i)); e.addEventListener('pointerenter', (ev) => { if (ev.pointerType !== 'touch') wejdzR(i); }); e.addEventListener('pointerleave', (ev) => { if (ev.pointerType !== 'touch') wyjdz(); }); };
  hulls.forEach((h, i) => rodzinny(h, i)); F.forEach((t) => t && rodzinny(t.g, t.i)); if (nitW) rodzinny(nitW.g, iW); bladW.g.addEventListener('click', (e) => { e.stopPropagation(); klik(e, iZ); }); if (bioW) { bioW.g.addEventListener('click', (e) => { e.stopPropagation(); klik(e, iB); }); [[bladW.g, 'gw-gora'], [T[iP].g, 'gw-dol'], [bioW.g, 'gw-wej']].forEach(([g, k]) => { g.addEventListener('pointerenter', () => root.classList.add(k)); g.addEventListener('pointerleave', () => root.classList.remove(k)); }); }
  // telefon: palec jest szerszy niż tkanka, więc dotknięcie obok zapala najbliższą rodzinę, a przy zapalonej rodzinie dotknięcie poza tkanką gasi
  const najblizsza = (e) => { if (!telefon || !L) return -1; const b = svg.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = -1, bd = trzyma >= 0 || lit >= 0 ? 10 : 26; G.fams.forEach((f, i) => { if (f.m.length < 2) return; const d = Math.hypot(sx(f.poz.x) - x, sy(f.poz.y) - y) - f.poz.r * Z.k; if (d < bd) { bd = d; best = i; } }); return best; };
  svg.addEventListener('click', (e) => { if (szuk) { root.dispatchEvent(new CustomEvent('graf-pusty')); return; } const f = pin < 0 ? najblizsza(e) : -1; if (f >= 0 && f !== trzyma) trzymaj(f); else hide(); });
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (pin >= 0) { const i = pin, k = klaw; hide(); if (k) { if (T[i].g.style.display === 'none' && rodzinaKarty[i] >= 0) trzymaj(rodzinaKarty[i]); T[i].g.focus({ preventScroll: true }); } } else if (lit >= 0 || rodz >= 0) { const f = rodz, w = labG.contains(document.activeElement); hide(); if (w && f >= 0 && F[f]) F[f].g.focus({ preventScroll: true }); } });

  // ruch: światło dochodzi do receptorów, a drogami biegnie nurt; stoi przy wyłączonych animacjach i poza ekranem
  let naEkranie = false; const nurt = () => tlo.classList.toggle('gw-zywe', naEkranie && !cicho());
  new IntersectionObserver((es) => { naEkranie = es[0].isIntersecting; nurt(); }).observe(root); document.addEventListener('kogni-ruch', nurt);
  const start = () => { uloz(); draw(); if (SZ && L.ramaS) (window.requestIdleCallback || setTimeout)(() => { if (Z.k > 0.99 && lit < 0) domy(); }); };
  // nazwy mierzone pismem strony: układ czeka na nie najwyżej pół sekundy, a gdy pismo przyjdzie później, mierzy je i układa jeszcze raz.
  // Pismo trzeba zamówić, bo zanim ktoś go użyje, przeglądarka mówi, że wszystkie są wczytane, i nazwy miały ramki mierzone pismem zastępczym
  if (!document.fonts || !document.fonts.load) start(); else { let pismo = false; const raz = () => { if (!L) start(); }, gotowe = () => { if (pismo) return; pismo = true; if (!L) start(); else if (lit < 0 && rodz < 0 && !szuk) start(); };
    Promise.all(['500 12px Brygada', '500 13.5px Brygada'].map((p) => document.fonts.load(p, 'Aaąćęłńóśźż'))).then(gotowe, raz); setTimeout(raz, 500); }
  let tR = 0; new ResizeObserver(() => { const b = svg.getBoundingClientRect(); if (Math.abs(b.width - VW) < 1 && Math.abs(b.height - VH) < 1) return; clearTimeout(tR); tR = setTimeout(() => { const c = svg.getBoundingClientRect(); if (!L || (Math.abs(c.width - VW) < 1 && Math.abs(c.height - VH) < 1)) return; if (pin >= 0) hide(); uloz(); if (calosc()) { if (szuk) obokPola(true); else V = { k: 1, x: 0, y: 0 }; } if (szuk && pudloListy && !calosc()) { zmierz(); if (wciecie) { obokListy(true); return; } odsuniety = false; } draw(); }, 60); }).observe(svg);
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (szuk && dolListy) podLista(); });   // klawiatura telefonu zmienia to, co widać
  return szukanie;
}
