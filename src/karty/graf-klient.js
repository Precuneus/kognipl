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
  const svg = root.querySelector('svg'), tip = root.querySelector('.gw-tip');
  const world = el('g', {}, svg), hullG = el('g', {}, world), famG = el('g', {}, world), linkG = el('g', {}, world), nodeG = el('g', {}, world);
  const labG = el('g', { class: 'gw-lab' }, svg);

  const hulls = G.fams.map((x) => el('path', { d: x.hull, class: 'gw-hull', fill: BASE[x.g], stroke: BASE[x.g] }, hullG));
  const famPaths = G.famLinks.map(([c, d]) => { const p = el('path', { d, class: 'gw-fl', 'stroke-width': 0.5 + Math.sqrt(c) * 0.8 }, famG); p._c = c; return p; });
  const nb = G.nodes.map(() => []);
  const lp = G.links.map(([a, b, d]) => { const p = el('path', { d, class: 'gw-l' }, linkG); p._a = a; p._b = b; nb[a].push(b); nb[b].push(a);
    p._hub = G.nodes[a].c || G.nodes[b].c; return p; });
  const circ = G.nodes.map((n) => el('circle', { cx: n.x, cy: n.y, r: n.r, class: 'gw-n', fill: n.c ? INK[4] : BASE[n.g] }, nodeG));

  // etykiety mają stały rozmiar na ekranie: rdzeń zawsze, rodziny z daleka, karty z bliska
  const tag = (text, cls) => { const g = el('g', { class: 'gw-tag ' + cls }, labG), r = el('rect', { rx: 5 }, g), t = el('text', { 'text-anchor': 'middle', dy: '.35em' }, g);
    t.textContent = text; const b = t.getBBox(); r.setAttribute('x', b.x - 6); r.setAttribute('y', b.y - 3); r.setAttribute('width', b.width + 12); r.setAttribute('height', b.height + 6);
    return { g, w: b.width + 12, h: b.height + 6 }; };
  const famT = G.fams.map((x, i) => (x.n >= 2 ? Object.assign(tag(x.f, 'gw-fam'), { i }) : null)).filter(Boolean);
  famT.forEach((t) => t.g.setAttribute('data-f', G.fams[t.i].f));
  const cardT = G.nodes.map((n, i) => (n.c ? null : Object.assign(tag(n.h, 'gw-card'), { i }))).filter(Boolean);
  const coreT = G.nodes.map((n, i) => (n.c ? Object.assign(tag(n.h, 'gw-core'), { i }) : null)).filter(Boolean).sort((a, b) => G.nodes[b.i].deg - G.nodes[a.i].deg);
  const order = cardT.slice().sort((a, b) => G.nodes[b.i].deg - G.nodes[a.i].deg);

  // widok: dopasowanie układu do okna, na nim przybliżenie
  // na wysokim ekranie układ staje pionowo, żeby graf wypełnił telefon (design: portrait first)
  let VW = 0, VH = 0, s0 = 1, t0x = 0, t0y = 0, rot = false, Z = { k: 1, x: 0, y: 0 };
  const fit = () => { const b = svg.getBoundingClientRect(); VW = b.width; VH = b.height; rot = VH > VW * 1.1;
    const LW = rot ? G.H : G.W, LH = rot ? G.W : G.H; s0 = Math.min(VW / LW, VH / LH) * 0.98; t0x = (VW - LW * s0) / 2; t0y = (VH - LH * s0) / 2; };
  const bx = (x, y) => (rot ? (G.H - y) * s0 + t0x : x * s0 + t0x), by = (x, y) => (rot ? x * s0 + t0y : y * s0 + t0y);
  const sx = (x, y) => bx(x, y) * Z.k + Z.x, sy = (x, y) => by(x, y) * Z.k + Z.y;
  // etykieta zostaje w kadrze, wskazując swoją tkankę od brzegu
  const cx_ = (t, x) => Math.max(t.w / 2 + 4, Math.min(VW - t.w / 2 - 4, x));
  const over = (a, b) => Math.abs(a.sx - b.sx) * 2 < a.w + b.w + 6 && Math.abs(a.sy - b.sy) * 2 < a.h + b.h + 4;
  const put = (t, x, y, on) => { t.sx = x; t.sy = y; t.g.setAttribute('transform', `translate(${x},${y})`); t.g.style.display = on ? '' : 'none'; };
  function draw() {
    const k = Z.k, S = s0 * k, rk = 1 / Math.sqrt(k);
    world.setAttribute('transform', rot ? `matrix(0,${S},${-S},0,${S * G.H + t0x * k + Z.x},${t0y * k + Z.y})` : `matrix(${S},0,0,${S},${t0x * k + Z.x},${t0y * k + Z.y})`);
    circ.forEach((c, i) => c.setAttribute('r', G.nodes[i].r * rk));
    const lo = Math.max(0, Math.min(0.3, (k - 1.5) * 0.3)), fo = Math.max(0, Math.min(1, (2.1 - k) * 1.2));
    lp.forEach((p) => { p.style.strokeOpacity = p._hub ? 0 : lo; });
    famPaths.forEach((p) => { p.style.strokeOpacity = fo * Math.min(0.55, 0.07 + 0.08 * p._c); });
    hulls.forEach((h) => { h.style.fillOpacity = Math.max(0.025, 0.09 - (k - 1) * 0.03); h.style.strokeOpacity = Math.max(0.06, 0.28 - (k - 1) * 0.09); });
    const placed = [{ sx: VW - 38, sy: VH - 62, w: 60, h: 100 }];   // miejsce przycisków + i −
    // rdzeń od najczęściej linkowanej karty; etykieta, która zachodzi na postawioną, ustępuje
    coreT.forEach((t) => { const n = G.nodes[t.i], X = sx(n.x, n.y), Y = sy(n.x, n.y), rr = n.r * s0 * Math.sqrt(k);
      for (const [dx, dy] of [[0, rr + 13], [0, -(rr + 13)], [rr + 8 + t.w / 2, 0], [-(rr + 8 + t.w / 2), 0]]) {
        t.sx = cx_(t, X + dx); t.sy = Y + dy; if (!placed.some((p) => over(p, t))) { placed.push(t); put(t, t.sx, t.sy, true); return; } }
      t.g.style.display = 'none'; });
    // z daleka nazwa rodziny na środku jej tkanki, z bliska nad nią jak nagłówek
    const far = k < 2.1;
    famT.forEach((t) => { const x = G.fams[t.i], b = x.b, X = sx(x.px, x.py),
        Y = far ? sy(x.px, x.py) : Math.min(sy(b[0], b[1]), sy(b[2], b[1]), sy(b[0], b[3]), sy(b[2], b[3])) - 30 * Math.min(1, k / 3);
      t.sx = cx_(t, X); t.sy = Y; const ok = X > -60 && X < VW + 60 && Y > -20 && Y < VH + 20 && !placed.some((p) => over(p, t));
      if (ok) placed.push(t); put(t, t.sx, Y, ok); });
    // etykieta karty próbuje czterech stron, zanim ustąpi większemu przybliżeniu
    const need = k < 1.5 ? Infinity : k < 2.2 ? 14 : k < 3 ? 6 : 0;
    order.forEach((t) => { const n = G.nodes[t.i], X = sx(n.x, n.y), Y = sy(n.x, n.y), rr = n.r * s0 * Math.sqrt(k);
      if (n.deg < need || X < 0 || X > VW || Y < 0 || Y > VH) { t.g.style.display = 'none'; return; }
      for (const [dx, dy] of [[0, rr + 11], [0, -(rr + 11)], [rr + 6 + t.w / 2, 0], [-(rr + 6 + t.w / 2), 0]]) {
        t.sx = cx_(t, X + dx); t.sy = Y + dy; if (!placed.some((p) => over(p, t))) { placed.push(t); put(t, t.sx, t.sy, true); return; } }
      t.g.style.display = 'none'; });
    root.classList.toggle('gw-blisko', k > 1.01);
  }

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
    tip.hidden = false; place(e); };
  const hide = () => { lit = -1; root.classList.remove('gw-dim'); circ.forEach((c) => c.classList.remove('on')); lp.forEach((p) => p.classList.remove('on')); tip.hidden = true; };
  // dymek pod kursorem, a przy dolnej krawędzi nad nim, żeby nic z niego nie zostało ucięte
  const place = (e) => { const b = root.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, w = tip.offsetWidth, h = tip.offsetHeight;
    const top = y + 14 + h > b.height - 8 ? y - h - 14 : y + 14;
    tip.style.left = Math.max(8, Math.min(x + 14, b.width - w - 8)) + 'px'; tip.style.top = Math.max(8, top) + 'px'; };
  const open = (i) => { const u = G.nodes[i].u; if (u === '/wiki/') { const a = document.querySelector('.wi'); if (a) a.scrollIntoView({ behavior: cicho() ? 'auto' : 'smooth' }); } else location.href = u; };
  circ.forEach((c, i) => {
    c.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') show(i, e); });
    c.addEventListener('pointermove', (e) => { if (lit === i) place(e); });
    c.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(); });
    c.addEventListener('click', (e) => { e.stopPropagation(); if (moved) return;
      if (e.pointerType === 'touch' && touchLit !== i) { touchLit = i; show(i, e); return; } open(i); });
  });
  hulls.forEach((h, i) => h.addEventListener('click', (e) => { e.stopPropagation(); if (!moved) focus(i); }));
  famT.forEach((t) => t.g.addEventListener('click', (e) => { e.stopPropagation(); focus(t.i); }));
  svg.addEventListener('click', () => { if (moved) return; touchLit = -1; hide(); if (Z.k > 1.01) home(); });
  root.querySelectorAll('[data-z]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.z === 'in') zoomAt(1.8, VW / 2, VH / 2); else if (Z.k / 1.8 <= 1.05) home(); else zoomAt(1 / 1.8, VW / 2, VH / 2); }));
  // Esc oddala także wtedy, gdy przybliżenie przyszło z kliknięcia, a fokus został na stronie
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && Z.k > 1.01) home(); });

  fit(); draw();
  new ResizeObserver(() => { fit(); draw(); }).observe(svg);
}
