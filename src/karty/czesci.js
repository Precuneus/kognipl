// Nazwy części wybranej całości, na przykład jąder wzgórza, po obu bokach, każda z cienką linią do swojego miejsca i kropką w jego barwie. Nazwę ma tylko część, którą
// widać z tej strony: linia do jądra schowanego w środku kończyła się na jego sąsiedzie. Po obrocie dochodzą następne.
import * as THREE from 'three';

const ODSTEP = 25, BOK = 34;
export function nazwyCzesci({ el, scena, camera, pola, ramka, czesci, odswiez }) {
  const pudlo = document.createElement('div'); pudlo.className = 'at-3d-podpisy'; pudlo.setAttribute('aria-hidden', 'true'); pudlo.hidden = true;
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); pudlo.appendChild(svg); el.appendChild(pudlo);
  const zrobione = new Map(), M = new THREE.Matrix4();
  // która część leży na wierzchu w każdym polu ekranu: punkty brył rzucone na siatkę, w polu zostaje najbliższy
  let brzegi = [0, 0], blizsza = [0, 0];
  const widoczne = (c, W, H, krok, wolne) => {
    M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); const m = M.elements;
    const mm = H / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.distanceTo(c.srodek)), pole = Math.max(5, 2.1 * mm) * (krok > 3 ? 1.5 : 1), N = Math.ceil(W / pole) + 1, kto = new Map();
    c.lista.forEach((x, i) => { const q = c.punkty[i]; if (!q) return; for (let a = 0; a < q.length; a += krok) {
      const X = q[a], Y = q[a + 1], Z = q[a + 2], w = m[3] * X + m[7] * Y + m[11] * Z + m[15], sx = ((m[0] * X + m[4] * Y + m[8] * Z + m[12]) / w + 1) / 2 * W, sy = (1 - (m[1] * X + m[5] * Y + m[9] * Z + m[13]) / w) / 2 * H;
      if (!wolne(sx, sy)) continue;   // linie do części za brzegiem obrazu i pod polami kończyły się w pustce (audyt, 2027-01-02)
      const kl = Math.floor(sy / pole) * N + Math.floor(sx / pole), b = kto.get(kl); if (!b || w < b[1]) kto.set(kl, [i, w, sx, sy, X, Y, Z]); } });
    // nazwa idzie do bliższej półkuli; druga zasłania, ale linii nie dostaje
    // nazwa idzie do bliższej półkuli, a do drugiej tylko wtedy, gdy część widać dobrze dopiero w niej. Kropka staje tam, gdzie części jest najwięcej dookoła, a nie w jej środku, bo środek łuku
    // jądra ogoniastego leży w pustce (anatom, 2027-01-02)
    brzegi = [1e9, -1e9]; blizsza = [1e9, -1e9]; const st = Math.sign(camera.position.x) || -1, po = c.lista.map(() => []), dalsze = c.lista.map(() => []);
    for (const [kl, q] of kto) { const x = q[2], tu = q[4] * st > -0.5; brzegi = [Math.min(brzegi[0], x), Math.max(brzegi[1], x)]; if (tu) { blizsza = [Math.min(blizsza[0], x), Math.max(blizsza[1], x)]; po[q[0]].push([kl, q]); } else dalsze[q[0]].push([kl, q]); }
    return po.map((bl, i) => {
      const daleko = bl.length < 2 && dalsze[i].length >= 14, xs = daleko ? dalsze[i] : bl; if (xs.length < 2) return null;
      const mx = xs.reduce((s, [, q]) => s + q[2], 0) / xs.length, my = xs.reduce((s, [, q]) => s + q[3], 0) / xs.length; let naj = null, ile = -1;
      for (const [kl, q] of xs) { let n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const o = kto.get(kl + a * N + b); if (o && o[0] === i) n++; } n -= Math.hypot(q[2] - mx, q[3] - my) / (40 * pole); if (n > ile) { ile = n; naj = q; } }
      return [...naj.slice(2), daleko];
    });
  };
  const tagi = (c) => {
    if (!zrobione.has(c.calosc)) zrobione.set(c.calosc, c.lista.map((x) => {
      const e = document.createElement('span'), l = document.createElementNS(NS, 'line'), o = document.createElementNS(NS, 'circle');
      e.className = 'at-3d-kier at-3d-czesc'; e.textContent = x.nazwa; if (x.skrot) { const s = document.createElement('i'); s.textContent = ' ' + x.skrot; e.appendChild(s); }
      e.style.setProperty('--c', x.kolor); o.setAttribute('r', '2.6'); l.style.stroke = x.kolor; pudlo.appendChild(e); svg.append(l, o);
      return { ...x, e, l, o };
    }));
    return zrobione.get(c.calosc);
  };
  const M0 = new THREE.Matrix4(), v = new THREE.Vector3(); let ostKl = '', ostT = 0, potem = 0, miara = null, miaraT = -1e9, stanal = false;
  // na telefonie ↻ i pełny ekran leżą na obrazie
  const przyciski = () => { const r = scena.getBoundingClientRect(), g = el.closest('.at-glowny'), rb = el.getBoundingClientRect(); if (!g || r.width >= 600) return []; return [...g.querySelectorAll('button')].map((b) => b.getBoundingClientRect()).filter((b) => b.width && b.left < r.right && b.right > r.left && b.top < r.bottom - 4 && b.bottom > r.top).map((b) => [b.left - rb.left, b.top - rb.top, b.right - rb.left, b.bottom - rb.top]); };
  const inne = () => el.querySelectorAll('.at-3d-kier:not(.at-3d-czesc)'); let bylo = false;
  // wołane po każdej narysowanej klatce
  return () => {
    // wymiary strony czyta się raz na chwilę: czytane w każdej klatce po zapisie nazw kazały przeglądarce układać stronę dwa razy (pomiar 2027-01-02)
    const c = czesci(), teraz = performance.now(), ruch = !M0.equals(camera.matrixWorld); if (c && (!ruch || teraz - miaraT > 600)) { miaraT = teraz; miara = [ramka(), pola().concat(przyciski()), scena.clientWidth, scena.clientHeight, scena.offsetLeft, scena.offsetTop]; }
    const [, , W, H, x0, y0] = miara || [];
    pudlo.hidden = !c || !W; if (pudlo.hidden) { if (bylo) { bylo = false; for (const q of inne()) q.style.visibility = ''; } return; } bylo = true;
    const T0 = tagi(c), waski = W < 600;
    const [[g, p, d, lw], boki] = miara;
    // co widać, liczy się najwyżej cztery razy na sekundę, a między liczeniami kropka jedzie ze swoim punktem w mózgu; po ostatniej klatce liczy się jeszcze raz
    const kl = c.calosc + '|' + W + 'x' + H;
    if (kl !== ostKl || stanal || (ruch && teraz - ostT > 260)) { const wolne = (x, y) => x > lw + 4 && x < W - p - 4 && y > g + 2 && y < H - d - 2 && !boki.some(([a, b, c2, e2]) => x > a - x0 && x < c2 - x0 && y > b - y0 && y < e2 - y0), gdzie = widoczne(c, W, H, ruch && kl === ostKl ? 9 : 3, wolne); T0.forEach((t, i) => { t.tu = gdzie[i]; }); ostKl = kl; ostT = teraz; M0.copy(camera.matrixWorld); }
    if (ruch) { clearTimeout(potem); potem = setTimeout(() => { stanal = true; odswiez(); }, 160); } else stanal = false;
    for (const [k, xs] of zrobione) for (const t of xs) t.tak = k === c.calosc && !!t.tu;
    let T = T0.filter((t) => t.tak);
    for (const t of T) { v.set(t.tu[2], t.tu[3], t.tu[4]).project(camera); t.x = (v.x + 1) / 2 * W; t.y = (1 - v.y) / 2 * H; if (!t.w) { t.e.hidden = false; t.w = t.e.offsetWidth; } }
    const [lewy, prawy] = brzegi, po = [...T].sort((a, b) => a.x - b.x), L0 = lw + 4, P0 = W - p - 4, szer = Math.max(1, prawy - lewy);
    // druga półkula wystaje z boku: wszystkie nazwy stają po stronie bliższej, bo linie przechodziły przez sąsiednie wzgórze
    const bok = blizsza[0] - lewy > 0.2 * szer ? 1 : prawy - blizsza[1] > 0.2 * szer ? -1 : 0, pol = Math.ceil(po.length / 2), strony = bok ? [po.filter((t) => (t.tu[5] ? 1 : -1) === bok), po.filter((t) => (t.tu[5] ? 1 : -1) !== bok)] : [po.slice(0, pol), po.slice(pol)];
    const naj = strony.map((xs) => Math.max(0, ...xs.map((t) => t.w))), duza = szer > 0.5 * (P0 - L0), miesci = (waski ? false : duza ? naj[0] + naj[1] + 80 < P0 - L0 : (!naj[0] || lewy - BOK - naj[0] > L0) && (!naj[1] || prawy + BOK + naj[1] < P0));
    const odsun = (t) => { for (const [a, b, c2, e2] of boki) if (t.ty + 12 > b - y0 - 4 && t.ty - 12 < e2 - y0 + 4 && t.tx + t.w / 2 > a - x0 - 8 && t.tx - t.w / 2 < c2 - x0 + 8) t.tx = (a + c2) / 2 - x0 > W / 2 ? a - x0 - t.w / 2 - 8 : c2 - x0 + t.w / 2 + 8; };
    if (miesci) for (const [strona, kol] of [[-1, strony[0]], [1, strony[1]]]) {
      if (!kol.length) continue;
      kol.sort((a, b) => a.y - b.y);
      const sr = kol.reduce((s, t) => s + t.y, 0) / kol.length, y1 = Math.max(g + 16, Math.min(H - d - 16 - ODSTEP * (kol.length - 1), sr - ODSTEP * (kol.length - 1) / 2));
      kol.forEach((t, i) => { t.ty = y1 + i * ODSTEP; t.tx = strona < 0 ? Math.max(L0 + t.w / 2, lewy - BOK - t.w / 2) : Math.min(P0 - t.w / 2, prawy + BOK + t.w / 2); odsun(t); t.kx = t.tx - strona * t.w / 2; t.ky = t.ty; });
    } else {
      // gdzie z boku nie ma miejsca, na telefonie i w wąskim oknie, największe części mają nazwy nad całością i pod nią, każda w swoim wierszu
      T = T.filter((t) => t.wazny); const ys = [...T].sort((a, b) => a.y - b.y), nad = ys.slice(0, Math.ceil(ys.length / 2)), pod = ys.slice(nad.length), gora = ys.length ? ys[0].y : 0, dol = ys.length ? ys[ys.length - 1].y : 0;
      nad.forEach((t, i) => { t.ty = Math.max(g + 12 + i * ODSTEP, gora - 46 - (nad.length - 1 - i) * ODSTEP); }); pod.forEach((t, i) => { t.ty = Math.min(H - 12 - (pod.length - 1 - i) * ODSTEP, dol + 46 + i * ODSTEP); });
      for (const t of T) { t.tx = Math.max(t.w / 2 + 6, Math.min(W - t.w / 2 - 6, t.x)); odsun(t); t.kx = Math.max(t.tx - t.w / 2 + 8, Math.min(t.tx + t.w / 2 - 8, t.x)); t.ky = t.ty + (t.ty < t.y ? 11 : -11); }
    }
    // nazwa, która nachodziłaby na większą część albo wyszła poza obraz, ustępuje
    const stoi = []; for (const t of [...T].sort((a, b) => b.ile - a.ile)) { const zle = t.tx - t.w / 2 < 0 || t.tx + t.w / 2 > W || t.ty < 10 || t.ty > H - 10 || stoi.some((q) => Math.abs(q.ty - t.ty) < 21 && Math.abs(q.tx - t.tx) < (q.w + t.w) / 2 + 4); if (!zle) stoi.push(t); }
    for (const xs of zrobione.values()) for (const t of xs) { const tak = stoi.includes(t); if (t.e.hidden === tak) t.e.hidden = !tak; t.l.style.display = t.o.style.display = tak ? '' : 'none'; }
    for (const t of stoi) { t.e.style.transform = 'translate(' + (x0 + t.tx - t.w / 2).toFixed(1) + 'px,' + (y0 + t.ty - 11).toFixed(1) + 'px)'; t.l.setAttribute('x1', x0 + t.x); t.l.setAttribute('y1', y0 + t.y); t.l.setAttribute('x2', x0 + t.kx); t.l.setAttribute('y2', y0 + t.ky); t.o.setAttribute('cx', x0 + t.x); t.o.setAttribute('cy', y0 + t.y); }
    T = stoi;
    // „przód” i „tył”, które wypadły między nazwy, czytały się jak jedna z nich, więc ustępują; sprawdza się to, kiedy mózg stoi
    if (!ruch) for (const q of inne()) { const qx = parseFloat(q.style.left) - x0, qy = parseFloat(q.style.top) - y0; q.style.visibility = T.some((t) => Math.abs(t.ty - qy) < 24 && Math.abs(t.tx - qx) < (t.w + q.offsetWidth) / 2 + 6) ? 'hidden' : ''; }
  };
}
