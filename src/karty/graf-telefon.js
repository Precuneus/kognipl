// Krajobraz wiki na telefonie: mapa z szerokiego ekranu obrócona do pionu. Światło jest na dole, sieci idą w górę według odległości od receptorów, po lewej i po prawej
// stoją przy nich grupy kart, a tematy, które biegną przez wszystkie sieci, leżą nad nimi w dwóch kolumnach. Komórki są za małe na palec, więc dotknięcie grupy, sieci albo
// nazwy zapala jej karty i otwiera listę, po której się przewija; lista staje po drugiej stronie ekranu niż to, co zapaliła. Wszystko ma jedno miejsce w każdym stanie.
import { KSZTALT } from './graf-ksztalty.js';
const NS = 'http://www.w3.org/2000/svg';
const el = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
const f1 = (v) => v.toFixed(1), ZLOTO = '#f0c060', ODDECH = [['VIS', 'SMN'], ['DAN'], ['VAN', 'SN'], ['CN'], ['DMN', 'LIM']];
const KROTKO = { 'Osobowość, sprawczość i neuroróżnorodność': 'Osobowość i neuroróżnorodność' };
const krzywa = (pts, zamk) => { const n = pts.length, P = (i) => (zamk ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]); let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`; for (let i = 0; i < (zamk ? n : n - 1); i++) { const [a, b, c, e] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; d += `C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])} ${f1(c[1])}`; } return d + (zamk ? 'Z' : ''); };

const cicho = () => { if (document.documentElement.classList.contains('roj-cicho')) return true; let z = null; try { z = localStorage.getItem('kogni-animacje'); } catch (e) {} return z ? z === 'off' : matchMedia('(prefers-reduced-motion: reduce)').matches; };

export function grafTelefon(root) {
  const G = JSON.parse(root.querySelector('#gw-dane').textContent), N = G.nodes, INK = G.ink, svg = root.querySelector('.gw-tel'), ark = root.querySelector('.gw-ark');
  G.grupy.forEach((x) => x.m.forEach((j) => { N[j].g = x.g; }));   // jedna grupa, jeden kolor
  const nr = (h) => N.findIndex((n) => n.h === h), siec = Object.fromEntries(N.map((n, i) => [n.r === 'siec' ? n.kod : '', i])), poAdresie = new Map(N.map((n, i) => [n.u, i])), sasiad = N.map(() => new Set());
  G.links.forEach(([a, b]) => { sasiad[a].add(b); sasiad[b].add(a); });
  const wymienia = (kod) => N.map((n, j) => j).filter((j) => N[j].r === 'karta' && (N[j].s.includes(kod) || sasiad[siec[kod]].has(j)));
  let W = 0, H = 0, pW = 0, pH = 0, skala = 1, kom = [], cele = [], ramy = [], otwarty = null;

  function rysuj() {
    const b = svg.getBoundingClientRect(); if (b.width < 1) return; pW = b.width; pH = b.height; skala = Math.max(1, Math.min(b.width / 440, b.height / 568)); W = Math.min(620, pW / skala); H = pH / skala; svg.setAttribute('viewBox', `${f1((W - pW / skala) / 2)} 0 ${f1(pW / skala)} ${f1(H)}`); svg.innerHTML = ''; kom = []; cele = []; ramy = []; zamknij();
    const tlo = el('g', {}, svg), linie = el('g', {}, svg), g0 = el('g', {}, svg), cx = W / 2;
    const tekst = (t, x, y, p, o = {}) => { const e = el('text', { x: f1(x), y: f1(y), dy: '.34em', 'text-anchor': o.k || 'middle', class: 'gt-t' + (o.z ? ' gt-z' : ''), 'font-size': o.f || 11.5 }, p); e.textContent = t; return e; };
    const tag = (t, x, y, p, o = {}) => { const g = el('g', { class: 'gt-tg' }, p), e = tekst(t, x, y, g, o), w = e.getComputedTextLength() + (o.pad || 13), h = o.h || 20; const q = el('rect', { x: f1(x - w / 2), y: f1(y - h / 2), width: f1(w), height: h, rx: 4.5, fill: '#0e0d0b', stroke: o.z ? ZLOTO : o.c || '#cbb88f', 'stroke-opacity': o.z ? 0.75 : 0.45, 'stroke-width': 1, 'stroke-dasharray': o.kr ? '3 2.5' : 'none', class: 'gt-tag' }); g.insertBefore(q, e); g.w = w; return g; };
    // cel: wszystko, czego można dotknąć; id kart, które zapala, i to, co stoi na górze listy
    const cel = (g, box, tytul, karty, o = {}) => { const [x, y, w, h] = box; el('rect', { x: f1(x), y: f1(y), width: f1(w), height: f1(h), rx: 7, fill: 'transparent', class: 'gt-cel' }, g); g.setAttribute('class', 'gt-gr'); g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0'); g.setAttribute('aria-label', tytul); const c = { g, tytul, karty, sieci: o.sieci || [], od: y, do: y + h }; cele.push(c);
      g.addEventListener('click', (e) => { e.stopPropagation(); otwarty === c ? zamknij() : otworz(c); }); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); otworz(c); const a = ark.querySelector('ul a'); if (a) a.focus({ preventScroll: true }); } }); return c; };
    const komorka = (i, x, y, p, r = 1.8) => { const c = el('circle', { cx: f1(x), cy: f1(y), r, fill: INK[N[i].g], class: 'gt-kom' }, p); c.i = i; kom.push(c); };

    // rama świeci i gaśnie razem ze swoją nazwą, a ramka pary sieci razem z jedną z nich
    const rama = (e, cele_) => { e.classList.add('gt-rama'); ramy.push([e, cele_]); };

    // Kognitywistyka i jej nauki
    const nauki = ['Fizyka', 'Biologia', 'Neuronauka poznawcza', 'Psychologia', 'Filozofia', 'Lingwistyka', 'Antropologia', 'Socjologia', 'Sztuczna inteligencja'].map(nr).filter((i) => i >= 0), kx = 62, kw = W - 8 - kx;
    { const g = el('g', {}, g0); el('rect', { x: kx, y: 16, width: f1(kw), height: 32, rx: 9, fill: '#0e0d0b', stroke: ZLOTO, 'stroke-opacity': 0.7, 'stroke-width': 1.2 }, g); nauki.forEach((i, j) => komorka(i, kx + 16 + ((kw - 32) * j) / (nauki.length - 1), 36, g, 2.6)); tag('Kognitywistyka', kx + kw / 2, 16, g, { z: 1, f: 12.5, h: 21 }); cel(g, [kx, 4, kw, 46], 'Kognitywistyka', [nr('Kognitywistyka'), ...nauki]); }

    // Modele Mentalne: obrys obejmuje tematy i sieci, a kończy się na ramie bioinformacji
    const bT = H - 65, bB = H - 24, y0 = 60, fT = 205, fB = H - 99;
    const obrys = el('path', { d: `M5 ${f1(bT + 8)}V${y0 + 20}a20 20 0 0 1 20 -20H${f1(W - 25)}a20 20 0 0 1 20 20V${f1(bT + 8)}`, fill: 'rgba(95,154,150,.055)', stroke: ZLOTO, 'stroke-opacity': 0.5, 'stroke-dasharray': '3 4' }, tlo);
    { const g = el('g', {}, g0), t = tag('Modele Mentalne', cx, y0, g, { z: 1, f: 12.5, h: 21 }); rama(obrys, [cel(g, [cx - t.w / 2 - 6, y0 - 13, t.w + 12, 25], 'Modele Mentalne', [nr('Modele Mentalne')])]); }

    // tematy, które biegną przez wszystkie sieci: po lewej doświadczanie, po prawej żywe ciało
    const rh = 27, ry = y0 + 15, lw = Math.round((W - 30) * 0.555), pw = W - 30 - lw;
    G.grupy.filter((x) => x.pas).forEach((x) => { const lewa = x.pas < 0, rz = lewa ? x.pas + 4 : x.pas - 1, X = lewa ? 12 : 18 + lw, w = lewa ? lw : pw, Y = ry + rz * (rh + 3), g = el('g', {}, g0), c = INK[x.g];
      el('rect', { x: f1(X), y: f1(Y), width: f1(w), height: rh, rx: 7, fill: c, 'fill-opacity': 0.1, stroke: c, 'stroke-opacity': 0.22 }, g); const et = tekst(KROTKO[x.f] || x.f, X + 9, Y + 10, g, { k: 'start' }), ew = et.getComputedTextLength(); if (ew > w - 15) et.setAttribute('font-size', f1((11.5 * (w - 15)) / ew)); x.m.forEach((i, j) => komorka(i, X + 11 + ((w - 22) * j) / Math.max(1, x.m.length - 1), Y + 21, g)); cel(g, [X, Y - 1.5, w, rh + 3], x.f, x.m); });

    // rama sieci
    el('path', { d: `M12 ${f1(fT)}`, fill: 'none' }, tlo);
    const wys = ODDECH.map((l, i) => (i === ODDECH.length - 1 ? 64 : l.length > 1 ? 50 : 34)), suma = wys.reduce((a, q) => a + q, 0), wolne = Math.max(0, fB - 13 - (fT + 14) - suma) / ODDECH.length; let y = fB - 13; const krok = ODDECH.map((l, i) => { const h = wys[i] + wolne, r = { y: y - h / 2, h }; y -= h; return r; });
    const sk = 0.25, mozg = (kod, X, Y, g) => { const q = KSZTALT[kod], P = ([x, yy]) => [X + (17 - x) * sk, Y + (yy + 16) * sk], c = INK[N[siec[kod]].g]; el('path', { d: krzywa(KSZTALT.obrys.map(P), true), fill: c, 'fill-opacity': 0.07, stroke: c, 'stroke-opacity': 0.42 }, g); q.l.forEach(([a, z]) => { const [p, r] = [P(q.w[a]), P(q.w[z])]; el('line', { x1: f1(p[0]), y1: f1(p[1]), x2: f1(r[0]), y2: f1(r[1]), stroke: c, 'stroke-opacity': 0.75, 'stroke-width': 1.1 }, g); }); q.w.forEach((w) => { const p = P(w); el('circle', { cx: f1(p[0]), cy: f1(p[1]), r: w[2] ? 2.2 : 2.6, fill: w[2] ? '#14181b' : c, stroke: w[2] ? c : 'none', 'stroke-width': 1.2 }, g); }); };
    const poz = {}, bok = [];
    ODDECH.forEach((l, i) => { const Y = krok[i].y; if (l.length > 1) { const cz = l.map((k) => { const g = el('g', {}, g0), t = tekst(N[siec[k]].h.replace(/^Sieć /, ''), 0, Y + 17, g, { f: 11.5 }); return { k, g, t, w: Math.max(50, t.getComputedTextLength()) + 10 }; }), w = cz[0].w + cz[1].w; let x = cx - w / 2; const para = el('rect', { x: f1(x - 2), y: f1(Y - 25), width: f1(w + 4), height: 50, rx: 8, fill: 'none', stroke: INK[N[siec.VIS].g], 'stroke-opacity': 0.4 }, linie);
        rama(para, cz.map((c) => { const X = x + c.w / 2, x_ = x; x += c.w; c.t.setAttribute('x', f1(X)); mozg(c.k, X, Y - 7, c.g); poz[c.k] = [X, Y]; return cel(c.g, [x_, Y - 25, c.w, 50], c.t.textContent, [siec[c.k], ...wymienia(c.k)], { sieci: [c.k] }); })); bok.push(w / 2 + 3); return; }
      const k = l[0], g = el('g', {}, g0), t = tekst(N[siec[k]].h.replace(/^Sieć /, ''), 0, Y, g, { f: 12, k: 'start' }), tw = t.getComputedTextLength(), w = 46 + 6 + tw, x = cx - w / 2; t.setAttribute('x', f1(x + 52)); mozg(k, x + 22, Y, g); cel(g, [x - 4, Y - krok[i].h / 2, w + 8, krok[i].h], t.textContent, [siec[k], ...wymienia(k)], { sieci: [k] }); poz[k] = [cx, Y]; bok.push(w / 2 + 5); });

    // po lewej błąd predykcyjny idzie w górę, coraz cieńszy, po prawej predykcje schodzą w dół, sieć po sieci
    let nurt = ''; const luk = (P, gr) => { const d = `M${P[0].map(f1)}C${P.slice(1).map((p) => p.map(f1).join(',')).join(' ')}`; el('path', { d, fill: 'none', stroke: ZLOTO, 'stroke-opacity': 0.55, 'stroke-width': gr, 'stroke-linecap': 'round', class: 'gt-luk' }, linie); nurt += d; const t = 0.62, q = (j) => { const u = 1 - t; return u * u * u * P[0][j] + 3 * u * u * t * P[1][j] + 3 * u * t * t * P[2][j] + t * t * t * P[3][j]; }, dq = (j) => { const u = 1 - t; return 3 * u * u * (P[1][j] - P[0][j]) + 6 * u * t * (P[2][j] - P[1][j]) + 3 * t * t * (P[3][j] - P[2][j]); }, kat = (Math.atan2(dq(1), dq(0)) * 180) / Math.PI; el('path', { d: 'M-4 -3.4L1.6 0L-4 3.4', fill: 'none', stroke: ZLOTO, 'stroke-width': 1.4, 'stroke-linecap': 'round', transform: `translate(${f1(q(0))},${f1(q(1))}) rotate(${f1(kat)})`, class: 'gt-luk' }, linie); };
    const gr = [4, 3.4, 2.8, 2.2, 1.7, 1.3];
    krok.forEach((q, i) => { [-1, 1].forEach((s) => { const x1 = cx + s * bok[i], yy = q.y; let P; if (!i) { const xb = cx + s * (cx - 33); P = [[xb, bT], [xb, fB + 6], [xb + s * 2, q.y + 27], [x1, q.y + 15]]; } else { const w = krok[i - 1], x0 = cx + s * bok[i - 1], da = i === 1 || i === 3 ? 14 : 5, xm = cx + s * (Math.max(bok[i], bok[i - 1]) + (W < 370 ? 8 : 13)); P = [[x0, w.y - (ODDECH[i - 1].length > 1 ? 10 : 4)], [xm, w.y - da], [xm, yy + da], [x1, yy + (ODDECH[i].length > 1 ? 10 : 4)]]; } if (s > 0) P.reverse(); luk(P, s < 0 ? gr[i] : 1.5); }); });
    el('path', { d: nurt, class: 'gw-nurt gw-cienki' }, linie);

    // punkty łuków i ramek par, których nazwa grupy ani równanie nie mogą dotknąć
    const luki = [...linie.querySelectorAll('.gt-luk')].flatMap((e) => { const L = e.getTotalLength(); return Array.from({ length: 25 }, (_, i) => e.getPointAtLength((L * i) / 24)); });
    const zajete = (e) => { const q = e.getBBox(); return luki.some((p) => p.x > q.x - 3 && p.x < q.x + q.width + 3 && p.y > q.y - 1 && p.y < q.y + q.height + 1) || krok.some((k, i) => ODDECH[i].length > 1 && Math.abs(k.y - (q.y + q.height / 2)) < 30 && q.x < cx - bok[i] + 4 && q.x + q.width > cx - bok[i] - 3); };

    // grupy przy swoich sieciach: krążek komórek przy brzegu, nazwa obok
    G.grupy.filter((x) => x.k).forEach((x) => { const s = x.st, obok = G.grupy.filter((q) => q.k === x.k && q.st === s), Y = krok[ODDECH.findIndex((l) => l.includes(x.k))].y + (obok.indexOf(x) - (obok.length - 1) / 2) * 33, X = s < 0 ? 25 : W - 25, g = el('g', {}, g0), c = INK[x.g], R = 2.75 * Math.sqrt(x.m.length) + 3.4; el('circle', { cx: X, cy: f1(Y), r: f1(R), fill: c, 'fill-opacity': 0.13 }, g); x.m.forEach((i, j) => { const r = x.m.length > 1 ? 2.75 * Math.sqrt(j + 0.45) : 0, a = j * 2.399963; komorka(i, X + Math.cos(a) * r, Y + Math.sin(a) * r, g, 1.7); });
      const sl = x.f.split(' '), dwa = sl.length > 1 ? (sl.length === 2 ? sl : [sl[0], sl.slice(1).join(' ')]) : sl; const nap = dwa.map((t, j) => tekst(t, X - s * (W < 370 ? 14 : 16), Y + (j - (dwa.length - 1) / 2) * 13, g, { k: s < 0 ? 'start' : 'end', f: 11.5 }));
      // na wąskim telefonie nazwa, której dotyka łuk albo ramka sieci, maleje, nie poniżej 10 (audyt 2026-12-26: przy 360 px łuk przechodził przez „Rozumowanie i planowanie”)
      for (let r = 11.5; r >= 10 && nap.some(zajete); r -= 0.25) nap.forEach((e) => e.setAttribute('font-size', f1(r))); cel(g, [s < 0 ? 8 : W - 100, Y - (obok.length > 1 ? 16 : 22), 92, obok.length > 1 ? 32 : 44], x.f, x.m, { sieci: [x.k] }); });

    // rama z równaniem na dolnym brzegu
    const czesc = [['Bioinformacja', 'Bioinformacja'], ['−'], ['Predykcje', 'Predykcja'], ['='], ['Błąd predykcyjny', 'Zaskoczenie']], gR = el('g', {}, g0), pismo = (m) => czesc.map(([t, h]) => { const g = el('g', {}, gR), e = tekst(t, 0, fB, g, { z: 1, f: f1((h ? 12 : 13) * m), k: 'start' }); return { g, e, h, t, w: e.getComputedTextLength() }; }), od = 6;
    // równanie mieści się między łukami, które wchodzą przez dolny brzeg ramy
    const przy = luki.filter((p) => Math.abs(p.y - fB) < 9).map((p) => Math.abs(p.x - cx)), miejsce = 2 * (Math.min(...przy, cx - 14) - 5) - od * 4;
    let el_ = pismo(1); const calosc = el_.reduce((a, c) => a + c.w, 0); if (calosc > miejsce) { gR.textContent = ''; el_ = pismo(Math.max(0.84, miejsce / calosc)); }
    const sR = el_.reduce((a, c) => a + c.w, 0) + od * 4; let xr = cx - sR / 2; el_.forEach((c) => { c.e.setAttribute('x', f1(xr)); if (!c.h) c.g.setAttribute('class', 'gt-znak'); else cel(c.g, [xr - 2, fB - 13, c.w + 4, 24], c.t, [nr(c.h)]); xr += c.w + od; });
    { const g = el('g', {}, g0), a = tekst('jego wielkość to', 0, fB + 15, g, { z: 1, f: 11, k: 'start' }), z = tekst('Zaskoczenie', 0, fB + 15, g, { z: 1, f: 12, k: 'start' }); a.setAttribute('font-style', 'italic'); a.setAttribute('fill-opacity', 0.8); const wa = a.getComputedTextLength(), wz = z.getComputedTextLength(), x = cx - (wa + 5 + wz) / 2; a.setAttribute('x', f1(x)); z.setAttribute('x', f1(x + wa + 5)); cel(g, [x + wa, fB + 6, wz + 10, 20], 'Zaskoczenie', [nr('Zaskoczenie')]); }
    let ramaO; { const a = cx - sR / 2 - 8, z = cx + sR / 2 + 8, k = 10; ramaO = el('path', { d: `M${f1(z)} ${fB}H${f1(W - 12 - k)}a${k} ${k} 0 0 0 ${k} ${-k}V${fT + k}a${k} ${k} 0 0 0 ${-k} ${-k}H${12 + k}a${k} ${k} 0 0 0 ${-k} ${k}V${f1(fB - k)}a${k} ${k} 0 0 0 ${k} ${k}H${f1(a)}`, fill: 'rgba(14,13,11,.4)', stroke: ZLOTO, 'stroke-opacity': 0.7, 'stroke-width': 1.2 }, tlo); }
    { const g = el('g', {}, g0), t = tag('Odległość od receptorów', cx, fT, g, { z: 1, f: 12.5, h: 21 }); rama(ramaO, [cel(g, [cx - t.w / 2 - 6, fT - 13, t.w + 12, 25], 'Odległość od receptorów', [nr('Odległość od receptorów')])]); }

    // bioinformacja: energia kończy się na receptorach jej ramy
    { let d = ''; const ile = Math.round((W - 40) / 17); for (let i = 0; i <= ile; i++) { const x = 20 + ((W - 40) * i) / ile; for (let s = -22; s <= 24; s += 2) d += (s > -22 ? 'L' : 'M') + f1(x + 2 * Math.sin((s / 22) * 2 * Math.PI)) + ' ' + f1(H - s); el('circle', { cx: f1(x), cy: f1(bB), r: 1.7, fill: '#e2c896', 'fill-opacity': 0.7 }, linie); } el('path', { d, class: 'gw-fala gw-wgore', stroke: INK[3], fill: 'none' }, tlo); const w = nr('Widmo elektromagnetyczne'); if (w >= 0) { const g = el('g', {}, g0); komorka(w, W * 0.18, H - 11, g, 2.6); cel(g, [W * 0.18 - 30, H - 24, 60, 24], N[w].h, [w]); } }
    const ramaB = el('rect', { x: 8, y: f1(bT), width: f1(W - 16), height: f1(bB - bT), rx: 9, fill: '#0e0d0b', stroke: ZLOTO, 'stroke-opacity': 0.7, 'stroke-width': 1.2 }, linie);
    { const g = el('g', {}, g0), t = tag('Bioinformacja', cx, bT, g, { z: 1, f: 12.5, h: 21 }); rama(ramaB, [cel(g, [cx - t.w / 2 - 6, bT - 12, t.w + 12, 24], 'Bioinformacja', [nr('Bioinformacja')])]); }
    ['Eksterocepcja', 'Propriocepcja', 'Interocepcja'].forEach((h, j) => { const i = nr(h), g = el('g', {}, g0), t = tekst(h, 0, bT + 26, g, { f: 12, k: 'start' }), w = t.getComputedTextLength(), X = 8 + ((W - 16) * (j + 0.5)) / 3, x = X - (w + 12) / 2; t.setAttribute('x', f1(x + 12)); komorka(i, x + 4, bT + 26, g, 4); cel(g, [X - (W - 16) / 6, bT + 12, (W - 16) / 3, 28], h, [i, ...[...sasiad[i]].filter((q) => N[q].r === 'karta')]); });
  }

  const zapal = (s, sieci) => { root.classList.add('gt-przy'); kom.forEach((c) => c.classList.toggle('on', s.has(c.i))); cele.forEach((c) => c.g.classList.toggle('on', c === otwarty || (c.sieci.length === 1 && c.karty[0] === siec[c.sieci[0]] && sieci.includes(c.sieci[0])) || c.karty.some((i) => s.has(i) && N[i].r === 'karta' && c.g.querySelector('.gt-kom') && [...c.g.querySelectorAll('.gt-kom')].some((k) => k.i === i)))); ramy.forEach(([e, c]) => e.classList.toggle('on', c.some((q) => q.g.classList.contains('on')))); };
  const zgasMape = () => { root.classList.remove('gt-przy'); };
  function zamknij() { otwarty = null; ark.hidden = true; zgasMape(); }
  const zamknijSzukanie = () => { root.dispatchEvent(new CustomEvent('graf-pusty')); const e = document.activeElement; if (e && e.closest('.sz')) e.blur(); };
  function otworz(c) { zamknijSzukanie(); otwarty = c; zapal(new Set(c.karty), c.sieci); ark.querySelector('.gw-ark-t').textContent = c.tytul; const ul = ark.querySelector('ul'); ul.innerHTML = ''; c.karty.forEach((i) => { const n = N[i], li = document.createElement('li'), a = document.createElement('a'), s = document.createElement('span'); a.href = n.u; a.textContent = n.h; s.textContent = (n.d || '').replace(/ ([aiouwz]) /gi, ' $1\u00a0'); a.appendChild(s); li.appendChild(a); ul.appendChild(li); }); const q = root.getBoundingClientRect(), dol_ = Math.min(innerHeight, ...['.dolne', '.zgoda'].map((k) => document.querySelector(k)).filter((e) => e && e.offsetHeight).map((e) => e.getBoundingClientRect().top).filter((t) => t > innerHeight * 0.5)), spod = Math.min(q.height, dol_ - q.top), gora = Math.max(0, -q.top), nad = c.od * skala - gora, pod = spod - c.do * skala, dol = nad > pod; /* lista staje tam, gdzie jest więcej miejsca, i nie zakrywa tego, czego dotknięto */ ark.style.top = dol ? f1(gora + 6) + 'px' : ''; ark.style.bottom = dol ? '' : f1(q.height - spod) + 'px'; ark.style.maxHeight = f1(Math.max(170, Math.min((spod - gora) * 0.56, Math.max(nad - 12, pod - 6)))) + 'px'; ark.hidden = false; ul.scrollTop = 0; }
  ark.querySelector('.td-x').addEventListener('click', () => { const g = otwarty && otwarty.g; zamknij(); if (g) g.focus({ preventScroll: true }); }); svg.addEventListener('click', () => { zamknijSzukanie(); zamknij(); }); document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && otwarty) { const g = otwarty.g; zamknij(); g.focus({ preventScroll: true }); } });
  let naEkranie = false; const nurt = () => svg.classList.toggle('gw-zywe', naEkranie && !cicho());
  new IntersectionObserver((es) => { naEkranie = es[0].isIntersecting; nurt(); }).observe(root); document.addEventListener('kogni-ruch', nurt);
  rysuj(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(rysuj);
  let t = 0; new ResizeObserver(() => { const b = svg.getBoundingClientRect(); if (Math.abs(b.width - pW) < 1 && Math.abs(b.height - pH) < 1) return; clearTimeout(t); t = setTimeout(rysuj, 60); }).observe(svg);
  return { miejsce() { zamknij(); }, swiec(adresy, akt) { const s = new Set(adresy.concat(akt || []).map((u) => poAdresie.get(u)).filter((i) => i !== undefined)); if (s.size) zapal(s, []); else zgasMape(); }, zgas() { zamknij(); } };
}
