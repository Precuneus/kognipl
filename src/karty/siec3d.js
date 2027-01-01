// Rycina otwierająca kart sieci w trzech wymiarach (jego słowa, 2027-01-01: *the networks - yes, we want this. make sure to refine them so that
// after rotating they will work properly*). Szklany mózg Atlasu z jedną siecią w środku: jej kora, jej miejsce w prążkowiu i we wzgórzu, po obu
// stronach, a między nimi włókna, których oba końce leżą w tej sieci albo łączą ją z tymi miejscami. Każde włókno niesie własne światło, bo cała
// sieć działa naraz (*the information flow suggest one part of the network communicating... rethink how the flow is drawn*). Dane pisze
// `2027-01-01_sieci-jako-petle/zrodla/dane.py`, teksty są w SIECI_RYC w KartaWiki.astro, ramę i odtwarzacz daje szablon rycin.
import * as THREE from 'three';
import { rozpakuj, raz } from './zgodnosc.js';
import { cicho, naRuch, glosno } from './rycina.js';
import { dymki, zamknij } from './dymki.js';

// t: nazwa i punkt, na który pokazuje (mm MNI, lewa półkula), oraz jej miejsce na starcie w procentach ramki; u: środek i promień uszkodzenia, str: po
// której stronie leży (-1 lewa, 1 prawa, bez tego obie); kora: uszkodzenie tak duże, że
// sięgałoby pod korę, gasi samą korę; kat: o ile dalej ku przodowi stoi kamera na starcie; oko i cialo: skąd dociera bioinformacja
const S = {
  DMN: { t: { k: [-6, 52, 6, 22, 9], s: [-10, 14, 6, 24, 92], w: [-6, -17, 8, 62, 8], d: [-27, -22, -15, 68, 93] }, u: [-27, -22, -15, 24] },
  SN: { t: { k: [-36, 18, 0, 18, 10], s: [-25, -5, 4, 46, 7], w: [-6, -17, 8, 72, 10], d: [-24, -5, -17, 36, 93] }, u: [-36, 16, 0, 20], str: -1 },
  LIM: { t: { k: [-22, 34, -17, 18, 91], s: [-10, 9, -9, 30, 8], w: [-6, -17, 8, 64, 8], d: [-38, 12, -32, 68, 94] }, u: [-16, 44, -12, 36] },
  SMN: { t: { p: [-5, -7, 64, 20, 8], s: [-28, -4, 7, 22, 88], d: [-2.4, -46, -63, 76, 92], w: [-13, -14, 8, 13, 48], k: [-48, -18, 48, 80, 8] }, kat: .62,
    cialo: [[-3, -54, -96], [-3, -49, -74], [-2, -45, -58], [-4, -38, -42], [-7, -29, -20], [-11, -21, -4], [-14, -19, 5]] },
  VAN: { t: { k: [-50, 22, 10, 82, 10], s: [-25, -6, 4, 56, 93], w: [-6, -17, 8, 48, 7], d: [-56, -48, 24, 22, 10] }, u: [-54, -44, 24, 26], str: 1, prawa: true },
  CN: { t: { k: [-44, 50, 6, 18, 9], s: [-18, 12, 9, 24, 93], w: [-8, -13, 9, 52, 7], d: [-50, -52, 46, 82, 9] }, u: [-43, 36, 12, 50], str: -1, kora: true },
  VIS: { t: { w: [-23, -25, -7, 50, 94], k: [-8, -88, 4, 74, 9], d: [-14, 30, -22, 14, 91] }, u: [-42, -74, -6, 27],
    oko: [[-30, 58, -26], [-14, 30, -22], [-4, 6, -19], [-10, -8, -17], [-18, -18, -13], [-23, -25, -7]] },
  // karta Podział mózgu: jeden obszar świeci stale, a krok zmienia jego towarzystwo. stany: które bryły pliku należą do kroku i w jakim kolorze
  PODZIAL: { t: { o: [-26, 32, -17, 20, 91] }, el: -.12, kat: .12, stany: [[[1], '#4f86c9'], [[2], '#8fa3db'], [[3, 4, 5], '#6bb58c']] },
  // karta Układ limbiczny: te same struktury w trzech ujęciach. barwy: kolor każdej bryły pliku w kolejnych krokach, null gasi ją do szarości, '' chowa
  // wazne: nazwy, których struktura świeci w kroku; pozostałe przygasają w swoich miejscach
  // wglebi: bryła schowana w innej, w ostatnim kroku widać ją na wskroś (jądro środkowe w ciele migdałowatym)
  LIMB: { wglebi: 3, wazne: { 1: ['h', 'a', 'z'], 2: ['h', 'a', 'p'] }, t: { h: [-27, -24, -13, 62, 93], a: [-24, -7, -13, 30, 93], z: [-6, 6, 36, 20, 8], p: [-5, -5, -11, 74, 9] }, el: .06, barwy: [['#f0b64e', '#6fa8d6', '#c77fbe'], ['', '#6fa8d6', ''], ['#f0b64e', '#e58e76', null], ['#f0b64e', '#e58e76', '#a9b26f'], ['#f0b64e', null, '#a9b26f'], ['#f0b64e', '#e58e76', null], ['#f0b64e', '#9ccf8e', null], ['#f0b64e', '#6fa8d6', null], ['', '#e58e76', '']] },
  // karta Układ nagrody: obwód z biegnącym światłem. gasnie: bryły przygaszone w kroku, żeby świeciło samo jądro półleżące
  NAG: { wazne: { 2: ['s'] }, t: { k: [-24, 34, -18, 18, 91], s: [-10, 10, -8, 32, 8], w: [-6, -16, 8, 62, 8], m: [-7, -18, -13, 66, 94] }, bezroli: true, gasnie: { 2: [0, 2, 3] } },
  DAN: { t: { k: [-28, -2, 54, 22, 8], s: [-15, 0, 20, 20, 92], w: [-8, -13, 8, 58, 94], d: [-26, -62, 58, 80, 9] }, u: [-30, -72, 40, 24], str: -1 },
};
const TRWA = [10, 8, 9], B = [0, 10, 18, 27], CEL = [0, -20, 3], AD = '/images/karty/sieci/';
export const spoczynek = () => new Promise((r) => { let z = setTimeout(kon, 180); const k = setTimeout(kon, 2500), n = () => { clearTimeout(z); z = setTimeout(kon, 180); }; addEventListener('scroll', n, { passive: true }); function kon() { clearTimeout(z); clearTimeout(k); removeEventListener('scroll', n); r(); } });
// trzy soczewki stoją w tych samych miejscach na obu rycinach karty: na komputerze w słupku po prawej, na telefonie pod mózgiem
export function postawSocz(rama, W, H) {
  const tel = W < 480, wasko = W < 305, r0 = tel ? Math.min(W * .105, 42) : H * .102, pas = 2 * r0 + (wasko ? 54 : tel ? 38 : 52), M = [0, 1, 2].map((i) => (tel ? [W * (.2 + .3 * i), H - pas + r0 + 6, r0] : [W - pas / 2 - 4, H * (.145 + .33 * i), r0]));
  rama.querySelectorAll('.so-sl').forEach((e, i) => { const [x, y, r] = M[i]; Object.assign(e.style, { left: x - r + 'px', top: y - r + 'px', width: 2 * r + 'px', height: 2 * r + 'px' }); }); rama.querySelectorAll('.so-naz').forEach((e, i) => Object.assign(e.style, { left: M[i][0] + 'px', top: M[i][1] + M[i][2] + 9 + 'px' }));
  rama.classList.toggle('so-wasko', wasko); rama.classList.add('so-ust'); return { tel, r0, pas, M };
}
// na jednej stronie gra naraz jedna rycina: ta, którą ktoś włączył, a bez tego ta bliżej środka ekranu
const GRY = []; let wybrana = null;
export const budz = (g) => { if (g) wybrana = g; GRY.forEach((x) => x.rusz()); };
export const zglos = (g) => { GRY.push(g); if (GRY.length !== 2) return; let z = 0; addEventListener('scroll', () => { if (!z) z = setTimeout(() => { z = 0; budz(); }, 200); }, { passive: true }); };
export const kolej = (g) => { const c = GRY.length < 2 ? [] : GRY.filter((x) => x.chce()); if (c.length < 2) return true; if (c.includes(wybrana)) return wybrana === g; const od = (x) => { const b = x.rama.getBoundingClientRect(); return Math.abs((b.top + b.bottom - innerHeight) / 2); }; return c.reduce((a, b) => (od(b) < od(a) ? b : a)) === g; };
const gran = (x) => Math.max(-1.35, Math.min(1.35, x)), EL_ = Math.atan2(150, Math.hypot(420, 165));

// plik sieci: bryły (kora, prążkowie, wzgórze i, kiedy jest, czwarta struktura), a za nimi włókna
export function czytaj(b) {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), out = { bryly: [] }; let o = 4;
  const i16 = (n) => { const a = new Int16Array(b.slice(o, o + n * 2).buffer); o += n * 2; return a; };
  for (let k = d.getUint32(0, true); k; k--) {
    const n = d.getUint32(o, true), m = d.getUint32(o + 4, true); o += 8; const p = i16(n * 3), f = new Float32Array(p.length); for (let i = 0; i < p.length; i++) f[i] = p[i] / 50;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(i16(m * 3).buffer), 1)); g.computeVertexNormals(); out.bryly.push(g);
  }
  if (o < b.byteLength) { const n = d.getUint32(o, true), m = d.getUint32(o + 4, true); o += 8; const c = b.subarray(o, o + n), r = b.subarray(o + n, o + 2 * n); o += 2 * n; out.wl = { c, r, p: i16(m * 3) }; }
  return out;
}
const VS = 'varying vec3 vN,vV,vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}';
const srodek = (g) => { const p = g.getAttribute('position').array, c = [0, 0, 0]; for (let i = 0; i < p.length; i++) c[i % 3] += p[i]; return c.map((x) => x * 3 / p.length); };

// wszystkie włókna sieci naraz. r: 0 między obszarami kory (w obie strony), 1 z kory do prążkowia, 2 ze wzgórza do kory, 3 rysowane, bo traktogram ich nie
// oddaje: z prążkowia przez gałkę bladą do wzgórza, z oczu i z ciała. e: 1, kiedy koniec włókna leży w uszkodzeniu
function wlokna(K, { bryly, wl }) {
  const F = []; let o = 0; for (let i = 0; i < wl.c.length; i++) { const f = []; for (let j = 0; j < wl.c[i]; j++, o += 3) f.push([wl.p[o] / 50, wl.p[o + 1] / 50, wl.p[o + 2] / 50]); F.push({ f, r: wl.r[i] }); }
  const U = K.u, pada = (e) => U && Math.hypot((K.str ? -K.str * e[0] : -Math.abs(e[0])) - U[0], e[1] - U[1], e[2] - U[2]) < U[3]; let zyw = 0, wsz = 0;
  for (const x of F) { const [a, b] = [x.f[0], x.f[x.f.length - 1]]; x.e = (!(K.kora && x.r === 2) && pada(a)) || (!(K.kora && x.r === 1) && pada(b)) ? 1 : 0; if (x.r === 1) { wsz++; if (!x.e) zyw++; } }
  const wiazka = (pk, ile, r, kroki, e) => { for (const s of [1, -1]) for (let i = 0; i < ile; i++) { const g = i * 2.4, k = r(i), d = [Math.cos(g) * k, Math.sin(g) * k, Math.sin(g * 1.7) * k];
    F.push({ f: new THREE.CatmullRomCurve3(pk(i).map((p) => new THREE.Vector3((p[0] + d[0]) * s, p[1] + d[1], p[2] + d[2])), false, 'centripetal').getPoints(kroki).map((v) => [v.x, v.y, v.z]), r: 3, e: e(i) }); } };
  if (wsz) { const a = srodek(bryly[1]), b = srodek(bryly[2]); wiazka(() => [a, [(a[0] - 17) / 2, (a[1] - 5) / 2, (a[2] - 3) / 2], [-17, -5, -3], [-12.5, -9, -3.5], [-8.5, -13, 1], b], 9, (i) => i % 3 * .8 + .5, 22, (i) => (i / 9 >= zyw / wsz ? 1 : 0)); }
  // z każdego oka połowa włókien zostaje po swojej stronie, a połowa krzyżuje się na środku; włókna z ciała krzyżują się w rdzeniu przedłużonym wszystkie
  const przez = (w, kr) => w.map((p, j) => [kr ? (j < 2 ? p[0] : j === 2 ? 0 : -p[0]) : p[0], p[1], p[2]]);
  if (K.oko) wiazka((i) => przez(K.oko, i % 2), 14, (i) => Math.sqrt(i / 14) * 1.6, 44, () => 0);
  if (K.cialo) wiazka(() => przez(K.cialo, true), 14, (i) => Math.sqrt(i / 14) * 1.6, 44, () => 1);
  let np = 0; for (const x of F) np += x.f.length; const ps = new Float32Array(np * 6), tg = new Float32Array(np * 6), at = new Float32Array(np * 8), ix = []; let v = 0;
  F.forEach((x, i) => { let mm = 0; const fa = (i * .6180339) % 1, f = x.f, L = f.length; for (let j = 0; j < L; j++) {
    if (j) mm += Math.hypot(f[j][0] - f[j - 1][0], f[j][1] - f[j - 1][1], f[j][2] - f[j - 1][2]); const a = f[Math.max(0, j - 1)], b = f[Math.min(L - 1, j + 1)];
    for (let s = 0; s < 2; s++) { const q = v + s; ps.set(f[j], q * 3); tg.set([b[0] - a[0], b[1] - a[1], b[2] - a[2]], q * 3); at.set([s * 2 - 1, mm, fa, x.e + (x.r === 3 ? 2 : 0)], q * 4); }
    if (j < L - 1) ix.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); v += 2; } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(ps, 3)); g.setAttribute('aT', new THREE.BufferAttribute(tg, 3)); g.setAttribute('aW', new THREE.BufferAttribute(at, 4)); g.setIndex(ix); return g;
}

export async function siec3d(rama) {
  const kod = rama.dataset.siec, K = S[kod], EL0 = K.el ?? EL_, stale = !!(K.stany || K.barwy), zawsze = stale || !!K.wazne, kolor = rama.dataset.kolor, $ = (q) => rama.querySelector(q), pole = $('.ryc-pole'), lin = $('.s3-lin'), rola = $('.s3-rola'), obraz = $('.s3-obraz'), wroc = $('.s3-wroc'), graj = $('.ryc-graj');
  const zd = [...rama.querySelectorAll('.ryc-zd')], cz = [...rama.querySelectorAll('.ryc-os button')], tagi = [...rama.querySelectorAll('.ryc-tag[data-n]')].map((e) => { const q = K.t[e.dataset.n]; return { e, p: q.slice(0, 3), x: q[3], y: q[4] }; });
  const LS = [...rama.querySelectorAll('.so-l')], LP = [...rama.querySelectorAll('.so-sl')], LN = [...rama.querySelectorAll('.so-naz')], linie = [...lin.querySelectorAll('g')].map((g) => [g.children[0], g.children[1]]);
  let t = 0, krok = -1, gra = !cicho(), rysuj = () => {}, widac = false, patrzy = false, ost = 0, biegnie = false, zegar = 1.3, spokoj = cicho(); const ILE = [-1, -1, -1];
  const krokT = () => { let k = 0; while (k < 2 && t >= B[k + 1]) k++; return k; };
  const stan = () => { const st = t >= B[3] ? 'od-nowa' : gra ? 'gra' : 'stoi'; graj.dataset.stan = st; graj.setAttribute('aria-label', { 'od-nowa': 'Od początku', gra: 'Pauza', stoi: 'Odtwórz' }[st]); };
  const klatka = () => { const k = krokT(); if (k !== krok) { krok = k; zamknij(); zd.forEach((e, i) => e.classList.toggle('on', i === k)); cz.forEach((e, i) => (i === k ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current')));
    [LS, LP, LN].forEach((a) => a.forEach((e, i) => e.classList.toggle('on', i === k))); LP.forEach((e, i) => (i === k ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current')));
    if (K.wazne) tagi.forEach((x, i) => { const b = !!K.wazne[k] && !K.wazne[k].includes(x.e.dataset.n); x.e.classList.toggle('s3-blado', b); linie[i][0].parentNode.classList.toggle('s3-blado', b); });
    const nz = !k || zawsze; rama.classList.toggle('s3-gdzie', nz); tagi.forEach((x) => { x.e.tabIndex = nz ? 0 : -1; }); rola.classList.toggle('on', k === 1 && !stale && !K.bezroli); rola.setAttribute('aria-hidden', String(k !== 1)); }
    cz.forEach((e, i) => { const q = Math.round(Math.max(0, Math.min(1, (t - B[i]) / TRWA[i])) * 250) / 250; if (q !== ILE[i]) e.style.setProperty('--ile', String((ILE[i] = q))); }); rysuj(k); };
  // historia zatrzymuje się na końcu albo na pauzie, a światło razem z nią; mózg obraca się zawsze. Kiedy czytelnik ma otwarty dymek albo doszedł do nazwy
  // klawiaturą, światło biegnie dalej, a krok czeka, bo zmiana kroku zamknęłaby mu to, co czyta
  let klaw = false, naNazwie = false; document.addEventListener('keydown', () => { klaw = true; }, true); document.addEventListener('pointerdown', () => { klaw = false; }, true);
  tagi.forEach(({ e }) => { e.addEventListener('focusin', () => { naNazwie = klaw; }); e.addEventListener('focusout', () => { naNazwie = false; }); });
  const czyta = () => (!krok || zawsze) && (naNazwie || tagi.some((x) => x.e.getAttribute('aria-expanded') === 'true'));
  let ruch = () => false;
  let wolno = () => {};
  const petla = (n) => { const d = Math.min(.1, (n - (ost || n)) / 1000); if (ost) wolno(d); ost = n; const jedzie = ruch(d), idzie = gra && patrzy && !spokoj && kolej(ja); if (idzie) { zegar += d; if (!czyta()) t = Math.min(B[3], t + d); if (t >= B[3]) { gra = false; stan(); budz(); } } klatka(); if (widac && (idzie || jedzie)) requestAnimationFrame(petla); else { biegnie = false; ost = 0; } };
  const rusz = () => { spokoj = cicho(); stan(); if (!biegnie && widac) { biegnie = true; requestAnimationFrame(petla); } };
  const ja = { rama, rusz, chce: () => gra && patrzy && widac }; zglos(ja);
  graj.addEventListener('click', () => { patrzy = true; if (t >= B[3]) { t = 0; gra = true; } else gra = !gra; if (gra) budz(ja); else rusz(); });
  cz.forEach((e, i) => e.addEventListener('click', () => { glosno(rama); patrzy = true; t = cicho() ? B[i + 1] - .01 : B[i]; gra = !cicho(); budz(ja); })); LP.forEach((e, i) => e.addEventListener('click', () => cz[i].click()));
  let soczewki = LP.length ? new ResizeObserver(() => postawSocz(rama, pole.clientWidth, pole.clientHeight)) : null; if (soczewki) { postawSocz(rama, pole.clientWidth, pole.clientHeight); soczewki.observe(pole); }
  naRuch((c) => { spokoj = c; if (!c && t < B[3]) t = B[krok]; gra = !c && t < B[3]; rusz(); });
  new IntersectionObserver((es) => { const e = es[es.length - 1]; widac = e.isIntersecting; patrzy = e.intersectionRatio >= .5 || e.intersectionRect.height > innerHeight * .6 || (patrzy && e.intersectionRatio > .1); if (widac) rusz(); }, { threshold: [0, .1, .3, .5, .7] }).observe(rama); stan(); klatka();

  const bez = () => { rama.classList.add('s3-bez'); const c = $('canvas'); obraz.alt = c.getAttribute('aria-label').split('. ')[0] + '.'; c.style.display = 'none'; };
  // dopóki ręka przewija stronę, zdjęcie zastępuje mózg, a praca czeka na chwilę spokoju, najwyżej dwie i pół sekundy
  await spoczynek(); let rend; try { rend = new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: (devicePixelRatio || 1) < 2, alpha: true }); } catch (e) { bez(); return; }
  // szkło to powierzchnia Atlasu z jedną trzecią trójkątów. Dane rozpakowują się po kolei z oddechem pomiędzy, więc na wolnym telefonie strona dalej się przewija
  const oddech = () => new Promise((r) => setTimeout(r)); let dane, wsp, pow;
  try { const b = await Promise.all([fetch(AD + kod + '.bin').then(rozpakuj), raz(AD + 'wspolne.bin'), raz(AD + 'szklo.bin')]); dane = czytaj(b[0]); await oddech(); wsp = czytaj(b[1]); await oddech(); pow = czytaj(b[2]).bryly[0]; await oddech(); } catch (e) { bez(); return; }
  rend.setClearColor(0, 0); rend.debug.checkShaderErrors = false; const WS = { uT: { value: 0 }, uGas: { value: 0 }, uU: { value: new THREE.Vector4(...(K.u || [0, 0, 0, 0])) }, uPx: { value: .001 }, uD: { value: 380 }, uStr: { value: K.str || 0 } };
  const mat = (kol, a0, a1, sw, zyje = 1) => new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...WS,uK:{value:new THREE.Color(kol)},uA:{value:new THREE.Vector3(a0,a1,sw)},uZ:{value:zyje},uW:{value:1}},vertexShader:VS,
   fragmentShader:'uniform vec3 uK,uA;uniform vec4 uU;uniform float uGas,uZ,uD,uStr,uW;varying vec3 vN,vV,vP;void main(){vec3 n=normalize(vN),v=normalize(vV);float d=abs(dot(n,v)),br=pow(1.-d,2.2),s=.5+.5*max(0.,abs(dot(n,normalize(vec3(-.35,.75,.55)))));vec3 k=uK*s*uA.z+vec3(.9,.93,1.)*br*.16*uA.z;float a=uA.x+uA.y*br;float w=uU.w>0.?smoothstep(uU.w,uU.w*.72,distance(vec3(uStr==0.?-abs(vP.x):vP.x*-uStr,vP.yz),uU.xyz))*uGas*uZ:0.;k=mix(k,vec3(.42,.4,.37)*(s*.5+br*.6),w);a=mix(a,a*.06+br*.2,w);a*=mix(1.,mix(1.,.42,clamp((vV.z-uD+75.)/150.,0.,1.)),uZ);if(uW<.004)discard;gl_FragColor=vec4(k,a*uW);\n#include <colorspace_fragment>\n}'});
  const matW = (kol) => new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,uniforms:{...WS,uK:{value:new THREE.Color(kol)},uPx:WS.uPx,uD:WS.uD},
   vertexShader:'attribute vec3 aT;attribute vec4 aW;uniform float uPx,uD,uT;varying float vX,vL,vE,vG,vO;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vec3 t=normalize((modelViewMatrix*vec4(aT,0.)).xyz),b=cross(t,normalize(-m.xyz));float l=length(b);b=l>.001?b/l:vec3(1.,0.,0.);vO=step(1.5,aW.w);vE=aW.w-2.*vO;float f=fract((uT*40.-aW.y)/92.+aW.z);vL=pow(1.-f,6.);vX=aW.x;float r=max(.15+.2*vL+.1*vO,uPx*-m.z*(1.+.5*vL));m.xyz+=b*aW.x*r;vG=clamp((-m.z-uD+75.)/150.,0.,1.);gl_Position=projectionMatrix*m;}',
   fragmentShader:'uniform vec3 uK;uniform float uGas;varying float vX,vL,vE,vG,vO;void main(){float w=sqrt(max(0.,1.-vX*vX)),z=1.-uGas*vE,p=vL*z;vec3 k=mix(vec3(.3,.29,.27),mix(uK,vec3(1.),.12+.2*vO),z);k=mix(k,vec3(1.,.97,.9),p*.88);float a=mix(.17+.2*vO,.95,p)*mix(1.,.42,vG)*mix(.55,1.,w)*mix(.45,1.,z);gl_FragColor=vec4(k,a);\n#include <colorspace_fragment>\n}'});
  // sama głębia, liczona tym samym działaniem co w VS, bo inna kolejność mnożenia zaokrągla inaczej i zostawia na szkle czarne punkty. Gotowy materiał three rysowałby przezroczyste bryły dwa razy i w każdej klatce zmieniał program karty graficznej
  const gleb = new THREE.ShaderMaterial({ colorWrite: false, transparent: true, side: THREE.DoubleSide, vertexShader: 'void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;}', fragmentShader: 'void main(){gl_FragColor=vec4(0.);}' }), G = new THREE.Scene(), siat = (g, m, kol, s = 1) => { const x = new THREE.Mesh(g, m); x.renderOrder = kol; x.scale.x = s; G.add(x); return x; };
  const warstwa = (g, m, kol) => { for (const s of [1, -1]) { siat(g, gleb, kol, s); siat(g, m, kol + .1, s); } };
  // od dołu: blade struktury pod korą, kora sieci, szkło, a nad nim, z głębią liczoną od nowa, struktury sieci i włókna
  wsp.bryly.forEach((g, i) => { const m = mat('#8d8577', i < 3 ? .07 : .04, .42, .9, 0); siat(g, m, 3); siat(g, m, 3, -1); });
  const KORA = [], GRUPY = [], BARWY = [], GAS = [];
  if (K.barwy) K.barwy.forEach((b, i) => { const pl = [1, 5, 6, 7, 8].includes(i), m = mat(b[0] || '#8d8577', pl ? .3 : .78, pl ? .5 : .2, 1.15); m.uniforms.uW.value = b[0] ? 1 : 0; BARWY.push({ m, b, w: i === K.wglebi, c: b.map((x) => new THREE.Color(x || '#8d8577')) }); const w = i === K.wglebi; for (const q of [1, -1]) { if (!pl && !w) siat(dane.bryly[i], gleb, 6.4, q); siat(dane.bryly[i], m, pl ? 6.35 : w ? 6.7 : 6.5, q); } });
  else if (K.stany) { K.stany.forEach(([ktore, kol], g) => ktore.forEach((i) => { const gl = i > 3, m = mat(kol, gl ? .6 : .2, gl ? .36 : .44, 1.05); m.uniforms.uW.value = g ? 0 : 1; GRUPY.push({ m, g }); for (const q of [1, -1]) siat(dane.bryly[i], m, gl ? 6.8 : 5, q); })); const o = mat(kolor, .5, .5, 1.25); for (const q of [1, -1]) siat(dane.bryly[0], o, 6.6, q); }
  else { const mk = mat(kolor, .2, .44, 1); GAS.push([0, mk]); KORA.push(siat(dane.bryly[0], mk, 5), siat(dane.bryly[0], mk, 5, -1)); }
  siat(pow, gleb, 6); siat(pow, mat('#b9b2a5', .03, .34, .62, 0), 6.1);
  const punkt = new THREE.BufferGeometry(); punkt.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); const cz0 = siat(punkt, gleb, 6.3); cz0.frustumCulled = false; cz0.onBeforeRender = (r) => { r.state.buffers.depth.setMask(true); r.clearDepth(); };
  if (!stale) { const m3 = mat(kolor, .5, .4, 1), m1 = mat(kolor, .82, .18, 1.2, K.kora ? 0 : 1), m2 = mat(kolor, .82, .18, 1.2, K.kora ? 0 : 1); GAS.push([3, m3], [1, m1], [2, m2]); if (dane.bryly[3]) warstwa(dane.bryly[3], m3, 6.4); warstwa(dane.bryly[1], m1, 6.5); warstwa(dane.bryly[2], m2, 6.7);
  siat(wlokna(K, dane), matW(kolor), 7).frustumCulled = false; }

  // w bok mózg obraca się w jednym rozmiarze i nigdy nie wychodzi z ramki: odległość kamery zależy od jej wysokości, z tablicy liczonej raz na całą turę
  const kam = new THREE.PerspectiveCamera(26, 1, 10, 2000), cel = new THREE.Vector3(...CEL), ks = []; kam.up.set(0, 0, 1);
  { const g = pow.getAttribute('position').array; for (let i = 0; i < g.length; i += 3 * 17) ks.push([g[i] - CEL[0], g[i + 1] - CEL[1], g[i + 2] - CEL[2]]); for (const p of K.oko || []) for (const s of [1, -1]) ks.push([p[0] * s - CEL[0], p[1] - CEL[1], p[2] - CEL[2]]); }
  let DAL = [], W = 0, H = 0, ob = 0, poch = 0, vo = 0, vp = 0, jedzie = false, powrot = false, chw = null, bok = K.prawa ? 1 : -1;
  const licz = (i) => { if (DAL[i]) return DAL[i]; const e = -1.35 + i * .15, ce = Math.cos(e), se = Math.sin(e), ty = Math.tan(Math.PI / 180 * 13) * .935, tx = ty * W / H; let r = 0;
    for (let j = 0; j < 24; j++) { const A = j * Math.PI / 12, ca = Math.cos(A), sa = Math.sin(A); for (const q of ks) { const ku = q[0] * ce * ca + q[1] * ce * sa + q[2] * se; r = Math.max(r, Math.abs(-q[0] * sa + q[1] * ca) / tx + ku, Math.abs(-q[0] * se * ca - q[1] * se * sa + q[2] * ce) / ty + ku); } } return (DAL[i] = r); };
  const ustaw = () => { const l = K.prawa ? 1 : -1, az = Math.atan2(165, 420 * l) + ob + (K.kat || 0) * l, el = gran(EL0 + poch), x = (el + 1.35) / .15, i = Math.min(17, Math.floor(x)), r = licz(i) + (licz(i + 1) - licz(i)) * (x - i);
    kam.aspect = W / H; kam.position.set(CEL[0] + r * Math.cos(el) * Math.cos(az), CEL[1] + r * Math.cos(el) * Math.sin(az), CEL[2] + r * Math.sin(el)); kam.lookAt(cel); kam.updateProjectionMatrix(); kam.updateMatrixWorld();
    WS.uD.value = r; WS.uPx.value = 1.1 * Math.tan(kam.fov * Math.PI / 360) / (H * rend.getPixelRatio()); const lewa = kam.position.x < 0; if (KORA.length) { KORA[0].renderOrder = lewa ? 5.1 : 5; KORA[1].renderOrder = lewa ? 5 : 5.1; } if (Math.abs(kam.position.x) > 40 && !chw) bok = lewa ? -1 : 1; };
  // nazwa wskazuje półkulę bliższą oku
  const v3 = new THREE.Vector3(), rzut = (p) => { v3.set(p[0] * -bok, p[1], p[2]).project(kam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
  // miejsca nazw: z kilkudziesięciu miejsc u góry i u dołu ramki każda bierze takie, w którym nie zasłania innej nazwy, żadnej kropki ani linii, linie się nie
  // krzyżują i są krótkie. Na starcie najtańsze jest miejsce, które wybrała rycina, więc zmienia się tylko tam, gdzie na węższym ekranie coś by zasłaniało
  const wBok = (q, c, r, m) => Math.abs(q[0] - c[0]) < r[0] + m && Math.abs(q[1] - c[1]) < r[1] + m;
  const przez = (a, b, c, r) => { let u = 0, w = 1; for (const k of [0, 1]) { const d = b[k] - a[k], lo = c[k] - r[k] - 3, hi = c[k] + r[k] + 3; if (Math.abs(d) < 1e-6) { if (a[k] < lo || a[k] > hi) return false; continue; } const p = (lo - a[k]) / d, q = (hi - a[k]) / d; u = Math.max(u, Math.min(p, q)); w = Math.min(w, Math.max(p, q)); } return u < w; };
  const str = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), krzyz = (a, b, c, d) => str(a, b, c) * str(a, b, d) < 0 && str(c, d, a) * str(c, d, b) < 0;
  const brzeg = (c, r, q) => [Math.max(c[0] - r[0] + 10, Math.min(c[0] + r[0] - 10, q[0])), q[1] > c[1] ? c[1] + r[1] : c[1] - r[1]];
  const miejsca = (od) => { if (!W) return; ustaw(); const start = Math.abs(ob) < .02 && Math.abs(poch) < .02, n = tagi.length, P = tagi.map((x) => rzut(x.p)), R = tagi.map((x) => (x.R = [x.e.offsetWidth / 2 + 1, x.e.offsetHeight / 2 + 1])); widok = '';
    const KN = tagi.map((x, i) => { const [s, h] = R[i], y = Math.max(.055 * H + 6, h + 3), out = [], X = [Math.max(s, Math.min(W - s, P[i][0]))]; for (let k = 0; k < 9; k++) X.push(s + (W - 2 * s) * k / 8); for (const a of X) for (const b of [y, y + 2 * h + 5, H - y, H - y - 2 * h - 5]) out.push([a, b, 0]);
      if (start) { const q = [Math.max(s, Math.min(W - s, x.x / 100 * W)), x.y / 100 * H]; out.forEach((c) => { c[2] = 60 + Math.hypot(c[0] - q[0], c[1] - q[1]) * .5; }); out.unshift([...q, 0], [q[0], q[1] + (x.y < 50 ? 1 : -1) * (2 * h + 5), 8]); } return out; });
    const para = (i, a, j, b) => { let k = 0; const A = brzeg(a, R[i], P[i]), C = brzeg(b, R[j], P[j]); if (Math.abs(a[0] - b[0]) < R[i][0] + R[j][0] + 6 && Math.abs(a[1] - b[1]) < R[i][1] + R[j][1] + 3) k += 2000; if (wBok(P[j], a, R[i], 6)) k += 900; if (wBok(P[i], b, R[j], 6)) k += 900;
      if (przez(A, P[i], b, R[j])) k += 600; if (przez(C, P[j], a, R[i])) k += 600; if (krzyz(A, P[i], C, P[j])) k += 250; return k; };
    const sam = (i, a) => a[2] + (wBok(P[i], a, R[i], 8) ? 900 : 0) + (start ? 0 : Math.hypot(a[0] - P[i][0], (a[1] - P[i][1]) * .6) * .5);
    let naj = null, ile = Infinity; for (let proba = 0; proba < 12 && ile > (start ? 1 : 0); proba++) { const M = KN.map((k, i) => k[start && !proba ? 0 : (i * 7 + proba * 11) % k.length]), koszt = (i, a) => { let k = sam(i, a); for (let j = 0; j < n; j++) if (j !== i) k += para(i, a, j, M[j]); return k; };
      for (let r = 0, zm = true; r < 8 && zm; r++) { zm = false; for (let i = 0; i < n; i++) { let b = koszt(i, M[i]); for (const c of KN[i]) { const k = koszt(i, c); if (k < b - .01) { b = k; M[i] = c; zm = true; } } } }
      // dwie nazwy, które lepiej leżałyby na swoich miejscach nawzajem, zamieniają się nimi
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const a = M[i], c = M[j], q = koszt(i, a) + koszt(j, c); const blisko = (k, m) => KN[k].reduce((u, v) => (Math.hypot(v[0] - m[0], v[1] - m[1]) < Math.hypot(u[0] - m[0], u[1] - m[1]) ? v : u)); M[i] = blisko(i, c); M[j] = blisko(j, a); if (koszt(i, M[i]) + koszt(j, M[j]) >= q) { M[i] = a; M[j] = c; } }
      let suma = 0; for (let i = 0; i < n; i++) { suma += sam(i, M[i]); for (let j = 0; j < i; j++) suma += para(i, M[i], j, M[j]); } if (suma < ile) { ile = suma; naj = M; } }
    tagi.forEach((x, i) => { [x.tx, x.ty] = naj[i]; if (od || x.cx === undefined) { x.cx = x.tx; x.cy = x.ty; } }); wroc.classList.toggle('jest', !start); wroc.tabIndex = start ? -1 : 0; };
  let widok = '', gotowe = false, ST = null, NR = -1;
  rysuj = (k) => { if (!gotowe) return; const ide = spokoj || !gra ? 1 : .09; let zmiana = !stale; const krokiem = (u, c) => { if (Math.abs(c - u.value) > .004) { u.value += (c - u.value) * ide; zmiana = true; } else if (u.value !== c) { u.value = c; zmiana = true; } }; BARWY.forEach((x) => { const u = x.m.uniforms, c = x.b[k]; if (x.w) x.m.depthTest = k < 2; krokiem(u.uW, c === '' ? 0 : c ? 1 : .34); if (c !== '' && !u.uK.value.equals(x.c[k])) { const q = u.uK.value, w = x.c[k]; if (Math.abs(q.r - w.r) + Math.abs(q.g - w.g) + Math.abs(q.b - w.b) < .01) q.copy(w); else q.lerp(w, ide); zmiana = true; } }); if (K.gasnie) GAS.forEach(([i, m]) => { const u = m.uniforms.uW; u.value += (((K.gasnie[k] || []).includes(i) ? .16 : 1) - u.value) * ide; }); GRUPY.forEach((x) => { const c = x.g === k ? 1 : 0, u = x.m.uniforms.uW; krokiem(u, c); }); WS.uT.value = zegar; WS.uGas.value = k === 2 ? Math.min(1, (t - B[2]) / 1.6) : 0; const w = [ob, poch, W, H].join(), obrot = w !== widok; if (obrot) { ustaw(); widok = w; } if (zmiana || obrot || NR !== k) { NR = k; if (ST) { rend.setScissorTest(false); rend.setViewport(0, dolem, W, H); } rend.render(G, kam);
    if (ST) { rend.setViewport(0, 0, FW, FH); rend.setScissorTest(true); rend.autoClear = false; const az = Math.atan2(kam.position.y - CEL[1], kam.position.x - CEL[0]), el = Math.asin((kam.position.z - CEL[2]) / kam.position.distanceTo(cel)); MS.forEach((m, i) => ST.odlozona(rend, ST.Z, i, m, FW, FH, az, el)); rend.autoClear = true; rend.setScissorTest(false); } }
    tagi.forEach((x, i) => { const d = Math.abs(x.tx - x.cx) + Math.abs(x.ty - x.cy); if (!obrot && d < .05 && x.byl === k) return; x.byl = k; const u = spokoj || d < .6 ? 1 : .2; x.cx += (x.tx - x.cx) * u; x.cy += (x.ty - x.cy) * u; x.e.style.transform = `translate(${Math.round(x.cx - x.R[0] + 1)}px,${Math.round(x.cy - x.R[1] + 1)}px)`; if (k && !zawsze) return;
      const s = x.R[0] - 9, h = x.R[1] - 1, [a, b] = rzut(x.p), [l, c] = linie[i]; l.setAttribute('x1', Math.max(x.cx - s, Math.min(x.cx + s, a))); l.setAttribute('y1', b > x.cy ? x.cy + h : x.cy - h); l.setAttribute('x2', a); l.setAttribute('y2', b); c.setAttribute('cx', a); c.setAttribute('cy', b); }); };
  const uklada = () => tagi.some((x) => Math.abs(x.tx - x.cx) + Math.abs(x.ty - x.cy) > .6);
  // mózg puszczony w ruchu dojeżdża sam, a ↻ odwozi go najkrótszą drogą tam, skąd ruszył
  ruch = (d) => { if (chw) return true; if (!jedzie) return uklada(); const f = Math.max(.25, Math.min(4, d * 60));
    if (powrot) { const k = spokoj ? 1 : 1 - .86 ** f; ob *= 1 - k; poch *= 1 - k; if (Math.abs(ob) + Math.abs(poch) < .004) { ob = poch = 0; powrot = jedzie = false; miejsca(); } return true; }
    if (spokoj) vo = vp = 0; vo *= .88 ** f; vp *= .88 ** f; ob += vo * f; poch = gran(EL0 + poch + vp * f) - EL0; if (Math.abs(vo) + Math.abs(vp) < .0012) { jedzie = false; miejsca(); } return true; };
  // prędkość liczy się na jedną klatkę z 60 w sekundzie, więc rzut kończy się tak samo na każdym telefonie, a ręka, która przed puszczeniem stanęła, zatrzymuje mózg
  const cv = rend.domElement, pusc = (e) => { if (!chw || (e && e.pointerId !== chw[4])) return; if (!e || e.timeStamp - chw[5] > 80) vo = vp = 0; chw = null; jedzie = true; rusz(); }, tempo = (v, a, dt) => Math.max(-.14, Math.min(.14, v * .4 + a * 16.7 / dt * .6));
  cv.addEventListener('pointerdown', (e) => { if (!gotowe || e.button || e.ctrlKey) return; if (chw) { pusc(); return; } vo = vp = 0; powrot = false; chw = [e.clientX, e.clientY, ob, poch, e.pointerId, e.timeStamp]; try { cv.setPointerCapture(e.pointerId); } catch (x) {} zamknij(); rusz(); });
  cv.addEventListener('pointermove', (e) => { if (!chw || e.pointerId !== chw[4]) return; if (e.pointerType === 'mouse' && !(e.buttons & 1)) { pusc(); return; } const a = -(e.clientX - chw[0]) * .0065, b = e.pointerType === 'touch' ? 0 : (e.clientY - chw[1]) * .0065, dt = Math.max(4, e.timeStamp - chw[5]);
    vo = tempo(vo, a, dt); vp = tempo(vp, b, dt); chw[0] = e.clientX; chw[1] = e.clientY; chw[5] = e.timeStamp; ob += a; poch = gran(EL0 + poch + b) - EL0; });
  cv.addEventListener('pointerup', pusc);
  // palec, który na mózgu zaczął przewijać albo powiększać stronę, oddaje mózg tam, gdzie stał
  cv.addEventListener('pointercancel', (e) => { if (!chw || e.pointerId !== chw[4]) return; ob = chw[2]; poch = chw[3]; pusc(); });
  wroc.addEventListener('click', () => { ob = Math.atan2(Math.sin(ob), Math.cos(ob)); powrot = jedzie = true; cv.focus({ preventScroll: true }); rusz(); });
  cv.addEventListener('keydown', (e) => { const k = gotowe && !(e.altKey || e.metaKey || e.ctrlKey) && { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (!k) return; e.preventDefault(); ob += k[0]; poch = gran(EL0 + poch + k[1]) - EL0; vo = vp = 0; jedzie = true; rusz(); });
  // przeglądarka może odebrać stronie grafikę 3D, na telefonie najczęściej w tle: wtedy wraca zdjęcie, a mózg dopiero, kiedy ją odda
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); zamknij(); obraz.hidden = false; rama.classList.remove('s3-jest'); });
  cv.addEventListener('webglcontextrestored', () => { uloz(); rama.classList.add('s3-jest'); rusz(); });
  // telefon w trybie oszczędzania pokazuje równo 30 obrazów na sekundę i nie jest wolny. Urządzenie, które nie dochodzi do 24, dostaje obraz o ćwierć rzadszy, najwyżej dwa razy
  let gest = 1, sumaD = 0, ileD = 0; wolno = (d) => { if (!gotowe) return; sumaD += d; if (++ileD < 24) return; if (sumaD / ileD > .042 && gest > .6) { gest *= .75; rend.setPixelRatio(Math.min(2, devicePixelRatio || 1) * gest); widok = ''; } sumaD = ileD = 0; };
  const uloz = () => { const w = pole.clientWidth; if (!w) return; W = w; H = pole.clientHeight; DAL = []; rend.setPixelRatio(Math.min(2, devicePixelRatio || 1) * gest); rend.setSize(W, H, false); lin.setAttribute('viewBox', `0 0 ${W} ${H}`); if (ST) stojak(); miejsca(true); klatka(); };
  // soczewki z pierwszej ryciny karty stoją obok mózgu w tych samych miejscach, a mózg dostaje resztę ramki
  let FW = 0, FH = 0, dolem = 0, MS = [];
  const stojak = () => { FW = W; FH = H; const { tel, pas, M } = postawSocz(rama, W, H); dolem = tel ? pas : 0; MS = M; rama.querySelector('.so-ram').setAttribute('viewBox', `0 0 ${W} ${H}`);
    LS.forEach((e, i) => { const [x, y, r] = MS[i]; LS[i].setAttribute('transform', `translate(${x} ${y}) scale(${r / 100})`); LS[i].style.setProperty('--g', String(100 / r)); LS[i].style.setProperty('--d', '30'); });
    if (tel) H -= pas; else W -= pas; };
  dymki(rama, { czynne: () => krok === 0 || zawsze }); await document.fonts.ready;
  // programy karty graficznej powstają, zanim mózg się pokaże, a nie pod palcem
  if (K.stany) try { const M = await import('./soczewki3d.js'); ST = { odlozona: M.odlozona, Z: await M.sceny(JSON.parse(rama.dataset.kolory)) }; for (const q of [...ST.Z.SCENY.map((x) => x.s), ST.Z.tlo]) await rend.compileAsync(q, kam); } catch (e) { ST = null; }
  await spoczynek(); try { await rend.compileAsync(G, kam); } catch (e) {} await spoczynek(); gotowe = true; if (soczewki && ST) soczewki.disconnect(); uloz(); new ResizeObserver(uloz).observe(pole); rama.classList.add('s3-jest'); obraz.addEventListener('transitionend', () => { if (rama.classList.contains('s3-jest')) obraz.hidden = true; }); rusz();
  // dla stanów, które ogląda audyt i robi zdjęcia: krok i obrót z zewnątrz
  rama.s3 = (q) => { if ('t' in q) { t = q.t; gra = false; } if ('ob' in q) { ob = q.ob; poch = q.poch || 0; } miejsca(true); stan(); klatka(); return { bok, r: WS.uD.value, t, ob, poch }; };
}
