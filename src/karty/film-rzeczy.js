// The things a figure of the Animacje acts on: solid boxes and a mug under the light of the body and the brain, so a hand meets a surface (before: outlines in
// thin lines beside a body with a volume). A scene lists its things anew each frame between start() and koniec(); an object stands in a scene only while the
// figure acts on it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SWIATLO } from './film-mozg.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const DREWNO = '#8a745a', JASNE = '#a8926f', POSCIEL = '#8f8a80', CERAMIKA = '#e6dccb';
export function rzeczyNaScenie(sF, uGl) {
  const N = 40, uMoc = { value: 1 };
  const VS = `varying vec3 vN; varying vec3 vV; varying vec3 vL; varying vec3 vR; varying vec3 vKo; void main(){ mat4 B = instanceMatrix; vR = vec3(length(B[0].xyz), length(B[1].xyz), length(B[2].xyz)); vL = position*vR; vKo = instanceColor; vec4 mv = modelViewMatrix*B*vec4(position, 1.0); vN = normalMatrix*(mat3(B)*(normal/(vR*vR))); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }`;
  const FS = (pudlo) => `${SWIATLO} uniform float uMoc; varying vec3 vN; varying vec3 vV; varying vec3 vL; varying vec3 vR; varying vec3 vKo;
    void main(){ vec3 n = normalize(vN), v = normalize(vV); if (dot(n, v) < 0.0) n = -n; float kr = 0.0;
      ${pudlo ? 'vec3 d = 0.5*vR - abs(vL); float a = min(d.x, min(d.y, d.z)), c = max(d.x, max(d.y, d.z)), b = d.x + d.y + d.z - a - c; kr = 1.0 - smoothstep(0.10, 0.75, b);' : ''}
      vec3 k = swiatlo(vKo*(1.0 + 0.45*kr), n, v, 0.85, 0.0); gl_FragColor = vec4(k*0.80, uMoc); }`;
  const mat = (pudlo) => new THREE.ShaderMaterial({ transparent: true, depthWrite: true, side: pudlo ? THREE.FrontSide : THREE.DoubleSide, uniforms: { uGl, uMoc }, vertexShader: VS, fragmentShader: FS(pudlo) });
  const pud = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat(true), N);
  // the mug: a turned wall with a rounded lip and foot, and a handle; its axis along z from the foot at 0, the handle toward x, a radius of 3.6 and a height of 10.4
  const prof = [[0, 0.7], [2.9, 0.7], [3.1, 0.25], [2.9, 0], [3.2, 0], [3.5, 0.35], [3.6, 1.2], [3.6, 10.0], [3.5, 10.3], [3.35, 10.4], [3.2, 10.3], [3.15, 10.0], [3.1, 1.4], [2.8, 1.0], [0, 1.0]].map(([x, y]) => new THREE.Vector2(x, y));
  const g1 = new THREE.LatheGeometry(prof, 40); g1.rotateX(Math.PI / 2); const g2 = new THREE.TorusGeometry(2.35, 0.48, 12, 28, Math.PI); g2.rotateZ(-Math.PI / 2); g2.rotateX(Math.PI / 2); g2.scale(1.0, 1, 1.2); g2.translate(3.5, 0, 5.4);
  const kub = new THREE.InstancedMesh(mergeGeometries([g1, g2]), mat(false), 2);
  const mD = mat(false); mD.depthFunc = THREE.GreaterDepth; mD.depthWrite = false; mD.uniforms.uMoc = { value: 0.55 }; const duch = new THREE.InstancedMesh(kub.geometry, mD, 1); duch.renderOrder = 8; duch.frustumCulled = false; duch.visible = false; duch.setColorAt(0, new THREE.Color(1, 1, 1)); sF.add(duch); let d = 0;   // the held mug behind the see-through body
  for (const m of [pud, kub]) { m.renderOrder = -4; m.frustumCulled = false; m.count = 0; m.setColorAt(0, new THREE.Color(1, 1, 1)); sF.add(m); }
  const M = new THREE.Matrix4(), C = new THREE.Color(); let n = 0, k = 0;
  const wstaw = (kol) => { if (n >= N) return; pud.setMatrixAt(n, M); pud.setColorAt(n, C.set(kol).convertLinearToSRGB()); n++; };
  return {
    start(moc = 1) { n = k = d = 0; uMoc.value = moc; },
    // a box between two corners
    pudlo(x0, y0, z0, x1, y1, z1, kol = DREWNO) { M.makeScale(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)).setPosition((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); wstaw(kol); },
    // a leaf standing on its hinge (x, y), turned by the angle, its width, its height from z0 to z1 and its thickness
    skrzydlo(x, y, kat, szer, z0, z1, gr = 1.6, kol = JASNE) { const cx = -Math.cos(kat), cy = -Math.sin(kat), a = V(cx, cy, 0).multiplyScalar(szer), b = V(-cy, cx, 0).multiplyScalar(gr), c = V(0, 0, z1 - z0); M.makeBasis(a, b, c).setPosition(x + a.x / 2, y + a.y / 2, (z0 + z1) / 2); wstaw(kol); },
    // the mug: the middle of its foot, its axis, the side of its handle, its scale
    kubek(c, os = V(0, 0, 1), bok = V(-0.5, 0.85, 0), sk = 1, przezCialo = false) { if (k > 1) return; const z = os.clone().normalize(), x = bok.clone().addScaledVector(z, -bok.dot(z)).normalize(), y = z.clone().cross(x); M.makeBasis(x.multiplyScalar(sk), y.multiplyScalar(sk), z.multiplyScalar(sk)).setPosition(c); kub.setMatrixAt(k, M); kub.setColorAt(k, C.set(CERAMIKA).convertLinearToSRGB()); k++; if (przezCialo) { duch.setMatrixAt(0, M); duch.setColorAt(0, C); d = 1; } },
    koniec() { duch.visible = d > 0 && uMoc.value > 0.01; if (d) { duch.instanceMatrix.needsUpdate = true; duch.instanceColor.needsUpdate = true; } pud.count = n; kub.count = k; for (const m of [pud, kub]) { m.visible = m.count > 0 && uMoc.value > 0.01; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } return duch.visible; } }; }
