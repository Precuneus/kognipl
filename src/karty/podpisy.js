// Podpisy, które trzymają się mózgu, kiedy się obraca: przód, tył, lewa i prawa (przegląd 2026-12-31: po obrocie nic na nim nie mówiło, gdzie jest
// przód ani lewa strona; jego słowa: *add them*) i przystanki narysowanej pętli, każdy z cienką linią do swojego miejsca.
import * as THREE from 'three';
import { BARWA_POSREDNIEJ, TRASY } from './petla.js';

const KIERUNKI = [['przód', [0, 1, 0]], ['tył', [0, -1, 0]], ['lewa', [-1, 0, 0]], ['prawa', [1, 0, 0]]];
// środek i półosie mózgu w milimetrach: z nich bierze się jego obrys w każdym kierunku ekranu
const SR = new THREE.Vector3(0, -17, 5), POL = [70, 90, 66];

export function podpisy({ el, scena, camera, przystanki, zrodla, ramka, pola, kierunki, petla, teraz }) {
  const pudlo = document.createElement('div'); pudlo.className = 'at-3d-podpisy'; pudlo.setAttribute('aria-hidden', 'true');
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); pudlo.appendChild(svg); el.appendChild(pudlo);
  const tag = (t, k) => { const e = document.createElement('span'); e.className = k; e.textContent = t; e.hidden = true; pudlo.appendChild(e); return e; };
  const K = KIERUNKI.map(([t, os]) => ({ t, e: tag(t, 'at-3d-kier'), os: new THREE.Vector3(...os) }));
  const S = przystanki.map((x) => { const l = document.createElementNS(NS, 'line'), o = document.createElementNS(NS, 'circle'); o.setAttribute('r', '3'); svg.append(l, o); const e = tag(x.n, 'at-3d-plat at-3d-stop'), c = document.createElement('small'); c.textContent = x.co; if (x.druga) c.style.color = BARWA_POSREDNIEJ; e.appendChild(c); const slowa = [{ c, co: x.co, b: x.pb, p: x.pp }]; if (x.co2) { const c2 = document.createElement('small'); c.className = 'at-3d-bezp'; c2.textContent = x.co2; c2.style.color = BARWA_POSREDNIEJ; e.appendChild(c2); slowa.push({ c: c2, co: x.co2, p: x.pp2 }); } return { e, l, o, p: x.p, slowa }; });
  const Z = zrodla.map((x) => ({ e: tag(x.n, 'at-3d-kier at-3d-zrodlo'), p: x.p }));
  const v = new THREE.Vector3(), oko = new THREE.Vector3(), wPrawo = new THREE.Vector3(), wGore = new THREE.Vector3(), q3 = new THREE.Vector3();
  const naEkran = (q) => { v.copy(q).project(camera); return [(v.x + 1) / 2 * scena.clientWidth, (1 - v.y) / 2 * scena.clientHeight]; };
  const stawK = (k) => { k.e.style.left = scena.offsetLeft + k.x + 'px'; k.e.style.top = scena.offsetTop + k.y + 'px'; };
  let ostatni = '', zmierzone = false;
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
    // podpis mówi, co jego przystanek robi na trasie, którą teraz idzie światło; szerokość ma od razu na najdłuższe słowa, więc nic nie skacze
    const pt = teraz(), kl = pt.trasa + pt.krok;
    if (!zmierzone && S[0].e.offsetWidth) { zmierzone = true; for (const q of S.flatMap((s) => s.slowa)) if (q.b || q.p) { let w = 0; for (const t of [q.co, q.b, q.p]) if (t) { q.c.textContent = t; w = Math.max(w, q.c.offsetWidth); } q.c.textContent = q.co; if (w) q.c.style.minWidth = Math.ceil(w) + 'px'; } for (const t of T) { t.w = t.s.e.offsetWidth; t.h = t.s.e.offsetHeight; } }
    if (kl !== ostatni) {
      ostatni = kl; const A = TRASY[pt.trasa];
      S.forEach((s, i) => {
        const nr = A ? A.kroki.findIndex((q) => q.o === i) : -1, juz = nr >= 0 && nr <= pt.krok;
        for (const q of s.slowa) { const t = (juz && q[pt.trasa]) || q.co; if (q.c.textContent !== t) q.c.textContent = t; }
        s.e.classList.toggle('at-3d-teraz', A ? nr === pt.krok : false); s.e.classList.toggle('at-3d-obok', !!A && nr < 0); s.l.style.opacity = s.o.style.opacity = A && nr < 0 ? 0.35 : 1;
      });
    }
    // kora nad swoim miejscem, wzgórze nad swoim, a pozostałe głębokie przystanki, które leżą milimetry od siebie, wachlarzem: od zewnątrz dwa z boku,
    // jeden pod drugim, potem jeden pod spodem i jeden po drugiej stronie
    const skala = Math.hypot(T[1].x - T[3].x, T[1].y - T[3].y) / 24, r = Math.max(Math.min(120, W * 0.12), Math.min(W * 0.2, skala * 17)), kora = T[0], wz = T[T.length - 1], [mx] = naEkran(new THREE.Vector3(-Math.abs(wz.s.p[0]) * st, wz.s.p[1], wz.s.p[2])), obie = Math.abs(mx - wz.x) > 40, zew = mx < wz.x ? 1 : -1;
    const gl = T.slice(1, -1).sort((a, b) => (b.x - a.x) * zew), dol = Math.max(...gl.map((t) => t.y)), skraj = zew > 0 ? Math.max(...gl.map((t) => t.x)) : Math.min(...gl.map((t) => t.x)), rz = gl[0].h + 9;
    kora.tx = kora.x; kora.ty = kora.y - 46;
    gl[0].tx = skraj + zew * (r + gl[0].w / 2); gl[0].ty = gl[0].y - 6;
    gl[1].tx = skraj + zew * (r * 0.8 + gl[1].w / 2); gl[1].ty = Math.max(gl[0].ty + rz, dol + 6);
    gl[2].tx = gl[2].x + zew * (30 + gl[2].w / 4); gl[2].ty = Math.max(gl[1].ty + rz, dol + r * 0.8);
    // z przodu i z tyłu widać obie półkule, więc środek między nimi jest wolny: wzgórze staje nad nim, a ostatni przystanek pod nim
    const sr = obie ? (mx + wz.x) / 2 : wz.x;
    gl[3].tx = obie ? sr - zew * (gl[3].w / 2 - 20) : gl[3].x - zew * (r + gl[3].w / 2); gl[3].ty = obie ? dol + r * 0.5 : gl[3].y + 20;
    wz.tx = obie ? sr : wz.x - zew * (r * 0.7 + wz.w / 2); wz.ty = obie ? wz.y - r * 0.75 : wz.y - r * 0.5;
    // na wąskim ekranie ostatni przystanek staje w jednym rzędzie z zewnętrzną częścią gałki bladej, po drugiej stronie
    if (W < 600) { gl[3].tx = zew > 0 ? 0 : W; gl[3].ty = gl[1].ty; }
    for (const t of T) t.tx = Math.max(l + t.w / 2 + 4, Math.min(W - p - t.w / 2 - 4, t.tx));
    for (let k = 0; k < 3; k++) for (const t of [...T].sort((a, b) => a.ty - b.ty)) for (const u of T) if (u !== t && u.ty >= t.ty && Math.abs(u.tx - t.tx) < (u.w + t.w) / 2 + 4 && u.ty - t.ty < (u.h + t.h) / 2 + 4) u.ty = t.ty + (u.h + t.h) / 2 + 5;
    const boki = pola();
    for (const t of T) {
      // podpis nie wchodzi pod pole wybranych ani pod suwaki
      for (const [a, b, c, d2] of boki) if (t.ty + t.h / 2 > b - y0 - 4 && t.ty - t.h / 2 < d2 - y0 && t.tx + t.w / 2 > a - x0 - 8 && t.tx - t.w / 2 < c - x0 + 8) t.tx = (a + c) / 2 - x0 > W / 2 ? a - x0 - t.w / 2 - 8 : c - x0 + t.w / 2 + 8;
      const tx = Math.max(l + t.w / 2 + 4, Math.min(W - p - t.w / 2 - 4, t.tx)), ty = Math.max(g + 14, Math.min(H - d - 14, t.ty));
      t.s.e.style.left = x0 + tx + 'px'; t.s.e.style.top = y0 + ty + 'px';
      t.ex = tx; t.ey = ty;
      t.s.l.setAttribute('x1', x0 + t.x); t.s.l.setAttribute('y1', y0 + t.y); t.s.l.setAttribute('x2', x0 + tx); t.s.l.setAttribute('y2', y0 + ty); t.s.o.setAttribute('cx', x0 + t.x); t.s.o.setAttribute('cy', y0 + t.y);
    }
    // podpis strony, na który wszedł przystanek, staje nad nim, a kiedy tam stoi następny, nad następnym
    for (const k of K) if (!k.e.hidden) for (let i = 0; i < 4; i++) { const t = T.find((q) => Math.abs(k.x - q.ex) < k.w + q.w / 2 && Math.abs(k.y - q.ey) < q.h / 2 + 13); if (!t) break; k.y = t.ey - t.h / 2 - 15; stawK(k); }
    // pozostałe źródła: nazwa obok końca linii, po zewnętrznej stronie, a gdy wchodzi na inny podpis, w pierwszym wolnym miejscu przy nim
    const zaj = T.map((t) => { const e = t.s.e; return [parseFloat(e.style.left) - x0, parseFloat(e.style.top) - y0, t.w / 2, t.h / 2]; });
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
