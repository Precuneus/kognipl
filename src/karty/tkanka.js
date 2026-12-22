// Widoki Atlasu Anatomia i MRI (jego słowa, 2026-12-22: *we could have the views actually... default / anatomical / mri?*, potem *go*):
// te same trzy cięcia, a na nich prawdziwa tkanka albo skan. MRI to szablon T1 MNI 2009c, średnia 152 osób, z którego Atlas jest policzony;
// Anatomia to BigBrain, mózg jednego człowieka barwiony na ciała komórek. Dane pisze `tkanka.py` obok skryptów objętości.
// Przekrój rysuje się od razu z objętości co 1,5 mm, a kiedy cięcie stanie, dochodzi ostry obraz tego miejsca (jeden plik na milimetr),
// więc suwak odpowiada bez czekania, a czytelnik pobiera tylko miejsca, które ogląda.
import { rozpakuj } from './zgodnosc.js';

const KAT = '/images/mozg-widoki/';
const WERSJA = '?2';   // rośnie, kiedy obrazy się zmieniają, bo przeglądarka trzyma poprzednie pod tym samym adresem
// ramka obrazu w milimetrach MNI, siatka objętości i trzy barwy skali, te same co w `tkanka.py`; skan bierze 14 mm więcej niż ramka mózgu, bo pokazuje też czaszkę
const WID = {
  mri: { x: [-89.75, 89.75], y: [-125.75, 89.75], z: [-77.75, 98.75], n: [120, 144, 118], c: [[0, 0, 0], [120, 118.5, 115], [240, 237, 230]] },
  anatomia: { x: [-75.75, 75.75], y: [-111.75, 75.75], z: [-75.75, 84.75], n: [101, 125, 107], c: [[44, 30, 34], [170, 138, 137], [241, 235, 232]] },
};
const OS = { strzalkowy: 'x', czolowy: 'y', poziomy: 'z' }, LITERA = { strzalkowy: 's', czolowy: 'c', poziomy: 'p' };
export const jestWidokiem = (w) => !!WID[w];

const objetosci = {};
export function wczytajTkanke(w) {
  if (!objetosci[w]) objetosci[w] = fetch(KAT + w + '.bin').then((r) => { if (!r.ok) throw new Error(w); return rozpakuj(r); }).then((v) => { WID[w].v = v; return v; })
    .catch((e) => { delete objetosci[w]; throw e; });
  return objetosci[w];
}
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
    im.src = url;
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
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    let s = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += a[(y + dy) * W + x + dx];
    f[y * W + x] = a[y * W + x] ? 0.55 + s / 20 : Math.min(0.46, s / 13);
  }
  return f;
}
