// The figure of the Animacje films: one closed body in the glass of the brain beside it, bending over the recorded skeleton, with the nerves lit inside it and
// the brain at its true scale in its head, so the two windows read as one person at two scales. The predicted limbs are the same body in the blue of
// predictions, seen where the body has not arrived yet (before: a stick skeleton in faint tubes, its prediction a second set of sticks).
import * as THREE from 'three';
import { SWIATLO, ALBEDO } from './film-mozg.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), NK = 13;
// the rest pose the body was built in: joints in centimetres
const R0 = { P: V(0, 0.2, 89.8), shC: V(0, -1.6, 138.9), head: V(0, -1.35, 160.75), neck: V(0, -1.5, 147.7) };
for (const [s, x] of [['R', 1], ['L', -1]]) Object.assign(R0, { ['hip' + s]: V(x * 16.4, 0.2, 89.8), ['kn' + s]: V(x * 16.8, 3.2, 48.35), ['an' + s]: V(x * 17.5, 0, 6.66), ['heel' + s]: V(x * 17.5, -6, 0.03), ['toe' + s]: V(x * 17.5, 19.5, 0.03), ['sh' + s]: V(x * 22, -1.6, 138.9), ['el' + s]: V(x * 41, -2.6, 112.6), ['ha' + s]: V(x * 57.8, 1.2, 94.8) });
const rama = (o, y, xh, sy, M) => { const Y = y.clone().normalize(), X = xh.clone().addScaledVector(Y, -xh.dot(Y)).normalize(), Z = X.clone().cross(Y); return M.makeBasis(X, Y.multiplyScalar(sy), Z).setPosition(o); };
const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), QK = new THREE.Quaternion(), QR = new THREE.Quaternion(), QP = new THREE.Quaternion(), JEDEN = V(1, 1, 1), T1 = V(), T2 = V();
const ODW = {};   // each bone's rest frame, inverted once
function kosci(p, W, spocz) {   // the matrix of each bone from the joints of a pose
  const ust = (i, M) => { if (spocz) { ODW[i] = M.clone().invert(); return; } W[i].multiplyMatrices(M, ODW[i]); };
  const tul = p.shC.clone().sub(p.P), sy = tul.length() / 49.13, xB = p.hipR.clone().sub(p.hipL), xK = p.shR.clone().sub(p.shL);
  ust(0, rama(p.P, tul, xB, sy, M1)); ust(1, rama(p.shC, tul, xK, 1, M1)); ust(2, rama(p.head, p.head.clone().sub(p.neck), xK, 1, M1));
  for (const [s, i] of [['R', 3], ['L', 6]]) { const u = p['kn' + s].clone().sub(p['hip' + s]), g = p['an' + s].clone().sub(p['kn' + s]);
    ust(i, rama(p['hip' + s], u, xB, u.length() / 41.56, M1)); ust(i + 1, rama(p['kn' + s], g, xB, g.length() / 41.82, M1)); ust(i + 2, rama(p['heel' + s], p['toe' + s].clone().sub(p['heel' + s]), xB, 1, M1)); }
  // an arm turns by the shortest way from its place on the chest, and the forearm from its place on the arm, so neither twists on itself
  rama(p.shC, tul, xK, 1, M2); QK.setFromRotationMatrix(M2); if (spocz) QR.copy(QK).invert(); QK.multiply(QR);
  for (const [s, i] of [['R', 9], ['L', 11]]) { const a = p['el' + s].clone().sub(p['sh' + s]), b = p['ha' + s].clone().sub(p['el' + s]), a0 = R0['el' + s].clone().sub(R0['sh' + s]), b0 = R0['ha' + s].clone().sub(R0['el' + s]);
    T1.copy(a0).normalize().applyQuaternion(QK); Q1.setFromUnitVectors(T1, T2.copy(a).normalize()).multiply(QK); if (spocz) Q1.identity(); ust(i, M1.compose(p['sh' + s], Q1, JEDEN)); QP.copy(Q1);
    T1.copy(b0).normalize().applyQuaternion(QP); Q1.setFromUnitVectors(T1, T2.copy(b).normalize()).multiply(QP); if (spocz) Q1.identity(); ust(i + 1, M1.compose(p['el' + s], Q1, JEDEN)); } }
kosci(R0, null, true);

// ---------- the hands ----------
// A palm and four fingers and a thumb as segments. A hand acts in its own frame: d along the palm, n out of the palm, tt from the little finger to the index. Free, it goes on in the
// forearm's line with the palm turned inward. On a thing it bends at the wrist to the thing's axis, and each joint closes until its finger touches the surface and stops there, so no
// finger passes through what it holds (his, 2026-12-23: "sometimes the hands cross the items").
export const PROMIEN = [2.1, 1.0, 0.82], KUBEK_R = 3.6, DRAZEK_R = 0.62;   // the radii of a palm's, a finger's first and its last segment; a mug's wall and a handle's bar
export const CHWYTY = { kubek: (sk = 1) => ({ D: 9.6, N: KUBEK_R * sk + PROMIEN[0] + 0.1 }), uchwyt: { D: 11.0, N: 3.3 } };
export function ramaDloni(f, os, s, pr, ile = 0) { const d = f.clone().addScaledVector(os, -f.dot(os)); if (d.lengthSq() < 1e-3) d.set(0, 1, 0).addScaledVector(os, -os.y); d.normalize(); if (pr && ile > 0) d.lerp(pr, ile).addScaledVector(os, -d.dot(os)).normalize();   // pr: the way the thing is reached, ile: how far the wrist bends to it
  const n = (s === 'R' ? os.clone().cross(d) : d.clone().cross(os)).normalize(), kat = Math.acos(Math.max(-1, Math.min(1, d.dot(f)))), MAX = 0.75; if (kat > MAX) { const q = f.clone().addScaledVector(d, -f.dot(d)); if (q.lengthSq() > 1e-6) { q.addScaledVector(n, -q.dot(n)); if (q.lengthSq() > 1e-6) d.multiplyScalar(Math.cos(kat - MAX)).addScaledVector(q.normalize(), Math.sin(kat - MAX)).normalize(); } }   // a wrist bends by about 45 degrees and no further, so on a high thing the hand slants along it
  return { d, n }; }
const wolna = (f, s) => { const n = V(s === 'R' ? -1 : 1, 0, 0); n.addScaledVector(f, -n.dot(f)); if (n.lengthSq() < 1e-4) n.set(0, 1, 0); return n.normalize(); };
// the arm that brings a grip's middle to a place: w how far the hand has turned to the thing's axis os; chw: how far along the palm and out of it the middle lies
export function ramie(sh, cel, s, w, chw, os, ik, przed, pr, ile) { let f = cel.clone().sub(sh).normalize(), el, W, R;
  for (let i = 0; i < 9; i++) { const nf = wolna(f, s); R = ramaDloni(f, os, s, pr, ile); W = cel.clone().addScaledVector(f, -chw.D * (1 - w)).addScaledVector(nf, -chw.N * (1 - w)).addScaledVector(R.d, -chw.D * w).addScaledVector(R.n, -chw.N * w); el = ik(W); f = W.clone().sub(el).normalize(); }
  const ha = el.clone().addScaledVector(f, Math.min(W.distanceTo(el), przed)); return { el, ha, d: R.d, n: R.n, w, M: cel.clone().add(ha).sub(W) }; }   // M: where the grip's middle comes to; past the arm's reach the hand falls short and the forearm keeps its length
const PQ = V(), PU = V();
const odOsi = (a, u, l, w) => { let m = 1e9; for (let i = 0; i <= 4; i++) { PQ.copy(a).addScaledVector(u, l * i / 4).sub(w.c); const z = PQ.dot(w.os); m = Math.min(m, Math.sqrt(Math.max(0, PQ.lengthSq() - z * z))); } return m; };
// a joint turns from an open angle toward the wanted one and stops where its segment touches the cylinder
function doDotyku(a, kier, l, r, od, doo, walec) { if (!walec) return doo; const R = walec.R + r, k = Math.sign(doo - od) || 1, wolny = (an) => odOsi(a, kier(an), l, walec) >= R; let x = od;
  if (!wolny(x)) { for (let i = 0; i < 40 && !wolny(x); i++) x -= 0.04 * k; return x; }
  while ((doo - x) * k > 0) { const y = k > 0 ? Math.min(doo, x + 0.05) : Math.max(doo, x - 0.05); if (!wolny(y)) { let p = x, q = y; for (let i = 0; i < 5; i++) { const m = (p + q) / 2; if (wolny(m)) p = m; else q = m; } return p; } x = y; } return doo; }
export function dlon(el, ha, s, a, o = {}) { const w = o.w ?? 0, f = ha.clone().sub(el).normalize(), n0 = wolna(f, s), d = o.d ? f.clone().lerp(o.d, w).normalize() : f, n = o.n ? n0.lerp(o.n, w) : n0; n.addScaledVector(d, -n.dot(d)).normalize();
  const tt = s === 'R' ? d.clone().cross(n) : n.clone().cross(d), L = [], kier = (an) => d.clone().multiplyScalar(Math.cos(an)).addScaledVector(n, Math.sin(an)), P = (x, t, y) => ha.clone().addScaledVector(d, x).addScaledVector(tt, t).addScaledVector(n, y), mix = (x, y) => x + (y - x) * w;
  const th = 0.08 + (1 - a), wal = w > 0.02 && o.walec ? o.walec : null, zam = Math.max(0, Math.min(1, (1 - a) / 0.75)); let tip = null;
  [[2.6, 4.2, 3.6], [0.9, 4.6, 4.0], [-0.9, 4.3, 3.7], [-2.5, 3.5, 3.0]].forEach(([t, l1, l2], i) => { const k = P(8.5, t, 0); let a1 = th, a2 = 2 * th;
    if (o.plaski) { const zw = o.plaski.palce > i ? 0 : 1; a1 = mix(a1, 0.06 + 0.9 * zw); a2 = mix(a2, 0.12 + 1.9 * zw); }
    if (wal) a1 = doDotyku(k, kier, l1, PROMIEN[1], -0.05, mix(a1, o.hak ? 0.62 : 1.5 * zam), wal);
    const j = k.clone().addScaledVector(kier(a1), l1); if (wal) a2 = doDotyku(j, kier, l2, PROMIEN[2], Math.min(a1, 0.6), mix(a2, o.hak ? 1.45 + 0.5 * zam : a1 + 1.5 * zam), wal);
    const e = j.clone().addScaledVector(kier(a2), l2); L.push([P(0, t * 0.5, 0), P(9.2, t, 0)], [k, j], [j, e]); if (i === 1) tip = e; });
  // the thumb: beside the index when the hand is free, round the near side of a mug, along the index on a handle, on the face of a flat thing
  const tb = P(2, 2.8, 0), td = d.clone().multiplyScalar(0.6).addScaledVector(tt, 0.55 * a + 0.1).addScaledVector(n, 0.35 + 0.5 * (1 - a)).normalize();
  let t1 = tb.clone().addScaledVector(td, 4.5), t2 = t1.clone().addScaledVector(td.clone().addScaledVector(n, 0.5 * (1 - a)).normalize(), 3.5);
  if (wal && !o.hak) { const f1 = doDotyku(tb, kier, 4.5, PROMIEN[1], 1.75, 1.6 - 1.5 * zam, wal), g1 = tb.clone().addScaledVector(kier(f1), 4.5), f2 = doDotyku(g1, kier, 3.5, PROMIEN[2], f1 + 0.35, f1 - 1.3 * zam, wal); t1.lerp(g1, w); t2.lerp(g1.clone().addScaledVector(kier(f2), 3.5), w); }
  if (o.hak) { t1.lerp(P(5.6, 4.2, 1.2), w); t2.lerp(P(8.9, 4.4, 2.2), w); }
  if (o.plaski) { const h = o.plaski.gora; t1.lerp(P(5.6, 2.4, 0.8 * h + 0.9), w); t2.lerp(P(8.8, 1.2, h + 0.85), w); }
  L.push([ha.clone(), tb], [tb, t1], [t1, t2], [ha.clone().addScaledVector(f, -2.4), ha.clone().addScaledVector(d, 1.8)]);   // the last one closes the bent wrist of the solid body
  return { L, tip, d, n, tt }; }

export function postacNaScenie(sF, buf) {
  const dv = new DataView(buf.buffer); let o = 0;
  const czytaj = () => { const n = dv.getUint32(o, true), f = dv.getUint32(o + 4, true); o += 8; const p16 = new Int16Array(buf.buffer.slice(o, o + n * 6)); o += n * 6; const bi = buf.slice(o, o + n * 4); o += n * 4; const bw = buf.slice(o, o + n * 4); o += n * 4; const ix = new Uint16Array(buf.buffer.slice(o, o + f * 6)); o += f * 6;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(p16, (v) => v / 100), 3)); g.setAttribute('aKo', new THREE.BufferAttribute(Float32Array.from(bi), 4)); g.setAttribute('aWa', new THREE.BufferAttribute(bw, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals(); return g; };
  const gC = czytaj(), gM = czytaj(), uGl = { value: 420 };
  const SK = `uniform mat4 uKo[${NK}]; attribute vec4 aKo; attribute vec4 aWa; mat4 kosc(){ return uKo[int(aKo.x + 0.5)]*aWa.x + uKo[int(aKo.y + 0.5)]*aWa.y + uKo[int(aKo.z + 0.5)]*aWa.z + uKo[int(aKo.w + 0.5)]*aWa.w; }`;
  // seen from its own eyes the body is dressed: a shirt, trousers and shoes, read off the bones a place hangs on in the resting pose; uRek: how far from the shoulder the sleeve ends
  const g3 = (v) => `vec3(${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)})`;
  const UBR = `float na(float a, float c){ return dot(step(vec4(a - 0.5), aKo)*step(aKo, vec4(c + 0.5)), aWa); }
    void ubranie(){ vec3 r = position.x > 0.0 ? ${g3(R0.shR.x > 0 ? R0.shR : R0.shL)} : ${g3(R0.shR.x > 0 ? R0.shL : R0.shR)}; vUb = vec3(na(3.0, 4.0) + na(6.0, 7.0) + na(0.0, 1.0)*smoothstep(97.0, 94.0, position.z), na(5.0, 5.0) + na(8.0, 8.0), na(2.0, 2.0)); vDl = length(position - r); }`;
  const VS = (sk) => `${sk ? SK : ''} varying vec3 vN; varying vec3 vV; varying vec3 vW; varying float vRam; varying vec3 vUb; varying float vDl; ${sk ? UBR : ''} void main(){ vRam = ${sk ? 'dot(step(vec4(8.5), aKo), aWa)' : '1.0'}; ${sk ? 'ubranie();' : 'vUb = vec3(0.0, 0.0, 1.0); vDl = 0.0;'} mat4 B = ${sk ? 'kosc()' : 'instanceMatrix'}; vec4 wP = B*vec4(position, 1.0); vW = wP.xyz; vec4 mv = modelViewMatrix*wP; vN = normalMatrix*mat3(B)*${sk ? 'normal' : '(normal/vec3(dot(B[0].xyz, B[0].xyz), dot(B[1].xyz, B[1].xyz), dot(B[2].xyz, B[2].xyz)))'}; vV = -mv.xyz; gl_Position = projectionMatrix*mv; }`;
  // seen from its own eyes the body is solid and has no head (uGlowa: the head's middle, w how much of it shows); uPelne turns the glass solid
  const GLOWA = 'uniform vec4 uGlowa; uniform vec2 uZa; varying vec3 vW; varying float vRam; float glowa(){ return mix(uGlowa.w, 1.0, smoothstep(mix(16.0, 6.0, vRam), mix(21.0, 10.0, vRam), length(vW - uGlowa.xyz)))*mix(1.0, max(smoothstep(uZa.x, uZa.x + 7.0, vW.y), smoothstep(0.35, 0.95, vRam))*smoothstep(34.0, 56.0, length(vW - uGlowa.xyz)), uZa.y); }';   // uZa: what lies behind this line, the person's own trunk, stays out of a view that leans over it; the arms (vRam) stay and fade out toward the shoulder, as at the edge of sight, so no cut shows
  const SZKLO = `${SWIATLO} ${GLOWA} uniform vec3 uKol; uniform float uCien; uniform float uMoc; uniform float uPelne; varying vec3 vN; varying vec3 vV; varying vec3 vUb; varying float vDl; uniform float uRek;
    void main(){ float gl = glowa(); if (gl < 0.02) discard; vec3 n = normalize(vN), v = normalize(vV); if (dot(n, v) < 0.0) n = -n; float nd = max(dot(n, v), 0.0), rim = pow(1.0 - nd, 2.4);
      if (uCien > 0.5) { gl_FragColor = vec4(uKol*(0.80 + 0.5*rim), (0.42 + 0.50*rim)*uMoc); return; }
      vec3 c = swiatlo(mix(uKol, mix(mix(mix(vec3(0.47, 0.52, 0.43), vec3(0.37, 0.39, 0.46), smoothstep(0.42, 0.58, vUb.x)), vec3(0.17, 0.14, 0.12), smoothstep(0.42, 0.58, vUb.y)), vec3(0.80, 0.64, 0.47), max(smoothstep(0.42, 0.58, vUb.z), step(0.5, vRam)*smoothstep(uRek - 0.25, uRek + 0.25, vDl))), uPelne), n, v, 1.0, 0.0); float szk = 0.12 + 0.74*rim + 0.12*pow(max(dot(n, normalize(vec3(-0.46, 0.66, 0.6))), 0.0), 2.0); gl_FragColor = vec4(c, mix(szk, 1.0, uPelne)*uMoc*gl); }`;
  const cialo = (cien) => { const W = Array.from({ length: NK }, () => new THREE.Matrix4()), u = { uKo: { value: W }, uGl, uKol: { value: new THREE.Color(cien ? '#5f8fff' : '#d8cdb8') }, uCien: { value: cien ? 1 : 0 }, uMoc: { value: 1 }, uPelne: { value: 0 }, uGlowa: { value: new THREE.Vector4(0, 0, 0, 1) }, uZa: { value: new THREE.Vector2(0, 0) }, uRek: { value: 19 } };
    const gP = new THREE.CapsuleGeometry(1, 1, 3, 10); gP.translate(0, 0, 0); const N = 32, grupa = new THREE.Group();
    const mat = (sk, gleb) => new THREE.ShaderMaterial({ transparent: !gleb, colorWrite: !gleb, depthWrite: gleb, uniforms: u, polygonOffset: gleb || cien, polygonOffsetFactor: cien ? 6 : 1, polygonOffsetUnits: cien ? 900 : 1, vertexShader: VS(sk), fragmentShader: gleb ? `${GLOWA} void main(){ if (glowa() < 0.02) discard; gl_FragColor = vec4(0.0); }` : SZKLO });
    const palce = new THREE.InstancedMesh(gP, mat(false, false), N), palceG = new THREE.InstancedMesh(gP, mat(false, true), N); palceG.instanceMatrix = palce.instanceMatrix;
    const s = new THREE.Mesh(gC, mat(true, false)), z = new THREE.Mesh(gC, mat(true, true)), r = cien ? -1.5 : -2;   // the body's depth first, then its prediction, pushed back a little so it shows only where it has run ahead, then the body's glass
    for (const [m, ro] of [[z, r], [palceG, r], [s, cien ? -1.4 : -1], [palce, cien ? -1.4 : -1]]) { m.renderOrder = ro; m.frustumCulled = false; grupa.add(m); } sF.add(grupa); return { W, u, palce, grupa }; };
  const G = cialo(false), C = cialo(true);
  const uMozg = { uKo: { value: G.W }, uRek: { value: 19 }, uGl, uB: { value: 0 }, uG: { value: 0 }, uBeta: { value: new THREE.Color('#5f8fff') }, uGamma: { value: new THREE.Color('#ff5340') } };
  const mozg = new THREE.Mesh(gM, new THREE.ShaderMaterial({ uniforms: uMozg, vertexShader: VS(true), fragmentShader: `${SWIATLO} ${ALBEDO} uniform vec3 uBeta; uniform vec3 uGamma; uniform float uB; uniform float uG; varying vec3 vN; varying vec3 vV;
    void main(){ vec3 a = mix(mix(tkanka(0.0)*1.25, uBeta, 0.35*uB), uGamma, 0.6*uG); gl_FragColor = vec4(swiatlo(a, normalize(vN), normalize(vV), 0.9, 0.12 + 0.3*uG), 1.0); }` })); mozg.renderOrder = -3; mozg.frustumCulled = false; sF.add(mozg);
  const SR = new THREE.Vector3(), SK2 = new THREE.Vector3(), OY = V(0, 1, 0), D = V(), Q = new THREE.Quaternion(), M = new THREE.Matrix4();
  const palceUstaw = (I, p) => { let n = 0; for (const h of [p.dlR, p.dlL]) if (h) h.L.forEach(([a, b], i) => { if (n >= 32) return; D.copy(b).sub(a); const L = D.length() || 0.1, gr = G.u.uPelne.value, r = i === 15 ? 0.01 + 2.3 * gr : i % 3 === 0 ? 1.15 + 0.95 * gr : i % 3 === 1 ? 0.78 + 0.22 * gr : 0.64 + 0.18 * gr; Q.setFromUnitVectors(OY, D.multiplyScalar(1 / L)); SR.copy(a).lerp(b, 0.5); M.compose(SR, Q, SK2.set(r, (L + 1.1 * r) / 3, r)); I.setMatrixAt(n++, M); }); I.count = n; I.instanceMatrix.needsUpdate = true; };
  // the hands behind the see-through body, shown faintly while one of them holds a thing there
  const uD = { ...G.u, uMoc: { value: 0.75 } }, mP = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthFunc: THREE.GreaterDepth, uniforms: uD, vertexShader: VS(false), fragmentShader: SZKLO }), palceZa = new THREE.InstancedMesh(G.palce.geometry, mP, 32); palceZa.instanceMatrix = G.palce.instanceMatrix; palceZa.renderOrder = 8; palceZa.frustumCulled = false; palceZa.visible = false; sF.add(palceZa);
  return { mozg: uMozg, uGl, przez(on) { palceZa.visible = on; palceZa.count = G.palce.count; }, rekaw(d) { G.u.uRek.value = d; }, widok(pelne, glowa, ile, za = 0, zaIle = 0) { G.u.uPelne.value = pelne; G.u.uZa.value.set(za, zaIle); G.u.uGlowa.value.set(glowa ? glowa.x : 0, glowa ? glowa.y : 0, glowa ? glowa.z : 0, ile); mozg.visible = ile > 0.5 && pelne < 0.45; }, ustaw(p, pp, moc) { kosci(p, G.W); palceUstaw(G.palce, p); C.grupa.visible = !!pp && moc > 0.01; if (C.grupa.visible) { C.u.uMoc.value = moc; kosci(pp, C.W); palceUstaw(C.palce, pp); } } }; }
