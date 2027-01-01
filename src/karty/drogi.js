// Drogi istoty białej w Atlasie (jego słowa, 2026-12-31: *We lack white matter tracts. we should add them to the atlas, and then have them
// visulised in the glossy atlas*, potem *okay, go*): nazwane pęczki z HCP-1065 (Yeh 2022), po 240 włókien na półkulę (od 2027-01-01; wcześniej 130), i miejsce każdej drogi na
// siatce Atlasu do obrysu na przekrojach. Pliki pisze `drogi.py` obok skryptów objętości; droga wczytuje się dopiero, kiedy ktoś ją wybierze.
import { rozpakuj, raz } from './zgodnosc.js';
import DROGI from './drogi.json';
import { PETLA, zrobPetle } from './petla.js';
import { DROGI_SZKICOW, zrobSzkic, powrozki } from './szkice.js';
import { podzielObjetosc } from './podzial.js';
import { czytajWlokna } from './wlokna.js';

const KAT = '/images/mozg-widoki/drogi-2/';
// Pęczki, które na liście Obszarów stały jako bryły, a włókien do nich nie ma: HCP-1065 ich nie zna albo jego włókna kończą się gdzie indziej (spoidło przednie w
// płacie potylicznym). Istota biała jest odtąd tylko w Drogach (jego *ok*, 2027-01-01, wcześniej część stała w obu trybach, pod jedną nazwą i z dwoma
// obrazami). Kształt pochodzi z objętości Atlasu
const G1 = 'w obrębie półkuli', G2 = 'między półkulami', G3 = 'prążkowie, wzgórze, pień i rdzeń';
const BRYLY = [
  { kod: 'sp', nazwa: 'spoidło przednie', en: 'anterior commissure', grupa: G2 },
  { kod: 'pw', nazwa: 'pasmo wzrokowe', en: 'optic tract', grupa: G3, konce: 'skrzyżowanie wzrokowe → ciało kolankowate boczne', gdzie: ['ciało kolankowate boczne'] },   // [s:dragoi2026-retina-optic-nerve-lgn]
  { kod: 'psw', nazwa: 'pęczek suteczkowo-wzgórzowy', en: 'mammillothalamic tract', grupa: G1, konce: 'ciało suteczkowate → jądra przednie wzgórza', gdzie: ['ciało suteczkowate', 'jądra przednie wzgórza'], wzdluz: 2 },   // [s:metzger2013-md-prefrontal-anterior-cingulate]
  { kod: 'pwe', nazwa: 'pasmo węchowe', en: 'olfactory tract', grupa: G1, konce: 'opuszka węchowa → kora węchowa', gdzie: ['kora gruszkowata'], wzdluz: 1 },   // [s:dikecligil2024-two-synapses-no-thalamic-relay]
  { kod: 'om', nazwa: 'odnoga mózgu', en: 'cerebral peduncle', grupa: G3 },
  // `wzdluz`: pęczek cienki na jedno pole objętości rwał się jako bryła na okruchy, więc zamiast niej linie biegną jego środkiem, liczonym plaster po plastrze
  // wzdłuż tej osi
].map((x) => ({ konce: '', gdzie: [], par: [], ...x, bryla: true }));
// Ciało modzelowate kończy się w prawie całej korze, a spis wymieniał trzy zakręty i nie mówił, że łączy półkule (student, 2027-01-01)
const META0 = [...DROGI.map((d) => (d.kod === 'cc' ? { ...d, konce: 'lewa półkula – prawa półkula', bezSpisu: true } : d)), ...BRYLY, PETLA, ...DROGI_SZKICOW], GRUPY = [...new Set(META0.map((m) => m.grupa))], META = GRUPY.flatMap((g) => META0.filter((m) => m.grupa === g));
const PO = Object.fromEntries(META.map((m) => [m.kod, m]));
export const LISTA_DROG = META;
export const rysowana = (kod) => !!(PO[kod] && PO[kod].rysunek);
// szkic: droga narysowana ręką, ale bez świateł i podpisów pętli; stoi na mózgu jak każda inna
export const szkic = (kod) => !!(PO[kod] && PO[kod].szkic);
// bryla: pęczek, który Atlas ma tylko jako kształt, a kiedy jest na to za cienki, jako linię środka
export const bryla = (kod) => (PO[kod] && PO[kod].bryla ? (PO[kod].wzdluz ? 'linia' : 'ksztalt') : '');
export const jestDroga = (kod) => !!PO[kod];
export const nazwaDrogi = (kod) => (PO[kod] || { nazwa: '' }).nazwa;
// nazwa angielska i struktury, w których leży najwięcej końców drogi (liczy je `drogi.py`; droga, która kończy się w zbyt wielu miejscach, ich nie ma)
export const angielskaDrogi = (kod) => (PO[kod] || { en: '' }).en;
// droga, która przewodzi w jedną stronę: jej włókna stoją w pliku od początku do końca (`drogi.py`, źródła kierunku w przypisie na stronie Atlasu)
export const jednokierunkowa = (kod) => !!(PO[kod] && PO[kod].kier);
export const konceDrogi = (kod) => (PO[kod] || { konce: '' }).konce;
const wczytane = {}, czeka = {};
export const droga = (kod) => wczytane[kod] || null;
export function wczytajDroge(kod, O) {
  if (!PO[kod]) return Promise.reject(new Error(kod));
  if (PO[kod].rysunek) return Promise.resolve(wczytane[kod] || (wczytane[kod] = zrobPetle(O)));
  if (PO[kod].szkic) return Promise.resolve(wczytane[kod] || (wczytane[kod] = zrobSzkic(kod, O)));
  if (PO[kod].bryla) return raz(O.url).then((vol) => { if (wczytane[kod]) return wczytane[kod]; const a = O.NAZWY.indexOf(PO[kod].nazwa), M = maska(podzielObjetosc(vol, O), O, a); return (wczytane[kod] = PO[kod].wzdluz ? { ...powrozki([srodkiem(vol, O, a, PO[kod].wzdluz)], [1, -1], O), M } : { n: 0, bryla: PO[kod].nazwa, M }); });
  if (!czeka[kod]) czeka[kod] = fetch(KAT + kod + '.bin').then((r) => { if (!r.ok) throw new Error(kod); return rozpakuj(r); }).then((b) => {
    const d = new DataView(b.buffer, b.byteOffset, b.byteLength), n = d.getUint16(0, true), { L, od, dalej } = czytajWlokna(b, 2, n); let o = dalej;
    const [NX, NY, NZ] = O.wymiar, M = new Uint8Array((2 * NX - 1) * NY * NZ);
    for (let g = 0, wl = 0; o + 1 < b.byteLength; o += 2, wl ^= 1) { const ile = d.getUint16(o, true); if (wl) M.fill(1, g, g + ile); g += ile; }
    return (wczytane[kod] = { n, L, od, M });
  }).catch((e) => { delete czeka[kod]; throw e; });
  return czeka[kod];
}
// środek struktury plaster po plastrze wzdłuż osi, wygładzony, z sześcioma punktami na całą długość
function srodkiem(vol, O, a, os) {
  const [NX, NY, NZ] = O.wymiar, f = 2 * NX * NY * NZ, po = new Map();
  for (let i = 0; i < NX * NY * NZ; i++) if (vol[f + i] === a) { const q = [i % NX, Math.floor(i / (NX * NZ)), Math.floor(i / NX) % NZ], s = po.get(q[os]) || [0, 0, 0, 0]; for (let c = 0; c < 3; c++) s[c] += O.poczatek[c] + q[c] * O.krok; s[3]++; po.set(q[os], s); }
  const P = [...po].sort((p, q) => p[0] - q[0]).map(([, s]) => [s[0] / s[3], s[1] / s[3], s[2] / s[3]]);
  const G = P.map((_, i) => [0, 1, 2].map((c) => { const xs = P.slice(Math.max(0, i - 2), i + 3); return c === os ? P[i][c] : xs.reduce((s, p) => s + p[c], 0) / xs.length; }));
  return Array.from({ length: 6 }, (_, i) => G[Math.round(i * (G.length - 1) / 5)]);
}
// pola struktury po obu stronach, na siatce przekrojów
function maska(vol, O, a) {
  const [NX, NY, NZ] = O.wymiar, WX = 2 * NX - 1, f = 2 * NX * NY * NZ, M = new Uint8Array(WX * NY * NZ);
  for (let i = 0; i < NY * NZ; i++) for (let x = 0; x < NX; x++) if (vol[f + i * NX + x] === a) M[i * WX + x] = M[i * WX + WX - 1 - x] = 1;
  return M;
}
// czy pole i przekroju leży w drodze; przekrój ma te same wymiary i zwroty co w `ziarno.js` i `mozg3d.js`
export function wDrodze(kod, O, p, mm) {
  const D = wczytane[kod]; if (!D) return null;
  const [NX, NY, NZ] = O.wymiar, WX = 2 * NX - 1, k = O.krok, idx = (os, n) => Math.max(0, Math.min(n - 1, Math.round((mm - O.poczatek[os]) / k)));
  if (p === 'strzalkowy') { const x = idx(0, WX); return (i) => D.M[((NY - 1 - (i % NY)) * NZ + NZ - 1 - ((i / NY) | 0)) * WX + x]; }
  if (p === 'czolowy') { const y = idx(1, NY); return (i) => D.M[(y * NZ + NZ - 1 - ((i / WX) | 0)) * WX + (i % WX)]; }
  const z = idx(2, NZ); return (i) => D.M[((NY - 1 - ((i / WX) | 0)) * NZ + z) * WX + (i % WX)];
}
