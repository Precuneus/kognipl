// Podpisy, które trzymają się mózgu, kiedy się obraca: przód, tył, lewa i prawa (przegląd 2026-12-31: po obrocie nic na nim nie mówiło, gdzie jest
// przód ani lewa strona; jego słowa: *add them*) i przystanki narysowanej pętli, każdy z cienką linią do swojego miejsca.
import * as THREE from 'three';

const KIERUNKI = [['przód', [0, 1, 0]], ['tył', [0, -1, 0]], ['lewa', [-1, 0, 0]], ['prawa', [1, 0, 0]]];
// środek i półosie mózgu w milimetrach: z nich bierze się jego obrys w każdym kierunku ekranu
const SR = new THREE.Vector3(0, -17, 5), POL = [70, 90, 66];

export function podpisy({ el, scena, camera, przystanki, zrodla, ramka, pola, kierunki, petla }) {
  const pudlo = document.createElement('div'); pudlo.className = 'at-3d-podpisy'; pudlo.setAttribute('aria-hidden', 'true');
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); pudlo.appendChild(svg); el.appendChild(pudlo);
  const tag = (t, k) => { const e = document.createElement('span'); e.className = k; e.textContent = t; e.hidden = true; pudlo.appendChild(e); return e; };
  const K = KIERUNKI.map(([t, os]) => ({ t, e: tag(t, 'at-3d-kier'), os: new THREE.Vector3(...os) }));
  const S = przystanki.map((x) => { const l = document.createElementNS(NS, 'line'), o = document.createElementNS(NS, 'circle'); o.setAttribute('r', '3'); svg.append(l, o); const e = tag(x.n, 'at-3d-plat at-3d-stop'), c = document.createElement('small'); c.textContent = x.co; e.appendChild(c); return { e, l, o, p: x.p }; });
  const Z = zrodla.map((x) => ({ e: tag(x.n, 'at-3d-kier at-3d-zrodlo'), p: x.p }));
  const v = new THREE.Vector3(), oko = new THREE.Vector3(), wPrawo = new THREE.Vector3(), wGore = new THREE.Vector3(), q3 = new THREE.Vector3();
  const naEkran = (q) => { v.copy(q).project(camera); return [(v.x + 1) / 2 * scena.clientWidth, (1 - v.y) / 2 * scena.clientHeight]; };
  const stawK = (k) => { k.e.style.left = scena.offsetLeft + k.x + 'px'; k.e.style.top = scena.offsetTop + k.y + 'px'; };
  // wołane po każdej narysowanej klatce
  return () => {
    const tak = kierunki(), pet = petla(), W = scena.clientWidth, H = scena.clientHeight, x0 = scena.offsetLeft, y0 = scena.offsetTop;
    pudlo.hidden = !tak && !pet; if (pudlo.hidden || !W || !H) return;
    const [g, p, d, l] = ramka();
    camera.getWorldDirection(oko);
    camera.matrixWorld.extractBasis(wPrawo, wGore, q3);
    // oś mózgu ma na ekranie swój kierunek i długość; dwie osie w tę samą stronę ekranu dostają jeden podpis, ten dłuższy, a przy równych ten bliżej oka.
    // Podpis stoi na obrysie mózgu, więc nigdy na nim, także z bliska i z góry (audyt 2026-12-31: „lewa” leżała na biegunie potylicznym)
    const juz = [];
    for (const k of K) { k.a = k.os.dot(wPrawo); k.b = k.os.dot(wGore); k.dl = Math.hypot(k.a, k.b) - 0.05 * oko.dot(k.os); k.e.hidden = true; }
    if (tak) for (const k of [...K].sort((a, b) => b.dl - a.dl)) {
      const n = Math.hypot(k.a, k.b), ex = k.a / n, ey = k.b / n; if (k.dl < 0.45 || juz.some(([x, y]) => x * ex + y * ey > 0.6)) continue;
      juz.push([ex, ey]); k.e.hidden = false;
      q3.copy(wPrawo).multiplyScalar(ex).addScaledVector(wGore, ey);
      const [x, y] = naEkran(q3.multiplyScalar(Math.hypot(POL[0] * q3.x, POL[1] * q3.y, POL[2] * q3.z) + 14).add(SR)), w = k.e.offsetWidth / 2 + 6;
      k.x = Math.max(l + w, Math.min(W - p - w, x)); k.y = Math.max(g + 14, Math.min(H - d - 14, y)); k.w = w;
      // pole wybranych i pole suwaków leżą na scenie, więc podpis staje nad nimi
      for (const [a, b, c, e2] of pola()) if (k.x + w > a - x0 && k.x - w < c - x0 && k.y + 12 > b - y0 && k.y - 12 < e2 - y0) k.y = b - y0 - 16;
      const obok = Math.hypot(k.x - x, k.y - y) > 24, nz = !obok ? k.t : Math.abs(ex) > Math.abs(ey) ? (ex < 0 ? '← ' + k.t : k.t + ' →') : (ey > 0 ? '↑ ' : '↓ ') + k.t;
      if (k.e.textContent !== nz) k.e.textContent = nz;
      stawK(k);
    }
    svg.style.display = pet ? '' : 'none';
    const st = Math.sign(camera.position.x) || -1, T = [];
    for (const s of S) { s.e.hidden = !pet; if (!pet) continue; const q = new THREE.Vector3(Math.abs(s.p[0]) * st, s.p[1], s.p[2]), [x, y] = naEkran(q); T.push({ s, x, y, w: s.e.offsetWidth, h: s.e.offsetHeight }); }
    for (const z of Z) z.e.hidden = !pet;
    if (!T.length) return;
    // kora nad swoim miejscem; trzy głębokie przystanki leżą milimetry od siebie, więc podpisy odchodzą na boki: pierwszy od lewej w lewo, ostatni
    // w prawo, środkowy w dół
    const r = Math.min(120, W * 0.12), kora = T[0], gl = T.slice(1).sort((a, b) => a.x - b.x);
    kora.tx = kora.x; kora.ty = kora.y - 46;
    gl[0].tx = gl[0].x - r - gl[0].w / 2; gl[0].ty = gl[0].y + 8;
    gl[1].tx = gl[1].x + (W < 600 ? 0 : 20); gl[1].ty = Math.max(gl[0].y, gl[1].y, gl[2].y) + r * 0.8;
    gl[2].tx = gl[2].x + r + gl[2].w / 2; gl[2].ty = gl[2].y - 6;
    // z przodu i z tyłu widać obie półkule, więc podpis wzgórza staje między nimi, nad swoim miejscem: z boku wchodził na skorupę drugiej półkuli
    const wz = T[T.length - 1], [mx] = naEkran(new THREE.Vector3(-Math.abs(wz.s.p[0]) * st, wz.s.p[1], wz.s.p[2]));
    if (Math.abs(mx - wz.x) > 40) { wz.tx = (mx + wz.x) / 2; wz.ty = wz.y - r * 0.75; }
    for (const t of [...T].sort((a, b) => a.ty - b.ty)) for (const u of T) if (u !== t && u.ty >= t.ty && Math.abs(u.tx - t.tx) < (u.w + t.w) / 2 + 4 && u.ty - t.ty < (u.h + t.h) / 2 + 4) u.ty = t.ty + (u.h + t.h) / 2 + 5;
    for (const t of T) {
      const tx = Math.max(l + t.w / 2 + 4, Math.min(W - p - t.w / 2 - 4, t.tx)), ty = Math.max(g + 14, Math.min(H - d - 14, t.ty));
      t.s.e.style.left = x0 + tx + 'px'; t.s.e.style.top = y0 + ty + 'px';
      // przystanek, który wszedł na podpis strony, odsuwa go nad siebie
      for (const k of K) if (!k.e.hidden && Math.abs(k.x - tx) < k.w + t.w / 2 && Math.abs(k.y - ty) < 26) { k.y = ty - 28; stawK(k); }
      t.s.l.setAttribute('x1', x0 + t.x); t.s.l.setAttribute('y1', y0 + t.y); t.s.l.setAttribute('x2', x0 + tx); t.s.l.setAttribute('y2', y0 + ty); t.s.o.setAttribute('cx', x0 + t.x); t.s.o.setAttribute('cy', y0 + t.y);
    }
    // pozostałe źródła: nazwa obok końca linii, po zewnętrznej stronie, a gdy wchodzi na inny podpis, w pierwszym wolnym miejscu przy nim
    const zaj = T.map((t) => { const e = t.s.e; return [parseFloat(e.style.left) - x0, parseFloat(e.style.top) - y0, t.w / 2, t.h / 2]; }), zew = mx < wz.x ? 1 : -1;
    // na telefonie zakrywałyby linie, a ich nazwy stoją w krokach pod mózgiem
    if (W < 600) { for (const z of Z) z.e.hidden = true; return; }
    for (const z of Z) {
      const [x, y] = naEkran(new THREE.Vector3(Math.abs(z.p[0]) * st, z.p[1], z.p[2])), w = z.e.offsetWidth / 2, bok = w + 9;
      const m = [[zew * bok, 0], [zew * bok, -24], [-zew * bok, 0], [0, -20], [-zew * bok, -24], [0, -44], [0, -68]].map(([a, b]) => [x + a, y + b])
        .find(([a, b]) => a - w > l && a + w < W - p && b > g + 8 && !zaj.some(([c, d2, cw, ch]) => Math.abs(c - a) < cw + w + 2 && Math.abs(d2 - b) < ch + 12));
      z.e.hidden = !m; if (!m) continue;
      zaj.push([m[0], m[1], w, 11]); z.e.style.left = x0 + m[0] + 'px'; z.e.style.top = y0 + m[1] + 'px';
    }
  };
}
