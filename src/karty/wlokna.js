// Włókna w pliku i na ekranie, jedne dla Połączeń i Dróg (jego słowa, 2027-01-01: *make the fibers even more refined, better resolution and
// accuracy*; wcześniej 32 punkty na włókno bez względu na jego długość, więc długie ścinały zakręty do milimetra, i pięciokątne rurki).
// Plik: liczba punktów każdego włókna (uint8), potem pierwsze punkty wszystkich (int16 x, y, z, dziesiąte milimetra), pierwsze kroki (int8)
// i zmiany kroku od punktu do punktu (int8), oś po osi; punkt stoi co 1,7 mm. Pisze go `ksztalt.py` w potoku rysunków Atlasu.
// Wynik: L, punkty wszystkich włókien po kolei w milimetrach MNI, i od, numer pierwszego punktu każdego włókna
export function czytajWlokna(b, o, n) {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), od = new Uint32Array(n + 1);
  for (let i = 0; i < n; i++) od[i + 1] = od[i] + b[o + i];
  const L = new Float32Array(od[n] * 3), o1 = o + n, o2 = o1 + n * 6, ile = od[n] - 2 * n;
  let q = o2 + n * 3;
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) {
    let x = d.getInt16(o1 + (i * 3 + k) * 2, true), s = d.getInt8(o2 + i * 3 + k), w = od[i] * 3 + k; const z = od[i + 1] * 3;
    L[w] = x / 10; w += 3; x += s; L[w] = x / 10;
    for (w += 3; w < z; w += 3) { s += d.getInt8(q++); x += s; L[w] = x / 10; }
  }
  return { L, od, dalej: o2 + n * 3 + ile * 3 };
}

// Włókno jako wstęga zwrócona do oka, cieniowana jak walec: okrągła w każdym powiększeniu, a wierzchołków ma dwa na punkt zamiast pięciu.
// wl: lista włókien { L, od, p, t(u), k(u, c), s }, od to numer pierwszego punktu, u biegnie od 0 do 1 wzdłuż włókna, t to chwila, w której włókno
// do niego dorasta, k pisze jego barwę, a s, kiedy jest, to droga światła w milimetrach w pierwszym punkcie, liczona dalej wzdłuż włókna
export function wstegi(THREE, wl) {
  let np = 0; for (const w of wl) np += w.p;
  const ps = new Float32Array(np * 6), kr = new Int8Array(np * 8), at = new Float32Array(np * 2), as = new Float32Array(np * 2), co = new Uint8Array(np * 8), ix = new Uint32Array((np - wl.length) * 6), c3 = [1, 1, 1];
  let v = 0, q = 0;
  for (const { L, od, p, t, k, s: s0 = 0 } of wl) { let mm = s0; for (let j = 0; j < p; j++) {
    const o = (od + j) * 3;
    if (j) mm += Math.hypot(L[o] - L[o - 3], L[o + 1] - L[o - 2], L[o + 2] - L[o - 1]);
    const a = (od + Math.max(0, j - 1)) * 3, b = (od + Math.min(p - 1, j + 1)) * 3, u = j / (p - 1);
    const x = L[b] - L[a], y = L[b + 1] - L[a + 1], z = L[b + 2] - L[a + 2], dl = 127 / (Math.hypot(x, y, z) || 1), cz = t(u); k(u, c3);
    for (let s = 0; s < 2; s++) {
      const w = v + s; ps[w * 3] = L[o]; ps[w * 3 + 1] = L[o + 1]; ps[w * 3 + 2] = L[o + 2];
      kr[w * 4] = x * dl; kr[w * 4 + 1] = y * dl; kr[w * 4 + 2] = z * dl; kr[w * 4 + 3] = s ? 127 : -127; at[w] = cz; as[w] = mm;
      for (let c = 0; c < 3; c++) co[w * 4 + c] = Math.max(0, Math.min(255, Math.round(c3[c] * 255))); co[w * 4 + 3] = 255;
    }
    if (j < p - 1) { ix[q++] = v; ix[q++] = v + 1; ix[q++] = v + 2; ix[q++] = v + 1; ix[q++] = v + 3; ix[q++] = v + 2; }
    v += 2;
  } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(ps, 3)); g.setAttribute('aK', new THREE.BufferAttribute(kr, 4, true)); g.setAttribute('aT', new THREE.BufferAttribute(at, 1)); g.setAttribute('aS', new THREE.BufferAttribute(as, 1)); g.setAttribute('color', new THREE.BufferAttribute(co, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1));; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -18, 8), 130);   // cały mózg; liczona z punktów kosztowała przy każdej siatce
  return g;
}
// W: { r, matowe, swiatlo }; uPx: pół najmniejszej szerokości na ekranie, w milimetrach na milimetr odległości, żeby cienkie włókno nie rwało się na
// piksele. Ku brzegom wstęga ciemnieje, więc sąsiednie włókna odcinają się od siebie. uMoc i uS: światło, które biegnie włóknem w stronę, w którą
// droga przewodzi, jego siła od 0 do 1 i przebyta droga w milimetrach; bez niego włókno świeci równo
const ZERO = { value: 0 };
export function matWstegi(THREE, kolor, W, uCzas, uPx, uMoc = ZERO, uS = ZERO) {
  const m = new THREE.MeshStandardMaterial({ color: kolor, vertexColors: true, roughness: W.matowe, metalness: 0, side: THREE.DoubleSide }); m.forceSinglePass = true;
  // bez mieszania barw, żeby włókno pewne i blade, które prześwituje, szły jednym programem karty graficznej: osobny powstawał dopiero pod palcem
  m.blending = THREE.NoBlending;
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = uCzas; s.uniforms.uR = { value: W.r }; s.uniforms.uSw = { value: W.swiatlo }; s.uniforms.uPx = uPx; s.uniforms.uMoc = uMoc; s.uniforms.uS = uS;
    s.vertexShader = 'attribute float aT; attribute float aS; attribute vec4 aK; varying float vS; uniform float uR; uniform float uPx; varying float vT; varying float vX; varying vec3 vBok; varying vec3 vKu;\n' + s.vertexShader.replace('#include <project_vertex>',
      'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0); vec3 wt = normalize((modelViewMatrix * vec4(aK.xyz, 0.0)).xyz), wb = cross(wt, normalize(-mvPosition.xyz));\n'
      + '  float wl = length(wb); wb = wl > 0.001 ? wb / wl : vec3(1.0, 0.0, 0.0); vX = aK.w; vBok = wb; vKu = cross(wb, wt); vT = aT; vS = aS;\n'
      + '  mvPosition.xyz += wb * aK.w * max(uR, uPx * -mvPosition.z); gl_Position = projectionMatrix * mvPosition;');
    s.fragmentShader = 'uniform float uT; uniform float uSw; uniform float uMoc; uniform float uS; varying float vS; varying float vT; varying float vX; varying vec3 vBok; varying vec3 vKu;\n' + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', 'if (vT > uT) discard;\n  float wx = clamp(vX, -1.0, 1.0), wz = sqrt(1.0 - wx * wx), fz = fract((vS - uS) / 48.0), pu = uMoc * (fz < 0.8 ? pow(fz / 0.8, 5.0) : 1.0 - smoothstep(0.8, 1.0, fz));\n#include <clipping_planes_fragment>')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.38 * uMoc), vec3(1.0, 0.95, 0.84), 0.75 * pu) * mix(1.0, wz, 0.55);')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(normalize(vBok) * wx + normalize(vKu) * wz); vec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * (uSw + 0.9 * pu + 0.7 * clamp(1.0 - (uT - vT) / 0.2, 0.0, 1.0) * step(uT, 8.0));');
  };
  m.customProgramCacheKey = () => 'wstegi-2'; return m;
}
