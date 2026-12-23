// Krajobraz wiki w przeglądarce: miejsca kart przychodzą z budowania w dwóch miarach, wzdłuż odległości od receptorów i w poprzek niej (graf.js),
// a tu dostają piksele, żeby krajobraz wypełniał każdy ekran i żadna nazwa nie zachodziła na inną. Z daleka rodziny, z bliska karty z nazwami.
// Na wysokim ekranie krajobraz staje pionowo, światło wchodzi od dołu.

const NS = 'http://www.w3.org/2000/svg';
const el = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
// zapisany wybór przełącznika Animacje wygrywa, a bez niego ustawienie systemu, jak w ziarno.js
const cicho = () => { let z = null; try { z = localStorage.getItem('kogni-animacje'); } catch (e) {} return z ? z === 'off' : matchMedia('(prefers-reduced-motion: reduce)').matches; };
const f1 = (v) => v.toFixed(1), f2 = (v) => v.toFixed(2), zakres = (a, v, b) => Math.max(a, Math.min(b, v));
// gładka linia przez punkty
const linia = (P, zamknieta) => { const n = P.length, Q = (i) => (zamknieta ? P[(i + n) % n] : P[zakres(0, i, n - 1)]); let d = `M${f1(P[0][0])},${f1(P[0][1])}`;
  for (let i = 0; i < (zamknieta ? n : n - 1); i++) { const a = Q(i - 1), b = Q(i), c = Q(i + 1), e = Q(i + 2); d += `C${f1(b[0] + (c[0] - a[0]) / 6)},${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)},${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])},${f1(c[1])}`; }
  return d + (zamknieta ? 'Z' : ''); };

export function graf(root) {
  if (!root) return;
  const G = JSON.parse(root.querySelector('#gw-dane').textContent), N = G.nodes;
  const BASE = G.base, INK = G.ink;   // kolory dyscyplin przychodzą z danymi, żeby skrypt nie ciągnął kart do przeglądarki
  const svg = root.querySelector('.gw-svg'), tlo = root.querySelector('.gw-tlo'), tip = root.querySelector('.gw-tip'), nazwa = root.querySelector('.gw-nazwa');
  // to, co się rusza, stoi w osobnym rysunku pod spodem, żeby przeglądarka nie malowała od nowa tysiąca nitek
  const pod = el('g', {}, tlo), world = el('g', {}, svg), hullG = el('g', {}, world), linkG = el('g', {}, world), nodeG = el('g', {}, world), labG = el('g', { class: 'gw-lab' }, svg), leadG = el('g', {}, labG);

  const jest = (r) => (n) => n.r === r, rdzen = jest('rdzen'), dysc = jest('dyscyplina'), znak = (n) => rdzen(n) || dysc(n);   // nazwa krainy albo drogi: karta bez komórki
  const staly = (n) => znak(n) || n.r === 'siec' || n.r === 'brama';
  const nb = N.map(() => []);
  const lp = G.links.map(([a, b]) => { const p = el('path', { class: 'gw-l' }, linkG); p._a = a; p._b = b; nb[a].push(b); nb[b].push(a); p._hub = rdzen(N[a]) || rdzen(N[b]); return p; });
  const hulls = G.fams.map((x) => el('circle', { class: 'gw-hull', fill: BASE[x.g], stroke: BASE[x.g] }, hullG));
  // karta jest neuronem: to samo ciało dla każdej i wypustka ku każdej karcie, z którą łączy ją link, więc liczbę połączeń widać w wypustkach
  // (design); sieci i bramy na drogach mają ciało większe, bo stoją na drodze jak kamienie milowe
  const duza = (n) => n.r === 'siec' || n.r === 'brama', SOMA = (n) => (duza(n) ? 5.6 : 3.3), WYP = (n) => (duza(n) ? 10 : 6.6);
  const circ = N.map((n) => { if (znak(n)) return null; const g = el('g', { class: 'gw-n' }, nodeG); el('circle', { r: SOMA(n) + WYP(n) * 0.7, class: 'gw-hit' }, g); n.wyp = el('path', { fill: INK[n.g], class: 'gw-wyp' }, g); el('circle', { r: SOMA(n), fill: INK[n.g] }, g); return g; });

  // nazwa karty jest linkiem do jej karty (jego słowo, 2026-12-01: *the click on the name should also move to a given wiki card*); nazwa rodziny przybliża
  const tag = (text, cls, href) => { const g = el(href ? 'a' : 'g', href ? { class: 'gw-tag ' + cls, href } : { class: 'gw-tag ' + cls }, labG), r = el('rect', { rx: 5 }, g), t = el('text', { 'text-anchor': 'middle', dy: '.35em' }, g);
    if (href) g.setAttribute('aria-label', text); const o = { g, r, t, text }; pisz(o, false); return o; };
  const zmierzWszystkie = () => { const W = [...T, ...F, ...KR, nitW].filter(Boolean), b = W.map((o) => o.t.getBBox()); W.forEach((o, i) => mierz(o, b[i])); };
  // długa nazwa w dwóch równych wierszach, kiedy na ekranie brakuje szerokości
  const pisz = (o, dwa) => { const kr = !!o.krotki && svg.clientWidth < 600; if (o.dwa === dwa && o.kr === kr) return; o.dwa = dwa; o.kr = kr; o.t.textContent = ''; const nap = kr ? o.krotki : o.text, s = nap.split(' '); let k = 0, bd = 99; if (dwa && nap.length > 13) for (let i = 1; i < s.length; i++) { const d = Math.abs(s.slice(0, i).join(' ').length - s.slice(i).join(' ').length); if (d < bd && s[i - 1].length > 1) { bd = d; k = i; } }
    if (!k) { o.t.setAttribute('dy', '.35em'); o.t.textContent = nap; } else { o.t.removeAttribute('dy'); [s.slice(0, k), s.slice(k)].forEach((w, i) => { el('tspan', { x: 0, dy: i ? '1.15em' : '-.25em' }, o.t).textContent = w.join(' '); }); } };
  const mierz = (o, b) => { o.r.setAttribute('x', b.x - 7); o.dy = b.y + b.height / 2; o.r.setAttribute('y', b.y - 4); o.r.setAttribute('width', b.width + 14); o.r.setAttribute('height', b.height + 8); o.w = b.width + 14; o.h = b.height + 8; };
  const T = N.map((n, i) => { const t = Object.assign(tag(n.h, rdzen(n) ? 'gw-core' : dysc(n) ? 'gw-dys' : n.r === 'siec' || n.r === 'brama' ? 'gw-kam' : 'gw-card', n.u), { i }); if (dysc(n)) t.r.style.stroke = INK[n.g]; if (n.r === 'siec') t.krotki = n.h.slice(5); return t; });
  const F = G.fams.map((x, i) => (x.m.length > 1 ? Object.assign(tag(x.f, 'gw-fam'), { i, fam: 1 }) : null));
  const iW = G.fams.findIndex((x) => x.f === 'Wybór i wartość'), nitW = iW >= 0 ? Object.assign(tag('Wartość', 'gw-core gw-nit'), { i: -1 }) : null;
  // nazwa krainy bez karty: stoi tam, gdzie stałaby karta jej dyscypliny, i prowadzi do swojej części indeksu
  const KR = (G.krainy || []).map((k, g) => { if (!k) return null; const t = Object.assign(tag(k.n, 'gw-dys', '#' + k.id), { i: -1, kr: g }); t.r.style.stroke = INK[g]; return t; }).filter(Boolean);
  const wgStopnia = N.map((n, i) => i).filter((i) => !staly(N[i])).sort((a, b) => N[b].deg - N[a].deg);

  // ---------- układ w pikselach ----------
  let VW = 0, VH = 0, pion = false, szeroko = false, Z = { k: 1, x: 0, y: 0 }, L = null;
  const kraina = {};
  // brzeg lądu: u dla danego v, żeby bramy stały na linii receptorów
  const brzeg = (t) => { const c = Math.cos(t), s = Math.sin(t); return [0.5 + 0.53 * Math.sign(c) * Math.pow(Math.abs(c), 0.42) + 0.008 * Math.sin(5 * t), 1.02 * Math.sign(s) * Math.pow(Math.abs(s), 0.62) + 0.02 * Math.sin(3 * t + 1)]; };
  const zderza = (a, b, m = 1.5) => Math.abs(a.x - b.x) * 2 < a.w + b.w + 2 * m && Math.abs(a.y - b.y) * 2 < a.h + b.h + 2 * m;
  const kon = () => (VW < 900 ? [] : [{ x: VW - 38, y: VH - 62, w: 60, h: 100 }]).concat(szeroko ? [{ x: Math.max(24, (VW - 1168) / 2 + 24) + 170, y: 24, w: 344, h: 46 }] : []);   // przyciski, pole szukania
  // część krajobrazu, którą widać na ekranie: na telefonie krajobraz jest wyższy od ekranu, a pasek ciasteczka zakrywa dół
  const okno = () => { const b = svg.getBoundingClientRect(), pasek = document.querySelector('.zgoda'), vv = window.visualViewport, d = Math.min(pasek && pasek.offsetHeight ? pasek.getBoundingClientRect().top : innerHeight, vv ? vv.offsetTop + vv.height : innerHeight); const g = Math.max(0, -b.top), dol = Math.min(VH, d - b.top); return dol - g > 120 ? [g, dol] : [0, VH]; };

  // na szerokim ekranie najpierw nazwy w jednym wierszu; gdy któraś rodzina zostaje bez nazwy, i na każdym węższym, długie nazwy łamią się na dwa
  function uloz() { (svg.clientWidth >= 1560 ? [false, true] : [true]).some((dwa) => { [...T, ...F].forEach((t) => { if (!t) return; t.g.style.display = ''; pisz(t, dwa && (!!t.fam || !staly(N[t.i]))); }); return ulozRaz() && !dwa; }); maluj(); }
  function ulozRaz() {
    const b = svg.getBoundingClientRect(); VW = b.width; VH = b.height; pion = VH > VW * 1.1; szeroko = !pion && VW >= 900;
    [...T, ...F].forEach((t) => { if (t) t.g.style.display = ''; }); zmierzWszystkie(); const gest = VW < 1360 ? 0.88 : 1;
    let M, lad, ziemia, fiz, soc;
    if (!pion) { const l = zakres(120, VW * 0.135, 205), p = zakres(120, VW * 0.155, 235), gh = zakres(126, VH * 0.235, 210), y0 = szeroko ? 58 : 34, y1 = VH - gh - 6;
      lad = [l, y0, VW - p, y1]; ziemia = [8, y1 + 16, VW - 74, VH - 6]; fiz = [6, y0 + 4, l - 12, y1 - 4]; soc = [VW - p + 12, y0 - 20, VW - 6, y1 - 4];
      const yc = (y0 + y1) / 2, hh = (y1 - y0) / 2; M = ([u, v]) => [l + (VW - p - l) * u, yc + hh * v]; }
    else { const g = zakres(108, VW * 0.26, 190), s = zakres(74, VH * 0.12, 150), f = zakres(84, VH * 0.15, 130);
      lad = [6, s, VW - g, VH - f]; ziemia = [VW - g + 6, s, VW - 4, VH - 118]; fiz = [6, VH - f + 12, VW - 70, VH - 4]; soc = [6, 26, VW - 6, s - 8];
      const xc = (lad[0] + lad[2]) / 2, hw = (lad[2] - lad[0]) / 2; M = ([u, v]) => [xc + hw * v, VH - f - (VH - f - s) * u]; }
    Object.assign(kraina, { 0: soc, 1: lad, 2: ziemia, 3: fiz, 4: lad });
    const K = Array.from({ length: 72 }, (_, i) => brzeg((i / 72) * 2 * Math.PI)), naBrzegu = (v) => { let best = K[0], bd = 9; K.forEach((q) => { const d = Math.abs(q[1] - v); if (q[0] < 0.2 && d < bd) { bd = d; best = q; } }); return best; };
    N.forEach((n) => { if (n.r === 'brama') { const q = naBrzegu(n.p[1]); n.mx = M([q[0], n.p[1]]); } else n.mx = M(n.p); });

    // znaki: krainy, drogi i receptory mają stałe miejsca na mapie
    const S = G.sieci, Q = [0.15, 0], ZN = {
      Kognitywistyka: pion ? [VW / 2, 13] : [(lad[0] + lad[2]) / 2, szeroko ? 22 : 14], 'Modele Mentalne': pion ? M([1.01, 0.6]) : [(lad[0] + lad[2]) / 2, lad[1] + 2],
      Bioinformacja: M(pion ? [0.012, 1.08] : [-0.035, -0.3]), 'Zaskoczenie': M([0.335, -0.41]), 'Odległość od receptorów': M([0.8, 0]), Predykcja: M([0.5, 0.15]),
      Fizyka: pion ? [M([0, -0.62])[0] + 46, fiz[3] - 12] : [(fiz[0] + fiz[2]) / 2, soc[1] + 14 + (szeroko ? 22 : 0)], Psychologia: pion ? [lad[0] + 46, lad[1] + 26] : M([0.12, -0.9]), Socjologia: pion ? [soc[0] + 44, soc[1] + 12] : [(soc[0] + soc[2]) / 2, soc[1] + 14 + (szeroko ? 22 : 0)], Biologia: pion ? [(ziemia[0] + ziemia[2]) / 2, ziemia[1] + 12] : [ziemia[0] + 44, ziemia[1] + 16] };
    KR.forEach((t) => { const p = ZN[['Socjologia', 'Psychologia', 'Biologia', 'Fizyka'][t.kr]]; t.px = zakres(t.w / 2 + 4, p[0], VW - t.w / 2 - 4); t.py = p[1]; });
    N.forEach((n) => { if (!znak(n)) { if (n.r === 'siec' || n.r === 'brama') { n.x = n.mx[0]; n.y = n.mx[1]; } return; } const p = ZN[n.h] || n.mx, t = T[N.indexOf(n)]; n.x = zakres(t.w / 2 + 4, p[0], VW - t.w / 2 - 4); n.y = p[1]; });

    // nici: trzy bramy schodzą się we wczesnych warstwach, a z nich wychodzą trzy nici, które się splatają, każda ku swojej sieci i przed nią
    // kończy; mosty między nimi mówią, że to jeden nurt o wielu ramionach. Predykcje biegną własnym ramieniem w stronę receptorów, aż po bramy
    const br = (h) => { const n = N.find((m) => m.h === h); return [n.x, n.y]; }, MP = (ps) => ps.map((p) => (typeof p === 'string' ? br(p) : M(p)));
    // światło idzie od całego brzegu ekranu i każda jego nitka kończy się w receptorze na brzegu lądu
    const lewy = K.filter((q) => q[0] < 0.36).sort((a, b) => a[1] - b[1]), uBrzegu = (v) => { const j = Math.max(1, lewy.findIndex((q) => q[1] >= v)), a = lewy[j - 1], b = lewy[j]; return a[0] + (b[0] - a[0]) * zakres(0, (v - a[1]) / ((b[1] - a[1]) || 1), 1); };
    const ile = Math.round((pion ? lad[2] - lad[0] : lad[3] - lad[1]) / (pion ? 17 : 23)), swiatlo = Array.from({ length: ile }, (_, i) => { const v = -0.95 + (1.9 * i) / (ile - 1), p = M([uBrzegu(v), v]); return [pion ? [p[0], VH + 2] : [-2, p[1]], p]; });
    L = { M, lad, ziemia, fiz, soc, kontur: linia(K.map(M), true), receptory: swiatlo.map((s) => s[1]), swiatlo,
      doplywy: [['Eksterocepcja', [0.03, -0.35], S.VIS, Q], ['Eksterocepcja', [0.045, -0.2], S.SMN], ['Propriocepcja', [0.05, 0.1], S.SMN, Q], ['Interocepcja', [0.05, 0.42], S.SMN]].map(MP),
      powroty: [[Q, [0.115, -0.32], 'Eksterocepcja'], [Q, [0.08, -0.03], 'Propriocepcja'], [Q, [0.13, 0.3], 'Interocepcja']].map(MP),
      odleglosc: MP([Q, [0.205, -0.1], [0.265, 0.06], S.DAN, [0.52, -0.04], S.CN, [0.8, 0], [0.888, 0.015]]), zaskoczenie: MP([Q, [0.2, 0.11], [0.265, -0.1], [0.335, -0.41], S.VAN, [0.5, -0.76], [0.563, -0.82]]), wartosc: MP([Q, [0.21, 0.01], [0.255, 0.19], [0.355, 0.47], [0.49, 0.7], [0.62, 0.82]]),
      predykcja: MP([[0.83, 0.17], [0.76, 0.165], [0.63, 0.11], [0.5, 0.15], [0.37, 0.13], [0.265, -0.04], [0.21, 0.07], Q]),
      mosty: [[[0.3, -0.27], [0.41, -0.2], [0.52, -0.04]], [[0.52, -0.04], [0.57, -0.38], [0.5, -0.76]], [[0.3, 0.32], [0.4, 0.27], [0.5, 0.15]], [[0.68, -0.03], [0.7, 0.36], [0.6, 0.8]], [[0.42, -0.64], [0.47, -0.3], [0.63, 0.11]]].map(MP),
    };

    // nazwy stałych znaków i ich komórki są przeszkodami dla rodzin
    const zaj = kon(), droga = []; [L.odleglosc, L.zaskoczenie, L.wartosc, L.predykcja].forEach((P) => P.forEach((p, i) => { if (!i) return; const o = P[i - 1]; for (let s = 0; s < 1; s += 0.25) droga.push([o[0] + (p[0] - o[0]) * s, o[1] + (p[1] - o[1]) * s]); }));
    Z = { k: 1, x: 0, y: 0 }; stale(zaj, 1).forEach((q) => zaj.push(q));
    // splot, z którego wychodzą trzy nici, i ich groty zostają odsłonięte
    { const a = M([0.15, -0.13]), b = M([0.31, 0.13]); zaj.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) }); [L.odleglosc, L.zaskoczenie, L.wartosc].forEach((P) => { const [a, c] = P[P.length - 1]; zaj.push({ x: a, y: c, w: 22, h: 18 }); }); }
    // rodziny i pojedyncze karty: miejsce jak najbliżej tego, które wynika z ich sieci, bez zachodzenia na inne nazwy; w poprzek wolno odejść
    // dalej niż wzdłuż, bo wzdłuż biegnie odległość od receptorów
    const rzeczy = G.fams.map((x, i) => ({ x, i, n: x.m.length, t: F[i] || T[x.m[0]], g: x.g, p: M(x.p), p1: x.p })).concat(N.map((n, i) => (n.r === 'dziedzina' ? { n: 1, sam: i, t: T[i], g: n.g, p: n.mx, p1: n.p, pierw: 1 } : null)).filter(Boolean));
    rzeczy.forEach((o) => { const [x0, y0, x1, y1] = kraina[o.g]; o.R = o.n > 1 ? (7.4 * Math.sqrt(o.n) + 7) * gest : 6; o.w = Math.max(o.t.w, 2 * o.R); o.h = 2 * o.R + 1 + o.t.h; o.x0 = x0; o.y0 = y0; o.x1 = x1; o.y1 = y1;
      o.cx = o.g === 1 ? o.p[0] : pion ? (o.g === 2 ? (x0 + x1) / 2 : zakres(x0 + 30, o.p[0] * 1.3, x1 - 30)) : (x0 + x1) / 2;
      o.cy = o.g === 1 ? o.p[1] : pion ? (o.g === 2 ? o.p[1] : (y0 + y1) / 2) : o.g === 2 ? (y0 + y1) / 2 : o.p[1]; });
    // tkanka leży pod całym lądem: jej rodziny zajmują całą szerokość w kolejności odległości
    [2].forEach((g) => { const r = rzeczy.filter((o) => o.g === g).sort((a, b) => (pion ? b.p[1] - a.p[1] : a.p[0] - b.p[0])); r.forEach((o, i) => { const s = (i + 0.5) / r.length; if (pion) o.cy = (M([s, 0])[1] + M(o.p1)[1]) / 2; else { o.cx = (M([s, 0])[0] + M(o.p1)[0]) / 2; o.cy = o.y0 + (o.y1 - o.y0) * (i % 2 ? 0.72 : 0.28); } }); });
    const stoi = [], dalej = (pion ? (lad[3] - lad[1]) * 0.17 : (lad[2] - lad[0]) * 0.13), wPoprzek = pion ? 1e4 : (lad[3] - lad[1]) * 0.42;
    // końce nici zaskoczenia i wartości: rodzina, której karty tych sieci nie mają, nie staje przy nich, bo miejsce mówiłoby, że ma
    const konce = ['VAN', 'SN', 'LIM'].map((kod) => { const n = N.find((m) => m.kod === kod); return [kod, n.x, n.y]; }), blisko = pion ? 58 : 100, srodek = M([0, 0])[pion ? 0 : 1];   // tyle wolno odejść wzdłuż odległości, żeby nazwa się zmieściła
    const szukaj = (o, nazwany) => { const w = nazwany ? o.w : 2 * o.R, h = nazwany ? o.h : 2 * o.R; let best = null, bc = Infinity;
      const rMax = o.g === 1 && nazwany ? Math.max(dalej / 0.75, Math.min(wPoprzek, (pion ? lad[2] - lad[0] : 1e4)) / 1.25) + 10 : 330;
      for (let r = 0; r < rMax; r += 10) { if (r * 0.6 > bc) break; const ile = r ? Math.max(8, Math.round(r / 6)) : 1;
        for (let a = 0; a < ile; a++) { const kat = (a / ile) * 2 * Math.PI, wzd = Math.cos(kat) * r * 0.75, wp = Math.sin(kat) * r * 1.25, q = { x: zakres(o.x0 + w / 2, o.cx + (pion ? wp : wzd), Math.max(o.x0 + w / 2, o.x1 - w / 2)), y: zakres(o.y0 + h / 2, o.cy + (pion ? wzd : wp), Math.max(o.y0 + h / 2, o.y1 - h / 2)), w, h };
          if (q.x + w / 2 > o.x1 + 1 || q.y + h / 2 > o.y1 + 1) continue;
          const wz = Math.abs(pion ? q.y - o.cy : q.x - o.cx); const wp1 = Math.abs(pion ? q.x - o.cx : q.y - o.cy); if (o.g === 1 && nazwany && (wz > dalej || wp1 > wPoprzek)) continue; if (o.g === 1 && konce.some(([kod, x, y]) => (!o.x || !o.x.s.includes(kod)) && Math.abs(q.x - x) < blisko + (pion ? 0 : w / 4) && Math.abs(q.y - y) < blisko)) continue;   // nazwa nie jest warta miejsca, które by kłamało
          let c = wz * 2 + wp1 * 0.8; if (o.g === 1 && (o.p1[1] < 0) !== ((pion ? q.x - srodek : q.y - srodek) < 0)) c += 45;
          if (c >= bc || zaj.some((z) => zderza(z, q)) || stoi.some((z) => z !== o && zderza(z.b, q))) continue;
          if (o.g === 1) droga.forEach((d) => { if (Math.abs(d[0] - q.x) < w / 2 + 2 && Math.abs(d[1] - q.y) < h / 2 + 2) c += 22; });
          if (c < bc) { bc = c; best = q; } } }
      return best; };
    const postaw = (o) => { let q = szukaj(o, true); o.naz = !!q; if (!q) q = szukaj(o, false) || { x: zakres(o.x0 + o.R, o.cx, o.x1 - o.R), y: zakres(o.y0 + o.R, o.cy, o.y1 - o.R), w: 2 * o.R, h: 2 * o.R }; o.b = q; };
    const najpierw = (a, b) => (b.n > 1) - (a.n > 1) || (b.pierw || 0) - (a.pierw || 0);
    const KOLEJ = [(a, b) => b.n - a.n || b.w - a.w, (a, b) => b.w * b.h - a.w * a.h, (a, b) => b.x_p - a.x_p, (a, b) => Math.abs(b.x_p - 0.6) - Math.abs(a.x_p - 0.6)]; let wynik = null;
    rzeczy.forEach((o) => { o.x_p = o.x ? o.x.p[0] : 0; });
    for (const kol of pion ? KOLEJ.slice(0, 1) : KOLEJ) { stoi.length = 0; rzeczy.sort((a, b) => najpierw(a, b) || kol(a, b)); rzeczy.forEach((o) => { postaw(o); stoi.push(o); });
      // po pierwszym przejściu każda rzecz próbuje podejść bliżej swojego miejsca, a ta bez nazwy znaleźć miejsce na nią
      for (let it = 0; it < (pion ? 1 : 2); it++) rzeczy.forEach((o) => { const byl = o.b, naz = o.naz; postaw(o); if (naz && !o.naz) { o.b = byl; o.naz = naz; } });
      const bez = rzeczy.reduce((s, o) => s + (o.naz ? 0 : o.n > 1 ? 40 + 60 * o.n : 25) + Math.hypot(o.b.x - o.cx, o.b.y - o.cy), 0);   // im większa rodzina, tym więcej kosztuje jej brak nazwy
      if (!wynik || bez < wynik.bez) wynik = { bez, stan: rzeczy.map((o) => [o, o.b, o.naz]) }; }
    wynik.stan.forEach(([o, b, naz]) => { o.b = b; o.naz = naz; });
    // rodzina, której nazwa nie zmieściła się przy niej, dostaje ją w najbliższym wolnym miejscu, z cienką linią do swojej tkanki
    const zajete = zaj.concat(rzeczy.map((o) => o.b)); rzeczy.filter((o) => !o.naz && o.n > 1).sort((a, b) => b.n - a.n).forEach((o) => { const { w, h } = o.t; let best = null, bc = Infinity;
      for (let r = o.R; r < 340 && r < bc; r += 7) { const ile = Math.max(10, Math.round(r / 5)); for (let a = 0; a < ile; a++) { const k = (a / ile) * 2 * Math.PI, q = { x: zakres(w / 2 + 4, o.b.x + Math.cos(k) * r, VW - w / 2 - 4), y: zakres(h / 2 + 4, o.b.y + Math.sin(k) * r, VH - h / 2 - 4), w, h };
        const c = Math.hypot(Math.max(0, Math.abs(q.x - o.b.x) - w / 2), Math.max(0, Math.abs(q.y - o.b.y) - h / 2)); if (c < bc && !zajete.some((z) => zderza(z, q))) { bc = c; best = q; } } }
      if (best) { zajete.push(best); o.obok = [best.x - o.b.x, best.y - o.b.y]; } else o.obok = null; });
    G.fams.forEach((x) => { x.poz = null; });
    rzeczy.forEach((o) => { const X = o.b.x, Y = o.naz ? o.b.y - o.h / 2 + o.R : o.b.y; if (o.sam !== undefined) { N[o.sam].x = X; N[o.sam].y = Y; N[o.sam].naz = o.naz; return; }
      o.x.poz = { x: X, y: Y, r: o.R, naz: o.naz, obok: o.naz ? null : o.obok }; const m = o.x.m, miejsca = m.map((_, i) => { const r = m.length > 1 ? 7.6 * gest * Math.sqrt(i + 0.45) : 0, a = i * 2.399963; return [X + Math.cos(a) * r, Y + Math.sin(a) * r]; }).sort((a, b) => (pion ? b[1] - a[1] : a[0] - b[0]));
      m.forEach((j, i) => { N[j].x = miejsca[i][0]; N[j].y = miejsca[i][1]; N[j].naz = o.naz && m.length === 1; }); });
    return G.fams.every((x) => x.m.length < 2 || x.poz.naz);
  }

  // etykiety stałych znaków: nazwa drogi i krainy stoi na swoim miejscu, nazwa sieci i bramy obok komórki
  const sx = (x) => x * Z.k + Z.x, sy = (y) => y * Z.k + Z.y;
  function stale(placed, k) { const out = []; if (nitW) { const [x, y] = L.M([0.4, 0.545]); nitW.x = sx(x); nitW.y = sy(y); nitW.ok = nitW.x > 0 && nitW.x < VW && nitW.y > 0 && nitW.y < VH && !placed.some((q) => zderza(q, nitW, 0)); if (nitW.ok) out.push(nitW); }
    KR.forEach((t) => { t.x = sx(t.px); t.y = sy(t.py); t.ok = t.x > 0 && t.x < VW && t.y > 0 && t.y < VH && !out.concat(placed).some((q) => zderza(q, t, 0)); if (t.ok) out.push(t); });
    const rk = Math.sqrt(k); const kom = N.filter((n) => duza(n)).map((n) => ({ x: sx(n.x), y: sy(n.y), w: 14 * rk, h: 14 * rk, n }));
    N.map((n, i) => i).filter((i) => znak(N[i])).forEach((i) => { const n = N[i], t = T[i]; t.x = sx(n.x); t.y = sy(n.y); t.ok = t.x > 0 && t.x < VW && t.y > 0 && t.y < VH && !out.concat(placed).some((q) => zderza(q, t, 0)); if (t.ok) out.push(t); });
    N.map((n, i) => i).filter((i) => duza(N[i])).forEach((i) => { const n = N[i], t = T[i], X = sx(n.x), Y = sy(n.y), r = 11 * rk; t.ok = false; if (X < 0 || X > VW || Y < 0 || Y > VH) return;
      const obok = [[r + 4 + t.w / 2, 0], [-(r + 4 + t.w / 2), 0]], nadpod = [[0, r + t.h / 2 + 1], [0, -(r + t.h / 2 + 1)], [t.w * 0.35, r + t.h / 2 + 1], [t.w * 0.35, -(r + t.h / 2 + 1)]];
      const gora = pion && n.r === 'brama' && Math.abs(n.p[1]) > 0.3;   // na telefonie nazwy bram stoją na przemian nad linią receptorów i pod nią, a światło zostaje odsłonięte
      for (const [dx, dy] of n.r === 'brama' && !pion ? obok.slice(0, 1).concat(nadpod.slice(2)) : gora ? [nadpod[1], nadpod[3], ...obok] : nadpod.concat(obok)) { t.x = X + dx; t.y = Y + dy; if (t.x - t.w / 2 < 2 || t.x + t.w / 2 > VW - 2 || t.y - t.h / 2 < 2 || t.y + t.h / 2 > VH - 2) continue;
        if (placed.concat(out).some((q) => zderza(q, t, 1)) || kom.some((q) => q.n !== n && zderza(q, t, 0))) continue; t.ok = true; out.push(t); break; } });
    return out.concat(kom); }

  // ---------- rysunek ----------
  let groty = [];
  function maluj() { pod.innerHTML = ''; groty = []; const m = L.M, kr = (r) => ({ x: r[0], y: r[1], width: r[2] - r[0], height: r[3] - r[1] });
    // krainy: światło i pomiar od strony receptorów, inni ludzie po drugiej stronie, tkanka pod lądem
    const pas = (id, x1, y1, x2, y2) => { const g = tlo.querySelector('#gw-' + id); Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => g.setAttribute(k, f1(v))); el('rect', { x: -3 * VW, y: -3 * VH, width: 7 * VW, height: 7 * VH, fill: `url(#gw-${id})` }, pod); };
    const [l0, l1, l2, l3] = L.lad;
    if (!pion) { pas('fiz', l0 + 50, 0, l0 - 60, 0); pas('soc', l2 - 50, 0, l2 + 60, 0); pas('bio', 0, l3 - 40, 0, l3 + 50); }
    { const g = (id, a, b, c, d) => { const e = tlo.querySelector('#gw-' + id); Object.entries({ x1: a, y1: b, x2: c, y2: d }).forEach(([k, v]) => e.setAttribute(k, f1(v))); }, sr = pion ? [l0 + (l2 - l0) * 0.55, 0, l2 + 4, 0] : [0, l1 + (l3 - l1) * 0.62, 0, l3 + 4]; g('obrys', ...sr); g('lad', ...sr); }
    if (pion) { pas('fiz', 0, l3 - 30, 0, l3 + 40); pas('soc', 0, l1 + 30, 0, l1 - 40); pas('bio', l2 - 30, 0, l2 + 40, 0); }
    el('path', { d: L.kontur, class: 'gw-lad' }, pod);
    L.receptory.forEach(([x, y]) => el('circle', { cx: f1(x), cy: f1(y), r: 1.8, class: 'gw-rec' }, pod));
    L.doplywy.forEach((P) => el('path', { d: linia(P), class: 'gw-dop' }, pod));
    L.powroty.forEach((P) => el('path', { d: linia(P), class: 'gw-dop' }, pod)); L.doplywy.concat(L.powroty).forEach((P) => el('path', { d: linia(P), class: 'gw-nurt gw-cienki' }, pod));   // bioinformacja wchodzi, a predykcje wracają aż do bram L.mosty.forEach((P) => el('path', { d: linia(P), class: 'gw-dop' }, pod));
    ['odleglosc', 'zaskoczenie', 'wartosc', 'predykcja'].forEach((k) => { const d = linia(L[k]); el('path', { d, class: 'gw-droga' }, pod); el('path', { d, class: 'gw-nurt' }, pod); });
    // groty mówią, w którą stronę biegnie droga także wtedy, gdy nic się nie rusza
    const grot = (P, s) => { const p = el('path', { d: linia(P) }), dl = p.getTotalLength(), a = p.getPointAtLength(dl * s), b = p.getPointAtLength(Math.min(dl, dl * s + 2)), kat = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI; groty.push([el('path', { d: 'M-4,-4.5L3,0L-4,4.5', class: 'gw-grot' }, pod), `translate(${f1(a.x)},${f1(a.y)}) rotate(${f1(kat)})`]); };
    grot(L.predykcja, 0.3, 0); grot(L.predykcja, 0.66, 0); [L.odleglosc, L.zaskoczenie, L.wartosc].forEach((P) => grot(P, 0.995, 0));
    { const LAM = 22, okno = tlo.querySelector('#gw-okno path'), g = el('g', { 'clip-path': 'url(#gw-okno)' }, pod); let d = '';
      const konce = L.swiatlo.map((s) => s[1]); okno.setAttribute('d', pion ? `M0,${VH + 9}L${konce.map((p) => f1(p[0]) + ',' + f1(p[1])).join('L')}L${VW},${VH + 9}Z` : `M-9,0L${konce.map((p) => f1(p[0]) + ',' + f1(p[1])).join('L')}L-9,${VH}Z`);
      L.swiatlo.forEach(([a, b]) => { const dl = pion ? a[1] - b[1] : b[0] - a[0]; for (let s = -LAM; s <= dl; s += 2) { const w = 2.3 * Math.sin((s / LAM) * 2 * Math.PI); d += (s === -LAM ? 'M' : 'L') + (pion ? f1(a[0] + w) + ',' + f1(a[1] - s) : f1(a[0] + s) + ',' + f1(a[1] + w)); } });
      el('path', { d, class: 'gw-fala' + (pion ? ' gw-wgore' : ''), stroke: INK[3] }, g); }
    lp.forEach((p) => { const a = N[p._a], b = N[p._b], dx = b.x - a.x, dy = b.y - a.y; p.setAttribute('d', `M${f1(a.x)},${f1(a.y)}Q${f1((a.x + b.x) / 2 + dy * 0.12)},${f1((a.y + b.y) / 2 - dx * 0.12)} ${f1(b.x)},${f1(b.y)}`); });
    G.fams.forEach((x, i) => { hulls[i].setAttribute('cx', f1(x.poz.x)); hulls[i].setAttribute('cy', f1(x.poz.y)); hulls[i].setAttribute('r', f1(x.poz.r)); hulls[i].style.display = x.m.length > 1 ? '' : 'none'; });
    N.forEach((n, i) => { if (!circ[i]) return; const s = SOMA(n), W = WYP(n), b = s * 0.8, mid = s + W * 0.45, t = s + W, w = 1.2; let d = '';
      for (const j of new Set(nb[i])) { const q = N[j], a = Math.atan2(q.y - n.y, q.x - n.x), co = Math.cos(a), si = Math.sin(a);
        d += `M${f2(co * b - si * w)},${f2(si * b + co * w)}Q${f2(co * mid - si * w * 0.35)},${f2(si * mid + co * w * 0.35)} ${f2(co * t)},${f2(si * t)}Q${f2(co * mid + si * w * 0.35)},${f2(si * mid - co * w * 0.35)} ${f2(co * b + si * w)},${f2(si * b - co * w)}Z`; }
      n.wyp.setAttribute('d', d); n.R = t * 0.85; }); }

  // nazwa odsunięta od swojej komórki dostaje cienką linię (design: a distant label a thin line)
  const smycz = (t, X, Y, r0 = 0) => { if (X === undefined) { if (t.line) t.line.style.display = 'none'; return; } if (!t.line) t.line = el('line', { class: 'gw-smycz' }, leadG); const a = zakres(t.x - t.w / 2, X, t.x + t.w / 2), b = zakres(t.y - t.h / 2, Y, t.y + t.h / 2); const dl = Math.hypot(a - X, b - Y) || 1; t.line.style.display = dl > r0 + 3 && dl > 17 ? '' : 'none'; Object.entries({ x1: X + ((a - X) / dl) * r0, y1: Y + ((b - Y) / dl) * r0, x2: a, y2: b }).forEach(([k, v]) => t.line.setAttribute(k, f1(v))); };
  const pokaz = (t, on, cien) => { smycz(t); t.g.style.display = on ? '' : 'none'; if (on) t.g.setAttribute('transform', `translate(${f1(t.x)},${f1(t.y)})`); t.g.classList.toggle('gw-cien', !!cien); t.widac = on; };
  const wKadrze = (t) => t.y - t.h / 2 > 2 && t.y + t.h / 2 < VH - 2 && t.x - t.w / 2 > 1 && t.x + t.w / 2 < VW - 1;
  function draw() {
    if (!L) return;
    const k = Z.k, rk = 1 / Math.sqrt(k), mx = `matrix(${k},0,0,${k},${Z.x},${Z.y})`; world.setAttribute('transform', mx); pod.setAttribute('transform', mx); groty.forEach(([g, m]) => g.setAttribute('transform', `${m} scale(${f2(rk)})`));
    circ.forEach((c, i) => c && c.setAttribute('transform', `translate(${f2(N[i].x)},${f2(N[i].y)}) scale(${rk})`));
    // z daleka nitki są tłem, z bliska wyraźne są te między kartami w kadrze; najechanie pokazuje je w całości
    const inV = (n) => { const X = sx(n.x), Y = sy(n.y); return X > 0 && X < VW && Y > 0 && Y < VH; }, lo = zakres(0.055, 0.055 + (k - 1.2) * 0.14, 0.3);
    lp.forEach((p) => { p.style.strokeOpacity = p._hub ? 0 : (inV(N[p._a]) && inV(N[p._b]) ? lo : lo * 0.3); });
    root.classList.toggle('gw-blisko', k > 1.01);
    if (lit >= 0 && !klaw) { nazwij([lit].concat(nb[lit].slice().sort((a, b) => N[b].deg - N[a].deg)).slice(0, 34), lit); if (!tip.hidden) place(); return; }
    if (rodz >= 0) { nazwij(G.fams[rodz].w, -1, rodz); return; }
    if (szuk && (szuk.lista.length || szuk.akt >= 0)) { nazwij((szuk.akt >= 0 ? [szuk.akt] : []).concat(szuk.lista.filter((i) => i !== szuk.akt)), szuk.akt); return; }
    T.forEach((t) => t.g.classList.toggle('gw-wsk', lit >= 0 && t.i === lit)); kadr = k + '|' + Z.x + '|' + Z.y;
    const placed = kon(), st = stale(placed, k); st.forEach((q) => placed.push(q)); N.forEach((n, i) => { if (staly(n)) pokaz(T[i], T[i].ok && !(wciecie && T[i].x - T[i].w / 2 < wciecie)); }); [nitW, ...KR].forEach((t) => t && pokaz(t, t.ok && !(wciecie && t.x - t.w / 2 < wciecie)));
    const far = k < 2.1, proba = (t, X, Y, warianty) => { for (const [dx, dy] of warianty) { t.x = X + dx; t.y = Y + dy; if (wKadrze(t) && !(wciecie && t.x - t.w / 2 < wciecie) && !placed.some((q) => zderza(q, t, 1))) { placed.push(t); pokaz(t, true); return true; } } pokaz(t, false); return false; };
    // z daleka nazwa rodziny pod jej tkanką, z bliska nad nią jak nagłówek; rodzina nazwana jak jedna z jej kart zostawia z bliska słowo karcie
    G.fams.forEach((x, i) => { const t = F[i]; if (!t) return; const X = sx(x.poz.x), Y = sy(x.poz.y), r = x.poz.r * k;
      if (far) { if (x.poz.obok) { if (proba(t, X, Y, [x.poz.obok])) smycz(t, X, Y, r); } else if (!x.poz.naz && k < 1.3) pokaz(t, false); else proba(t, X, Y, [[0, r + 1 + t.h / 2]]); }
      else if (x.m.some((j) => N[j].h === x.f)) pokaz(t, false); else proba(t, X, Y, [[0, -(r + 14)], [0, r + 14]]); });
    if (lit >= 0 && !tip.hidden) place();
    wgStopnia.forEach((i) => { const n = N[i], t = T[i], X = sx(n.x), Y = sy(n.y), r = n.R * Math.sqrt(k); if (X < 0 || X > VW || Y < 0 || Y > VH) { pokaz(t, false); return; }
      const sam = n.naz !== undefined && (n.r === 'dziedzina' || n.naz); if (far && !sam) { pokaz(t, false); return; }
      proba(t, X, Y, far ? [[0, 6 * Math.sqrt(k) + 1 + t.h / 2]] : [[0, r + 11], [0, -(r + 11)], [r + 6 + t.w / 2, 0], [-(r + 6 + t.w / 2), 0]]); });
  }
  // wskazana karta i jej sąsiedzi, albo karty znalezione w szukaniu, dostają nazwy, a reszta nazw gaśnie; znaki mapy zostają w cieniu
  let kadr = '';
  function nazwij(kol, gl, ro = -1) {
    const placed = kon().concat(dolListy ? [{ x: VW / 2, y: dolListy / 2 - 500, w: VW, h: dolListy + 1000 }] : []).concat(podDymkiem ? [podDymkiem] : []), wsrod = new Set(kol), tu = Z.k + '|' + Z.x + '|' + Z.y, stala = tu === kadr, gdzie = (t) => (t && t.widac && stala ? [t.x, t.y] : null); kadr = tu;
    const byly = new Map(kol.map((i) => [i, gdzie(T[i])])), bylaR = ro >= 0 ? gdzie(F[ro]) : null;   // nazwa pod kursorem zostaje na swoim miejscu, a inne widoczne zostają, jeśli mogą
    F.forEach((t) => t && pokaz(t, false)); wgStopnia.forEach((i) => pokaz(T[i], false));
    const st = stale(placed.slice(), Z.k); if (ro >= 0 && F[ro]) { const t = F[ro], q = G.fams[ro].poz, X = sx(q.x), Y = sy(q.y), rr = q.r * Z.k; if (bylaR) { [t.x, t.y] = bylaR; placed.push(t); pokaz(t, true); } else for (const dy of [-(rr + 3 + t.h / 2), rr + 3 + t.h / 2]) { t.x = zakres(t.w / 2 + 2, X, VW - t.w / 2 - 2); t.y = Y + dy; if (wKadrze(t)) { placed.push(t); pokaz(t, true); break; } } }
    kol.forEach((i) => { const n = N[i]; if (!znak(n)) placed.push({ x: sx(n.x), y: sy(n.y), w: 13, h: 13, i }); });
    N.forEach((n, i) => { if (znak(n) && wsrod.has(i) && T[i].ok) { placed.push(T[i]); pokaz(T[i], true); } });
    if (gl >= 0 && !znak(N[gl]) && byly.get(gl)) { const t = T[gl]; [t.x, t.y] = byly.get(gl); placed.push(t); pokaz(t, true); }
    kol.forEach((i) => { const n = N[i], t = T[i]; if (znak(n) || (i === gl && byly.get(i))) return; const X = sx(n.x), Y = sy(n.y), r = (n.R || 12) * Math.sqrt(Z.k); if (X < wciecie || X > VW || Y < 0 || Y > VH) { pokaz(t, false); return; }
      const byla = byly.get(i) || (staly(n) && t.ok ? [t.x, t.y] : null); if (byla) { [t.x, t.y] = byla; if (wKadrze(t) && !placed.some((q) => q.i !== i && zderza(q, t, 1))) { placed.push(t); pokaz(t, true); smycz(t, X, Y); return; } }
      for (const m of [1, 1.8, 2.7]) for (const [dx, dy] of [[0, r + 12], [0, -(r + 12)], [r + 8 + t.w / 2, 0], [-(r + 8 + t.w / 2), 0], [t.w * 0.45, r + 14], [-t.w * 0.45, r + 14], [t.w * 0.45, -(r + 14)], [-t.w * 0.45, -(r + 14)]]) {
        t.x = zakres(wciecie + t.w / 2 + 4, X + dx * (dy ? 1 : m), VW - t.w / 2 - 4); t.y = Y + dy * m; if (!wKadrze(t) || placed.some((q) => q.i !== i && zderza(q, t, 1))) continue; placed.push(t); pokaz(t, true); smycz(t, X, Y); return; }
      pokaz(t, false); });
    N.forEach((n, i) => { if (staly(n) && !wsrod.has(i)) pokaz(T[i], T[i].ok && !(wciecie && T[i].x - T[i].w / 2 < wciecie) && !placed.some((q) => q !== T[i] && zderza(q, T[i], 1)), true); });
    [nitW, ...KR].forEach((t) => t && pokaz(t, t.ok && !(wciecie && t.x - t.w / 2 < wciecie) && !placed.some((q) => zderza(q, t, 1)), true));
    T.forEach((t) => t.g.classList.toggle('gw-wsk', t.i === gl)); }

  // ---------- szukanie w wiki ----------
  // znalezione karty świecą ze swoimi nazwami i z połączeniami między sobą, wskazana na liście ze wszystkimi swoimi połączeniami; na szerokim
  // ekranie krajobraz odsuwa się od listy, a po zamknięciu wraca na miejsce
  let szuk = null, wciecie = 0, dolListy = 0, odsuniety = false, lit = -1, rodz = -1, jedzie = false, klaw = false, pin = -1, podDymkiem = null, typ = 'mouse', cel = null, pudloListy = null;
  const poAdresie = new Map(N.map((n, i) => [n.u, i]));
  const zapalone = (s, nitka) => { circ.forEach((c, j) => c && c.classList.toggle('on', s.has(j))); lp.forEach((p) => p.classList.toggle('on', nitka(p))); };
  const zapalZnalezione = () => { const s = new Set(szuk.lista), a = szuk.akt; if (a >= 0) nb[a].forEach((j) => s.add(j)); root.classList.toggle('gw-dim', szuk.lista.length > 0 || a >= 0);
    zapalone(s, (p) => (a >= 0 ? p._a === a || p._b === a : szuk.zbior.has(p._a) && szuk.zbior.has(p._b))); };
  const obokListy = (now) => { if (!wciecie) return; const wolne = VW - wciecie - 20, k = Math.min(1, wolne / VW), to = { k, x: wciecie + 10, y: (VH - k * VH) / 2 }; odsuniety = true; if (now) { Z = to; draw(); } else go(to); };
  // na wąskim ekranie lista stoi nad krajobrazem, więc znalezione karty schodzą się w wolnym miejscu pod nią
  const podLista = () => { const [, d] = okno(), g = pudloListy.getBoundingClientRect().bottom - svg.getBoundingClientRect().top + 8, wolne = d - g, kol = szuk.akt >= 0 ? [szuk.akt] : szuk.lista; dolListy = Math.max(0, g); if (!kol.length || wolne < 130) { draw(); return; }
    const xs = kol.map((i) => N[i].x), ys = kol.map((i) => N[i].y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = zakres(0.22, Math.min((VW - 130) / Math.max(1, x1 - x0), (wolne - 84) / Math.max(1, y1 - y0)), 1.1);
    odsuniety = true; go({ k, x: VW / 2 - ((x0 + x1) / 2) * k, y: g + wolne / 2 - ((y0 + y1) / 2) * k }); };
  const zmierz = () => { const r = root.getBoundingClientRect(), l = pudloListy.getBoundingClientRect(); wciecie = VW >= 900 ? l.right - r.left + 16 : 0; };
  const szukanie = {
    miejsce(pudlo) { if (pin >= 0) hide(); szuk = szuk || { lista: [], zbior: new Set(), akt: -1 }; pudloListy = pudlo; zmierz(); if (wciecie) obokListy(false); else draw(); },
    swiec(adresy, akt) { const l = adresy.map((u) => poAdresie.get(u)).filter((i) => i !== undefined), a = poAdresie.has(akt) ? poAdresie.get(akt) : -1; szuk = { lista: l, zbior: new Set(l), akt: a }; if (lit < 0) zapalZnalezione(); if (pudloListy && !wciecie && VW < 900) podLista(); else draw(); },
    zgas() { szuk = null; wciecie = 0; dolListy = 0; hide(); if (odsuniety) { odsuniety = false; home(); } else draw(); },
  };

  // ---------- przybliżanie ----------
  let anim = 0;
  function go(to) { if (pin >= 0) hide(); cancelAnimationFrame(anim); const from = { ...Z }; if (cicho()) { Z = to; draw(); return; } jedzie = true; cel = to;
    const t0 = performance.now(), ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const step = (now) => { const t = Math.min(1, (now - t0) / 600), e = ease(t); Z = { k: from.k + (to.k - from.k) * e, x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e }; draw(); if (t < 1) anim = requestAnimationFrame(step); else { jedzie = false; cel = null; } };
    anim = requestAnimationFrame(step); }
  const zoomAt = (f, px, py, now) => { const od = !now && cel ? cel : Z, k = zakres(wciecie ? 0.4 : 1, od.k * f, 9), r = k / od.k, to = k === 1 ? { k, x: 0, y: 0 } : { k, x: px - (px - od.x) * r, y: py - (py - od.y) * r }; if (now) { if (pin >= 0) hide(); cancelAnimationFrame(anim); jedzie = false; cel = null; Z = to; draw(); } else go(to); };
  const home = () => (wciecie && szuk ? obokListy(false) : go({ k: 1, x: 0, y: 0 }));   // obok listy szukania całość jest mniejsza
  const focus = (i) => { const p = G.fams[i].poz, [g, d] = okno(), k = zakres(2.4, 0.37 * Math.min(VW, d - g) / p.r, 8); go({ k, x: VW / 2 - p.x * k, y: (g + d) / 2 - p.y * k }); };
  const pt = (e) => { const b = svg.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  // kółko z Ctrl albo szczypnięcie gładzika przybliża; samo kółko przewija stronę dalej. Krok jak w d3-zoom, jedno zdarzenie zmienia przybliżenie najwyżej dwukrotnie
  svg.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const [x, y] = pt(e), d = -e.deltaY * (e.deltaMode === 1 ? 0.05 : e.deltaMode ? 1 : 0.002) * (e.ctrlKey ? 10 : 1); zoomAt(zakres(0.5, Math.pow(2, d), 2), x, y, true); }, { passive: false });
  const ptrs = new Map(); let gs = 1, moved = false, pinch = 0;
  svg.addEventListener('gesturestart', (e) => { e.preventDefault(); gs = 1; });
  // na iPhonie szczypnięcie przychodzi też jako dwa wskaźniki; wtedy przybliża tylko obsługa wskaźników
  svg.addEventListener('gesturechange', (e) => { e.preventDefault(); if (ptrs.size >= 2) { gs = e.scale; return; } const [x, y] = pt(e); zoomAt(e.scale / gs, x, y, true); gs = e.scale; });
  // przeciąganie przesuwa widok, dwa palce przybliżają; kliknięcie bez ruchu działa jak kliknięcie
  svg.addEventListener('pointerdown', (e) => { typ = e.pointerType || 'mouse'; ptrs.set(e.pointerId, pt(e)); moved = false; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  svg.addEventListener('pointermove', (e) => { if (!ptrs.has(e.pointerId)) return; if (e.pointerType === 'mouse' && !e.buttons) { ptrs.delete(e.pointerId); return; } const p = pt(e), q = ptrs.get(e.pointerId);
    if (ptrs.size === 2) { ptrs.set(e.pointerId, p); const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomAt(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, true); pinch = d; moved = true; return; }
    const dx = p[0] - q[0], dy = p[1] - q[1]; if (!moved && Math.hypot(dx, dy) < 4) return; if (Z.k <= 1.01) return;   // z daleka widać wszystko, więc nie ma czego przesuwać
    if (pin >= 0) hide(); moved = true; svg.setPointerCapture(e.pointerId); Z = { ...Z, x: Z.x + dx, y: Z.y + dy }; ptrs.set(e.pointerId, p); draw(); });
  const up = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = 0; };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);

  // ---------- wskazanie: karta, jej sąsiedzi i zdanie na nitce ----------
  // najechanie zapala kartę i jej sąsiadów z nazwami; przejście na sąsiada pokazuje zdanie, które łączy obie karty, a światło zostaje przy
  // pierwszej. Kliknięcie otwiera przy kursorze dymek z opisem i przyciskiem do karty (jego słowa, 2026-12-23: *clicking on a term should open
  // a bubble next to the cursor, opening a card should be in the bubble*); drugie kliknięcie w to samo, kliknięcie obok, × i Esc go zamykają
  let druga = -1, tZap = 0, tGas = 0, tDym = 0, nitki = null;
  const td = root.querySelector('.gw-td'), tdA = td.querySelector('.td-a'), tdL = td.querySelector('.gw-lacz');
  const wezNitki = () => (nitki = nitki || fetch('/wiki/nitki.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(() => { nitki = null; return null; }));
  const dymek = (tytul, tresc) => { tip.textContent = ''; const b = document.createElement('b'); b.textContent = tytul; tip.appendChild(b); if (tresc) { const s = document.createElement('span'); if (typeof tresc === 'string') s.textContent = tresc; else zlote(s, tresc); tip.appendChild(s); } tip.classList.toggle('gw-zd', druga >= 0); tip.hidden = false; place(); };
  const bezZdania = () => { druga = -1; lp.forEach((p) => p.classList.remove('gw-ta')); };
  const show = (i, zKlawisza = false) => { klaw = zKlawisza; clearTimeout(tZap); clearTimeout(tGas); wezNitki(); zgasRodz(); lit = i; bezZdania(); root.classList.add('gw-dim'); const s = new Set(nb[i].concat(i)); zapalone(s, (p) => (p._a === i || p._b === i) && (!p._hub || rdzen(N[i]))); tip.hidden = true; draw(); };
  const zdanieMiedzy = (D, a, j) => D && ((D[N[a].id] || {})[N[j].id] || (D[N[j].id] || {})[N[a].id]);
  const czesci = (z) => { const m = /^([^\u0001]*)\u0001([^\u0002]*)\u0002([\s\S]*)$/.exec(z); return m ? [[m[1]], [m[2], 1], [m[3]]] : [[z]]; };
  const zlote = (e, cz) => { e.textContent = ''; cz.forEach(([t, zl]) => { if (!zl) { e.append(t); return; } const i = document.createElement('i'); i.textContent = t; e.appendChild(i); }); };
  const krotko = (s) => { const m = /^(?:[^.!?]|[.!?](?!\s+[„A-ZĄĆĘŁŃÓŚŹŻ]|$))+[.!?]/.exec(s); return m && m[0].length >= 60 ? m[0] : s; };
  const zamknijDymek = () => { clearTimeout(tDym); pin = -1; podDymkiem = null; td.hidden = true; };
  // mysz schodzi z karty i z dymka: dymek znika po chwili, która wystarcza, żeby dojść do przycisku (jego słowa, 2026-12-24: *remove the bubble
  // after hovering*); światło gaśnie potem jak po każdym najechaniu
  const odchodzi = (ms) => { if (pin < 0 || klaw) return; clearTimeout(tDym); tDym = setTimeout(() => { zamknijDymek(); if (druga < 0) { clearTimeout(tGas); tGas = setTimeout(hide, 250); } }, ms); };
  // dymek ma wygląd dymka terminu z kart (TerminDymek.astro); na dotyku, gdzie nie ma najechania, niesie też zdanie łączące z kartą zapaloną przed nim
  const otworzDymek = (i, x, y, zKlawisza, zKarty = -1) => { show(i, zKlawisza); pin = i; const n = N[i]; td.style.setProperty('--c', INK[rdzen(n) ? 4 : n.g]); td.querySelector('.td-t').textContent = n.h; td.querySelector('.td-p').textContent = krotko(n.d || ''); tdA.href = n.u; tdL.hidden = true; td.hidden = false; nazwa.hidden = true;
    const ustaw = () => { const nad = svg.getBoundingClientRect().top - root.getBoundingClientRect().top, [g, d] = okno(), w = td.offsetWidth, h = td.offsetHeight, on = [i].concat(nb[i]).filter((j) => !rdzen(N[j])), X = sx(n.x), Y = sy(n.y);
      // miejsce przy kursorze, w którym dymek nie zakrywa zapalonych kart ani ich nazw; gdy tuż obok wszystko zajęte, odsuwa się o krok
      const pokrywa = (l, t, o, m = 5) => Math.max(0, Math.min(l + w + m, o.x + o.w / 2) - Math.max(l - m, o.x - o.w / 2)) * Math.max(0, Math.min(t + h + m, o.y + o.h / 2) - Math.max(t - m, o.y - o.h / 2));
      const nazwy = [...new Set([i, ...on, ...nb[i]])].map((j) => T[j]).filter((o) => o.widac), kom = on.filter((j) => circ[j]).map((j) => ({ x: sx(N[j].x), y: sy(N[j].y), w: 14, h: 14 })), stale_ = kon();
      let best = null, bc = Infinity; const gora = [y + 14, y - 14 - h, y - h / 2, y - 14, y + 14 - h, y + 46, y - 46 - h, y + 90, y - 90 - h];
      for (const odst of [16, 40, 70, 105, 145, 190, 240, 300]) for (const strona of [1, -1]) gora.forEach((t0, q) => { const l0 = strona > 0 ? x + odst : x - odst - w, l = zakres(8, l0, Math.max(8, VW - w - 8)), t = zakres(g + 8, t0, Math.max(g + 8, d - h - 8));
        let c = odst * 0.12 + q * 1.5 + (strona < 0 ? 1 : 0) + (Math.abs(l - l0) + Math.abs(t - t0)) * 0.3 + (x > l - 5 && x < l + w + 5 && y > t - 5 && y < t + h + 5 ? 90 : 0); if (c >= bc) return;
        nazwy.forEach((o) => { const p = pokrywa(l, t, o); if (p) c += (o === T[i] ? 400 : znak(N[o.i]) ? 70 : 16) + (30 * p) / (o.w * o.h); }); kom.forEach((o) => { if (pokrywa(l, t, o, 2)) c += 30; }); stale_.forEach((o) => { if (pokrywa(l, t, o)) c += 90; });
        let nit = 0; on.forEach((j) => { for (const u of [0.2, 0.4, 0.6, 0.8]) { const a = X + (sx(N[j].x) - X) * u, b = Y + (sy(N[j].y) - Y) * u; if (a > l && a < l + w && b > t && b < t + h) nit++; } }); c += (16 * nit) / (on.length * 4); if (c < bc) { bc = c; best = [l, t]; } });
      td.style.left = best[0] + 'px'; td.style.top = nad + best[1] + 'px';
      podDymkiem = { x: best[0] + w / 2, y: best[1] + h / 2, w, h }; draw(); };   // nazwa, którą dymek by zakrył, szuka innego miejsca
    ustaw(); if (zKlawisza) tdA.focus({ preventScroll: true });
    if (zKarty >= 0) wezNitki().then((D) => { const z = pin === i && zdanieMiedzy(D, zKarty, i); if (!z) return; zlote(tdL, czesci(z)); tdL.hidden = false; ustaw(); }); };
  const zgasRodz = () => { if (rodz < 0) return; hulls[rodz].classList.remove('on'); if (F[rodz]) F[rodz].g.classList.remove('on'); rodz = -1; };
  // rodzina pod kursorem zapala wszystkie swoje karty, także te, które stoją przy innej swojej rodzinie, tak jak wymienia je indeks
  const showRodz = (i) => { if (Z.k >= 2.1 || jedzie) return; clearTimeout(tZap); clearTimeout(tGas); zgasRodz(); lit = -1; klaw = false; bezZdania(); tip.hidden = true; nazwa.hidden = true; rodz = i; const s = new Set(G.fams[i].w); root.classList.add('gw-dim'); hulls[i].classList.add('on'); if (F[i]) F[i].g.classList.add('on'); zapalone(s, (p) => !p._hub && s.has(p._a) && s.has(p._b)); draw(); };
  const wejdzR = (i) => { if (pin >= 0) return; clearTimeout(tGas); if (rodz === i || jedzie || Z.k >= 2.1) return; clearTimeout(tZap); tZap = setTimeout(() => showRodz(i), lit < 0 && rodz < 0 ? 60 : 170); };
  const hide = () => { clearTimeout(tZap); clearTimeout(tGas); const bylo = lit >= 0 || root.classList.contains('gw-dim'); zamknijDymek(); zgasRodz(); lit = -1; klaw = false; bezZdania(); root.classList.remove('gw-dim'); zapalone(new Set(), () => false); tip.hidden = true; nazwa.hidden = true; if (szuk) zapalZnalezione(); if (bylo) draw(); };
  const zdanie = (j) => { if (druga === j) return; bezZdania(); druga = j; const a = lit; lp.forEach((p) => p.classList.toggle('gw-ta', (p._a === a && p._b === j) || (p._a === j && p._b === a)));
    wezNitki().then((D) => { if (lit !== a || druga !== j) return; const z = zdanieMiedzy(D, a, j); if (z) dymek(N[a].h + ' i ' + N[j].h, czesci(z)); else dymek(N[j].h, N[j].d); }); };
  const wejdz = (i) => { clearTimeout(tGas); clearTimeout(tZap); if (pin >= 0) { if (pin === i) clearTimeout(tDym); else odchodzi(450); } if (lit === i) { bezZdania(); tip.hidden = true; return; } if (pin >= 0 && !nb[pin].includes(i)) { tZap = setTimeout(() => { zamknijDymek(); show(i); }, 600); return; } if (lit >= 0 && nb[lit].includes(i)) { zdanie(i); return; } tZap = setTimeout(() => show(i), lit < 0 && rodz < 0 ? 60 : 170); };
  const wyjdz = () => { clearTimeout(tZap); nazwa.hidden = true; clearTimeout(tGas); if (pin >= 0) { odchodzi(650); if (druga >= 0) tGas = setTimeout(() => { bezZdania(); tip.hidden = true; }, 700); } else if (lit >= 0 || rodz >= 0) tGas = setTimeout(hide, 700); };   // otwarty dymek zostawia światło, dopóki sam nie zniknie
  // nazwa karty przy kursorze nad jej komórką, obok dymku w rogu (jego słowo, 2026-12-02: *keep it but add also a label with the name at the cursor's position*);
  // zapalona karta ma nazwę obok siebie, więc przy kursorze stoi tylko nazwa, której na mapie nie widać
  const przyKursorze = (e, i, slowa) => { if (!e || e.clientX === undefined || (!slowa && T[i].widac)) { nazwa.hidden = true; return; } if (slowa || nazwa._i !== i) { nazwa.textContent = slowa || N[i].h; nazwa._i = i; } nazwa.hidden = false;
    const b = root.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, w = nazwa.offsetWidth, h = nazwa.offsetHeight, nad = e.pointerType === 'touch' || y + 18 + h > b.height - 8;
    nazwa.style.left = (x + 14 + w > b.width - 8 ? Math.max(8, x - 14 - w) : x + 14) + 'px'; nazwa.style.top = Math.max(8, nad ? y - h - 18 : y + 18) + 'px'; };
  // dymek stoi w rogu grafu, który najmniej go zakrywa, i zostaje w nim od karty do karty; przechodzi do innego rogu tylko wtedy, gdy ten
  // zakryłby wskazaną kartę, jej nitki albo nazwy (jego słowo, 2026-12-02: dymek ma mniej zakrywać graf)
  let rog = -1;
  const place = () => { if (lit < 0) return; const n = N[lit], X = sx(n.x), Y = sy(n.y), rr = 14, w = tip.offsetWidth, h = tip.offsetHeight, pts = N.map((m) => [sx(m.x), sy(m.y)]), on = new Set(nb[lit]), litP = [];
    on.forEach((j) => { if (rdzen(N[j])) return; for (let u = 0.12; u < 1; u += 0.12) litP.push([X + (pts[j][0] - X) * u, Y + (pts[j][1] - Y) * u]); litP.push(pts[j]); });
    const tags = T.map((t) => [t, t.i === lit || on.has(t.i) ? 60 : 6]).filter(([t]) => t.widac);
    const [gora, dol] = okno(), rogi = [[8, szeroko ? 56 : gora + 8], [VW - w - 8, gora + (szeroko ? 46 : 8)], [8, dol - h - 8], [VW - w - (VW < 900 ? 8 : 84), dol - h - 8]];   // prawy dolny róg zajmują przyciski + i −, a lewy górny pole szukania
    if (druga >= 0) { const A = N[lit], B = N[druga], p = [sx(B.x), sy(B.y)], s = [(X + p[0]) / 2, (Y + p[1]) / 2];   // zdanie szuka miejsca obok sąsiada i obok środka nitki
      [p, s].forEach(([a, c]) => [26, 60, 110].forEach((d) => rogi.push([a + d, c - h / 2], [a - d - w, c - h / 2], [a - w / 2, c + d], [a - w / 2, c - d - h], [a + d, c + d * 0.6], [a - d - w, c + d * 0.6], [a + d, c - d * 0.6 - h], [a - d - w, c - d * 0.6 - h]))); }
    let best = Infinity, wyb = 0;
    rogi.forEach(([l, t], q) => { l = Math.max(8, l); t = Math.max(8, t); const r = l + w, b = t + h, inR = (p) => p[0] > l - 4 && p[0] < r + 4 && p[1] > t - 4 && p[1] < b + 4; let c = X > l - rr - 6 && X < r + rr + 6 && Y > t - rr - 6 && Y < b + rr + 6 ? 1000 : 0;
      if (q > 3) c -= 60; if (q > 3 && (l !== rogi[q][0] || t !== rogi[q][1] || l + w > VW - 4 || t + h > VH - 4)) c += 4000; if (t + h > dol || t < gora) c += 900;
      litP.forEach((p) => { if (inR(p)) c += 12; });
      tags.forEach(([g, wg]) => { const ox = Math.min(r, g.x + g.w / 2) - Math.max(l, g.x - g.w / 2), oy = Math.min(b, g.y + g.h / 2) - Math.max(t, g.y - g.h / 2); if (ox > 0 && oy > 0) c += wg * ox * oy / (g.w * g.h); });
      if (pin >= 0) { const x0 = td.offsetLeft, y0 = td.offsetTop - (svg.getBoundingClientRect().top - root.getBoundingClientRect().top); if (l < x0 + td.offsetWidth + 6 && r > x0 - 6 && t < y0 + td.offsetHeight + 6 && b > y0 - 6) c += 6000; }
      kon().forEach((k) => { if (Math.abs(l + w / 2 - k.x) * 2 < w + k.w && Math.abs(t + h / 2 - k.y) * 2 < h + k.h) c += 3000; });
      if (wciecie && l < wciecie) c += 5000; if (q < 4 && q !== rog) c += 12; if (c < best) { best = c; wyb = q; } });
    if (wyb < 4) rog = wyb; const nad = svg.getBoundingClientRect().top - root.getBoundingClientRect().top; tip.style.left = Math.max(8, rogi[wyb][0]) + 'px'; tip.style.top = Math.max(8, rogi[wyb][1]) + nad + 'px'; };
  const licz = (i) => (window._paq = window._paq || []).push(['trackEvent', 'Wiki', 'Graf', N[i].u]);
  const dotyk = (e) => (e.pointerType || typ) === 'touch';   // starsze Safari nie podaje przy kliknięciu, czym je zrobiono
  const rodzinaKarty = N.map((n, i) => G.fams.findIndex((x) => x.m.length > 1 && x.m.includes(i)));
  const klik = (e, i) => { if (pin === i) { hide(); return; } const b = svg.getBoundingClientRect(), klawisz = e.detail === 0 && !e.clientX, r = T[i].g.getBoundingClientRect(), z = dotyk(e) && lit >= 0 && lit !== i && nb[lit].includes(i) ? lit : -1;
    otworzDymek(i, (klawisz ? r.left + r.width / 2 : e.clientX) - b.left, (klawisz ? r.bottom : e.clientY) - b.top, klawisz, z); };
  N.forEach((n, i) => {
    const t = T[i].g;
    t.addEventListener('pointerenter', (e) => { if (!dotyk(e)) wejdz(i); }); t.addEventListener('pointerleave', (e) => { if (!dotyk(e)) wyjdz(); });
    t.addEventListener('focus', () => { if (t.matches(':focus-visible')) show(i, true); }); t.addEventListener('blur', (e) => { if (klaw && !(e.relatedTarget && (labG.contains(e.relatedTarget) || td.contains(e.relatedTarget)))) hide(); });
    // Ctrl, ⌘ i środkowy przycisk otwierają kartę w nowej karcie przeglądarki, jak każdy odnośnik
    t.addEventListener('click', (e) => { e.stopPropagation(); if (moved) { e.preventDefault(); return; } if (e.metaKey || e.ctrlKey || e.shiftKey) { licz(i); return; } e.preventDefault(); klik(e, i); });
    const c = circ[i]; if (!c) return;
    c.addEventListener('pointerenter', (e) => { if (!dotyk(e)) { wejdz(i); przyKursorze(e, i); } }); c.addEventListener('pointermove', (e) => { if (!dotyk(e)) przyKursorze(e, i); }); c.addEventListener('pointerleave', (e) => { if (!dotyk(e)) wyjdz(); });
    c.addEventListener('click', (e) => { e.stopPropagation(); if (moved) return; const f = rodzinaKarty[i]; if (dotyk(e) && f >= 0 && Z.k < 2.1 && rodz !== f && lit !== i && !(lit >= 0 && nb[lit].includes(i))) { showRodz(f); return; } klik(e, i); });
  });
  td.querySelector('.td-x').addEventListener('click', () => { const i = pin, k = klaw; hide(); if (k && i >= 0) T[i].g.focus(); });
  tdA.addEventListener('click', () => { if (pin >= 0) licz(pin); });
  td.addEventListener('pointerenter', () => { clearTimeout(tGas); clearTimeout(tDym); clearTimeout(tZap); });
  td.addEventListener('pointerleave', (e) => { if (!dotyk(e)) odchodzi(350); });
  td.addEventListener('focusout', (e) => { if (klaw && e.relatedTarget && !td.contains(e.relatedTarget)) hide(); });
  // klik w rodzinę ją przybliża; na dotyku pierwsze stuknięcie zapala jej karty, drugie przybliża
  const klikR = (e, i) => { e.stopPropagation(); if (moved) return; if (dotyk(e) && rodz !== i && Z.k < 2.1) { showRodz(i); return; } hide(); focus(i); };
  const rodzinny = (e, i) => { e.addEventListener('click', (ev) => klikR(ev, i)); e.addEventListener('pointerenter', (ev) => { if (ev.pointerType !== 'touch') wejdzR(i); }); e.addEventListener('pointerleave', (ev) => { if (ev.pointerType !== 'touch') wyjdz(); }); };
  hulls.forEach((h, i) => rodzinny(h, i)); F.forEach((t) => t && rodzinny(t.g, t.i)); if (nitW) rodzinny(nitW.g, iW);
  svg.addEventListener('click', () => { if (moved) return; if (szuk) { root.dispatchEvent(new CustomEvent('graf-pusty')); return; } const bylo = lit >= 0 || rodz >= 0; hide(); if (!bylo && Z.k > 1.01) home(); });
  root.querySelectorAll('[data-z]').forEach((b) => b.addEventListener('click', () => { const [g, d] = okno(); if (b.dataset.z === 'in') zoomAt(1.8, VW / 2, (g + d) / 2); else if (b.dataset.z === 'cala' || (cel || Z).k / 1.8 <= 1.05) { hide(); home(); } else zoomAt(1 / 1.8, VW / 2, (g + d) / 2); }));
  // Esc gasi wskazaną kartę, a potem oddala, także wtedy, gdy przybliżenie przyszło z kliknięcia, a fokus został na stronie
  document.addEventListener('keydown', (e) => { moved = false; if (e.key !== 'Escape') return; if (pin >= 0) { const i = pin, k = klaw; hide(); if (k) T[i].g.focus(); return; } if (lit >= 0 || rodz >= 0) hide(); else if (Z.k > 1.01) home(); });

  // ruch: światło dochodzi do receptorów, a drogami biegnie nurt; stoi przy wyłączonych animacjach i poza ekranem
  if (!cicho()) new IntersectionObserver((es) => tlo.classList.toggle('gw-zywe', es[0].isIntersecting)).observe(root);
  const start = () => { uloz(); draw(); };
  // nazwy mierzone pismem strony: układ czeka na nie najwyżej pół sekundy
  if (!document.fonts || document.fonts.status === 'loaded') start(); else { const raz = () => { if (!L) start(); }; document.fonts.ready.then(raz); setTimeout(raz, 500); }
  let tR = 0; new ResizeObserver(() => { const b = svg.getBoundingClientRect(); if (Math.abs(b.width - VW) < 1 && Math.abs(b.height - VH) < 1) return; clearTimeout(tR); tR = setTimeout(() => { const c = svg.getBoundingClientRect(); if (!L || (Math.abs(c.width - VW) < 1 && Math.abs(c.height - VH) < 1)) return; if (pin >= 0) hide(); uloz(); if (szuk && pudloListy) { zmierz(); if (wciecie) { obokListy(true); return; } odsuniety = false; } draw(); }, 60); }).observe(svg);
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (szuk && dolListy) podLista(); });   // klawiatura telefonu zmienia to, co widać
  return szukanie;
}
