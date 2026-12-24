// The names of the Animacje films: each beside its own region, with two or three words on what the region does in the film, set once for a shot and still for as
// long as the shot stands (before: names along the window's borders, which slid as the camera moved and drew the eye from the region to its label).
// A shot's names are placed together, so a name that comes later never pushes one already there.

// where each name goes. pole: the window [x0, y0, x1, y1]; zajete: rectangles nothing may cover; nazwy: { id, w, h, chmura: the region's points on the screen,
// bl: of those, the ones near the place its name stands for; przy: that place }. Returns id -> { x, y: the name's middle; lx, ly: where its line meets the region; bx, by: where it leaves the name }
// srodek: the middle of the brain on the screen; a name rather stands on the outer side of its region, off the flows inside
export function rozmiesc(pole, zajete, nazwy, srodek) {
  const [X0, Y0, X1, Y1] = pole, wsz = [], wynik = {}; for (const n of nazwy) for (const p of n.chmura) wsz.push(p);
  const kier = []; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; kier.push([Math.cos(a), Math.sin(a)]); }
  const wejdzie = (a, b, l) => a[0] - l < b[2] && a[2] + l > b[0] && a[1] - l < b[3] && a[3] + l > b[1];
  const linia = (r, p) => { const bx = Math.max(r[0], Math.min(r[2], p[0])), by = Math.max(r[1], Math.min(r[3], p[1])); return [bx, by]; };
  const przecina = (a, b, c, d) => { const o = (p, q, s) => (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
  const kand = (n) => { const L = [], bl = n.bl || n.chmura, [px, py] = n.przy, ox = srodek ? px - srodek[0] : 0, oy = srodek ? py - srodek[1] : 0, on = Math.hypot(ox, oy) || 1, og = Math.min(1, on / 90); for (const [cx, cy] of kier) { let s = 0; for (const p of bl) s = Math.max(s, (p[0] - px) * cx + (p[1] - py) * cy); s = Math.min(s, 130);
      for (const g of [12, 24, 40, 62, 90, 124]) { const x = px + cx * (s + g) + cx * n.w / 2, y = py + cy * (s + g) + cy * n.h / 2, r = [x - n.w / 2, y - n.h / 2, x + n.w / 2, y + n.h / 2];
        if (r[0] < X0 || r[1] < Y0 || r[2] > X1 || r[3] > Y1 || zajete.some((z) => wejdzie(r, z, 4))) continue;
        let naj = n.przy, nd = 1e9; const m = [x, y]; for (const p of bl) { const d = Math.hypot(p[0] - m[0], p[1] - m[1]); if (d < nd) { nd = d; naj = p; } }
        const cel = [naj[0] + (px - naj[0]) * 0.35, naj[1] + (py - naj[1]) * 0.35], [bx, by] = linia(r, cel); let k = Math.hypot(cel[0] - bx, cel[1] - by) - 8 * Math.abs(cx) - 46 * og * (cx * ox + cy * oy) / on;
        for (const p of wsz) if (p[0] > r[0] - 3 && p[0] < r[2] + 3 && p[1] > r[1] - 3 && p[1] < r[3] + 3) k += 16;   // a name never lies on a region in play
        L.push({ r, x, y, lx: cel[0], ly: cel[1], bx, by, k }); } }
    return L.sort((a, b) => a.k - b.k).slice(0, 200); };
  const K = nazwy.map(kand), wyb = nazwy.map(() => null);
  const koszt = (i, c) => { let k = c.k; for (let j = 0; j < wyb.length; j++) if (j !== i && wyb[j]) { const o = wyb[j]; if (wejdzie(c.r, o.r, 7)) k += 900; if (przecina([c.bx, c.by], [c.lx, c.ly], [o.bx, o.by], [o.lx, o.ly])) k += 80; if (przecina([c.bx, c.by], [c.lx, c.ly], [o.r[0], o.r[1]], [o.r[2], o.r[3]]) || przecina([c.bx, c.by], [c.lx, c.ly], [o.r[0], o.r[3]], [o.r[2], o.r[1]])) k += 120; } return k; };
  for (let ob = 0; ob < 4; ob++) for (let i = 0; i < nazwy.length; i++) { let b = null, bk = 1e9; for (const c of K[i]) { const k = koszt(i, c); if (k < bk) { bk = k; b = c; } } wyb[i] = b; }
  // in a window too small for all of them the name called earlier gives way to the later one, since two names one over the other are read as neither
  for (let i = 0; i < nazwy.length; i++) if (wyb[i] && wyb.some((o, j) => j > i && o && wejdzie(wyb[i].r, o.r, 0))) wyb[i] = null;
  nazwy.forEach((n, i) => { if (wyb[i]) wynik[n.id] = wyb[i]; }); return wynik; }

// a brain turned by hand rests once the last of its damping, which shrinks by a share every frame, has too little left to be seen; only then do the names come back
export function spoczynek(U, p, now) { const krok = U.p ? Math.hypot(p.x - U.p[0], p.y - U.p[1], p.z - U.p[2]) : 1; U.p = [p.x, p.y, p.z]; if (krok > 0.04) { U.odK = now; if (!U.jedzie) U.nr = (U.nr || 0) + 1; U.jedzie = true; return false; } if (now - U.odK < 120) return false; U.jedzie = false; return true; }

// the narration names a flow by its term and gives the word the colour the key gives the flow
const SLOWA = [[/predykcj\p{L}*/giu, 'p'], [/bł[ąę]d\p{L}* predykcyjn\p{L}*|zaskocz\p{L}*/giu, 'e'], [/pomiar\p{L}*/giu, 'm'], [/dopamin\p{L}*/giu, 'd']];
export function narracja(el, tekst) { if (el._t === tekst) return; el._t = tekst; let h = tekst.replace(/&/g, '&amp;').replace(/</g, '&lt;'); for (const [r, k] of SLOWA) h = h.replace(r, (m) => `<span class="sl-${k}">${m}</span>`); el.innerHTML = h; }

// a caption holds two texts, 'the scene as lived | the brain's activity', the first over the figure and the second over the brain
export const rozdziel = (t) => { const i = t.indexOf(' | '); return i < 0 ? ['', t] : [t.slice(0, i), t.slice(i + 3)]; };
// both boxes keep the height of the scene's longest texts, one height side by side on a wide screen, each its own on a phone, where they stack
export function miejsceDwoch(ex, exF, teksty) { const m = document.createElement('div'); m.className = 'ex-t'; m.style.cssText = 'visibility:hidden;min-height:0;bottom:auto;top:0;right:auto';
  const mierz = (box, lista) => { const cs = getComputedStyle(box); m.style.width = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 'px'; box.appendChild(m); let h = 0; for (const t of lista) { m.textContent = t; h = Math.max(h, m.offsetHeight); } m.remove(); return h; };
  const P = teksty.map(rozdziel); let h0 = mierz(exF, P.map((p) => p[0]).filter(Boolean)), h1 = mierz(ex, P.map((p) => p[1])); const waski = innerWidth <= 760; if (!waski) h0 = h1 = Math.max(h0, h1);
  const bylo = exF.style.height + ex.style.height; exF.style.height = h0 + 'px'; ex.style.height = h1 + 'px'; ex.parentElement.style.setProperty('--sym-tekst', h1 + 'px'); ex.parentElement.style.setProperty('--sym-przezycie', h0 + 'px'); return { zmiana: bylo !== exF.style.height + ex.style.height, razem: waski ? h0 + h1 + 12 : h1 }; }

// the line from a name to its region: gold on a dark edge, a dot where it lands
export const kreska = (c, moc) => { const f = (v) => v.toFixed(1), l = `x1="${f(c.bx)}" y1="${f(c.by)}" x2="${f(c.lx)}" y2="${f(c.ly)}"`; return `<line ${l} stroke="rgba(14,13,11,${f(0.5 * moc)})" stroke-width="3"/><line ${l} stroke="rgba(240,192,96,${(0.85 * moc).toFixed(2)})" stroke-width="1"/><circle cx="${f(c.lx)}" cy="${f(c.ly)}" r="2.2" fill="rgba(240,192,96,${moc.toFixed(2)})"/>`; };

// a name's tag: the region and, beside it, its role; written once, measured once
export function wypelnij(el, nazwa, rola) { const k = nazwa + '|' + (rola || ''); if (el.dataset.tr === k) return; el.dataset.tr = k; el.textContent = ''; const b = document.createElement('b'); b.textContent = nazwa; el.appendChild(b); if (rola) { const i = document.createElement('i'); i.textContent = rola; if (rola === 'błąd predykcyjny') i.className = 'sl-e'; el.append(' ', i); } el._sz = 0; }

// The director's clock. ujecia: the shots { od, do, az, el, ... }, the first at 0, each standing from od to do in the scene's time; the camera moves only between
// them. Returns the scene's time against the viewer's, stretched so that each move takes the time its turn needs and each caption stands long enough to be read.
export function zegarFilmu({ dlugosc, dt, tempo, ujecia, napis, slowo = 0.28, obrot = 24 }) {
  const N = Math.ceil(dlugosc / dt), k = new Float64Array(N), w = new Uint8Array(N); for (let i = 0; i < N; i++) k[i] = dt / Math.max(1e-4, tempo((i + 0.5) * dt));
  const ruchy = ujecia.map((u, i) => { const v = ujecia[(i + 1) % ujecia.length], a = u.do, b = i + 1 < ujecia.length ? v.od : dlugosc, r = Math.PI / 180, c = Math.sin(u.el * r) * Math.sin(v.el * r) + Math.cos(u.el * r) * Math.cos(v.el * r) * Math.cos((u.az - v.az) * r);
    const kat = Math.max(Math.acos(Math.max(-1, Math.min(1, c))) / r, Math.abs(((v.az - u.az) % 360 + 540) % 360 - 180) * Math.cos(Math.min(u.el, v.el) * r)), przyb = Math.abs(Math.log(v.d / u.d)) * 45 + Math.hypot(u.cel[0] - v.cel[0], u.cel[1] - v.cel[1], u.cel[2] - v.cel[2]) * 0.6;
    return { a, b, sek: kat + przyb < 0.01 ? 0 : Math.min(7, Math.max(1.5, (kat + przyb) / obrot)) }; });   // two shots of one view are one stand, with no move between them
  for (const m of ruchy) { const i0 = Math.floor(m.a / dt), i1 = Math.min(N, Math.max(i0 + 1, Math.round(m.b / dt))); let s = 0; for (let i = i0; i < i1; i++) { s += k[i]; w[i] = 1; } if (s < m.sek) for (let i = i0; i < i1; i++) k[i] *= m.sek / s; }
  const byly = new Set(), seg = []; for (let i = 0; i < N; i++) { const t = napis((i + 0.5) * dt); if (seg.length && seg[seg.length - 1].t === t) seg[seg.length - 1].b = i + 1; else seg.push({ t, a: i, b: i + 1 }); }
  const petla = seg.length > 1 && seg[0].t === seg[seg.length - 1].t;
  seg.forEach((g, j) => { let stoi = 0, idzie = 0; const licz = (h) => { for (let i = h.a; i < h.b; i++) if (w[i]) idzie += k[i]; else stoi += k[i]; }; licz(g); if (petla && j === 0) licz(seg[seg.length - 1]); if (petla && j === seg.length - 1) return;
    const trzeba = (2.2 + slowo * g.t.split(/\s+/).length) * (byly.has(g.t) ? 0.55 : 1); byly.add(g.t); if (stoi < 1e-6) return; const f = (trzeba - 0.3 * idzie) / stoi; if (f <= 1) return;   // the reading time counts while the picture stands: a turn of the camera adds little to it, since the regions the text names have left by then
    for (const h of petla && j === 0 ? [g, seg[seg.length - 1]] : [g]) for (let i = h.a; i < h.b; i++) if (!w[i]) k[i] *= f; });
  // a shot stands long enough for its names to be read one after another, counted from the first of them (the review of 2026-12-23; before: from the shot's start, so names that came late had two seconds before the camera turned)
  ujecia.forEach((u, i) => { const ile = (u.n || []).filter((n) => n.rola !== null).length, pierwsza = Math.min(...(u.n || []).filter((q) => q.rola !== null).map((q) => q.a)), i0 = Math.floor(Math.max(u.od, isFinite(pierwsza) ? pierwsza : u.od) / dt), i1 = Math.min(N, Math.max(i0 + 1, Math.round(u.do / dt))); if (!ile || (i === 0 && u.od === 0) || u.do >= dlugosc) return; let s = 0; for (let q = i0; q < i1; q++) s += k[q]; const trzeba = 2.4 + 1.5 * ile; if (s < trzeba) for (let q = i0; q < i1; q++) k[q] *= trzeba / s; });
  const cum = new Float64Array(N + 1); for (let i = 0; i < N; i++) cum[i + 1] = cum[i] + k[i];
  return { cum, ruchy }; }
