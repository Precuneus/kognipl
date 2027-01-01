// Nazwy struktur na narysowanych drogach (`szkice.js`), po obu bokach rysunku, każda z cienką linią do swojego miejsca. Bez nich złote linie nie mówiły, co
// z czym łączą ani która z dwóch dróg ciała migdałowatego jest która (student i audyt, 2027-01-01). Ten sam wygląd co podpisy pętli (`podpisy.js`).
import * as THREE from 'three';
import { SZKICE } from './szkice.js';

const ODSTEP = 30, BOK = 26;
export function podpisySzkicu({ el, scena, camera, pola, ramka, ktory }) {
  const pudlo = document.createElement('div'); pudlo.className = 'at-3d-podpisy'; pudlo.setAttribute('aria-hidden', 'true'); pudlo.hidden = true;
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); pudlo.appendChild(svg); el.appendChild(pudlo);
  const v = new THREE.Vector3(), zrobione = new Map();
  const tagi = (kod) => {
    if (!zrobione.has(kod)) zrobione.set(kod, SZKICE[kod].podpisy.map(([n, p, wazny]) => {
      const e = document.createElement('span'), l = document.createElementNS(NS, 'line'), o = document.createElementNS(NS, 'circle');
      e.className = 'at-3d-kier at-3d-zrodlo'; e.textContent = n; o.setAttribute('r', '3'); pudlo.appendChild(e); svg.append(l, o); return { e, l, o, p, wazny, kod };
    }));
    return zrobione.get(kod);
  };
  // wołane po każdej narysowanej klatce
  return () => {
    const kod = ktory(), W = scena.clientWidth, H = scena.clientHeight, x0 = scena.offsetLeft, y0 = scena.offsetTop;
    pudlo.hidden = !kod || !W; if (pudlo.hidden) return;
    const moje = tagi(kod), waski = W < 600, [g, p, d, lw] = ramka(), st = SZKICE[kod].strona || Math.sign(camera.position.x) || -1;
    for (const xs of zrobione.values()) for (const t of xs) { const tak = t.kod === kod && (!waski || !!t.wazny); t.e.hidden = !tak; t.l.style.display = t.o.style.display = tak ? '' : 'none'; }
    const T = moje.filter((t) => !t.e.hidden); if (!T.length) return;
    for (const t of T) { v.set(Math.abs(t.p[0]) * st, t.p[1], t.p[2]).project(camera); t.x = (v.x + 1) / 2 * W; t.y = (1 - v.y) / 2 * H; t.w = t.e.offsetWidth; }
    const linia = (t, kx, ky) => { t.e.style.left = x0 + t.tx + 'px'; t.e.style.top = y0 + t.ty + 'px'; t.l.setAttribute('x1', x0 + t.x); t.l.setAttribute('y1', y0 + t.y); t.l.setAttribute('x2', x0 + kx); t.l.setAttribute('y2', y0 + ky); t.o.setAttribute('cx', x0 + t.x); t.o.setAttribute('cy', y0 + t.y); };
    // na telefonie z boku nie ma miejsca, więc nazwy stoją nad rysunkiem i pod nim, każda w swoim wierszu
    if (waski) {
      const ys = [...T].sort((a, b) => a.y - b.y), nad = ys.slice(0, Math.floor(ys.length / 2)), pod = ys.slice(nad.length), gora = ys[0].y, dol = ys[ys.length - 1].y;
      nad.forEach((t, i) => { t.ty = gora - 44 - (nad.length - 1 - i) * 26; }); pod.forEach((t, i) => { t.ty = dol + 52 + (pod.length - 1 - i) * 26; });
      for (const t of T) { t.tx = Math.max(lw + t.w / 2 + 4, Math.min(W - p - t.w / 2 - 4, t.x)); linia(t, Math.max(t.tx - t.w / 2 + 6, Math.min(t.tx + t.w / 2 - 6, t.x)), t.ty + (t.ty < t.y ? 11 : -11)); }
      return;
    }
    const xs = T.map((t) => t.x), lewy = Math.min(...xs), prawy = Math.max(...xs), po = [...T].sort((a, b) => a.x - b.x), pol = Math.ceil(po.length / 2), boki = pola();
    for (const [strona, kol] of [[-1, po.slice(0, pol)], [1, po.slice(pol)]]) {
      kol.sort((a, b) => a.y - b.y);
      // równe odstępy, a cała kolumna zostaje na wysokości swoich miejsc
      let ost = -1e9; for (const t of kol) { t.ty = Math.max(t.y, ost + ODSTEP); ost = t.ty; }
      const sr = kol.reduce((s, t) => s + t.ty - t.y, 0) / kol.length; for (const t of kol) t.ty -= sr;
      const wys = Math.min(0, H - d - 16 - Math.max(...kol.map((t) => t.ty))), niz = Math.max(0, g + 16 - Math.min(...kol.map((t) => t.ty)) - wys);
      for (const t of kol) {
        t.ty += wys + niz;
        t.tx = strona < 0 ? Math.max(lw + t.w / 2 + 4, lewy - BOK - t.w / 2) : Math.min(W - p - t.w / 2 - 4, prawy + BOK + t.w / 2);
        // podpis nie wchodzi pod pole wybranych ani pod suwaki
        for (const [a, b, c, e2] of boki) if (t.ty + 12 > b - y0 - 4 && t.ty - 12 < e2 - y0 && t.tx + t.w / 2 > a - x0 - 8 && t.tx - t.w / 2 < c - x0 + 8) t.tx = (a + c) / 2 - x0 > W / 2 ? a - x0 - t.w / 2 - 8 : c - x0 + t.w / 2 + 8;
        linia(t, t.tx - strona * t.w / 2, t.ty);
      }
      // przód i tył, które wypadły między nazwy, czytały się jak jedna z nich, więc stają nad kolumną
      const gora = Math.min(...kol.map((t) => t.ty)), dol = Math.max(...kol.map((t) => t.ty));
      for (const k of el.querySelectorAll('.at-3d-kier:not(.at-3d-zrodlo)')) { const x = parseFloat(k.style.left) - x0, y = parseFloat(k.style.top) - y0; if (!k.hidden && y > gora - 26 && y < dol + 26 && kol.some((t) => Math.abs(t.tx - x) < (t.w + k.offsetWidth) / 2 + 6)) k.style.top = y0 + gora - 30 + 'px'; }
    }
  };
}
