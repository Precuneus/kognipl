// Widok Porównanie: na ścianie cięcia leżą dwa obrazy naraz, a krawędź między nimi się przeciąga. Przed krawędzią (na ścianie czołowej
// po lewej stronie mózgu) stoi MRI, za nią (po prawej) mózg z BigBrain. Krawędź jest płaszczyzną w mózgu, w milimetrach Atlasu: jedna
// wspólna dla ścian strzałkowych i poziomych (oś przód–tył), druga dla czołowych (oś lewa–prawa), więc obraca się razem z mózgiem
// i w tym samym miejscu przecina płaskie przekroje obok. Kreskę rysuje shader ściany, a uchwyt i nazwy obrazów kładzie ten plik.
import * as THREE from 'three';
import { KRAW } from './tkanka.js';

const NAZWY = { mri: 'MRI', anatomia: 'anatomia' };
const mm = (v) => (Math.round(v) < 0 ? '−' : '') + Math.abs(Math.round(v)) + ' mm';

// materiał ściany z dwoma obrazami: kreska ma tyle samo pikseli przy każdym przybliżeniu
const uK = { y: { value: KRAW.y }, x: { value: KRAW.x } };
export function materialPary(tx, tx2, os) {
  const ty = os === 'y' ? 'x' : 'y';
  const m = new THREE.MeshBasicMaterial({ map: tx, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.uniforms.map2 = { value: tx2 }; s.uniforms.uK = uK[ty]; s.uniforms.uZl = { value: new THREE.Color('#f0c060') };
    s.vertexShader = 'varying float vK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vK = position.' + ty + ';');
    s.fragmentShader = 'uniform sampler2D map2; uniform float uK; uniform vec3 uZl; varying float vK;\n' + s.fragmentShader.replace('#include <map_fragment>',
      '  vec4 b1 = texture2D(map, vMapUv), b2 = texture2D(map2, vMapUv);\n  float dK = ' + (ty === 'y' ? 'vK - uK' : 'uK - vK') + ';\n'
      + '  diffuseColor *= dK > 0.0 ? b1 : b2;\n  diffuseColor = mix(diffuseColor, vec4(uZl, 0.95), 1.0 - smoothstep(0.7, 1.5, abs(dK) / max(fwidth(vK), 1e-5)));');
  };
  m.customProgramCacheKey = () => 'para-' + ty;
  return m;
}

export function krawedz({ el, scena, camera, siatka, rysuj }) {
  const w = document.createElement('div');
  w.className = 'at-kraw'; w.hidden = true;
  w.innerHTML = '<div class="at-kraw-pas"></div><button type="button" class="at-kraw-g" role="slider" aria-label="Krawędź między MRI a anatomią"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4 2.5 8 6 12M10 4l3.5 4L10 12"/></svg></button>'
    + '<span class="at-kraw-n" aria-hidden="true">' + NAZWY.mri + '</span><span class="at-kraw-n" aria-hidden="true">' + NAZWY.anatomia + '</span>';
  el.append(w);
  const [pas, g, nA, nB] = w.children;
  const ray = new THREE.Raycaster(), pl = new THREE.Plane(), q = new THREE.Vector3(), n = new THREE.Vector3(), P = new THREE.Vector2();
  let L = null, ktora = '', dol = 0, chwyt = null, znak = 1;
  const rzut = (p) => { q.set(p[0], p[1], p[2]).project(camera); return [(q.x + 1) / 2 * scena.clientWidth + scena.offsetLeft, (1 - q.y) / 2 * scena.clientHeight + scena.offsetTop]; };
  const NR = { x: 0, y: 1, z: 2 };
  // ściana, którą widać najlepiej: zwrócona do kamery i największa na ekranie; poprzednia zostaje, póki inna nie jest wyraźnie lepsza
  function wybierz(lico) {
    let naj = null, ile = 0;
    for (const id in lico) {
      const f = lico[id].ramy, os = id[0], a = NR[os], sr = f[0].map((v, i) => (v + f[1][i]) / 2);
      n.set(0, 0, 0).setComponent(a, id[1] === '0' ? -1 : 1);
      q.set(camera.position.x - sr[0], camera.position.y - sr[1], camera.position.z - sr[2]);
      const d = q.length(), cos = q.dot(n) / d;
      if (cos < 0.12) continue;
      const pole = f[1].reduce((s, v, i) => (i === a ? s : s * (v - f[0][i])), 1) * cos / (d * d) * (id === ktora ? 1.25 : 1);
      if (pole > ile) { ile = pole; naj = id; }
    }
    return naj;
  }
  // Porównanie zaczyna się od dwóch obrazów na każdej ścianie: krawędź, która wypadła poza to, co zostało po cięciu, albo przy samym
  // jego brzegu, staje w połowie ściany (przegląd 2026-12-30: przy cięciach startowych cała strona MRI była odcięta)
  let swieze = true;
  function naSrodek(lico) {
    let ruch = false;
    for (const ty of ['y', 'x']) {
      const id = Object.keys(lico).find((i) => (i[0] === 'y' ? 'x' : 'y') === ty);
      if (!id) continue;
      const [lo, hi] = lico[id].ramy, a = NR[ty], sz = hi[a] - lo[a];
      if (KRAW[ty] < lo[a] + 0.2 * sz || KRAW[ty] > hi[a] - 0.2 * sz) { KRAW[ty] = (lo[a] + hi[a]) / 2; uK[ty].value = KRAW[ty]; ruch = true; }
    }
    if (ruch) setTimeout(() => { rysuj(); siatka.dispatchEvent(new CustomEvent('atlas-kraw', { detail: { koniec: true } })); }, 0);
  }
  function uloz(lico, para) {
    const id = para ? wybierz(lico) : null;
    if (!para) swieze = true;
    if (!id) { w.hidden = true; L = null; ktora = ''; return; }
    if (swieze) { swieze = false; naSrodek(lico); }
    if (id !== ktora) { ktora = id; dol = 0; }
    const os = id[0], ty = os === 'y' ? 'x' : 'y', wzd = os === 'z' ? 'x' : 'z', [lo, hi] = lico[id].ramy;
    const a = NR[ty], b = NR[wzd];
    L = { id, os, ty, a, lo: lo[a], hi: hi[a], v: lo[NR[os]] };
    const k = Math.max(L.lo, Math.min(L.hi, KRAW[ty]));
    const p = (t, u) => { const c = lo.slice(); c[a] = t; c[b] = u; return rzut(c); };
    let e = [p(k, lo[b]), p(k, hi[b])];
    // uchwyt trzyma się górnego końca kreski, a nazwy dolnego brzegu ściany; końce zamieniają się dopiero, gdy drugi jest wyraźnie wyżej
    if (!dol) dol = e[0][1] > e[1][1] ? 1 : 2;
    else if (Math.abs(e[0][1] - e[1][1]) > 40) dol = e[0][1] > e[1][1] ? 1 : 2;
    const [G, D] = dol === 1 ? [e[1], e[0]] : e, u = dol === 1 ? lo[b] : hi[b];
    const dl = Math.hypot(D[0] - G[0], D[1] - G[1]) || 1, kx = (D[0] - G[0]) / dl, ky = (D[1] - G[1]) / dl;
    pas.style.height = dl.toFixed(1) + 'px';
    pas.style.transform = 'translate(' + G[0].toFixed(1) + 'px,' + G[1].toFixed(1) + 'px) rotate(' + (Math.atan2(ky, kx) - Math.PI / 2).toFixed(4) + 'rad) translateX(-50%)';
    const w0 = Math.min(18, dl / 2);
    g.style.transform = 'translate(' + (G[0] + kx * w0).toFixed(1) + 'px,' + (G[1] + ky * w0).toFixed(1) + 'px) translate(-50%,-50%)';
    // MRI stoi po stronie przodu (większe y), a na ścianie czołowej po lewej (mniejsze x)
    const zMri = ty === 'y' ? hi[a] : lo[a], zAn = ty === 'y' ? lo[a] : hi[a], A = p(zMri, u), B = p(zAn, u), wx = A[0] - B[0], wy = A[1] - B[1], ws = Math.hypot(wx, wy) || 1;
    znak = (ty === 'y' ? wx : -wx) >= 0 ? 1 : -1;
    const sz = L.hi - L.lo, naMri = Math.abs(zMri - k) / sz, naAn = Math.abs(zAn - k) / sz;
    // róg ściany bywa pod torem cięcia, więc nazwa zatrzymuje się nad dolnym torem i przed pionowym
    const widac = (t) => t && t.offsetHeight && getComputedStyle(t).visibility !== 'hidden', tY = el.querySelector('.at-cie-y'), tZ = el.querySelector('.at-cie-z');
    // pod sceną na komputerze stoi menu z wierszem nazwy, więc nazwy obrazów zatrzymują się nad nimi
    const dok = el.closest('.at-glowny') && el.closest('.at-glowny').querySelector('.at-dok'), nadMenu = widac(dok) ? dok.getBoundingClientRect().top - el.getBoundingClientRect().top - 40 : Infinity;
    const doln = Math.min(nadMenu, !widac(dok) && widac(tY) ? tY.offsetTop : scena.offsetTop + scena.clientHeight), praw = !widac(dok) && widac(tZ) && tZ.offsetLeft > scena.clientWidth / 2 ? tZ.offsetLeft : scena.offsetLeft + scena.clientWidth;
    [[nA, A, -1, naMri], [nB, B, 1, naAn]].forEach(([t, r, s0, ile]) => {
      // połowa węższa niż jej nazwa, na ścianie widzianej z boku, dostaje nazwę po zewnętrznej stronie rogu, żeby nie weszła na drugą
      const s = Math.hypot(r[0] - D[0], r[1] - D[1]) < t.offsetWidth + 20 ? -s0 : s0;
      const x = Math.max(scena.offsetLeft + t.offsetWidth / 2 + 6, Math.min(praw - t.offsetWidth / 2 - 4, r[0] + s * wx / ws * (t.offsetWidth / 2 + 7) - kx * 17)), y = Math.min(doln - 15, r[1] + s * wy / ws * (t.offsetWidth / 2 + 7) - ky * 17);
      t.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)';
      t.style.opacity = Math.max(0, Math.min(1, (ile - 0.06) / 0.1)).toFixed(2);
    });
    // wartość rośnie w prawo na ekranie, jak strzałki, a miejsce w mózgu mówi tekst
    g.setAttribute('aria-valuemin', 0); g.setAttribute('aria-valuemax', Math.round(sz)); g.setAttribute('aria-valuenow', Math.round(znak > 0 ? k - L.lo : L.hi - k));
    g.setAttribute('aria-valuetext', ty === 'y' ? 'y = ' + mm(k) + ', z przodu MRI, z tyłu anatomia' : 'x = ' + mm(k) + ', po lewej stronie mózgu MRI, po prawej anatomia');
    w.hidden = false;
  }
  const miejsce = (e) => {
    const r = scena.getBoundingClientRect();
    P.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(P, camera);
    n.set(0, 0, 0).setComponent(NR[L.os], 1); pl.set(n, -L.v);
    return ray.ray.intersectPlane(pl, q) ? q.getComponent(L.a) : null;
  };
  function ustaw(v, koniec) {
    if (!L) return;
    KRAW[L.ty] = Math.max(L.lo, Math.min(L.hi, v)); uK[L.ty].value = KRAW[L.ty];
    rysuj();
    siatka.dispatchEvent(new CustomEvent('atlas-kraw', { detail: { koniec: !!koniec } }));
  }
  for (const t of [pas, g]) {
    t.addEventListener('pointerdown', (e) => {
      if (e.button || !L) return;
      const v = miejsce(e); if (v === null) return;
      e.preventDefault(); g.focus({ preventScroll: true }); t.setPointerCapture(e.pointerId);
      chwyt = Math.max(L.lo, Math.min(L.hi, KRAW[L.ty])) - v; w.classList.add('at-kraw-ruch');
    });
    t.addEventListener('pointermove', (e) => { if (chwyt === null) return; const v = miejsce(e); if (v !== null) ustaw(v + chwyt); });
    const pusc = () => { if (chwyt === null) return; chwyt = null; w.classList.remove('at-kraw-ruch'); if (L) ustaw(KRAW[L.ty], true); };
    t.addEventListener('pointerup', pusc); t.addEventListener('pointercancel', pusc);
  }
  g.addEventListener('keydown', (e) => {
    if (!L) return;
    const o = e.shiftKey ? 10 : 2, k = Math.max(L.lo, Math.min(L.hi, KRAW[L.ty]));
    const v = { ArrowRight: k + znak * o, ArrowUp: k + znak * o, ArrowLeft: k - znak * o, ArrowDown: k - znak * o, Home: znak > 0 ? L.lo : L.hi, End: znak > 0 ? L.hi : L.lo }[e.key];
    if (v === undefined) return;
    e.preventDefault(); ustaw(v, true);
  });
  return uloz;
}
