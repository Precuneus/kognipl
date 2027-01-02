// Podpisy, które trzymają się mózgu, kiedy się obraca: przód, tył, lewa i prawa (przegląd 2026-12-31: po obrocie nic na nim nie mówiło, gdzie jest
// przód ani lewa strona; jego słowa: *add them*).
import * as THREE from 'three';

const KIERUNKI = [['przód', [0, 1, 0]], ['tył', [0, -1, 0]], ['lewa', [-1, 0, 0]], ['prawa', [1, 0, 0]]];
// środek i półosie mózgu w milimetrach: z nich bierze się jego obrys w każdym kierunku ekranu
const SR = new THREE.Vector3(0, -17, 5), POL = [70, 90, 66];

export function podpisy({ el, scena, camera, ramka, pola, kierunki }) {
  const pudlo = document.createElement('div'); pudlo.className = 'at-3d-podpisy'; pudlo.setAttribute('aria-hidden', 'true');
  el.appendChild(pudlo);
  const tag = (t, k) => { const e = document.createElement('span'); e.className = k; e.textContent = t; e.hidden = true; pudlo.appendChild(e); return e; };
  const K = KIERUNKI.map(([t, os]) => ({ t, e: tag(t, 'at-3d-kier'), os: new THREE.Vector3(...os) }));
  const v = new THREE.Vector3(), oko = new THREE.Vector3(), wPrawo = new THREE.Vector3(), wGore = new THREE.Vector3(), q3 = new THREE.Vector3();
  // wymiary strony czyta się raz na początku klatki, przed pierwszym zapisem: pytane między zapisami kazały ją układać za każdym razem od nowa (pomiar 2027-01-02)
  let W = 0, H = 0, x0 = 0, y0 = 0;
  const naEkran = (q) => { v.copy(q).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  const stawK = (k) => { k.e.style.left = x0 + k.x + 'px'; k.e.style.top = y0 + k.y + 'px'; };
  const szer = (k) => { const s = (k.szer = k.szer || {}), n = k.e.textContent; if (!s[n]) s[n] = k.e.offsetWidth; return s[n]; };
  // wołane po każdej narysowanej klatce
  return () => {
    const tak = kierunki(); W = scena.clientWidth; H = scena.clientHeight; x0 = scena.offsetLeft; y0 = scena.offsetTop;
    pudlo.hidden = !tak; if (pudlo.hidden || !W || !H) return;
    const [g, p, d, l] = ramka(), boki = pola();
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
      const [x, y] = naEkran(q3.multiplyScalar(Math.hypot(POL[0] * q3.x, POL[1] * q3.y, POL[2] * q3.z) + 14).add(SR)), w = szer(k) / 2 + 6;
      k.x = Math.max(l + w, Math.min(W - p - w, x)); k.y = Math.max(g + 14, Math.min(H - d - 14, y)); k.w = w;
      // pole wybranych i pole suwaków leżą na scenie, więc podpis staje nad nimi
      for (const [a, b, c, e2] of boki) if (k.x + w > a - x0 && k.x - w < c - x0 && k.y + 12 > b - y0 && k.y - 12 < e2 - y0) k.y = b - y0 - 16;
      const obok = Math.hypot(k.x - x, k.y - y) > 24, nz = !obok ? k.t : Math.abs(ex) > Math.abs(ey) ? (ex < 0 ? '← ' + k.t : k.t + ' →') : (ey > 0 ? '↑ ' : '↓ ') + k.t;
      if (k.e.textContent !== nz) k.e.textContent = nz;
      stawK(k);
    }
  };
}
