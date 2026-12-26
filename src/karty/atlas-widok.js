// Dwie rzeczy, których potrzebuje mózg Atlasu w 3D, kiedy ktoś coś w nim wybiera albo dopiero na niego patrzy (audyt 2026-12-26).
import * as THREE from 'three';

// Strona, od której widać zaznaczenie. Zaznaczona z listy albo z linku sieć limbiczna i wzrokowa leżały po stronie, której widok startowy nie
// pokazuje, więc mózg stał prawie cały szary. Każdy kierunek dostaje sumę tego, ile zaznaczonej powierzchni lewej półkuli zwraca się ku niemu;
// przód mózgu zostaje przy tym po lewej, więc kierunki czytelnika się nie odwracają. Widok startowy wygrywa, póki pokazuje dość dużo.
export function stronaZaznaczenia({ pos, nrm, ile, start }) {
  const KIERUNKI = [];
  for (let a = -75; a <= 75; a += 15) for (let w = -60; w <= 45; w += 15) {
    const A = (a * Math.PI) / 180, V = (w * Math.PI) / 180;
    KIERUNKI.push(new THREE.Vector3(-Math.cos(A) * Math.cos(V), Math.sin(A) * Math.cos(V), Math.sin(V)));
  }
  const DOSC = 0.55;
  return (swieci, teraz) => {
    const pkt = [];
    for (let i = 0; i < ile; i += 6) if (pos[i * 3] < 0 && swieci(i)) pkt.push(i);
    if (pkt.length < 20) return null;
    const widac = (k) => { let s = 0; for (const i of pkt) s += Math.max(0, nrm[i * 3] * k.x + nrm[i * 3 + 1] * k.y + nrm[i * 3 + 2] * k.z - 0.15); return s; };
    let naj = start, ocena = 0, pelna = 0;
    for (const k of KIERUNKI) { const s = widac(k), o = s * (0.75 + 0.25 * k.dot(start)); if (s > pelna) pelna = s; if (o > ocena) { ocena = o; naj = k; } }
    if (widac(start) >= DOSC * pelna) return start;
    return teraz && widac(teraz) >= DOSC * pelna ? teraz : naj;
  };
}

// Nazwy płatów na mózgu, póki żaden nie jest zaznaczony i nic go nie tnie (audyt 2026-12-26: gość z Google widział barwy bez jednej nazwy).
// Miejsce nazwy to punkt powierzchni najbliżej środka tego, co z płata widać; promień z kamery sprawdza, czy nic go nie zasłania, więc płat
// wyspowy i limbiczny, schowane pod innymi, nazwy z zewnątrz nie dostają. W ruchu nazwa idzie za swoim punktem, a nowe miejsce wybiera, kiedy mózg stanie.
export function nazwyPlatow({ el, scena, camera, kora, pos, nrm, ile, plat, PLATY, widoczne }) {
  const pudlo = document.createElement('div'); pudlo.className = 'at-3d-platy'; pudlo.setAttribute('aria-hidden', 'true'); el.appendChild(pudlo);
  const T = PLATY.map((p) => { const e = document.createElement('span'); e.className = 'at-3d-plat'; e.textContent = p.replace(/^płat /, ''); e.hidden = true; pudlo.appendChild(e); return { p, e, i: -1 }; });
  const numer = new Int8Array(ile); for (let i = 0; i < ile; i++) numer[i] = PLATY.indexOf(plat(i));
  const v = new THREE.Vector3(), k = new THREE.Vector3(), promien = new THREE.Raycaster();
  let czas = 0, stoi = '';
  const naEkran = (i) => { v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).project(camera); return [((v.x + 1) / 2) * scena.clientWidth, ((1 - v.y) / 2) * scena.clientHeight]; };
  const poloz = () => { const x0 = scena.offsetLeft, y0 = scena.offsetTop; for (const t of T) if (t.i >= 0) { const [x, y] = naEkran(t.i); t.e.style.left = x0 + x + 'px'; t.e.style.top = y0 + y + 'px'; } };
  function wybierz() {
    if (!widoczne()) return;
    const L = Math.sign(camera.position.x) || -1;
    for (const [j, t] of T.entries()) {
      let sx = 0, sy = 0, n = 0; const lista = [];
      for (let i = 0; i < ile; i += 5) {
        if (numer[i] !== j || pos[i * 3] * L < 0) continue;
        k.set(camera.position.x - pos[i * 3], camera.position.y - pos[i * 3 + 1], camera.position.z - pos[i * 3 + 2]).normalize();
        if (nrm[i * 3] * k.x + nrm[i * 3 + 1] * k.y + nrm[i * 3 + 2] * k.z < 0.3) continue;
        const [x, y] = naEkran(i); sx += x; sy += y; n++; lista.push([i, x, y]);
      }
      t.i = -1;
      if (n > 25) {
        const cx = sx / n, cy = sy / n; lista.sort((a, b) => (a[1] - cx) ** 2 + (a[2] - cy) ** 2 - (b[1] - cx) ** 2 - (b[2] - cy) ** 2);
        // kilka kandydatów, bo najbliższy środka może leżeć w bruździe
        for (const [i] of lista.slice(0, 40).filter((_, q) => q % 8 === 0)) {
          v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); const d = v.distanceTo(camera.position);
          promien.set(camera.position, v.clone().sub(camera.position).normalize());
          const h = promien.intersectObject(kora, false)[0];
          if (h && h.distance > d - 3) { t.i = i; break; }
        }
      }
      t.e.hidden = t.i < 0;
    }
    poloz();
  }
  // wołane po każdej narysowanej klatce
  return () => {
    const tak = widoczne(); pudlo.hidden = !tak; if (!tak) { stoi = ''; clearTimeout(czas); return; }
    const teraz = camera.matrixWorld.elements.map((x) => x.toFixed(2)).join() + scena.clientWidth;
    if (teraz === stoi) return;
    const pierwszy = !stoi; stoi = teraz; poloz(); clearTimeout(czas); czas = setTimeout(wybierz, pierwszy ? 0 : 160);
  };
}
