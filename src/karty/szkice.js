// Drogi narysowane ręką, jak pętla jąder podstawy, tam, gdzie skan ich nie oddaje (jego słowa, 2027-01-01: *maybe some hybrid approach is needed?*, potem o
// jądrze półleżącym *add this*). Każda droga to powrózek kilku gładkich linii, rzadszy od włókien ze skanu. Punkty w milimetrach MNI, prawa półkula to odbicie
// lewej.
//
// Ciało migdałowate: włókna ze skanu łączą je tylko z płatem skroniowym (`wlokna_pliki.py`), a do kory okołooczodołowej nie dochodzi żadne. Dwie drogi i ich cele
// za podręcznikiem [s:wright2026-amygdala-pathways]. Prążek krańcowy okrąża wzgórze od dołu, tyłu i góry i dochodzi między wzgórze a jądro ogoniaste
// [s:li2022-stria-terminalis-course], więc linia idzie środkiem rowka między nimi, policzonym z etykiet objętości Atlasu. Druga droga rozchodzi się zaraz za
// ciałem migdałowatym, w podstawie przodomózgowia: rozwidlona przy podwzgórzu wyglądała, jakby to ono łączyło się z korą (anatom, 2027-01-01).
import { krzywa, PKT } from './petla.js';
const PRAZEK = [[-24.4, -7, -14], [-28.6, -12, -13], [-31.6, -19, -9.8], [-31.8, -26.5, -5.4], [-30.4, -31.8, -0.8], [-27.8, -33.4, 4.2], [-24.4, -32.4, 8.8], [-21.2, -30.2, 12.8], [-19.2, -25.8, 17.3], [-17.5, -19.4, 20.1], [-15.5, -12.6, 20.4], [-12.4, -5.4, 17.2], [-9.4, -0.8, 12.4], [-7.2, 2.2, 5.6], [-6.4, 2.6, 0], [-5, 0.8, -6], [-4.6, -2, -11.4]];
const PIEN = [[-22.5, -3.5, -16.5], [-19.6, -1.6, -14.6]];
const DALEJ = [[...PIEN, [-15, -1.6, -12.8], [-10, -2.6, -11.8], [-5.2, -3.4, -11.6]], [...PIEN, [-16.4, 3.4, -12.6], [-11.6, 9.4, -11.2], [-7.4, 14.6, -9.6], [-5.4, 20, -5.6], [-5.4, 27.5, 2]], [...PIEN, [-18.6, 5.6, -14.8], [-18.6, 14.4, -17], [-19, 23.4, -18.6], [-19.4, 30, -19.4]]];

// Jądro półleżące [s:haber2010-circuit-stations] [s:haber2010-md-final-link]: dostaje włókna z kory okołooczodołowej, z przedniej części zakrętu obręczy i z pola
// brzusznego nakrywki; wysyła je do gałki bladej brzusznej i do śródmózgowia, a z gałki bladej droga prowadzi przez jądro przyśrodkowo-grzbietowe wzgórza z
// powrotem do kory przedczołowej. Z hipokampa włókna biegną przednią gałęzią sklepienia [s:wright2026-precommissural-fornix], a z ciała migdałowatego jego drugą
// drogą [s:wright2026-amygdala-pathways]; bez nich rysunek pomijał dwa wejścia, które podręcznik wymienia (anatom, 2027-01-01). Przebieg sklepienia to średnia
// z włókien tej drogi w Atlasie. Linie stoją od początku do końca, więc światło biegnie nimi w stronę, w którą przewodzą. Traktogram nie ma stąd ani jednego włókna.
const NAC = [-10.4, 9, -9.4];
const POLLEZACE = [
  [[-15.5, 40, -19], [-15, 32, -17], [-14, 22, -14.2], [-12.2, 14, -11.4], NAC],
  [[-5.5, 38, 9], [-10, 38.4, 3.6], [-14.6, 34, -2.6], [-16.4, 26, -8], [-14.2, 16.4, -10.6], NAC],
  [[-4, -20, -16.6], [-5.8, -15, -15], [-7, -7.6, -11.6], [-8.2, 0, -9.4], [-9.4, 5, -9.4], NAC],
  [[-27.5, -21.5, -8.5], [-26.6, -29, -4.6], [-22.5, -34.2, 3.4], [-15.4, -32.1, 10.8], [-7.7, -26.1, 15.1], [-3.1, -16.4, 16.6], [-1.8, -6.6, 12.8], [-2.4, 2.4, 7], [-4, 7.4, 0], [-7, 9.4, -6], NAC],
  [[-22, -3.4, -16], [-19.4, 0.4, -14], [-15.6, 4.6, -12], [-12.6, 7.4, -10.4], NAC],
  [NAC, [-12, 3.4, -9], [-12, -1.4, -7.6], [-10.4, -6, -4.6], [-8.4, -9.6, 0], [-7, -13, 4.6], [-6.4, -17, 7.6]],
  [NAC, [-10.6, 4.4, -10.8], [-9, -1, -11.4], [-7.8, -8, -12.2], [-6, -15, -14.6], [-4.8, -20.6, -16.4]],
  [[-6.4, -17, 7.6], [-8.6, -11.6, 11], [-13.6, -3, 11.6], [-18.6, 6, 10.4], [-20.6, 17, 11.4], [-21.4, 30, 16], [-21, 43, 21], [-19.6, 53, 24]],
];
export const SZKICE = {
  // `podpisy`: nazwy struktur na rysunku, na telefonie tylko te z jedynką, bo reszta zakryłaby linie
  migd: { podpisy: [['ciało migdałowate', [-23, -4.6, -19], 1], ['prążek krańcowy', [-19.2, -25.8, 17.3], 1], ['podwzgórze', [-4.8, -3, -11.6], 1], ['zakręt obręczy, część przednia', [-5.4, 27.5, 2]], ['kora okołooczodołowa', [-19.4, 30, -19.4]]],
    tory: [PRAZEK, ...DALEJ], obok: [['ciało migdałowate', 0.45], ['podwzgórze', 0.26], ['jądro łożyskowe prążka krańcowego', 0.26]], naglowek: 'Dwie drogi',
    opis: 'Prążek krańcowy (łac. <span lang="la">stria terminalis</span>), podobny kształtem do sklepienia, łączy ciało migdałowate z okolicą przegrody i z podwzgórzem. Druga droga (ang. <span lang="en">ventral amygdalofugal pathway</span>) biegnie do podwzgórza, kory okołooczodołowej i przedniej części zakrętu obręczy.',
    skad: 'To rysunek według podręcznika, bo ze skanu Atlas nie ma włókien tych dróg. Aktywność biegnie nimi w obie strony.' },
  // jedna półkula: z boku obie nakładały się na siebie i dwanaście powrózków robiło plątaninę
  nac: { strona: -1, podpisy: [['jądro półleżące', NAC, 1], ['gałka blada brzuszna', [-12.1, 2.8, -9.1]], ['jądro przyśrodkowo-grzbietowe wzgórza', [-6.4, -17, 7.6], 1], ['pole brzuszne nakrywki', [-4.1, -20.6, -16.4], 1], ['kora okołooczodołowa', [-15.5, 40, -19]], ['zakręt obręczy, część przednia', [-5.5, 38, 9]], ['kora przedczołowa', [-19.6, 53, 24]], ['hipokamp', [-27.5, -21.5, -8.5]], ['sklepienie', [-7.7, -26.1, 15.1]], ['ciało migdałowate', [-22, -3.4, -16]]],
    tory: POLLEZACE, obok: [['jądro półleżące', 0.5], ['gałka blada brzuszna', 0.4], ['jądro przyśrodkowo-grzbietowe wzgórza', 0.3], ['pole brzuszne nakrywki', 0.5], ['hipokamp', 0.2], ['ciało migdałowate', 0.26]], naglowek: 'Skąd i dokąd',
    opis: 'Jądro półleżące jest częścią prążkowia brzusznego. Do prążkowia brzusznego biegną włókna z kory okołooczodołowej, z przedniej części zakrętu obręczy, z ciała migdałowatego i z pola brzusznego nakrywki w śródmózgowiu, a z hipokampa przez sklepienie. Inne włókna biegną stamtąd do śródmózgowia i do gałki bladej brzusznej. Z gałki bladej brzusznej droga prowadzi przez jądro przyśrodkowo-grzbietowe wzgórza z powrotem do kory przedczołowej.',
    skad: 'To rysunek według podręcznika (<a href="https://nba.uth.tmc.edu/neuroscience/m/s4/chapter05.html">Wright 2026</a>) i badań anatomicznych, głównie na małpach, które zebrali <a href="https://doi.org/10.1038/npp.2009.129">Haber i Knutson (2010)</a>, bo żadne z włókien, które Atlas bierze ze skanu, nie kończy się w jądrze półleżącym. Rysunek pokazuje lewą półkulę.' },
};
export const DROGI_SZKICOW = [
  { kod: 'migd', nazwa: 'drogi ciała migdałowatego', en: 'amygdala pathways', grupa: 'rysunki', szkic: true, konce: '', gdzie: ['ciało migdałowate', 'jądro łożyskowe prążka krańcowego', 'podwzgórze', 'zakręt obręczy, część przednia', 'zakręt oczodołowy tylny', 'zakręt oczodołowy przyśrodkowy'], par: [] },
  { kod: 'nac', nazwa: 'drogi jądra półleżącego', en: 'nucleus accumbens pathways', grupa: 'rysunki', szkic: true, kier: 1, konce: '', gdzie: ['jądro półleżące', 'gałka blada brzuszna', 'pole brzuszne nakrywki', 'jądro przyśrodkowo-grzbietowe wzgórza', 'zakręt obręczy, część przednia', 'zakręt oczodołowy przyśrodkowy', 'hipokamp', 'ciało migdałowate'], par: [] },
];
const LINII = 8, GRUBOSC = 0.75, CO = 5;
export const zrobSzkic = (kod, O) => powrozki(SZKICE[kod].tory, SZKICE[kod].strona ? [1] : [1, -1], O);
export function powrozki(tory, strony, O) {
  // prążek krańcowy schodzi prawie pionowo, więc jego linie odsuwają się na boki, a nie w górę
  const sciezki = tory.map((q) => Object.assign(krzywa(q).w.filter((_, j) => j % CO === 0 || j === PKT - 1), { os: q === PRAZEK ? [1, 0, 0] : [0, 0, 1] })), np = sciezki[0].length, n = sciezki.length * LINII * strony.length;
  const L = new Float32Array(n * np * 3), od = new Uint32Array(n + 1), [NX, NY, NZ] = O.wymiar, WX = 2 * NX - 1, M = new Uint8Array(WX * NY * NZ), idx = (os, x) => Math.round((x - O.poczatek[os]) / O.krok);
  let k = 0, l = 0;
  // telefon bierze pierwszą połowę linii, więc każda ćwiartka ma obie półkule i wszystkie drogi
  for (let i = 0; i < LINII; i++) for (const s of strony) for (const w of sciezki) {
    const kat = i * 2.4, r = GRUBOSC * Math.sqrt(i / LINII);
    od[l++] = k;
    for (let j = 0; j < np; j++, k++) {
      // przesunięcie w poprzek linii: dwa kierunki prostopadłe do jej biegu, liczone od jednej osi na całej drodze, bo zmieniana w połowie łamała linie
      const a = w[Math.max(0, j - 1)], b = w[Math.min(np - 1, j + 1)], t = [0, 1, 2].map((c) => b[c] - a[c]), z = w.os;
      const u = [t[1] * z[2] - t[2] * z[1], t[2] * z[0] - t[0] * z[2], t[0] * z[1] - t[1] * z[0]], du = Math.hypot(...u) || 1, v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], dv = Math.hypot(...v) || 1;
      const q = [0, 1, 2].map((c) => w[j][c] + r * (Math.cos(kat) * u[c] / du + Math.sin(kat) * v[c] / dv));
      L[k * 3] = q[0] * s; L[k * 3 + 1] = q[1]; L[k * 3 + 2] = q[2];
      const x = idx(0, q[0] * s), y = idx(1, q[1]), zz = idx(2, q[2]); if (!i) for (let a1 = -1; a1 < 2; a1++) for (let b1 = -1; b1 < 2; b1++) for (let c1 = -1; c1 < 2; c1++) if (Math.abs(a1) + Math.abs(b1) + Math.abs(c1) < 3 && x + a1 >= 0 && x + a1 < WX && y + b1 >= 0 && y + b1 < NY && zz + c1 >= 0 && zz + c1 < NZ) M[((y + b1) * NZ + zz + c1) * WX + x + a1] = 1;
    }
  }
  od[n] = k;
  return { n, L, od, M };
}
