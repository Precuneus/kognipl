// Rycina karty Podział mózgu (jego słowa, 2027-01-01: *we have a brain and we look on it through different lenses. Can you draw a figure illustrating this
// idea?*). Jeden szary mózg Atlasu i trzy soczewki. Każda pokazuje ten sam mózg według innego kryterium: płaty, sieci, obwód nagrody. Soczewka, której krok
// trwa, leży na mózgu i można ją przesuwać, a pozostałe czekają obok. Mózg obraca się we wszystkich naraz. Dane: zrodla/soczewki.py i podzial.py.
import * as THREE from 'three';
import { rozpakuj, raz } from './zgodnosc.js';
import { cicho, naRuch, glosno } from './rycina.js';
import { dymki, zamknij } from './dymki.js';
import { czytaj, spoczynek, postawSocz, zglos, budz, kolej } from './siec3d.js';

const AD = '/images/karty/sieci/', TRWA = 9, N = 3, MAG = 1.05, CEL = [0, -17, 4], LOT = 1.15;
const gl = (x) => x * x * (3 - 2 * x), lerp = (a, b, u) => a + (b - a) * u;

// plik niesie lewą półkulę, prawa jest jej odbiciem, jak w objętości Atlasu
const lustro = (g) => { const p = g.getAttribute('position').array, i = g.index.array, n = p.length / 3, m = i.length, P = new Float32Array(p.length * 2), I = new Uint32Array(m * 2); P.set(p); for (let k = 0; k < p.length; k++) P[p.length + k] = k % 3 ? p[k] : -p[k]; I.set(i); for (let k = 0; k < m; k += 3) I.set([i[k] + n, i[k + 2] + n, i[k + 1] + n], m + k); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setIndex(new THREE.BufferAttribute(I, 1)); o.computeVertexNormals(); return o; };

// sceny soczewek: szary mózg i trzy jego podziały. Powstają raz, a korzystają z nich obie ryciny karty, więc i dane idą po sieci raz
let wspolne = null;
export const sceny = (kolory) => wspolne || (wspolne = zbuduj(kolory));
async function zbuduj({ platy, sieci, nagroda }) {
  const b = await Promise.all([fetch(AD + 'SOCZEWKI.bin').then(rozpakuj), fetch(AD + 'SOCZEWKI-wagi.bin').then(rozpakuj), raz(AD + 'PODZIAL.bin'), fetch(AD + 'SOCZEWKI-wlokna.json').then((r) => r.json()), raz(AD + 'szklo.bin')]); const pow = lustro(czytaj(b[0]).bryly[0]), wagi = b[1], str = czytaj(b[2]).bryly, wl = b[3], sz = czytaj(b[4]).bryly[0];
  const n = pow.getAttribute('position').count / 2; for (let k = 0; k < 5; k++) { const a = new Uint8Array(n * 8); for (let c = 0; c < 4; c++) for (let i = 0; i < n; i++) a[i * 4 + c] = a[(i + n) * 4 + c] = wagi[(k * 4 + c) * n + i]; pow.setAttribute('aW' + k, new THREE.BufferAttribute(a, 4, true)); }
  const U = () => ({ uC: { value: new THREE.Vector3(0, 0, -1) } }), kolo = 'uniform vec3 uC;bool poza(){return uC.z>0.&&distance(gl_FragCoord.xy,uC.xy)>uC.z;}';
  const VS = 'attribute vec4 aW0,aW1,aW2,aW3,aW4;varying vec4 w0,w1,w2,w3,w4;varying vec3 vN,vV;void main(){w0=aW0;w1=aW1;w2=aW2;w3=aW3;w4=aW4;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}';
  const SW = 'vec3 n=normalize(vN),v=normalize(vV);if(dot(n,v)<0.)n=-n;float d=dot(n,v),s=.34+.5*max(0.,dot(n,normalize(vec3(-.45,.7,.55))))+.3*pow(max(0.,d),1.5),br=pow(1.-d,3.);';
  const kol = (a) => a.map((c) => { const k = new THREE.Color(c); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; });
  const pole3 = (g, wg, kl) => { let s = 'float a=0.,b=0.;vec3 k=uS,k2=uS;int q=-1,q2=-1;'; wg.forEach((w, i) => { const c = i < kl.length ? kl[i] : 'uS'; s += `if(${w}>a){b=a;k2=k;q2=q;a=${w};k=${c};q=${i};}else if(${w}>b){b=${w};k2=${c};q2=${i};}`; }); return s; };
  const N_ = ['obwód'], mozg = (wg, kl, miekka = false, barwa = '#9a9284') => new THREE.ShaderMaterial({ uniforms: { ...U(), uS: { value: new THREE.Color(barwa) }, uF: { value: new THREE.Vector2(1, 2) } }, vertexShader: VS, fragmentShader: `${kolo}uniform vec3 uS;uniform vec2 uF;varying vec4 w0,w1,w2,w3,w4;varying vec3 vN,vV;void main(){if(poza())discard;${SW}float f=mix(.4,1.12,w4.x);${wg === N_ ? 'if(w4.y<.5)discard;vec3 k=uS;' : wg ? pole3(0, wg, kl) + `float l=smoothstep(.0,.2,a-b);${miekka ? 'if((q==3||q2==3)&&q2>=0&&q2!=6&&q!=6&&b>.02){k=mix(k2,k,a/(a+b));l=1.;}' : ''}k=mix(k,vec3(dot(k,vec3(.3,.59,.11))),.16);k*=mix(.3,1.,l);${miekka ? 'vec3 g=uS*.66;k=mix(g,k,smoothstep(w4.w,w4.w+.05,uF.y));k*=mix(1.,.07,w4.z*uF.x);' : ''}` : 'vec3 k=uS*.66;'}gl_FragColor=vec4(k*s*f+vec3(.9,.93,1.)*br*.08*f,1.);\n#include <colorspace_fragment>\n}` });
  const szklo = (c, a0, a1) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U(), uS: { value: new THREE.Color(c) }, uA: { value: new THREE.Vector2(a0, a1) } }, vertexShader: 'varying vec3 vN,vV;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: `${kolo}uniform vec3 uS;uniform vec2 uA;varying vec3 vN,vV;void main(){if(poza())discard;${SW}gl_FragColor=vec4(uS*(s+.25)+vec3(.9,.93,1.)*br*.12,uA.x+uA.y*pow(1.-d,2.2));\n#include <colorspace_fragment>\n}` });
  const dno = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: U(), vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `${kolo}void main(){if(poza())discard;float r=distance(gl_FragCoord.xy,uC.xy)/uC.z;gl_FragColor=vec4(mix(vec3(.018,.016,.013),vec3(.05,.045,.036),r*r),1.);\n#include <colorspace_fragment>\n}` });
  const tlo = new THREE.Scene(); { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dno); q.frustumCulled = false; tlo.add(q); }
  const sc = (czesci) => { const s = new THREE.Scene(); for (const [g, m, o = 0, x = 1] of czesci) { const q = g === wlok ? new THREE.LineSegments(g, m) : new THREE.Mesh(g, m); q.renderOrder = o; q.scale.x = x; q.frustumCulled = false; s.add(q); } return { s, m: [...new Set(czesci.map((c) => c[1]))] }; };
  const P = ['w0.x', 'w0.y', 'w0.z', 'w0.w', 'w1.x', 'w1.y', 'w1.z'], S = ['w2.x', 'w2.y', 'w2.z', 'w2.w', 'w3.x', 'w3.y', 'w3.z', 'w3.w', 'w1.w'];
  const zarys = szklo('#b9b2a5', .035, .36), obw = szklo(nagroda, 1, 0); obw.transparent = false; obw.depthWrite = true; obw.side = THREE.FrontSide;
  // prawa połowa to odbita lewa, więc jej trójkąty są odwrócone
  const obwP = obw.clone(); obwP.side = THREE.BackSide;
  // włókna obwodu nagrody: z kory do prążkowia i ze wzgórza do kory, po obu stronach
  const wlok = new THREE.BufferGeometry(); { const q = []; let o = 0; for (const c of wl.c) { for (let j = 0; j < c - 1; j++) for (const s of [1, -1]) for (const e of [0, 1]) { const a = (o + j + e) * 3; q.push(wl.p[a] / 10 * s, wl.p[a + 1] / 10, wl.p[a + 2] / 10); } o += c; } wlok.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); }
  const lin = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U(), vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `${kolo}void main(){if(poza())discard;gl_FragColor=vec4(.8,.84,.68,.34);}` });
  const BAZA = sc([[pow, mozg()]]), SCENY = [sc([[pow, mozg(P, kol(platy), true)]]), sc([[pow, mozg(S, kol(sieci))]]), sc([[sz, zarys, 2], [pow, mozg(N_, [], false, nagroda), 0], [wlok, lin, 1], ...[4, 5].flatMap((i) => [[str[i], obw, 0, 1], [str[i], obwP, 0, -1]])])];
  return { pow, wagi, wl, n, BAZA, SCENY, dno, tlo };
}
// odłożona soczewka z całym mózgiem w środku, rysowana w cudzym obrazie: druga rycina karty ma te same trzy, obrócone razem z jej mózgiem
const kamM = new THREE.PerspectiveCamera(26, 1, 10, 2000); kamM.up.set(0, 0, 1);
export function odlozona(rend, Z, i, [x, y, r], W, H, az, el) {
  const D = 480, pr = rend.getPixelRatio(), m = 1.68 * r / 180 * 2 * D * Math.tan(13 * Math.PI / 180) / H, tx = 2 * x / W - 1, ty = 1 - 2 * y / H; kamM.aspect = W / H; kamM.position.set(CEL[0] + D * Math.cos(el) * Math.cos(az), CEL[1] + D * Math.cos(el) * Math.sin(az), CEL[2] + D * Math.sin(el)); kamM.lookAt(CEL[0], CEL[1], CEL[2]); kamM.updateProjectionMatrix(); kamM.updateMatrixWorld();
  const e = kamM.projectionMatrix.elements; for (let j = 0; j < 4; j++) { e[j * 4] = m * e[j * 4] + tx * e[j * 4 + 3]; e[j * 4 + 1] = m * e[j * 4 + 1] + ty * e[j * 4 + 3]; } kamM.projectionMatrixInverse.copy(kamM.projectionMatrix).invert();
  rend.setScissor(x - r, H - y - r, 2 * r, 2 * r); rend.clearDepth(); const C = [x * pr, (H - y) * pr, r * pr]; Z.dno.uniforms.uC.value.set(...C); for (const q of Z.SCENY[i].m) { q.uniforms.uC.value.set(...C); if (q.uniforms.uF) q.uniforms.uF.value.set(1, 2); } rend.render(Z.tlo, kamM); rend.render(Z.SCENY[i].s, kamM);
}

export async function soczewki3d(rama) {
  const $ = (q) => rama.querySelector(q), pole = $('.ryc-pole'), cv = $('canvas'), ram = $('.so-ram'), graj = $('.ryc-graj'), obraz = $('.so-obraz');
  const zd = [...rama.querySelectorAll('.ryc-zd')], cz = [...rama.querySelectorAll('.ryc-os button')], przy = [...rama.querySelectorAll('.so-sl')], nazwy = [...rama.querySelectorAll('.so-naz')], NZ = JSON.parse(rama.dataset.czesci);
  let t = 0, krok = -1, gra = !cicho(), widac = false, patrzy = false, biegnie = false, ost = 0, gotowe = false, bezGL = false, W = 0, H = 0, chw = null, ob = 0, vo = 0, poch = 0, reka = null, spokoj = cicho(), rys = 0, dlug = 0, teraz = null, rysuj = () => {}, uloz = () => postawSocz(rama, pole.clientWidth, pole.clientHeight);
  const B = [0, TRWA, 2 * TRWA, 3 * TRWA], K = () => Math.min(N - 1, Math.floor(t / TRWA)), lim = (a, b, x) => Math.max(a, Math.min(b, x));
  const stan = () => { const st = t >= B[N] ? 'od-nowa' : gra ? 'gra' : 'stoi'; graj.dataset.stan = st; graj.setAttribute('aria-label', { 'od-nowa': 'Od początku', gra: 'Pauza', stoi: 'Odtwórz' }[st]); };
  // każda soczewka ma własne miejsce na mózgu (c), drogę między uchwytem a mózgiem (u) i barwy (f: ciemne bruzdy, k: jak daleko doszedł kolor). Wszystkie doganiają
  // krok, więc krok przeskoczony w połowie drogi niczego nie urywa
  const SO = [0, 1, 2].map((i) => ({ i, u: 0, e: 0, c: null, f: 1, k: 2, x: 0, y: 0, r: 0 }));
  const tagi = [...rama.querySelectorAll('.so-tag')].map((e, i) => ({ e, l: rama.querySelectorAll('.so-nic')[i], t: '', x: 0, y: 0, ax: 0, ay: 0, s: 0, dy: 0, cel: null, zszedl: -1e9, skryty: false }));

  // dymki: nazwa pod soczewką odpowiada na naciśnięcie, a klawiatura i czytnik mają w każdym kroku przyciski jego części
  let ciagnal = false; const podPalcem = (x, y) => { if (!gotowe || ciagnal) return null; const q = tagi.find((f) => f.cel && !f.skryty && Math.abs(x - f.x) < f.s + 5 && Math.abs(y - f.y) < 16); return q ? q.t : null; };
  dymki(rama, { gdzie: podPalcem, czynne: () => gotowe || bezGL }); const KL = Object.keys(JSON.parse(rama.dataset.dymki || '{}')), ukryte = [...rama.querySelectorAll('.ryc-ukryty')], czescKroku = (k) => [...NZ[k].map((z) => (Array.isArray(z) ? z[0] : z)), ...(k ? [] : NZ[3])];
  const czyta = () => !!pole.querySelector('.ryc-dymek:not([hidden])') || ukryte.includes(document.activeElement);

  const klatka = (d) => { const k = K(); if (k !== krok) { if (krok >= 0) zamknij(); reka = null; krok = k; zd.forEach((e, i) => e.classList.toggle('on', i === k)); [cz, przy].forEach((a) => a.forEach((e, i) => (i === k ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current')))); nazwy.forEach((e, i) => e.classList.toggle('on', i === k)); const c = czescKroku(k); ukryte.forEach((u, i) => { u.hidden = !c.includes(KL[i]); }); }
    cz.forEach((e, i) => e.style.setProperty('--ile', String(lim(0, 1, (t - B[i]) / TRWA)))); rysuj(d); };
  // soczewka płynie powoli, więc poza ręką i lotem wystarcza trzydzieści obrazów na sekundę
  const wLocie = () => SO.some((q) => q.u !== (q.i === K() ? 1 : 0)) || !!(reka && teraz && teraz.c && Math.hypot(teraz.c[0] - reka[0], teraz.c[1] - reka[1]) > .7);
  const petla = (c) => { const d = Math.min(.1, (c - (ost || c)) / 1000); ost = c; dlug += d; const idzie = gra && patrzy && !spokoj && kolej(ja); if (idzie && !chw && !czyta()) { t = Math.min(B[N], t + d); if (t >= B[N]) { gra = false; stan(); budz(); } } if (!chw && Math.abs(vo) > .0006) { ob += vo * Math.min(4, d * 60); vo *= .93 ** Math.min(4, d * 60); }
    if (chw || Math.abs(vo) > .0006 || wLocie() || K() !== krok || c - rys > 30) { rys = c; klatka(spokoj ? null : dlug); dlug = 0; }
    if (widac && (idzie || chw || Math.abs(vo) > .0006 || (gotowe && !spokoj && wLocie()))) requestAnimationFrame(petla); else { biegnie = false; ost = 0; } };
  const rusz = () => { spokoj = cicho(); stan(); if (!biegnie && widac) { biegnie = true; rys = 0; requestAnimationFrame(petla); } };
  const ja = { rama, rusz, chce: () => gra && patrzy && widac }; zglos(ja);
  const idz = (i) => { glosno(rama); zamknij(); patrzy = true; reka = null; t = cicho() ? B[i + 1] - .01 : B[i] + (i === krok ? LOT : 0); gra = !cicho(); budz(ja); };
  graj.addEventListener('click', () => { patrzy = true; if (t >= B[N]) { t = 0; gra = true; } else gra = !gra; if (gra) budz(ja); else rusz(); }); cz.forEach((e, i) => e.addEventListener('click', () => idz(i))); przy.forEach((e, i) => e.addEventListener('click', () => idz(i)));
  naRuch((c) => { spokoj = c; gra = !c && t < B[N]; rusz(); });
  uloz(); new ResizeObserver(() => uloz()).observe(pole); stan(); klatka(null);
  new IntersectionObserver((es) => { const e = es[es.length - 1]; widac = e.isIntersecting; patrzy = e.intersectionRatio >= .5 || (patrzy && e.intersectionRatio > .1); if (widac) rusz(); }, { threshold: [0, .1, .3, .5, .7] }).observe(rama);

  // bez grafiki 3D stoi zdjęcie, a zdania, kroki i dymki działają dalej
  const bez = () => { bezGL = true; rama.classList.add('so-bez'); obraz.alt = 'Szary mózg i trzy soczewki obok niego, każda z innym podziałem.'; cv.style.display = 'none'; };
  await spoczynek(); let rend; try { rend = new THREE.WebGLRenderer({ canvas: cv, antialias: (devicePixelRatio || 1) < 2, alpha: true }); } catch (e) { bez(); return; }
  let Z; try { Z = await sceny(JSON.parse(rama.dataset.kolory)); } catch (e) { bez(); return; } const { pow, wagi, wl, n, BAZA, SCENY, dno, tlo } = Z; rend.autoClear = false; rend.setClearColor(0, 0);

  // widok: skala i przesunięcie obrazu z jednej kamery, więc mózg w każdej soczewce stoi tak samo obrócony
  const kam = new THREE.PerspectiveCamera(26, 1, 10, 2000), P0 = new THREE.Matrix4(), cel = new THREE.Vector3(...CEL); kam.up.set(0, 0, 1);
  const D = 480, MM = 2 * D * Math.tan(13 * Math.PI / 180); let obsz, slot = [], R = 0, r0 = 0, fit = 1, mini = 1;
  const ndc = (x, y) => [2 * x / W - 1, 1 - 2 * y / H];
  const rzuc = (s, [tx, ty]) => { const e = kam.projectionMatrix.copy(P0).elements; for (let j = 0; j < 4; j++) { e[j * 4] = s * e[j * 4] + tx * e[j * 4 + 3]; e[j * 4 + 1] = s * e[j * 4 + 1] + ty * e[j * 4 + 3]; } kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert(); };
  const srodek = () => [obsz[0] + obsz[2] / 2, obsz[1] + obsz[3] / 2];
  // soczewka przesuwa się nad mózgiem powoli od przodu ku tyłowi i z powrotem, a ta z połączeniami stoi nad swoim obwodem, jakkolwiek mózg jest obrócony
  let obwSr = [0, 0]; const v3 = new THREE.Vector3();
  const droga = (u, i) => { const [x, y] = srodek(), a = gl(Math.sin(u * Math.PI)); return i === 2 ? [obwSr[0] + obsz[2] * .04 * (a - .5), obwSr[1] - obsz[3] * .04 * (a - .5)] : i === 0 ? [x + obsz[2] * lerp(-.06, .17, gl(lim(0, 1, (u - .46) / .36))), y + obsz[3] * lerp(.01, .03, u)] : [x + obsz[2] * (-.19 + .2 * a), y + obsz[3] * (.07 - .1 * a)]; };
  // soczewka bruzd najpierw przyciemnia dwie największe bruzdy, a potem kolor rozchodzi się od nich po płatach. Odłożona ma kolory od razu
  const barwy = (q) => { if (q.i || spokoj || K() !== 0) return [1, 2]; const u = t - LOT, lot = 1 - q.e; return [gl(Math.max(lot, lim(0, 1, u / .7))), lot > .02 ? Math.max(0, lot * 2.2 - 1.1) * 1.1 : u < 1.7 ? 0 : u < 3.7 ? (u - 1.7) / 2 * .74 : .74 + (u - 3.7) / 2.8 * .36]; };
  // d: sekundy od poprzedniego obrazu. null stawia wszystko od razu tam, gdzie każe chwila t
  const dogon = (d) => { const k = K(), v = t - B[k]; for (const q of SO) { const na = q.i === k, c0 = na ? reka || droga(spokoj ? 0 : lim(0, 1, (v - LOT) / (TRWA - LOT - .4)), q.i) : droga(1, q.i);
      if (d === null) { q.u = na ? (spokoj ? 1 : Math.min(1, v / LOT)) : k && q.i === k - 1 && !spokoj ? Math.max(0, 1 - v / LOT) : 0; q.c = [...c0]; } else { if (!q.c || (na && !q.u)) q.c = [...c0]; else if (na) { const f = chw && chw.na ? 1 : 1 - Math.exp(-d * 7); q.c[0] += (c0[0] - q.c[0]) * f; q.c[1] += (c0[1] - q.c[1]) * f; } q.u = lim(0, 1, q.u + (na ? d : -d) / LOT); }
      q.e = gl(q.u); const [f, b] = barwy(q); q.f = d === null ? f : q.f + lim(-4 * d, 4 * d, f - q.f); q.k = d === null ? b : q.k + lim(-3 * d, 3 * d, b - q.k); } };
  const kolka = [...ram.querySelectorAll('.so-l')];
  rysuj = (d) => { if (!gotowe || !W) return; const pr = rend.getPixelRatio(), az = Math.atan2(150, -430) + ob, el = .1 + poch; kam.position.set(CEL[0] + D * Math.cos(el) * Math.cos(az), CEL[1] + D * Math.cos(el) * Math.sin(az), CEL[2] + D * Math.sin(el)); kam.lookAt(cel); kam.updateMatrixWorld();
    rend.setScissorTest(false); rend.clear(); const tm = ndc(...srodek()); v3.set(0, 20, 2).applyMatrix4(kam.matrixWorldInverse).applyMatrix4(P0); obwSr = [(v3.x * fit + tm[0] + 1) / 2 * W, (1 - v3.y * fit - tm[1]) / 2 * H]; rzuc(fit, tm); rend.render(BAZA.s, kam); dogon(d);
    rend.setScissorTest(true); for (const q of [...SO].sort((a, b) => a.u - b.u)) { const [sx, sy] = slot[q.i], x = lerp(sx, q.c[0], q.e), y = lerp(sy, q.c[1], q.e) - Math.sin(q.e * Math.PI) * H * .03, r = lerp(r0, R, q.e), c = ndc(x, y), nad = [c[0] - MAG * (c[0] - tm[0]), c[1] - MAG * (c[1] - tm[1])], uw = Math.min(1, q.e * 1.7), C = [x * pr, (H - y) * pr, r * pr];
      rzuc(lerp(mini, MAG * fit, uw), [lerp(c[0], nad[0], uw), lerp(c[1], nad[1], uw)]); rend.setScissor(x - r, H - y - r, 2 * r, 2 * r); rend.clearDepth(); dno.uniforms.uC.value.set(...C); SCENY[q.i].m.forEach((m) => { m.uniforms.uC.value.set(...C); if (m.uniforms.uF) m.uniforms.uF.value.set(q.f, q.k); }); rend.render(tlo, kam); rend.render(SCENY[q.i].s, kam);
      const g = kolka[q.i]; g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(r / 100).toFixed(4)})`); g.style.setProperty('--g', String(100 / r)); g.style.setProperty('--d', String(lerp(30, 90, q.e))); g.parentNode.appendChild(g); q.x = x; q.y = y; q.r = r; if (q.i === K()) { teraz = q; podpisz(q, d); } } };

  // nazwy części pod soczewką: płaty i sieci dostają nazwę tam, gdzie pod szkłem leży środek ich widocznej plamy, a struktury obwodu w swoich miejscach. Nazwa trzyma się
  // swojego miejsca, dopóki się w nim mieści; kiedy musi je zmienić, gaśnie i wraca w nowym, a na innej nazwie nie leży nigdy
  const PROBA = [[], []]; { const q = pow.getAttribute('position').array, m = pow.getAttribute('normal').array; for (let i = 0; i < n; i += 23) { if (m[i * 3] > -.15) continue; for (const [g, c0, ile, nic] of [[0, 0, 4, 6], [1, 8, 8, 7]]) { let naj = wagi[nic * n + i], k = -1; for (let c = 0; c < ile; c++) { const w = wagi[(c0 + c) * n + i]; if (w > naj) { naj = w; k = c; } } if (k >= 0 && naj > 150) PROBA[g].push([k, q[i * 3], q[i * 3 + 1], q[i * 3 + 2]]); } } }
  const M4 = new THREE.Matrix4();
  const podpisz = (q, d) => { const jest = [], w = [], stoi = (z) => tagi.find((f) => f.cel && f.t === z), teras = performance.now(); if (q.e > .97) { const lew = kam.position.x < 0 ? 1 : -1; M4.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse); const rzut = (a, b, c) => { v3.set(a * lew, b, c).applyMatrix4(M4); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
      if (q.i === 2) for (const [z, a, b, c, o] of NZ[2].slice(0, W < 480 ? 2 : 4)) { const [x, y] = rzut(a, b, c); w.push({ t: z, x, y, k: 1, d: o }); }
      else { if (!q.i && q.f > .5 && q.k < .62) { const B2 = [[], []]; for (const [k, ...p] of wl.n.bruzdy) { const z = rzut(...p); if (Math.hypot(z[0] - q.x, z[1] - q.y) < q.r - 16) B2[k].push(z); } B2.forEach((g, k) => { if (g.length < 2) return; const [x, y] = k ? g.reduce((u, v) => (Math.hypot(v[0] - q.x, v[1] - q.y) < Math.hypot(u[0] - q.x, u[1] - q.y) ? v : u)) : g[Math.floor(g.length * .78)]; w.push({ t: NZ[3][k], x, y, k: 1e6, d: k ? 30 : 0, dx: k ? 0 : -1, b: 1 }); }); }
        const G = NZ[q.i].map(() => []); let ile = 0; if (q.i || q.k >= .62) for (const [k, a, b, c] of PROBA[q.i]) { const z = rzut(a, b, c); if (Math.hypot(z[0] - q.x, z[1] - q.y) < q.r - 12) { G[k].push(z); ile++; } }
        G.forEach((g, k) => { const bylo = stoi(NZ[q.i][k]); if (!ile || g.length < ile * (bylo ? .05 : .08)) return; const mx = g.reduce((u, z) => u + z[0], 0) / g.length, my = g.reduce((u, z) => u + z[1], 0) / g.length, [x, y] = g.reduce((u, z) => (Math.hypot(z[0] - mx, z[1] - my) < Math.hypot(u[0] - mx, u[1] - my) ? z : u)); w.push({ t: NZ[q.i][k], x, y, k: g.length * (bylo ? 1.6 : 1) }); }); }
      w.sort((a, b) => b.k - a.k); for (const e of w.slice(0, W < 480 ? 3 : 7)) { const s = e.t.length * (W < 480 ? 3.1 : 3.6) + 9, bylo = stoi(e.t), DY = q.i === 2 ? [e.d, e.d * 1.7, e.d * 2.4, -e.d, 0] : e.b ? [e.d, e.d + 26, e.d - 26, e.d + 50, e.d - 50] : [0, -14, 14, -28, 28, -44, 44]; if (bylo) DY.unshift(bylo.dy);
        for (const dy of DY) { const y = e.y + dy, pol = Math.sqrt(Math.max(0, (q.r - 5) ** 2 - (Math.abs(y - q.y) + 11) ** 2)) - s; if (pol < 0) continue; const x = lim(q.x - pol, q.x + pol, e.x + (e.dx || 0) * (s + 16)); if (jest.some((f) => Math.abs(f.x - x) < f.s + s + 7 && Math.abs(f.y - y) < 26)) continue; jest.push({ t: e.t, x, y, s, dy, ax: e.x, ay: e.y }); break; } } }
    const f = d === null ? 1 : 1 - Math.exp(-d * (chw ? 14 : 5)), zgas = (z) => { z.cel = null; z.zszedl = teras; };
    for (const z of tagi) { if (!z.cel) continue; const e = jest.find((o) => o.t === z.t && !o.ma); if (!e || (d !== null && (Math.abs(e.dy - z.dy) > 1 || Math.hypot(e.x - z.x, e.y - z.y) > 44))) { zgas(z); continue; } e.ma = z; z.cel = e; z.x += (e.x - z.x) * f; z.y += (e.y - z.y) * f; z.ax += (e.ax - z.ax) * f; z.ay += (e.ay - z.ay) * f; }
    for (const e of jest) if (!e.ma) { const z = tagi.find((o) => !o.cel && teras - o.zszedl > 280) || (d === null && tagi.find((o) => !o.cel)); if (!z) break; Object.assign(z, { cel: e, t: e.t, x: e.x, y: e.y, ax: e.ax, ay: e.ay, s: e.s, dy: e.dy }); e.ma = z; z.e.textContent = e.t; }
    const lezy = []; for (const z of [...jest.map((e) => e.ma).filter(Boolean), ...tagi.filter((o) => !o.cel && teras - o.zszedl < 280)]) { const nad = lezy.some((o) => Math.abs(o.x - z.x) < o.s + z.s + 1 && Math.abs(o.y - z.y) < 22); if (nad !== z.skryty) { z.skryty = nad; z.e.style.visibility = z.l.style.visibility = nad ? 'hidden' : ''; } if (!nad) lezy.push(z); }
    for (const z of tagi) { z.e.classList.toggle('on', !!z.cel); if (!z.cel) { z.l.classList.remove('on'); continue; } const s = z.s; z.l.classList.toggle('on', Math.abs(z.ax - z.x) > s + 2 || Math.abs(z.ay - z.y) > 13); z.e.style.transform = `translate(${z.x.toFixed(1)}px,${z.y.toFixed(1)}px) translate(-50%,-50%)`; const bx = lim(z.x - s + 6, z.x + s - 6, z.ax), by = Math.abs(z.ay - z.y) > 13 ? z.y + Math.sign(z.ay - z.y) * 11 : z.y, [a, b] = z.l.children; a.setAttribute('x1', bx); a.setAttribute('y1', by); a.setAttribute('x2', z.ax); a.setAttribute('y2', z.ay); b.setAttribute('cx', z.ax); b.setAttribute('cy', z.ay); } };

  // palec na soczewce przesuwa soczewkę, obok niej obraca mózg, a naciśnięcie bez ruchu otwiera dymek nazwy
  const naSocz = (x, y) => teraz && Math.hypot(x - teraz.x, y - teraz.y) < teraz.r + 8, wRamce = (x, y) => [lim(R * .3, obsz[2] - R * .3, x), lim(R * .3, obsz[3] - R * .3, y)];
  cv.addEventListener('pointerdown', (e) => { if (!gotowe || e.button) return; const b = cv.getBoundingClientRect(); ciagnal = false; vo = 0; chw = { na: naSocz(e.clientX - b.left, e.clientY - b.top), x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, c: [teraz.x, teraz.y], id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (z) {} rusz(); });
  cv.addEventListener('pointermove', (e) => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (!chw) { cv.style.cursor = podPalcem(x, y) ? 'pointer' : naSocz(x, y) ? 'move' : 'grab'; return; } if (e.pointerId !== chw.id) return; const dx = e.clientX - chw.x, dy = e.clientY - chw.y;
    if (!ciagnal) { if (Math.hypot(dx, dy) < 5) return; ciagnal = true; zamknij(); } if (chw.na) reka = wRamce(chw.c[0] + e.clientX - chw.x0, chw.c[1] + e.clientY - chw.y0); else { vo = -dx * .0065; ob += vo; poch = lim(-1.2, 1.2, poch + (e.pointerType === 'touch' ? 0 : dy * .0065)); chw.x = e.clientX; chw.y = e.clientY; } });
  for (const z of ['pointerup', 'pointercancel']) cv.addEventListener(z, () => { chw = null; rusz(); });
  cv.addEventListener('keydown', (e) => { const k = gotowe && !(e.altKey || e.metaKey || e.ctrlKey) && { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k) return; e.preventDefault(); if (e.shiftKey) { const c = reka || [teraz.x, teraz.y]; reka = wRamce(c[0] + k[0] * 18, c[1] + k[1] * 18); } else { ob -= k[0] * .12; poch = lim(-1.2, 1.2, poch - k[1] * .1); } rusz(); klatka(spokoj ? null : .03); });
  // przeglądarka może odebrać stronie grafikę 3D: wtedy wraca zdjęcie, a mózg dopiero, kiedy ją odda
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); zamknij(); gotowe = false; rama.classList.remove('so-jest'); });
  cv.addEventListener('webglcontextrestored', () => { gotowe = true; uloz(); rama.classList.add('so-jest'); rusz(); });
  await spoczynek(); for (const s of [BAZA, ...SCENY]) { rzuc(1, [0, 0]); try { await rend.compileAsync(s.s, kam); } catch (e) {} } await spoczynek(); gotowe = true;
  uloz = () => { const w = pole.clientWidth; if (!w) return; W = w; H = pole.clientHeight; const p = postawSocz(rama, W, H); r0 = p.r0; slot = p.M; rend.setPixelRatio(Math.min(2, devicePixelRatio || 1)); rend.setSize(W, H, false); ram.setAttribute('viewBox', `0 0 ${W} ${H}`);
    obsz = p.tel ? [0, 0, W, H - p.pas] : [0, 0, W - p.pas, H]; R = Math.min(obsz[2], obsz[3] * 1.1) * .31; fit = Math.min(obsz[2] / 196, obsz[3] / 172) * MM / H; mini = 1.68 * r0 / 180 * MM / H; reka = null; SO.forEach((q) => { q.c = null; }); kam.aspect = W / H; kam.updateProjectionMatrix(); P0.copy(kam.projectionMatrix); klatka(gra && !spokoj ? 0 : null); };
  // rycina, której kroki ktoś zmienił, zanim się wczytała, zaczyna od miejsca, w którym stoi
  uloz(); klatka(null); rama.classList.add('so-jest'); rusz();
  // dla stanów, które ogląda audyt i robi zdjęcia: krok i obrót z zewnątrz
  rama.s3 = (q) => { if ('t' in q) { t = q.t; gra = false; } if ('ob' in q) ob = q.ob; if ('t' in q || 'ob' in q) { stan(); klatka(null); } return { t, teraz, ob, socz: SO.map((o) => [Math.round(o.x), Math.round(o.y), +o.u.toFixed(2), +o.k.toFixed(2)]), tagi: tagi.filter((o) => !o.skryty && (o.cel || performance.now() - o.zszedl < 250)).map((o) => [o.t, Math.round(o.x), Math.round(o.y), Math.round(o.s), !!o.cel]) }; };
}
