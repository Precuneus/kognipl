// The brain of the Animacje films, one for all seven: its surface from kora.bin, its light, its regions and its fibres. A film keeps in its own page
// only what flows in it.
import * as THREE from 'three';
const clamp01 = (u) => Math.min(1, Math.max(0, u));

// kora.bin holds the left half as three closed surfaces, the hemisphere with its whole medial wall, the cerebellum and the brainstem; the right half is its
// mirror, as the atlas volume's is. Per vertex: the Allen code, the Yeo network, the body map, the part, the tissue and the shade.
export function czytajKore(buf) {
  const dv = new DataView(buf.buffer), nL = dv.getUint32(0, true), fL = dv.getUint32(4, true), nv = 2 * nL, nf = 2 * fL; let o = 8;
  const p16 = new Int16Array(buf.buffer.slice(o, o + nL * 6)); o += nL * 6; const iL = new Uint16Array(buf.buffer.slice(o, o + fL * 6)); o += fL * 6;
  const obie = () => { const a = new Uint8Array(nv); a.set(buf.subarray(o, o + nL), 0); a.copyWithin(nL, 0, nL); o += nL; return a; };
  const allen = obie(), siec = obie(), mapa = obie(), czesc = obie(), tkan = obie(), cien = obie();
  const pos = new Float32Array(nv * 3); for (let i = 0; i < nL; i++) for (let k = 0; k < 3; k++) { pos[i * 3 + k] = p16[i * 3 + k] / 10; pos[(i + nL) * 3 + k] = (k ? 1 : -1) * p16[i * 3 + k] / 10; }
  const ind = new Uint32Array(nf * 3); for (let t = 0; t < fL * 3; t += 3) { const [a, b, c] = [iL[t], iL[t + 1], iL[t + 2]]; ind.set([a, b, c], t); ind.set([a + nL, c + nL, b + nL], fL * 3 + t); }
  return { nL, nv, nf, iL, pos, ind, allen, siec, mapa, czesc, tkan, cien }; }

// the geometry, its folds and the attributes every film's shader reads; atr adds one to the whole surface and to its six parts
export function geometriaKory(K) { const { nv, nL, pos, ind } = K, geo = new THREE.BufferGeometry(), czesci = [];
  const atr = (n, a) => { geo.setAttribute(n, a); for (const g of czesci) g.setAttribute(n, a); return a; };
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(ind, 1)); geo.computeVertexNormals();
  // the folds, from the surface's own shape: a vertex above the mean of its neighbours is on the crown of a gyrus, one below it in a sulcus
  const nor = geo.attributes.normal.array, sx = new Float32Array(nv), sy = new Float32Array(nv), sz = new Float32Array(nv), ile = new Uint16Array(nv);
  for (let i = 0; i < ind.length; i += 3) for (let k = 0; k < 3; k++) { const a = ind[i + k], b = ind[i + (k + 1) % 3]; sx[a] += pos[b * 3]; sy[a] += pos[b * 3 + 1]; sz[a] += pos[b * 3 + 2]; ile[a]++; }
  let fa = new Float32Array(nv); for (let v = 0; v < nv; v++) { const n = ile[v] || 1; fa[v] = -((sx[v] / n - pos[v * 3]) * nor[v * 3] + (sy[v] / n - pos[v * 3 + 1]) * nor[v * 3 + 1] + (sz[v] / n - pos[v * 3 + 2]) * nor[v * 3 + 2]); }
  for (let r = 0; r < 5; r++) { const su = new Float32Array(nv); for (let i = 0; i < ind.length; i += 3) for (let k = 0; k < 3; k++) su[ind[i + k]] += fa[ind[i + (k + 1) % 3]];
    const nx = new Float32Array(nv); for (let v = 0; v < nv; v++) nx[v] = 0.5 * fa[v] + 0.5 * su[v] / (ile[v] || 1); fa = nx; }
  const srt = Float32Array.from(fa).sort(), q = (u) => srt[Math.floor(nv * u)], lo = q(0.5), hi = q(0.97), l2 = q(0.04), h2 = q(0.9), f2 = new Float32Array(nv * 2), ct = new Float32Array(nv * 2);
  for (let v = 0; v < nv; v++) { const kr = clamp01((fa[v] - l2) / (h2 - l2 || 1)); f2[v * 2] = clamp01((fa[v] - lo) / (hi - lo || 1)); f2[v * 2 + 1] = (0.42 + 0.58 * kr) * (0.24 + 0.76 * K.cien[v] / 255); if (K.czesc[v % K.nL] === 1) f2[v * 2 + 1] = 0.46 + 0.54 * f2[v * 2 + 1];   // the crowns, and the shade: how closed a place is, and how deep in its fold
    ct[v * 2] = K.czesc[v] + (v < nL ? 0 : 3); ct[v * 2 + 1] = K.tkan[v]; }
  atr('aFa', new THREE.BufferAttribute(f2, 2)); atr('aCT', new THREE.BufferAttribute(ct, 2));
  for (const n of ['aFok', 'aZl']) atr(n, new THREE.BufferAttribute(new Float32Array(nv), 1).setUsage(THREE.DynamicDrawUsage));
  return { geo, atr, czesci }; }

// what a shot asks of the brain: which of its six parts are present (0 hemisphere, 1 cerebellum, 2 brainstem on the left, 3 to 5 on the right), how solid each
// stands between glass and tissue, how far its regions rise, and the opening in the opercula over the insula
export const uniformyKory = () => ({ uCzA: { value: [1, 1, 1, 1, 1, 1] }, uCzS: { value: [0, 0, 0, 0, 0, 0] }, uPodn: { value: 1 }, uOkno: { value: 0 }, uUszA: { value: 0 }, uGl: { value: 330 } });

export const PODN = `uniform float uCzA[6]; uniform float uCzS[6]; uniform float uPodn; uniform float uUszA; attribute vec2 aCT; attribute float aFok; attribute float aZl; attribute float aUsz; varying float vUsz; varying float vCz; varying float vSol; varying float vTk; varying float vPart; varying vec3 vP;
    vec3 podnies(){ int cz = int(aCT.x + 0.5); vCz = uCzA[cz]; vSol = uCzS[cz]; vTk = aCT.y; vPart = mod(aCT.x + 0.5, 3.0); vP = position; vUsz = smoothstep(0.42, 0.66, aUsz)*uUszA; return position + normal*(uPodn*(1.1*smoothstep(0.42, 0.8, aFok) + 1.0*smoothstep(0.42, 0.8, aZl))*(1.0 - vUsz) - 3.4*vUsz); }`;   // a region in play rises, damaged tissue sinks
export const OKNO = `uniform float uOkno; varying float vCz; varying float vPart; varying vec3 vP;
    float okno(){ return uOkno < 0.001 || vPart > 1.0 || abs(vP.x) < 9.0 ? 9.0 : length(vec2((vP.y - 1.0)/40.0, (vP.z + 1.0)/29.0))/uOkno; }`;   // the opening over the insula, which the opercula cover

// one light for the cortex, the bodies in it and the figure: a warm key from the upper left that wraps round a form, the reddish light tissue lets through
// where the key ends, a cool fill, a warm light from behind on the rim, a moist sheen; what stands further is a little darker
export const SWIATLO = `uniform float uGl;
    vec3 swiatlo(vec3 alb, vec3 n, vec3 v, float ao, float zar){
      vec3 L1 = normalize(vec3(-0.46, 0.66, 0.60)); float d = dot(n, L1), w = clamp((d + 0.34)/1.34, 0.0, 1.0), key = w*w*(1.75 - 0.75*w), nd = max(dot(n, v), 0.0), rim = pow(1.0 - nd, 2.6);
      float fill = max(dot(n, normalize(vec3(0.85, -0.10, 0.38))), 0.0), tyl = max(dot(n, normalize(vec3(0.42, 0.55, -0.72))), 0.0), q = (d - 0.03)/0.27;
      vec3 c = alb*(vec3(0.175, 0.170, 0.172) + vec3(1.03, 0.97, 0.89)*1.16*key*mix(ao, 1.0, 0.22) + vec3(0.52, 0.58, 0.70)*0.24*fill)*mix(ao, 1.0, 0.34);
      c += alb*vec3(0.50, 0.17, 0.09)*0.30*exp(-q*q)*(0.35 + 0.65*ao);
      c += vec3(1.0, 0.955, 0.87)*(pow(max(dot(n, normalize(L1 + v)), 0.0), 42.0)*0.13 + pow(max(dot(n, normalize(L1 + v)), 0.0), 9.0)*0.045)*ao;
      c += vec3(1.0, 0.83, 0.56)*(0.55*tyl + 0.10)*rim*0.42*mix(ao, 1.0, 0.4);
      return c + alb*zar; }
    float dal(float z){ return mix(1.0, 0.74, smoothstep(uGl - 45.0, uGl + 105.0, z)); }`;
export const WERSJE = { drogi: '20261223c', postac: '20261222', szlaki: '20261222', myslenie: '20261222', wkladanie_ciala: '20261222', mowienie_ciala: '20261222' };   // a file whose content changed takes a new address, so no browser keeps the old one
export const USZKODZENIE = `vec3 uszkodzone(vec3 c, float us, vec3 p){ float z = 0.5 + 0.5*sin(p.x*1.9 + 2.0*sin(p.y*0.9))*sin(p.z*1.7 + 1.5*sin(p.x*0.7)); return mix(c, mix(vec3(0.40, 0.345, 0.345), vec3(0.58, 0.505, 0.475), z), us); }`;   // tissue lost to a stroke: dark, uneven, below the level of what is whole
export const ALBEDO = `vec3 tkanka(float t){ return mix(mix(vec3(0.70, 0.615, 0.515), vec3(0.96, 0.90, 0.79), smoothstep(0.3, 0.7, 1.0 - abs(t - 1.0))), vec3(0.56, 0.515, 0.48), smoothstep(1.35, 1.7, t)); }`;   // cortex, cut white matter, cut deep grey

const POSW = [new THREE.Vector3(34, -18, 16), new THREE.Vector3(26, -66, -36), new THREE.Vector3(6, -30, -34)];
const czysc = (rzad) => { const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)), new THREE.MeshBasicMaterial({ transparent: true, colorWrite: false, depthWrite: false, depthTest: false }));
  m.renderOrder = rzad; m.frustumCulled = false; m.onBeforeRender = (r) => { r.state.buffers.depth.setMask(true); r.clearDepth(); }; return m; };
// The brain on the scene. Each part goes in two passes, its depth alone and then its colour, from the far part to the near one, so a part shows its front surface
// and its far folds never lie over the near ones. Through thin tissue the regions are drawn once more, so one on the far side is still seen; then the depth is
// cleared, because the fibres and the bodies are read through the tissue. material: the film's own, with a uniform uSame that keeps the regions alone.
export function mozgNaScenie({ sB, camB, K, G, U, material, plaszczyzny }) { const { geo, czesci } = G, { nL, ind, czesc } = K, CZ = [];
  const glebia = new THREE.ShaderMaterial({ colorWrite: false, uniforms: U, clipping: !!plaszczyzny, clippingPlanes: plaszczyzny || null, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    vertexShader: `#include <clipping_planes_pars_vertex>\n${PODN}\nvoid main(){ vec4 mvPosition = modelViewMatrix*vec4(podnies(), 1.0);\n#include <clipping_planes_vertex>\ngl_Position = projectionMatrix*mvPosition; }`,
    fragmentShader: `#include <clipping_planes_pars_fragment>\n${OKNO}\nvoid main(){\n#include <clipping_planes_fragment>\nif (vCz < 0.02 || okno() < 1.0) discard; gl_FragColor = vec4(0.0); }` });
  // the inside of the hemisphere, seen through the opening: dark, warm, a wall behind what stands in it
  const wnetrze = new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, uniforms: U,
    vertexShader: `${PODN}\nattribute vec2 aFa; varying vec3 vN; varying float vF; void main(){ vN = normalMatrix*normal; vF = aFa.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(podnies(), 1.0); }`,
    fragmentShader: `${OKNO}\nvarying vec3 vN; varying float vF; void main(){ if (vCz < 0.02 || okno() < 1.0) discard; float k = max(dot(-normalize(vN), normalize(vec3(-0.3, 0.8, 0.5))), 0.0); gl_FragColor = vec4(vec3(0.20, 0.135, 0.105)*(0.30 + 0.75*k), min(1.0, uOkno*3.0)*vCz); }` });
  const il = [0, 0, 0, 0, 0, 0], ktora = (t) => czesc[ind[t]] + (ind[t] < nL ? 0 : 3); for (let t = 0; t < ind.length; t += 3) il[ktora(t)] += 3;
  const lst = il.map((n) => new Uint32Array(n)), k = il.map(() => 0); for (let t = 0; t < ind.length; t += 3) { const c = ktora(t); lst[c][k[c]++] = ind[t]; lst[c][k[c]++] = ind[t + 1]; lst[c][k[c]++] = ind[t + 2]; }
  lst.forEach((ix, c) => { const g = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(geo.attributes)) g.setAttribute(n, a); g.setIndex(new THREE.BufferAttribute(ix, 1)); czesci.push(g);
    const z = new THREE.Mesh(g, glebia), m = new THREE.Mesh(g, material), w = c % 3 === 0 ? new THREE.Mesh(g, wnetrze) : null; for (const x of [z, m, w]) if (x) { x.frustumCulled = false; sB.add(x); }
    const sr = POSW[c % 3].clone(); if (c < 3) sr.x *= -1; CZ.push({ z, m, w, sr }); });
  const laty = new THREE.Mesh(geo, material.clone()); laty.material.uniforms = { ...material.uniforms, uSame: { value: 1 } }; laty.material.clippingPlanes = plaszczyzny || null; laty.material.depthWrite = true; laty.renderOrder = 2.31; laty.frustumCulled = false; sB.add(laty);
  sB.add(czysc(2.3), czysc(2.35));
  return () => { const A = U.uCzA.value, S = U.uCzS.value; laty.visible = Math.min(A[0] > 0.02 ? S[0] : 1, A[3] > 0.02 ? S[3] : 1) < 0.7;
    CZ.map((c, i) => [c.sr.distanceTo(camB.position), i]).sort((a, b) => b[0] - a[0]).forEach(([, i], n) => { const c = CZ[i], w = A[i] > 0.02; c.z.visible = c.m.visible = w; c.z.renderOrder = 2 + n * 0.04; c.m.renderOrder = 2.02 + n * 0.04; if (c.w) { c.w.visible = w && U.uOkno.value > 0.001; c.w.renderOrder = 2.01 + n * 0.04; } });
    if (Math.min(A[0] > 0.02 ? S[0] : 1, A[3] > 0.02 ? S[3] : 1) < 0.3) for (const i of [2, 5]) { CZ[i].z.renderOrder = 2.32; CZ[i].m.renderOrder = 2.33; } }; }   // under glass hemispheres the brainstem is drawn after them, so the medulla never hangs in the air (an anatomist, 2026-12-23)

// a region is a field, one inside and zero outside, spread over the mesh once and kept, so its contour is even and it grows from its middle as it comes into play
export function polaRegionow(K, G) { const { nL, iL, czesc, tkan } = K; let SAS = null; const POLA = new Map(), PAM = {};
  const sasiedzi = () => SAS || (SAS = (() => { const off = new Uint32Array(nL + 1), m = iL.length; for (let t = 0; t < m; t++) off[iL[t] + 1]++; for (let i = 0; i < nL; i++) off[i + 1] += off[i];   // on a closed surface each edge leaves a vertex once, so the outgoing edges are its neighbours
    const nb = new Uint32Array(m), k = off.slice(0, nL); for (let t = 0; t < m; t += 3) for (let e = 0; e < 3; e++) nb[k[iL[t + e]]++] = iL[t + (e + 1) % 3]; return { off, nb }; })());
  const rozlej = (a, ile) => { const { off, nb } = sasiedzi(); let b = new Float32Array(nL); for (let it = 0; it < ile; it++) { for (let i = 0; i < nL; i++) { let s = a[i], n = 1; for (let j = off[i]; j < off[i + 1]; j++) { s += a[nb[j]]; n++; } b[i] = s / n; } const c = a; a = b; b = c; } return a; };
  const pole = (k, test) => { let a = POLA.get(k); if (a) return a; a = new Float32Array(nL); let ile = 0; for (let i = 0; i < nL; i++) if (czesc[i] === 0 && tkan[i] === 0 && test(i)) { a[i] = 1; ile++; } a = rozlej(a, ile < 500 ? 5 : 12); POLA.set(k, a); return a; };
  // lista: [key, test, how much on the left, how much on the right]
  const naPola = (atrybut, lista) => { const kl = lista.map((e) => e[0] + e[2].toFixed(2) + e[3].toFixed(2)).join('|'); if (PAM[atrybut] === kl) return; PAM[atrybut] = kl; const at = G.geo.attributes[atrybut], a = at.array; a.fill(0);
    for (const [k, test, l, r] of lista) { const f = pole(k, test); for (const [w, o] of [[l, 0], [r, nL]]) if (w > 0.01) for (let i = 0; i < nL; i++) { const v = f[i] * w; if (v > a[i + o]) a[i + o] = v; } } at.needsUpdate = true; };
  return { pole, naPola, rozlej }; }

// Fibres as soft ribbons: each segment of a line set turns to the viewer and keeps its width on the screen, bright along its middle, so a bundle has a body and
// the light running in it reads (before: lines one pixel wide). The line set's own shader goes on deciding the colour.
// a machine that cannot keep up gets a slightly softer picture and an even motion: when the frames of the last second took over 26 ms on average, the
// drawing's resolution steps down, never below one point a pixel, and it stays there
export function rownyRuch(rendery, rozmiar) { let n = 0, s = 0, ost = 0, pr = Math.min(2, devicePixelRatio || 1); const naj = Math.min(1, pr);
  return (now, rusza) => { const d = now - ost; ost = now; if (!rusza || d > 250 || document.hidden) { n = s = 0; return; } s += d; if (++n < 45) return; const sr = s / n; n = s = 0; if (sr > 26 && pr > naj) { pr = Math.max(naj, pr * 0.8); for (const r of rendery) r.setPixelRatio(pr); rozmiar(); } }; }
export const EKRAN = { uEkr: { value: new THREE.Vector2(1, 1) } };
export function wstegi(linie, szer = 1.5) { const g0 = linie.geometry, ix = g0.index.array, n = ix.length / 2, g = new THREE.BufferGeometry();
  for (const [nazwa, a] of Object.entries(g0.attributes)) { const s = a.itemSize, b = new Float32Array(n * 4 * s); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const z = ix[i * 2 + (k >> 1)]; for (let j = 0; j < s; j++) b[(i * 4 + k) * s + j] = a.array[z * s + j]; } g.setAttribute(nazwa, new THREE.BufferAttribute(b, s)); }
  const p = g0.attributes.position.array, dr = new Float32Array(n * 12), bk = new Float32Array(n * 8), I = new Uint32Array(n * 6);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) { const z = ix[i * 2 + 1 - (k >> 1)]; dr.set([p[z * 3], p[z * 3 + 1], p[z * 3 + 2]], (i * 4 + k) * 3); bk[(i * 4 + k) * 2] = k & 1 ? 1 : -1; bk[(i * 4 + k) * 2 + 1] = k < 2 ? 1 : -1; } I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6); }
  g.setAttribute('aDrugi', new THREE.BufferAttribute(dr, 3)); g.setAttribute('aBok', new THREE.BufferAttribute(bk, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
  const m = linie.material; m.uniforms = { ...m.uniforms, ...EKRAN, uSzer: { value: szer } }; m.side = THREE.DoubleSide;
  m.vertexShader = 'attribute vec3 aDrugi; attribute vec2 aBok; uniform vec2 uEkr; uniform float uSzer; varying float vBrzeg;\n' + m.vertexShader.replace(/\}\s*$/, `
    { vec4 p2 = projectionMatrix*modelViewMatrix*vec4(aDrugi, 1.0); vec2 a = gl_Position.xy/gl_Position.w*uEkr, b = p2.xy/p2.w*uEkr, k = b - a; float L = length(k); k = L > 1e-4 ? k/L : vec2(1.0, 0.0);
      gl_Position.xy += vec2(-k.y, k.x)*aBok.x*aBok.y*uSzer/uEkr*gl_Position.w; vBrzeg = aBok.x; } }`);
  m.fragmentShader = 'varying float vBrzeg;\n' + m.fragmentShader.replace(/\}\s*$/, ' { float pf = 1.0 - vBrzeg*vBrzeg; gl_FragColor *= pf*(0.45 + 0.55*pf); } }');
  const s = new THREE.Mesh(g, m); s.renderOrder = linie.renderOrder; s.frustumCulled = false; g0.dispose(); return s; }

// a body inside the brain, a nucleus or the insula: the cortex's light on a bone tone, tinted by the flow that reaches it
export const CIALO_V = 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalMatrix*normal; vV = -mv.xyz; gl_Position = projectionMatrix*mv; }';
export const normalnaV = 'vec3 n = normalize(vN), v = normalize(vV); if (dot(n, v) < 0.0) n = -n;';
// Programy karty graficznej kompilują się przed pierwszą klatką, a strona w tym czasie odpowiada na dotyk; wcześniej pierwsza klatka czekała na każdy z nich po kolei,
// na laptopie około 0,4 s (2027-01-01). pary: [renderer, scena, kamera]; po 2,5 s klatka rusza tak czy inaczej
export const poKompilacji = (pary) => Promise.race([Promise.all(pary.map(async ([r, s, k]) => r.compileAsync(s, k))), new Promise((ok) => setTimeout(ok, 2500))]).catch(() => {});
