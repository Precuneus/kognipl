// Widoki Atlasu Anatomia i MRI (jego słowa, 2026-12-22: *we could have the views actually... default / anatomical / mri?*, potem *go*):
// te same trzy cięcia, a na nich prawdziwa tkanka albo skan. MRI to szablon T1 MNI 2009c, średnia 152 osób, z którego Atlas jest policzony;
// Anatomia to BigBrain, mózg jednego człowieka barwiony na ciała komórek, w dopasowaniu do przestrzeni Atlasu (Xiao i in. 2019). Dane pisze `tkanka.py` obok skryptów objętości.
// Przekrój rysuje się od razu z objętości co 1,5 mm, a kiedy cięcie stanie, dochodzi ostry obraz tego miejsca (jeden plik na milimetr),
// więc suwak odpowiada bez czekania, a czytelnik pobiera tylko miejsca, które ogląda.
import { rozpakuj } from './zgodnosc.js';

const KAT = '/images/mozg-widoki/';
const WERSJA = '?5';   // rośnie, kiedy obrazy się zmieniają, bo przeglądarka trzyma poprzednie pod tym samym adresem
// ramka obrazu w milimetrach MNI, siatka objętości i trzy barwy skali, te same co w `tkanka.py`; skan bierze 14 mm więcej niż ramka mózgu, bo pokazuje też czaszkę
const WID = {
  mri: { x: [-89.75, 89.75], y: [-125.75, 89.75], z: [-77.75, 98.75], n: [120, 144, 118], c: [[0, 0, 0], [120, 118.5, 115], [240, 237, 230]] },
  anatomia: { x: [-75.75, 75.75], y: [-111.75, 75.75], z: [-75.75, 84.75], n: [101, 125, 107], c: [[44, 30, 34], [170, 138, 137], [241, 235, 232]] },
};
const OS = { strzalkowy: 'x', czolowy: 'y', poziomy: 'z' }, LITERA = { strzalkowy: 's', czolowy: 'c', poziomy: 'p' };
// widok Porównanie (`krawedz.js`) kładzie na każdym przekroju oba obrazy: przed krawędzią y albo na lewo od krawędzi x stoi pierwszy z pary,
// po drugiej stronie drugi; krawędzie są w milimetrach Atlasu i zaczynają w środku mózgu
export const PARA = ['mri', 'anatomia'], POROWNANIE = 'porownanie';
export const KRAW = { y: -20, x: 0 };
export const krawPrzekroju = (p) => (p === 'czolowy' ? 'x' : 'y');
export const pierwszy = (p, v) => (p === 'czolowy' ? v < KRAW.x : v > KRAW.y);
export const jestWidokiem = (w) => w === POROWNANIE || !!WID[w];

const objetosci = {};
const plik = (n, priority) => fetch(KAT + n + '.bin' + WERSJA, priority ? { priority } : {}).then((r) => { if (!r.ok) throw new Error(n); return rozpakuj(r); });
// Widok otwiera się na ostrych obrazach swoich cięć i na rzadkiej kopii objętości, punkt co 3 mm (`rzadka.py`), a pełna, co 1,5 mm i siedem razy
// większa, dochodzi w tle: potrzebuje jej dopiero cięcie w ruchu. Rzadka rozciąga się liniowo do pełnej siatki, więc reszta czyta obie tak samo
function zageszczona(r, [NX, NY, NZ]) {
  const cx = (NX + 1) >> 1, cy = (NY + 1) >> 1, cz = (NZ + 1) >> 1, NV = NX * NY * NZ, out = new Uint8Array(2 * NV);
  // punkt pełnej siatki leży o ćwierć pola od swojego punktu rzadkiej, więc bierze trzy czwarte z niego i jedną czwartą z sąsiada
  const para = (n, m) => { const a = new Int32Array(n), b = new Int32Array(n); for (let i = 0; i < n; i++) { a[i] = i >> 1; b[i] = Math.max(0, Math.min(m - 1, (i >> 1) + (i & 1 ? 1 : -1))); } return [a, b]; };
  const [xa, xb] = para(NX, cx), [ya, yb] = para(NY, cy), [za, zb] = para(NZ, cz), w = new Float32Array(cx);
  for (let c = 0, o = 0; c < 2; c++) for (let y = 0; y < NY; y++) for (let z = 0; z < NZ; z++) {
    const f = c * cx * cy * cz, p = f + (ya[y] * cz + za[z]) * cx, q = f + (ya[y] * cz + zb[z]) * cx, s = f + (yb[y] * cz + za[z]) * cx, t = f + (yb[y] * cz + zb[z]) * cx;
    for (let x = 0; x < cx; x++) w[x] = (9 * r[p + x] + 3 * r[q + x] + 3 * r[s + x] + r[t + x]) / 16;
    for (let x = 0; x < NX; x++) out[o++] = 0.75 * w[xa[x]] + 0.25 * w[xb[x]] + 0.5;
  }
  return out;
}
const pelne = {};
export function dociagnijTkanke(w, gotowe) {
  if (w === POROWNANIE) { PARA.forEach((q) => dociagnijTkanke(q, gotowe)); return; }
  if (!pelne[w]) pelne[w] = plik(w, 'low').then((v) => { WID[w].v = v; ostatniaMapa = []; gotowe(w); }).catch(() => { delete pelne[w]; });
}
export function wczytajTkanke(w) {
  if (w === POROWNANIE) return Promise.all(PARA.map(wczytajTkanke));
  if (!objetosci[w]) objetosci[w] = Promise.all([plik(w + '-3mm'), plik(w + '-pole')]).then(([r, f]) => { const v = WID[w].v = WID[w].v || zageszczona(r, WID[w].n); WID[w].f = new Int8Array(f.buffer, f.byteOffset, f.length); return v; })
    .catch((e) => { delete objetosci[w]; throw e; });
  return objetosci[w];
}
// Etykiety Atlasu na obrazie: Atlas ma etykiety lewej półkuli i odbija je na prawą, a skan i tkanka mają własną prawą półkulę i własne
// zakręty (przegląd 2026-12-23: na prawej półkuli BigBrain obrys zakrętu przedśrodkowego stał częściowo na zaśrodkowym). `rejestracja.py`
// liczy dla każdego miejsca obrazu miejsce w rysunku, z którego pochodzi jego etykieta: pole przesunięć co 3 mm, w 0,1 mm, osobne dla obu
// półkul. mapaPlastra zwraca dla każdego pola przekroju numer pola objętości Atlasu, półkulę i to, czy obraz ma tam tkankę
const GX = 26, GY = 63, GZ = 54, NG = GX * GY * GZ;
let ostatniaMapa = [];
// Na mózgu z BigBrain pole przesuwa tylko korę kresomózgowia prawej półkuli: jądra, komory, drogi, hipokamp, móżdżek, wyspa, zakręty przy bruździe
// bocznej i przy bruździe ostrogowej leżą lepiej w miejscach z rysunku (pomiar 2026-12-23), więc te bierze się bez przesunięcia
let stale = null;
function bezRuchu(O) {
  if (!stale) stale = O.RODZAJ.map((r, a) => (a && !(r === 'kora' && !/hipokamp|móżdż|robak|skroniowy górny|skroniowy poprzeczny|płaszczyzna skroniowa|wysp|wieczko ciemieniowe|klinek|językowaty/.test(O.NAZWY[a])) && !/^istota biała/.test(O.NAZWY[a]) ? 1 : 0));
  return stale;
}
export function mapaPlastra(w, O, p, mm, prawa, vol) {
  if (w === POROWNANIE) {
    // każde pole bierze etykietę z mapy tego obrazu, który na nim stoi
    const [a, b] = PARA.map((q) => mapaPlastra(q, O, p, mm, prawa, vol)), k = O.krok;
    const m = { klucz: '', W: a.W, H: a.H, i: b.i.slice(), h: b.h.slice(), szklo: b.szklo.slice() };
    const x0 = O.poczatek[0], yT = O.poczatek[1] + (O.wymiar[1] - 1) * k;
    for (let r = 0; r < a.H; r++) for (let c = 0; c < a.W; c++) {
      if (!pierwszy(p, p === 'czolowy' ? x0 + c * k : yT - (p === 'poziomy' ? r : c) * k)) continue;
      const i = r * a.W + c; m.i[i] = a.i[i]; m.h[i] = a.h[i]; m.szklo[i] = a.szklo[i];
    }
    return m;
  }
  const os0 = p === 'strzalkowy' ? 0 : p === 'czolowy' ? 1 : 2, klucz = w + p + (os0 || Math.abs(mm) < 2 ? '' : Math.sign(mm)) + (!os0 && Math.abs(mm) < 2 ? 'm' + mm : Math.round(((os0 ? mm : -Math.abs(mm)) - O.poczatek[os0]) / O.krok)) + !!prawa, jest = ostatniaMapa.find((m) => m.klucz === klucz);
  if (jest) return jest;
  const [NX, NY, NZ] = O.wymiar, k = O.krok, { v, f, n: [VX, VY, VZ] } = WID[w], NV = VX * VY * VZ;
  const idx = (os, n, x) => Math.max(0, Math.min(n - 1, Math.round((x - O.poczatek[os]) / k)));
  const W = p === 'strzalkowy' ? NY : 2 * NX - 1, H = p === 'poziomy' ? NY : NZ, L = W * H;
  const S = bezRuchu(O), fA = 2 * NX * NY * NZ;
  const m = { klucz, W, H, i: new Int32Array(L), h: new Uint8Array(L), szklo: new Uint8Array(L) };
  const hs = Math.abs(mm) < 0.76 ? (prawa ? 1 : 0) : mm > 0 ? 1 : 0, xs = Math.min(NX - 2, idx(0, NX, -Math.abs(mm)));
  const iy = idx(1, NY, mm), iz = idx(2, NZ, mm), [ax, ay, az] = [WID[w].x[0], WID[w].y[0], WID[w].z[0]], kv = (WID[w].x[1] - ax) / VX;
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const h = p === 'strzalkowy' ? hs : c < NX ? 0 : 1, x = p === 'strzalkowy' ? xs : c < NX ? c : 2 * (NX - 1) - c;
    const y = p === 'strzalkowy' ? NY - 1 - c : p === 'czolowy' ? iy : NY - 1 - r, z = p === 'poziomy' ? iz : NZ - 1 - r;
    const gx = Math.min(GX - 1.001, x / 2), gy = Math.min(GY - 1.001, y / 2), gz = Math.min(GZ - 1.001, z / 2), a = gx | 0, b = gy | 0, e = gz | 0, fx = gx - a, fy = gy - b, fz = gz - e;
    let q0 = 0, q1 = 0, q2 = 0;
    for (let d = 0; d < 8; d++) {
      const t = (d & 1 ? fx : 1 - fx) * (d & 2 ? fy : 1 - fy) * (d & 4 ? fz : 1 - fz);
      if (!t) continue;
      const j = ((b + (d >> 1 & 1)) * GZ + e + (d >> 2)) * GX + a + (d & 1);
      const j0 = h * 3 * NG + j; q0 += t * f[j0]; q1 += t * f[j0 + NG]; q2 += t * f[j0 + 2 * NG];
    }
    const X = Math.max(0, Math.min(NX - 1, Math.round(x + q0 / 10 / k))), Y = Math.max(0, Math.min(NY - 1, Math.round(y + q1 / 10 / k))), Z = Math.max(0, Math.min(NZ - 1, Math.round(z + q2 / 10 / k)));
    const i = r * W + c;
    const i0 = (y * NZ + z) * NX + x, i1 = (Y * NZ + Z) * NX + X;
    m.i[i] = w === 'anatomia' && (S[vol[fA + i0]] || S[vol[fA + i1]]) ? i0 : i1; m.h[i] = h;
    const mx = (O.poczatek[0] + x * k) * (h ? -1 : 1), vx = Math.floor((mx - ax) / kv), vy = Math.floor((O.poczatek[1] + y * k - ay) / kv), vz = Math.floor((O.poczatek[2] + z * k - az) / kv);
    m.szklo[i] = v[NV + (Math.min(VY - 1, vy) * VZ + Math.min(VZ - 1, vz)) * VX + Math.max(0, Math.min(VX - 1, vx))] < 110 ? 1 : 0;
  }
  ostatniaMapa = [m, ...ostatniaMapa].slice(0, 24);
  return m;
}
export const zMapy = (vol, O, pole, m) => { const f = pole * O.wymiar[0] * O.wymiar[1] * O.wymiar[2], v = new Uint8Array(m.i.length); for (let i = 0; i < v.length; i++) v[i] = vol[f + m.i[i]]; return { W: m.W, H: m.H, v }; };
export const parceleZMapy = (D, indeks, m) => { const v = new Uint16Array(m.i.length); for (let i = 0; i < v.length; i++) v[i] = indeks((m.h[i] ? D.R : D.L)[m.i[i]], m.h[i]) + 1; return v; };
// prostokąt obrazu na przekroju Atlasu, w milimetrach od lewego górnego rogu jego ramki
export function ramaTkanki(w, p, O) {
  const k = O.krok, W = WID[w], x0 = O.poczatek[0] - k / 2, yT = O.poczatek[1] + (O.wymiar[1] - 0.5) * k, zT = O.poczatek[2] + (O.wymiar[2] - 0.5) * k;
  const poz = p === 'strzalkowy' ? [yT - W.y[1], W.y[1] - W.y[0]] : [W.x[0] - x0, W.x[1] - W.x[0]];
  const pion = p === 'poziomy' ? [yT - W.y[1], W.y[1] - W.y[0]] : [zT - W.z[1], W.z[1] - W.z[0]];
  return [poz[0], pion[0], poz[1], pion[1]];
}
// przy linii środkowej przekrój strzałkowy pokazuje przyśrodkową powierzchnię półkuli, jak w rysunku; prawa strona, gdy cięcie zostawia prawą
function miejsce(w, p, mm, prawa) {
  if (p === 'strzalkowy' && Math.abs(mm) < 1.5) mm = prawa ? 2 : -2;
  const [lo, hi] = WID[w][OS[p]];
  return Math.max(Math.ceil(lo), Math.min(Math.floor(hi), Math.round(mm)));
}
function szybki(w, p, mm) {
  const { v, n: [NX, NY, NZ], c: [c0, cm, c1] } = WID[w], NV = NX * NY * NZ, os = OS[p], [lo, hi] = WID[w][os], N = { x: NX, y: NY, z: NZ }[os];
  const i = Math.max(0, Math.min(N - 1, Math.floor(((mm - lo) / (hi - lo)) * N)));
  const W = p === 'strzalkowy' ? NY : NX, H = p === 'poziomy' ? NY : NZ;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const x = p === 'strzalkowy' ? i : c, y = p === 'strzalkowy' ? NY - 1 - c : p === 'czolowy' ? i : NY - 1 - r, z = p === 'poziomy' ? i : NZ - 1 - r;
    const j = (y * NZ + z) * NX + x, t = v[j] / 252, o = (r * W + c) * 4;
    const a = (1 - t) * (1 - t), b = 2 * t * (1 - t), e = t * t;
    for (let q = 0; q < 3; q++) d[o + q] = c0[q] * a + cm[q] * b + c1[q] * e;
    d[o + 3] = v[NV + j];
  }
  g.putImageData(im, 0, 0);
  return cv;
}
// obraz przekroju: ostry, jeśli już jest, inaczej z objętości; `gotowe` woła się, kiedy ostry dojdzie, a cięcie w tym polu (`kto`) się nie ruszyło
const ostre = new Map(), czeka = {};
export function obrazTkanki(w, p, mm, kto, gotowe, prawa) {
  const n = miejsce(w, p, mm, prawa), url = KAT + w + '/' + LITERA[p] + n + '.webp' + WERSJA;
  clearTimeout(czeka[kto]);
  const jest = ostre.get(url);
  if (jest) { ostre.delete(url); ostre.set(url, jest); return { im: jest, klucz: url }; }
  czeka[kto] = setTimeout(() => {
    const im = new Image();
    im.onload = () => { ostre.set(url, im); if (ostre.size > 48) ostre.delete(ostre.keys().next().value); if (im.naturalWidth) gotowe(); };
    im.decoding = 'async'; im.src = url;
  }, 110);
  return WID[w].v ? { im: szybki(w, p, n), klucz: url + '~' } : null;
}
// maska wygładzona na sąsiadach, żeby obrys zaznaczenia szedł gładko; każde pole maski zostaje ponad progiem 0,5, więc obrys obejmuje też
// strukturę grubą na jedno pole (audyt 2026-12-22: pole brzuszne nakrywki i pasmo węchowe nie miały obrysu)
export function gladka(jest, W, H) {
  const a = new Uint8Array(W * H), f = new Float32Array(W * H);
  let ile = 0;
  for (let i = 0; i < a.length; i++) if (jest(i)) { a[i] = 1; ile++; }
  if (!ile) return null;
  // okruch do sześciu pól obok dużego kawałka to szum dopasowania etykiet, a nie osobne miejsce
  const st = [], cz = [], gdzie = new Uint8Array(a.length);
  let naj = 0;
  for (let i = 0; i < a.length; i++) if (a[i] && !gdzie[i]) {
    const c = [i]; gdzie[i] = 1; st.push(i);
    while (st.length) { const j = st.pop(), x = j % W; for (const n of [x ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W]) if (n >= 0 && n < a.length && a[n] && !gdzie[n]) { gdzie[n] = 1; st.push(n); c.push(n); } }
    cz.push(c); naj = Math.max(naj, c.length);
  }
  if (naj >= 20) for (const c of cz) if (c.length <= 6) for (const i of c) a[i] = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    let s = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += a[(y + dy) * W + x + dx];
    f[y * W + x] = a[y * W + x] ? 0.55 + s / 20 : Math.min(0.46, s / 13);
  }
  return f;
}
