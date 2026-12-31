// Wnętrze szklanego mózgu (jego słowa, 2026-12-31: *the view in the glossy brain should be also different for the mri, structures, and
// anatomy*). Kiedy powierzchnia staje się szkłem, każdy widok pokazuje swoje wnętrze: MRI świeci istotą białą, anatomia barwioną tkanką kory
// i jąder, a rysunek ma w tym miejscu szklane struktury (te robi `mozg3d.js`). Obraz liczy się z tej samej objętości co 1,5 mm, z której
// stoją cięcia: promień z każdego piksela idzie przez mózg i zbiera barwę, staje na wybranej bryle, a cięcia przycinają go jak powierzchnię.
// Liczy się w połowie gęstości ekranu, bo wnętrze jest miękkie, a obrót ma iść za ręką.
import * as THREE from 'three';

const VS = 'out vec2 vU; void main(){ vU = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FS = `precision highp float; precision highp sampler3D;
in vec2 vU; out vec4 wy;
uniform sampler3D uV; uniform sampler2D uD; uniform mat4 uOdw; uniform vec3 uOko, uMin, uMax, uLo, uHi; uniform float uG, uSkan, uKrok;
void main(){
  vec4 b = uOdw * vec4(vU * 2.0 - 1.0, 1.0, 1.0); vec3 kier = normalize(b.xyz / b.w - uOko);
  vec3 od = 1.0 / kier, a1 = (max(uMin, uLo) - uOko) * od, a2 = (min(uMax, uHi) - uOko) * od, lo = min(a1, a2), hi = max(a1, a2);
  float t0 = max(max(lo.x, lo.y), max(lo.z, 0.0)), t1 = min(hi.x, min(hi.y, hi.z));
  if (t1 <= t0) discard;
  float gl = texture(uD, vU).r;
  if (gl < 1.0) { vec4 q = uOdw * vec4(vU * 2.0 - 1.0, gl * 2.0 - 1.0, 1.0); t1 = min(t1, distance(q.xyz / q.w, uOko)); }
  float drg = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453), dl = max(1.0, t1 - t0);
  vec3 c = vec3(0.0); float a = 0.0;
  for (float t = t0 + drg * uKrok; t < t1; t += uKrok) {
    vec3 p = (uOko + kier * t - uMin) / (uMax - uMin);
    vec4 v = texture(uV, p.xzy);
    if (v.b < 0.3) continue;
    float i = v.r, g = v.g, k; vec3 barwa;
    if (uSkan > 0.5) { float s = smoothstep(0.52, 0.86, i); k = s * s * 0.055 + g * 0.05; barwa = mix(vec3(0.20, 0.23, 0.27), vec3(0.97, 0.96, 0.92), i * i); }
    else { float s = smoothstep(0.72, 0.30, i); k = s * 0.05 + g * 0.07; barwa = mix(vec3(0.62, 0.24, 0.31), vec3(0.98, 0.83, 0.80), smoothstep(0.15, 0.85, i)); }
    k = 1.0 - pow(1.0 - clamp(k * v.b, 0.0, 0.9), uG * uKrok);
    barwa *= mix(1.12, 0.5, clamp((t - t0) / 170.0, 0.0, 1.0));
    c += (1.0 - a) * k * barwa; a += (1.0 - a) * k;
    if (a > 0.97) break;
  }
  if (gl < 1.0) { c *= 0.6; a *= 0.6; }
  wy = vec4(c, a);
}`;

export function wnetrze({ renderer, scene, camera }) {
  const PUSTA = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); PUSTA.needsUpdate = true;
  const rt = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), rd = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1) });
  const palec = matchMedia('(pointer:coarse)').matches;
  const u = { uV: { value: PUSTA }, uD: { value: rd.depthTexture }, uOdw: { value: new THREE.Matrix4() }, uOko: { value: new THREE.Vector3() }, uMin: { value: new THREE.Vector3() }, uMax: { value: new THREE.Vector3() }, uLo: { value: new THREE.Vector3() }, uHi: { value: new THREE.Vector3() }, uG: { value: 0 }, uSkan: { value: 0 }, uKrok: { value: palec ? 2.2 : 1.5 } };
  const plan = new THREE.PlaneGeometry(2, 2), sc = new THREE.Scene(), kam = new THREE.Camera();
  const q = new THREE.Mesh(plan, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending })); q.frustumCulled = false; sc.add(q);
  // gotowy obraz kładzie się na scenę za włóknami i powierzchnią
  const na = new THREE.Mesh(plan, new THREE.ShaderMaterial({ uniforms: { uT: { value: rt.texture } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D uT; varying vec2 vU; void main(){ gl_FragColor = texture2D(uT, vU); }', transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
  na.frustumCulled = false; na.renderOrder = 4; na.visible = false; scene.add(na);
  const slad = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), tx = {}, rozm = new THREE.Vector2(), tlo = new THREE.Color();
  // tekstura widoku: jasność, ostrość krawędzi i maska mózgu; `maska(x, y, z)` mówi w milimetrach, czy w polu jest mózg, który stoi na scenie
  function zrob(kl, { v, n: [NX, NY, NZ], x, y, z }, maska) {
    const NV = NX * NY * NZ, d = new Uint8Array(NV * 4), m = new Uint8Array(NV), kx = (x[1] - x[0]) / NX, ky = (y[1] - y[0]) / NY, kz = (z[1] - z[0]) / NZ;
    for (let b = 0, i = 0; b < NY; b++) for (let c = 0; c < NZ; c++) for (let a = 0; a < NX; a++, i++) m[i] = v[NV + i] >= 90 && maska(x[0] + (a + 0.5) * kx, y[0] + (b + 0.5) * ky, z[0] + (c + 0.5) * kz) ? 1 : 0;
    const R = NX, W = NX * NZ;
    for (let i = W; i < NV - W; i++) {
      if (!m[i]) continue;
      const gx = m[i - 1] && m[i + 1] ? v[i + 1] - v[i - 1] : 0, gz = m[i - R] && m[i + R] ? v[i + R] - v[i - R] : 0, gy = m[i - W] && m[i + W] ? v[i + W] - v[i - W] : 0;
      d[i * 4] = v[i]; d[i * 4 + 1] = Math.min(255, Math.sqrt(gx * gx + gy * gy + gz * gz) * 1.3); d[i * 4 + 2] = 255; d[i * 4 + 3] = 255;
    }
    if (tx[kl]) tx[kl].t.dispose();
    const t = new THREE.Data3DTexture(d, NX, NZ, NY); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    tx[kl] = { t, min: [x[0], y[0], z[0]], max: [x[1], y[1], z[1]] };
  }
  return {
    zrob,
    ma: (kl) => !!tx[kl],
    zapomnij() { for (const k in tx) { tx[k].t.dispose(); delete tx[k]; } },
    // przed każdą klatką: g to gęstość, 0 gasi wnętrze
    rysuj(kl, g, P) {
      const T = tx[kl]; na.visible = !!T && g > 0.001;
      if (!na.visible) return;
      renderer.getDrawingBufferSize(rozm); const s = Math.min(1, (palec ? 0.8 : 1) / renderer.getPixelRatio()), w = Math.max(1, Math.round(rozm.x * s)), h = Math.max(1, Math.round(rozm.y * s));
      if (rt.width !== w || rt.height !== h) { rt.setSize(w, h); rd.setSize(w, h); }
      camera.updateMatrixWorld();
      const byl = renderer.getRenderTarget(), al = renderer.getClearAlpha(); renderer.getClearColor(tlo);
      // głębia samych wybranych brył, żeby promień na nich stanął
      const war = camera.layers.mask, nad = scene.overrideMaterial; camera.layers.set(1); scene.overrideMaterial = slad;
      renderer.setRenderTarget(rd); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, camera);
      camera.layers.mask = war; scene.overrideMaterial = nad;
      u.uV.value = T.t; u.uD.value = rd.depthTexture; u.uMin.value.fromArray(T.min); u.uMax.value.fromArray(T.max);
      u.uLo.value.set(P.x[0], P.y[0], P.z[0]); u.uHi.value.set(P.x[1], P.y[1], P.z[1]);
      u.uOdw.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert(); u.uOko.value.setFromMatrixPosition(camera.matrixWorld);
      u.uG.value = g; u.uSkan.value = kl === 'mri' ? 1 : 0;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, kam);
      renderer.setRenderTarget(byl); renderer.setClearColor(tlo, al);
    },
  };
}
