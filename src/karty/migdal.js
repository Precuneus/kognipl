// Drogi ciała migdałowatego, narysowane ręką, jak pętla jąder podstawy (jego pytanie, 2027-01-01: *cialo migdalowate which is "hidden"? and which has no
// connections?*, potem *maybe some hybrid approach is needed?*). Włókna ze skanu łączą ciało migdałowate tylko z płatem skroniowym (`wlokna_pliki.py`), a w
// traktogramie, z którego są, żadne nie dochodzi do kory okołooczodołowej, a do podwzgórza i przegrody dochodzi 21 z 11,7 miliona. Dwie drogi i ich cele za
// podręcznikiem [s:wright2026-amygdala-pathways].
// Prążek krańcowy okrąża wzgórze od dołu, tyłu i góry i dochodzi między wzgórze a jądro ogoniaste [s:li2022-stria-terminalis-course], więc linia idzie środkiem tego rowka, policzonym z etykiet objętości Atlasu, obok
// jądra łożyskowego schodzi do podwzgórza. Druga droga idzie pod jądrami podstawy przez podstawę przodomózgowia do podwzgórza, kory okołooczodołowej i
// przedniej części zakrętu obręczy. Punkty w milimetrach MNI, prawa półkula to odbicie lewej.
import { krzywa, PKT } from './petla.js';
const PRAZEK = [[-24.4, -7, -14], [-28.6, -12, -13], [-31.6, -19, -9.8], [-31.8, -26.5, -5.4], [-30.4, -31.8, -0.8], [-27.8, -33.4, 4.2], [-24.4, -32.4, 8.8], [-21.2, -30.2, 12.8], [-19.2, -25.8, 17.3], [-17.5, -19.4, 20.1], [-15.5, -12.6, 20.4], [-12.4, -5.4, 17.2], [-9.4, -0.8, 12.4], [-7.2, 2.2, 5.6], [-6.4, 2.6, 0], [-5, 0.8, -6], [-4.6, -2, -11.4]];
// rozchodzą się zaraz za ciałem migdałowatym, w podstawie przodomózgowia: rozwidlone przy podwzgórzu wyglądały, jakby to ono łączyło się z korą (anatom, 2027-01-01)
const PIEN = [[-22.5, -3.5, -16.5], [-19.6, -1.6, -14.6]];
const DALEJ = [[...PIEN, [-15, -1.6, -12.8], [-10, -2.6, -11.8], [-5.2, -3.4, -11.6]], [...PIEN, [-16.4, 3.4, -12.6], [-11.6, 9.4, -11.2], [-7.4, 14.6, -9.6], [-5.4, 20, -5.6], [-5.4, 27.5, 2]], [...PIEN, [-18.6, 5.6, -14.8], [-18.6, 14.4, -17], [-19, 23.4, -18.6], [-19.4, 30, -19.4]]];
export const MIGD = {
  kod: 'migd', nazwa: 'drogi ciała migdałowatego', en: 'amygdala pathways', grupa: 'rysunki', szkic: true, konce: '',
  gdzie: ['ciało migdałowate', 'jądro łożyskowe prążka krańcowego', 'podwzgórze', 'zakręt obręczy, część przednia', 'zakręt oczodołowy tylny', 'zakręt oczodołowy przyśrodkowy'], par: [],
};
// każda droga to powrózek kilku linii, gładszy i rzadszy od włókien ze skanu
const LINII = 8, GRUBOSC = 0.75, CO = 5;
export function zrobMigd(O) {
  const sciezki = [PRAZEK, ...DALEJ].map((q, i) => Object.assign(krzywa(q).w.filter((_, j) => j % CO === 0 || j === PKT - 1), { os: i ? [0, 0, 1] : [1, 0, 0] })), np = sciezki[0].length, n = sciezki.length * LINII * 2;
  const L = new Float32Array(n * np * 3), od = new Uint32Array(n + 1), [NX, NY, NZ] = O.wymiar, WX = 2 * NX - 1, M = new Uint8Array(WX * NY * NZ), idx = (os, x) => Math.round((x - O.poczatek[os]) / O.krok);
  let k = 0, l = 0;
  // telefon bierze pierwszą połowę linii, więc każda ćwiartka ma obie półkule i wszystkie drogi
  for (let i = 0; i < LINII; i++) for (const s of [1, -1]) for (const w of sciezki) {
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
