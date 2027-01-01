// Pętla ruchowa jąder podstawy, narysowana ręką (jego słowa, 2026-12-31: *add them*, o pętli, której dyfuzyjny MRI nie oddaje, bo przez gałkę bladą
// i torebkę wewnętrzną włókna idą za gęsto). Przystanki według badań anatomicznych: kora ruchowa, przedruchowa, czuciowa i dodatkowe pole
// ruchowe → skorupa → gałka blada, część wewnętrzna → wzgórze → dodatkowe pole ruchowe [s:alexander1986-motor-loop-through-vlo]. Między gałką bladą
// a wzgórzem linia przechodzi nad jądrem niskowzgórzowym i pod warstwą niepewną, jak na skrawkach ludzkiego mózgu
// [s:gallay2008-fasciculus-lenticularis-over-stn]. Punkty w milimetrach MNI, sprawdzone z etykietami objętości Atlasu: linia nie wchodzi w jądro
// ogoniaste, komory ani jądro niskowzgórzowe. Prawa półkula to odbicie lewej, jak w całym Atlasie.
const SK = [-28, -4, 7], GB = [-17, -7, -3], WZ = [-13, -11, 6], DP = [-4, -4, 67];
const DOPLYWY = [
  [DP, [-8, -3, 60], [-18, -1, 50], [-27, -2, 34], [-30, -3, 18], SK],
  [[-34.5, 1.5, 63.5], [-32.7, -0.3, 57], [-30.6, -2.2, 49.4], [-28.5, -4, 34], [-29, -4, 17], SK],
  [[-30.5, -25.5, 57], [-29.8, -22.4, 50.8], [-29, -18.8, 43.6], [-28.5, -10, 28], [-29, -5.5, 15], SK],
  [[-47.5, -26, 45.5], [-41.9, -23.8, 41.8], [-35.6, -21.3, 37.7], [-30, -13, 25], [-29, -6.5, 14], SK],
];
// z gałki bladej linia idzie nad jądrem niskowzgórzowym, okrąża od środka warstwę niepewną i wchodzi w przednią część wzgórza (anatom w przeglądzie
// 2026-12-31: wcześniej ją przebijała), a wraca do kory kilka milimetrów bliżej środka niż linia, która z niej schodzi
const DALEJ = [SK, [-25, -5, 3], [-21, -6, -1], GB, [-14.5, -8.5, -4.5], [-11.5, -10.5, -4.5], [-8, -11, -4.3], [-6.9, -11, -2], [-7.6, -11, 0.8], [-10, -11, 3.5], WZ, [-18, -10, 9], [-22.8, -10, 17], [-23.5, -11, 27], [-19, -10, 41], [-14, -9, 51], [-8, -7.5, 60], [-4, -7, 67]];

export const PETLA = {
  kod: 'petla', nazwa: 'pętla ruchowa jąder podstawy', en: 'basal ganglia motor loop', grupa: 'rysunek pętli', rysunek: true,
  konce: '', gdzie: ['skorupa', 'gałka blada, część wewnętrzna', 'jądro brzuszne boczne wzgórza'], par: [],
};
// podpisy przy linii: miejsce, nazwa, co robi z następnym przystankiem i struktura, która świeci razem z pętlą. Dwa z czterech połączeń hamują, więc
// mówi to każdy podpis (anatom, 2026-12-31: jedna barwa na całej pętli uczyła, że każdy przystanek pobudza następny)
export const PRZYSTANKI = [
  { p: DP, n: 'dodatkowe pole ruchowe', co: 'pobudza skorupę' }, { p: SK, n: 'skorupa', co: 'hamuje gałkę bladą', o: 'skorupa' },
  { p: GB, n: 'gałka blada, część wewnętrzna', co: 'hamuje wzgórze', o: 'gałka blada, część wewnętrzna' }, { p: WZ, n: 'wzgórze', co: 'pobudza korę', o: 'jądro brzuszne boczne wzgórza' },
];
// skąd jeszcze schodzą linie do skorupy
export const ZRODLA = [{ p: DOPLYWY[1][0], n: 'kora przedruchowa' }, { p: DOPLYWY[2][0], n: 'kora ruchowa' }, { p: DOPLYWY[3][0], n: 'kora czuciowa' }];

const PKT = 200;
// krzywa Catmulla-Roma przez punkty, w PKT równych krokach długości
function krzywa(q) {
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
// w milimetrach (dopływy mają ją ujemną), po której płyną kreski, i chwila, w której linia do niego dorasta
export function zrobPetle(O) {
  const linie = [...DOPLYWY.map((q) => { const k = krzywa(q); return { w: k.w, d: k.w.map((_, i) => k.dl * (i / (PKT - 1) - 1)), t: k.w.map((_, i) => 0.42 * i / (PKT - 1)), r: 0.62 }; }), (() => { const k = krzywa(DALEJ); return { w: k.w, d: k.w.map((_, i) => k.dl * i / (PKT - 1)), t: k.w.map((_, i) => 0.42 + 0.7 * i / (PKT - 1)), r: 1 }; })()];
  const n = linie.length * 2, L = new Float32Array(n * PKT * 3), dys = new Float32Array(n * PKT), czas = new Float32Array(n * PKT), gr = new Float32Array(n);
  const [NX, NY, NZ] = O.wymiar, WX = 2 * NX - 1, M = new Uint8Array(WX * NY * NZ), idx = (os, x) => Math.round((x - O.poczatek[os]) / O.krok);
  linie.forEach((l, i) => [1, -1].forEach((s, h) => l.w.forEach((q, j) => {
    const k = (i * 2 + h) * PKT + j; L[k * 3] = q[0] * s; L[k * 3 + 1] = q[1]; L[k * 3 + 2] = q[2]; dys[k] = l.d[j]; czas[k] = l.t[j]; gr[i * 2 + h] = l.r;
    const x = idx(0, q[0] * s), y = idx(1, q[1]), z = idx(2, q[2]);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) if (Math.abs(a) + Math.abs(b) + Math.abs(c) < 3 && x + a >= 0 && x + a < WX && y + b >= 0 && y + b < NY && z + c >= 0 && z + c < NZ) M[((y + b) * NZ + z + c) * WX + x + a] = 1;
  })));
  return { n, p: PKT, L, M, dys, czas, gr };
}
