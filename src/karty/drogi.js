// Drogi istoty białej w Atlasie (jego słowa, 2026-12-31: *We lack white matter tracts. we should add them to the atlas, and then have them
// visulised in the glossy atlas*, potem *okay, go*): nazwane pęczki z HCP-1065 (Yeh 2022), po 240 włókien na półkulę (od 2027-01-01; wcześniej 130), i miejsce każdej drogi na
// siatce Atlasu do obrysu na przekrojach. Pliki pisze `drogi.py` obok skryptów objętości; droga wczytuje się dopiero, kiedy ktoś ją wybierze.
import { rozpakuj } from './zgodnosc.js';
import DROGI from './drogi.json';
import { czytajWlokna } from './wlokna.js';

const KAT = '/images/mozg-widoki/drogi-2/';
// Drogi to same włókna (jego słowa, 2027-01-02: *we want fibers there, not moving parts [...] remove these fking drawings from the atlas*): pętla ruchowa jąder podstawy, drogi
// ciała migdałowatego i jądra półleżącego, narysowane ręką, i pęczki, które miały tylko kształt albo linię, zeszły z Atlasu
// Ciało modzelowate kończy się w prawie całej korze, a spis wymieniał trzy zakręty i nie mówił, że łączy półkule (student, 2027-01-01)
const META0 = [...DROGI.map((d) => (d.kod === 'cc' ? { ...d, konce: 'łączy lewą półkulę z prawą', bezSpisu: true } : d))], GRUPY = [...new Set(META0.map((m) => m.grupa))], META = GRUPY.flatMap((g) => META0.filter((m) => m.grupa === g));
const PO = Object.fromEntries(META.map((m) => [m.kod, m]));
export const LISTA_DROG = META;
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
  if (!czeka[kod]) czeka[kod] = fetch(KAT + kod + '.bin').then((r) => { if (!r.ok) throw new Error(kod); return rozpakuj(r); }).then((b) => {
    const d = new DataView(b.buffer, b.byteOffset, b.byteLength), n = d.getUint16(0, true), { L, od, dalej } = czytajWlokna(b, 2, n); let o = dalej;
    const [NX, NY, NZ] = O.wymiar, M = new Uint8Array((2 * NX - 1) * NY * NZ);
    for (let g = 0, wl = 0; o + 1 < b.byteLength; o += 2, wl ^= 1) { const ile = d.getUint16(o, true); if (wl) M.fill(1, g, g + ile); g += ile; }
    return (wczytane[kod] = { n, L, od, M });
  }).catch((e) => { delete czeka[kod]; throw e; });
  return czeka[kod];
}
// czy pole i przekroju leży w drodze; przekrój ma te same wymiary i zwroty co w `ziarno.js` i `mozg3d.js`
export function wDrodze(kod, O, p, mm) {
  const D = wczytane[kod]; if (!D) return null;
  const [NX, NY, NZ] = O.wymiar, WX = 2 * NX - 1, k = O.krok, idx = (os, n) => Math.max(0, Math.min(n - 1, Math.round((mm - O.poczatek[os]) / k)));
  if (p === 'strzalkowy') { const x = idx(0, WX); return (i) => D.M[((NY - 1 - (i % NY)) * NZ + NZ - 1 - ((i / NY) | 0)) * WX + x]; }
  if (p === 'czolowy') { const y = idx(1, NY); return (i) => D.M[(y * NZ + NZ - 1 - ((i / WX) | 0)) * WX + (i % WX)]; }
  const z = idx(2, NZ); return (i) => D.M[((NY - 1 - ((i / WX) | 0)) * NZ + z) * WX + (i % WX)];
}
