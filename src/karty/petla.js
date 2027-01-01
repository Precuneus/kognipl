// Pętla ruchowa jąder podstawy, narysowana ręką (jego słowa, 2026-12-31: *add them*, o pętli, której dyfuzyjny MRI nie oddaje, bo przez gałkę bladą
// i torebkę wewnętrzną włókna idą za gęsto). Przystanki według badań anatomicznych: kora ruchowa, przedruchowa, czuciowa i dodatkowe pole
// ruchowe → skorupa → gałka blada, część wewnętrzna → wzgórze → dodatkowe pole ruchowe [s:alexander1986-motor-loop-through-vlo]. Między gałką bladą
// a wzgórzem linia przechodzi nad jądrem niskowzgórzowym i pod warstwą niepewną, jak na skrawkach ludzkiego mózgu
// [s:gallay2008-fasciculus-lenticularis-over-stn]. Punkty w milimetrach MNI, sprawdzone z etykietami objętości Atlasu: linia nie wchodzi w jądro
// ogoniaste ani komory. Prawa półkula to odbicie lewej, jak w całym Atlasie.
// Droga pośrednia stoi obok bezpośredniej, drugą barwą (jego słowa, 2027-01-01: *ok for both*, o drugiej linii na zajęcia 13 stycznia): skorupa →
// gałka blada, część zewnętrzna → jądro niskowzgórzowe → gałka blada, część wewnętrzna [s:gerfen2011-direct-indirect-anatomy]. Z części zewnętrznej
// włókna idą przez torebkę wewnętrzną [s:pujol2016-gpe-stn-crosses-internal-capsule]; linia omija część wewnętrzną.
const SK = [-28, -4, 7], GB = [-17, -7, -3], WZ = [-13, -11, 6], DP = [-4, -4, 67], GZ = [-21.5, -7, 4.2], NW = [-9.8, -12, -8.4];
const DOPLYWY = [
  [DP, [-9, -2.5, 60.5], [-20, -0.5, 51.5], [-28.5, -1.5, 36], [-30.5, -3, 18], SK],
  [[-34.5, 1.5, 63.5], [-32.7, -0.3, 57], [-30.6, -2.2, 49.4], [-28.5, -4, 34], [-29, -4, 17], SK],
  [[-30.5, -25.5, 57], [-29.8, -22.4, 50.8], [-29, -18.8, 43.6], [-28.5, -10, 28], [-29, -5.5, 15], SK],
  [[-47.5, -26, 45.5], [-41.9, -23.8, 41.8], [-35.6, -21.3, 37.7], [-30, -13, 25], [-29, -6.5, 14], SK],
];
// z gałki bladej linia idzie nad jądrem niskowzgórzowym, okrąża od środka warstwę niepewną i wchodzi w przednią część wzgórza (anatom w przeglądzie
// 2026-12-31: wcześniej ją przebijała), a wraca do kory kilka milimetrów bliżej środka niż linia, która z niej schodzi
const DALEJ = [SK, [-25, -5, 3], [-21, -6, -1], GB, [-14.5, -8.5, -4.5], [-11.5, -10.5, -4.5], [-8, -11, -4.3], [-6.9, -11, -2], [-7.6, -11, 0.8], [-10, -11, 3.5], WZ, [-18, -10, 9], [-22.8, -10, 17], [-23, -11, 27], [-17, -10.5, 40], [-11.5, -10, 50], [-7, -9, 59], [-4, -8.5, 66]];

const POSREDNIA = [SK, [-25, -5.4, 6.4], GZ, [-18.8, -10, 1.6], [-16.4, -12.2, -2], [-13.4, -13, -5.4], [-10.6, -13, -7.6], NW, [-10.4, -10.2, -9.2], [-12.6, -8.2, -9.4], [-15.2, -5.8, -8.6], [-17.6, -5.4, -6.4], [-18.4, -6.4, -4]];

export const PETLA = {
  kod: 'petla', nazwa: 'pętla ruchowa jąder podstawy', en: 'basal ganglia motor loop', grupa: 'rysunki', rysunek: true,
  konce: '', gdzie: ['skorupa', 'gałka blada, część wewnętrzna', 'gałka blada, część zewnętrzna', 'jądro niskowzgórzowe', 'jądro brzuszne boczne wzgórza'], par: [],
};
// podpisy przy linii: miejsce, nazwa, co robi z następnym przystankiem i struktura, która świeci razem z pętlą. Jedne połączenia hamują, inne
// pobudzają, więc mówi to każdy podpis (anatom, 2026-12-31: jedna barwa na całej pętli uczyła, że każdy przystanek pobudza następny)
// `co` mówi, co przystanek robi; `b` i `p`, co się zmienia, kiedy sygnał idzie drogą bezpośrednią albo pośrednią
export const PRZYSTANKI = [
  { p: DP, n: 'dodatkowe pole ruchowe', co: 'pobudza skorupę' }, { p: SK, n: 'skorupa', co: 'hamuje gałkę bladą, część wewnętrzną', pb: 'mocniej hamuje gałkę bladą, część wewnętrzną', co2: 'hamuje gałkę bladą, część zewnętrzną', pp2: 'mocniej hamuje gałkę bladą, część zewnętrzną', o: 'skorupa', tlo: true },
  { p: GZ, n: 'gałka blada, część zewnętrzna', co: 'hamuje jądro niskowzgórzowe', pp: 'słabiej hamuje jądro niskowzgórzowe', o: 'gałka blada, część zewnętrzna', druga: true }, { p: NW, n: 'jądro niskowzgórzowe', co: 'pobudza gałkę bladą, część wewnętrzną', pp: 'mocniej pobudza gałkę bladą, część wewnętrzną', o: 'jądro niskowzgórzowe', druga: true },
  { p: GB, n: 'gałka blada, część wewnętrzna', co: 'hamuje wzgórze', pb: 'słabiej hamuje wzgórze', pp: 'mocniej hamuje wzgórze', o: 'gałka blada, część wewnętrzna' }, { p: WZ, n: 'wzgórze', co: 'pobudza korę', pb: 'mocniej pobudza korę', pp: 'słabiej pobudza korę', o: 'jądro brzuszne boczne wzgórza', tlo: true },
];
// Przepływ (jego słowa, 2027-01-01: *make also the animations of the pathways better... maybe draw the connections and then indicate how the
// information flow*; wcześniej te same kreski płynęły wszędzie jednakowo). Najpierw rysują się linie, potem biegnie nimi światło, na zmianę drogą
// bezpośrednią i pośrednią. Odcinki: 0 kora → skorupa, 1 skorupa → część wewnętrzna, 2 część wewnętrzna → wzgórze, 3 wzgórze → kora,
// 4 skorupa → część zewnętrzna, 5 część zewnętrzna → jądro niskowzgórzowe, 6 jądro niskowzgórzowe → część wewnętrzna. Krok mówi, w której sekundzie
// drogi odcinek `s` niesie więcej albo mniej światła niż zwykle i który przystanek `o` to robi; co dwie sekundy jeden, żeby dało się przeczytać podpis
export const ZWYKLE = 0.4, WIECEJ = 1, MNIEJ = 0.08;
export const TRASY = {
  b: { koniec: 9.6, widac: [1, 1, 1, 1, 0, 0, 0], kroki: [{ t: 0, s: 0, ile: WIECEJ, o: 0 }, { t: 1.4, s: 1, ile: WIECEJ, o: 1 }, { t: 3.6, s: 2, ile: MNIEJ, o: 4 }, { t: 5.8, s: 3, ile: WIECEJ, o: 5 }] },
  p: { koniec: 14, widac: [1, 0, 1, 1, 1, 1, 1], kroki: [{ t: 0, s: 0, ile: WIECEJ, o: 0 }, { t: 1.4, s: 4, ile: WIECEJ, o: 1 }, { t: 3.6, s: 5, ile: MNIEJ, o: 2 }, { t: 5.8, s: 6, ile: WIECEJ, o: 3 }, { t: 8, s: 2, ile: WIECEJ, o: 4 }, { t: 10.2, s: 3, ile: MNIEJ, o: 5 }] },
};
// skąd jeszcze schodzą linie do skorupy
export const ZRODLA = [{ p: DOPLYWY[1][0], n: 'kora przedruchowa' }, { p: DOPLYWY[2][0], n: 'kora ruchowa' }, { p: DOPLYWY[3][0], n: 'kora czuciowa' }];

// trzy barwy: to, co obie drogi mają wspólne, jest kremowe, a każda z nich ma swoją tylko tam, gdzie biegnie osobno (student w przeglądzie
// 2027-01-01: złota pętla z niebieskim odcinkiem wyglądała jak jedna droga ze ślepym zaułkiem). Te same barwy noszą nazwy dróg pod mózgiem
export const BARWA_POSREDNIEJ = '#86bdf0', BARWA_WSPOLNA = '#eadfca';

export const PKT = 360;
// krzywa Catmulla-Roma przez punkty, w PKT równych krokach długości
export function krzywa(q) {
  const g = [], a = [q[0].map((x, i) => 2 * x - q[1][i]), ...q, q[q.length - 1].map((x, i) => 2 * x - q[q.length - 2][i])];
  for (let s = 1; s < a.length - 2; s++) for (let u = 0; u < 24; u++) {
    const t = u / 24; g.push([0, 1, 2].map((i) => 0.5 * (2 * a[s][i] + (a[s + 1][i] - a[s - 1][i]) * t + (2 * a[s - 1][i] - 5 * a[s][i] + 4 * a[s + 1][i] - a[s + 2][i]) * t * t + (3 * a[s][i] - a[s - 1][i] - 3 * a[s + 1][i] + a[s + 2][i]) * t * t * t)));
  }
  g.push(q[q.length - 1]);
  const d = [0]; for (let i = 1; i < g.length; i++) d.push(d[i - 1] + Math.hypot(...g[i].map((x, k) => x - g[i - 1][k])));
  const dl = d[d.length - 1], w = []; let j = 0;
  for (let i = 0; i < PKT; i++) { const c = dl * i / (PKT - 1); while (j < d.length - 2 && d[j + 1] < c) j++; const u = (c - d[j]) / Math.max(1e-6, d[j + 1] - d[j]); w.push(g[j].map((x, k) => x + (g[j + 1][k] - x) * u)); }
  return { w, dl };
}
// ten sam kształt danych co w pliku drogi: n linii po p punktów, L w milimetrach, M na siatce Atlasu; do tego dla każdego punktu droga od skorupy
// w milimetrach (dopływy mają ją ujemną), po której biegnie światło, i chwila, w której linia do niego dorasta
export function zrobPetle(O) {
  const linie = [...DOPLYWY.map((q) => { const k = krzywa(q); return { w: k.w, dl: k.dl, d: k.w.map((_, i) => k.dl * (i / (PKT - 1) - 1)), t: k.w.map((_, i) => 0.42 * i / (PKT - 1)), r: 0.62 }; }), (() => { const k = krzywa(DALEJ); return { w: k.w, dl: k.dl, d: k.w.map((_, i) => k.dl * i / (PKT - 1)), t: k.w.map((_, i) => 0.42 + 0.7 * i / (PKT - 1)), r: 1 }; })(),
    (() => { const k = krzywa(POSREDNIA); return { w: k.w, dl: k.dl, d: k.w.map((_, i) => k.dl * i / (PKT - 1)), t: k.w.map((_, i) => 0.42 + 0.36 * i / (PKT - 1)), r: 0.95, druga: 1 }; })()];
  const naj = (w, g) => w.reduce((m, q, i) => (Math.hypot(...q.map((x, k) => x - g[k])) < Math.hypot(...w[m].map((x, k) => x - g[k])) ? i : m), 0);
  const D1 = linie[DOPLYWY.length], D2 = linie[DOPLYWY.length + 1], doGB = naj(D1.w, GB), doWZ = naj(D1.w, WZ), doGZ = naj(D2.w, GZ), doNW = naj(D2.w, NW);
  const odcinek = (l, i, j) => (l.druga ? (j <= doGZ ? 4 : j <= doNW ? 5 : 6) : i < DOPLYWY.length ? 0 : j <= doGB ? 1 : j <= doWZ ? 2 : 3);
  // czym kończy się odcinek, kilka milimetrów przed przystankiem: strzałka pobudza, poprzeczka hamuje, jak na schematach w podręcznikach
  const kon = (l, j, mm, s, typ) => { const k = Math.max(3, j - Math.round(mm / (l.dl / (PKT - 1)))), a = l.w[k - 3], b = l.w[k]; return { s, typ, p: b, t: b.map((x, i) => x - a[i]) }; };
  const konce = [kon(linie[0], PKT - 1, 2.6, 0, '+'), kon(D1, doGB, 2.2, 1, '-'), kon(D1, doWZ, 2.6, 2, '-'), kon(D1, PKT - 1, 0.5, 3, '+'), kon(D2, doGZ, 2, 4, '-'), kon(D2, doNW, 2.2, 5, '-'), kon(D2, PKT - 1, 0.3, 6, '+')];
  const n = linie.length * 2, L = new Float32Array(n * PKT * 3), dys = new Float32Array(n * PKT), czas = new Float32Array(n * PKT), gr = new Float32Array(n), odc = new Float32Array(n * PKT);
  const [NX, NY, NZ] = O.wymiar, WX = 2 * NX - 1, M = new Uint8Array(WX * NY * NZ), idx = (os, x) => Math.round((x - O.poczatek[os]) / O.krok);
  linie.forEach((l, i) => [1, -1].forEach((s, h) => l.w.forEach((q, j) => {
    const k = (i * 2 + h) * PKT + j; L[k * 3] = q[0] * s; L[k * 3 + 1] = q[1]; L[k * 3 + 2] = q[2]; dys[k] = l.d[j]; czas[k] = l.t[j]; gr[i * 2 + h] = l.r; odc[k] = odcinek(l, i, j);
    const x = idx(0, q[0] * s), y = idx(1, q[1]), z = idx(2, q[2]);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) if (Math.abs(a) + Math.abs(b) + Math.abs(c) < 3 && x + a >= 0 && x + a < WX && y + b >= 0 && y + b < NY && z + c >= 0 && z + c < NZ) M[((y + b) * NZ + z + c) * WX + x + a] = 1;
  })));
  return { n, p: PKT, L, M, dys, czas, gr, odc, konce };
}
