// Graf wiki w przeglądarce: przybliżanie i oddalanie (jego słowo, 2026-12-01: *it needs to be clearer... perhaps zoom in- zoom out?*).
// Z daleka rodziny i połączenia między nimi, z bliska karty z nazwami i ich własne połączenia. Układ przychodzi gotowy z budowania (graf.js).

const NS = 'http://www.w3.org/2000/svg';
const el = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
// zapisany wybór przełącznika Animacje wygrywa, a bez niego ustawienie systemu, jak w ziarno.js
const cicho = () => { let z = null; try { z = localStorage.getItem('kogni-animacje'); } catch (e) {} return z ? z === 'off' : matchMedia('(prefers-reduced-motion: reduce)').matches; };

export function graf(root) {
  if (!root) return;
  const G = JSON.parse(root.querySelector('#gw-dane').textContent);
  const BASE = G.base, INK = G.ink;   // kolory dyscyplin przychodzą z danymi, żeby skrypt nie ciągnął kart do przeglądarki
  const svg = root.querySelector('svg'), tip = root.querySelector('.gw-tip'), nazwa = root.querySelector('.gw-nazwa');
  const world = el('g', {}, svg), hullG = el('g', {}, world), famG = el('g', {}, world), linkG = el('g', {}, world), nodeG = el('g', {}, world);
  const labG = el('g', { class: 'gw-lab' }, svg), leadG = el('g', { class: 'gw-lead' }, labG);   // nitki od nazw rodzin pod etykietami

  const hulls = G.fams.map((x) => el('path', { d: x.hull, class: 'gw-hull', fill: BASE[x.g], stroke: BASE[x.g] }, hullG));
  const famPaths = G.famLinks.map(([c, d, a, b]) => { const p = el('path', { d, class: 'gw-fl', 'stroke-width': 0.5 + Math.sqrt(c) * 0.8 }, famG); p._c = c; p._p = a; p._q = b; return p; });
  const nb = G.nodes.map(() => []);
  const lp = G.links.map(([a, b, d]) => { const p = el('path', { d, class: 'gw-l' }, linkG); p._a = a; p._b = b; nb[a].push(b); nb[b].push(a);
    p._hub = G.nodes[a].c || G.nodes[b].c; return p; });
  // karta jest neuronem: to samo ciało dla każdej i wypustka ku każdej karcie, z którą łączy ją link, więc liczbę połączeń widać w wypustkach, a nie w rozmiarze (design)
  const SOMA = [3.4, 9], WYP = [7.5, 18], f2 = (v) => v.toFixed(2);
  const circ = G.nodes.map((n, i) => { const c = n.c ? 1 : 0, s = SOMA[c], L = WYP[c], w = c ? 0.9 : 1.25, b = s * 0.8, mid = s + L * 0.45, t = s + L;
    const g = el('g', { class: c ? 'gw-n gw-nc' : 'gw-n' }, nodeG), fill = INK[c ? 4 : n.g];
    let d = '';
    for (const j of new Set(nb[i])) { const m = G.nodes[j], a = Math.atan2(m.y - n.y, m.x - n.x), co = Math.cos(a), si = Math.sin(a);
      d += `M${f2(co * b - si * w)},${f2(si * b + co * w)}Q${f2(co * mid - si * w * 0.35)},${f2(si * mid + co * w * 0.35)} ${f2(co * t)},${f2(si * t)}`
        + `Q${f2(co * mid + si * w * 0.35)},${f2(si * mid - co * w * 0.35)} ${f2(co * b + si * w)},${f2(si * b - co * w)}Z`; }
    el('circle', { r: s + L * 0.6, class: 'gw-hit' }, g);
    if (d) el('path', { d, fill, class: 'gw-wyp' }, g);
    el('circle', { r: s, fill }, g);
    n.r = t * 0.85;   // etykieta karty staje za końcami jej wypustek
    return g; });

  // etykiety mają stały rozmiar na ekranie: rdzeń zawsze, rodziny z daleka, karty z bliska
  // nazwa karty jest linkiem do jej karty (jego słowo, 2026-12-01: *the click on the name should also move to a given wiki card*); nazwa rodziny przybliża
  const tag = (text, cls, href) => { const g = el(href ? 'a' : 'g', href ? { class: 'gw-tag ' + cls, href } : { class: 'gw-tag ' + cls }, labG), r = el('rect', { rx: 5 }, g), t = el('text', { 'text-anchor': 'middle', dy: '.35em' }, g);
    t.textContent = text; const b = t.getBBox(); r.setAttribute('x', b.x - 7); r.setAttribute('y', b.y - 4); r.setAttribute('width', b.width + 14); r.setAttribute('height', b.height + 8);
    return { g, w: b.width + 14, h: b.height + 8 }; };
  const famT = G.fams.map((x, i) => (x.n >= 2 ? Object.assign(tag(x.f, 'gw-fam'), { i }) : null)).filter(Boolean);
  famT.forEach((t) => { t.g.setAttribute('data-f', G.fams[t.i].f); t.line = el('line', {}, leadG); });
  // rodzina nazwana tak jak jedna z jej kart: z bliska nazywa ją karta, więc nagłówek rodziny nie powtarza tego słowa (design: words never repeat)
  const SAM = G.fams.map((x) => G.nodes.some((n) => n.f[0] === x.f && n.h === x.f));
  // dyscypliny i dziedziny kognitywistyki, karty bez rodziny, stoją na wewnętrznym pierścieniu i są nazwane zawsze, jak rdzeń
  const dys = (n) => !n.c && !n.f.length;
  const cardT = G.nodes.map((n, i) => (n.c || dys(n) ? null : Object.assign(tag(n.h, 'gw-card', n.u), { i }))).filter(Boolean);
  const coreT = G.nodes.map((n, i) => (n.c ? Object.assign(tag(n.h, 'gw-core', n.u), { i }) : null)).filter(Boolean).sort((a, b) => G.nodes[b.i].deg - G.nodes[a.i].deg)
    .concat(G.nodes.map((n, i) => (dys(n) ? Object.assign(tag(n.h, 'gw-dys', n.u), { i }) : null)).filter(Boolean));
  coreT.forEach((t) => { t.line = el('line', { class: 'gw-lh' }, leadG); });
  const order = cardT.slice().sort((a, b) => G.nodes[b.i].deg - G.nodes[a.i].deg);

  // widok: dopasowanie układu do okna, na nim przybliżenie
  // na wysokim ekranie układ staje pionowo, żeby graf wypełnił telefon (design: portrait first)
  // na szerokim ekranie pierścień zostawia z boków miejsce na nazwy rodzin, które stoją na zewnątrz jak tarcza
  let VW = 0, VH = 0, s0 = 1, t0x = 0, t0y = 0, rot = false, outward = false, Z = { k: 1, x: 0, y: 0 };
  const fit = () => { const b = svg.getBoundingClientRect(); VW = b.width; VH = b.height; rot = VH > VW * 1.1; outward = !rot && VW >= 900;
    const LW = rot ? G.H : G.W, LH = rot ? G.W : G.H, px = outward ? Math.min(230, VW * 0.16) : 0, py = outward ? 30 : 0;
    s0 = Math.min((VW - 2 * px) / LW, (VH - 2 * py) / LH) * 0.98; t0x = (VW - LW * s0) / 2; t0y = (VH - LH * s0) / 2; };
  const bx = (x, y) => (rot ? (G.H - y) * s0 + t0x : x * s0 + t0x), by = (x, y) => (rot ? x * s0 + t0y : y * s0 + t0y);
  const sx = (x, y) => bx(x, y) * Z.k + Z.x, sy = (x, y) => by(x, y) * Z.k + Z.y;
  // etykieta zostaje w kadrze, wskazując swoją tkankę od brzegu
  const cx_ = (t, x) => Math.max(t.w / 2 + 4, Math.min(VW - t.w / 2 - 4, x));
  const over = (a, b) => Math.abs(a.sx - b.sx) * 2 < a.w + b.w + 6 && Math.abs(a.sy - b.sy) * 2 < a.h + b.h + 4;
  const put = (t, x, y, on) => { t.sx = x; t.sy = y; t.g.setAttribute('transform', `translate(${x},${y})`); t.g.style.display = on ? '' : 'none'; };
  function draw() {
    const k = Z.k, S = s0 * k, rk = 1 / Math.sqrt(k);
    world.setAttribute('transform', rot ? `matrix(0,${S},${-S},0,${S * G.H + t0x * k + Z.x},${t0y * k + Z.y})` : `matrix(${S},0,0,${S},${t0x * k + Z.x},${t0y * k + Z.y})`);
    circ.forEach((c, i) => c.setAttribute('transform', `translate(${G.nodes[i].x},${G.nodes[i].y}) scale(${rk})`));
    const lo = Math.max(0, Math.min(0.3, (k - 1.5) * 0.3)), fo = Math.max(0, Math.min(1, (2.1 - k) * 1.2));
    // z bliska wyraźne są połączenia między kartami w kadrze; te, które z niego wychodzą, przygasają, a najechanie pokazuje je w całości
    const inV = (n) => { const X = sx(n.x, n.y), Y = sy(n.x, n.y); return X > 0 && X < VW && Y > 0 && Y < VH; };
    lp.forEach((p) => { p.style.strokeOpacity = p._hub ? 0 : (inV(G.nodes[p._a]) && inV(G.nodes[p._b]) ? lo : lo * 0.22); });
    famPaths.forEach((p) => { p.style.strokeOpacity = fo * Math.min(0.55, 0.07 + 0.08 * p._c); });
    hulls.forEach((h) => { h.style.fillOpacity = Math.max(0.025, 0.09 - (k - 1) * 0.03); h.style.strokeOpacity = Math.max(0.06, 0.28 - (k - 1) * 0.09); });
    const placed = [{ sx: VW - 38, sy: VH - 62, w: 60, h: 100 }];   // miejsce przycisków + i −
    if (VW >= 900) placed.push({ sx: Math.max(24, (VW - 1168) / 2 + 24) + 170, sy: 24, w: 344, h: 46 });   // i pola szukania
    // komórki rdzenia i dyscyplin są przeszkodą dla każdej nazwy, więc żadna etykieta ich nie zakrywa
    coreT.forEach((t) => { const n = G.nodes[t.i], rr = n.r * s0 * Math.sqrt(k); placed.push({ sx: sx(n.x, n.y), sy: sy(n.x, n.y), w: rr * 1.6, h: rr * 1.6, kom: 1 }); });
    // rdzeń od najczęściej linkowanej karty, potem dyscypliny; etykieta, która zachodzi na postawioną, ustępuje
    const cX = sx(G.cx, G.cy), cY = sy(G.cx, G.cy);
    // nazwa pojęcia rdzenia i dyscypliny stoi na zewnątrz od środka, żeby nie zakrywała sąsiednich komórek
    coreT.forEach((t) => { const n = G.nodes[t.i], X = sx(n.x, n.y), Y = sy(n.x, n.y), rr = n.r * s0 * Math.sqrt(k);
      if (X < 0 || X > VW || Y < 0 || Y > VH) { t.g.style.display = 'none'; t.line.style.display = 'none'; return; }   // komórka poza kadrem: jej nazwa też
      let ux = X - cX, uy = Y - cY; const l = Math.hypot(ux, uy); if (l < 2) { ux = 0; uy = 1; } else { ux /= l; uy /= l; }
      // nazwa rdzenia i dyscypliny stoi zawsze: najpierw tuż przy komórce, potem dalej, z nitką do niej; gdy nic nie jest wolne, tam, gdzie
      // najmniej zachodzi na inne nazwy, nigdy na komórkę rdzenia ani dyscypliny (audyt i przegląd 2026-12-01: na telefonie nazwy znikały,
      // a potem Sztuczna inteligencja przykrywała Zaskoczenie)
      const ax = rr + 8 + t.w / 2, ay = rr + 13, oc = Math.abs(ux) > 0.5 ? [Math.sign(ux), 0] : [0, Math.sign(uy || 1)];
      const kand = [];
      for (const m of rot ? [1, 1.8, 2.7, 3.6, 4.5, 5.6, 6.8] : [1, 1.8, 2.7, 3.6, 4.5]) { const q = Math.max(1, m * 0.6); if (rot && m > 1) kand.push([ax * 0.5, ay * m], [-ax * 0.5, ay * m], [ax * 0.5, -ay * m], [-ax * 0.5, -ay * m]); kand.push([oc[0] * ax * m, oc[1] * ay * m], [0, ay * m], [0, -ay * m], [ax * m, 0], [-ax * m, 0], [ax * q, ay * m], [-ax * q, ay * m], [ax * q, -ay * m], [-ax * q, -ay * m]); }
      const wKadrze = () => t.sy - t.h / 2 > 2 && t.sy + t.h / 2 < VH - 2;
      const ov = (a) => Math.max(0, Math.min(a.sx + a.w / 2, t.sx + t.w / 2) - Math.max(a.sx - a.w / 2, t.sx - t.w / 2) + 3)
        * Math.max(0, Math.min(a.sy + a.h / 2, t.sy + t.h / 2) - Math.max(a.sy - a.h / 2, t.sy - t.h / 2) + 2);
      let ok = null, best = Infinity;
      kand.forEach(([dx, dy], j) => { t.sx = cx_(t, X + dx); t.sy = Y + dy; if (!wKadrze() || placed.some((p) => p.kom && over(p, t))) return;
        const s = placed.reduce((a, p) => a + (p.kom ? 0 : ov(p)), 0) * 10 + j; if (s < best) { best = s; ok = [dx, dy]; } });
      if (!ok) ok = kand[0];
      t.sx = cx_(t, X + ok[0]); t.sy = Y + ok[1]; placed.push(t); put(t, t.sx, t.sy, true);
      const daleko = Math.abs(ok[0]) > ax * 1.2 || Math.abs(ok[1]) > ay * 1.2;
      t.line.style.display = daleko ? '' : 'none';
      if (daleko) { const ex = Math.max(t.sx - t.w / 2, Math.min(t.sx + t.w / 2, X)), ey = Math.max(t.sy - t.h / 2, Math.min(t.sy + t.h / 2, Y)), l = Math.hypot(ex - X, ey - Y) || 1;
        t.line.setAttribute('x1', X + (ex - X) / l * rr); t.line.setAttribute('y1', Y + (ey - Y) / l * rr); t.line.setAttribute('x2', ex); t.line.setAttribute('y2', ey); } });
    // z daleka nazwa rodziny na środku jej tkanki, z bliska nad nią jak nagłówek
    const far = k < 2.1;
    if (far && outward) {
      // z daleka nazwy rodzin stoją jak tarcza: obok swojej tkanki, od strony brzegu kadru, z cienką nitką do niej
      const o = outward ? 1 : -1;
      famT.forEach((t) => { const x = G.fams[t.i], b = x.b, X = sx(x.px, x.py), Y = sy(x.px, x.py);
        const rad = Math.max(...[[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].map(([u, v]) => Math.hypot(sx(u, v) - X, sy(u, v) - Y))) * 0.7 + 5;
        let ux = X - cX, uy = Y - cY; const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l;
        t.ex = X + ux * o * rad; t.ey = Y + uy * o * rad; t.side = Math.abs(ux) > 0.3 ? Math.sign(ux * o) : 0; t.vs = Math.sign(uy * o) || 1;
        t.sx = t.side ? t.ex + t.side * (12 + t.w / 2) : t.ex; t.sy = t.side ? t.ey : t.ey + t.vs * (10 + t.h / 2); });
      // nazwy z boków rozsuwają się w pionie, z góry i z dołu w poziomie
      for (let it = 0; it < 90; it++) { let mv = false;
        for (let i = 0; i < famT.length; i++) for (let j = i + 1; j < famT.length; j++) { const a = famT[i], c = famT[j];
          const ox = (a.w + c.w) / 2 + 4 - Math.abs(a.sx - c.sx), oy = (a.h + c.h) / 2 + 3 - Math.abs(a.sy - c.sy);
          if (ox <= 0 || oy <= 0) continue; mv = true;
          if (a.side && c.side || (a.side || c.side) && oy < ox) { const d = (a.sy < c.sy ? -1 : 1) * oy / 2; a.sy += d; c.sy -= d; }
          else { const d = (a.sx < c.sx ? -1 : 1) * ox / 2; a.sx += d; c.sx -= d; } }
        famT.forEach((t) => { t.sx = cx_(t, t.sx); t.sy = Math.max(t.h / 2 + 4, Math.min(VH - t.h / 2 - 4, t.sy)); });
        if (!mv) break; }
      famT.slice().sort((a, c) => G.fams[c.i].n - G.fams[a.i].n).forEach((t) => {
        const ok = !placed.some((p) => over(p, t)) && !(wciecie && t.sx - t.w / 2 < wciecie);   // nazwa nie wchodzi pod listę szukania
        if (ok) placed.push(t); put(t, t.sx, t.sy, ok);
        const nx = t.side ? t.sx - t.side * t.w / 2 : t.sx, ny = t.side ? t.sy : t.sy - t.vs * t.h / 2;
        t.line.setAttribute('x1', t.ex); t.line.setAttribute('y1', t.ey); t.line.setAttribute('x2', nx); t.line.setAttribute('y2', ny); t.line.style.display = ok ? '' : 'none'; });
    } else {
      // na wąskim ekranie z daleka nazwa rodziny na jej tkance, z bliska nad nią jak nagłówek; nazwa, której brak miejsca, czeka na przybliżenie
      famT.slice().sort((a, c) => G.fams[c.i].n - G.fams[a.i].n).forEach((t) => { const x = G.fams[t.i], b = x.b, X = sx(x.px, x.py),
          Y = far ? sy(x.px, x.py) : Math.min(sy(b[0], b[1]), sy(b[2], b[1]), sy(b[0], b[3]), sy(b[2], b[3])) - 30 * Math.min(1, k / 3);
        t.sx = cx_(t, X); t.sy = Y; const ok = !(!far && SAM[t.i]) && X > -60 && X < VW + 60 && Y - t.h / 2 > 2 && Y + t.h / 2 < VH - 2 && !placed.some((p) => over(p, t));
        if (ok) placed.push(t); put(t, t.sx, Y, ok); t.line.style.display = 'none'; });
    }
    // etykieta karty próbuje czterech stron, zanim ustąpi większemu przybliżeniu
    const need = k < 1.5 ? Infinity : k < 2.2 ? 14 : k < 3 ? 6 : 0;
    order.forEach((t) => { const n = G.nodes[t.i], X = sx(n.x, n.y), Y = sy(n.x, n.y), rr = n.r * s0 * Math.sqrt(k);
      if (n.deg < need || X < 0 || X > VW || Y < 0 || Y > VH) { t.g.style.display = 'none'; return; }
      for (const [dx, dy] of [[0, rr + 11], [0, -(rr + 11)], [rr + 6 + t.w / 2, 0], [-(rr + 6 + t.w / 2), 0]]) {
        t.sx = cx_(t, X + dx); t.sy = Y + dy; if (t.sy - t.h / 2 > 2 && t.sy + t.h / 2 < VH - 2 && !placed.some((p) => over(p, t))) { placed.push(t); put(t, t.sx, t.sy, true); return; } }
      t.g.style.display = 'none'; });
    if (szuk) nazwijZnalezione();
    root.classList.toggle('gw-blisko', k > 1.01);
    if (lit >= 0 && !tip.hidden) place();   // przy przybliżeniu dymek idzie za swoją komórką
  }

  // szukanie w wiki (jego słowo, 2026-12-23: *we need a search bar for wiki*): znalezione karty świecą ze swoimi nazwami i z połączeniami między
  // sobą, wskazana na liście ze wszystkimi swoimi połączeniami, reszta przygasa razem z nazwami rodzin; na szerokim ekranie graf
  // odsuwa się od listy, a po zamknięciu wraca na miejsce
  let szuk = null, wciecie = 0, odsuniety = false;
  const poAdresie = new Map(G.nodes.map((n, i) => [n.u, i]));
  const zapalZnalezione = () => { const s = new Set(szuk.lista), a = szuk.akt; if (a >= 0) nb[a].forEach((j) => s.add(j));
    root.classList.toggle('gw-dim', szuk.lista.length > 0 || a >= 0);
    circ.forEach((c, j) => c.classList.toggle('on', s.has(j))); lp.forEach((p) => p.classList.toggle('on', a >= 0 ? p._a === a || p._b === a : szuk.zbior.has(p._a) && szuk.zbior.has(p._b))); };
  function nazwijZnalezione() { const placed = [{ sx: VW - 38, sy: VH - 62, w: 60, h: 100 }], pusto = !szuk.lista.length && szuk.akt < 0; if (pusto) return;
    famT.forEach((t) => { t.g.style.display = 'none'; t.line.style.display = 'none'; });
    cardT.concat(coreT).forEach((t) => { t.g.style.display = 'none'; if (t.line) t.line.style.display = 'none'; t.g.classList.toggle('gw-wsk', t.i === szuk.akt); });
    const kol = (szuk.akt >= 0 ? [szuk.akt] : []).concat(szuk.lista.filter((i) => i !== szuk.akt));
    kol.forEach((i) => { const n = G.nodes[i], rr = n.r * s0 * Math.sqrt(Z.k); placed.push({ sx: sx(n.x, n.y), sy: sy(n.x, n.y), w: rr * 1.4, h: rr * 1.4 }); });
    kol.forEach((i) => { const t = cardT.concat(coreT).find((x) => x.i === i); if (!t) return; const n = G.nodes[i], X = sx(n.x, n.y), Y = sy(n.x, n.y), rr = n.r * s0 * Math.sqrt(Z.k);
      if (X < wciecie || X > VW || Y < 0 || Y > VH) return;
      for (const m of [1, 1.9, 2.8]) for (const [dx, dy] of [[0, rr + 13], [0, -(rr + 13)], [rr + 8 + t.w / 2, 0], [-(rr + 8 + t.w / 2), 0]]) {
        t.sx = Math.max(wciecie + t.w / 2 + 4, Math.min(VW - t.w / 2 - 4, X + dx * (dy ? 1 : m))); t.sy = Y + dy * m;
        if (t.sy - t.h / 2 > 2 && t.sy + t.h / 2 < VH - 2 && !placed.some((p) => over(p, t))) { placed.push(t); put(t, t.sx, t.sy, true); return; } } }); }
  const obokListy = (now) => { if (!wciecie) return; const RW = (rot ? G.H : G.W) * s0, wolne = VW - wciecie - 50, k = Math.min(1, wolne / RW), to = { k, x: wciecie + wolne / 2 + 10 - k * VW / 2, y: (VH - k * VH) / 2 };
    odsuniety = true; if (now) { Z = to; draw(); } else go(to); };
  let pudloListy = null;
  const zmierz = () => { const r = root.getBoundingClientRect(), l = pudloListy.getBoundingClientRect(); wciecie = VW >= 900 ? l.right - r.left + 16 : 0; };
  const szukanie = {
    miejsce(pudlo) { szuk = szuk || { lista: [], zbior: new Set(), akt: -1 }; pudloListy = pudlo; zmierz(); if (wciecie) obokListy(false); else draw(); },
    swiec(adresy, akt) { const l = adresy.map((u) => poAdresie.get(u)).filter((i) => i !== undefined), a = poAdresie.has(akt) ? poAdresie.get(akt) : -1; szuk = { lista: l, zbior: new Set(l), akt: a }; if (lit < 0) zapalZnalezione(); draw(); },
    zgas() { szuk = null; wciecie = 0; cardT.concat(coreT).forEach((t) => t.g.classList.remove('gw-wsk')); hide(); if (odsuniety) { odsuniety = false; home(); } else draw(); },
  };

  // przejście do widoku: krótki ruch, a przy wyłączonych animacjach od razu
  let anim = 0;
  function go(to) { cancelAnimationFrame(anim); const from = { ...Z };
    if (cicho()) { Z = to; draw(); return; }
    const t0 = performance.now(), ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const step = (now) => { const t = Math.min(1, (now - t0) / 600), e = ease(t);
      Z = { k: from.k + (to.k - from.k) * e, x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e }; draw(); if (t < 1) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step); }
  const zoomAt = (f, px, py, now) => { const k = Math.max(0.8, Math.min(8, Z.k * f)), r = k / Z.k; const to = { k, x: px - (px - Z.x) * r, y: py - (py - Z.y) * r };
    if (now) { Z = to; draw(); } else go(to); };
  const home = () => go({ k: 1, x: 0, y: 0 });
  function focus(i) { const b = G.fams[i].b, xs = [bx(b[0], b[1]), bx(b[2], b[3])], ys = [by(b[0], b[1]), by(b[2], b[3])];
    const w = Math.max(Math.abs(xs[1] - xs[0]), 60), h = Math.max(Math.abs(ys[1] - ys[0]), 60);
    const k = Math.min(6, 0.55 / Math.max(w / VW, h / VH)), cx = (xs[0] + xs[1]) / 2, cy = (ys[0] + ys[1]) / 2;
    go({ k, x: VW / 2 - cx * k, y: VH / 2 - cy * k }); }

  // kółko z Ctrl albo szczypnięcie gładzika przybliża; samo kółko przewija stronę dalej
  const pt = (e) => { const b = svg.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  // krok jak w d3-zoom, z jednostką kółka; jedno zdarzenie zmienia przybliżenie najwyżej dwukrotnie
  svg.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const [x, y] = pt(e);
    const d = -e.deltaY * (e.deltaMode === 1 ? 0.05 : e.deltaMode ? 1 : 0.002) * (e.ctrlKey ? 10 : 1);
    zoomAt(Math.max(0.5, Math.min(2, Math.pow(2, d))), x, y, true); }, { passive: false });
  const ptrs = new Map();
  let gs = 1; svg.addEventListener('gesturestart', (e) => { e.preventDefault(); gs = 1; });
  // na iPhonie szczypnięcie przychodzi też jako dwa wskaźniki; wtedy przybliża tylko obsługa wskaźników
  svg.addEventListener('gesturechange', (e) => { e.preventDefault(); if (ptrs.size >= 2) { gs = e.scale; return; } const [x, y] = pt(e); zoomAt(e.scale / gs, x, y, true); gs = e.scale; });

  // przeciąganie przesuwa widok, dwa palce przybliżają; kliknięcie bez ruchu działa jak kliknięcie
  let moved = false, pinch = 0;
  svg.addEventListener('pointerdown', (e) => { ptrs.set(e.pointerId, pt(e)); moved = false; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  svg.addEventListener('pointermove', (e) => { if (!ptrs.has(e.pointerId)) return; const p = pt(e), q = ptrs.get(e.pointerId);
    if (ptrs.size === 2) { ptrs.set(e.pointerId, p); const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoomAt(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, true); pinch = d; moved = true; return; }
    const dx = p[0] - q[0], dy = p[1] - q[1]; if (!moved && Math.hypot(dx, dy) < 4) return;
    if (e.pointerType === 'touch' && Z.k <= 1.01) return;
    moved = true; svg.setPointerCapture(e.pointerId); Z = { ...Z, x: Z.x + dx, y: Z.y + dy }; ptrs.set(e.pointerId, p); draw(); });
  const up = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = 0; };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);

  // najechanie nazywa kartę i zapala jej połączenia; kliknięcie otwiera kartę, na dotyku pierwsze stuknięcie nazywa, drugie otwiera
  let lit = -1, touchLit = -1;
  const show = (i, e) => { lit = i; root.classList.add('gw-dim'); const s = new Set(nb[i].concat(i));
    circ.forEach((c, j) => c.classList.toggle('on', s.has(j))); lp.forEach((p) => p.classList.toggle('on', p._a === i || p._b === i));
    const n = G.nodes[i]; tip.innerHTML = ''; const b = document.createElement('b'); b.textContent = n.h; tip.appendChild(b);
    if (n.d) { const s2 = document.createElement('span'); s2.textContent = n.d; tip.appendChild(s2); }
    tip.hidden = false; place(); };
  const hide = () => { lit = -1; root.classList.remove('gw-dim'); circ.forEach((c) => c.classList.remove('on')); lp.forEach((p) => p.classList.remove('on')); tip.hidden = true; nazwa.hidden = true; if (szuk) zapalZnalezione(); };
  // nazwa karty przy kursorze nad jej komórką, obok dymku w rogu (jego słowo, 2026-12-02: *keep it but add also a label with the name at the cursor's position*);
  // nad nazwą karty jej nie ma, bo nazwa stoi już pod kursorem; pod kursorem i na prawo, a przy krawędzi grafu nad nim albo na lewo
  const przyKursorze = (e, i) => { if (!e || e.clientX === undefined) { nazwa.hidden = true; return; } if (nazwa._i !== i) { nazwa.textContent = G.nodes[i].h; nazwa._i = i; } nazwa.hidden = false;
    const b = root.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, w = nazwa.offsetWidth, h = nazwa.offsetHeight, nad = e.pointerType === 'touch' || y + 18 + h > b.height - 8;
    nazwa.style.left = (x + 14 + w > b.width - 8 ? Math.max(8, x - 14 - w) : x + 14) + 'px'; nazwa.style.top = Math.max(8, nad ? y - h - 18 : y + 18) + 'px'; };
  // dymek stoi w rogu grafu, który najmniej go zakrywa, i zostaje w nim od karty do karty; przechodzi do innego rogu tylko wtedy, gdy ten
  // zakryłby wskazaną komórkę, jej zapalone połączenia albo nazwy (jego słowo, 2026-12-02: dymek ma mniej zakrywać graf)
  let rog = -1;
  const place = () => { if (lit < 0) return; const n = G.nodes[lit], X = sx(n.x, n.y), Y = sy(n.x, n.y), rr = n.r * s0 * Math.sqrt(Z.k), w = tip.offsetWidth, h = tip.offsetHeight;
    const pts = G.nodes.map((m) => [sx(m.x, m.y), sy(m.x, m.y)]), on = new Set(nb[lit]), litP = [];
    on.forEach((j) => { for (let u = 0.12; u < 1; u += 0.12) litP.push([X + (pts[j][0] - X) * u, Y + (pts[j][1] - Y) * u]); litP.push(pts[j]); });
    const tags = cardT.concat(coreT).map((t) => [t, t.i === lit || on.has(t.i) ? 40 : 8]).concat(famT.map((t) => [t, 8])).filter(([t]) => t.g.style.display !== 'none' && t.sx !== undefined);
    const rogi = [[8, VW >= 900 ? 48 : 8], [VW - w - 8, 8], [8, VH - h - 8]];   // prawy dolny róg zajmują przyciski + i −, a lewy górny pole szukania
    let best = Infinity, wyb = 0;
    rogi.forEach(([l, t], q) => { l = Math.max(8, l); t = Math.max(8, t); const r = l + w, b = t + h, inR = (p) => p[0] > l - 4 && p[0] < r + 4 && p[1] > t - 4 && p[1] < b + 4;
      let c = X > l - rr - 6 && X < r + rr + 6 && Y > t - rr - 6 && Y < b + rr + 6 ? 1000 : 0;   // komórka zostaje odsłonięta
      litP.forEach((p) => { if (inR(p)) c += 40; });
      tags.forEach(([g, wg]) => { const ox = Math.min(r, g.sx + g.w / 2) - Math.max(l, g.sx - g.w / 2), oy = Math.min(b, g.sy + g.h / 2) - Math.max(t, g.sy - g.h / 2); if (ox > 0 && oy > 0) c += wg * ox * oy / (g.w * g.h); });
      pts.forEach((p, j) => { if (j !== lit && !on.has(j) && inR(p)) c += 1; });
      if (wciecie && l < wciecie) c += 5000;   // pod listą szukania dymek by zniknął
      if (q !== rog) c += 12;   // róg, w którym dymek już stał, wygrywa przy podobnym wyniku, żeby nie skakał
      if (c < best) { best = c; wyb = q; } });
    rog = wyb; const nad = svg.getBoundingClientRect().top - root.getBoundingClientRect().top;   // wiersz pola szukania nad grafem
    tip.style.left = Math.max(8, rogi[wyb][0]) + 'px'; tip.style.top = Math.max(8, rogi[wyb][1]) + nad + 'px'; };
  const open = (i) => { (window._paq = window._paq || []).push(['trackEvent', 'Wiki', 'Graf', G.nodes[i].u]); location.href = G.nodes[i].u; };
  // nazwa karty działa jak jej komórka: najechanie nazywa ją i zapala jej połączenia, klik otwiera kartę, a przeciągnięcie widoku jej nie otwiera
  cardT.concat(coreT).forEach((t) => {
    t.g.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') show(t.i, e); });
    t.g.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(); });
    t.g.addEventListener('click', (e) => { e.stopPropagation(); if (moved) e.preventDefault(); }); });
  circ.forEach((c, i) => {
    c.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { show(i, e); przyKursorze(e, i); } });
    c.addEventListener('pointermove', (e) => { if (lit === i && e.pointerType !== 'touch') przyKursorze(e, i); });
    c.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(); });
    c.addEventListener('click', (e) => { e.stopPropagation(); if (moved) return;
      if (e.pointerType === 'touch' && touchLit !== i) { touchLit = i; show(i, e); przyKursorze(e, i); return; } open(i); });
  });
  hulls.forEach((h, i) => h.addEventListener('click', (e) => { e.stopPropagation(); if (!moved) focus(i); }));
  famT.forEach((t) => { t.g.addEventListener('click', (e) => { e.stopPropagation(); focus(t.i); });
    t.g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch') return; const f = G.fams[t.i].f; root.classList.add('gw-dim'); t.g.classList.add('on'); t.line.classList.add('on');
      hulls[t.i].classList.add('on'); circ.forEach((c, j) => c.classList.toggle('on', G.nodes[j].f[0] === f));
      famPaths.forEach((p) => p.classList.toggle('on', p._p === t.i || p._q === t.i)); });
    t.g.addEventListener('pointerleave', () => { t.g.classList.remove('on'); t.line.classList.remove('on'); hulls[t.i].classList.remove('on'); famPaths.forEach((p) => p.classList.remove('on')); hide(); }); });
  svg.addEventListener('click', () => { if (moved) return; touchLit = -1; if (szuk) { root.dispatchEvent(new CustomEvent('graf-pusty')); return; } hide(); if (Z.k > 1.01) home(); });
  root.querySelectorAll('[data-z]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.z === 'in') zoomAt(1.8, VW / 2, VH / 2); else if (Z.k / 1.8 <= 1.05) home(); else zoomAt(1 / 1.8, VW / 2, VH / 2); }));
  // Esc oddala także wtedy, gdy przybliżenie przyszło z kliknięcia, a fokus został na stronie
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && Z.k > 1.01) home(); });

  fit(); draw();
  new ResizeObserver(() => { fit(); if (szuk && pudloListy) { zmierz(); if (wciecie) { obokListy(true); return; } if (odsuniety) { odsuniety = false; Z = { k: 1, x: 0, y: 0 }; } } draw(); }).observe(svg);
  return szukanie;
}
